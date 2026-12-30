'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/store/authStore';
import { isSupabaseConfigured } from '@/lib/supabaseClient';
import {
  getLastAuthEmail,
  isValidEmail,
  normalizeEmail,
  parseAuthError,
  type FriendlyAuthError,
} from '@/lib/authErrors';
import AuthAlert from './AuthAlert';
import PasswordField from './PasswordField';
import type { AuthModalMode, AuthModalProps } from './types';

function getHeaderCopy(mode: AuthModalMode): { title: string; subtitle: string } {
  switch (mode) {
    case 'signin':
      return {
        title: 'Welcome back',
        subtitle: 'Pick up your canvases and notes on any device.',
      };
    case 'signup':
      return {
        title: 'Create your account',
        subtitle: 'Enter an email and password to sync your canvases in one step.',
      };
    case 'forgot':
      return {
        title: 'Reset your password',
        subtitle: "Enter your email and we'll send a password reset link.",
      };
    case 'update-password':
      return {
        title: 'Set a new password',
        subtitle: 'Choose a new password for your account.',
      };
  }
}

function getSubmitLabel(mode: AuthModalMode): string {
  switch (mode) {
    case 'signin':
      return 'Sign in';
    case 'signup':
      return 'Create account';
    case 'forgot':
      return 'Send reset link';
    case 'update-password':
      return 'Save new password';
  }
}

