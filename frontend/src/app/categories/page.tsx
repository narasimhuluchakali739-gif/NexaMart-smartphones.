'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, AudioLines, Gamepad2, Keyboard, Laptop, PlugZap, Smartphone, Watch } from 'lucide-react';
import { ProductPhoto } from '@/components/ProductPhoto';
import { api } from '@/lib/api';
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

export default function CategoriesPage() {
  const [categories,setCategories] = useState<Category[]>([]);
  const [error,setError] = useState('');
  useEffect(() => { api<{categories:Category[]}>('/categories').then((data)=>setCategories(data.categories)).catch((cause)=>setError(cause instanceof Error?cause.message:'Could not load departments.')); },[]);
  return <div className="wrap categories-index">
    <div className="breadcrumbs"><Link href="/">Home</Link> / <span>Departments</span></div>
    <header className="categories-banner"><span className="eyebrow">THE NEXAMART TECH EDIT</span><h1>Electronics for every day.</h1><p>Explore phones, computers, audio, gaming, and the useful little extras.</p></header>
    {error&&<div className="catalog-error" role="alert">{error}</div>}
    <div className="market-category-grid">{categories.map((category)=>{const Icon=icons[category.slug] || PlugZap;return <Link key={category.slug} href={`/categories/${category.slug}`} className="market-category"><ProductPhoto src={category.imageUrl} alt={`${category.name} collection`}/><span className="category-overlay"/><span className="market-category-icon"><Icon size={18}/></span><span className="market-category-copy"><small>{category.productCount} PRODUCTS</small><b>{category.name}</b><em>Shop department <ArrowRight size={13}/></em></span></Link>})}</div>
    <div className="category-detail-head"><div><span className="eyebrow">ALL GOOD FINDS</span><h2>Everyday favourites.</h2><p>Browse bestsellers, new arrivals, and thoughtful picks.</p></div><Link href="/products" className="text-link">Shop everything <ArrowUpRight size={15}/></Link></div>
  </div>;
}
