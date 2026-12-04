'use client';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowRight, Check, Heart, ShieldCheck, Star, Truck } from 'lucide-react';
import { api } from '@/lib/api';
import { demoProducts } from '@/lib/catalog';
import { useCart } from '@/store/cart';
import type { Product } from '@/types';
import { ProductCard } from '@/components/ProductCard';

export default function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const [product, setProduct] = useState<Product | undefined>(() => demoProducts.find((p) => p.slug === slug));
  const [selected, setSelected] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [image, setImage] = useState(0);
  const [added, setAdded] = useState(false);
  const add = useCart((s) => s.add);
  const toggleSaved = useCart((s) => s.toggleSaved);
  const isSaved = useCart((s) => s.savedSlugs.includes(slug));

  useEffect(() => {
    setProduct(demoProducts.find((p) => p.slug === slug));
    api<{ product: Product }>(`/products/${slug}`).then((r) => { setProduct(r.product); setSelected(0); setImage(0); }).catch(() => undefined);
  }, [slug]);

  if (!product) return <div className="wrap empty-state"><h2>That good find has moved on.</h2><Link className="button button-dark" href="/products">Browse everything</Link></div>;
  const variant = product.variants[selected] ?? product.variants[0];
  if (!variant) return <div className="wrap empty-state"><h2>This find is taking a little break.</h2><Link className="button button-dark" href="/products">Browse the edit</Link></div>;
  const percent = Math.round((1 - product.priceCents / product.mrpCents) * 100);
  const addToBag = () => {
    for (let i = 0; i < quantity; i += 1) add(product, variant.id);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1400);
  };

  return <div className="wrap">
    <div className="breadcrumbs" style={{ paddingTop: 22 }}><Link href="/">Home</Link> / <Link href="/products">The good stuff</Link> / <span>{product.name}</span></div>
    <div className="detail-wrap">
      <div>
        <div className="gallery-main"><img src={product.images[image] || product.imageUrl} alt={product.name}/></div>
        <div className="gallery-thumbs">{product.images.map((src, i) => <button key={src} className={image === i ? 'active' : ''} onClick={() => setImage(i)} aria-label={`View ${i + 1}`}><img src={src} alt=""/></button>)}</div>
      </div>
      <section className="detail-copy">
        <div className="detail-brand">{product.brand.toUpperCase()} · GOOD THINGS, WELL MADE</div>
        <h1>{product.name}</h1>
        <div className="detail-rating"><Star size={14} fill="currentColor"/>{product.rating}<span>· {product.reviewCount.toLocaleString()} lovely reviews</span></div>
        <p className="detail-desc">{product.description} Considered details, beautiful everyday performance, and the little touches that make it feel just right.</p>
        <div className="detail-price"><strong>${(variant.priceCents / 100).toFixed(2)}</strong><s>${(product.mrpCents / 100).toFixed(2)}</s><b>Save {percent}%</b></div>
        <div className="detail-rule"/>
        <div className="field-label">Choose your colour <span>{variant.name}</span></div>
        <div className="swatch-row">{product.variants.map((v, i) => <button key={v.id} aria-label={`${v.name}${v.stock === 0 ? ', out of stock' : ''}`} disabled={v.stock === 0} onClick={() => { setSelected(i); setQuantity(1); }} className={`swatch ${selected === i ? 'selected' : ''}`}><i style={{ background: v.colorHex }}/><span>{v.name.split(' ')[0]}</span></button>)}</div>
        <p className="stock-line">{variant.stock === 0 ? 'This shade is having a little break.' : variant.stock === 1 ? '✦ Last one in this colour — it’s a favourite.' : variant.stock < 5 ? `✦ Only ${variant.stock} left in this colour.` : '✦ Ready to find a new home.'}</p>
        <div className="detail-buy">
          <div className="quantity-control"><button aria-label="Decrease quantity" onClick={() => setQuantity((n) => Math.max(1, n - 1))}>−</button><span>{quantity}</span><button aria-label="Increase quantity" disabled={quantity >= variant.stock} onClick={() => setQuantity((n) => Math.min(variant.stock, n + 1))}>＋</button></div>
          <button className="button button-coral" disabled={!variant.stock} onClick={addToBag}>{added ? <><Check size={16}/> In your bag</> : <>Add to bag · ${(variant.priceCents * quantity / 100).toFixed(2)} <ArrowRight size={15}/></>}</button>
          <button aria-label={isSaved ? 'Remove from saved finds' : 'Save to wishlist'} aria-pressed={isSaved} className={`heart-button ${isSaved ? 'is-saved' : ''}`} onClick={() => toggleSaved(product.slug)}><Heart size={17} fill={isSaved ? 'currentColor' : 'none'}/></button>
        </div>
        <button className="button button-dark buy-now" disabled={!variant.stock} onClick={() => { addToBag(); router.push('/cart'); }}>Make it yours · Buy now <ArrowRight size={15}/></button>
        {isSaved && <Link className="saved-hint" href="/wishlist">Saved to your finds. See your wishlist →</Link>}
        <div className="detail-offer"><b>A little extra:</b> Save 10% with HDFC or ICICI credit cards, or $3 off with UPI. Your savings show up at checkout.</div>
        <div className="detail-rule"/><div className="detail-promises"><span><Truck/>Free delivery over $50</span><span><ShieldCheck/>30-day easy returns</span></div>
      </section>
    </div>
    <section className="related section"><div className="section-head"><div><span className="eyebrow">YOU MIGHT ALSO LIKE</span><h2>More good <em>company.</em></h2></div><Link className="text-link" href="/products">Meet all the favourites <ArrowRight size={14}/></Link></div><div className="product-grid">{demoProducts.filter((p) => p.slug !== product.slug).slice(0, 4).map((p, i) => <ProductCard key={p.slug} product={p} index={i}/>)}</div></section>
  </div>;
}
