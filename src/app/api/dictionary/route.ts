import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 12;
export const dynamic = 'force-dynamic';

/**
 * Smart multi-source free dictionary & lexical API (zero API keys required).
 *
 * Replaces the single `dictionaryapi.dev` call that frequently returns 403 on
 * cloud/hosted IPs with a resilient, smarter cascade:
 *   1. FreeDictionaryAPI (Wiktionary-backed structured JSON, IPA + examples)
 *   2. Wikimedia Wiktionary REST API (massive coverage, proper User-Agent)
 *   3. dictionaryapi.dev (fallback + pronunciation audio URL)
 *   4. Datamuse (WordNet definitions + synonyms + antonyms + related + spelling fixes)
 *   5. Wikipedia REST summary (acronyms, tech terms, concepts, proper nouns)
 *
 *   GET /api/dictionary?word=<word>
 */

const UA = 'Canvabrains/1.0 (https://github.com/sunnket/mindspace)';
const TIMEOUT_MS = 6_000;

interface DefinitionItem {
  definition: string;
  example?: string;
  synonyms: string[];
  antonyms: string[];
}

interface DictionaryMeaning {
  partOfSpeech: string;
  definitions: DefinitionItem[];
}

interface LexicalLookup {
  word: string;
  phonetic: string;
  audioUrl?: string;
  meanings: DictionaryMeaning[];
  source: string;
  sourceUrl: string;
}

interface DatamuseEnrichment {
  synonyms: string[];
  antonyms: string[];
  related: string[];
  wordnetMeanings: DictionaryMeaning[];
}

function stripHtml(raw: string): string {
  return raw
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

function dedupeWords(words: string[], excludeWord: string, limit: number): string[] {
  const seen = new Set<string>([excludeWord.toLowerCase()]);
  const out: string[] = [];
  for (const w of words) {
    const clean = w.trim();
    const key = clean.toLowerCase();
    if (!clean || seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= limit) break;
  }
  return out;
}

const POS_LABELS: Record<string, string> = {
  n: 'noun',
  v: 'verb',
  adj: 'adjective',
  adv: 'adverb',
  u: 'term',
};

async function fetchFreeDictionaryOrg(word: string): Promise<LexicalLookup | null> {
  try {
    const url = `https://freedictionaryapi.com/api/v1/entries/en/${encodeURIComponent(word)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;

    const data = (await res.json()) as {
      word?: string;
      entries?: Array<{
        partOfSpeech?: string;
        pronunciations?: Array<{ text?: string }>;
        senses?: Array<{
          definition?: string;
          examples?: string[];
          synonyms?: string[];
          antonyms?: string[];
        }>;
        synonyms?: string[];
        antonyms?: string[];
      }>;
    };
    const entries = Array.isArray(data.entries) ? data.entries : [];
    if (entries.length === 0) return null;

    const phonetic =
      entries.flatMap((e) => e.pronunciations ?? []).find((p) => p.text)?.text ?? '';

    const meanings: DictionaryMeaning[] = entries
      .map((entry) => {
        const defs = (entry.senses ?? [])
          .filter((s) => typeof s.definition === 'string' && s.definition.trim())
          .slice(0, 4)
          .map((s) => ({
            definition: stripHtml(s.definition ?? ''),
            example: s.examples?.[0] ? stripHtml(s.examples[0]) : undefined,
            synonyms: (s.synonyms ?? entry.synonyms ?? []).slice(0, 5),
            antonyms: (s.antonyms ?? entry.antonyms ?? []).slice(0, 3),
          }));
        return { partOfSpeech: entry.partOfSpeech || 'term', definitions: defs };
      })
      .filter((m) => m.definitions.length > 0);

    if (meanings.length === 0) return null;

    return {
      word: data.word || word,
      phonetic,
      meanings: meanings.slice(0, 5),
      source: 'freedictionary',
      sourceUrl: `https://en.wiktionary.org/wiki/${encodeURIComponent(word)}`,
    };
  } catch {
    return null;
  }
}

async function fetchWiktionary(word: string): Promise<LexicalLookup | null> {
  try {
    const url = `https://en.wiktionary.org/api/rest_v1/page/definition/${encodeURIComponent(word)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;

    const data = (await res.json()) as {
      en?: Array<{
        partOfSpeech?: string;
        definitions?: Array<{ definition?: string; examples?: string[] }>;
      }>;
    };
    const entries = Array.isArray(data.en) ? data.en : [];
    if (entries.length === 0) return null;

    const meanings: DictionaryMeaning[] = entries
      .map((entry) => ({
        partOfSpeech: (entry.partOfSpeech || 'term').toLowerCase(),
        definitions: (entry.definitions ?? [])
          .map((d) => ({
            definition: stripHtml(d.definition ?? ''),
            example: d.examples?.[0] ? stripHtml(d.examples[0]) : undefined,
            synonyms: [],
            antonyms: [],
          }))
          .filter((d) => d.definition.length > 0)
          .slice(0, 4),
      }))
      .filter((m) => m.definitions.length > 0);

    if (meanings.length === 0) return null;

    return {
      word,
      phonetic: '',
      meanings: meanings.slice(0, 5),
      source: 'wiktionary',
      sourceUrl: `https://en.wiktionary.org/wiki/${encodeURIComponent(word)}`,
    };
  } catch {
    return null;
  }
}

