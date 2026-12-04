import { z } from 'zod';

export const registerSchema = z.object({ name: z.string().trim().min(2).max(100), email: z.string().trim().email().max(255), phone: z.string().trim().min(7).max(25).optional(), password: z.string().min(8).max(100) });
export const loginSchema = z.object({ email: z.string().trim().email(), password: z.string().min(1) });
export const reviewCreateSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(3).max(120),
  body: z.string().trim().min(20).max(2000),
});
export const reviewPatchSchema = reviewCreateSchema.partial().refine((data) => Object.keys(data).length > 0, 'Include at least one review field to update.');
export const reviewModerationSchema = z.object({ isPublished: z.boolean() });
export const cartItemSchema = z.object({ variantId: z.string().min(1), quantity: z.number().int().min(1).max(20) });
const variantSchema = z.object({ id: z.string().optional(), sku: z.string().trim().min(3).max(80), name: z.string().trim().min(1).max(80), colorHex: z.string().regex(/^#[\da-fA-F]{6}$/), priceCents: z.number().int().nonnegative().max(2_000_000_000), stock: z.number().int().nonnegative().max(100_000), isActive: z.boolean().optional() });
const productFields = {
  name: z.string().trim().min(2).max(160), slug: z.string().trim().min(2).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  brand: z.string().trim().min(1).max(100), description: z.string().trim().min(5).max(3000),
  mrpCents: z.number().int().positive().max(2_000_000_000), priceCents: z.number().int().positive().max(2_000_000_000),
  rating: z.number().min(0).max(5), reviewCount: z.number().int().nonnegative().max(10_000_000),
  imageUrl: z.string().startsWith('/').max(500), images: z.array(z.string().startsWith('/').max(500)).max(20),
  categoryId: z.string().min(1).max(100), isFeatured: z.boolean(), isActive: z.boolean(),
};
export const adminProductCreateSchema = z.object({ ...productFields, variants: z.array(variantSchema.omit({ id: true })).min(1).max(100) }).refine((product) => product.priceCents <= product.mrpCents, { path: ['priceCents'], message: 'Selling price cannot exceed the original price.' });
export const adminProductPatchSchema = z.object({ ...Object.fromEntries(Object.entries(productFields).map(([key, value]) => [key, value.optional()])), variants: z.array(variantSchema).max(100).optional() }).refine((data) => Object.keys(data).length > 0, 'Include at least one field to update.');
export const quoteSchema = z.object({ couponCode: z.string().trim().toUpperCase().max(40).optional().nullable(), paymentMethod: z.enum(['UPI_PAYTM','UPI_PHONEPE','UPI_GPAY','CREDIT_CARD','DEBIT_CARD','NET_BANKING','COD']).default('COD'), cardNetwork: z.enum(['HDFC','ICICI','AXIS_AMEX','STANDARD','VISA','MASTERCARD','RUPAY']).optional().nullable() });
export const checkoutSchema = quoteSchema.extend({ paymentOutcome: z.enum(['SUCCESS','DECLINED']).default('SUCCESS'), shipping: z.object({ name: z.string().trim().min(2).max(100), phone: z.string().trim().min(7).max(25), email: z.string().email(), address: z.string().trim().min(5).max(250), city: z.string().trim().min(2).max(100), postalCode: z.string().trim().min(3).max(20), country: z.string().trim().min(2).max(100) }) });

