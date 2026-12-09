'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Heart, KeyRound, LogOut, MapPin, PackageCheck, ShieldCheck, UserRound } from 'lucide-react';
import { api } from '@/lib/api';
import { formatINR } from '@/lib/catalog';
import { AddressAutocomplete } from '@/components/AddressAutocomplete';
import type { Product } from '@/types';

type User={id:string;name:string;email:string;phone:string|null;role:string};
type Order={id:string;orderNumber:string;status:string;totalCents:number;createdAt:string;items:{productName:string;quantity:number}[]};
type Address={id:string;label:string;recipientName:string;phone:string;address:string;city:string;postalCode:string;country:string;isDefault:boolean};
const inputClass='form-input';

export default function AccountPage(){
  const router=useRouter();
  const [user,setUser]=useState<User|null>(null);
  const [orders,setOrders]=useState<Order[]>([]);
  const [wishlist,setWishlist]=useState<Product[]>([]);
  const [addresses,setAddresses]=useState<Address[]>([]);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  const [addressOpen,setAddressOpen]=useState(false);
  const [address,setAddress]=useState({recipientName:'',phone:'',address:'',city:'',postalCode:'',country:'India'});
  const [passwords,setPasswords]=useState({currentPassword:'',newPassword:'',confirm:''});

  const load=async()=>{
    setError('');
    try{
      const [me,orderList,saved,addressList]=await Promise.all([
        api<{user:User}>('/auth/me'),api<{orders:Order[]}>('/orders'),api<{products:Product[]}>('/wishlist'),api<{addresses:Address[]}>('/account/addresses'),
      ]);
      setUser(me.user);setOrders(orderList.orders);setWishlist(saved.products);setAddresses(addressList.addresses);
    }catch(cause){setError(cause instanceof Error?cause.message:'Sign in to view your account.');}
  };
  useEffect(()=>{void load()},[]);

  const saveProfile=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();if(!user)return;setBusy(true);setNotice('');setError('');
    try{const form=new FormData(event.currentTarget);const result=await api<{user:User}>('/auth/me',{method:'PATCH',body:JSON.stringify({name:String(form.get('name')),phone:String(form.get('phone'))})});setUser(result.user);setNotice('Your profile has been updated.');window.dispatchEvent(new Event('nexa-auth'))}
    catch(cause){setError(cause instanceof Error?cause.message:'Could not update your profile.')}finally{setBusy(false)}
  };
  const changePassword=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();setError('');setNotice('');
    if(passwords.newPassword!==passwords.confirm){setError('Your new passwords do not match.');return}
    setBusy(true);
    try{await api('/auth/change-password',{method:'POST',body:JSON.stringify({currentPassword:passwords.currentPassword,newPassword:passwords.newPassword})});setNotice('Password updated. Sign in again to continue.');setPasswords({currentPassword:'',newPassword:'',confirm:''});window.dispatchEvent(new Event('nexa-auth'));router.push('/login')}
    catch(cause){setError(cause instanceof Error?cause.message:'Could not update your password.')}finally{setBusy(false)}
  };
  const saveAddress=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();setBusy(true);setError('');
    try{const saved=await api<{address:Address}>('/account/addresses',{method:'POST',body:JSON.stringify({...address,label:'Home',isDefault:addresses.length===0})});setAddresses((list)=>[saved.address,...list]);setAddressOpen(false);setAddress({recipientName:'',phone:'',address:'',city:'',postalCode:'',country:'India'});setNotice('Your address has been saved.')}
    catch(cause){setError(cause instanceof Error?cause.message:'Could not save address.')}finally{setBusy(false)}
  };
  const signOut=async()=>{await api('/auth/logout',{method:'POST'}).catch(()=>undefined);window.dispatchEvent(new Event('nexa-auth'));router.push('/login')};

  if(error&&!user)return <div className="wrap account-dashboard"><div className="empty-state"><span className="empty-icon"><UserRound/></span><h1>Sign in to your account.</h1><p>Your profile, orders, saved finds and addresses are waiting for you.</p><Link href="/login?next=/account" className="button button-dark">Sign in</Link></div></div>;

  return <div className="wrap account-dashboard">
    <div className="breadcrumbs"><Link href="/">Home</Link> / <span>My account</span></div>
    <header className="account-welcome"><div><span className="eyebrow">YOUR NEXAMART</span><h1>Hello, {user?.name.split(' ')[0]||'there'}.</h1><p>All your everyday NexaMart details in one place.</p></div><button className="button button-outline account-logout" onClick={()=>void signOut()}><LogOut size={15}/> Sign out</button></header>
    {error&&<p className="error-text auth-error" role="alert">{error}</p>}{notice&&<p className="account-notice" role="status">{notice}</p>}
    <div className="account-overview-grid"><Link href="/orders" className="account-overview-card"><PackageCheck/><span><b>{orders.length}</b><small>Orders</small></span><ArrowRight/></Link><Link href="/wishlist" className="account-overview-card"><Heart/><span><b>{wishlist.length}</b><small>Saved finds</small></span><ArrowRight/></Link><a href="#saved-addresses" className="account-overview-card"><MapPin/><span><b>{addresses.length}</b><small>Saved addresses</small></span><ArrowRight/></a></div>
    <div className="account-dashboard-grid">
      <div className="account-dashboard-main">
        <section className="account-panel"><div className="account-panel-head"><div><span className="eyebrow">PERSONAL DETAILS</span><h2>Your profile</h2></div><UserRound/></div><form key={user?.id||'guest'} onSubmit={saveProfile} className="account-edit-form"><div className="form-field"><label htmlFor="account-name">Full name</label><input id="account-name" className={inputClass} name="name" required minLength={2} defaultValue={user?.name||''}/></div><div className="form-field"><label htmlFor="account-email">Email</label><input id="account-email" className={inputClass} value={user?.email||''} readOnly/></div><div className="form-field"><label htmlFor="account-phone">Phone</label><input id="account-phone" className={inputClass} name="phone" defaultValue={user?.phone||''} placeholder="+91 98765 43210"/></div><button className="button button-dark" disabled={busy}>Save profile</button></form></section>
        <section className="account-panel" id="saved-addresses"><div className="account-panel-head"><div><span className="eyebrow">DELIVERY DETAILS</span><h2>Saved addresses</h2></div><button className="plain-action" onClick={()=>setAddressOpen(!addressOpen)}>{addressOpen?'Cancel':'Add address'}</button></div>{addressOpen&&<form onSubmit={saveAddress} className="address-form">{(['recipientName','phone','city','postalCode','country'] as const).map((field)=><label key={field} className="form-field"><span>{({recipientName:'Recipient name',phone:'Phone',city:'City',postalCode:'Postal code',country:'Country'})[field]}</span><input className={inputClass} required value={address[field]} onChange={(event)=>setAddress((current)=>({...current,[field]:event.target.value}))}/></label>)}<label className="form-field full"><span>Street address</span><AddressAutocomplete id="account-address-search" value={address.address} country={address.country} onChange={(value)=>setAddress((current)=>({...current,address:value}))} onSelect={(suggestion)=>setAddress((current)=>({...current,address:suggestion.streetLine,city:suggestion.city||current.city,postalCode:suggestion.postalCode||current.postalCode,country:suggestion.country||current.country}))}/></label><button className="button button-coral" disabled={busy}>Save address</button></form>}{addresses.length?<div className="saved-address-list">{addresses.map((item)=><article key={item.id}><div><b>{item.label} {item.isDefault&&<span className="status-chip confirmed">Default</span>}</b><small>{item.recipientName} · {item.phone}</small><p>{item.address}, {item.city}, {item.postalCode}, {item.country}</p></div>{!item.isDefault&&<button className="plain-action" onClick={()=>void api(`/account/addresses/${item.id}/default`,{method:'PATCH'}).then(load)}>Make default</button>}</article>)}</div>:<p className="empty-inline">Add a delivery address to make checkout quicker.</p>}</section>
        <section className="account-panel"><div className="account-panel-head"><div><span className="eyebrow">ACCOUNT SECURITY</span><h2>Change password</h2></div><ShieldCheck/></div><form className="account-edit-form password-change-form" onSubmit={changePassword}><label className="form-field"><span>Current password</span><input className={inputClass} type="password" required autoComplete="current-password" value={passwords.currentPassword} onChange={(event)=>setPasswords((value)=>({...value,currentPassword:event.target.value}))}/></label><label className="form-field"><span>New password</span><input className={inputClass} type="password" required minLength={8} autoComplete="new-password" value={passwords.newPassword} onChange={(event)=>setPasswords((value)=>({...value,newPassword:event.target.value}))}/></label><label className="form-field"><span>Confirm new password</span><input className={inputClass} type="password" required autoComplete="new-password" value={passwords.confirm} onChange={(event)=>setPasswords((value)=>({...value,confirm:event.target.value}))}/></label><button className="button button-dark" disabled={busy}><KeyRound size={14}/> Update password</button></form></section>
      </div>
      <aside className="account-panel account-recent-orders"><div className="account-panel-head"><div><span className="eyebrow">GOOD THINGS ON THEIR WAY</span><h2>Recent orders</h2></div><PackageCheck/></div>{orders.slice(0,5).length?orders.slice(0,5).map((order)=><Link href={`/orders/${order.id}`} className="account-order-row" key={order.id}><span><b>{order.items[0]?.productName||order.orderNumber}</b><small>{order.orderNumber} · {new Date(order.createdAt).toLocaleDateString('en-IN')}</small></span><strong>{formatINR(order.totalCents)}</strong></Link>):<div className="account-empty"><p>No orders just yet.</p><Link href="/products">Browse the edit <ArrowRight size={13}/></Link></div>}<Link className="account-all-orders" href="/orders">View order history <ArrowRight size={14}/></Link></aside>
    </div>
  </div>;
}
