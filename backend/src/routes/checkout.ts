import { Router } from 'express';
import { prisma } from '../config/prisma';
import { ApiError } from '../middleware/errors';
import { checkoutSchema, quoteSchema } from '../validators';
import { checkout, getCartQuote } from '../services/checkout';

export const checkoutRouter = Router();
checkoutRouter.post('/quote', async (req, res) => {
  const input = quoteSchema.parse(req.body);
  const { quote, coupon } = await getCartQuote(req.user!.id, input.paymentMethod, input.cardNetwork, input.couponCode);
  res.json({ ...quote, coupon: coupon ? { code: coupon.code, description: coupon.description, valid: true } : null });
});
checkoutRouter.post('/orders/checkout', async (req, res) => {
  const key = String(req.header('Idempotency-Key') || '');
  if (key.length < 8 || key.length > 120) throw new ApiError(400, 'IDEMPOTENCY_KEY_REQUIRED', 'Provide an Idempotency-Key between 8 and 120 characters.');
  const input = checkoutSchema.parse(req.body);
  const order = await checkout(req.user!.id, key, input);
  res.status(201).json({ order });
});
checkoutRouter.post('/coupons/validate', async (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  if (!code) throw new ApiError(400, 'INVALID_COUPON', 'Enter a coupon code.');
  const input = quoteSchema.parse({ couponCode: code, paymentMethod: 'COD' });
  const { quote, coupon } = await getCartQuote(req.user!.id, input.paymentMethod, null, input.couponCode);
  res.json({ valid: true, code: coupon!.code, description: coupon!.description, couponDiscountCents: quote.couponDiscountCents });
});
checkoutRouter.get('/coupons/available', async (_req, res) => {
  const now = new Date();
  const all = await prisma.coupon.findMany({ where: { isActive: true, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] }, select: { code: true, description: true, minOrderCents: true, maxUses: true, usedCount: true } });
  res.json({ coupons: all.filter((coupon) => coupon.maxUses === null || coupon.usedCount < coupon.maxUses).map(({ maxUses, usedCount, ...coupon }) => coupon) });
});

export const ordersRouter = Router();
ordersRouter.get('/', async (req, res) => res.json({ orders: await prisma.order.findMany({ where: { userId: req.user!.id }, include: { items: true }, orderBy: { createdAt: 'desc' } }) }));
ordersRouter.get('/:id', async (req, res) => {
  const order = await prisma.order.findFirst({ where: { id: req.params.id, userId: req.user!.id }, include: { items: true } });
  if (!order) throw new ApiError(404, 'ORDER_NOT_FOUND', 'This order was not found.');
  res.json({ order });
});

