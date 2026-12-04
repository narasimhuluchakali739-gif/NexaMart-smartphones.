'use client';

import Link from 'next/link';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '@/components/ProductCard';
import { categoryRows, demoProducts } from '@/lib/catalog';
import { api } from '@/lib/api';
import type { Product } from '@/types';

type CatalogResponse = { products: Product[]; brands?: string[]; pagination: { total: number; pages: number } };
function CatalogContent() {
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const [items,setItems] = useState(demoProducts);
  const [brands,setBrands] = useState([...new Set(demoProducts.map((product) => product.brand))].sort());
  const [search,setSearch] = useState('');
  const [category,setCategory] = useState('');
  const [brand,setBrand] = useState('');
  const [sort,setSort] = useState('featured');
  const [page,setPage] = useState(1);
  const [count,setCount] = useState(demoProducts.length);
  const [pages,setPages] = useState(Math.ceil(demoProducts.length/12));
  const [localFallback,setLocalFallback] = useState(true);
  const [minPrice,setMinPrice] = useState('');
  const [maxPrice,setMaxPrice] = useState('');
  const [minRating,setMinRating] = useState('');
  const [minDiscount,setMinDiscount] = useState('');
  const [featured,setFeatured] = useState(false);
  const [inStock,setInStock] = useState(false);
  const [deals,setDeals] = useState(false);
  const [filtersOpen,setFiltersOpen] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(query);
    setSearch(params.get('search') || '');
    setCategory(params.get('category') || '');
    setBrand(params.get('brand') || '');
    setSort(params.get('sort') || 'featured');
    setDeals(params.get('offer') === 'true');
    setMinPrice(params.get('minPrice') || '');
    setMaxPrice(params.get('maxPrice') || '');
    setPage(1);
  },[query]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ page:String(page), limit:'12', sort });
    if(search) params.set('search',search);
    if(category) params.set('category',category);
    if(brand) params.set('brand',brand);
    if(minPrice) params.set('minPrice',minPrice);
    if(maxPrice) params.set('maxPrice',maxPrice);
    if(minRating) params.set('minRating',minRating);
    if(minDiscount) params.set('minDiscount',minDiscount);
    if(featured) params.set('featured','true');
    if(inStock) params.set('available','true');
    if(deals) params.set('offer','true');
    api<CatalogResponse>(`/products?${params}`).then((data) => {
      if(!active) return;
      setItems(data.products);
      setCount(data.pagination.total);
      setPages(Math.max(1,data.pagination.pages));
      setLocalFallback(false);
      if(data.brands?.length) setBrands(data.brands);
    }).catch(() => { if(active) setLocalFallback(true); });
    return () => { active=false; };
  },[page,search,category,brand,sort,minPrice,maxPrice,minRating,minDiscount,featured,inStock,deals]);

  const visible=useMemo(()=>items.filter((product)=>
    (!category||product.category.slug===category)
    &&(!brand||product.brand===brand)
    &&(!search||`${product.name} ${product.brand} ${product.category.name}`.toLowerCase().includes(search.toLowerCase()))
    &&(!minPrice||product.priceCents>=Number(minPrice)*100)
    &&(!maxPrice||product.priceCents<=Number(maxPrice)*100)
    &&(!minRating||product.rating>=Number(minRating))
    &&(!minDiscount||product.discountPercent!==undefined&&product.discountPercent>=Number(minDiscount))
    &&(!featured||product.isFeatured)
    &&(!inStock||product.variants.some((variant)=>variant.stock>0))
    &&(!deals||product.mrpCents>product.priceCents)
  ),[items,category,brand,search,minPrice,maxPrice,minRating,minDiscount,featured,inStock,deals]);
  const resultCount = localFallback ? visible.length : count;
  const pageCount = localFallback ? Math.max(1,Math.ceil(visible.length/12)) : pages;
  const sortedFallback = [...visible].sort((left,right)=>sort==='price_asc'?left.priceCents-right.priceCents:sort==='price_desc'?right.priceCents-left.priceCents:sort==='rating'?right.rating-left.rating:sort==='popular'?right.reviewCount-left.reviewCount:sort==='newest'?Number(right.isNew)-Number(left.isNew):Number(right.isFeatured)-Number(left.isFeatured));
  const displayed = localFallback ? sortedFallback.slice((page-1)*12,page*12) : visible;

  const reset = () => { setCategory('');setBrand('');setSearch('');setMinPrice('');setMaxPrice('');setMinRating('');setMinDiscount('');setFeatured(false);setInStock(false);setDeals(false);setPage(1); };
  return <>
    <div className="page-top"><div className="wrap"><div className="breadcrumbs"><Link href="/">Home</Link> / <span>Shop all</span></div><h1 className="page-title">Find your next favourite.</h1><p className="page-subtitle">60 good finds across phones, computers, audio, home, fashion, and more.</p></div></div>
    <div className="wrap catalog-layout">
      <button className="mobile-filter-open" onClick={()=>setFiltersOpen(true)}><SlidersHorizontal size={15}/> Filters &amp; sort</button>
      {filtersOpen&&<button className="filter-scrim" aria-label="Close filters" onClick={()=>setFiltersOpen(false)}/>}
      <aside className={`filter-panel ${filtersOpen?'filters-open':''}`}>
        <div className="filter-header"><h3>Filters</h3><button className="filter-close" onClick={()=>setFiltersOpen(false)} aria-label="Close filters"><X size={16}/></button></div>
        <div className="filter-group"><label>DEPARTMENT</label><select aria-label="Filter by category" value={category} onChange={(event)=>{setCategory(event.target.value);setPage(1)}}><option value="">All departments</option>{categoryRows.map((item)=><option key={item.slug} value={item.slug}>{item.name}</option>)}</select></div>
        <div className="filter-group"><label>BRAND</label><select aria-label="Filter by brand" value={brand} onChange={(event)=>{setBrand(event.target.value);setPage(1)}}><option value="">Any brand</option>{brands.map((item)=><option key={item}>{item}</option>)}</select></div>
        <div className="filter-group"><label>PRICE RANGE (₹)</label><div className="price-range"><input aria-label="Minimum price" placeholder="₹ min" type="number" min="0" value={minPrice} onChange={(event)=>{setMinPrice(event.target.value);setPage(1)}}/><input aria-label="Maximum price" placeholder="₹ max" type="number" min="0" value={maxPrice} onChange={(event)=>{setMaxPrice(event.target.value);setPage(1)}}/></div></div>
        <div className="filter-group"><label>RATING</label><select aria-label="Filter by minimum rating" value={minRating} onChange={(event)=>{setMinRating(event.target.value);setPage(1)}}><option value="">All ratings</option><option value="4">4★ &amp; up</option><option value="3">3★ &amp; up</option></select></div>
        <div className="filter-group"><label>DISCOUNT</label><select aria-label="Filter by minimum discount" value={minDiscount} onChange={(event)=>{setMinDiscount(event.target.value);setDeals(false);setPage(1)}}><option value="">Any discount</option><option value="10">10% &amp; up</option><option value="20">20% &amp; up</option><option value="30">30% &amp; up</option></select></div>
        <div className="filter-group filter-checks"><label className="check-row"><input type="checkbox" checked={featured} onChange={(event)=>{setFeatured(event.target.checked);setPage(1)}}/>Bestsellers &amp; picks</label><label className="check-row"><input type="checkbox" checked={inStock} onChange={(event)=>{setInStock(event.target.checked);setPage(1)}}/>In stock now</label><label className="check-row"><input type="checkbox" checked={deals} onChange={(event)=>{setDeals(event.target.checked);setMinDiscount('');setPage(1)}}/>On offer</label></div>
        <button className="plain-action clear-filters" onClick={reset}>Clear all filters ↗</button>
        <button className="button button-dark filter-apply" onClick={()=>setFiltersOpen(false)}>Show {resultCount} results</button>
      </aside>
      <section className="catalog-results">
        <div className="catalog-tools"><span><b>{resultCount}</b> products</span><label>Sort by&nbsp;<select aria-label="Sort products" value={sort} onChange={(event)=>{setSort(event.target.value);setPage(1)}}><option value="featured">Recommended</option><option value="popular">Popularity</option><option value="newest">Newest arrivals</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option><option value="rating">Customer rating</option></select></label></div>
        {displayed.length?<div className="catalog-grid">{displayed.map((product,index)=><ProductCard key={product.slug} product={product} index={index}/>)}</div>:<div className="empty-state"><h2>No products match those filters.</h2><p>Try a wider price range or browse every department.</p><button className="button button-dark" onClick={reset}>Clear filters</button></div>}
        <div className="pagination"><button disabled={page<=1} onClick={()=>setPage((current)=>Math.max(1,current-1))}>← Previous</button><span>Page {page} of {pageCount}</span><button disabled={page>=pageCount} onClick={()=>setPage((current)=>Math.min(pageCount,current+1))}>Next →</button></div>
      </section>
    </div>
  </>;
}

export default function ProductsPage(){return <Suspense fallback={<div className="wrap loading-page">Loading the catalog…</div>}><CatalogContent/></Suspense>}
