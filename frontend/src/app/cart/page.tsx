'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { ProductPhoto } from '@/components/ProductPhoto';
import { formatINR } from '@/lib/catalog';
import { useCart } from '@/store/cart';

export default function CartPage() {
  const items = useCart((state) => state.items);
  const change = useCart((state) => state.change);
  const remove = useCart((state) => state.remove);
  const coupon = useCart((state) => state.coupon);
  const setCoupon = useCart((state) => state.setCoupon);
  const clearCoupon = useCart((state) => state.clearCoupon);
  const subtotal = useCart((state) => state.subtotal());
  const [entry, setEntry] = useState(coupon);
  const [note, setNote] = useState('');
  const shipping = subtotal >= 500_000 || subtotal === 0 ? 0 : 5_900;

  return <>
    <div className="page-top"><div className="wrap"><div className="breadcrumbs"><Link href="/">Home</Link> / <span>Your bag</span></div><h1 className="page-title">The nice things you picked.</h1><p className="page-subtitle">A few good things, on their way to becoming yours.</p></div></div>
    <div className="wrap cart-layout">
      <section>{items.length === 0 ? <div className="empty-state"><span className="empty-icon"><ShoppingBag/></span><h2>A little room for something good.</h2><p>Your bag’s empty for now. The good stuff is waiting.</p><Link href="/products" className="button button-dark">Explore the edit <ArrowRight size={15}/></Link></div> : <>
        <div className="cart-items">{items.map((line) => <article className="cart-item" key={line.variantId}>
          <Link className="cart-thumb" href={`/products/${line.product.slug}`}><ProductPhoto src={line.product.imageUrl} alt={`${line.product.brand} ${line.product.name}`}/></Link>
          <div><Link href={`/products/${line.product.slug}`}><h3>{line.product.name}</h3></Link><small>{line.variant.color || line.variant.name}{line.variant.size ? ` · Size ${line.variant.size}` : ''}</small><div className="quantity-control"><button aria-label="Decrease quantity" onClick={() => change(line.variantId, line.quantity - 1)}><Minus size={12}/></button><span>{line.quantity}</span><button aria-label="Increase quantity" onClick={() => change(line.variantId, line.quantity + 1)} disabled={line.quantity >= line.variant.stock}><Plus size={12}/></button></div></div>
          <div className="cart-item-price"><span>{formatINR(line.variant.priceCents * line.quantity)}</span><button className="remove-button" onClick={() => remove(line.variantId)}><Trash2 size={12}/> Remove</button></div>
        </article>)}</div><Link href="/products" className="text-link" style={{marginTop:18}}>← Keep finding good things</Link>
      </>}</section>
      {items.length > 0 && <aside className="summary-card"><h2>Your little summary</h2><div className="summary-row"><span>Good things ({items.reduce((count, item) => count + item.quantity, 0)})</span><b>{formatINR(subtotal)}</b></div><div className="summary-row"><span>Delivery</span><b>{shipping ? formatINR(shipping) : 'On us'}</b></div>
        {coupon && <div className="summary-row discount"><span>Coupon · {coupon}</span><button className="remove-button" onClick={() => { clearCoupon(); setEntry(''); setNote(''); }}>Remove</button></div>}
        <div className="coupon-box"><input value={entry} onChange={(event) => setEntry(event.target.value.toUpperCase())} placeholder="A little code?" aria-label="Coupon code"/><button onClick={() => { if (!entry.trim()) { setNote('Add a coupon code first.'); return; } setCoupon(entry.trim()); setNote('We’ll check your coupon and show your savings at checkout.'); }}>Add</button></div>{note && <div className="coupon-message">{note}</div>}
        <div className="summary-total"><span>Estimated total</span><b>{formatINR(subtotal + shipping)}</b></div><p className="summary-note">Your exact savings and total will be confirmed at checkout. Free delivery when your finds reach ₹5,000.</p><Link className="button button-coral" href="/checkout">On to checkout <ArrowRight size={15}/></Link><p className="summary-note" style={{textAlign:'center'}}>A secure, simulated checkout. No real payment.</p>
      </aside>}
    </div>
  </>;
}
