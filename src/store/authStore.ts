import { create } from 'zustand';
import type { User, Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import { pullCloudToLocal, migrateGuestData } from '@/lib/syncService';
import {
  getAuthRedirectOrigin,
  normalizeEmail,
  parseAuthHashFeedback,
  saveLastAuthEmail,
  type AuthErrorLike,
} from '@/lib/authErrors';

interface AuthActionResult {
  error: AuthErrorLike | null;
}

interface AuthPromptState {
  mode: 'signin' | 'forgot' | 'update-password';
  errorMessage?: string;
}

interface AuthState {
  user: User | null;
  session: Session | null;
  loading: boolean;
  initialized: boolean;
  authPrompt: AuthPromptState | null;
  clearAuthPrompt: () => void;
  setSession: (session: Session | null) => void;
  initializeAuth: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  signInWithMagicLink: (email: string) => Promise<AuthActionResult>;
  resendVerification: (email: string) => Promise<AuthActionResult>;
  signUp: (email: string, password: string) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
  resetPassword: (email: string, redirectTo?: string) => Promise<AuthActionResult>;
  verifyRecoveryCode: (email: string, code: string) => Promise<AuthActionResult>;
  updatePassword: (password: string) => Promise<AuthActionResult>;
}

const NOT_CONFIGURED_ERROR: AuthErrorLike = {
  name: 'ConfigError',
  message:
    'Cloud sign-in is not configured in this environment. Check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.',
};

const RELOAD_AFTER_SIGNIN_DELAY_MS = 550;
let syncingUserId: string | null = null;
let suppressRecoveryReload = false;

function toAuthError(err: unknown): AuthErrorLike {
  if (err && typeof err === 'object' && 'message' in err) {
    const candidate = err as { message?: unknown; name?: unknown; status?: unknown };
    return {
      message: typeof candidate.message === 'string' ? candidate.message : 'Unexpected auth error.',
      name: typeof candidate.name === 'string' ? candidate.name : undefined,
      status: typeof candidate.status === 'number' ? candidate.status : undefined,
    };
  }
  return { message: typeof err === 'string' ? err : 'Unexpected auth error.' };
}

async function syncUserWorkspace(userId: string): Promise<void> {
  const storageKey = `auth_synced_${userId}`;
  if (syncingUserId === userId || sessionStorage.getItem(storageKey)) return;

  syncingUserId = userId;
  try {
    const pulled = await pullCloudToLocal(userId);
    if (!pulled) {
      await migrateGuestData(userId);
    }
    sessionStorage.setItem(storageKey, 'true');
    setTimeout(() => {
      window.location.reload();
    }, RELOAD_AFTER_SIGNIN_DELAY_MS);
  } catch (err) {
    console.error('Failed to sync workspace after sign-in:', err);
  } finally {
    if (syncingUserId === userId) syncingUserId = null;
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  session: null,
  loading: true,
  initialized: false,
  authPrompt: null,
  clearAuthPrompt: () => set({ authPrompt: null }),

  setSession: (session) => {
    set({
      session,
      user: session?.user ?? null,
      loading: false,
    });
  },

  initializeAuth: async () => {
    if (get().initialized) return;

    if (!isSupabaseConfigured) {
      set({ loading: false, initialized: true });
      return;
    }

    try {
      const hashFeedback = parseAuthHashFeedback();
      if (hashFeedback.errorMessage) {
        set({
          authPrompt: { mode: 'forgot', errorMessage: hashFeedback.errorMessage },
        });
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      } else if (hashFeedback.isRecovery) {
        set({ authPrompt: { mode: 'update-password' } });
      }

      const { data: { session } } = await supabase.auth.getSession();
      set({
        session,
        user: session?.user ?? null,
        loading: false,
        initialized: true,
      });

      supabase.auth.onAuthStateChange((event, newSession) => {
        set({
          session: newSession,
          user: newSession?.user ?? null,
          loading: false,
        });

        if (event === 'PASSWORD_RECOVERY') {
          set({ authPrompt: { mode: 'update-password' } });
          return;
        }

        if (newSession && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) {
          if (suppressRecoveryReload || get().authPrompt?.mode === 'update-password') return;
          void syncUserWorkspace(newSession.user.id);
        } else if (event === 'SIGNED_OUT') {
          sessionStorage.clear();
          syncingUserId = null;
          suppressRecoveryReload = false;
        }
      });
    } catch (err) {
      console.error('Failed to initialize auth:', err);
      set({ loading: false, initialized: true });
    }
  },

  signIn: async (email, password) => {
    if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_ERROR };
    const cleanedEmail = normalizeEmail(email);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanedEmail,
        password,
      });
      if (error) return { error: toAuthError(error) };

      saveLastAuthEmail(cleanedEmail);
      set({ session: data.session, user: data.user, loading: false });
      return { error: null };
    } catch (err) {
      return { error: toAuthError(err) };
    }
  },

  signInWithMagicLink: async (email) => {
    if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_ERROR };
    const cleanedEmail = normalizeEmail(email);

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: cleanedEmail,
        options: {
          emailRedirectTo: getAuthRedirectOrigin(),
          // Keep invite-only enforcement intact: only existing accounts get links.
          shouldCreateUser: false,
        },
      });
      if (error) return { error: toAuthError(error) };

      saveLastAuthEmail(cleanedEmail);
      return { error: null };
    } catch (err) {
      return { error: toAuthError(err) };
    }
  },

  resendVerification: async (email) => {
    if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_ERROR };
    const cleanedEmail = normalizeEmail(email);

    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: cleanedEmail,
        options: {
          emailRedirectTo: getAuthRedirectOrigin(),
        },
      });
      if (error) return { error: toAuthError(error) };
      return { error: null };
    } catch (err) {
      return { error: toAuthError(err) };
    }
  },

  signUp: async (email, password) => {
    if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_ERROR };
    const cleanedEmail = normalizeEmail(email);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: cleanedEmail,
        password,
        options: {
          emailRedirectTo: getAuthRedirectOrigin(),
        },
      });
      if (error) return { error: toAuthError(error) };

      // Anti-enumeration quirk: existing confirmed emails return empty identities.
      if (data.user && data.user.identities && data.user.identities.length === 0) {
        return {
          error: {
            message: 'This email is already registered.',
          },
        };
      }

      saveLastAuthEmail(cleanedEmail);
      set({ session: data.session, user: data.user, loading: false });
      return { error: null };
    } catch (err) {
      return { error: toAuthError(err) };
    }
  },

  signOut: async () => {
    set({ loading: true });
    try {
      const uid = get().user?.id;
      if (uid) {
        try {
          const { pushAllLocalToCloud } = await import('@/lib/syncService');
          await pushAllLocalToCloud(uid);
        } catch (err) {
          console.error('Final sync before logout failed:', err);
        }
      }
      await supabase.auth.signOut();
      const { clearAll } = await import('@/lib/db');
      await clearAll();
      const { useChatStore } = await import('@/store/chatStore');
      useChatStore.getState().reset();
      set({ session: null, user: null, loading: false });
      window.location.reload();
    } catch (err) {
      console.error('Logout error:', err);
      set({ loading: false });
    }
  },

  resetPassword: async (email, redirectTo) => {
    if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_ERROR };
    const cleanedEmail = normalizeEmail(email);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanedEmail, {
        // Use the root origin so it matches Supabase's Site URL directly even
        // when subpath wildcards (/**) haven't been added to Redirect URLs.
        redirectTo: redirectTo || getAuthRedirectOrigin(),
      });
      if (error) return { error: toAuthError(error) };

      saveLastAuthEmail(cleanedEmail);
      return { error: null };
    } catch (err) {
      return { error: toAuthError(err) };
    }
  },

  verifyRecoveryCode: async (email, code) => {
    if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_ERROR };
    const cleanedEmail = normalizeEmail(email);
    const cleanedCode = code.trim();

    suppressRecoveryReload = true;
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: cleanedEmail,
        token: cleanedCode,
        type: 'recovery',
      });
      if (error) {
        suppressRecoveryReload = false;
        return { error: toAuthError(error) };
      }
      set({ session: data.session, user: data.user, loading: false });
      return { error: null };
    } catch (err) {
      suppressRecoveryReload = false;
      return { error: toAuthError(err) };
    }
  },

  updatePassword: async (password) => {
    if (!isSupabaseConfigured) return { error: NOT_CONFIGURED_ERROR };

    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (!error) suppressRecoveryReload = false;
      return { error: error ? toAuthError(error) : null };
    } catch (err) {
      return { error: toAuthError(err) };
    }
  },
}));
