import { Router } from 'express';
import { OrderStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { ApiError } from '../middleware/errors';
import { canTransition } from '../services/order-state';
import { adminProductCreateSchema, adminProductPatchSchema, reviewModerationSchema } from '../validators';
import { refreshProductReviewSummary } from '../services/reviews';

export const adminRouter = Router();

adminRouter.get('/catalog-health', async (_req, res) => {
  const [categories, activeProductCount, productsMissingVariants, activeProductPhotos] = await Promise.all([
    prisma.category.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, slug: true, isActive: true },
    }),
    prisma.product.count({ where: { isActive: true, category: { isActive: true } } }),
    prisma.product.count({ where: { isActive: true, category: { isActive: true }, variants: { none: { isActive: true } } } }),
    prisma.product.findMany({ where: { isActive: true, category: { isActive: true } }, select: { imageUrl: true } }),
  ]);
  const counts = await prisma.product.groupBy({
    by: ['categoryId'],
    where: { isActive: true, category: { isActive: true } },
    _count: { _all: true },
  });
  const countByCategory = new Map(counts.map((row) => [row.categoryId, row._count._all]));
  const expectedBySlug = new Map([
    ['mobile-smartphones', 4],
    ['laptops-computers', 4],
    ['electronics-audio', 7],
    ['smart-wearables', 4],
    ['gaming-accessories', 5],
    ['home-desk-tech', 6],
    ['accessories', 3],
  ]);
  const categoryHealth = categories.map((category) => ({
    name: category.name,
    slug: category.slug,
    active: category.isActive,
    activeProducts: category.isActive ? countByCategory.get(category.id) ?? 0 : 0,
    required: expectedBySlug.get(category.slug) ?? 0,
  }));
  const actualCategories = categories.filter((category) => category.isActive).length;
  const duplicateProductPhotoCount = activeProductCount - new Set(activeProductPhotos.map(({ imageUrl }) => imageUrl)).size;
  const healthy = actualCategories === expectedBySlug.size
    && categoryHealth.every((category) => !category.active || category.activeProducts >= category.required)
    && activeProductCount >= 33
    && duplicateProductPhotoCount === 0
    && productsMissingVariants === 0;
  res.json({ healthy, expectedCategories: expectedBySlug.size, actualCategories, activeProductCount, duplicateProductPhotoCount, productsMissingVariants, categories: categoryHealth });
});

