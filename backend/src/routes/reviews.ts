import { Router } from 'express';
import { prisma } from '../config/prisma';
import { ApiError } from '../middleware/errors';
import { requireAuth } from '../middleware/auth';
import { reviewCreateSchema, reviewPatchSchema } from '../validators';
import { refreshProductReviewSummary } from '../services/reviews';

export const reviewsRouter = Router();

reviewsRouter.get('/products/:slug/reviews', async (req, res) => {
  const product = await prisma.product.findFirst({ where: { slug: String(req.params.slug), isActive: true }, select: { id: true } });
  if (!product) throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'This product is no longer available.');

  const page = Math.max(1, Math.floor(Number(req.query.page) || 1));
  const limit = Math.min(20, Math.max(1, Math.floor(Number(req.query.limit) || 10)));
  const rating = Number(req.query.rating);
  const where = {
    productId: product.id,
    isPublished: true,
    ...(Number.isInteger(rating) && rating >= 1 && rating <= 5 ? { rating } : {}),
  };
  const sort = String(req.query.sort || 'helpful');
  const orderBy: any = sort === 'highest' ? [{ rating: 'desc' }, { createdAt: 'desc' }]
    : sort === 'lowest' ? [{ rating: 'asc' }, { createdAt: 'desc' }]
      : sort === 'newest' ? { createdAt: 'desc' }
        : [{ helpfulVotes: { _count: 'desc' } }, { createdAt: 'desc' }];

  const [reviews, total, summary, distribution, demoCount] = await Promise.all([
    prisma.productReview.findMany({ where, include: { _count: { select: { helpfulVotes: true } } }, orderBy, skip: (page - 1) * limit, take: limit }),
    prisma.productReview.count({ where }),
    prisma.productReview.aggregate({ where: { productId: product.id, isPublished: true }, _avg: { rating: true }, _count: { _all: true } }),
    prisma.productReview.groupBy({ by: ['rating'], where: { productId: product.id, isPublished: true }, _count: { _all: true } }),
    prisma.productReview.count({ where: { productId: product.id, isPublished: true, isDemo: true } }),
  ]);
  res.json({
    reviews,
    summary: { averageRating: summary._avg.rating ?? 0, total: summary._count._all, demoOnly: summary._count._all > 0 && demoCount === summary._count._all, includesDemo: demoCount > 0 },
    distribution: Array.from({ length: 5 }, (_, index) => {
      const stars = 5 - index;
      return { stars, count: distribution.find((row) => row.rating === stars)?._count._all ?? 0 };
    }),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

reviewsRouter.post('/products/:slug/reviews', requireAuth, async (req, res) => {
  const input = reviewCreateSchema.parse(req.body);
  const product = await prisma.product.findFirst({ where: { slug: String(req.params.slug), isActive: true } });
  if (!product) throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'This product is no longer available.');
  const deliveredOrderItem = await prisma.orderItem.findFirst({
    where: { productId: product.id, order: { userId: req.user!.id, status: 'DELIVERED' } },
    select: { id: true },
  });
  if (!deliveredOrderItem) throw new ApiError(403, 'PURCHASE_REQUIRED', 'A delivered order is required before you can review this product.');
  const existing = await prisma.productReview.findUnique({ where: { productId_userId: { productId: product.id, userId: req.user!.id } } });
  if (existing) throw new ApiError(409, 'REVIEW_EXISTS', 'You have already reviewed this product. You can edit your existing review.');
  const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id }, select: { name: true } });
  const review = await prisma.productReview.create({
    data: { productId: product.id, userId: req.user!.id, authorName: user.name, rating: input.rating, title: input.title, body: input.body, isDemo: false, isVerifiedPurchase: true, isPublished: true },
  });
  await refreshProductReviewSummary(product.id);
  res.status(201).json({ review });
});

reviewsRouter.patch('/reviews/:reviewId', requireAuth, async (req, res) => {
  const input = reviewPatchSchema.parse(req.body);
  const review = await prisma.productReview.findUnique({ where: { id: String(req.params.reviewId) } });
  if (!review || review.isDemo || review.userId !== req.user!.id) throw new ApiError(404, 'REVIEW_NOT_FOUND', 'Your review could not be found.');
  const updated = await prisma.productReview.update({ where: { id: review.id }, data: input });
  await refreshProductReviewSummary(review.productId);
  res.json({ review: updated });
});

reviewsRouter.delete('/reviews/:reviewId', requireAuth, async (req, res) => {
  const review = await prisma.productReview.findUnique({ where: { id: String(req.params.reviewId) } });
  if (!review || (review.userId !== req.user!.id && req.user!.role !== 'ADMIN')) throw new ApiError(404, 'REVIEW_NOT_FOUND', 'This review could not be found.');
  await prisma.productReview.delete({ where: { id: review.id } });
  await refreshProductReviewSummary(review.productId);
  res.json({ ok: true });
});

reviewsRouter.post('/reviews/:reviewId/helpful', requireAuth, async (req, res) => {
  const review = await prisma.productReview.findFirst({ where: { id: String(req.params.reviewId), isPublished: true }, select: { id: true, userId: true } });
  if (!review) throw new ApiError(404, 'REVIEW_NOT_FOUND', 'This review is no longer available.');
  if (review.userId === req.user!.id) throw new ApiError(400, 'OWN_REVIEW_VOTE', 'You cannot vote on your own review.');
  const prior = await prisma.reviewHelpfulVote.findUnique({ where: { reviewId_userId: { reviewId: review.id, userId: req.user!.id } } });
  if (prior) await prisma.reviewHelpfulVote.delete({ where: { id: prior.id } });
  else await prisma.reviewHelpfulVote.create({ data: { reviewId: review.id, userId: req.user!.id } });
  const helpfulCount = await prisma.reviewHelpfulVote.count({ where: { reviewId: review.id } });
  res.json({ helpfulCount, voted: !prior });
});