function AuthModal({ isOpen, onClose, initialMode = 'signin', initialError }: AuthModalProps) {
  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorState, setErrorState] = useState<FriendlyAuthError | null>(null);
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const emailInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);

  const { signIn, signUp, resetPassword, updatePassword } = useAuthStore();

  useEffect(() => {
    if (!isOpen) return;
    const remembered = getLastAuthEmail();
    const id = window.setTimeout(() => {
      setMode(initialMode);
      setEmail(remembered);
      setPassword('');
      setSuccessMsg('');
      setLoading(false);
      setErrorState(
        !isSupabaseConfigured
          ? parseAuthError(null, { isConfigured: false })
          : initialError
            ? { kind: 'unknown', message: initialError }
            : null
      );
    }, 0);
    return () => window.clearTimeout(id);
  }, [isOpen, initialMode, initialError]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      if ((mode === 'signin' || mode === 'signup') && email.trim() && passwordInputRef.current) {
        passwordInputRef.current.focus();
      } else if (mode !== 'update-password' && emailInputRef.current) {
        emailInputRef.current.focus();
      } else if (passwordInputRef.current) {
        passwordInputRef.current.focus();
      }
    }, 50);
    return () => window.clearTimeout(timer);
    // Focus only when opening or switching modes, not while typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, mode]);

  const switchMode = useCallback((next: AuthModalMode) => {
    setMode(next);
    setErrorState(isSupabaseConfigured ? null : parseAuthError(null, { isConfigured: false }));
    setSuccessMsg('');
  }, []);

  const showError = useCallback((error: unknown) => {
    setErrorState(parseAuthError(error, { isConfigured: isSupabaseConfigured }));
  }, []);

  const runSubmit = useCallback(async () => {
    setErrorState(null);
    setSuccessMsg('');

    if (!isSupabaseConfigured) {
      setErrorState(parseAuthError(null, { isConfigured: false }));
      return;
    }

    const normalized = normalizeEmail(email);
    if (mode !== 'update-password' && !isValidEmail(normalized)) {
      setErrorState({ kind: 'unknown', message: 'Please enter a valid email address.' });
      return;
    }

    if ((mode === 'signin' || mode === 'signup' || mode === 'update-password') && password.length < 6) {
      setErrorState({ kind: 'unknown', message: 'Password must be at least 6 characters.' });
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signin') {
        const { error } = await signIn(normalized, password);
        if (error) {
          showError(error);
        } else {
          setSuccessMsg('Signed in — syncing your workspace…');
          window.setTimeout(onClose, 450);
        }
      } else if (mode === 'signup') {
        const { error, autoSignedIn } = await signUp(normalized, password);
        if (error) {
          showError(error);
        } else if (autoSignedIn) {
          setSuccessMsg('Account created — syncing your workspace…');
          window.setTimeout(onClose, 450);
        } else {
          setSuccessMsg('Account created! You can now sign in.');
          switchMode('signin');
        }
      } else if (mode === 'forgot') {
        const { error } = await resetPassword(normalized);
        if (error) showError(error);
        else setSuccessMsg('Reset link sent — check your inbox.');
      } else if (mode === 'update-password') {
        const { error } = await updatePassword(password);
        if (error) {
          showError(error);
        } else {
          setSuccessMsg('Password saved!');
          window.setTimeout(onClose, 600);
        }
      }
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  }, [email, password, mode, signIn, signUp, resetPassword, updatePassword, onClose, showError, switchMode]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void runSubmit();
  };

  const { title, subtitle } = getHeaderCopy(mode);
  const showTabs = mode === 'signin' || mode === 'signup';
  const showEmail = mode !== 'update-password';
  const showPassword = mode !== 'forgot';

  const passwordHint =
    (mode === 'signup' || mode === 'update-password') && password.length > 0 ? (
      <span
        className={`px-1 text-[10px] font-medium ${
          password.length >= 6 ? 'text-[#217A54] dark:text-[#7CE0B3]' : 'text-[var(--text-tertiary)]'
        }`}
      >
        {password.length >= 6 ? 'Ready (6+ characters)' : `${6 - password.length} more characters needed`}
      </span>
    ) : undefined;

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
          className="fixed inset-0 z-[999] flex items-center justify-center p-4 pointer-events-auto"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#2D2A26]/42 backdrop-blur-[5px]"
          />

          <motion.div
            initial={{ scale: 0.96, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.96, opacity: 0, y: 12 }}
            transition={{ type: 'spring', damping: 26, stiffness: 340 }}
            className="clay-card relative z-10 flex w-full max-w-md flex-col overflow-hidden rounded-[30px] px-8 pb-7 pt-8 text-[var(--text-primary)] [--accent-light:#E9BE9B] [--accent-rgb:216,154,110] [--accent-subtle:rgba(216,154,110,0.12)] [--accent:#D89A6E]"
          >
            <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(216,154,110,0.14),transparent_65%)]" />

            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute right-4 top-4 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[var(--well)] text-[var(--text-muted)] transition-all duration-200 ease-out hover:text-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40 active:scale-95"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>

            <div className="relative mb-5 flex flex-col items-center gap-3 text-center">
              <div className="clay-inset flex h-14 w-14 items-center justify-center rounded-2xl" aria-hidden="true">
                <span className="font-['Bebas_Neue',sans-serif] text-[30px] leading-none text-[var(--accent)]">
                  c
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-['Bebas_Neue',sans-serif] text-[13px] font-light leading-none tracking-tight text-[var(--text-tertiary)]">
                  canvabrains
                </span>
                <h2
                  id="auth-modal-title"
                  className="font-['Playfair_Display',serif] text-[26px] font-normal leading-tight tracking-tight"
                >
                  {title}
                </h2>
                <p className="max-w-[300px] text-xs font-normal leading-relaxed text-[var(--text-tertiary)]">
                  {subtitle}
                </p>
              </div>
            </div>

            {showTabs && (
              <div className="clay-inset relative mb-5 grid grid-cols-2 gap-1 rounded-full p-1">
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className={`cursor-pointer rounded-full py-2 text-xs font-bold transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40 ${
                    mode === 'signin'
                      ? 'bg-[var(--accent)] text-white shadow-sm'
                      : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className={`cursor-pointer rounded-full py-2 text-xs font-bold transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40 ${
                    mode === 'signup'
                      ? 'bg-[var(--accent)] text-white shadow-sm'
                      : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Create account
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="relative flex flex-col gap-3.5" noValidate>
              {errorState && (
                <AuthAlert
                  variant="error"
                  message={errorState.message}
                  canRetry={errorState.canRetry}
                  suggestMode={errorState.suggestMode}
                  suggestLabel={errorState.suggestLabel}
                  busy={loading}
                  onRetry={() => void runSubmit()}
                  onSwitchMode={switchMode}
                />
              )}
              {successMsg && <AuthAlert variant="success" message={successMsg} />}

              {showEmail && (
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="auth-email"
                    className="px-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]"
                  >
                    Email
                  </label>
                  <input
                    id="auth-email"
                    ref={emailInputRef}
                    required
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@domain.com"
                    disabled={loading}
                    className="clay-inset w-full rounded-2xl px-4 py-3 text-sm font-normal text-[var(--text-primary)] outline-none transition-all duration-200 ease-out placeholder:text-[var(--text-muted)] focus:ring-2 focus:ring-[var(--accent)]/40 disabled:opacity-70"
                  />
                </div>
              )}

              {showPassword && (
                <PasswordField
                  id="auth-password"
                  label={mode === 'update-password' ? 'New password' : 'Password'}
                  value={password}
                  onChange={setPassword}
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  disabled={loading}
                  inputRef={passwordInputRef}
                  hint={passwordHint}
                  headerAction={
                    mode === 'signin' ? (
                      <button
                        type="button"
                        onClick={() => switchMode('forgot')}
                        className="cursor-pointer text-[10px] font-semibold text-[var(--accent)] transition-opacity duration-200 ease-out hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40"
                      >
                        Forgot?
                      </button>
                    ) : undefined
                  }
                />
              )}

              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-bold text-white shadow-sm transition-all duration-200 ease-out hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/50 active:scale-[0.99] disabled:opacity-60"
              >
                {loading ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                ) : (
                  getSubmitLabel(mode)
                )}
              </button>
            </form>

            {mode === 'forgot' && (
              <div className="relative mt-5 text-center text-xs font-normal text-[var(--text-tertiary)]">
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="cursor-pointer font-bold text-[var(--accent)] hover:underline"
                >
                  Back to sign in
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export default AuthModal;