async function fetchDictionaryApiDev(word: string): Promise<LexicalLookup | null> {
  try {
    const url = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;

    const data = (await res.json()) as Array<{
      word?: string;
      phonetic?: string;
      phonetics?: Array<{ text?: string; audio?: string }>;
      meanings?: Array<{
        partOfSpeech?: string;
        synonyms?: string[];
        antonyms?: string[];
        definitions?: Array<{
          definition?: string;
          example?: string;
          synonyms?: string[];
          antonyms?: string[];
        }>;
      }>;
      sourceUrls?: string[];
    }>;
    const entry = Array.isArray(data) ? data[0] : null;
    if (!entry) return null;

    const phonetic = entry.phonetic || entry.phonetics?.find((p) => p.text)?.text || '';
    const audioUrl = entry.phonetics?.find((p) => p.audio && p.audio.startsWith('http'))?.audio;

    const meanings: DictionaryMeaning[] = (entry.meanings ?? [])
      .map((m) => ({
        partOfSpeech: m.partOfSpeech || 'term',
        definitions: (m.definitions ?? [])
          .filter((d) => typeof d.definition === 'string' && d.definition.trim())
          .slice(0, 4)
          .map((d) => ({
            definition: d.definition ?? '',
            example: d.example || undefined,
            synonyms: (d.synonyms?.length ? d.synonyms : m.synonyms ?? []).slice(0, 5),
            antonyms: (d.antonyms?.length ? d.antonyms : m.antonyms ?? []).slice(0, 3),
          })),
      }))
      .filter((m) => m.definitions.length > 0);

    if (meanings.length === 0) return null;

    return {
      word: entry.word || word,
      phonetic,
      audioUrl,
      meanings: meanings.slice(0, 5),
      source: 'dictionaryapi',
      sourceUrl: entry.sourceUrls?.[0] || `https://en.wiktionary.org/wiki/${encodeURIComponent(word)}`,
    };
  } catch {
    return null;
  }
}

async function fetchDatamuseEnrichment(word: string): Promise<DatamuseEnrichment> {
  const fetchJson = async (url: string): Promise<Array<{ word?: string; defs?: string[] }>> => {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': UA, Accept: 'application/json' },
        signal: AbortSignal.timeout(4_500),
      });
      if (!res.ok) return [];
      const json = await res.json();
      return Array.isArray(json) ? json : [];
    } catch {
      return [];
    }
  };

  const q = encodeURIComponent(word);
  const [defRows, synRows, antRows, mlRows] = await Promise.all([
    fetchJson(`https://api.datamuse.com/words?sp=${q}&md=dp&max=1`),
    fetchJson(`https://api.datamuse.com/words?rel_syn=${q}&max=8`),
    fetchJson(`https://api.datamuse.com/words?rel_ant=${q}&max=6`),
    fetchJson(`https://api.datamuse.com/words?ml=${q}&max=8`),
  ]);

  const byPos = new Map<string, DefinitionItem[]>();
  const exactRow = defRows.find((r) => r.word?.toLowerCase() === word.toLowerCase());
  for (const rawDef of exactRow?.defs ?? []) {
    const [posCode, ...rest] = rawDef.split('\t');
    const text = rest.join(' ').trim();
    if (!text) continue;
    const pos = POS_LABELS[posCode] ?? 'term';
    const list = byPos.get(pos) ?? [];
    if (list.length < 4) {
      list.push({ definition: text, synonyms: [], antonyms: [] });
      byPos.set(pos, list);
    }
  }

  const wordnetMeanings: DictionaryMeaning[] = Array.from(byPos.entries()).map(
    ([partOfSpeech, definitions]) => ({ partOfSpeech, definitions })
  );

  return {
    synonyms: dedupeWords(synRows.map((r) => r.word ?? ''), word, 8),
    antonyms: dedupeWords(antRows.map((r) => r.word ?? ''), word, 6),
    related: dedupeWords(mlRows.map((r) => r.word ?? ''), word, 8),
    wordnetMeanings,
  };
}

