import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { createHash } from 'node:crypto';
import { Prisma, PrismaClient, OrderStatus, PaymentStatus } from '@prisma/client';
import catalog from './catalog-data.json';

const prisma = new PrismaClient();
const legacyProductSlugs = new Set([
  'sonic-pro-headphones','studio-buds','boom-mini-speaker','pixel-smartwatch','active-band-2',
  'loop-wireless','court-low-sneakers','runner-knit','metro-crossbody','weekender-duffel',
  'desk-lamp-pro','mechanical-keyboard','mag-charge-stand','studio-backpack','portable-ssd',
]);

function skuFor(slug: string, index: number) {
  const number = String(index + 1).padStart(2, '0');
  if (legacyProductSlugs.has(slug) && slug !== 'studio-backpack') {
    return `NX-${slug.slice(0, 6).toUpperCase()}-${number}`;
  }
  if (slug === 'studio-backpack') return `NX-TRANSIT-${number}`;
  const hash = createHash('sha1').update(slug).digest('hex').slice(0, 5).toUpperCase();
  return `NX-${slug.replace(/[^a-z0-9]/gi, '').slice(0, 7).toUpperCase()}-${hash}-${number}`;
}

async function refreshProductRating(productId: string) {
  const summary = await prisma.productReview.aggregate({
    where: { productId, isPublished: true },
    _avg: { rating: true },
    _count: { _all: true },
  });
  await prisma.product.update({
    where: { id: productId },
    data: { rating: summary._avg.rating ?? 0, reviewCount: summary._count._all },
  });
}

