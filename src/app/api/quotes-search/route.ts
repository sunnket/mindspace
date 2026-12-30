import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 10;
export const dynamic = 'force-dynamic';

const UA = 'Canvabrains/1.0 (https://github.com/sunnket/mindspace)';

interface QuoteItem {
  text: string;
  author: string;
  tags: string[];
}

const FALLBACK_QUOTES: QuoteItem[] = [
  { text: 'Simplicity is the ultimate sophistication.', author: 'Leonardo da Vinci', tags: ['design', 'wisdom'] },
  { text: 'The best way to predict the future is to invent it.', author: 'Alan Kay', tags: ['innovation', 'future'] },
  { text: 'Make things as simple as possible, but not simpler.', author: 'Albert Einstein', tags: ['clarity', 'science'] },
  { text: 'What we think, we become.', author: 'Buddha', tags: ['mindfulness', 'focus'] },
  { text: 'Done is better than perfect.', author: 'Sheryl Sandberg', tags: ['action', 'work'] },
];

async function fetchDummyJsonQuotes(): Promise<QuoteItem[]> {
  try {
    const res = await fetch('https://dummyjson.com/quotes?limit=100', {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(5_000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { quotes?: Array<{ quote?: string; author?: string }> };
    return (data.quotes ?? [])
      .filter((item) => item.quote && item.author)
      .map((item) => ({ text: item.quote ?? '', author: item.author ?? '', tags: [] }));
  } catch {
    return [];
  }
}

async function fetchZenQuotes(): Promise<QuoteItem[]> {
  try {
    const res = await fetch('https://zenquotes.io/api/quotes', {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(5_000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as Array<{ q?: string; a?: string }>;
    if (!Array.isArray(data)) return [];
    return data
      .filter((item) => item.q && item.a && !/too many requests/i.test(item.q))
      .map((item) => ({ text: item.q ?? '', author: item.a ?? '', tags: [] }));
  } catch {
    return [];
  }
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q')?.trim().toLowerCase() ?? '';
  const tag = req.nextUrl.searchParams.get('tag')?.trim().toLowerCase() ?? '';
  const rawLimit = Number(req.nextUrl.searchParams.get('limit') || 5);
  const limit = Math.min(10, Math.max(1, Number.isFinite(rawLimit) ? Math.floor(rawLimit) : 5));

  try {
    let pool = await fetchDummyJsonQuotes();
    if (pool.length === 0) pool = await fetchZenQuotes();
    if (pool.length === 0) pool = FALLBACK_QUOTES;

    const filterTerm = q || tag;
    const matched = filterTerm
      ? pool.filter(
          (item) =>
            item.text.toLowerCase().includes(filterTerm) ||
            item.author.toLowerCase().includes(filterTerm)
        )
      : pool;

    const source = matched.length > 0 ? matched : pool;
    const start = source.length > limit ? Math.floor(Math.random() * (source.length - limit + 1)) : 0;
    const results = source.slice(start, start + limit);

    return NextResponse.json(
      { success: true, results },
      { headers: { 'Cache-Control': 'public, max-age=600' } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
