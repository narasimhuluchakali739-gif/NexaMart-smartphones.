import { PrismaClient } from '@prisma/client';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import catalog from './catalog-data.json';

const prisma = new PrismaClient();

async function main() {
  const productSlugs = catalog.products.map(({ slug }) => slug);
  const categorySlugs = catalog.categories.map(({ slug }) => slug);
  const reviewKeys = catalog.demoReviews.map(({ key }) => key);
  const expectedSkus = catalog.products.flatMap((product) => product.variants.map((_, index) => skuFor(product.slug, index)));
  const [categories, products, reviews, activeRetiredProducts, activeRetiredCategories] = await Promise.all([
    prisma.category.findMany({ where: { slug: { in: categorySlugs } }, select: { slug: true, name: true, imageUrl: true, isActive: true } }),
    prisma.product.findMany({
      where: { slug: { in: productSlugs } },
      select: { slug: true, name: true, imageUrl: true, images: true, isActive: true, category: { select: { slug: true } }, variants: { select: { sku: true } }, gallery: { select: { sortOrder: true, url: true } } },
    }),
    prisma.productReview.findMany({ where: { seedKey: { in: reviewKeys } }, select: { seedKey: true } }),
    prisma.product.count({ where: { slug: { in: catalog.retiredProductSlugs }, isActive: true } }),
    prisma.category.count({ where: { slug: { in: catalog.retiredCategorySlugs }, isActive: true } }),
  ]);

  const categoriesFound = new Map(categories.map((category) => [category.slug, category]));
  const productsFound = new Map(products.map((product) => [product.slug, product]));
  const reviewsFound = new Set(reviews.map(({ seedKey }) => seedKey).filter((key): key is string => key !== null));
  const categoriesToSync = catalog.categories.filter((category) => {
    const saved = categoriesFound.get(category.slug);
    return !saved || saved.name !== category.name || saved.imageUrl !== category.imageUrl || !saved.isActive;
  });
  const productsToSync = catalog.products.filter((item) => {
    const saved = productsFound.get(item.slug);
    if (!saved) return true;
    const variants = new Set(saved.variants.map(({ sku }) => sku));
    const imagesByOrder = new Map(saved.gallery.map(({ sortOrder, url }) => [sortOrder, url]));
    return saved.name !== item.name || saved.imageUrl !== item.images[0] || !saved.isActive
      || saved.category.slug !== item.categorySlug
      || JSON.stringify(saved.images) !== JSON.stringify(item.images)
      || item.variants.some((_, index) => !variants.has(skuFor(item.slug, index)))
      || item.images.some((url, index) => imagesByOrder.get(index) !== url)
      || saved.gallery.length !== item.images.length;
  });
  const missingReviews = reviewKeys.filter((key) => !reviewsFound.has(key));
  const complete = categoriesToSync.length === 0 && productsToSync.length === 0 && missingReviews.length === 0
    && activeRetiredProducts === 0 && activeRetiredCategories === 0;

  if (complete) {
    console.log(`Electronics catalog is complete (${categoriesFound.size} departments, ${productsFound.size} products, ${reviewsFound.size} sample reviews); skipping the seed.`);
    return;
  }

  console.log(`Electronics catalog needs syncing (${categoriesToSync.length} departments, ${productsToSync.length} products or photos, ${missingReviews.length} sample reviews, ${activeRetiredProducts} retired products, ${activeRetiredCategories} retired departments).`);
  const compiledSeed = resolve(process.cwd(), 'dist/prisma/seed.js');
  const args = existsSync(compiledSeed)
    ? [compiledSeed]
    : ['node_modules/tsx/dist/cli.mjs', 'prisma/seed.ts'];
  execFileSync(process.execPath, args, {
    cwd: process.cwd(),
    stdio: 'inherit',
  });
}

function skuFor(slug: string, index: number) {
  const number = String(index + 1).padStart(2, '0');
  const legacyProductSlugs = new Set([
    'sonic-pro-headphones','studio-buds','boom-mini-speaker','pixel-smartwatch','active-band-2',
    'loop-wireless','court-low-sneakers','runner-knit','metro-crossbody','weekender-duffel',
    'desk-lamp-pro','mechanical-keyboard','mag-charge-stand','studio-backpack','portable-ssd',
  ]);
  if (legacyProductSlugs.has(slug) && slug !== 'studio-backpack') return `NX-${slug.slice(0, 6).toUpperCase()}-${number}`;
  if (slug === 'studio-backpack') return `NX-TRANSIT-${number}`;
  const hash = createHash('sha1').update(slug).digest('hex').slice(0, 5).toUpperCase();
  return `NX-${slug.replace(/[^a-z0-9]/gi, '').slice(0, 7).toUpperCase()}-${hash}-${number}`;
}

main()
  .catch((error) => {
    console.error('Initial catalog seed failed:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
