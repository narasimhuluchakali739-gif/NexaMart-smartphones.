export type Variant = {
  id: string;
  sku: string;
  name: string;
  color: string;
  colorHex: string;
  size?: string | null;
  priceCents: number;
  stock: number;
  isActive?: boolean;
};

export type ProductImage = { id?: string; url: string; alt: string; sortOrder: number };

export type Category = { id: string; name: string; slug: string; description: string; accentColor: string; imageUrl: string; productCount: number };

export type Product = {
  id?: string;
  name: string;
  slug: string;
  brand: string;
  description: string;
  mrpCents: number;
  priceCents: number;
  discountPercent?: number;
  rating: number;
  reviewCount: number;
  ratingsDemoOnly?: boolean;
  includesDemoRatings?: boolean;
  imageUrl: string;
  images: string[];
  gallery?: ProductImage[];
  highlights?: string[];
  specifications?: Record<string, string> | null;
  deliveryEstimate?: string;
  returnPolicy?: string;
  returnDays?: number;
  sizes?: string[];
  category: { name: string; slug: string; accentColor?: string };
  isFeatured: boolean;
  isBestseller?: boolean;
  isTrending?: boolean;
  isNew?: boolean;
  variants: Variant[];
};

export type CartLine = { variantId: string; quantity: number; product: Product; variant: Variant };

export type ProductReview = {
  id: string;
  productId: string;
  userId?: string | null;
  authorName: string;
  rating: number;
  title: string;
  body: string;
  isDemo: boolean;
  isVerifiedPurchase: boolean;
  createdAt: string;
  _count?: { helpfulVotes: number };
};
