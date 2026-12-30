import { createClient } from '@supabase/supabase-js';

const PLACEHOLDER_URL = 'https://placeholder-project.supabase.co';
const PLACEHOLDER_KEY = 'placeholder-key';
const PROXY_STICKY_KEY = 'canvabrains_sb_proxy';

const rawUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
const rawAnonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '').trim();

export const isSupabaseConfigured =
  rawUrl.length > 0 &&
  rawAnonKey.length > 0 &&
  rawUrl !== PLACEHOLDER_URL &&
  rawAnonKey !== PLACEHOLDER_KEY;

const supabaseUrl = isSupabaseConfigured ? rawUrl : PLACEHOLDER_URL;
const supabaseAnonKey = isSupabaseConfigured ? rawAnonKey : PLACEHOLDER_KEY;

const CLOUD_REQUEST_TIMEOUT_MS = 15_000;
const DIRECT_PROBE_TIMEOUT_MS = 4_500;

let preferProxyInMemory = false;

function shouldPreferProxy(): boolean {
  if (typeof window === 'undefined') return false;
  if (!isSupabaseConfigured || preferProxyInMemory) return true;
  try {
    return window.sessionStorage.getItem(PROXY_STICKY_KEY) === '1';
  } catch {
    return false;
  }
}

function rememberProxyPreference(): void {
  preferProxyInMemory = true;
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(PROXY_STICKY_KEY, '1');
  } catch {
    // Ignore storage failures in private contexts.
  }
}

function toSameOriginProxyUrl(input: RequestInfo | URL): string | null {
  if (typeof window === 'undefined') return null;
  const rawTarget =
    typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
  try {
    const parsed = new URL(rawTarget);
    const configuredOrigin = new URL(supabaseUrl).origin;
    if (parsed.origin !== configuredOrigin || parsed.origin === window.location.origin) {
      return null;
    }
    const cleanPath = parsed.pathname.replace(/^\/+/, '');
    return `${window.location.origin}/api/supabase/${cleanPath}${parsed.search}`;
  } catch {
    return null;
  }
}

function isFallbackEligibleError(error: unknown): boolean {
  if (error instanceof TypeError) return true;
  if (error && typeof error === 'object' && 'name' in error) {
    return (error as { name?: unknown }).name === 'AbortError';
  }
  return false;
}

async function fetchWithDeadline(
  input: RequestInfo | URL,
  init: RequestInit | undefined,
  timeoutMs: number
): Promise<Response> {
  if (init?.signal) return fetch(input, init);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Resilient Supabase transport:
 * 1. Tries direct HTTPS to Supabase first (with a fast probe deadline).
 * 2. If direct access is blocked by an ISP, ad blocker, Brave Shields, firewall,
 *    or missing client-bundle env vars, transparently relays via same-origin
 *    `/api/supabase/...` and sticks to that path for the session.
 */
const fetchWithTimeout: typeof fetch = async (input, init) => {
  const proxyUrl = toSameOriginProxyUrl(input);

  if (proxyUrl && shouldPreferProxy()) {
    return fetchWithDeadline(proxyUrl, init, CLOUD_REQUEST_TIMEOUT_MS);
  }

  try {
    const timeout = proxyUrl ? DIRECT_PROBE_TIMEOUT_MS : CLOUD_REQUEST_TIMEOUT_MS;
    return await fetchWithDeadline(input, init, timeout);
  } catch (error) {
    const callerAborted = Boolean(init?.signal?.aborted);
    const isOnline = typeof navigator === 'undefined' || navigator.onLine !== false;
    if (!proxyUrl || callerAborted || !isOnline || !isFallbackEligibleError(error)) {
      throw error;
    }
    rememberProxyPreference();
    return fetchWithDeadline(proxyUrl, init, CLOUD_REQUEST_TIMEOUT_MS);
  }
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
  global: {
    fetch: fetchWithTimeout,
  },
});
