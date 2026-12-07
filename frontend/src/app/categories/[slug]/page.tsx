'use client';

import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import { ProductCard } from '@/components/ProductCard';
import { ProductPhoto } from '@/components/ProductPhoto';
import { api } from '@/lib/api';
import type { Category, Product } from '@/types';

type Payload = { products: Product[]; pagination: { page:number; limit:number; total:number; pages:number } };

function DepartmentContent() {
  const { slug } = useParams<{slug:string}>();
  const params = useSearchParams();
  const router = useRouter();
  const currentQuery = params.toString();
  const [category,setCategory] = useState<Category|null>(null);
  const [payload,setPayload] = useState<Payload|null>(null);
  const [search,setSearch] = useState('');
  const [sort,setSort] = useState('featured');
  const [error,setError] = useState('');
  const [loading,setLoading] = useState(true);
  const page = Math.max(1,Number(params.get('page')||1));

  useEffect(()=>{
    let active=true;
    api<{categories:Category[]}>('/categories').then(({categories})=>{
      if(!active)return;
      setCategory(categories.find((item)=>item.slug===slug)||null);
    }).catch((cause)=>{if(active)setError(cause instanceof Error?cause.message:'Could not load categories.')});
    return()=>{active=false};
  },[slug]);

  useEffect(()=>{
    let active=true;
    setLoading(true);
    const query = new URLSearchParams(currentQuery);
    query.set('category',slug);
    query.set('page',String(page));
    query.set('limit','12');
    query.set('sort',sort);
    if(search.trim())query.set('search',search.trim()); else query.delete('search');
    api<Payload>(`/products?${query}`).then((result)=>{if(!active)return;setPayload(result);setError('')}).catch((cause)=>{if(active){setPayload(null);setError(cause instanceof Error?cause.message:'Could not load products for this department.')}}).finally(()=>{if(active)setLoading(false)});
    return()=>{active=false};
  },[slug,currentQuery,sort,search,page]);

  const changePage = (next:number) => {
    const query=new URLSearchParams(currentQuery);
    if(next===1)query.delete('page'); else query.set('page',String(next));
    router.replace(`/categories/${slug}${query.size?`?${query}`:''}`,{scroll:false});
    window.scrollTo({top:0,behavior:'smooth'});
  };

  return <div className="wrap categories-index">
    <div className="breadcrumbs"><Link href="/">Home</Link> / <Link href="/categories">Departments</Link> / <span>{category?.name||'Department'}</span></div>
    {category&&<div className="category-banner"><ProductPhoto src={category.imageUrl} alt=""/><div className="category-overlay"/><div className="category-banner-copy"><span className="eyebrow">NEXAMART DEPARTMENT</span><h1>{category.name}</h1><p>{category.description}</p></div></div>}
    <div className="category-detail-head"><div><span className="eyebrow">{category?.name.toUpperCase()||'COLLECTION'}</span><h1>{payload?.pagination.total??category?.productCount??0} good finds.</h1><p>{payload?.pagination.total??category?.productCount??0} products in this department</p></div><span className="category-count">{payload?.pagination.total??category?.productCount??0} products</span></div>
    <div className="department-toolbar"><label className="department-search"><Search size={15}/><input aria-label="Search in this department" value={search} onChange={(event)=>{if(page!==1)changePage(1);setSearch(event.target.value)}} placeholder={`Search ${category?.name||'this department'}`}/></label><label>Sort by <select value={sort} onChange={(event)=>{setSort(event.target.value);if(page!==1)changePage(1)}}><option value="featured">Recommended</option><option value="popular">Popularity</option><option value="newest">Newest</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option><option value="rating">Customer rating</option></select></label></div>
    {error&&<div className="catalog-error" role="alert">{error}</div>}
    {loading?<div className="empty-state">Loading department products…</div>:payload?.products.length?<div className="catalog-grid">{payload.products.map((product,index)=><ProductCard key={product.slug} product={product} index={index}/>)}</div>:<div className="empty-state"><h2>{error?'This department could not be loaded.':'No products match your search.'}</h2><p>Try a different search or browse all departments.</p><Link className="button button-dark" href="/categories">Browse departments</Link></div>}
    {!!payload&&payload.pagination.pages>1&&<div className="pagination"><button disabled={page<=1} onClick={()=>changePage(page-1)}><ArrowLeft size={14}/> Previous</button><span>Page {page} of {payload.pagination.pages}</span><button disabled={page>=payload.pagination.pages} onClick={()=>changePage(page+1)}>Next <ArrowRight size={14}/></button></div>}
  </div>;
}

export default function DepartmentPage(){return <Suspense fallback={<div className="wrap loading-page">Loading department…</div>}><DepartmentContent/></Suspense>}
