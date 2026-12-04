'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Check, ChevronDown, ChevronLeft, ChevronRight, Star, ThumbsUp } from 'lucide-react';
import { api } from '@/lib/api';
import { demoReviewsFor } from '@/lib/catalog';
import type { ProductReview } from '@/types';

type ReviewSummary = { averageRating: number; total: number; demoOnly: boolean; includesDemo?: boolean };
type ReviewPayload = {
  reviews: ProductReview[];
  summary: ReviewSummary;
  distribution: { stars: number; count: number }[];
  pagination: { page: number; pages: number; total: number };
};
type Account = { id: string; name: string };

function Stars({ value, size = 15 }: { value: number; size?: number }) {
  return <span className="review-star-row" aria-label={`${value.toFixed(1)} out of 5 stars`}>{[1,2,3,4,5].map((n) => <Star key={n} size={size} fill={n <= Math.round(value) ? 'currentColor' : 'none'} />)}</span>;
}

export function ProductReviews({ slug, initialRating, initialCount }: { slug: string; initialRating: number; initialCount: number }) {
  const [sort, setSort] = useState('helpful');
  const [ratingFilter, setRatingFilter] = useState('');
  const [page, setPage] = useState(1);
  const [payload, setPayload] = useState<ReviewPayload | null>(null);
  const [account, setAccount] = useState<Account | null>(null);
  const [editing, setEditing] = useState<ProductReview | null>(null);
  const [draft, setDraft] = useState({ rating: 5, title: '', body: '' });
  const [note, setNote] = useState('');
  const [posting, setPosting] = useState(false);

  const loadReviews = useCallback(async () => {
    const params = new URLSearchParams({ page: String(page), limit: '8', sort });
    if (ratingFilter) params.set('rating', ratingFilter);
    try {
      const response = await api<ReviewPayload>(`/products/${slug}/reviews?${params}`);
      setPayload(response);
    } catch {
      const all = demoReviewsFor(slug).sort((a, b) => sort === 'lowest' ? a.rating-b.rating : sort === 'highest' ? b.rating-a.rating : new Date(b.createdAt).getTime()-new Date(a.createdAt).getTime());
      const visible = all.filter((review) => !ratingFilter || review.rating === Number(ratingFilter));
      const averageRating = all.length ? all.reduce((sum, review) => sum + review.rating, 0) / all.length : initialRating;
      setPayload({
        reviews: visible.slice((page-1)*8, page*8),
        summary: { averageRating, total: all.length, demoOnly: all.length > 0, includesDemo: all.length > 0 },
        distribution: Array.from({ length: 5 }, (_, i) => ({ stars: 5-i, count: all.filter((review) => review.rating === 5-i).length })),
        pagination: { page, pages: Math.max(1, Math.ceil(visible.length/8)), total: visible.length },
      });
    }
  }, [slug, page, sort, ratingFilter, initialRating]);

  useEffect(() => { void loadReviews(); }, [loadReviews]);
  useEffect(() => { api<{ user: Account }>('/auth/me').then((result) => setAccount(result.user)).catch(() => setAccount(null)); }, []);

  const beginEdit = (review: ProductReview) => {
    setEditing(review);
    setDraft({ rating: review.rating, title: review.title, body: review.body });
    setNote('');
  };
  const saveReview = async (event: FormEvent) => {
    event.preventDefault();
    setPosting(true);
    setNote('');
    try {
      await api(editing ? `/reviews/${editing.id}` : `/products/${slug}/reviews`, {
        method: editing ? 'PATCH' : 'POST',
        body: JSON.stringify(draft),
      });
      setDraft({ rating: 5, title: '', body: '' });
      setEditing(null);
      setPage(1);
      setNote(editing ? 'Your review was updated.' : 'Thanks — your review is live.');
      await loadReviews();
    } catch (error) {
      setNote(error instanceof Error ? error.message : 'Your review could not be saved.');
    } finally {
      setPosting(false);
    }
  };
  const deleteReview = async (review: ProductReview) => {
    if (!window.confirm('Delete your review?')) return;
    try {
      await api(`/reviews/${review.id}`, { method: 'DELETE' });
      setNote('Your review was deleted.');
      await loadReviews();
    } catch (error) {
      setNote(error instanceof Error ? error.message : 'Your review could not be deleted.');
    }
  };
  const helpful = async (review: ProductReview) => {
    try {
      await api(`/reviews/${review.id}/helpful`, { method: 'POST' });
      await loadReviews();
    } catch (error) {
      setNote(error instanceof Error ? error.message : 'Sign in to mark a review helpful.');
    }
  };

  const summary = payload?.summary;
  const distribution = payload?.distribution || [];
  return <section className="product-reviews" id="reviews">
    <div className="reviews-heading"><div><span className="eyebrow">CUSTOMER NOTES</span><h2>Reviews &amp; ratings</h2></div><a className="text-link" href="#review-form">Write a review <ChevronDown size={14}/></a></div>
    {summary?.demoOnly && <div className="demo-review-notice"><b>Sample data for this demo.</b> These seeded reviews are illustrative test content, not genuine customer feedback or verified purchases.</div>}
    {summary?.includesDemo && !summary.demoOnly && <div className="demo-review-notice">Some entries are sample demo reviews; each is labelled. They are not genuine verified customer feedback.</div>}
    <div className="review-summary">
      <div className="review-average"><b>{(summary?.averageRating ?? initialRating).toFixed(1)}<small>/5</small></b><Stars value={summary?.averageRating ?? initialRating} /><span>{summary?.total ?? initialCount} reviews</span></div>
      <div className="rating-breakdown">{[5,4,3,2,1].map((stars) => {
        const count = distribution.find((item) => item.stars === stars)?.count || 0;
        const total = summary?.total || 0;
        return <button key={stars} className={`rating-bar-row ${ratingFilter===String(stars)?'active':''}`} onClick={() => { setRatingFilter(ratingFilter===String(stars)?'':String(stars)); setPage(1); }} aria-label={`Filter ${stars} star reviews`}><span>{stars} <Star size={11} fill="currentColor"/></span><i><b style={{ width: `${total ? count/total*100 : 0}%` }}/></i><small>{count}</small></button>;
      })}</div>
      <div className="review-summary-note"><b>Share your experience</b><span>Only customers with a delivered order can post a review.</span><a className="button button-dark" href="#review-form">Write a review</a></div>
    </div>

    <div className="review-tools"><span>{payload?.pagination.total ?? 0} reviews</span><label>Sort <select value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }}><option value="helpful">Most helpful</option><option value="newest">Most recent</option><option value="highest">Highest rated</option><option value="lowest">Lowest rated</option></select></label>{ratingFilter && <button className="plain-action" onClick={() => { setRatingFilter(''); setPage(1); }}>Clear {ratingFilter} star filter ×</button>}</div>
    <div className="review-list">{payload?.reviews.map((review) => <article className="review-card" key={review.id}>
      <div className="review-author"><span className="review-avatar">{review.authorName.slice(0,1).toUpperCase()}</span><div><b>{review.authorName}</b><small>{new Date(review.createdAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</small></div>{review.isDemo ? <span className="review-badge demo">Sample review</span> : review.isVerifiedPurchase ? <span className="review-badge"><Check size={12}/>Verified purchase</span> : null}</div>
      <Stars value={review.rating}/><h3>{review.title}</h3><p>{review.body}</p>
      <div className="review-card-actions"><button onClick={() => void helpful(review)}><ThumbsUp size={14}/> Helpful ({review._count?.helpfulVotes ?? 0})</button>{account?.id===review.userId && !review.isDemo && <><button onClick={() => beginEdit(review)}>Edit</button><button onClick={() => void deleteReview(review)}>Delete</button></>}</div>
    </article>)}</div>
    {payload?.reviews.length === 0 && <div className="empty-inline">No reviews match that filter yet.</div>}
    {payload && payload.pagination.pages>1 && <div className="review-pagination"><button disabled={page<=1} onClick={() => setPage((n) => Math.max(1,n-1))}><ChevronLeft size={16}/> Previous</button><span>Page {page} of {payload.pagination.pages}</span><button disabled={page>=payload.pagination.pages} onClick={() => setPage((n) => Math.min(payload.pagination.pages,n+1))}>Next <ChevronRight size={16}/></button></div>}

    <form id="review-form" className="review-form" onSubmit={saveReview}>
      <div><span className="eyebrow">{editing ? 'EDIT YOUR REVIEW' : 'BOUGHT THIS FIND?'}</span><h3>{editing ? 'Update your review' : 'Tell us how it went'}</h3><p>Reviews are accepted after a delivered NexaMart order. One review per customer for each product.</p></div>
      <div className="review-form-fields"><label>Your rating<div className="rating-input">{[1,2,3,4,5].map((rating) => <button type="button" key={rating} onClick={() => setDraft((value) => ({ ...value, rating }))} aria-label={`${rating} stars`}><Star size={20} fill={rating<=draft.rating?'currentColor':'none'}/></button>)}</div></label><label>Review title<input required minLength={3} maxLength={120} value={draft.title} onChange={(event) => setDraft((value) => ({ ...value, title:event.target.value }))} placeholder="What stood out?"/></label><label>Your review<textarea required minLength={20} maxLength={2000} value={draft.body} onChange={(event) => setDraft((value) => ({ ...value, body:event.target.value }))} placeholder="Share the details that would help another shopper."/></label><button className="button button-coral" disabled={posting||!account}>{posting?'Saving…':editing?'Save changes':'Sign in and submit review'}</button>{!account && <small>Sign in to submit a review. The API checks delivered-order eligibility.</small>}{note && <p className="review-form-note">{note}</p>}</div>
    </form>
  </section>;
}
