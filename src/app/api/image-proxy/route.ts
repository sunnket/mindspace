import { NextRequest, NextResponse } from 'next/server';
import { readBodyWithLimit, safeFetch } from '@/lib/safeFetch';

export const runtime = 'nodejs';
export const maxDuration = 25;
export const dynamic = 'force-dynamic';

const MAX_BYTES = 12 * 1024 * 1024;

export async function POST(req: NextRequest) {
  let body: { url?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const rawUrl = (body.url || '').trim();
  if (!rawUrl) return NextResponse.json({ error: 'Missing url' }, { status: 400 });
  if (rawUrl.startsWith('data:')) {
    return NextResponse.json({ dataUrl: rawUrl });
  }

  try {
    const res = await safeFetch(rawUrl, {
      timeoutMs: 15_000,
      headers: {
        'User-Agent': 'Canvabrains/1.0 (https://github.com/sunnket/mindspace)',
        Accept: 'image/*,*/*;q=0.8',
      },
    });
    if (!res.ok) {
      return NextResponse.json({ error: `The image host returned ${res.status}.` }, { status: 502 });
    }

    const contentType = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!contentType.startsWith('image/')) {
      void res.body?.cancel();
      return NextResponse.json({ error: 'That URL is not an image.' }, { status: 415 });
    }

    const buf = await readBodyWithLimit(res, MAX_BYTES);
    return NextResponse.json({
      dataUrl: `data:${contentType};base64,${buf.toString('base64')}`,
      bytes: buf.byteLength,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const status = /maximum allowed size/i.test(message) ? 413 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
