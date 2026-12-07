'use client';

import Link from 'next/link';
import { FormEvent, Suspense, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { ArrowRight, Eye, EyeOff, KeyRound, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';

function ResetForm(){
  const params=useSearchParams();
  const router=useRouter();
  const token=params.get('token')||'';
  const [password,setPassword]=useState('');
  const [confirm,setConfirm]=useState('');
  const [show,setShow]=useState(false);
  const [message,setMessage]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const submit=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();setError('');setMessage('');
    if(password!==confirm){setError('Your passwords do not match.');return}
    setBusy(true);
    try{const result=await api<{message:string}>('/auth/reset-password',{method:'POST',body:JSON.stringify({token,password})});setMessage(result.message);window.setTimeout(()=>router.push('/login'),1200)}catch(cause){setError(cause instanceof Error?cause.message:'This reset link could not be used.')}finally{setBusy(false)}
  };
  return <div className="wrap auth-page recovery-page"><section className="auth-card recovery-card"><Link href="/" className="brand"><span className="brand-mark"><Sparkles size={20}/></span><span>Nexa<span>Mart</span><small>GOOD FINDS, EVERY DAY</small></span></Link><div className="auth-top"><span className="auth-mark"><KeyRound size={21}/></span><span className="eyebrow">SECURE YOUR ACCOUNT</span><h1>Choose a new password</h1><p>Use 8 or more characters with a letter and a number.</p></div>{!token?<div className="recovery-message recovery-error">This reset link is missing its token. Request a new link to continue.</div>:<form onSubmit={submit}><div className="form-field"><label htmlFor="new-password">New password</label><div className="password-field"><input className="form-input" id="new-password" type={show?'text':'password'} required minLength={8} autoComplete="new-password" value={password} onChange={(event)=>setPassword(event.target.value)} placeholder="At least 8 characters"/><button type="button" aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(!show)}>{show?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></div><div className="form-field"><label htmlFor="confirm-password">Confirm new password</label><input className="form-input" id="confirm-password" type={show?'text':'password'} required autoComplete="new-password" value={confirm} onChange={(event)=>setConfirm(event.target.value)} placeholder="Enter it again"/></div>{error&&<p className="error-text auth-error" role="alert">{error}</p>}{message&&<div className="recovery-message" role="status">{message}</div>}<button className="button button-coral auth-submit" disabled={busy}>{busy?'Updating password…':'Reset password'} <ArrowRight size={16}/></button></form>}<p className="auth-register"><Link href="/login">Back to sign in</Link></p></section></div>;
}

export default function ResetPasswordPage(){return <Suspense fallback={<div className="wrap loading-page">Loading password reset…</div>}><ResetForm/></Suspense>}
