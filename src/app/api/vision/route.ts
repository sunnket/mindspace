import { NextRequest, NextResponse } from 'next/server';
import { readBodyWithLimit, safeFetch } from '@/lib/safeFetch';

export const runtime = 'nodejs';
export const maxDuration = 40;
export const dynamic = 'force-dynamic';

/**
 * Vision captioner. The canvas agent is text-only, so when the user asks it to
 * caption / describe / title an IMAGE they placed, the client downscales that
 * image and POSTs it here. We run a NIM vision-language model and return a
 * concrete description the agent then grounds its caption on.
 *
 * POST { image: "data:image/...;base64,…" | "https://…", prompt?: string }
 *  → { description } on success, { error } otherwise (agent degrades gracefully).
 */

const NVIDIA_ENDPOINT = 'https://integrate.api.nvidia.com/v1/chat/completions';

/** Inline-image ceiling for the NIM payload (base64 chars, not bytes). */
const MAX_INLINE_CHARS = 320_000;

/**
 * Fetch a web image and inline it as a data URL.
 *
 * Images placed from web search are plain https URLs, and a browser canvas
 * can't re-encode them (cross-origin taint), so the agent used to go blind on
 * exactly the pictures it most often had to look at. The server has no such
 * restriction — it fetches the bytes and hands them over base64-encoded.
 */
async function inlineRemoteImage(url: string): Promise<string> {
  const res = await safeFetch(url, {
    timeoutMs: 10_000,
    headers: { 'User-Agent': 'Canvabrains/1.0 (https://github.com/sunnket/mindspace)', Accept: 'image/*,*/*;q=0.8' },
  });
  if (!res.ok) throw new Error(`image fetch failed (${res.status})`);

  const contentType = (res.headers.get('content-type') || 'image/jpeg').split(';')[0].trim();
  if (!contentType.startsWith('image/')) throw new Error(`not an image (${contentType})`);

  const maxRawBytes = Math.floor((MAX_INLINE_CHARS * 3) / 4);
  const buf = await readBodyWithLimit(res, maxRawBytes);
  const dataUrl = `data:${contentType};base64,${buf.toString('base64')}`;
  if (dataUrl.length > MAX_INLINE_CHARS) throw new Error('remote image too large to inline');
  return dataUrl;
}

// Vision-capable NIMs, strongest first. If one stalls/errors we fail over.
const VISION_MODELS = [
  'meta/llama-3.2-90b-vision-instruct',
  'meta/llama-3.2-11b-vision-instruct',
  'microsoft/phi-3.5-vision-instruct',
];

const PER_MODEL_TIMEOUT_MS = 12_000;

const DEFAULT_PROMPT =
  'Describe this image in 1-2 vivid, concrete sentences. Name the main subject, the setting, dominant colors, the mood, and transcribe any clearly visible text. Be specific — no hedging, no "this image shows".';

export async function POST(req: NextRequest) {
  try {
    const { image, prompt } = await req.json();

    if (typeof image !== 'string' || !/^(data:image\/|https?:\/\/)/i.test(image)) {
      return NextResponse.json({ error: 'A data:image/... payload or an http(s) image URL is required' }, { status: 400 });
    }

    let inline = image;
    if (!/^data:image\//.test(image)) {
      try {
        inline = await inlineRemoteImage(image);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        return NextResponse.json({ error: `Could not read that image URL: ${msg}` }, { status: 502 });
      }
    }

    // NIM inline images have a payload ceiling; the client should downscale, but
    // guard here so a huge upload fails fast instead of timing out upstream.
    if (inline.length > MAX_INLINE_CHARS) {
      return NextResponse.json({ error: 'Image too large; downscale before sending' }, { status: 413 });
    }

    const apiKeys = [
      process.env.NVIDIA_API_KEY,
      process.env.NVIDIA_API_KEY_2,
      process.env.NVIDIA_API_KEY_3,
      process.env.NVIDIA_API_KEY_4,
      process.env.NVIDIA_API_KEY_5,
    ].filter(Boolean) as string[];
    if (apiKeys.length === 0) {
      return NextResponse.json({ error: 'No NVIDIA API keys configured' }, { status: 500 });
    }

    /* 400 chars was enough for "describe this image" and nothing else. The
       image studio asks this same model to transcribe text verbatim and to
       return object regions as strict JSON, and both need their output format
       spelled out — a truncated instruction produced prose where the caller was
       parsing JSON. 1600 is still far below any payload concern; the image
       beside it is three orders of magnitude bigger. */
    const userPrompt = (typeof prompt === 'string' && prompt.trim()) ? prompt.trim().slice(0, 1600) : DEFAULT_PROMPT;

    let lastError = '';
    for (let m = 0; m < VISION_MODELS.length; m++) {
      const model = VISION_MODELS[m];
      const apiKey = apiKeys[m % apiKeys.length];
      try {
        const res = await fetch(NVIDIA_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
          signal: AbortSignal.timeout(PER_MODEL_TIMEOUT_MS),
          body: JSON.stringify({
            model,
            messages: [
              {
                role: 'user',
                content: [
                  { type: 'text', text: userPrompt },
                  { type: 'image_url', image_url: { url: inline } },
                ],
              },
            ],
            /* Enough room to actually transcribe a screenshot or read out a
               chart — the frame agent asks for every visible word, and 320
               tokens cut those descriptions off mid-sentence. */
            max_tokens: 700,
            temperature: 0.2,
            stream: false,
          }),
        });

        if (!res.ok) {
          lastError = `${model} status ${res.status}: ${(await res.text()).slice(0, 160)}`;
          continue;
        }
        const json = await res.json();
        const rawContent = json?.choices?.[0]?.message?.content;
        const description =
          typeof rawContent === 'string'
            ? rawContent
            : Array.isArray(rawContent)
              ? rawContent.map((c: { text?: string }) => c.text || '').join(' ')
              : '';
        const text = description.trim();
        if (text) {
          return NextResponse.json({ description: text, model });
        }
        lastError = `${model} returned empty content`;
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err);
        console.warn(`Vision model ${model} failed:`, lastError);
      }
    }

    return NextResponse.json({ error: `No vision model responded. ${lastError}` }, { status: 502 });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Vision endpoint error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
