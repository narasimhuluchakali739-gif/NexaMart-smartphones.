import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const hopByHopHeaders = new Set([
  'connection',
  'content-length',
  'host',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
]);

function getApiBase(): string | null {
  const configured = process.env.API_PROXY_URL?.trim()
    || (process.env.API_PROXY_HOSTPORT ? `http://${process.env.API_PROXY_HOSTPORT}` : '');
  if (!configured) return null;

  const withScheme = /^https?:\/\//i.test(configured) ? configured : `http://${configured}`;
  try {
    const base = new URL(withScheme);
    if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password || base.search || base.hash) return null;
    const path = base.pathname.replace(/\/+$/, '');
    base.pathname = path.endsWith('/api') ? path : `${path}/api`;
    return base.toString().replace(/\/$/, '');
  } catch {
    return null;
  }
}

async function proxy(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const apiBase = getApiBase();
  if (!apiBase) {
    return NextResponse.json({
      error: { code: 'API_PROXY_NOT_CONFIGURED', message: 'The catalog API proxy is not configured.', details: null },
    }, { status: 503 });
  }
  const { path = [] } = await context.params;
  const target = new URL(`${path.map(encodeURIComponent).join('/')}${request.nextUrl.search}`, `${apiBase}/`);
  const headers = new Headers();
  request.headers.forEach((value, name) => {
    if (!hopByHopHeaders.has(name.toLowerCase()) && name.toLowerCase() !== 'accept-encoding') {
      headers.set(name, value);
    }
  });

  try {
    const hasBody = !['GET', 'HEAD'].includes(request.method);
    const rawBody = hasBody ? await request.arrayBuffer() : undefined;
    const upstream = await fetch(target, {
      method: request.method,
      headers,
      body: rawBody && rawBody.byteLength > 0 ? rawBody : undefined,
      cache: 'no-store',
      redirect: 'manual',
      signal: request.signal,
    });

    const responseHeaders = new Headers();
    upstream.headers.forEach((value, name) => {
      const lowerName = name.toLowerCase();
      if (!hopByHopHeaders.has(lowerName) && lowerName !== 'set-cookie' && lowerName !== 'content-encoding') {
        responseHeaders.set(name, value);
      }
    });
    for (const cookie of upstream.headers.getSetCookie()) responseHeaders.append('set-cookie', cookie);

    const responseBody = request.method === 'HEAD' || [204, 205, 304].includes(upstream.status)
      ? null
      : upstream.body;

    return new NextResponse(responseBody, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch {
    return NextResponse.json({
      error: { code: 'API_UPSTREAM_UNAVAILABLE', message: 'The catalog API is unavailable. Please try again shortly.', details: null },
    }, { status: 502 });
  }
}

export const GET = proxy;
export const HEAD = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
