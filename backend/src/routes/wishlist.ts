import { Router } from 'express';
import { prisma } from '../config/prisma';
import { ApiError } from '../middleware/errors';

export const wishlistRouter = Router();
const productInclude = {
  product: {
    include: {
      category: true,
      gallery: { orderBy: { sortOrder: 'asc' as const } },
      variants: { where: { isActive: true }, orderBy: [{ color: 'asc' as const }, { size: 'asc' as const }] },
    },
  },
};

wishlistRouter.get('/', async (req, res) => {
  const wishlist = await prisma.wishlist.upsert({
    where: { userId: req.user!.id },
    update: {},
    create: { userId: req.user!.id },
    include: { items: { include: productInclude, orderBy: { createdAt: 'desc' } } },
  });
  res.json({ products: wishlist.items.map((item) => item.product) });
});

wishlistRouter.post('/:slug', async (req, res) => {
  const product = await prisma.product.findFirst({ where: { slug: req.params.slug, isActive: true }, select: { id: true } });
  if (!product) throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'This product is no longer available.');
  const wishlist = await prisma.wishlist.upsert({ where: { userId: req.user!.id }, update: {}, create: { userId: req.user!.id } });
  await prisma.wishlistItem.upsert({
    where: { wishlistId_productId: { wishlistId: wishlist.id, productId: product.id } },
    update: {},
    create: { wishlistId: wishlist.id, productId: product.id },
  });
  res.status(201).json({ ok: true });
});

wishlistRouter.delete('/:slug', async (req, res) => {
  await prisma.wishlistItem.deleteMany({ where: { wishlist: { userId: req.user!.id }, product: { slug: req.params.slug } } });
  res.json({ ok: true });
});
