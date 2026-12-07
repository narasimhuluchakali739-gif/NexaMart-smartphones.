'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, AudioLines, Backpack, Coffee, Gamepad2, Keyboard, Laptop, PlugZap, Smartphone, Watch, Footprints } from 'lucide-react';
import { ProductPhoto } from '@/components/ProductPhoto';
import { api } from '@/lib/api';
import type { Category } from '@/types';

const icons = [Smartphone,Laptop,AudioLines,Watch,Footprints,Backpack,Coffee,Keyboard,Gamepad2,PlugZap];

export default function CategoriesPage() {
  const [categories,setCategories] = useState<Category[]>([]);
  const [error,setError] = useState('');
  useEffect(() => { api<{categories:Category[]}>('/categories').then((data)=>setCategories(data.categories)).catch((cause)=>setError(cause instanceof Error?cause.message:'Could not load departments.')); },[]);
  return <div className="wrap categories-index">
    <div className="breadcrumbs"><Link href="/">Home</Link> / <span>Departments</span></div>
    <header className="categories-banner"><span className="eyebrow">THE NEXAMART EDIT</span><h1>Shop by department.</h1><p>Explore every collection, with products and counts from the live catalog.</p></header>
    {error&&<div className="catalog-error" role="alert">{error}</div>}
    <div className="market-category-grid">{categories.map((category,index)=>{const Icon=icons[index%icons.length];return <Link key={category.slug} href={`/categories/${category.slug}`} className="market-category"><ProductPhoto src={category.imageUrl} alt={`${category.name} collection`}/><span className="category-overlay"/><span className="market-category-icon"><Icon size={18}/></span><span className="market-category-copy"><small>{category.productCount} PRODUCTS</small><b>{category.name}</b><em>Shop department <ArrowRight size={13}/></em></span></Link>})}</div>
    <div className="category-detail-head"><div><span className="eyebrow">ALL GOOD FINDS</span><h2>Everyday favourites.</h2><p>Browse bestsellers, new arrivals, and thoughtful picks.</p></div><Link href="/products" className="text-link">Shop everything <ArrowUpRight size={15}/></Link></div>
  </div>;
}
