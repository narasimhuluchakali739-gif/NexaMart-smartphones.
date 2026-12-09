'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, AudioLines, CreditCard, Gamepad2, Keyboard, Laptop, PlugZap, RefreshCw, ShieldCheck, Smartphone, Sparkles, Star, Truck, Watch } from 'lucide-react';
import { ProductCard } from '@/components/ProductCard';
import { ProductPhoto } from '@/components/ProductPhoto';
import { api } from '@/lib/api';
import type { Product } from '@/types';
import type { Category } from '@/types';

const icons: Record<string, typeof Smartphone> = {
  'mobile-smartphones': Smartphone,
  'laptops-computers': Laptop,
  'electronics-audio': AudioLines,
  'smart-wearables': Watch,
  'gaming-accessories': Gamepad2,
  'home-desk-tech': Keyboard,
  accessories: PlugZap,
};
const slides=[
  { eyebrow:'THE PHONE EDIT',title:'A smarter little upgrade.',copy:'Fresh displays, capable cameras, and smooth everyday performance.',image:'/images/products/catalog/smartphone-01.webp',href:'/products?category=mobile-smartphones',action:'Shop smartphones' },
  { eyebrow:'WORK, YOUR WAY',title:'A better desk day.',copy:'Thoughtful computers and desk tools for focused work and creative hours.',image:'/images/products/catalog/laptop-02.webp',href:'/products?category=laptops-computers',action:'Explore computers' },
  { eyebrow:'SOUND, YOUR WAY',title:'A little more clarity.',copy:'Comfortable headphones and earbuds for music, calls, and focus.',image:'/images/products/catalog/headphones-03.webp',href:'/products?category=electronics-audio',action:'Explore audio' },
  { eyebrow:'READY PLAYER',title:'Make game night yours.',copy:'Responsive controllers and gaming gear for your next session.',image:'/images/products/catalog/gaming-04.webp',href:'/products?category=gaming-accessories',action:'Shop gaming' },
];

function ProductSection({ title, eyebrow, description, items = [], href, tone='' }: { title:string;eyebrow:string;description:string;items?:Product[];href:string;tone?:string }) {
  if (!items.length) return null;
  return <section className={`market-section ${tone}`}><div className="wrap"><div className="market-section-head"><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2><p>{description}</p></div><Link className="text-link" href={href}>View all <ArrowUpRight size={15}/></Link></div><div className="product-grid">{items.slice(0,8).map((product,index)=><ProductCard key={product.slug} product={product} index={index}/>)}</div></div></section>;
}

