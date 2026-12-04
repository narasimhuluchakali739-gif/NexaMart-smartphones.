import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { randomUUID } from 'node:crypto';

const databaseUrl = process.env.TEST_DATABASE_URL;
const integration = describe.skipIf(!databaseUrl);
let app: any;
let prisma: any;
let issueToken: any;
let user: any;
let admin: any;
let variant: any;
let cart: any;
let userToken = '';
let adminToken = '';
let cleanupEmails: string[] = [];

const shipping = { name: 'Test Customer', phone: '+1 555 010 2222', email: 'checkout@example.test', address: '24 Sample Street', city: 'San Francisco', postalCode: '94103', country: 'United States' };
const payload = (extra: Record<string, unknown> = {}) => ({ paymentMethod: 'COD', paymentOutcome: 'SUCCESS', shipping, ...extra });

integration('database checkout integration (TEST_DATABASE_URL only)', () => {
  beforeAll(async () => {
    process.env.DATABASE_URL = databaseUrl!;
    ({ prisma } = await import('../src/config/prisma'));
    ({ app } = await import('../src/app'));
    ({ issueToken } = await import('../src/middleware/auth'));
    const suffix = randomUUID().slice(0, 8);
    user = await prisma.user.create({ data: { email: `checkout-${suffix}@example.test`, passwordHash: 'unused-test-hash', name: 'Test Customer', phone: '+1 555 010 2222', cart: { create: {} } } });
    admin = await prisma.user.create({ data: { email: `admin-${suffix}@example.test`, passwordHash: 'unused-test-hash', name: 'Test Admin', role: 'ADMIN' } });
    cleanupEmails = [user.email, admin.email];
    cart = await prisma.cart.findUniqueOrThrow({ where: { userId: user.id } });
    userToken = issueToken({ sub: user.id, email: user.email, role: 'CUSTOMER' });
    adminToken = issueToken({ sub: admin.id, email: admin.email, role: 'ADMIN' });
    let category = await prisma.category.findUnique({ where: { slug: 'test-checkout' } });
    if (!category) category = await prisma.category.create({ data: { slug: 'test-checkout', name: 'Checkout test', description: 'Dedicated integration test data', imageUrl: '/test.svg' } });
    const product = await prisma.product.create({ data: { name: 'Checkout test item', slug: `checkout-test-${suffix}`, brand: 'NexaMart Test', description: 'Integration test fixture', priceCents: 10000, mrpCents: 12000, imageUrl: '/test.svg', images: ['/test.svg'], categoryId: category.id } });
    variant = await prisma.productVariant.create({ data: { productId: product.id, sku: `TEST-${suffix}`, name: 'Midnight Blue', colorHex: '#243b67', priceCents: 10000, stock: 5 } });
    const couponRows = [
      { code: `IT-EXPIRED-${suffix}`, description: 'expired test coupon', type: 'PERCENTAGE', value: 10, minOrderCents: 0, maxDiscountCents: 10000, expiresAt: new Date('2020-01-01'), isActive: true },
      { code: `IT-SOLD-${suffix}`, description: 'exhausted test coupon', type: 'PERCENTAGE', value: 10, minOrderCents: 0, maxDiscountCents: 10000, maxUses: 1, usedCount: 1, isActive: true },
    ];
    await prisma.coupon.createMany({ data: couponRows });
    (globalThis as any).__nexaTest = { categoryId: category.id, productId: product.id, variantId: variant.id, coupons: couponRows.map(c => c.code) };
  });

  beforeEach(async () => {
    await prisma.order.deleteMany({ where: { userId: user.id } });
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    await prisma.productVariant.update({ where: { id: variant.id }, data: { stock: 5 } });
    await prisma.coupon.updateMany({ where: { code: { startsWith: 'IT-TEST-USED-' } }, data: { usedCount: 0 } });
  });

  afterAll(async () => {
    if (!prisma) return;
    const fixtures = (globalThis as any).__nexaTest;
    if (fixtures) {
      await prisma.order.deleteMany({ where: { userId: user.id } });
      await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
      await prisma.productVariant.delete({ where: { id: fixtures.variantId } });
      await prisma.product.delete({ where: { id: fixtures.productId } });
      await prisma.coupon.deleteMany({ where: { code: { in: fixtures.coupons } } });
      await prisma.user.deleteMany({ where: { email: { in: cleanupEmails } } });
      await prisma.category.deleteMany({ where: { id: fixtures.categoryId, products: { none: {} } } });
    }
    await prisma.$disconnect();
  });

  const addCartLine = async (quantity = 1) => prisma.cartItem.create({ data: { cartId: cart.id, variantId: variant.id, quantity } });
  const sendCheckout = (key: string, body = payload()) => request(app).post('/api/orders/checkout').set('Authorization', `Bearer ${userToken}`).set('Idempotency-Key', key).send(body);

  it('permits exactly one of two concurrent last-unit checkouts', async () => {
    await prisma.productVariant.update({ where: { id: variant.id }, data: { stock: 1 } });
    await addCartLine();
    const results = await Promise.all([sendCheckout(`last-unit-a-${randomUUID()}`), sendCheckout(`last-unit-b-${randomUUID()}`)]);
    expect(results.filter(r => r.status === 201)).toHaveLength(1);
    expect(results.filter(r => r.status === 409 && r.body.error.code === 'INSUFFICIENT_STOCK')).toHaveLength(1);
    expect(await prisma.productVariant.findUniqueOrThrow({ where: { id: variant.id } }).then((v: any) => v.stock)).toBe(0);
    expect(await prisma.order.count({ where: { userId: user.id } })).toBe(1);
  });

  it('returns the original order for repeat and simultaneous same-key requests', async () => {
    await addCartLine();
    const key = `same-key-${randomUUID()}`;
    const first = await sendCheckout(key);
    expect(first.status).toBe(201);
    const repeated = await sendCheckout(key);
    expect(repeated.status).toBe(201);
    expect(repeated.body.order.id).toBe(first.body.order.id);
    expect(await prisma.productVariant.findUniqueOrThrow({ where: { id: variant.id } }).then((v: any) => v.stock)).toBe(4);

    await addCartLine();
    const concurrentKey = `same-race-${randomUUID()}`;
    const pair = await Promise.all([sendCheckout(concurrentKey), sendCheckout(concurrentKey)]);
    expect(pair.every(r => r.status === 201)).toBe(true);
    expect(pair[0].body.order.id).toBe(pair[1].body.order.id);
    expect(await prisma.order.count({ where: { userId: user.id } })).toBe(2);
  });

  it('rejects declined payments without changing cart, coupon use or stock', async () => {
    await addCartLine();
    const couponCode = (globalThis as any).__nexaTest.coupons[0];
    const response = await sendCheckout(`declined-${randomUUID()}`, payload({ paymentMethod: 'CREDIT_CARD', cardNetwork: 'HDFC', couponCode, paymentOutcome: 'DECLINED' }));
    expect(response.status).toBe(402);
    expect(response.body.error.code).toBe('PAYMENT_DECLINED');
    expect(await prisma.productVariant.findUniqueOrThrow({ where: { id: variant.id } }).then((v: any) => v.stock)).toBe(5);
    expect(await prisma.cartItem.count({ where: { cartId: cart.id } })).toBe(1);
    expect(await prisma.order.count({ where: { userId: user.id } })).toBe(0);
  });

  it('rejects expired and exhausted coupons without consuming inventory', async () => {
    await addCartLine();
    const codes = (globalThis as any).__nexaTest.coupons;
    for (const code of codes) {
      const response = await sendCheckout(`coupon-${randomUUID()}`, payload({ couponCode: code }));
      expect(response.status).toBe(400);
    }
    expect(await prisma.productVariant.findUniqueOrThrow({ where: { id: variant.id } }).then((v: any) => v.stock)).toBe(5);
    expect(await prisma.cartItem.count({ where: { cartId: cart.id } })).toBe(1);
  });

  it('ignores client prices and keeps orders private', async () => {
    await addCartLine();
    const response = await sendCheckout(`fake-price-${randomUUID()}`, payload({ subtotalCents: 1, totalCents: 1, items: [{ variantId: variant.id, quantity: 1, unitPriceCents: 1 }] }));
    expect(response.status).toBe(201);
    expect(response.body.order.subtotalCents).toBe(10000);
    const foreign = await request(app).get(`/api/orders/${response.body.order.id}`).set('Authorization', `Bearer ${adminToken}`);
    expect(foreign.status).toBe(404);
  });

  it('restores inventory once when an order is cancelled and rejects customer admin access', async () => {
    await addCartLine();
    const placed = await sendCheckout(`cancel-${randomUUID()}`);
    const orderId = placed.body.order.id;
    const stockAfterPurchase = await prisma.productVariant.findUniqueOrThrow({ where: { id: variant.id } }).then((v: any) => v.stock);
    const cancelled = await request(app).patch(`/api/admin/orders/${orderId}/status`).set('Authorization', `Bearer ${adminToken}`).send({ status: 'CANCELLED' });
    expect(cancelled.status).toBe(200);
    expect(await prisma.productVariant.findUniqueOrThrow({ where: { id: variant.id } }).then((v: any) => v.stock)).toBe(stockAfterPurchase + 1);
    const again = await request(app).patch(`/api/admin/orders/${orderId}/status`).set('Authorization', `Bearer ${adminToken}`).send({ status: 'CANCELLED' });
    expect(again.status).toBe(400);
    expect(await prisma.productVariant.findUniqueOrThrow({ where: { id: variant.id } }).then((v: any) => v.stock)).toBe(stockAfterPurchase + 1);
    const denied = await request(app).get('/api/admin/overview').set('Authorization', `Bearer ${userToken}`);
    expect(denied.status).toBe(403);
    const guest = await request(app).get('/api/admin/overview');
    expect(guest.status).toBe(401);
  });
});
