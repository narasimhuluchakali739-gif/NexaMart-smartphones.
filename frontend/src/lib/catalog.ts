import catalog from './catalog-data.json';
import type { Product, Variant } from '@/types';

const categoryBySlug = new Map(catalog.categories.map((category) => [category.slug, category]));
const sampleReviews = new Map<string, typeof catalog.demoReviews>();
for (const review of catalog.demoReviews) sampleReviews.set(review.productSlug, [...(sampleReviews.get(review.productSlug) || []), review]);

export const demoProducts: Product[] = catalog.products.map((row) => {
  const reviews = sampleReviews.get(row.slug) || [];
  const rating = reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0;
  const category = categoryBySlug.get(row.categorySlug)!;
  const variants: Variant[] = row.variants.map((variant, index) => ({
    ...variant,
    id: `${row.slug}-variant-${index + 1}`,
    sku: `NX-${row.slug}-${index + 1}`,
    priceCents: row.priceCents,
    isActive: true,
  }));
  return {
    id: row.slug,
    slug: row.slug,
    name: row.name,
    brand: row.brand,
    description: row.description,
    mrpCents: row.mrpCents,
    priceCents: row.priceCents,
    discountPercent: row.discountPercent,
    rating,
    reviewCount: reviews.length,
    ratingsDemoOnly: reviews.length > 0,
    imageUrl: row.images[0],
    images: row.images,
    gallery: row.images.map((url, sortOrder) => ({ url, alt: `${row.name} product view ${sortOrder + 1}`, sortOrder })),
    highlights: row.highlights,
    specifications: row.specifications as unknown as Record<string, string>,
    deliveryEstimate: row.deliveryEstimate,
    returnPolicy: row.returnPolicy,
    returnDays: row.returnDays,
    sizes: row.sizes,
    category: { name: category.name, slug: category.slug, accentColor: category.accentColor },
    isFeatured: row.isFeatured,
    isBestseller: row.isBestseller,
    isTrending: row.isTrending,
    isNew: row.isNew,
    variants,
  };
});

export const categories = catalog.categories.map((category) => category.name);
export const categoryRows = catalog.categories;
export const demoReviewsFor = (slug: string) => catalog.demoReviews.filter((review) => review.productSlug === slug).map((review) => ({
  id: review.key,
  productId: slug,
  authorName: review.authorName,
  rating: review.rating,
  title: review.title,
  body: review.body,
  isDemo: true,
  isVerifiedPurchase: false,
  createdAt: review.createdAt,
  _count: { helpfulVotes: 0 },
}));
export const productBySlug = (slug: string) => demoProducts.find((product) => product.slug === slug);
export const formatINR = (amountPaise: number) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
}).format(amountPaise / 100);
