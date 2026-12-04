'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Check, Heart, Plus, Star, X } from 'lucide-react';
import type { Product } from '@/types';
import { useCart } from '@/store/cart';
import { api } from '@/lib/api';
import { formatINR } from '@/lib/catalog';
import { ProductPhoto } from './ProductPhoto';

export function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const add = useCart((state) => state.add);
  const saved = useCart((state) => state.savedSlugs.includes(product.slug));
  const toggleSaved = useCart((state) => state.toggleSaved);
  const [added, setAdded] = useState(false);
  const [quickView, setQuickView] = useState(false);
  const variant = product.variants.find((option) => option.stock > 0);
  const percent = product.discountPercent ?? Math.round((1 - product.priceCents / product.mrpCents) * 100);

  const toggleWishlist = () => {
    toggleSaved(product.slug);
    void api(`/wishlist/${product.slug}`, { method: saved ? 'DELETE' : 'POST' }).catch(() => undefined);
  };
  const addToCart = () => {
    if (!variant) return;
    add(product, variant.id);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1400);
  };

  return <>
    <article className="product-card" style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}>
      <div className="product-media">
        <Link className="product-image" href={`/products/${product.slug}`} aria-label={`View ${product.name}`}>
          <ProductPhoto src={product.imageUrl} alt={`${product.brand} ${product.name}`} />
          <span className="product-tag">{product.isBestseller ? 'BESTSELLER' : product.isNew ? 'JUST ADDED' : `${percent}% OFF`}</span>
        </Link>
        <button className={`card-heart ${saved ? 'is-saved' : ''}`} onClick={toggleWishlist} aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'} aria-pressed={saved}><Heart size={17} fill={saved ? 'currentColor' : 'none'} /></button>
        <button className="quick-view" onClick={() => setQuickView(true)}>Quick view <span>↗</span></button>
      </div>
      <div className="product-info">
        <span className="product-brand">{product.brand}</span>
        <Link href={`/products/${product.slug}`} className="product-name">{product.name}</Link>
        <span className="card-rating"><span className="rating-pill"><Star size={12} fill="currentColor" /> {product.rating.toFixed(1)}</span><span>{product.reviewCount.toLocaleString()} reviews</span>{product.ratingsDemoOnly && <small>Demo data</small>}{product.includesDemoRatings && !product.ratingsDemoOnly && <small>Includes demo data</small>}</span>
        <div className="price-row"><span className="price">{formatINR(product.priceCents)}</span><s>{formatINR(product.mrpCents)}</s><span className="save-pill">{percent}% off</span></div>
        <p className="card-delivery">Free delivery <span>·</span> Easy returns</p>
        <div className="card-bottom">
          <span className={variant && variant.stock < 4 ? 'stock-low' : 'stock-good'}><i />{variant ? (variant.stock < 4 ? `${variant.stock} left` : 'In stock') : 'Out of stock'}</span>
          <button className={`add-mini ${added ? 'is-added' : ''}`} disabled={!variant} onClick={addToCart} aria-label={`Add ${product.name} to cart`}>{added ? <><Check size={14} /> Added</> : <><Plus size={14} /> Add</>}</button>
        </div>
      </div>
    </article>
    {quickView && <div className="quick-view-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setQuickView(false); }}>
      <section className="quick-view-dialog" role="dialog" aria-modal="true" aria-label={`Quick view: ${product.name}`}>
        <button className="quick-view-close" onClick={() => setQuickView(false)} aria-label="Close quick view"><X size={18} /></button>
        <Link href={`/products/${product.slug}`} className="quick-view-photo" onClick={() => setQuickView(false)}><ProductPhoto src={product.imageUrl} alt={`${product.brand} ${product.name}`} /></Link>
        <div className="quick-view-copy"><span className="product-brand">{product.brand}</span><h2>{product.name}</h2><p className="card-rating"><span className="rating-pill"><Star size={12} fill="currentColor" /> {product.rating.toFixed(1)}</span>{product.reviewCount} reviews{product.ratingsDemoOnly ? ' · demo data' : product.includesDemoRatings ? ' · includes demo data' : ''}</p><p>{product.description}</p><b className="quick-view-price">{formatINR(product.priceCents)}</b><div className="quick-view-actions"><button className="button button-coral" onClick={addToCart} disabled={!variant}>{added ? 'Added to cart' : 'Add to cart'}</button><button className={`heart-button ${saved ? 'is-saved' : ''}`} onClick={toggleWishlist} aria-label="Toggle wishlist"><Heart size={17} fill={saved ? 'currentColor' : 'none'} /></button><Link className="text-link" href={`/products/${product.slug}`} onClick={() => setQuickView(false)}>Full details →</Link></div></div>
      </section>
    </div>}
  </>;
}
