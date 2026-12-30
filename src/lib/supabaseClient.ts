import { createClient } from '@supabase/supabase-js';

const PLACEHOLDER_URL = 'https://placeholder-project.supabase.co';
const PLACEHOLDER_KEY = 'placeholder-key';

const rawUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
const rawAnonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '').trim();

export const isSupabaseConfigured =
  rawUrl.length > 0 &&
  rawAnonKey.length > 0 &&
  rawUrl !== PLACEHOLDER_URL &&
  rawAnonKey !== PLACEHOLDER_KEY;

const supabaseUrl = isSupabaseConfigured ? rawUrl : PLACEHOLDER_URL;
const supabaseAnonKey = isSupabaseConfigured ? rawAnonKey : PLACEHOLDER_KEY;

if (!isSupabaseConfigured) {
  console.warn(
    'Supabase environment variables NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY are missing! Using placeholders.'
  );
}

/**
 * Every cloud request is hard-capped at 15s. Without this, a paused or
 * unreachable Supabase project makes requests hang forever; with autosave
 * running, hanging requests pile up unboundedly and can lag the whole
 * machine.
 */
const CLOUD_REQUEST_TIMEOUT_MS = 15_000;
const TRANSIENT_RETRY_DELAY_MS = 600;

function isTransientNetworkError(error: unknown): boolean {
  if (!(error instanceof TypeError)) return false;
  return /failed to fetch|networkerror|load failed|fetch/i.test(error.message);
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function fetchOnceWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit | undefined
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CLOUD_REQUEST_TIMEOUT_MS);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

const fetchWithTimeout: typeof fetch = async (input, init) => {
  // Respect a caller-provided signal if one exists; otherwise enforce ours.
  if (init?.signal) return fetch(input, init);

  try {
    return await fetchOnceWithTimeout(input, init);
  } catch (error) {
    const isOnline = typeof navigator === 'undefined' || navigator.onLine !== false;
    if (!isOnline || !isTransientNetworkError(error)) {
      throw error;
    }
    // Single retry smooths over momentary Wi-Fi/DNS blips before surfacing an error.
    await wait(TRANSIENT_RETRY_DELAY_MS);
    return fetchOnceWithTimeout(input, init);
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
