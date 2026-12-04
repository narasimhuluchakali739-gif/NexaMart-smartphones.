'use client';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { CartLine, Product } from '@/types';
type CartState = { items: CartLine[]; coupon: string; savedSlugs:string[]; add:(p:Product,vId:string)=>void; change:(vId:string,n:number)=>void; remove:(vId:string)=>void; setCoupon:(c:string)=>void; clearCoupon:()=>void; clear:()=>void; toggleSaved:(slug:string)=>void; setSavedSlugs:(slugs:string[])=>void; count:()=>number; subtotal:()=>number };
export const useCart = create<CartState>()(persist((set,get)=>({
  items:[], coupon:'',savedSlugs:[],
  add:(product,variantId)=>set((state)=>{const variant=product.variants.find(v=>v.id===variantId); if(!variant||variant.stock<1)return state; const cartKey=variant.sku||variant.id; const existing=state.items.find(line=>line.variantId===cartKey); if(existing){if(existing.quantity>=variant.stock)return state;return {items:state.items.map(line=>line.variantId===cartKey?{...line,quantity:line.quantity+1}:line)}} return {items:[...state.items,{product,variant,variantId:cartKey,quantity:1}]};}),
  change:(variantId,quantity)=>set((state)=>({items:quantity<1?state.items.filter(line=>line.variantId!==variantId):state.items.map(line=>line.variantId===variantId?{...line,quantity:Math.min(quantity,line.variant.stock)}:line)})),
  remove:(variantId)=>set((state)=>({items:state.items.filter(line=>line.variantId!==variantId)})),setCoupon:(coupon)=>set({coupon}),clearCoupon:()=>set({coupon:''}),clear:()=>set({items:[],coupon:''}),toggleSaved:(slug)=>set((state)=>({savedSlugs:state.savedSlugs.includes(slug)?state.savedSlugs.filter(s=>s!==slug):[...state.savedSlugs,slug]})),
  setSavedSlugs:(savedSlugs)=>set({savedSlugs:[...new Set(savedSlugs)]}),
  count:()=>get().items.reduce((s,i)=>s+i.quantity,0),subtotal:()=>get().items.reduce((s,i)=>s+i.quantity*i.variant.priceCents,0)
}),{name:'nexamart-cart',storage:createJSONStorage(()=>localStorage)}));

