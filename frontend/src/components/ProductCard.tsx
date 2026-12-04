'use client';
import Link from 'next/link';
import { Star, Plus, Check } from 'lucide-react';
import type { Product } from '@/types';
import { useCart } from '@/store/cart';
import { useState } from 'react';
export function ProductCard({product,index=0}:{product:Product;index?:number}){
 const add=useCart(s=>s.add);const [added,setAdded]=useState(false);const variant=product.variants.find(v=>v.stock>0);const percent=Math.round((1-product.priceCents/product.mrpCents)*100);
 return <article className="product-card" style={{animationDelay:`${Math.min(index,8)*45}ms`}}><Link className="product-image" href={`/products/${product.slug}`}><span className="product-tag">{product.isFeatured?'A GOOD FIND':`${percent}% OFF`}</span><span className="product-art"><img src={product.imageUrl} alt={product.name}/></span><span className="quick-view">Take a closer look <span>↗</span></span></Link><div className="product-info"><Link href={`/products/${product.slug}`} className="product-name">{product.name}</Link><span className="product-brand">{product.brand} <span className="rating"><Star size={12} fill="currentColor"/>{product.rating} <small>({product.reviewCount.toLocaleString()})</small></span></span><div className="price-row"><span className="price">${(product.priceCents/100).toFixed(2)}</span><s>${(product.mrpCents/100).toFixed(2)}</s><span className="save-pill">Save {percent}%</span></div><div className="card-bottom"><span className={variant&&variant.stock<4?'stock-low':'stock-good'}><i/> {variant?(variant.stock<4?'Selling fast':'Ready to go'):'Out of stock'}</span><button className={`add-mini ${added?'is-added':''}`} disabled={!variant} onClick={()=>{if(variant){add(product,variant.id);setAdded(true);setTimeout(()=>setAdded(false),1400)}}} aria-label={`Add ${product.name} to bag`}>{added?<Check size={16}/>:<Plus size={16}/>}</button></div></div></article>
}