async function main() {
  let demoCustomer: { id: string; name: string; phone: string | null; email: string } | null = null;
  if (process.env.NODE_ENV !== 'production') {
    const adminHash = await bcrypt.hash('AdminPass123!', 12);
    const customerHash = await bcrypt.hash('CustomerPass123!', 12);
    await prisma.user.upsert({
      where: { email: 'admin@nexamart.dev' },
      update: { passwordHash: adminHash, role: 'ADMIN', name: 'NexaMart Admin' },
      create: { email: 'admin@nexamart.dev', passwordHash: adminHash, name: 'NexaMart Admin', role: 'ADMIN' },
    });
    demoCustomer = await prisma.user.upsert({
      where: { email: 'customer@nexamart.dev' },
      update: { passwordHash: customerHash, name: 'Jordan Lee', phone: '+91 90000 00001' },
      create: { email: 'customer@nexamart.dev', passwordHash: customerHash, name: 'Jordan Lee', phone: '+91 90000 00001' },
    });
    await prisma.cart.upsert({ where: { userId: demoCustomer.id }, update: {}, create: { userId: demoCustomer.id } });
  }

  const categoryIds = new Map<string, string>();
  for (const category of catalog.categories) {
    const saved = await prisma.category.upsert({
      where: { slug: category.slug },
      update: { ...category, isActive: true },
      create: { ...category, isActive: true },
    });
    categoryIds.set(category.slug, saved.id);
  }

  const productsBySlug = new Map<string, { id: string; name: string; priceCents: number; variants: { id: string; sku: string; name: string; size: string | null; priceCents: number; stock: number }[] }>();
  for (const [productIndex, item] of catalog.products.entries()) {
    const categoryId = categoryIds.get(item.categorySlug);
    if (!categoryId) throw new Error(`Missing category ${item.categorySlug} for ${item.slug}`);
    const productData = {
      slug: item.slug,
      name: item.name,
      brand: item.brand,
      description: item.description,
      mrpCents: item.mrpCents,
      priceCents: item.priceCents,
      discountPercent: item.discountPercent,
      rating: 0,
      reviewCount: 0,
      imageUrl: item.images[0],
      images: item.images,
      highlights: item.highlights,
      specifications: item.specifications as Prisma.InputJsonValue,
      deliveryEstimate: item.deliveryEstimate,
      returnPolicy: item.returnPolicy,
      returnDays: item.returnDays,
      sizes: item.sizes,
      categoryId,
      isFeatured: item.isFeatured,
      isBestseller: item.isBestseller,
      isTrending: item.isTrending,
      isNew: item.isNew,
      isActive: true,
    };
    const product = await prisma.product.upsert({
      where: { slug: item.slug },
      update: productData,
      create: productData,
    });

    for (const [sortOrder, url] of item.images.entries()) {
      await prisma.productImage.upsert({
        where: { productId_sortOrder: { productId: product.id, sortOrder } },
        update: { url, alt: `${product.name} product view ${sortOrder + 1}` },
        create: { productId: product.id, url, alt: `${product.name} product view ${sortOrder + 1}`, sortOrder },
      });
    }

    const variants = [];
    for (const [variantIndex, variantInfo] of item.variants.entries()) {
      const sku = skuFor(item.slug, variantIndex);
      const existing = await prisma.productVariant.findUnique({ where: { sku }, select: { id: true } });
      const stock = 5 + ((productIndex * 7 + variantIndex * 11) % 38);
      const variant = await prisma.productVariant.upsert({
        where: { sku },
        update: {
          productId: product.id,
          name: variantInfo.name,
          color: variantInfo.color,
          colorHex: variantInfo.colorHex,
          size: variantInfo.size ?? null,
          priceCents: item.priceCents,
          isActive: true,
        },
        create: {
          productId: product.id,
          sku,
          name: variantInfo.name,
          color: variantInfo.color,
          colorHex: variantInfo.colorHex,
          size: variantInfo.size ?? null,
          priceCents: item.priceCents,
          stock,
          isActive: true,
        },
      });
      // Preserve stock on repeat runs; seed a small demonstration stock only for new variants.
      if (!existing) await prisma.productVariant.update({ where: { id: variant.id }, data: { stock } });
      variants.push({ id: variant.id, sku, name: variantInfo.name, size: variantInfo.size ?? null, priceCents: item.priceCents, stock: variant.stock });
    }
    productsBySlug.set(item.slug, { id: product.id, name: product.name, priceCents: item.priceCents, variants });
  }

  for (const review of catalog.demoReviews) {
    const product = productsBySlug.get(review.productSlug);
    if (!product) continue;
    await prisma.productReview.upsert({
      where: { seedKey: review.key },
      update: {
        productId: product.id,
        authorName: review.authorName,
        rating: review.rating,
        title: review.title,
        body: review.body,
        isDemo: true,
        isVerifiedPurchase: false,
        isPublished: true,
        createdAt: new Date(review.createdAt),
      },
      create: {
        productId: product.id,
        authorName: review.authorName,
        rating: review.rating,
        title: review.title,
        body: review.body,
        seedKey: review.key,
        isDemo: true,
        isVerifiedPurchase: false,
        isPublished: true,
        createdAt: new Date(review.createdAt),
      },
    });
  }
  for (const product of productsBySlug.values()) await refreshProductRating(product.id);

  const coupons = [
    { code: 'WELCOME10', description: 'Welcome · 10% off up to ₹2,500', type: 'PERCENTAGE' as const, value: 10, minOrderCents: 200000, maxDiscountCents: 250000, maxUses: null, expiresAt: null, isActive: true },
    { code: 'MEGA20', description: '20% off up to ₹5,000', type: 'PERCENTAGE' as const, value: 20, minOrderCents: 1000000, maxDiscountCents: 500000, maxUses: null, expiresAt: null, isActive: true },
    { code: 'FLAT15', description: '₹1,500 off your order', type: 'FIXED' as const, value: 150000, minOrderCents: 600000, maxDiscountCents: 150000, maxUses: null, expiresAt: null, isActive: true },
    { code: 'EXPIRED50', description: 'Expired sample coupon', type: 'PERCENTAGE' as const, value: 50, minOrderCents: 0, maxDiscountCents: 1000000, maxUses: null, expiresAt: new Date('2020-01-01T00:00:00Z'), isActive: true },
    { code: 'SOLDOUT99', description: 'Fully redeemed sample coupon', type: 'PERCENTAGE' as const, value: 99, minOrderCents: 0, maxDiscountCents: 1000000, maxUses: 1, usedCount: 1, expiresAt: null, isActive: true },
  ];
  if (process.env.NODE_ENV !== 'production') for (const coupon of coupons) {
    const { code } = coupon;
    const update = Object.fromEntries(Object.entries(coupon).filter(([key]) => key !== 'code' && key !== 'usedCount')) as Prisma.CouponUpdateInput;
    await prisma.coupon.upsert({ where: { code }, update, create: coupon });
  }

  const history = [
    { slug: 'sonic-pro-headphones', status: OrderStatus.PENDING, paymentStatus: PaymentStatus.PENDING_COD, method: 'COD', days: 1 },
    { slug: 'studio-buds', status: OrderStatus.CONFIRMED, paymentStatus: PaymentStatus.PAID, method: 'UPI_GPAY', days: 4 },
    { slug: 'court-low-sneakers', status: OrderStatus.SHIPPED, paymentStatus: PaymentStatus.PAID, method: 'CREDIT_CARD', days: 7 },
    { slug: 'mechanical-keyboard', status: OrderStatus.DELIVERED, paymentStatus: PaymentStatus.PAID, method: 'DEBIT_CARD', days: 18 },
    { slug: 'metro-crossbody', status: OrderStatus.DELIVERED, paymentStatus: PaymentStatus.PAID, method: 'UPI_PHONEPE', days: 31 },
  ];
  if (demoCustomer) for (const [index, orderInfo] of history.entries()) {
    const product = productsBySlug.get(orderInfo.slug);
    const variant = product?.variants[0];
    if (!product || !variant) continue;
    const total = variant.priceCents;
    const orderData = {
      orderNumber: `NX-DEMO-${String(index + 1).padStart(4, '0')}`,
      userId: demoCustomer.id,
      status: orderInfo.status,
      paymentStatus: orderInfo.paymentStatus,
      subtotalCents: total,
      couponDiscountCents: 0,
      paymentDiscountCents: 0,
      shippingCents: 0,
      totalCents: total,
      paymentMethod: orderInfo.method,
      paymentRef: orderInfo.paymentStatus === PaymentStatus.PAID ? `DEMO-HISTORY-${index + 1}` : null,
      shippingName: demoCustomer.name,
      shippingPhone: demoCustomer.phone!,
      shippingEmail: demoCustomer.email,
      shippingAddress: '42 Market Road',
      shippingCity: 'Bengaluru',
      shippingPostalCode: '560001',
      shippingCountry: 'India',
      idempotencyKey: `demo-seed-${index + 1}`,
      createdAt: new Date(Date.now() - orderInfo.days * 86400000),
    };
    const item = {
      productId: product.id,
      variantId: variant.id,
      productName: product.name,
      variantName: variant.name,
      sku: variant.sku,
      unitPriceCents: variant.priceCents,
      quantity: 1,
    };
    await prisma.order.upsert({
      where: { orderNumber: orderData.orderNumber },
      update: { ...orderData, items: { deleteMany: {}, create: item } },
      create: { ...orderData, items: { create: item } },
    });
  }

  if (demoCustomer) {
    const customerCart = await prisma.cart.findUniqueOrThrow({ where: { userId: demoCustomer.id } });
    for (const slug of ['sonic-pro-headphones', 'studio-buds']) {
      const product = productsBySlug.get(slug);
      const variant = product?.variants.find((v) => v.stock > 0);
      if (!product || !variant) continue;
      await prisma.cartItem.upsert({
        where: { cartId_variantId: { cartId: customerCart.id, variantId: variant.id } },
        update: {},
        create: { cartId: customerCart.id, variantId: variant.id, quantity: 1 },
      });
    }
  }

  console.log(`Seed complete: ${catalog.categories.length} categories, ${productsBySlug.size} products, ${catalog.demoReviews.length} sample reviews, ${coupons.length} coupons${demoCustomer ? ', 5 demo orders and accounts' : ''}.`);
}

main().catch((error) => {
  console.error('Seed failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
