import { Router } from 'express';
import { prisma } from '../config/prisma';
import { ApiError } from '../middleware/errors';

export const catalogRouter = Router();
const productInclude = {
  category: true,
  gallery: { orderBy: { sortOrder: 'asc' as const } },
  variants: { where: { isActive: true }, orderBy: [{ color: 'asc' as const }, { size: 'asc' as const }, { priceCents: 'asc' as const }] },
  reviews: { where: { isPublished: true }, select: { isDemo: true } },
};
const withReviewSource = <T extends { reviews: { isDemo: boolean }[] }>(product: T) => {
  const { reviews, ...data } = product;
  return {
    ...data,
    ratingsDemoOnly: reviews.length > 0 && reviews.every((review) => review.isDemo),
    includesDemoRatings: reviews.some((review) => review.isDemo),
  };
};

catalogRouter.get('/categories', async (_req, res) => {
  res.json({ categories: await prisma.category.findMany({ orderBy: { name: 'asc' } }) });
});

catalogRouter.get('/products/suggestions', async (req, res) => {
  const query = String(req.query.q || '').trim().slice(0, 80);
  if (query.length < 2) return res.json({ suggestions: [] });
  const matches = await prisma.product.findMany({
    where: { isActive: true, OR: [
      { name: { contains: query, mode: 'insensitive' } },
      { brand: { contains: query, mode: 'insensitive' } },
      { category: { name: { contains: query, mode: 'insensitive' } } },
    ] },
    select: { slug: true, name: true, brand: true, category: { select: { name: true } } },
    orderBy: [{ isFeatured: 'desc' }, { name: 'asc' }],
    take: 8,
  });
  res.json({ suggestions: matches });
});

catalogRouter.get('/products', async (req, res) => {
  const page = Math.max(1, Math.floor(Number(req.query.page) || 1));
  const limit = Math.min(48, Math.max(1, Math.floor(Number(req.query.limit) || 12)));
  const where: any = { isActive: true };
  if (req.query.category) where.category = { slug: String(req.query.category).slice(0, 100) };
  if (req.query.brand) where.brand = { equals: String(req.query.brand).slice(0, 100), mode: 'insensitive' };
  if (req.query.search) {
    const search = String(req.query.search).trim().slice(0, 100);
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { brand: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
      { category: { name: { contains: search, mode: 'insensitive' } } },
    ];
  }
  const minPrice = Number(req.query.minPrice), maxPrice = Number(req.query.maxPrice);
  if (Number.isFinite(minPrice) && minPrice >= 0 || Number.isFinite(maxPrice) && maxPrice >= 0) {
    where.priceCents = {
      ...(Number.isFinite(minPrice) && minPrice >= 0 ? { gte: Math.round(minPrice * 100) } : {}),
      ...(Number.isFinite(maxPrice) && maxPrice >= 0 ? { lte: Math.round(maxPrice * 100) } : {}),
    };
  }
  const minRating = Number(req.query.minRating);
  if (Number.isFinite(minRating) && minRating >= 1 && minRating <= 5) where.rating = { gte: minRating };
  const minDiscount = Number(req.query.minDiscount);
  if (Number.isFinite(minDiscount) && minDiscount > 0 && minDiscount <= 100) where.discountPercent = { gte: minDiscount };
  if (req.query.featured === 'true') where.isFeatured = true;
  if (req.query.available === 'true') where.variants = { some: { isActive: true, stock: { gt: 0 } } };
  if (req.query.offer === 'true') where.discountPercent = { gt: 0 };

  const sort = String(req.query.sort || 'featured');
  const orderBy: any = sort === 'price_asc' ? { priceCents: 'asc' }
    : sort === 'price_desc' ? { priceCents: 'desc' }
      : sort === 'rating' ? [{ rating: 'desc' }, { reviewCount: 'desc' }]
        : sort === 'popular' ? [{ reviewCount: 'desc' }, { rating: 'desc' }]
          : sort === 'newest' ? { createdAt: 'desc' }
            : [{ isFeatured: 'desc' }, { isBestseller: 'desc' }, { createdAt: 'desc' }];
  const [products, total, brands] = await Promise.all([
    prisma.product.findMany({ where, include: productInclude, orderBy, skip: (page - 1) * limit, take: limit }),
    prisma.product.count({ where }),
    prisma.product.findMany({ where: { isActive: true, ...(where.category ? { category: where.category } : {}) }, distinct: ['brand'], select: { brand: true }, orderBy: { brand: 'asc' } }),
  ]);
  res.json({ products: products.map(withReviewSource), brands: brands.map((brand) => brand.brand), pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

catalogRouter.get('/products/:slug/images', async (req, res) => {
  const product = await prisma.product.findFirst({
    where: { slug: req.params.slug, isActive: true },
    select: { imageUrl: true, images: true, gallery: { orderBy: { sortOrder: 'asc' } } },
  });
  if (!product) throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'This product is no longer available.');
  const gallery = product.gallery.length ? product.gallery : product.images.map((url, sortOrder) => ({ url, alt: 'Product image', sortOrder }));
  res.json({ gallery, imageUrl: product.imageUrl });
});

catalogRouter.get('/products/:slug', async (req, res) => {
  const product = await prisma.product.findFirst({
    where: { slug: req.params.slug, isActive: true },
    include: productInclude,
  });
  if (!product) throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'This product is no longer available.');
  res.json({ product: withReviewSource(product) });
});
