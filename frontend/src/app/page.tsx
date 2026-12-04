'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, AudioLines, Backpack, Coffee, CreditCard, Gamepad2, Headphones, Keyboard, Laptop, PlugZap, RefreshCw, ShieldCheck, Smartphone, Sparkles, Star, Truck, Watch, Footprints } from 'lucide-react';
import { ProductCard } from '@/components/ProductCard';
import { ProductPhoto } from '@/components/ProductPhoto';
import { api } from '@/lib/api';
import { categoryRows, demoProducts } from '@/lib/catalog';
import type { Product } from '@/types';

const icons=[Smartphone,Laptop,AudioLines,Watch,Footprints,Backpack,Coffee,Keyboard,Gamepad2,PlugZap];
const slides=[
  { eyebrow:'THE PHONE EDIT',title:'A smarter little upgrade.',copy:'Fresh displays, capable cameras, and smooth everyday performance.',image:'/images/products/catalog/smartphone-01.webp',href:'/products?category=mobile-smartphones',action:'Shop smartphones' },
  { eyebrow:'WORK, YOUR WAY',title:'A better desk day.',copy:'Thoughtful computers and desk tools for focused work and creative hours.',image:'/images/products/catalog/laptop-02.webp',href:'/products?category=laptops-computers',action:'Explore computers' },
  { eyebrow:'MOVE IN COMFORT',title:'Your next good pair.',copy:'Everyday sneakers, a clean fit, and cushioning that keeps up.',image:'/images/products/catalog/sneaker-04.webp',href:'/products?category=sneakers-fashion',action:'Shop sneakers' },
  { eyebrow:'SMALL HOME RITUALS',title:'Make room for good.',copy:'Warm tableware and calm essentials for the rituals you repeat.',image:'/images/products/catalog/kitchen-02.webp',href:'/products?category=home-kitchen',action:'Explore home' },
];

function ProductSection({ title, eyebrow, description, items, href, tone='' }: { title:string;eyebrow:string;description:string;items:Product[];href:string;tone?:string }) {
  if (!items.length) return null;
  return <section className={`market-section ${tone}`}><div className="wrap"><div className="market-section-head"><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2><p>{description}</p></div><Link className="text-link" href={href}>View all <ArrowUpRight size={15}/></Link></div><div className="product-grid">{items.slice(0,8).map((product,index)=><ProductCard key={product.slug} product={product} index={index}/>)}</div></div></section>;
}

