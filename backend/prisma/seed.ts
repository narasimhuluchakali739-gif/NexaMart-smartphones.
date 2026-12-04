import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient, OrderStatus, PaymentStatus } from '@prisma/client';

const prisma = new PrismaClient();
const categories = [
  { name: 'Electronics & Audio', slug: 'electronics-audio', description: 'Sound that moves you, designed for every day.', accentColor: '#4F46E5', imageUrl: '/images/categories/audio.svg' },
  { name: 'Smart Wearables', slug: 'smart-wearables', description: 'Small details. Big possibilities.', accentColor: '#0891B2', imageUrl: '/images/categories/wearables.svg' },
  { name: 'Sneakers & Fashion', slug: 'sneakers-fashion', description: 'Fresh fits for wherever you are headed.', accentColor: '#EA580C', imageUrl: '/images/categories/fashion.svg' },
  { name: 'Bags & Carry', slug: 'bags-carry', description: 'Carry the things that take you further.', accentColor: '#059669', imageUrl: '/images/categories/bags.svg' },
  { name: 'Home & Desk Tech', slug: 'home-desk-tech', description: 'Make room for a better routine.', accentColor: '#7C3AED', imageUrl: '/images/categories/home.svg' },
];
const specs = [
  ['sonic-pro-headphones','Sonic Pro Wireless Headphones','Soundcore','Big, balanced sound and 55 hours of quiet comfort.','electronics-audio',12900,17900,4.8,2140,true,'headphones'],
  ['studio-buds','Studio Buds ANC','Nothing','Pocket-sized sound with adaptive noise cancelling.','electronics-audio',8900,11900,4.6,972,true,'earbuds'],
  ['boom-mini-speaker','Boom Mini Bluetooth Speaker','JBL','A little speaker with a surprisingly big weekend.','electronics-audio',5900,7900,4.7,1430,true,'speaker'],
  ['pixel-smartwatch','Pixel Fit Smartwatch','Fitbit','A brighter, simpler way to keep your day in rhythm.','smart-wearables',14900,19900,4.5,786,true,'watch'],
  ['active-band-2','Active Band 2','Amazfit','Your all-day training partner, down to the last mile.','smart-wearables',4900,6900,4.4,1102,false,'band'],
  ['loop-wireless','Loop Wireless Earbuds','Soundcore','Stay in your flow with a snug fit and clear calls.','electronics-audio',6900,8900,4.6,431,true,'earbuds'],
  ['court-low-sneakers','Court Low Sneakers','New Balance','A timeless court silhouette with everyday cushioning.','sneakers-fashion',10900,13900,4.7,816,true,'sneaker'],
  ['runner-knit','Cloud Runner Knit','On','Lightweight movement, made for all-day comfort.','sneakers-fashion',12500,15900,4.8,603,true,'sneaker'],
  ['metro-crossbody','Metro Crossbody Bag','Bellroy','Your daily essentials, carried with a lighter touch.','bags-carry',7500,9900,4.5,382,false,'bag'],
  ['weekender-duffel','Everywhere Weekender','Herschel','A roomy, considered companion for short escapes.','bags-carry',9900,12900,4.7,245,true,'bag'],
  ['desk-lamp-pro','Halo Desk Lamp Pro','BenQ','Soft, even light for a longer stretch of good work.','home-desk-tech',8200,10900,4.6,310,false,'lamp'],
  ['mechanical-keyboard','Keys Mechanical Keyboard','Keychron','A satisfying click, whether it is work or play.','home-desk-tech',11900,14900,4.8,722,true,'keyboard'],
  ['mag-charge-stand','Mag Charge Desk Stand','Anker','A tidy, quick charge and a better spot for your phone.','home-desk-tech',3900,5500,4.3,190,false,'charger'],
  ['studio-backpack','Transit Studio Backpack','Bellroy','A polished everyday pack with room for the good stuff.','bags-carry',13900,17900,4.7,167,true,'backpack'],
  ['portable-ssd','Pocket SSD 1TB','Samsung','Take your whole creative world along for the ride.','electronics-audio',8900,11900,4.8,544,true,'drive'],
] as const;
const colors = [
  { name: 'Midnight Blue', hex: '#243b67' }, { name: 'Sunset Coral', hex: '#fb7185' },
  { name: 'Forest Sage', hex: '#71958a' }, { name: 'Titanium Silver', hex: '#b9c1cf' }, { name: 'Obsidian', hex: '#252630' },
];
const photos: Record<string,string> = {
  'sonic-pro-headphones':'headphones-photo.jpg',
  'pixel-smartwatch':'watch-photo.jpg',
  'active-band-2':'watches-photo.jpg',
  'court-low-sneakers':'sneaker-photo.jpg',
  'studio-backpack':'backpack-photo.jpg',
};

