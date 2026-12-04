import { Router } from 'express';
import { prisma } from '../config/prisma';
import { ApiError } from '../middleware/errors';

export const catalogRouter = Router();

catalogRouter.get('/categories', async (_req, res) => res.json({ categories: await prisma.category.findMany({ orderBy: { name: 'asc' } }) }));
catalogRouter.get('/products', async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1), limit = Math.min(48, Math.max(1, Number(req.query.limit) || 12));
  const where: any = { isActive: true };
  if (req.query.category) where.category = { slug: String(req.query.category) };
  if (req.query.search) where.OR = [{ name: { contains: String(req.query.search), mode: 'insensitive' } }, { brand: { contains: String(req.query.search), mode: 'insensitive' } }, { description: { contains: String(req.query.search), mode: 'insensitive' } }];
  if (req.query.minPrice || req.query.maxPrice) where.priceCents = { ...(req.query.minPrice ? { gte: Math.round(Number(req.query.minPrice) * 100) } : {}), ...(req.query.maxPrice ? { lte: Math.round(Number(req.query.maxPrice) * 100) } : {}) };
  const sort = String(req.query.sort || 'featured');
  const orderBy: any = sort === 'price_asc' ? { priceCents: 'asc' } : sort === 'price_desc' ? { priceCents: 'desc' } : sort === 'rating' ? { rating: 'desc' } : sort === 'newest' ? { createdAt: 'desc' } : [{ isFeatured: 'desc' }, { createdAt: 'desc' }];
  const [products, total] = await Promise.all([prisma.product.findMany({ where, include: { category: true, variants: { where: { isActive: true }, orderBy: { priceCents: 'asc' } } }, orderBy, skip: (page - 1) * limit, take: limit }), prisma.product.count({ where })]);
  res.json({ products, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});
catalogRouter.get('/products/:slug', async (req, res) => {
  const product = await prisma.product.findFirst({ where: { slug: req.params.slug, isActive: true }, include: { category: true, variants: { where: { isActive: true }, orderBy: { priceCents: 'asc' } } } });
  if (!product) throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'This product is no longer available.');
  res.json({ product });
});

