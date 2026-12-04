'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ChevronDown, Heart, LogOut, Menu, Search, ShoppingBag, Sparkles, UserRound } from 'lucide-react';
import { categories } from '@/lib/catalog';
import { api } from '@/lib/api';
import { useCart } from '@/store/cart';

type Account = { id: string; name: string; role: string };

export function Header() {
  const count = useCart((s) => s.count());
  const savedCount = useCart((s) => s.savedSlugs.length);
  const router = useRouter();
  const path = usePathname();
  const [search, setSearch] = useState('');
  const [menu, setMenu] = useState(false);
  const [account, setAccount] = useState<Account | null>(null);

  useEffect(() => {
    const readAccount = () => api<{ user: Account }>('/auth/me').then((r) => setAccount(r.user)).catch(() => setAccount(null));
    void readAccount();
    window.addEventListener('nexa-auth', readAccount);
    return () => window.removeEventListener('nexa-auth', readAccount);
  }, []);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const query = search.trim();
    router.push(`/products${query ? `?search=${encodeURIComponent(query)}` : ''}`);
    setMenu(false);
  };
  const searchForm = (mobile = false) => <form className="search-box" onSubmit={submitSearch}>
    <Search size={17}/><input aria-label="Search products" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find something lovely…"/>{!mobile && <kbd>↵</kbd>}
  </form>;
  const signOut = async () => {
    await api('/auth/logout', { method: 'POST' });
    setAccount(null);
    window.dispatchEvent(new Event('nexa-auth'));
    router.push('/');
  };

  return <>
    <div className="topline"><span>✦ A little something extra</span><span>Complimentary delivery over $50</span><span className="topline-right">Thoughtfully picked. Happily delivered. <b>✦</b></span></div>
    <header className="header">
      <div className="nav-main wrap">
        <button className="icon-button mobile-menu" aria-label="Open menu" onClick={() => setMenu((v) => !v)}><Menu size={21}/></button>
        <Link href="/" className="brand"><span className="brand-mark"><Sparkles size={20}/></span><span>Nexa<span>Mart</span><small>GOOD FINDS, EVERY DAY</small></span></Link>
        <nav className={`nav-links ${menu ? 'open' : ''}`} aria-label="Main navigation">
          <Link className={path === '/products' ? 'active' : ''} href="/products">Shop all</Link>
          <div className="nav-cat" onMouseEnter={() => setMenu(true)} onMouseLeave={() => setMenu(false)}>
            <Link href="/products">Departments <ChevronDown size={14}/></Link>
            <div className="mega-menu">{categories.map((category, i) => <Link key={category} href={`/products?category=${encodeURIComponent(category)}`}><span className={`mega-dot dot-${i}`}/>{category}<small>Explore collection</small></Link>)}</div>
          </div>
          <Link href="/products?sort=featured">The good stuff</Link><Link href="/products?offer=true">Under $100</Link>
        </nav>
        <div className="header-search">{searchForm()}</div>
        <div className="nav-actions">
          {account ? <><Link href="/orders" className="nav-user" aria-label="Your orders"><UserRound size={19}/><span>{account.name.split(' ')[0]}</span></Link>{account.role === 'ADMIN' && <Link href="/admin" className="admin-badge">Admin</Link>}<button className="icon-button logout-mini" aria-label="Sign out" onClick={signOut}><LogOut size={17}/></button></> : <Link href="/login" className="nav-user" aria-label="Your account"><UserRound size={19}/><span>Account</span></Link>}
          <Link href="/wishlist" className="wishlist-link" aria-label={`Saved finds, ${savedCount}`}><Heart size={19}/>{savedCount > 0 && <b>{savedCount}</b>}</Link>
          <Link href="/cart" className="bag-link" aria-label={`Shopping bag, ${count} items`}><ShoppingBag size={20}/><span>Bag</span>{count > 0 && <b>{count}</b>}</Link>
        </div>
      </div>
      <div className="nav-mobile-search wrap">{searchForm(true)}</div>
    </header>
  </>;
}
