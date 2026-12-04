'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Heart } from 'lucide-react';
import { ProductCard } from '@/components/ProductCard';
import { demoProducts } from '@/lib/catalog';
import { api } from '@/lib/api';
import { useCart } from '@/store/cart';
import type { Product } from '@/types';

export default function WishlistPage() {
  const saved = useCart((s) => s.savedSlugs);
  const toggleSaved = useCart((s) => s.toggleSaved);
  const [products, setProducts] = useState(demoProducts);
  useEffect(() => { api<{ products: Product[] }>('/products?limit=48').then((r) => { if (r.products.length) setProducts(r.products); }).catch(() => undefined); }, []);
  const finds = useMemo(() => products.filter((p) => saved.includes(p.slug)), [products, saved]);

  return <>
    <div className="page-top"><div className="wrap"><div className="breadcrumbs"><Link href="/">Home</Link> / <span>Your saved finds</span></div><h1 className="page-title">A list of little favourites.</h1><p className="page-subtitle">Keep the good ones close. Your saved finds stay on this device.</p></div></div>
    <div className="wrap">
      {finds.length ? <div className="saved-grid">{finds.map((product, i) => <div className="saved-product" key={product.slug}><button className="saved-remove" onClick={() => toggleSaved(product.slug)} aria-label={`Remove ${product.name} from saved finds`}><Heart size={15} fill="currentColor"/> Saved</button><ProductCard product={product} index={i}/></div>)}</div> : <div className="empty-state saved-empty"><span className="empty-icon"><Heart/></span><h2>Save something for later.</h2><p>Tap the heart on any find you like and it will be waiting here.</p><Link href="/products" className="button button-dark">Explore the edit</Link></div>}
    </div>
  </>;
}
