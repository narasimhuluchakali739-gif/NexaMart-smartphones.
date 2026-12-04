import { Prisma, PaymentStatus, OrderStatus } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { prisma } from '../config/prisma';
import { ApiError } from '../middleware/errors';
import { makeQuote, type CardNetwork, type PaymentMethod } from './discounts';

export async function getCartQuote(userId: string, paymentMethod: PaymentMethod, cardNetwork?: CardNetwork | null, couponCode?: string | null) {
  const cart = await prisma.cart.findUnique({ where: { userId }, include: { items: { include: { variant: { include: { product: true } } } } } });
  if (!cart?.items.length) throw new ApiError(400, 'EMPTY_CART', 'Add an item before checking out.');
  const unavailable = cart.items.find(({ variant, quantity }) => !variant.isActive || !variant.product.isActive || variant.stock < quantity);
  if (unavailable) throw new ApiError(409, 'INSUFFICIENT_STOCK', `${unavailable.variant.product.name} is currently unavailable.`);
  const subtotal = cart.items.reduce((sum, { variant, quantity }) => sum + variant.priceCents * quantity, 0);
  let coupon = null;
  if (couponCode) {
    coupon = await prisma.coupon.findUnique({ where: { code: couponCode.toUpperCase() } });
    if (!coupon || !coupon.isActive) throw new ApiError(400, 'INVALID_COUPON', 'This coupon is not available.');
    if (coupon.expiresAt && coupon.expiresAt < new Date()) throw new ApiError(400, 'EXPIRED_COUPON', 'This coupon has expired.');
    if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) throw new ApiError(400, 'COUPON_EXHAUSTED', 'This coupon has reached its usage limit.');
    if (subtotal < coupon.minOrderCents) throw new ApiError(400, 'MINIMUM_ORDER_NOT_MET', 'Your cart does not meet this coupon’s minimum order.');
  }
  return { cart, quote: makeQuote(subtotal, paymentMethod, cardNetwork, coupon), coupon };
}

export async function checkout(userId: string, key: string, input: {
  paymentMethod: PaymentMethod; cardNetwork?: CardNetwork | null; couponCode?: string | null; paymentOutcome: 'SUCCESS' | 'DECLINED';
  shipping: { name: string; phone: string; email: string; address: string; city: string; postalCode: string; country: string };
}, retries = 0) {
  const prior = await prisma.order.findUnique({ where: { userId_idempotencyKey: { userId, idempotencyKey: key } }, include: { items: true } });
  if (prior) return prior;
  if (input.paymentOutcome === 'DECLINED') throw new ApiError(402, 'PAYMENT_DECLINED', 'The simulated payment was declined. Your cart is unchanged.');

  try {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({ where: { userId_idempotencyKey: { userId, idempotencyKey: key } }, include: { items: true } });
      if (existing) return existing;
      const cart = await tx.cart.findUnique({ where: { userId }, include: { items: { include: { variant: { include: { product: true } } } } } });
      if (!cart?.items.length) throw new ApiError(400, 'EMPTY_CART', 'Add an item before checking out.');
      const lines = [...cart.items].sort((a, b) => a.variantId.localeCompare(b.variantId));
      const unavailable = lines.find(({ variant }) => !variant.isActive || !variant.product.isActive);
      if (unavailable) throw new ApiError(409, 'INSUFFICIENT_STOCK', `${unavailable.variant.product.name} is currently unavailable.`);
      const subtotalCents = lines.reduce((sum, line) => sum + line.variant.priceCents * line.quantity, 0);
      let coupon = null;
      if (input.couponCode) {
        coupon = await tx.coupon.findUnique({ where: { code: input.couponCode.toUpperCase() } });
        if (!coupon || !coupon.isActive) throw new ApiError(400, 'INVALID_COUPON', 'This coupon is not available.');
        if (coupon.expiresAt && coupon.expiresAt <= new Date()) throw new ApiError(400, 'EXPIRED_COUPON', 'This coupon has expired.');
        if (subtotalCents < coupon.minOrderCents) throw new ApiError(400, 'MINIMUM_ORDER_NOT_MET', 'Your cart does not meet this coupon’s minimum order.');
        const claim = await tx.coupon.updateMany({ where: { id: coupon.id, isActive: true, ...(coupon.maxUses === null ? {} : { usedCount: { lt: coupon.maxUses } }), ...(coupon.expiresAt ? { expiresAt: { gt: new Date() } } : {}) }, data: { usedCount: { increment: 1 } } });
        if (claim.count !== 1) throw new ApiError(409, 'COUPON_EXHAUSTED', 'This coupon is no longer available.');
      }
      const quote = makeQuote(subtotalCents, input.paymentMethod, input.cardNetwork, coupon);
      for (const line of lines) {
        const updated = await tx.productVariant.updateMany({ where: { id: line.variantId, stock: { gte: line.quantity }, isActive: true }, data: { stock: { decrement: line.quantity } } });
        if (updated.count !== 1) throw new ApiError(409, 'INSUFFICIENT_STOCK', `${line.variant.product.name} has insufficient stock.`);
      }
      const order = await tx.order.create({ data: {
        orderNumber: `NX-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 5).toUpperCase()}`,
        userId, status: input.paymentMethod === 'COD' ? OrderStatus.PENDING : OrderStatus.CONFIRMED,
        subtotalCents: quote.subtotalCents, couponDiscountCents: quote.couponDiscountCents, paymentDiscountCents: quote.paymentDiscountCents,
        shippingCents: quote.shippingCents, totalCents: quote.totalCents, couponCode: coupon?.code ?? null,
        paymentMethod: input.paymentMethod, cardNetwork: input.cardNetwork ?? null, paymentOfferLabel: quote.paymentOfferLabel,
        paymentStatus: input.paymentMethod === 'COD' ? PaymentStatus.PENDING_COD : PaymentStatus.PAID,
        paymentRef: input.paymentMethod === 'COD' ? null : `DEMO-${randomUUID().slice(0, 12).toUpperCase()}`,
        idempotencyKey: key,
        shippingName: input.shipping.name, shippingPhone: input.shipping.phone, shippingEmail: input.shipping.email,
        shippingAddress: input.shipping.address, shippingCity: input.shipping.city, shippingPostalCode: input.shipping.postalCode,
        shippingCountry: input.shipping.country,
        items: { create: lines.map(({ variant, quantity }) => ({ productId: variant.productId, variantId: variant.id, productName: variant.product.name, variantName: variant.name, sku: variant.sku, unitPriceCents: variant.priceCents, quantity })) },
      }, include: { items: true } });
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      return order;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 15000 });
  } catch (error: any) {
    if (error?.code === 'P2002' || error?.code === 'P2034') {
      const raced = await prisma.order.findUnique({ where: { userId_idempotencyKey: { userId, idempotencyKey: key } }, include: { items: true } });
      if (raced) return raced;
    }
    if (error?.code === 'P2034' && retries < 3) return checkout(userId, key, input, retries + 1);
    throw error;
  }
}

