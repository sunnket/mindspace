import { create } from 'zustand';
import type { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabaseClient';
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
  autoSignedIn?: boolean;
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
  signUp: (email: string, password: string) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
  resetPassword: (email: string, redirectTo?: string) => Promise<AuthActionResult>;
  updatePassword: (password: string) => Promise<AuthActionResult>;
}

const RELOAD_AFTER_SIGNIN_DELAY_MS = 500;
const SIGN_OUT_SYNC_DEADLINE_MS = 2000;
const SIGN_OUT_NETWORK_DEADLINE_MS = 1500;
let syncingUserId: string | null = null;

function withDeadline<T>(promise: Promise<T>, ms: number): Promise<T | 'timeout'> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve('timeout'), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve('timeout');
      }
    );
  });
}

function clearLocalAuthSession(): void {
  if (typeof window === 'undefined') return;
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('sb-') && key.includes('-auth-token')) {
        localStorage.removeItem(key);
      }
    }
    for (const key of Object.keys(sessionStorage)) {
      if (key.startsWith('auth_synced_')) {
        sessionStorage.removeItem(key);
      }
    }
  } catch {
    // Ignore storage errors in private contexts.
  }
}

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

async function syncUserWorkspace(userId: string, reloadAfterSync: boolean): Promise<void> {
  const storageKey = `auth_synced_${userId}`;
  if (syncingUserId === userId || sessionStorage.getItem(storageKey)) return;

  syncingUserId = userId;
  try {
    const pulled = await pullCloudToLocal(userId);
    if (!pulled) {
      await migrateGuestData(userId);
    }
    sessionStorage.setItem(storageKey, 'true');
    if (reloadAfterSync) {
      setTimeout(() => {
        window.location.reload();
      }, RELOAD_AFTER_SIGNIN_DELAY_MS);
    }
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

    try {
      const hashFeedback = parseAuthHashFeedback();
      if (hashFeedback.errorMessage) {
        set({
          authPrompt: { mode: 'signin', errorMessage: hashFeedback.errorMessage },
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
          if (get().authPrompt?.mode === 'update-password') return;
          void syncUserWorkspace(newSession.user.id, event === 'SIGNED_IN');
        } else if (event === 'SIGNED_OUT') {
          for (const key of Object.keys(sessionStorage)) {
            if (key.startsWith('auth_synced_')) sessionStorage.removeItem(key);
          }
          syncingUserId = null;
        }
      });
    } catch (err) {
      console.error('Failed to initialize auth:', err);
      set({ loading: false, initialized: true });
    }
  },

  signIn: async (email, password) => {
    const cleanedEmail = normalizeEmail(email);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanedEmail,
        password,
      });
      if (error) return { error: toAuthError(error) };

      saveLastAuthEmail(cleanedEmail);
      set({ session: data.session, user: data.user, loading: false });
      return { error: null, autoSignedIn: true };
    } catch (err) {
      return { error: toAuthError(err) };
    }
  },

  signUp: async (email, password) => {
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

      if (data.user && data.user.identities && data.user.identities.length === 0) {
        return {
          error: { message: 'This email is already registered.' },
        };
      }

      saveLastAuthEmail(cleanedEmail);

      // If schema_simple_auth.sql auto-confirmed the row in Postgres while
      // Supabase's dashboard toggle still returned session=null, sign right in!
      if (!data.session) {
        const signInAttempt = await supabase.auth.signInWithPassword({
          email: cleanedEmail,
          password,
        });
        if (!signInAttempt.error && signInAttempt.data.session) {
          set({
            session: signInAttempt.data.session,
            user: signInAttempt.data.user,
            loading: false,
          });
          return { error: null, autoSignedIn: true };
        }
        return { error: null, autoSignedIn: false };
      }

      set({ session: data.session, user: data.user, loading: false });
      return { error: null, autoSignedIn: true };
    } catch (err) {
      return { error: toAuthError(err) };
    }
  },

  signOut: async () => {
    if (get().loading) return;
    set({ loading: true });
    try {
      const uid = get().user?.id;
      if (uid) {
        try {
          const { flushPendingSync } = await import('@/lib/syncService');
          await flushPendingSync(SIGN_OUT_SYNC_DEADLINE_MS);
        } catch (err) {
          console.error('Final sync before logout failed:', err);
        }
      }
      const result = await withDeadline(
        supabase.auth.signOut({ scope: 'local' }),
        SIGN_OUT_NETWORK_DEADLINE_MS
      );
      if (result === 'timeout' || result.error) {
        clearLocalAuthSession();
      }
      const { clearAll } = await import('@/lib/db');
      await clearAll();
      const { clearAllLocalHeroPins } = await import('@/lib/heroPin');
      clearAllLocalHeroPins();
      const { clearAllLocalHeroWallpapers } = await import('@/lib/heroWallpaper');
      clearAllLocalHeroWallpapers();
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
    const cleanedEmail = normalizeEmail(email);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanedEmail, {
        redirectTo: redirectTo || getAuthRedirectOrigin(),
      });
      if (error) return { error: toAuthError(error) };

      saveLastAuthEmail(cleanedEmail);
      return { error: null };
    } catch (err) {
      return { error: toAuthError(err) };
    }
  },

  updatePassword: async (password) => {
    try {
      const { error } = await supabase.auth.updateUser({ password });
      return { error: error ? toAuthError(error) : null };
    } catch (err) {
      return { error: toAuthError(err) };
    }
  },
}));