export default function Home(){
  const [categories,setCategories]=useState<Category[]>([]);
  const [groups,setGroups]=useState<Record<string,Product[]>>({});
  const [catalogError,setCatalogError]=useState('');
  const [slide,setSlide]=useState(0);
  useEffect(()=>{
    let active=true;
    const requests=[
      ['best','/products?limit=8&sort=popular&bestseller=true'],['newArrivals','/products?limit=8&new=true&sort=newest'],
      ['under999','/products?limit=8&maxPrice=999&sort=price_asc'],['trending','/products?limit=8&sort=popular&trending=true'],
      ['topRated','/products?limit=8&sort=rating'],['deals','/products?limit=8&sort=popular&offer=true'],
      ['under4999','/products?limit=8&maxPrice=4999&sort=popular'],['recommended','/products?limit=8&sort=featured'],
    ] as const;
    Promise.all([api<{categories:Category[]}>('/categories'),...requests.map(async([key,path])=>[key,(await api<{products:Product[]}>(path)).products] as const)])
      .then(([categoryResponse,...sections])=>{if(!active)return;setCategories(categoryResponse.categories);setGroups(Object.fromEntries(sections));setCatalogError('')})
      .catch(()=>{if(active)setCatalogError('The live catalog is unavailable. Check the API connection and database seed, then refresh this page.')});
    return()=>{active=false};
  },[]);
  useEffect(()=>{const timer=window.setInterval(()=>setSlide((current)=>(current+1)%slides.length),6500);return()=>window.clearInterval(timer)},[]);
  const current=slides[slide];
  const catalogCount=categories.reduce((total,category)=>total+category.productCount,0);
  return <>
    <section className="market-hero"><div className="wrap market-hero-inner"><div className="market-hero-copy"><span className="eyebrow"><Sparkles size={13}/>{current.eyebrow} · NEXAMART EDIT</span><h1>{current.title}</h1><p>{current.copy}</p><div className="market-hero-actions"><Link className="button button-coral" href={current.href}>{current.action}<ArrowRight size={16}/></Link><Link className="hero-secondary" href="/products">Browse all {catalogCount || 33} products</Link></div><div className="market-slide-controls"><button onClick={()=>setSlide((slide+slides.length-1)%slides.length)} aria-label="Previous promotion"><ArrowLeft size={15}/></button>{slides.map((item,index)=><button key={item.eyebrow} className={`slide-dot ${slide===index?'active':''}`} onClick={()=>setSlide(index)} aria-label={`Show promotion ${index+1}`}/>) }<button onClick={()=>setSlide((slide+1)%slides.length)} aria-label="Next promotion"><ArrowRight size={15}/></button></div></div><div className="market-hero-visual"><div className="hero-orbit market-orbit-one"/><div className="hero-orbit market-orbit-two"/><div className="market-hero-photo"><ProductPhoto src={current.image} alt={current.title} priority sizes="(max-width: 700px) 90vw, 600px"/></div><div className="market-hero-chip"><span className="live-dot"/>A GOOD FIND, EVERY DAY</div><div className="market-hero-rating"><span><Star size={12} fill="currentColor"/></span><b>Sample catalog data</b><small>Review entries are marked on each product</small></div></div></div></section>
    <div className="wrap confidence-strip"><span><Truck/>Delivery across India</span><i/><span><ShieldCheck/>Secure demo checkout</span><i/><span><RefreshCw/>Easy 10-day returns</span><i/><span><Sparkles/>Good finds, carefully picked</span></div>
    {catalogError&&<div className="wrap catalog-error" role="alert">{catalogError}</div>}
    <section className="market-categories wrap"><div className="market-section-head"><div><span className="eyebrow">SHOP BY DEPARTMENT</span><h2>Find your next upgrade.</h2><p>Seven electronics collections for work, play, and everyday life.</p></div><Link className="text-link" href="/categories">All categories <ArrowUpRight size={15}/></Link></div><div className="market-category-grid">{categories.map((category,index)=>{const Icon=icons[category.slug] || PlugZap;return <Link key={category.slug} href={`/categories/${category.slug}`} className="market-category"><ProductPhoto src={category.imageUrl} alt=""/><span className="category-overlay"/><span className="market-category-icon"><Icon size={18}/></span><span className="market-category-copy"><small>{String(index+1).padStart(2,'0')} · {category.productCount} PRODUCTS</small><b>{category.name}</b><em>Explore <ArrowRight size={13}/></em></span></Link>})}</div></section>

    <ProductSection title="The things people come back for." eyebrow="BESTSELLERS" description="Reliable favourites across every department." items={groups.best} href="/products?sort=popular" />
    <ProductSection title="Fresh finds, just added." eyebrow="NEW THIS WEEK" description="New electronics for your desk, commutes, and downtime." items={groups.newArrivals} href="/products?sort=newest" tone="soft"/>
    <ProductSection title="Good picks under ₹999." eyebrow="LITTLE UPGRADES" description="Useful cables, chargers, and electronics accessories at easy prices." items={groups.under999} href="/products?maxPrice=999"/>
    <ProductSection title="The good stuff, trending." eyebrow="TRENDING NOW" description="Popular styles and clever everyday tech." items={groups.trending} href="/products?sort=popular" tone="soft"/>
    <ProductSection title="Top rated by the sample catalog." eyebrow="CUSTOMER FAVOURITES" description="Review scores here include clearly marked demo review data." items={groups.topRated} href="/products?sort=rating"/>

    <section className="market-promo-strip"><div className="wrap market-promo-inner"><div className="promo-icon"><CreditCard/></div><div><span className="eyebrow">A LITTLE EXTRA AT CHECKOUT</span><h2>Good deals. <em>Good timing.</em></h2><p>Eligible card offers, ₹300 UPI savings on qualifying baskets, and free delivery over ₹5,000.</p></div><Link className="button button-outline" href="/products?offer=true">Browse current offers <ArrowRight size={15}/></Link><div className="promo-stamp">GOOD<br/>THINGS</div></div></section>

    <ProductSection title="Today's good deals." eyebrow="DEALS OF THE DAY" description="A few useful upgrades at their best current price." items={groups.deals} href="/products?offer=true" tone="soft"/>
    <ProductSection title="Worth a look under ₹4,999." eyebrow="SMART SPENDS" description="Everyday upgrades with a little more room in the budget." items={groups.under4999} href="/products?maxPrice=4999"/>
    <ProductSection title="A good place to start." eyebrow="PICKED FOR YOU" description="A balanced mix of electronics for work, play, and everyday life." items={groups.recommended} href="/products" tone="soft"/>
    <section className="market-closing"><div className="wrap"><span className="eyebrow">THOUGHTFULLY PICKED. HAPPILY DELIVERED.</span><h2>Find something good<br/><em>for the everyday.</em></h2><Link className="button button-dark" href="/products">Explore the {catalogCount || 33}-item catalog <ArrowRight size={16}/></Link><Sparkles className="closing-spark"/></div></section>
  </>;
}
