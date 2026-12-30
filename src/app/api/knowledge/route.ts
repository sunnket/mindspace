import { NextRequest, NextResponse } from 'next/server';
import type {
  KnowledgeBookData,
  KnowledgeKind,
  KnowledgePackageData,
  KnowledgePaperData,
  KnowledgeTickerData,
} from '@/lib/knowledgeCards';

export const runtime = 'nodejs';
export const maxDuration = 12;
export const dynamic = 'force-dynamic';

const UA = 'Canvabrains/1.0 (https://github.com/sunnket/mindspace)';
const TIMEOUT_MS = 7_500;

const CRYPTO_ALIASES: Record<string, { id: string; symbol: string; name: string }> = {
  btc: { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin' },
  bitcoin: { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin' },
  eth: { id: 'ethereum', symbol: 'ETH', name: 'Ethereum' },
  ethereum: { id: 'ethereum', symbol: 'ETH', name: 'Ethereum' },
  sol: { id: 'solana', symbol: 'SOL', name: 'Solana' },
  solana: { id: 'solana', symbol: 'SOL', name: 'Solana' },
  doge: { id: 'dogecoin', symbol: 'DOGE', name: 'Dogecoin' },
  dogecoin: { id: 'dogecoin', symbol: 'DOGE', name: 'Dogecoin' },
  xrp: { id: 'ripple', symbol: 'XRP', name: 'XRP' },
  ada: { id: 'cardano', symbol: 'ADA', name: 'Cardano' },
  bnb: { id: 'binancecoin', symbol: 'BNB', name: 'BNB' },
  matic: { id: 'matic-network', symbol: 'POL', name: 'Polygon' },
  usdt: { id: 'tether', symbol: 'USDT', name: 'Tether' },
};

function cleanXml(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function xmlTag(block: string, tag: string): string {
  const m = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i').exec(block);
  return m ? cleanXml(m[1]) : '';
}

async function fetchArxivPaper(q: string): Promise<KnowledgePaperData | null> {
  try {
    const arxivId = /^(\d{4}\.\d{4,5}(?:v\d+)?)$/i.exec(q.replace(/^arxiv:/i, '').trim());
    const url = arxivId
      ? `https://export.arxiv.org/api/query?id_list=${encodeURIComponent(arxivId[1])}`
      : `https://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(q)}&max_results=1`;

    const res = await fetch(url, {
      headers: { 'User-Agent': UA },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;

    const xml = await res.text();
    const entryMatch = /<entry>([\s\S]*?)<\/entry>/i.exec(xml);
    if (!entryMatch) return null;
    const entry = entryMatch[1];

    const title = xmlTag(entry, 'title');
    if (!title) return null;

    const authors: string[] = [];
    const authorRe = /<author>[\s\S]*?<name>([\s\S]*?)<\/name>[\s\S]*?<\/author>/gi;
    let am: RegExpExecArray | null;
    while ((am = authorRe.exec(entry)) !== null && authors.length < 4) {
      const name = cleanXml(am[1]);
      if (name) authors.push(name);
    }

    const idUrl = xmlTag(entry, 'id');
    const published = xmlTag(entry, 'published');
    const year = published.slice(0, 4) || '';
    const summary = xmlTag(entry, 'summary').slice(0, 320);
    const pdfMatch = /<link[^>]+title=["']pdf["'][^>]+href=["']([^"']+)["']/i.exec(entry);
    const pdfUrl = pdfMatch?.[1] || (idUrl.includes('/abs/') ? idUrl.replace('/abs/', '/pdf/') : undefined);

    return {
      kind: 'paper',
      title,
      authors,
      year,
      venue: 'arXiv',
      abstract: summary,
      url: idUrl || `https://arxiv.org/search/?query=${encodeURIComponent(q)}`,
      pdfUrl,
      source: 'arXiv',
    };
  } catch {
    return null;
  }
}

async function fetchCrossrefPaper(q: string): Promise<KnowledgePaperData | null> {
  try {
    const isDoi = /^10\.\d{4,9}\/\S+$/i.test(q.trim());
    const url = isDoi
      ? `https://api.crossref.org/works/${encodeURIComponent(q.trim())}`
      : `https://api.crossref.org/works?query=${encodeURIComponent(q)}&rows=1`;

    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;

    const json = (await res.json()) as {
      message?: {
        items?: Array<Record<string, unknown>>;
      } & Record<string, unknown>;
    };
    const item = isDoi ? json.message : json.message?.items?.[0];
    if (!item) return null;

    const titles = item.title as string[] | undefined;
    const title = titles?.[0]?.trim() || '';
    if (!title) return null;

    const rawAuthors = (item.author as Array<{ given?: string; family?: string }> | undefined) ?? [];
    const authors = rawAuthors
      .slice(0, 4)
      .map((a) => [a.given, a.family].filter(Boolean).join(' '))
      .filter(Boolean);

    const issued = (item.issued as { 'date-parts'?: number[][] } | undefined)?.['date-parts']?.[0]?.[0];
    const venues = item['container-title'] as string[] | undefined;
    const abstract = typeof item.abstract === 'string' ? cleanXml(item.abstract).slice(0, 320) : '';
    const doi = typeof item.DOI === 'string' ? item.DOI : '';

    return {
      kind: 'paper',
      title,
      authors,
      year: issued ? String(issued) : '',
      venue: venues?.[0],
      citations: typeof item['is-referenced-by-count'] === 'number' ? item['is-referenced-by-count'] : undefined,
      abstract: abstract || 'Peer-reviewed publication indexed via Crossref.',
      url: typeof item.URL === 'string' ? item.URL : doi ? `https://doi.org/${doi}` : 'https://crossref.org',
      source: 'Crossref',
    };
  } catch {
    return null;
  }
}

async function fetchPaper(q: string): Promise<KnowledgePaperData | null> {
  const isDoi = /^10\.\d{4,9}\/\S+$/i.test(q.trim());
  if (isDoi) {
    return (await fetchCrossrefPaper(q)) ?? (await fetchArxivPaper(q));
  }
  const [arxiv, crossref] = await Promise.all([fetchArxivPaper(q), fetchCrossrefPaper(q)]);
  if (arxiv && crossref) {
    return {
      ...arxiv,
      citations: crossref.citations,
      venue: crossref.venue || arxiv.venue,
    };
  }
  return arxiv ?? crossref;
}

async function fetchBook(q: string): Promise<KnowledgeBookData | null> {
  try {
    const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=1&fields=title,author_name,first_publish_year,number_of_pages_median,cover_i,key,subject`;
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;

    const json = (await res.json()) as {
      docs?: Array<{
        title?: string;
        author_name?: string[];
        first_publish_year?: number;
        number_of_pages_median?: number;
        cover_i?: number;
        key?: string;
        subject?: string[];
      }>;
    };
    const doc = json.docs?.[0];
    if (!doc?.title) return null;

    return {
      kind: 'book',
      title: doc.title,
      authors: (doc.author_name ?? []).slice(0, 3),
      year: doc.first_publish_year,
      pages: doc.number_of_pages_median,
      subjects: (doc.subject ?? []).slice(0, 3),
      coverUrl: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : undefined,
      url: doc.key ? `https://openlibrary.org${doc.key}` : `https://openlibrary.org/search?q=${encodeURIComponent(q)}`,
    };
  } catch {
    return null;
  }
}

async function fetchFxTicker(base: string, quote: string): Promise<KnowledgeTickerData | null> {
  try {
    const end = new Date();
    const start = new Date(end.getTime() - 10 * 86_400_000);
    const fmt = (d: Date) => d.toISOString().slice(0, 10);

    const [latestRes, seriesRes] = await Promise.all([
      fetch(`https://api.frankfurter.app/latest?from=${base}&to=${quote}`, {
        headers: { 'User-Agent': UA, Accept: 'application/json' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }),
      fetch(`https://api.frankfurter.app/${fmt(start)}..${fmt(end)}?from=${base}&to=${quote}`, {
        headers: { 'User-Agent': UA, Accept: 'application/json' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }),
    ]);

    if (!latestRes.ok) return null;
    const latest = (await latestRes.json()) as { rates?: Record<string, number>; date?: string };
    const price = latest.rates?.[quote];
    if (typeof price !== 'number') return null;

    let history: number[] = [price];
    let change24h: number | undefined;
    if (seriesRes.ok) {
      const series = (await seriesRes.json()) as { rates?: Record<string, Record<string, number>> };
      const points = Object.entries(series.rates ?? {})
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([, r]) => r[quote])
        .filter((v): v is number => typeof v === 'number');
      if (points.length >= 2) {
        history = points;
        const prev = points[points.length - 2];
        if (prev > 0) change24h = ((price - prev) / prev) * 100;
      }
    }

    return {
      kind: 'ticker',
      symbol: `${base}/${quote}`,
      name: `${base} to ${quote} Exchange Rate`,
      price,
      currency: quote,
      change24h,
      history,
      category: 'fx',
      updatedAt: latest.date || new Date().toISOString().slice(0, 10),
    };
  } catch {
    return null;
  }
}

async function fetchCryptoTicker(q: string): Promise<KnowledgeTickerData | null> {
  const key = q.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
  const mapped = CRYPTO_ALIASES[key] ?? { id: key, symbol: key.toUpperCase().slice(0, 6), name: q.trim() };

  try {
    const url = `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(mapped.id)}&vs_currencies=usd&include_24hr_change=true`;
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;

    const json = (await res.json()) as Record<string, { usd?: number; usd_24h_change?: number }>;
    const row = json[mapped.id];
    if (!row || typeof row.usd !== 'number') return null;

    const change = typeof row.usd_24h_change === 'number' ? row.usd_24h_change : undefined;
    const prev = change !== undefined ? row.usd / (1 + change / 100) : row.usd;

    return {
      kind: 'ticker',
      symbol: `${mapped.symbol}/USD`,
      name: mapped.name,
      price: row.usd,
      currency: 'USD',
      change24h: change,
      history: [prev, (prev + row.usd) / 2, row.usd],
      category: 'crypto',
      updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
  } catch {
    return null;
  }
}

async function fetchTicker(q: string): Promise<KnowledgeTickerData | null> {
  const fxMatch = /^([a-z]{3})\s*[/\-\s]\s*([a-z]{3})$/i.exec(q.trim());
  if (fxMatch) {
    return fetchFxTicker(fxMatch[1].toUpperCase(), fxMatch[2].toUpperCase());
  }
  const crypto = await fetchCryptoTicker(q);
  if (crypto) return crypto;
  if (/^[a-z]{3}$/i.test(q.trim())) {
    return fetchFxTicker('USD', q.trim().toUpperCase());
  }
  return null;
}

async function fetchNpmPackage(name: string): Promise<KnowledgePackageData | null> {
  try {
    const clean = name.trim();
    const [metaRes, dlRes] = await Promise.all([
      fetch(`https://registry.npmjs.org/${encodeURIComponent(clean)}/latest`, {
        headers: { 'User-Agent': UA, Accept: 'application/json' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }),
      fetch(`https://api.npmjs.org/downloads/point/last-week/${encodeURIComponent(clean)}`, {
        headers: { 'User-Agent': UA, Accept: 'application/json' },
        signal: AbortSignal.timeout(4_500),
      }).catch(() => null),
    ]);
    if (!metaRes.ok) return null;

    const meta = (await metaRes.json()) as {
      name?: string;
      version?: string;
      description?: string;
      license?: string | { type?: string };
      homepage?: string;
    };
    const dl = dlRes && dlRes.ok ? ((await dlRes.json()) as { downloads?: number }) : null;
    const license = typeof meta.license === 'string' ? meta.license : meta.license?.type;

    return {
      kind: 'package',
      registry: 'npm',
      name: meta.name || clean,
      version: meta.version || 'latest',
      description: meta.description || 'JavaScript / TypeScript package on npm.',
      license,
      weeklyDownloads: typeof dl?.downloads === 'number' ? dl.downloads : undefined,
      installCmd: `npm i ${meta.name || clean}`,
      homepage: meta.homepage,
      url: `https://www.npmjs.com/package/${encodeURIComponent(meta.name || clean)}`,
    };
  } catch {
    return null;
  }
}

async function fetchPypiPackage(name: string): Promise<KnowledgePackageData | null> {
  try {
    const clean = name.trim();
    const res = await fetch(`https://pypi.org/pypi/${encodeURIComponent(clean)}/json`, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;

    const json = (await res.json()) as {
      info?: {
        name?: string;
        version?: string;
        summary?: string;
        license?: string;
        home_page?: string;
        project_url?: string;
      };
    };
    const info = json.info;
    if (!info?.name) return null;

    return {
      kind: 'package',
      registry: 'pypi',
      name: info.name,
      version: info.version || 'latest',
      description: info.summary || 'Python package on PyPI.',
      license: info.license && info.license.length < 32 ? info.license : undefined,
      installCmd: `pip install ${info.name}`,
      homepage: info.home_page || undefined,
      url: info.project_url || `https://pypi.org/project/${encodeURIComponent(info.name)}/`,
    };
  } catch {
    return null;
  }
}

async function fetchPackage(q: string): Promise<KnowledgePackageData | null> {
  const trimmed = q.trim();
  if (/^pypi:/i.test(trimmed)) {
    return fetchPypiPackage(trimmed.replace(/^pypi:/i, ''));
  }
  if (/^npm:/i.test(trimmed)) {
    return fetchNpmPackage(trimmed.replace(/^npm:/i, ''));
  }
  return (await fetchNpmPackage(trimmed)) ?? (await fetchPypiPackage(trimmed));
}

export async function GET(req: NextRequest) {
  const kind = req.nextUrl.searchParams.get('kind') as KnowledgeKind | null;
  const q = req.nextUrl.searchParams.get('q')?.trim() ?? '';

  if (!kind || !['paper', 'book', 'ticker', 'package'].includes(kind)) {
    return NextResponse.json(
      { success: false, error: 'Specify ?kind=paper|book|ticker|package' },
      { status: 400 }
    );
  }
  if (!q) {
    return NextResponse.json({ success: false, error: 'Provide ?q=<query>' }, { status: 400 });
  }

  try {
    let data = null;
    if (kind === 'paper') data = await fetchPaper(q);
    else if (kind === 'book') data = await fetchBook(q);
    else if (kind === 'ticker') data = await fetchTicker(q);
    else if (kind === 'package') data = await fetchPackage(q);

    if (!data) {
      return NextResponse.json(
        { success: false, error: `No ${kind} result found for "${q}"` },
        { status: 404 }
      );
    }

    const maxAge = kind === 'ticker' ? 120 : 3600;
    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': `public, max-age=${maxAge}` } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