async function main() {
  const adminHash = await bcrypt.hash('AdminPass123!', 12);
  const customerHash = await bcrypt.hash('CustomerPass123!', 12);
  const admin = await prisma.user.upsert({ where: { email: 'admin@nexamart.dev' }, update: { passwordHash: adminHash, role: 'ADMIN', name: 'NexaMart Admin' }, create: { email: 'admin@nexamart.dev', passwordHash: adminHash, name: 'NexaMart Admin', role: 'ADMIN' } });
  const customer = await prisma.user.upsert({ where: { email: 'customer@nexamart.dev' }, update: { passwordHash: customerHash, name: 'Jordan Lee', phone: '+1 415 555 0124' }, create: { email: 'customer@nexamart.dev', passwordHash: customerHash, name: 'Jordan Lee', phone: '+1 415 555 0124' } });
  void admin;
  await prisma.cart.upsert({ where: { userId: customer.id }, update: {}, create: { userId: customer.id } });
  const catMap = new Map<string, string>();
  for (const category of categories) {
    const saved = await prisma.category.upsert({ where: { slug: category.slug }, update: category, create: category });
    catMap.set(category.slug, saved.id);
  }
  const variants = new Map<string, { id: string; productId: string; sku: string; name: string; priceCents: number }>();
  for (const [i, s] of specs.entries()) {
    const [slug,name,brand,description,categorySlug,price,mrp,rating,reviewCount,isFeatured,art] = s;
    const primary = `/images/products/${photos[slug] ?? `${art}.svg`}`;
    const product = await prisma.product.upsert({ where: { slug }, update: { name,brand,description,categoryId:catMap.get(categorySlug)!,priceCents:price,mrpCents:mrp,rating,reviewCount,isFeatured,imageUrl:primary,images:[primary,`/images/products/${art}.svg`] }, create: { slug,name,brand,description,categoryId:catMap.get(categorySlug)!,priceCents:price,mrpCents:mrp,rating,reviewCount,isFeatured,imageUrl:primary,images:[primary,`/images/products/${art}.svg`] } });
    for (const [j,color] of colors.entries()) {
      const sku = `NX-${slug.slice(0,6).toUpperCase()}-${String(j+1).padStart(2,'0')}`;
      const stock = (i === 0 && j === 0) ? 1 : (i === 1 && j === 4) ? 0 : (6 + (i * 7 + j * 13) % 42);
      const variant = await prisma.productVariant.upsert({ where: { sku }, update: { name: color.name,colorHex:color.hex,priceCents:price }, create: { productId:product.id,sku,name:color.name,colorHex:color.hex,priceCents:price,stock } });
      variants.set(sku, { id: variant.id, productId: product.id, sku, name: color.name, priceCents: price });
    }
  }
  const couponRows = [
    { code:'WELCOME10',description:'A warm welcome · 10% off up to $25',type:'PERCENTAGE' as const,value:10,minOrderCents:2000,maxDiscountCents:2500,maxUses:null,expiresAt:null,isActive:true },
    { code:'MEGA20',description:'Go big · 20% off up to $50',type:'PERCENTAGE' as const,value:20,minOrderCents:10000,maxDiscountCents:5000,maxUses:null,expiresAt:null,isActive:true },
    { code:'FLAT15',description:'A little extra · $15 off',type:'FIXED' as const,value:1500,minOrderCents:6000,maxDiscountCents:1500,maxUses:null,expiresAt:null,isActive:true },
    { code:'EXPIRED50',description:'Expired sample coupon',type:'PERCENTAGE' as const,value:50,minOrderCents:0,maxDiscountCents:10000,maxUses:null,expiresAt:new Date('2020-01-01T00:00:00Z'),isActive:true },
    { code:'SOLDOUT99',description:'Fully redeemed sample coupon',type:'PERCENTAGE' as const,value:99,minOrderCents:0,maxDiscountCents:10000,maxUses:1,usedCount:1,expiresAt:null,isActive:true },
  ];
  for (const coupon of couponRows) {
    const { code, ...update } = coupon;
    await prisma.coupon.upsert({ where: { code }, update, create: coupon });
  }
  const customerCart = await prisma.cart.findUniqueOrThrow({ where: { userId: customer.id } });
  const headphones = variants.get('NX-SONIC--01') ?? [...variants.values()][0];
  const buds = [...variants.values()][5];
  if (headphones) await prisma.cartItem.upsert({ where: { cartId_variantId: { cartId:customerCart.id,variantId:headphones.id } }, update: {}, create: { cartId: customerCart.id,variantId:headphones.id,quantity:1 } });
  if (buds) await prisma.cartItem.upsert({ where: { cartId_variantId: { cartId:customerCart.id,variantId:buds.id } }, update: {}, create: { cartId: customerCart.id,variantId:buds.id,quantity:1 } });
  const history = [
    { status:OrderStatus.PENDING,paymentStatus:PaymentStatus.PENDING_COD,sku:'NX-SONIC--01',method:'COD',days:1 },
    { status:OrderStatus.CONFIRMED,paymentStatus:PaymentStatus.PAID,sku:'NX-STUDIO-01',method:'UPI_GPAY',days:4 },
    { status:OrderStatus.SHIPPED,paymentStatus:PaymentStatus.PAID,sku:'NX-COURT--01',method:'CREDIT_CARD',days:7 },
    { status:OrderStatus.DELIVERED,paymentStatus:PaymentStatus.PAID,sku:'NX-KEYS-M-01',method:'DEBIT_CARD',days:18 },
    { status:OrderStatus.DELIVERED,paymentStatus:PaymentStatus.PAID,sku:'NX-METRO--01',method:'UPI_PHONEPE',days:31 },
  ];
  for (const [index,entry] of history.entries()) {
    const variant = variants.get(entry.sku) ?? [...variants.values()][index];
    if (!variant) continue;
    const total = variant.priceCents;
    const orderData = {
      orderNumber:`NX-DEMO-${String(index+1).padStart(4,'0')}`,userId:customer.id,status:entry.status,paymentStatus:entry.paymentStatus,
      subtotalCents:total,couponDiscountCents:0,paymentDiscountCents:0,shippingCents:0,totalCents:total,
      paymentMethod:entry.method,paymentRef:entry.paymentStatus===PaymentStatus.PAID?`DEMO-HISTORY-${index+1}`:null,
      shippingName:customer.name,shippingPhone:customer.phone!,shippingEmail:customer.email,shippingAddress:'128 Market Street',shippingCity:'San Francisco',shippingPostalCode:'94103',shippingCountry:'United States',
      idempotencyKey:`demo-seed-${index+1}`,createdAt:new Date(Date.now()-entry.days*86400000),
    };
    const item = { productId:variant.productId,variantId:variant.id,productName:specs.find(p=>entry.sku.startsWith(`NX-${p[0].slice(0,6).toUpperCase()}-`))?.[1] ?? 'NexaMart product',variantName:variant.name,sku:variant.sku,unitPriceCents:variant.priceCents,quantity:1 };
    await prisma.order.upsert({ where:{orderNumber:orderData.orderNumber},update:{},create:{...orderData,items:{create:item}} });
  }
  console.log(`Seed complete: ${categories.length} categories, ${specs.length} products, ${variants.size} variants, ${couponRows.length} coupons, 5 historical orders.`);
}

main().catch((error) => { console.error('Seed failed:', error instanceof Error ? error.message : error); process.exitCode = 1; }).finally(() => prisma.$disconnect());

