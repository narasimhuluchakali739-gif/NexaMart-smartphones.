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

function getApiBase() {
  const configured = process.env.API_PROXY_URL?.trim()
    || (process.env.API_PROXY_HOSTPORT ? `http://${process.env.API_PROXY_HOSTPORT}` : '');
  if (!configured) return null;

  const base = configured.replace(/\/+$/, '');
  return base.endsWith('/api') ? base : `${base}/api`;
}

async function proxy(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const apiBase = getApiBase();
  if (!apiBase) {
    return NextResponse.json({
      error: { code: 'API_PROXY_NOT_CONFIGURED', message: 'The catalog API is not configured.', details: null },
    }, { status: 503 });
  }

  const { path } = await context.params;
  const target = new URL(`${path.map(encodeURIComponent).join('/')}${request.nextUrl.search}`, `${apiBase}/`);
  const headers = new Headers();
  request.headers.forEach((value, name) => {
    if (!hopByHopHeaders.has(name.toLowerCase()) && name.toLowerCase() !== 'accept-encoding') {
      headers.set(name, value);
    }
  });

  try {
    const hasBody = !['GET', 'HEAD'].includes(request.method);
    const upstream = await fetch(target, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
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

    return new NextResponse(upstream.body, {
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
