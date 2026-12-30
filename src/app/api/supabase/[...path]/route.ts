import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const PLACEHOLDER_URL = 'https://placeholder-project.supabase.co';
const PLACEHOLDER_KEY = 'placeholder-key';
const UPSTREAM_TIMEOUT_MS = 15_000;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 180;

const ALLOWED_TOP_SEGMENTS = new Set(['auth', 'rest', 'storage']);

const FORWARDED_REQ_HEADERS = [
  'accept',
  'accept-profile',
  'cache-control',
  'content-disposition',
  'content-profile',
  'content-type',
  'prefer',
  'range',
  'x-client-info',
  'x-supabase-api-version',
  'x-upsert',
] as const;

const FORWARDED_RES_HEADERS = [
  'content-range',
  'content-type',
  'preference-applied',
  'x-supabase-api-version',
] as const;

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();

function getServerSupabaseConfig(): { url: string; anonKey: string } | null {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? '')
    .trim()
    .replace(/\/+$/, '');
  const anonKey = (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.SUPABASE_ANON_KEY ??
    ''
  ).trim();

  if (!url || !anonKey || url === PLACEHOLDER_URL || anonKey === PLACEHOLDER_KEY) {
    return null;
  }
  return { url, anonKey };
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  if (rateBuckets.size > 500) {
    for (const [key, bucket] of rateBuckets) {
      if (bucket.resetAt <= now) rateBuckets.delete(key);
    }
  }
  const existing = rateBuckets.get(ip);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (existing.count >= RATE_MAX_REQUESTS) return false;
  existing.count += 1;
  return true;
}

function validatePathSegments(segments: string[]): boolean {
  if (segments.length < 2 || !ALLOWED_TOP_SEGMENTS.has(segments[0])) return false;
  return segments.every(
    (seg) => seg.length > 0 && seg !== '.' && seg !== '..' && !/[\\\0]/.test(seg)
  );
}

function buildUpstreamHeaders(req: NextRequest, anonKey: string): Headers {
  const headers = new Headers();
  for (const name of FORWARDED_REQ_HEADERS) {
    const value = req.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set('apikey', anonKey);

  const authHeader = req.headers.get('authorization');
  if (!authHeader || authHeader.includes(PLACEHOLDER_KEY)) {
    headers.set('authorization', `Bearer ${anonKey}`);
  } else {
    headers.set('authorization', authHeader);
  }
  return headers;
}

async function forwardUpstreamRequest(
  req: NextRequest,
  targetUrl: string,
  anonKey: string
): Promise<Response> {
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  const bodyBuffer = hasBody ? await req.arrayBuffer() : undefined;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const upstream = await fetch(targetUrl, {
      method: req.method,
      headers: buildUpstreamHeaders(req, anonKey),
      body: bodyBuffer && bodyBuffer.byteLength > 0 ? bodyBuffer : undefined,
      signal: controller.signal,
      cache: 'no-store',
    });

    const responseHeaders = new Headers();
    for (const name of FORWARDED_RES_HEADERS) {
      const value = upstream.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Upstream Supabase request failed';
    return NextResponse.json({ success: false, error: msg, message: msg }, { status: 502 });
  } finally {
    clearTimeout(timer);
  }
}

async function proxyToSupabase(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<Response> {
  const clientIp =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'local';
  if (!checkRateLimit(clientIp)) {
    return NextResponse.json(
      { success: false, error: 'Too many requests', message: 'Too many requests. Please wait a moment.' },
      { status: 429 }
    );
  }

  const config = getServerSupabaseConfig();
  if (!config) {
    return NextResponse.json(
      {
        success: false,
        code: 'config_missing',
        error: 'Supabase environment variables are not configured on the server.',
        message: 'Supabase environment variables are not configured on the server.',
      },
      { status: 503 }
    );
  }

  const { path } = await context.params;
  if (!Array.isArray(path) || !validatePathSegments(path)) {
    return NextResponse.json(
      { success: false, error: 'Invalid Supabase proxy path', message: 'Invalid proxy path.' },
      { status: 400 }
    );
  }

  const targetUrl = `${config.url}/${path.map(encodeURIComponent).join('/')}${req.nextUrl.search}`;
  return forwardUpstreamRequest(req, targetUrl, config.anonKey);
}

export const GET = proxyToSupabase;
export const POST = proxyToSupabase;
export const PUT = proxyToSupabase;
export const PATCH = proxyToSupabase;
export const DELETE = proxyToSupabase;
export const HEAD = proxyToSupabase;
