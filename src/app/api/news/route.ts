import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 12;
export const dynamic = 'force-dynamic';

/**
 * Free, no-key news search powered by Google News RSS + Hacker News Algolia.
 * Returns both `articles` and `results` for full compatibility across callers.
 */

const UA = 'Canvabrains/1.0 (https://github.com/sunnket/mindspace)';
const TIMEOUT_MS = 7_000;

interface NewsArticle {
  title: string;
  description: string;
  snippet: string;
  url: string;
  source: string;
  publishedAt?: string;
}

function decodeXml(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;|&#x27;/gi, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = re.exec(block);
  return match ? decodeXml(match[1]) : '';
}

async function fetchGoogleNewsRss(query: string): Promise<NewsArticle[]> {
  try {
    const url = query
      ? `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`
      : 'https://news.google.com/rss?hl=en-US&gl=US&ceid=US:en';
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'application/rss+xml,application/xml,text/xml' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return [];
    const xml = await res.text();

    const items: NewsArticle[] = [];
    const itemRe = /<item>([\s\S]*?)<\/item>/gi;
    let match: RegExpExecArray | null;
    while ((match = itemRe.exec(xml)) !== null && items.length < 10) {
      const block = match[1];
      const title = extractTag(block, 'title');
      const link = extractTag(block, 'link');
      const source = extractTag(block, 'source') || 'Google News';
      const pubDate = extractTag(block, 'pubDate');
      const desc = extractTag(block, 'description') || title;
      if (!title || !link || !/^https?:\/\//i.test(link)) continue;
      items.push({
        title,
        description: desc.slice(0, 320),
        snippet: desc.slice(0, 320),
        url: link,
        source,
        publishedAt: pubDate || undefined,
      });
    }
    return items;
  } catch {
    return [];
  }
}

async function fetchHackerNews(query: string): Promise<NewsArticle[]> {
  try {
    const url = query
      ? `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(query)}&tags=story&hitsPerPage=8`
      : 'https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=8';
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      hits?: Array<{ title?: string; url?: string; objectID?: string; created_at?: string; points?: number }>;
    };
    return (data.hits ?? [])
      .filter((h) => h.title)
      .map((h) => {
        const link = h.url || `https://news.ycombinator.com/item?id=${h.objectID ?? ''}`;
        const snippet = `${h.title} (${h.points ?? 0} points on Hacker News)`;
        return {
          title: h.title ?? '',
          description: snippet,
          snippet,
          url: link,
          source: 'Hacker News',
          publishedAt: h.created_at,
        };
      });
  } catch {
    return [];
  }
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q')?.trim() ?? '';

  try {
    const [gnews, hn] = await Promise.all([
      fetchGoogleNewsRss(q),
      fetchHackerNews(q),
    ]);

    const seen = new Set<string>();
    const articles: NewsArticle[] = [];
    for (const item of [...gnews, ...hn]) {
      if (seen.has(item.url)) continue;
      seen.add(item.url);
      articles.push(item);
      if (articles.length >= 10) break;
    }

    return NextResponse.json(
      { success: articles.length > 0, articles, results: articles },
      { headers: { 'Cache-Control': articles.length > 0 ? 'public, max-age=900' : 'no-store' } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ success: false, error: message, articles: [], results: [] }, { status: 500 });
  }
}
