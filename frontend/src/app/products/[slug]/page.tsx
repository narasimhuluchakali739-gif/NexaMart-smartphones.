'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { KeyboardEvent, TouchEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Heart, Minus, Plus, ShieldCheck, Star, Truck, X, ZoomIn } from 'lucide-react';
import { api } from '@/lib/api';
import { formatINR } from '@/lib/catalog';
import { useCart } from '@/store/cart';
import type { Product } from '@/types';
import { ProductCard } from '@/components/ProductCard';
import { ProductPhoto } from '@/components/ProductPhoto';
import { ProductReviews } from '@/components/ProductReviews';

export default function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const [product, setProduct] = useState<Product | undefined>();
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [imageIndex, setImageIndex] = useState(0);
  const [added, setAdded] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const touchStart = useRef<number | null>(null);
  const add = useCart((state) => state.add);
  const saved = useCart((state) => state.savedSlugs.includes(slug));
  const toggleSaved = useCart((state) => state.toggleSaved);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setProduct(undefined);
    setLoadError('');
    api<{ product: Product }>(`/products/${slug}`).then(async (result) => {
      if (!active) return;
      setProduct(result.product);
      const first = result.product.variants[0];
      setSelectedIndex(0);
      setSelectedSize(first?.size || result.product.sizes?.[0] || '');
      setSelectedColor(first?.color || first?.name || '');
      setImageIndex(0);
      const suggestions=await api<{products:Product[]}>(`/products?category=${encodeURIComponent(result.product.category.slug)}&limit=5&sort=popular`).catch(()=>({products:[]}));
      if(active)setRelated(suggestions.products.filter((item)=>item.slug!==result.product.slug).slice(0,4));
    }).catch((cause) => { if(active)setLoadError(cause instanceof Error?cause.message:'This product could not be loaded from the catalog.'); }).finally(()=>{if(active)setLoading(false)});
    return()=>{active=false};
  }, [slug]);

  const images = useMemo(() => {
    const gallery = product?.gallery?.length ? product.gallery.map((item) => item.url) : product?.images || [];
    return gallery.length ? gallery : product ? [product.imageUrl] : [];
  }, [product]);
  const variant = product?.sizes?.length
    ? product.variants.find((item) => item.size === selectedSize && item.color === selectedColor) ?? product.variants.find((item) => item.size === selectedSize) ?? product.variants[0]
    : product?.variants[selectedIndex] ?? product?.variants[0];

  useEffect(() => {
    if (!viewerOpen) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setViewerOpen(false);
      if (event.key === 'ArrowLeft') setImageIndex((index) => (index + images.length - 1) % images.length);
      if (event.key === 'ArrowRight') setImageIndex((index) => (index + 1) % images.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewerOpen, images.length]);

  if (loading) return <div className="wrap empty-state"><h2>Loading product details…</h2></div>;
  if (!product) return <div className="wrap empty-state"><h2>{loadError||'That good find is not available.'}</h2><Link className="button button-dark" href="/products">Browse everything</Link></div>;
  if (!variant) return <div className="wrap empty-state"><h2>This find is taking a little break.</h2><Link className="button button-dark" href="/products">Browse the edit</Link></div>;

  const percent = product.discountPercent ?? Math.round((1 - product.priceCents / product.mrpCents) * 100);
  const colors = [...new Map(product.variants.map((option) => [option.color || option.name, option])).values()];
  const addToBag = () => {
    for (let index = 0; index < quantity; index += 1) add(product, variant.id);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1400);
  };
  const buyNow = () => { addToBag(); router.push('/checkout'); };
  const toggleWishlist = () => {
    toggleSaved(product.slug);
    void api(`/wishlist/${product.slug}`, { method: saved ? 'DELETE' : 'POST' }).catch(() => undefined);
  };
  const selectImageBySwipe = (event: TouchEvent) => {
    if (touchStart.current === null) return;
    const delta = event.changedTouches[0].clientX - touchStart.current;
    if (Math.abs(delta) > 48) setImageIndex((current) => (current + (delta < 0 ? 1 : images.length - 1)) % images.length);
    touchStart.current = null;
  };
  const handleGalleryKey = (event: KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setViewerOpen(true); }
  };

  return <div className="wrap product-detail-page">
    <div className="breadcrumbs"><Link href="/">Home</Link> / <Link href={`/categories/${product.category.slug}`}>{product.category.name}</Link> / <span>{product.name}</span></div>
    <div className="detail-wrap">
      <div className="product-gallery">
        <div className="gallery-main" onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }} onTouchEnd={selectImageBySwipe}>
          <button className="gallery-open" onClick={() => setViewerOpen(true)} onKeyDown={handleGalleryKey} aria-label="Open full-screen product gallery"><ProductPhoto src={images[imageIndex]} alt={`${product.name}, image ${imageIndex + 1}`} priority/><span><ZoomIn size={16}/> View gallery</span></button>
          <button className="gallery-arrow previous" onClick={() => setImageIndex((index) => (index + images.length - 1) % images.length)} aria-label="Previous image"><ArrowLeft size={17}/></button>
          <button className="gallery-arrow next" onClick={() => setImageIndex((index) => (index + 1) % images.length)} aria-label="Next image"><ArrowRight size={17}/></button>
          <span className="gallery-count">{imageIndex+1} / {images.length}</span>
        </div>
        <div className="gallery-thumbs">{images.map((src, index) => <button key={`${src}-${index}`} className={imageIndex===index?'active':''} onClick={() => setImageIndex(index)} aria-label={`View product image ${index+1}`}><ProductPhoto src={src} alt=""/></button>)}</div>
        <div className="gallery-caption">Product photographs are illustrative for this demo catalog.</div>
      </div>
      <section className="detail-copy">
        <div className="detail-brand">{product.brand.toUpperCase()} <span>· {product.category.name}</span></div>
        <h1>{product.name}</h1>
        <a href="#reviews" className="detail-rating"><Star size={14} fill="currentColor"/>{product.rating.toFixed(1)}<span>· {product.reviewCount.toLocaleString()} reviews</span>{product.ratingsDemoOnly && <small>Demo reviews</small>}{product.includesDemoRatings && !product.ratingsDemoOnly && <small>Includes demo reviews</small>}</a>
        <p className="detail-desc">{product.description}</p>
        <div className="detail-price"><strong>{formatINR(variant.priceCents)}</strong><s>{formatINR(product.mrpCents)}</s><b>{percent}% off</b></div>
        <p className="tax-note">Inclusive of all taxes</p>
        <div className="detail-rule"/>
        {product.sizes?.length ? <>
          <div className="field-label">Select size <span>{selectedSize}</span></div>
          <div className="size-selector">{product.sizes.map((size) => <button key={size} className={selectedSize===size?'selected':''} onClick={() => { setSelectedSize(size); setQuantity(1); }}>{size}</button>)}</div>
          <div className="field-label color-label">Select colour <span>{selectedColor}</span></div>
          <div className="swatch-row">{colors.map((option) => <button key={option.color} aria-label={option.color} className={`swatch ${selectedColor===option.color?'selected':''}`} onClick={() => setSelectedColor(option.color)}><i style={{background:option.colorHex}}/><span>{option.color.split(' ')[0]}</span></button>)}</div>
        </> : <>
          <div className="field-label">Choose your colour <span>{variant.color || variant.name}</span></div>
          <div className="swatch-row">{product.variants.map((option, index) => <button key={option.id} aria-label={`${option.color || option.name}${option.stock===0?', out of stock':''}`} disabled={option.stock===0} onClick={() => { setSelectedIndex(index); setSelectedColor(option.color || option.name); setQuantity(1); }} className={`swatch ${selectedIndex===index?'selected':''}`}><i style={{background:option.colorHex}}/><span>{(option.color || option.name).split(' ')[0]}</span></button>)}</div>
        </>}
        <p className="stock-line">{variant.stock===0?'Currently out of stock.':variant.stock===1?'Only one left in this option.':variant.stock<5?`Only ${variant.stock} left in this option.`:'In stock and ready to ship.'}</p>
        <div className="delivery-card"><Truck size={19}/><div><b>{product.deliveryEstimate || 'Delivery in 2–4 days'}</b><span>Free delivery on orders above ₹5,000</span></div></div>
        <div className="detail-buy">
          <div className="quantity-control"><button aria-label="Decrease quantity" disabled={quantity<=1} onClick={() => setQuantity((count) => Math.max(1,count-1))}><Minus size={13}/></button><span>{quantity}</span><button aria-label="Increase quantity" disabled={quantity>=variant.stock} onClick={() => setQuantity((count) => Math.min(variant.stock,count+1))}><Plus size={13}/></button></div>
          <button className="button button-coral" disabled={!variant.stock} onClick={addToBag}>{added?<><Check size={16}/> Added to cart</>:<>Add to cart · {formatINR(variant.priceCents*quantity)} <ArrowRight size={15}/></>}</button>
          <button aria-label={saved?'Remove from wishlist':'Add to wishlist'} aria-pressed={saved} className={`heart-button ${saved?'is-saved':''}`} onClick={toggleWishlist}><Heart size={17} fill={saved?'currentColor':'none'}/></button>
        </div>
        <button className="button button-dark buy-now" disabled={!variant.stock} onClick={buyNow}>Buy now <ArrowRight size={15}/></button>
        <div className="detail-offer"><b>Payment offers:</b> up to 10% off with eligible cards, or ₹300 off with UPI on qualifying orders. Discounts are calculated at checkout.</div>
        <div className="detail-rule"/><div className="detail-promises"><span><Truck/>Free delivery over ₹5,000</span><span><ShieldCheck/>{product.returnPolicy || '10-day easy returns'}</span></div>
      </section>
    </div>

    <section className="product-information">
      <div className="highlights-panel"><span className="eyebrow">WHY YOU’LL LIKE IT</span><h2>Made for everyday use.</h2><ul>{(product.highlights || [product.description]).map((highlight) => <li key={highlight}><Check size={15}/>{highlight}</li>)}</ul></div>
      <div className="specs-panel"><span className="eyebrow">THE DETAILS</span><h2>Specifications</h2><dl>{Object.entries(product.specifications || {}).map(([key,value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}<div><dt>Delivery</dt><dd>{product.deliveryEstimate || '2–4 business days'}</dd></div><div><dt>Returns</dt><dd>{product.returnPolicy || '10-day easy returns'}</dd></div></dl></div>
    </section>

    <ProductReviews slug={product.slug} initialRating={product.rating} initialCount={product.reviewCount}/>

    {!!related.length&&<section className="related section"><div className="section-head"><div><span className="eyebrow">YOU MIGHT ALSO LIKE</span><h2>More good <em>company.</em></h2></div><Link className="text-link" href={`/categories/${product.category.slug}`}>Shop this category <ArrowRight size={14}/></Link></div><div className="product-grid">{related.map((item,index)=><ProductCard key={item.slug} product={item} index={index}/>)}</div></section>}

    {viewerOpen && <div className="gallery-viewer" role="dialog" aria-modal="true" aria-label={`${product.name} image gallery`} onMouseDown={(event) => { if (event.target === event.currentTarget) setViewerOpen(false); }} onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }} onTouchEnd={selectImageBySwipe}>
      <button className="viewer-close" onClick={() => setViewerOpen(false)} aria-label="Close gallery"><X size={22}/></button>
      <button className="viewer-arrow viewer-left" onClick={() => setImageIndex((index) => (index+images.length-1)%images.length)} aria-label="Previous image"><ArrowLeft/></button>
      <div className="viewer-photo"><ProductPhoto src={images[imageIndex]} alt={`${product.name}, image ${imageIndex+1}`} priority sizes="90vw"/></div>
      <button className="viewer-arrow viewer-right" onClick={() => setImageIndex((index) => (index+1)%images.length)} aria-label="Next image"><ArrowRight/></button>
      <span className="viewer-label">{product.name} · {imageIndex+1} of {images.length}</span>
    </div>}
  </div>;
}
