import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { prisma } from './config/prisma';
import { errorHandler, notFound } from './middleware/errors';
import { requireAdmin, requireAuth } from './middleware/auth';
import { authRouter } from './routes/auth';
import { accountRouter } from './routes/account';
import { catalogRouter } from './routes/catalog';
import { reviewsRouter } from './routes/reviews';
import { wishlistRouter } from './routes/wishlist';
import { cartRouter } from './routes/cart';
import { checkoutRouter, ordersRouter } from './routes/checkout';
import { adminRouter } from './routes/admin';

export const app = express();
app.disable('x-powered-by');
app.use(helmet({ contentSecurityPolicy: { directives: { defaultSrc: ["'self'"], scriptSrc: ["'self'", "'unsafe-inline'"], styleSrc: ["'self'", "'unsafe-inline'"], imgSrc: ["'self'", 'data:', 'https:'], connectSrc: ["'self'"], objectSrc: ["'none'"], frameAncestors: ["'none'"] } } }));
app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false }));
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false, skip: (req) => req.path === '/health' }));
app.get('/', (_req, res) => res.json({ ok: true, service: 'nexamart-api', health: '/health', docs: '/api/docs' }));
const databaseHealth = async (_req: express.Request, res: express.Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ ok: true, service: 'nexamart-api', database: 'connected' });
  } catch {
    res.status(503).json({ ok: false, service: 'nexamart-api', database: 'unavailable' });
  }
};
app.get('/health', databaseHealth);
app.get('/api/health', databaseHealth);
app.use('/api/auth', authRouter);
app.use('/api/account', requireAuth, accountRouter);
app.use('/api', catalogRouter);
app.use('/api', reviewsRouter);
app.use('/api/cart', requireAuth, cartRouter);
app.use('/api/wishlist', requireAuth, wishlistRouter);
app.use('/api', requireAuth, checkoutRouter);
app.use('/api/orders', requireAuth, ordersRouter);
app.use('/api/admin', requireAuth, requireAdmin, adminRouter);
const openapi = { openapi: '3.0.3', info: { title: 'NexaMart API', version: '1.0.0', description: 'NexaMart storefront and order API. Sample ratings are identified as demo data; checkout payments are simulated.' }, servers: [{ url: `http://localhost:${env.PORT}` }], components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } } }, paths: { '/health': { get: { summary: 'Service health check' } }, '/api/categories': { get: { summary: 'List product categories' } }, '/api/products': { get: { summary: 'Search, filter, sort, and paginate active products' } }, '/api/products/suggestions': { get: { summary: 'Search catalog suggestions' } }, '/api/products/{slug}/images': { get: { summary: 'List a product image gallery' } }, '/api/products/{slug}/reviews': { get: { summary: 'List customer and demo reviews' }, post: { summary: 'Submit a review after a delivered purchase', security: [{ bearerAuth: [] }] } }, '/api/reviews/{reviewId}': { patch: { summary: 'Edit an owned review', security: [{ bearerAuth: [] }] }, delete: { summary: 'Delete an owned review or admin moderated review', security: [{ bearerAuth: [] }] } }, '/api/reviews/{reviewId}/helpful': { post: { summary: 'Toggle a helpful vote', security: [{ bearerAuth: [] }] } }, '/api/wishlist': { get: { summary: 'Read account wishlist', security: [{ bearerAuth: [] }] } }, '/api/wishlist/{slug}': { post: { summary: 'Save a product to a wishlist', security: [{ bearerAuth: [] }] }, delete: { summary: 'Remove a product from a wishlist', security: [{ bearerAuth: [] }] } }, '/api/checkout/quote': { post: { summary: 'Calculate server-side checkout totals', security: [{ bearerAuth: [] }] } }, '/api/orders/checkout': { post: { summary: 'Create order using an idempotency key', security: [{ bearerAuth: [] }] } }, '/api/admin/reviews': { get: { summary: 'List reviews for moderation', security: [{ bearerAuth: [] }] } }, '/api/admin/reviews/{reviewId}/moderation': { patch: { summary: 'Publish or hide a review', security: [{ bearerAuth: [] }] } }, '/api/admin/overview': { get: { summary: 'Admin KPIs', security: [{ bearerAuth: [] }] } } } };
app.get('/api/docs.json', (_req,res)=>res.json(openapi));
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openapi));
app.use(notFound);
app.use(errorHandler);

