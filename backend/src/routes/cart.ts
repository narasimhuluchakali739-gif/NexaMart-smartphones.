import { Router } from 'express';
import { prisma } from '../config/prisma';
import { ApiError } from '../middleware/errors';
import { cartItemSchema } from '../validators';

export const cartRouter = Router();
cartRouter.get('/', async (req, res) => {
  const cart = await prisma.cart.upsert({ where: { userId: req.user!.id }, update: {}, create: { userId: req.user!.id }, include: { items: { include: { variant: { include: { product: true } } }, orderBy: { createdAt: 'asc' } } } });
  res.json({ cart });
});
cartRouter.post('/items', async (req, res) => {
  const input = cartItemSchema.parse(req.body);
  const variant = await prisma.productVariant.findFirst({ where: { OR: [{ id: input.variantId }, { sku: input.variantId }], isActive: true, product: { isActive: true } } });
  if (!variant) throw new ApiError(404, 'VARIANT_NOT_FOUND', 'This product option is unavailable.');
  const cart = await prisma.cart.upsert({ where: { userId: req.user!.id }, update: {}, create: { userId: req.user!.id } });
  const prior = await prisma.cartItem.findUnique({ where: { cartId_variantId: { cartId: cart.id, variantId: variant.id } } });
  const quantity = (prior?.quantity ?? 0) + input.quantity;
  if (quantity > variant.stock) throw new ApiError(409, 'INSUFFICIENT_STOCK', `Only ${variant.stock} available.`);
  const item = await prisma.cartItem.upsert({ where: { cartId_variantId: { cartId: cart.id, variantId: variant.id } }, update: { quantity }, create: { cartId: cart.id, variantId: variant.id, quantity }, include: { variant: { include: { product: true } } } });
  res.status(201).json({ item });
});
cartRouter.patch('/items/:itemId', async (req, res) => {
  const quantity = Number(req.body.quantity);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) throw new ApiError(400, 'INVALID_QUANTITY', 'Quantity must be between 1 and 20.');
  const item = await prisma.cartItem.findFirst({ where: { id: req.params.itemId, cart: { userId: req.user!.id } }, include: { variant: true } });
  if (!item) throw new ApiError(404, 'CART_ITEM_NOT_FOUND', 'This cart item no longer exists.');
  if (quantity > item.variant.stock) throw new ApiError(409, 'INSUFFICIENT_STOCK', `Only ${item.variant.stock} available.`);
  res.json({ item: await prisma.cartItem.update({ where: { id: item.id }, data: { quantity }, include: { variant: { include: { product: true } } } }) });
});
cartRouter.delete('/items/:itemId', async (req, res) => {
  const item = await prisma.cartItem.findFirst({ where: { id: req.params.itemId, cart: { userId: req.user!.id } } });
  if (!item) throw new ApiError(404, 'CART_ITEM_NOT_FOUND', 'This cart item no longer exists.');
  await prisma.cartItem.delete({ where: { id: item.id } }); res.json({ ok: true });
});
cartRouter.post('/merge', async (req, res) => {
  const lines = Array.isArray(req.body.items) ? req.body.items : [];
  if (lines.length > 100) throw new ApiError(400, 'TOO_MANY_ITEMS', 'Cart merge contains too many items.');
  const cart = await prisma.cart.upsert({ where: { userId: req.user!.id }, update: {}, create: { userId: req.user!.id } });
  for (const raw of lines) {
    const input = cartItemSchema.safeParse(raw); if (!input.success) continue;
    const variant = await prisma.productVariant.findFirst({ where: { OR: [{ id: input.data.variantId }, { sku: input.data.variantId }], isActive: true, product: { isActive: true } } });
    if (!variant) continue;
    const old = await prisma.cartItem.findUnique({ where: { cartId_variantId: { cartId: cart.id, variantId: variant.id } } });
    // Merging the same browser bag again (for example after a refresh) must
    // not increase quantities a second time.
    const quantity = Math.min(variant.stock, Math.max(old?.quantity ?? 0, input.data.quantity));
    if (quantity > 0) await prisma.cartItem.upsert({ where: { cartId_variantId: { cartId: cart.id, variantId: variant.id } }, update: { quantity }, create: { cartId: cart.id, variantId: variant.id, quantity } });
  }
  const mergedCart = await prisma.cart.findUnique({
    where: { id: cart.id },
    include: { items: { include: { variant: { include: { product: true } } } } },
  });
  res.json({ ok: true, cart: mergedCart });
});

