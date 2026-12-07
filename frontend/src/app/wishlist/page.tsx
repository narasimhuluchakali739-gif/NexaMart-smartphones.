'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Heart } from 'lucide-react';
import { ProductCard } from '@/components/ProductCard';
import { api } from '@/lib/api';
import { useCart } from '@/store/cart';
import type { Product } from '@/types';

export default function WishlistPage() {
  const saved = useCart((s) => s.savedSlugs);
  const toggleSaved = useCart((s) => s.toggleSaved);
  const [products, setProducts] = useState<Product[]>([]);
  const [synced, setSynced] = useState(false);
  const removeSaved = async (slug: string) => {
    await api(`/wishlist/${slug}`, { method: 'DELETE' }).catch(() => undefined);
    toggleSaved(slug);
  };
  useEffect(() => {
    let active=true;
    api<{ products: Product[] }>('/wishlist').then(({ products: serverProducts }) => {
      if(!active)return;
      setSynced(true);
      const serverSlugs = serverProducts.map((product) => product.slug);
      useCart.getState().setSavedSlugs(serverSlugs);
      setProducts(serverProducts);
    }).catch(() => {
      if(!active)return;
      setSynced(false);
      const slugs=useCart.getState().savedSlugs;
      if(slugs.length) api<{products:Product[]}>(`/products?slugs=${encodeURIComponent(slugs.join(','))}&limit=48`).then(({products:localProducts})=>{if(active)setProducts(localProducts)}).catch(()=>undefined);
    });
    return()=>{active=false};
  }, []);
  const finds = useMemo(() => products.filter((p) => saved.includes(p.slug)), [products, saved]);

  return <>
    <div className="page-top"><div className="wrap"><div className="breadcrumbs"><Link href="/">Home</Link> / <span>Your saved finds</span></div><h1 className="page-title">A list of little favourites.</h1><p className="page-subtitle">Keep the good ones close. {synced ? 'Your wishlist is synced to your account.' : 'Your finds are saved on this device.'}</p></div></div>
    <div className="wrap">
      {finds.length ? <div className="saved-grid">{finds.map((product, i) => <div className="saved-product" key={product.slug}><button className="saved-remove" onClick={() => void removeSaved(product.slug)} aria-label={`Remove ${product.name} from saved finds`}><Heart size={15} fill="currentColor"/> Saved</button><ProductCard product={product} index={i}/></div>)}</div> : <div className="empty-state saved-empty"><span className="empty-icon"><Heart/></span><h2>Save something for later.</h2><p>Tap the heart on any find you like and it will be waiting here.</p><Link href="/products" className="button button-dark">Explore the edit</Link></div>}
    </div>
  </>;
}
