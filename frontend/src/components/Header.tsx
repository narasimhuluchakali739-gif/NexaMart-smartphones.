'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';
import { ArrowRight, ChevronDown, Heart, LogOut, Menu, Search, ShoppingBag, Sparkles, UserRound, X } from 'lucide-react';
import { api } from '@/lib/api';
import { useCart } from '@/store/cart';
import type { Category, Product } from '@/types';

type Account = { id: string; name: string; role: string };
type Suggestion = { slug: string; name: string; brand: string; category: { name: string } };

export function Header() {
  const count = useCart((state) => state.count());
  const savedSlugs = useCart((state) => state.savedSlugs);
  const savedCount = savedSlugs.length;
  const setSavedSlugs = useCart((state) => state.setSavedSlugs);
  const router = useRouter();
  const path = usePathname();
  const [search, setSearch] = useState('');
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [departmentsOpen, setDepartmentsOpen] = useState(false);
  const [account, setAccount] = useState<Account | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    const readAccount = () => api<{ user: Account }>('/auth/me').then((result) => setAccount(result.user)).catch(() => setAccount(null));
    void readAccount();
    window.addEventListener('nexa-auth', readAccount);
    return () => window.removeEventListener('nexa-auth', readAccount);
  }, []);

  useEffect(() => {
    let active = true;
    api<{ categories: Category[] }>('/categories').then((result) => { if (active) setCategories(result.categories); }).catch(() => { if (active) setCategories([]); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const accountId = account?.id;
    if (!accountId) return;
    let active = true;
    api<{ products: Product[] }>('/wishlist').then(async (result) => {
      if (!active) return;
      const serverSlugs = result.products.map((product) => product.slug);
      const missing = useCart.getState().savedSlugs.filter((slug) => !serverSlugs.includes(slug));
      await Promise.all(missing.map((slug) => api(`/wishlist/${slug}`, { method: 'POST' }).catch(() => undefined)));
      if (active) setSavedSlugs([...new Set([...serverSlugs, ...missing])]);
    }).catch(() => undefined);
    return () => { active = false; };
  }, [account?.id, setSavedSlugs]);

  useEffect(() => {
    const query = search.trim();
    if (query.length < 2) { setSuggestions([]); return; }
    let active = true;
    const timer = window.setTimeout(() => {
      api<{ suggestions: Suggestion[] }>(`/products/suggestions?q=${encodeURIComponent(query)}`).then((result) => {
        if (active) setSuggestions(result.suggestions);
      }).catch(() => {
        if (active) setSuggestions([]);
      });
    }, 170);
    return () => { active = false; window.clearTimeout(timer); };
  }, [search]);

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    const query = search.trim();
    router.push(`/products${query ? `?search=${encodeURIComponent(query)}` : ''}`);
    setSearchOpen(false);
    setMenu(false);
  };
  const searchControl = (mobile = false) => <div className={`search-combo ${mobile?'search-combo-mobile':''}`}>
    <form className="search-box" onSubmit={submitSearch}>
      <Search size={17}/><input aria-label="Search products" value={search} onFocus={() => setSearchOpen(true)} onChange={(event) => setSearch(event.target.value)} placeholder="Search phones, audio, computers…"/>
      {search && <button type="button" className="search-clear" onClick={() => setSearch('')} aria-label="Clear search"><X size={13}/></button>}{!mobile&&<kbd>↵</kbd>}
    </form>
    {searchOpen&&suggestions.length>0&&<div className="search-suggestions"><small>PRODUCT SUGGESTIONS</small>{suggestions.map((suggestion)=><Link key={suggestion.slug} href={`/products/${suggestion.slug}`} onClick={()=>setSearchOpen(false)}><span><b>{suggestion.name}</b><em>{suggestion.brand} · {suggestion.category.name}</em></span><ArrowRight size={14}/></Link>)}<button onClick={submitSearch}>See all results for “{search}”</button></div>}
  </div>;
  const signOut = async () => {
    if (!window.confirm('Sign out of your NexaMart account?')) return;
    await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
    setAccount(null);
    window.dispatchEvent(new Event('nexa-auth'));
    router.push('/');
  };

  return <>
    <div className="topline"><span>✦ NEXAMART EVERYDAY EDIT</span><span>Free delivery over ₹5,000</span><span className="topline-right">Extra savings on eligible payment methods <b>✦</b></span></div>
    <header className="header">
      <div className="nav-main wrap">
        <button className="icon-button mobile-menu" aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} onClick={() => setMenu((open) => !open)}>{menu?<X size={21}/>:<Menu size={21}/>}</button>
        <Link href="/" className="brand"><span className="brand-mark"><Sparkles size={20}/></span><span>Nexa<span>Mart</span><small>GOOD FINDS, EVERY DAY</small></span></Link>
        <nav className={`nav-links ${menu?'open':''}`} aria-label="Main navigation">
          <Link className={path==='/products'?'active':''} href="/products" onClick={()=>setMenu(false)}>Shop all</Link>
          <div className={`nav-cat ${departmentsOpen?'expanded':''}`} onMouseEnter={()=>setDepartmentsOpen(true)} onMouseLeave={()=>setDepartmentsOpen(false)}>
            <button className="nav-departments" type="button" aria-expanded={departmentsOpen} aria-controls="departments-menu" onClick={()=>setDepartmentsOpen((open)=>!open)}>Departments <ChevronDown size={14}/></button>
            <div className="mega-menu" id="departments-menu" aria-label="Shop departments">{categories.map((category,index)=><Link key={category.slug} href={`/categories/${category.slug}`} onClick={()=>{setMenu(false);setDepartmentsOpen(false)}}><span className={`mega-dot dot-${index%5}`}/>{category.name}<small>{category.productCount} products</small></Link>)}{!categories.length&&<span className="category-menu-empty">Departments are loading…</span>}</div>
          </div>
          <Link href="/products?sort=popular">Bestsellers</Link><Link href="/products?maxPrice=4999">Under ₹4,999</Link>
        </nav>
        <div className="header-search">{searchControl()}</div>
        <div className="nav-actions">
          {account?<><Link href={account.role==='ADMIN'?'/admin':'/account'} className="nav-user" aria-label="Your account"><UserRound size={19}/><span>{account.name.split(' ')[0]}</span></Link>{account.role==='ADMIN'&&<Link href="/admin" className="admin-badge">Admin</Link>}<button className="icon-button logout-mini" aria-label="Sign out" onClick={signOut}><LogOut size={17}/></button></>:<Link href="/login" className="nav-user" aria-label="Your account"><UserRound size={19}/><span>Account</span></Link>}
          <Link href="/wishlist" className="wishlist-link" aria-label={`Wishlist, ${savedCount} items`}><Heart size={19}/>{savedCount>0&&<b>{savedCount}</b>}</Link>
          <Link href="/cart" className="bag-link" aria-label={`Cart, ${count} items`}><ShoppingBag size={20}/><span>Cart</span>{count>0&&<b>{count}</b>}</Link>
        </div>
      </div>
      <div className="nav-mobile-search wrap">{searchControl(true)}</div>
    </header>
  </>;
}
