'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { ArrowRight, Eye, EyeOff, LockKeyhole, Sparkles, ShieldCheck, Truck } from 'lucide-react';
import { api } from '@/lib/api';
import { useCart } from '@/store/cart';

type LoginUser = { id: string; role: 'ADMIN' | 'CUSTOMER' };
const isDemoBuild = process.env.NODE_ENV !== 'production';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const items = useCart((state) => state.items);

  const signIn = async (address: string, secret: string) => {
    setBusy(true);
    setError('');
    try {
      const { user } = await api<{ user: LoginUser }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: address, password: secret, remember }),
      });
      await api('/cart/merge', {
        method: 'POST',
        body: JSON.stringify({ items: items.map((item) => ({ variantId: item.variant.sku, quantity: item.quantity })) }),
      }).catch(() => undefined);
      window.dispatchEvent(new Event('nexa-auth'));
      const requested = new URLSearchParams(window.location.search).get('next');
      const destination = requested?.startsWith('/') && !requested.startsWith('//') ? requested : user.role === 'ADMIN' ? '/admin' : '/account';
      router.push(destination);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'We could not sign you in. Check your details and try again.');
    } finally {
      setBusy(false);
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void signIn(email, password);
  };

  const demo = (role: 'customer' | 'admin') => {
    const credentials = role === 'admin'
      ? { email: 'admin@nexamart.dev', password: 'AdminPass123!' }
      : { email: 'customer@nexamart.dev', password: 'CustomerPass123!' };
    setEmail(credentials.email);
    setPassword(credentials.password);
    void signIn(credentials.email, credentials.password);
  };

  return <div className="auth-page wrap">
    <section className="auth-story" aria-label="NexaMart shopping benefits">
      <Link href="/" className="brand auth-brand"><span className="brand-mark"><Sparkles size={20}/></span><span>Nexa<span>Mart</span><small>GOOD FINDS, EVERY DAY</small></span></Link>
      <div className="auth-story-copy"><span className="eyebrow"><Sparkles size={14}/> A LITTLE GOOD GOES A LONG WAY</span><h1>Welcome back<br/>to <em>NexaMart.</em></h1><p>Pick up where you left off. Your saved finds and everyday favourites are ready when you are.</p></div>
      <div className="auth-benefits"><span><ShieldCheck/>Secure checkout</span><span><Truck/>Easy delivery &amp; returns</span><span><LockKeyhole/>Private account details</span></div>
      <span className="auth-photo-credit">Everyday finds, thoughtfully picked.</span>
    </section>

    <section className="account-card auth-card" aria-labelledby="login-heading">
      <div className="auth-top"><span className="auth-mark"><Sparkles size={22}/></span><span className="eyebrow">YOUR EVERYDAY EDIT</span><h1 id="login-heading">Sign in</h1><p>Welcome back. Your next good find is close.</p></div>
      <form onSubmit={submit} noValidate>
        <div className="form-field"><label htmlFor="login-email">Email address</label><input id="login-email" className="form-input" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com"/></div>
        <div className="form-field"><div className="auth-label-row"><label htmlFor="login-password">Password</label><Link href="/forgot-password">Forgot password?</Link></div><div className="password-field"><input id="login-password" className="form-input" type={showPassword ? 'text' : 'password'} required autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password"/><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div></div>
        <label className="auth-check"><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)}/><span>Keep me signed in on this device</span></label>
        {error && <p className="error-text auth-error" role="alert">{error}</p>}
        <button className="button button-coral auth-submit" disabled={busy}>{busy ? 'Signing you in…' : 'Sign in securely'} <ArrowRight size={17}/></button>
      </form>

      {isDemoBuild && <div className="auth-demo"><div><b>Just looking around?</b><span>Use a local demo account to explore the store.</span></div><button type="button" onClick={() => demo('customer')} disabled={busy}>Demo customer</button><button type="button" onClick={() => demo('admin')} disabled={busy}>Admin demo</button></div>}
      <p className="auth-register">New to NexaMart? <Link href="/register">Create an account</Link></p>
      <p className="auth-legal">By signing in, you agree to our <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.</p>
    </section>
  </div>;
}
