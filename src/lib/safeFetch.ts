import { lookup } from 'node:dns/promises';

const DEFAULT_TIMEOUT_MS = 12_000;
const DEFAULT_MAX_REDIRECTS = 3;

function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127 || a >= 224) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && (b === 168 || b === 0)) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

function parseHexMappedIPv4(hexPart: string): string | null {
  const parts = hexPart.split(':');
  if (parts.length !== 2) return null;
  const hi = parseInt(parts[0], 16);
  const lo = parseInt(parts[1], 16);
  if (!Number.isFinite(hi) || !Number.isFinite(lo) || hi < 0 || hi > 0xffff || lo < 0 || lo > 0xffff) {
    return null;
  }
  return `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
}

function isPrivateIPv6(ip: string): boolean {
  const v = ip.toLowerCase().replace(/^\[|\]$/g, '').split('%')[0];
  if (v === '::' || v === '::1') return true;
  // Link-local fe80::/10 (fe80..febf) and unique-local fc00::/7 (fc.. / fd..)
  if (/^fe[89ab][0-9a-f]/i.test(v)) return true;
  if (v.startsWith('fc') || v.startsWith('fd')) return true;

  const dotted = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(v);
  if (dotted) return isPrivateIPv4(dotted[1]);

  const hexMapped = /^::ffff:([0-9a-f]{1,4}:[0-9a-f]{1,4})$/.exec(v);
  if (hexMapped) {
    const ipv4 = parseHexMappedIPv4(hexMapped[1]);
    return ipv4 ? isPrivateIPv4(ipv4) : true;
  }
  return false;
}

export async function isPublicHost(hostname: string): Promise<boolean> {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.internal') ||
    host.endsWith('.local')
  ) {
    return false;
  }
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) return !isPrivateIPv4(host);
  if (host.includes(':')) return !isPrivateIPv6(host);

  try {
    const records = await lookup(host, { all: true });
    if (!records.length) return false;
    return records.every(({ address, family }) =>
      family === 6 ? !isPrivateIPv6(address) : !isPrivateIPv4(address)
    );
  } catch {
    return false;
  }
}

export interface SafeFetchOptions {
  method?: string;
  headers?: Record<string, string>;
  timeoutMs?: number;
  maxRedirects?: number;
}

/**
 * Fetches an external HTTP(S) URL with SSRF protection across every redirect hop.
 */
export async function safeFetch(rawUrl: string, options?: SafeFetchOptions): Promise<Response> {
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxRedirects = options?.maxRedirects ?? DEFAULT_MAX_REDIRECTS;
  let currentUrl = rawUrl;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const target = new URL(currentUrl);
    if (target.protocol !== 'https:' && target.protocol !== 'http:') {
      throw new Error('Only http(s) URLs are supported.');
    }
    if (!(await isPublicHost(target.hostname))) {
      throw new Error('That host is not publicly reachable.');
    }

    const res = await fetch(target.toString(), {
      method: options?.method ?? 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
      headers: options?.headers,
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      void res.body?.cancel();
      if (!location) throw new Error('Upstream sent a redirect with no destination.');
      currentUrl = new URL(location, target).toString();
      continue;
    }
    return res;
  }

  throw new Error('Too many redirects.');
}

/**
 * Reads a response body up to `maxBytes`, aborting early if exceeded so
 * chunked responses without Content-Length cannot OOM the server.
 */
export async function readBodyWithLimit(res: Response, maxBytes: number): Promise<Buffer> {
  const declared = Number(res.headers.get('content-length') || 0);
  if (declared > maxBytes) {
    void res.body?.cancel();
    throw new Error('Response payload exceeds maximum allowed size.');
  }

  if (!res.body) return Buffer.alloc(0);
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error('Response payload exceeds maximum allowed size.');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  return Buffer.concat(chunks, total);
}