export default function Home(){
  const [products,setProducts]=useState(demoProducts);
  const [slide,setSlide]=useState(0);
  useEffect(()=>{api<{products:Product[]}>('/products?limit=48&sort=popular').then((result)=>{if(result.products.length)setProducts(result.products)}).catch(()=>undefined)},[]);
  useEffect(()=>{const timer=window.setInterval(()=>setSlide((current)=>(current+1)%slides.length),6500);return()=>window.clearInterval(timer)},[]);
  const groups=useMemo(()=>({
    best:products.filter((product)=>product.isBestseller),
    trending:products.filter((product)=>product.isTrending),
    topRated:[...products].sort((a,b)=>b.rating-a.rating).slice(0,8),
    newArrivals:products.filter((product)=>product.isNew),
    under999:[...products].filter((product)=>product.priceCents<=99900).sort((a,b)=>a.priceCents-b.priceCents),
    under4999:[...products].filter((product)=>product.priceCents<=499900).sort((a,b)=>b.discountPercent!-a.discountPercent!),
    deals:[...products].filter((product)=>product.mrpCents>product.priceCents).sort((a,b)=>b.discountPercent!-a.discountPercent!),
    recommended:products.filter((product)=>!product.isBestseller&&!product.isTrending&&!product.isNew).slice(0,8),
  }),[products]);
  const current=slides[slide];
  return <>
    <section className="market-hero"><div className="wrap market-hero-inner"><div className="market-hero-copy"><span className="eyebrow"><Sparkles size={13}/>{current.eyebrow} · NEXAMART EDIT</span><h1>{current.title}</h1><p>{current.copy}</p><div className="market-hero-actions"><Link className="button button-coral" href={current.href}>{current.action}<ArrowRight size={16}/></Link><Link className="hero-secondary" href="/products">Browse all 60 products</Link></div><div className="market-slide-controls"><button onClick={()=>setSlide((slide+slides.length-1)%slides.length)} aria-label="Previous promotion"><ArrowLeft size={15}/></button>{slides.map((item,index)=><button key={item.eyebrow} className={`slide-dot ${slide===index?'active':''}`} onClick={()=>setSlide(index)} aria-label={`Show promotion ${index+1}`}/>) }<button onClick={()=>setSlide((slide+1)%slides.length)} aria-label="Next promotion"><ArrowRight size={15}/></button></div></div><div className="market-hero-visual"><div className="hero-orbit market-orbit-one"/><div className="hero-orbit market-orbit-two"/><div className="market-hero-photo"><ProductPhoto src={current.image} alt={current.title} priority sizes="(max-width: 700px) 90vw, 600px"/></div><div className="market-hero-chip"><span className="live-dot"/>A GOOD FIND, EVERY DAY</div><div className="market-hero-rating"><span><Star size={12} fill="currentColor"/></span><b>Sample catalog data</b><small>Review entries are marked on each product</small></div></div></div></section>
    <div className="wrap confidence-strip"><span><Truck/>Delivery across India</span><i/><span><ShieldCheck/>Secure demo checkout</span><i/><span><RefreshCw/>Easy 10-day returns</span><i/><span><Sparkles/>Good finds, carefully picked</span></div>
    <section className="market-categories wrap"><div className="market-section-head"><div><span className="eyebrow">SHOP BY DEPARTMENT</span><h2>Find your corner.</h2><p>Ten collections for work, play, home, and the in-between.</p></div><Link className="text-link" href="/products">All categories <ArrowUpRight size={15}/></Link></div><div className="market-category-grid">{categoryRows.map((category,index)=>{const Icon=icons[index];return <Link key={category.slug} href={`/products?category=${category.slug}`} className="market-category"><ProductPhoto src={category.imageUrl} alt=""/><span className="category-overlay"/><span className="market-category-icon"><Icon size={18}/></span><span className="market-category-copy"><small>0{index+1} · COLLECTION</small><b>{category.name}</b><em>Explore <ArrowRight size={13}/></em></span></Link>})}</div></section>

    <ProductSection title="The things people come back for." eyebrow="BESTSELLERS" description="Reliable favourites across every department." items={groups.best} href="/products?sort=popular" />
    <ProductSection title="Fresh finds, just added." eyebrow="NEW THIS WEEK" description="New arrivals for your desk, daily carry, and downtime." items={groups.newArrivals} href="/products?sort=newest" tone="soft"/>
    <ProductSection title="Good picks under ₹999." eyebrow="LITTLE UPGRADES" description="Useful accessories and home essentials at easy prices." items={groups.under999} href="/products?maxPrice=999"/>
    <ProductSection title="The good stuff, trending." eyebrow="TRENDING NOW" description="Popular styles and clever everyday tech." items={groups.trending} href="/products?sort=popular" tone="soft"/>
    <ProductSection title="Top rated by the sample catalog." eyebrow="CUSTOMER FAVOURITES" description="Review scores here include clearly marked demo review data." items={groups.topRated} href="/products?sort=rating"/>

    <section className="market-promo-strip"><div className="wrap market-promo-inner"><div className="promo-icon"><CreditCard/></div><div><span className="eyebrow">A LITTLE EXTRA AT CHECKOUT</span><h2>Good deals. <em>Good timing.</em></h2><p>Eligible card offers, ₹300 UPI savings on qualifying baskets, and free delivery over ₹5,000.</p></div><Link className="button button-outline" href="/products?offer=true">Browse current offers <ArrowRight size={15}/></Link><div className="promo-stamp">GOOD<br/>THINGS</div></div></section>

    <ProductSection title="Today's good deals." eyebrow="DEALS OF THE DAY" description="A few useful upgrades at their best current price." items={groups.deals} href="/products?offer=true" tone="soft"/>
    <ProductSection title="Worth a look under ₹4,999." eyebrow="SMART SPENDS" description="Everyday upgrades with a little more room in the budget." items={groups.under4999} href="/products?maxPrice=4999"/>
    <ProductSection title="A good place to start." eyebrow="PICKED FOR YOU" description="A balanced mix of useful tech, daily carry, and thoughtful home finds." items={groups.recommended} href="/products" tone="soft"/>
    <section className="market-closing"><div className="wrap"><span className="eyebrow">THOUGHTFULLY PICKED. HAPPILY DELIVERED.</span><h2>Find something good<br/><em>for the everyday.</em></h2><Link className="button button-dark" href="/products">Explore the 60-item catalog <ArrowRight size={16}/></Link><Sparkles className="closing-spark"/></div></section>
  </>;
}