adminRouter.get('/reviews', async (req, res) => {
  const page = Math.max(1, Math.floor(Number(req.query.page) || 1));
  const limit = Math.min(50, Math.max(1, Math.floor(Number(req.query.limit) || 20)));
  const status = String(req.query.status || 'all');
  const where = status === 'pending' ? { isPublished: false } : status === 'published' ? { isPublished: true } : {};
  const [reviews, total] = await Promise.all([
    prisma.productReview.findMany({ where, include: { product: { select: { id: true, name: true, slug: true } }, _count: { select: { helpfulVotes: true } } }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
    prisma.productReview.count({ where }),
  ]);
  res.json({ reviews, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

adminRouter.patch('/reviews/:reviewId/moderation', async (req, res) => {
  const input = reviewModerationSchema.parse(req.body);
  const review = await prisma.productReview.findUnique({ where: { id: req.params.reviewId }, select: { id: true, productId: true } });
  if (!review) throw new ApiError(404, 'REVIEW_NOT_FOUND', 'This review could not be found.');
  const updated = await prisma.productReview.update({ where: { id: review.id }, data: input });
  await refreshProductReviewSummary(review.productId);
  res.json({ review: updated });
});

adminRouter.get('/overview', async (_req, res) => {
  const [revenue, orderCount, customerCount, activeProductCount, lowStock, statusGroups, recentOrders] = await Promise.all([
    prisma.order.aggregate({ _sum: { totalCents: true }, where: { paymentStatus: 'PAID' } }),
    prisma.order.count(), prisma.user.count({ where: { role: 'CUSTOMER' } }), prisma.product.count({ where: { isActive: true } }),
    prisma.productVariant.findMany({ where: { isActive: true, stock: { lte: 5 }, product: { isActive: true } }, include: { product: true }, orderBy: { stock: 'asc' }, take: 8 }),
    prisma.order.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.order.findMany({ include: { user: { select: { name: true, email: true } }, items: true }, orderBy: { createdAt: 'desc' }, take: 7 }),
  ]);
  res.json({ revenueCents: revenue._sum.totalCents ?? 0, orderCount, customerCount, activeProductCount, lowStock, statusBreakdown: statusGroups.map(({ status, _count }) => ({ status, count: _count._all })), recentOrders });
});

adminRouter.get('/products', async (req, res) => {
  const search = String(req.query.search || '');
  const products = await prisma.product.findMany({ where: search ? { OR: [{ name: { contains: search, mode: 'insensitive' } }, { brand: { contains: search, mode: 'insensitive' } }] } : {}, include: { variants: true, category: true }, orderBy: { createdAt: 'desc' } });
  res.json({ products });
});
adminRouter.post('/products', async (req, res) => {
  const input = adminProductCreateSchema.parse(req.body);
  const product = await prisma.product.create({ data: { ...input, variants: { create: input.variants } }, include: { variants: true } });
  res.status(201).json({ product });
});
adminRouter.patch('/products/:id', async (req, res) => {
  const { variants, ...fields } = adminProductPatchSchema.parse(req.body);
  const product = await prisma.$transaction(async (tx) => {
    const current = await tx.product.findUnique({ where: { id: req.params.id }, select: { priceCents: true, mrpCents: true } });
    if (!current) throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'This product could not be found.');
    const priceCents = fields.priceCents ?? current.priceCents;
    const mrpCents = fields.mrpCents ?? current.mrpCents;
    if (priceCents > mrpCents) {
      throw new ApiError(400, 'INVALID_PRODUCT_PRICE', 'Selling price cannot exceed the original price.');
    }
    await tx.product.update({ where: { id: req.params.id }, data: fields });
    for (const variant of variants ?? []) {
      const { id, ...variantFields } = variant;
      if (id) {
        const owned = await tx.productVariant.findFirst({ where: { id, productId: req.params.id } });
        if (!owned) throw new ApiError(404, 'VARIANT_NOT_FOUND', 'This product option was not found.');
        await tx.productVariant.update({ where: { id }, data: variantFields });
      } else await tx.productVariant.create({ data: { ...variantFields, productId: req.params.id } });
    }
    return tx.product.findUniqueOrThrow({ where: { id: req.params.id }, include: { variants: true } });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  res.json({ product });
});
adminRouter.delete('/products/:id', async (req, res) => res.json({ product: await prisma.product.update({ where: { id: req.params.id }, data: { isActive: false } }) }));
adminRouter.patch('/inventory/:variantId', async (req, res) => {
  const stock = Number(req.body.stock);
  if (!Number.isInteger(stock) || stock < 0 || stock > 100000) throw new ApiError(400, 'INVALID_STOCK', 'Stock must be a whole number from 0 to 100,000.');
  res.json({ variant: await prisma.productVariant.update({ where: { id: req.params.variantId }, data: { stock } }) });
});
adminRouter.get('/inventory', async (req, res) => {
  const search = String(req.query.search || '');
  const variants = await prisma.productVariant.findMany({ where: { product: search ? { OR: [{ name: { contains: search, mode: 'insensitive' } }, { brand: { contains: search, mode: 'insensitive' } }] } : {} }, include: { product: true }, orderBy: { stock: 'asc' } });
  res.json({ variants });
});
adminRouter.get('/orders', async (req, res) => {
  const where = req.query.status ? { status: String(req.query.status) as OrderStatus } : {};
  res.json({ orders: await prisma.order.findMany({ where, include: { user: { select: { id: true, name: true, email: true } }, items: true }, orderBy: { createdAt: 'desc' } }) });
});
async function transitionOrder(id: string, next: OrderStatus, retries = 0) {
  try {
    return await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id }, include: { items: true } });
      if (!order) throw new ApiError(404, 'ORDER_NOT_FOUND', 'This order was not found.');
      if (!canTransition(order.status, next)) throw new ApiError(400, 'INVALID_TRANSITION', `Cannot change an order from ${order.status} to ${next}.`);
      if (next === 'CANCELLED') for (const item of [...order.items].sort((a,b) => a.variantId.localeCompare(b.variantId))) await tx.productVariant.update({ where: { id: item.variantId }, data: { stock: { increment: item.quantity } } });
      return tx.order.update({ where: { id: order.id }, data: { status: next }, include: { items: true } });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  } catch (error: any) {
    if (error?.code === 'P2034' && retries < 3) return transitionOrder(id, next, retries + 1);
    throw error;
  }
}
adminRouter.patch('/orders/:id/status', async (req, res) => {
  const next = req.body.status as OrderStatus;
  if (!Object.values(OrderStatus).includes(next)) throw new ApiError(400, 'INVALID_STATUS', 'Choose a valid order status.');
  const updated = await transitionOrder(req.params.id, next);
  res.json({ order: updated });
});
adminRouter.get('/customers', async (req, res) => {
  const search = String(req.query.search || '');
  const customers = await prisma.user.findMany({ where: { role: 'CUSTOMER', ...(search ? { OR: [{ name: { contains: search, mode: 'insensitive' as const } }, { email: { contains: search, mode: 'insensitive' as const } }] } : {}) }, select: { id: true, name: true, email: true, phone: true, createdAt: true, _count: { select: { orders: true } }, orders: { where: { paymentStatus: 'PAID' }, select: { totalCents: true } } }, orderBy: { createdAt: 'desc' } });
  res.json({ customers: customers.map(({ orders, ...u }) => ({ ...u, lifetimeSpendCents: orders.reduce((s,o)=>s+o.totalCents,0) })) });
});
adminRouter.get('/customers/:id', async (req, res) => {
  const customer = await prisma.user.findUnique({ where: { id: req.params.id, role: 'CUSTOMER' }, select: { id: true, name: true, email: true, phone: true, createdAt: true, orders: { include: { items: true }, orderBy: { createdAt: 'desc' } } } });
  if (!customer) throw new ApiError(404, 'CUSTOMER_NOT_FOUND', 'This customer was not found.');
  res.json({ customer });
});

