export type Variant = { id: string; sku: string; name: string; colorHex: string; priceCents: number; stock: number; isActive?: boolean };
export type Product = { id?: string; name: string; slug: string; brand: string; description: string; mrpCents: number; priceCents: number; rating: number; reviewCount: number; imageUrl: string; images: string[]; category: { name: string; slug: string; accentColor?: string }; isFeatured: boolean; variants: Variant[] };
export type CartLine = { variantId: string; quantity: number; product: Product; variant: Variant };

