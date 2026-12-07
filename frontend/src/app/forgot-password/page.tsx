'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { ArrowLeft, ArrowRight, KeyRound, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';

type ResetResponse = { message:string; resetUrl?:string };

export default function ForgotPasswordPage() {
  const [email,setEmail]=useState('');
  const [message,setMessage]=useState('');
  const [resetUrl,setResetUrl]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const submit=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();setBusy(true);setMessage('');setError('');setResetUrl('');
    try {const result=await api<ResetResponse>('/auth/forgot-password',{method:'POST',body:JSON.stringify({email})});setMessage(result.message);setResetUrl(result.resetUrl||'')}
    catch(cause){setError(cause instanceof Error?cause.message:'Could not request a reset link. Try again.')}
    finally{setBusy(false)}
  };
  return <div className="wrap auth-page recovery-page"><section className="auth-card recovery-card"><Link href="/" className="brand"><span className="brand-mark"><Sparkles size={20}/></span><span>Nexa<span>Mart</span><small>GOOD FINDS, EVERY DAY</small></span></Link><div className="auth-top"><span className="auth-mark"><KeyRound size={21}/></span><span className="eyebrow">ACCOUNT ACCESS</span><h1>Reset your password</h1><p>Enter the email address connected to your NexaMart account.</p></div><form onSubmit={submit}><div className="form-field"><label htmlFor="recovery-email">Email address</label><input className="form-input" id="recovery-email" type="email" autoComplete="email" required value={email} onChange={(event)=>setEmail(event.target.value)} placeholder="you@example.com"/></div>{error&&<p className="error-text auth-error" role="alert">{error}</p>}{message&&<div className="recovery-message" role="status">{message}</div>}{resetUrl&&<Link className="button button-coral auth-submit recovery-link" href={resetUrl}>Continue to development reset <ArrowRight size={16}/></Link>}{!resetUrl&&<button className="button button-coral auth-submit" disabled={busy}>{busy?'Checking…':'Send reset instructions'} <ArrowRight size={16}/></button>}</form><Link className="recovery-back" href="/login"><ArrowLeft size={14}/> Back to sign in</Link></section></div>;
}
