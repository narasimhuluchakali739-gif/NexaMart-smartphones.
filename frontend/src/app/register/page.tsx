'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useMemo, useState } from 'react';
import { ArrowRight, Eye, EyeOff, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';

type Registration = { name: string; email: string; phone: string; password: string; confirm: string };
const initial: Registration = { name: '', email: '', phone: '', password: '', confirm: '' };

export default function RegisterPage() {
  const [data, setData] = useState(initial);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const set = (key: keyof Registration, value: string) => setData((current) => ({ ...current, [key]: value }));
  const strength = useMemo(() => [data.password.length >= 8, /[A-Za-z]/.test(data.password), /\d/.test(data.password), /[^A-Za-z0-9]/.test(data.password), data.password.length >= 12].filter(Boolean).length, [data.password]);
  const strengthLabel = !data.password ? 'Use 8+ characters, including a letter and a number' : strength < 3 ? 'Add a letter, number and more characters' : strength < 5 ? 'Getting stronger' : 'Strong password';

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (data.phone && !/^\+?[\d\s().-]{7,25}$/.test(data.phone)) { setError('Enter a valid phone number, including its country code if needed.'); return; }
    if (data.password.length < 8 || !/[A-Za-z]/.test(data.password) || !/\d/.test(data.password)) { setError('Use at least 8 characters with a letter and a number.'); return; }
    if (data.password !== data.confirm) { setError('Your passwords do not match yet.'); return; }
    if (!acceptedTerms) { setError('Please accept the Terms and Privacy Policy to create an account.'); return; }
    setBusy(true);
    try {
      await api('/auth/register', { method: 'POST', body: JSON.stringify({ name: data.name, email: data.email, phone: data.phone, password: data.password }) });
      window.dispatchEvent(new Event('nexa-auth'));
      router.push('/account');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'We could not create your account. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return <div className="auth-page wrap register-layout">
    <section className="auth-story register-story" aria-label="NexaMart member benefits">
      <Link href="/" className="brand auth-brand"><span className="brand-mark"><Sparkles size={20}/></span><span>Nexa<span>Mart</span><small>GOOD FINDS, EVERY DAY</small></span></Link>
      <div className="auth-story-copy"><span className="eyebrow"><Sparkles size={14}/> YOUR GOOD THINGS, TOGETHER</span><h1>A good place<br/>to <em>start.</em></h1><p>Make a free account to keep your favourites, orders and details close at hand.</p></div>
      <div className="auth-benefits"><span>Save your wishlist</span><span>Track every order</span><span>Faster checkout</span></div>
      <span className="auth-photo-credit">Thoughtful picks for everyday life.</span>
    </section>

    <section className="account-card auth-card register-card" aria-labelledby="register-heading">
      <div className="auth-top"><span className="auth-mark"><Sparkles size={22}/></span><span className="eyebrow">A BETTER WAY TO BROWSE</span><h1 id="register-heading">Create your account</h1><p>Keep the good things close.</p></div>
      <form onSubmit={submit} noValidate>
        <div className="auth-form-grid">
          <Field id="register-name" label="Full name" value={data.name} onChange={(value) => set('name', value)} placeholder="Your name" autoComplete="name"/>
          <Field id="register-email" label="Email address" value={data.email} onChange={(value) => set('email', value)} placeholder="you@example.com" type="email" autoComplete="email"/>
          <Field id="register-phone" label="Phone number (optional)" value={data.phone} onChange={(value) => set('phone', value)} placeholder="+91 98765 43210" autoComplete="tel" required={false}/>
          <div className="form-field"><label htmlFor="register-password">Password</label><div className="password-field"><input id="register-password" className="form-input" type={showPassword ? 'text' : 'password'} required minLength={8} autoComplete="new-password" value={data.password} onChange={(event) => set('password', event.target.value)} placeholder="At least 8 characters"/><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div><div className="password-strength" aria-live="polite"><span className={`strength-meter strength-${strength}`}><i/><i/><i/><i/><i/></span><small>{strengthLabel}</small></div></div>
          <div className="form-field"><label htmlFor="register-confirm">Confirm password</label><div className="password-field"><input id="register-confirm" className="form-input" type={showConfirm ? 'text' : 'password'} required autoComplete="new-password" value={data.confirm} onChange={(event) => set('confirm', event.target.value)} placeholder="Enter it again" aria-invalid={Boolean(data.confirm && data.confirm !== data.password)}/><button type="button" aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'} onClick={() => setShowConfirm((visible) => !visible)}>{showConfirm ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div></div>
        </div>
        <label className="auth-check auth-terms"><input type="checkbox" checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)}/><span>I agree to the <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.</span></label>
        {error && <p className="error-text auth-error" role="alert">{error}</p>}
        <button className="button button-coral auth-submit" disabled={busy}>{busy ? 'Creating your account…' : 'Create account'} <ArrowRight size={17}/></button>
      </form>
      <p className="auth-register">Already have an account? <Link href="/login">Sign in</Link></p>
    </section>
  </div>;
}

function Field({ id, label, value, onChange, placeholder, type = 'text', autoComplete, required = true }: { id: string; label: string; value: string; onChange: (value: string) => void; placeholder: string; type?: string; autoComplete?: string; required?: boolean }) {
  return <div className="form-field"><label htmlFor={id}>{label}</label><input id={id} className="form-input" required={required} type={type} autoComplete={autoComplete} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder}/></div>;
}
