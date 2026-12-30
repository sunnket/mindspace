const LAST_EMAIL_STORAGE_KEY = 'canvabrains_last_auth_email';

export type AuthErrorKind =
  | 'config'
  | 'offline'
  | 'network'
  | 'timeout'
  | 'credentials'
  | 'unconfirmed'
  | 'rate-limit'
  | 'exists'
  | 'access'
  | 'unknown';

export type AuthSuggestedMode = 'signin' | 'signup' | 'forgot' | 'magic';

export interface FriendlyAuthError {
  kind: AuthErrorKind;
  message: string;
  canRetry?: boolean;
  canResend?: boolean;
  suggestMode?: AuthSuggestedMode;
  suggestLabel?: string;
}

export interface AuthErrorLike {
  message: string;
  name?: string;
  status?: number;
}

export interface AuthHashFeedback {
  isRecovery: boolean;
  errorMessage?: string;
}

export function getAuthRedirectOrigin(): string {
  if (typeof window !== 'undefined' && window.location.origin) {
    return window.location.origin;
  }
  return (process.env.NEXT_PUBLIC_SITE_URL ?? '').trim().replace(/\/+$/, '');
}

/**
 * Reads Supabase auth redirect fragments or query params (`#type=recovery`,
 * `#error=...`, `?error=...`) before they are cleared so expired links and
 * recovery flows open cleanly.
 */
export function parseAuthHashFeedback(): AuthHashFeedback {
  if (typeof window === 'undefined') return { isRecovery: false };
  const rawHash = window.location.hash.replace(/^#/, '');
  const rawSearch = window.location.search.replace(/^\?/, '');
  if (!rawHash && !rawSearch) return { isRecovery: false };

  const hashParams = new URLSearchParams(rawHash);
  const queryParams = new URLSearchParams(rawSearch);
  const type = hashParams.get('type') ?? queryParams.get('type');
  const error = hashParams.get('error') ?? queryParams.get('error');
  const errorCode = hashParams.get('error_code') ?? queryParams.get('error_code');
  const description = hashParams.get('error_description') ?? queryParams.get('error_description');

  if (error || errorCode) {
    const isExpired =
      errorCode === 'otp_expired' || /expired|invalid/i.test(description ?? '');
    return {
      isRecovery: false,
      errorMessage: isExpired
        ? 'That email link has expired or was already used. Request a fresh link below.'
        : description || 'Could not verify that email link. Please try again.',
    };
  }

  return { isRecovery: type === 'recovery' || rawHash.includes('type=recovery') };
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(raw: string): boolean {
  const email = normalizeEmail(raw);
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function getLastAuthEmail(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(LAST_EMAIL_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveLastAuthEmail(email: string): void {
  if (typeof window === 'undefined') return;
  const cleaned = normalizeEmail(email);
  if (!cleaned) return;
  try {
    window.localStorage.setItem(LAST_EMAIL_STORAGE_KEY, cleaned);
  } catch {
    // Storage may be blocked in private browsing; ignore silently.
  }
}

function readErrorFields(error: unknown): { message: string; name: string; status?: number } {
  if (typeof error === 'string') return { message: error, name: '' };
  if (error && typeof error === 'object') {
    const candidate = error as { message?: unknown; name?: unknown; status?: unknown };
    return {
      message: typeof candidate.message === 'string' ? candidate.message : '',
      name: typeof candidate.name === 'string' ? candidate.name : '',
      status: typeof candidate.status === 'number' ? candidate.status : undefined,
    };
  }
  return { message: '', name: '' };
}

export function parseAuthError(
  error: unknown,
  options?: { isConfigured?: boolean; isOnline?: boolean }
): FriendlyAuthError {
  const isConfigured = options?.isConfigured ?? true;
  const isOnline = options?.isOnline ?? (typeof navigator === 'undefined' || navigator.onLine !== false);
  const { message, name, status } = readErrorFields(error);
  const lower = message.toLowerCase();

  if (!isConfigured) {
    return {
      kind: 'config',
      message:
        'Cloud sign-in is not configured in this environment. Check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, then restart the app.',
    };
  }

  if (!isOnline) {
    return {
      kind: 'offline',
      message: "You're offline. Check your connection and try again — your local canvases are safe.",
      canRetry: true,
    };
  }

  if (name === 'AbortError' || /aborted|timeout|timed out/.test(lower)) {
    return {
      kind: 'timeout',
      message: 'The sign-in server took too long to respond. Please try again.',
      canRetry: true,
    };
  }

  if (/failed to fetch|networkerror|load failed|err_network|fetch failed/.test(lower)) {
    return {
      kind: 'network',
      message:
        "Couldn't reach the sign-in server. A VPN, ad blocker, firewall, or temporary network drop can block it.",
      canRetry: true,
    };
  }

  if (/invalid login credentials|invalid email or password/.test(lower)) {
    return {
      kind: 'credentials',
      message: 'Incorrect email or password. Double-check your details or sign in with a link instead.',
      suggestMode: 'magic',
      suggestLabel: 'Email me a sign-in link',
    };
  }

  if (/email not confirmed/.test(lower)) {
    return {
      kind: 'unconfirmed',
      message: 'Please confirm your email first — check your inbox or resend the link below.',
      canResend: true,
    };
  }

  if (status === 429 || /rate limit|too many requests|over_email_send_rate_limit|for security purposes/.test(lower)) {
    return {
      kind: 'rate-limit',
      message: 'Too many attempts right now. Wait a moment and try again.',
    };
  }

  if (/already registered|already exists/.test(lower)) {
    return {
      kind: 'exists',
      message: 'This email already has an account. Sign in instead, or reset your password.',
      suggestMode: 'signin',
      suggestLabel: 'Switch to sign in',
    };
  }

  if (/database error saving new user|not been approved/.test(lower)) {
    return {
      kind: 'access',
      message: 'That email is not approved for canvabrains yet. Ask the owner for an access key.',
    };
  }

  if (/signups not allowed|otp_disabled|user not found/.test(lower)) {
    return {
      kind: 'access',
      message: 'No approved account found for that email. Sign in with your invited email or request access.',
      suggestMode: 'signup',
      suggestLabel: 'Use an access key',
    };
  }

  return {
    kind: 'unknown',
    message: message || 'Something went wrong while signing in. Please try again.',
    canRetry: true,
  };
}
