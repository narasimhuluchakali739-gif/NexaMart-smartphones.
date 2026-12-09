// In production, keep API calls on the storefront origin so the Next.js proxy
// can forward them and the session cookie remains first-party. A configured
// public API URL is only used for local development.
const base = (process.env.NODE_ENV === 'production' ? '/api' : process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api').replace(/\/$/, '');
export class ApiError extends Error { constructor(public status:number, public code:string, message:string){super(message);} }
export async function api<T>(path:string, options:RequestInit = {}): Promise<T> {
  const response = await fetch(`${base}${path}`, { ...options, credentials:'include', headers:{ 'Content-Type':'application/json', ...(options.headers||{}) } });
  const data = await response.json().catch(()=>({}));
  if (!response.ok) throw new ApiError(response.status,data?.error?.code||'REQUEST_FAILED',data?.error?.message||'Please try again.');
  return data as T;
}

