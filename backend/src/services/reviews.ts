import { prisma } from '../config/prisma';

export async function refreshProductReviewSummary(productId: string) {
  const summary = await prisma.productReview.aggregate({
    where: { productId, isPublished: true },
    _avg: { rating: true },
    _count: { _all: true },
  });
  return prisma.product.update({
    where: { id: productId },
    data: { rating: summary._avg.rating ?? 0, reviewCount: summary._count._all },
  });
}