async function fetchSpellingSuggestions(word: string): Promise<string[]> {
  try {
    const res = await fetch(
      `https://api.datamuse.com/sug?s=${encodeURIComponent(word)}&max=5`,
      { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(4_000) }
    );
    if (!res.ok) return [];
    const rows = (await res.json()) as Array<{ word?: string }>;
    return dedupeWords(rows.map((r) => r.word ?? ''), word, 5);
  } catch {
    return [];
  }
}

async function fetchWikipediaConcept(word: string): Promise<LexicalLookup | null> {
  try {
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(word)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(5_000),
      redirect: 'follow',
    });
    if (!res.ok) return null;

    const data = (await res.json()) as {
      title?: string;
      extract?: string;
      type?: string;
      content_urls?: { desktop?: { page?: string } };
    };
    if (!data.extract || data.type === 'disambiguation') return null;

    return {
      word: data.title || word,
      phonetic: '',
      meanings: [
        {
          partOfSpeech: 'concept',
          definitions: [{ definition: data.extract.slice(0, 360), synonyms: [], antonyms: [] }],
        },
      ],
      source: 'wikipedia',
      sourceUrl: data.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${encodeURIComponent(word)}`,
    };
  } catch {
    return null;
  }
}

async function resolveWord(word: string): Promise<{ lookup: LexicalLookup | null; dm: DatamuseEnrichment }> {
  const [freeDict, wiktionary, dm] = await Promise.all([
    fetchFreeDictionaryOrg(word),
    fetchWiktionary(word),
    fetchDatamuseEnrichment(word),
  ]);

  let lookup = freeDict ?? wiktionary;
  if (!lookup) {
    lookup = await fetchDictionaryApiDev(word);
  }
  if (!lookup && dm.wordnetMeanings.length > 0) {
    lookup = {
      word,
      phonetic: '',
      meanings: dm.wordnetMeanings,
      source: 'datamuse',
      sourceUrl: `https://en.wiktionary.org/wiki/${encodeURIComponent(word)}`,
    };
  }
  if (!lookup) {
    lookup = await fetchWikipediaConcept(word);
  }
  return { lookup, dm };
}

export async function GET(req: NextRequest) {
  const rawWord = req.nextUrl.searchParams.get('word')?.trim() ?? '';
  const cleaned = rawWord.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9-]+$/g, '').toLowerCase();
  if (!cleaned) {
    return NextResponse.json({ success: false, error: 'Provide ?word=' }, { status: 400 });
  }

  try {
    let didYouMean: string | undefined;
    let suggestions: string[] = [];
    let { lookup, dm } = await resolveWord(cleaned);

    // If misspelled or inflected, auto-resolve the top spelling suggestion.
    if (!lookup) {
      suggestions = await fetchSpellingSuggestions(cleaned);
      if (suggestions.length > 0) {
        const retry = await resolveWord(suggestions[0]);
        if (retry.lookup) {
          lookup = retry.lookup;
          dm = retry.dm;
          didYouMean = suggestions[0];
        }
      }
    }

    if (!lookup) {
      return NextResponse.json(
        {
          success: false,
          error: `No definition found for "${cleaned}"`,
          suggestions,
        },
        { status: 404 }
      );
    }

    const entrySynonyms = lookup.meanings.flatMap((m) => m.definitions.flatMap((d) => d.synonyms));
    const entryAntonyms = lookup.meanings.flatMap((m) => m.definitions.flatMap((d) => d.antonyms));
    const synonyms = dedupeWords([...entrySynonyms, ...dm.synonyms], lookup.word, 8);
    const antonyms = dedupeWords([...entryAntonyms, ...dm.antonyms], lookup.word, 6);
    const related = dedupeWords(dm.related, lookup.word, 8);

    const payload = {
      success: true,
      word: lookup.word,
      phonetic: lookup.phonetic,
      audioUrl: lookup.audioUrl,
      meanings: lookup.meanings,
      synonyms,
      antonyms,
      related,
      didYouMean,
      suggestions: suggestions.length > 0 ? suggestions : undefined,
      source: lookup.source,
      sourceUrl: lookup.sourceUrl,
      // Backwards-compatible summary array for agent consumers
      results: lookup.meanings.flatMap((m) =>
        m.definitions.map((d) => ({
          word: lookup.word,
          partOfSpeech: m.partOfSpeech,
          definition: d.definition,
          example: d.example,
          synonyms: d.synonyms.length ? d.synonyms : synonyms.slice(0, 4),
          antonyms: d.antonyms.length ? d.antonyms : antonyms.slice(0, 3),
        }))
      ),
    };

    return NextResponse.json(payload, {
      headers: { 'Cache-Control': 'public, max-age=86400' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
