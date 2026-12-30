'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/store/authStore';
import { isSupabaseConfigured } from '@/lib/supabaseClient';
import { checkSignupAccess, redeemAccessKey, requestAccess } from '@/lib/access';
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

function getHeaderCopy(mode: AuthModalMode, unlocked: boolean): { title: string; subtitle: string } {
  switch (mode) {
    case 'signin':
      return {
        title: 'Welcome back',
        subtitle: 'Pick up your canvases and notes on any device.',
      };
    case 'magic':
      return {
        title: 'Sign in with a link',
        subtitle: "We'll email you a one-click link — no password needed.",
      };
    case 'signup':
      return unlocked
        ? { title: 'Make some space', subtitle: 'Sync your local work to a private cloud account.' }
        : { title: 'Invite only', subtitle: 'This space is private. Enter your access key, or request one.' };
    case 'request':
      return {
        title: 'Ask for a key',
        subtitle: "Leave your email and the owner will decide. You'll get a key if approved.",
      };
    case 'forgot':
      return {
        title: 'Reset your password',
        subtitle: "Enter your email and we'll send a recovery link.",
      };
    case 'verify-code':
      return {
        title: 'Enter recovery code',
        subtitle: 'Paste the code from your reset email to set a new password right here.',
      };
    case 'update-password':
      return {
        title: 'Set a new password',
        subtitle: 'Type your new password below.',
      };
  }
}

function getSubmitLabel(mode: AuthModalMode, unlocked: boolean): string {
  switch (mode) {
    case 'signin':
      return 'Sign in';
    case 'magic':
      return 'Send sign-in link';
    case 'signup':
      return unlocked ? 'Create account' : 'Continue';
    case 'request':
      return 'Send request';
    case 'forgot':
      return 'Send reset link';
    case 'verify-code':
      return 'Verify code';
    case 'update-password':
      return 'Update password';
  }
}

function AuthModal({ isOpen, onClose, initialMode = 'signin', initialError }: AuthModalProps) {
  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorState, setErrorState] = useState<FriendlyAuthError | null>(null);
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [accessKey, setAccessKey] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [reqName, setReqName] = useState('');
  const [reqReason, setReqReason] = useState('');

  const emailInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);

  const {
    signIn,
    signInWithMagicLink,
    resendVerification,
    signUp,
    resetPassword,
    verifyRecoveryCode,
    updatePassword,
  } = useAuthStore();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hash = window.location.hash;
    if (hash.includes('type=recovery') || hash.includes('recovery')) {
      const id = window.setTimeout(() => setMode('update-password'), 0);
      window.history.replaceState(null, '', window.location.pathname);
      return () => window.clearTimeout(id);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const remembered = getLastAuthEmail();
    const id = window.setTimeout(() => {
      setMode(initialMode);
      setEmail(remembered);
      setPassword('');
      setConfirmPassword('');
      setSuccessMsg('');
      setLoading(false);
      setAccessKey('');
      setRecoveryCode('');
      setUnlocked(false);
      setReqName('');
      setReqReason('');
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
      if (mode === 'signin' && email.trim() && passwordInputRef.current) {
        passwordInputRef.current.focus();
      } else if (mode !== 'update-password' && emailInputRef.current) {
        emailInputRef.current.focus();
      } else if (passwordInputRef.current) {
        passwordInputRef.current.focus();
      }
    }, 60);
    return () => window.clearTimeout(timer);
    // Focus only when opening or changing mode, not on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, mode, unlocked]);

  const switchMode = useCallback((next: AuthModalMode) => {
    setMode(next);
    setErrorState(isSupabaseConfigured ? null : parseAuthError(null, { isConfigured: false }));
    setSuccessMsg('');
    setUnlocked(false);
  }, []);

  const showError = useCallback((error: unknown) => {
    setErrorState(parseAuthError(error, { isConfigured: isSupabaseConfigured }));
  }, []);

  const handleGate = useCallback(async (normalized: string) => {
    const access = await checkSignupAccess(normalized);
    if (access === 'allowed') {
      setUnlocked(true);
      return;
    }

    if (accessKey.trim()) {
      const res = await redeemAccessKey(accessKey, normalized);
      if (res.ok) {
        setUnlocked(true);
        return;
      }
      setErrorState({ kind: 'access', message: res.error || 'That access key is not valid.' });
      return;
    }

    setErrorState({
      kind: 'access',
      message:
        access === 'pending'
          ? "Your request is in — you'll be let in once it's approved."
          : 'canvabrains is invite-only. Enter your access key, or request access below.',
    });
  }, [accessKey]);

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

    setLoading(true);
    try {
      if (mode === 'signin') {
        const { error } = await signIn(normalized, password);
        if (error) {
          showError(error);
        } else {
          setSuccessMsg('Signed in — syncing your workspace…');
          window.setTimeout(onClose, 500);
        }
      } else if (mode === 'magic') {
        const { error } = await signInWithMagicLink(normalized);
        if (error) showError(error);
        else setSuccessMsg('Sign-in link sent! Check your inbox to jump right in.');
      } else if (mode === 'signup') {
        if (!unlocked) {
          await handleGate(normalized);
          return;
        }
        if (password.length < 6) {
          setErrorState({ kind: 'unknown', message: 'Password must be at least 6 characters.' });
          return;
        }
        if (password !== confirmPassword) {
          setErrorState({ kind: 'unknown', message: 'Passwords do not match.' });
          return;
        }
        const { error } = await signUp(normalized, password);
        if (error) showError(error);
        else setSuccessMsg('Verification email sent! Check your inbox to activate your account.');
      } else if (mode === 'request') {
        const { status, error } = await requestAccess(normalized, reqName, reqReason);
        if (error) {
          showError(error);
        } else if (status === 'approved') {
          setSuccessMsg("You're already approved — go ahead and create your account.");
          window.setTimeout(() => {
            switchMode('signup');
            setUnlocked(true);
          }, 1200);
        } else {
          setSuccessMsg("Request sent. You'll be able to sign up once it's approved.");
        }
      } else if (mode === 'forgot') {
        const { error } = await resetPassword(normalized);
        if (error) showError(error);
        else setSuccessMsg('Password reset email sent! Check your inbox for the link or code.');
      } else if (mode === 'verify-code') {
        if (recoveryCode.trim().length < 6) {
          setErrorState({ kind: 'unknown', message: 'Enter the 6-digit recovery code from your email.' });
          return;
        }
        const { error } = await verifyRecoveryCode(normalized, recoveryCode);
        if (error) {
          showError(error);
        } else {
          setRecoveryCode('');
          setSuccessMsg('Code verified! Choose your new password below.');
          setMode('update-password');
        }
      } else if (mode === 'update-password') {
        if (password.length < 6) {
          setErrorState({ kind: 'unknown', message: 'Password must be at least 6 characters.' });
          return;
        }
        if (password !== confirmPassword) {
          setErrorState({ kind: 'unknown', message: 'Passwords do not match.' });
          return;
        }
        const { error } = await updatePassword(password);
        if (error) {
          showError(error);
        } else {
          setSuccessMsg('Password updated! Switching to sign in…');
          window.setTimeout(() => {
            setPassword('');
            setConfirmPassword('');
            switchMode('signin');
          }, 1400);
        }
      }
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  }, [
    email,
    password,
    confirmPassword,
    mode,
    unlocked,
    handleGate,
    reqName,
    reqReason,
    signIn,
    signInWithMagicLink,
    signUp,
    resetPassword,
    verifyRecoveryCode,
    recoveryCode,
    updatePassword,
    onClose,
    showError,
    switchMode,
  ]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void runSubmit();
  };

  const handleResend = async () => {
    setLoading(true);
    setErrorState(null);
    const { error } = await resendVerification(email);
    setLoading(false);
    if (error) showError(error);
    else setSuccessMsg('Confirmation email sent again! Check your inbox.');
  };

  const { title, subtitle } = getHeaderCopy(mode, unlocked);
  const emailLocked = mode === 'signup' && unlocked;
  const showEmail = mode !== 'update-password';
  const showPassword = mode === 'signin' || (mode === 'signup' && unlocked) || mode === 'update-password';
  const showConfirm = (mode === 'signup' && unlocked) || mode === 'update-password';
  const frozen =
    loading ||
    successMsg.includes('Verification') ||
    successMsg.includes('Sign-in link sent') ||
    successMsg.includes('Request sent');

  const passwordHint =
    showConfirm && password.length > 0 ? (
      <span
        className={`px-1 text-[10px] font-medium ${
          password.length >= 6 ? 'text-[#217A54] dark:text-[#7CE0B3]' : 'text-[var(--text-tertiary)]'
        }`}
      >
        {password.length >= 6 ? 'Strong enough (6+ characters)' : `${6 - password.length} more characters needed`}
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

            <div className="relative mb-6 flex flex-col items-center gap-3 text-center">
              <div className="clay-inset flex h-14 w-14 items-center justify-center rounded-2xl" aria-hidden="true">
                {mode === 'signup' && !unlocked ? (
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                ) : (
                  <span className="font-['Bebas_Neue',sans-serif] text-[30px] leading-none text-[var(--accent)]">
                    c
                  </span>
                )}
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

            <form onSubmit={handleSubmit} className="relative flex flex-col gap-3.5" noValidate>
              {errorState && (
                <AuthAlert
                  variant="error"
                  message={errorState.message}
                  canRetry={errorState.canRetry}
                  canResend={errorState.canResend}
                  suggestMode={errorState.suggestMode}
                  suggestLabel={errorState.suggestLabel}
                  busy={loading}
                  onRetry={() => void runSubmit()}
                  onResend={() => void handleResend()}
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
                    disabled={frozen || emailLocked}
                    className="clay-inset w-full rounded-2xl px-4 py-3 text-sm font-normal text-[var(--text-primary)] outline-none transition-all duration-200 ease-out placeholder:text-[var(--text-muted)] focus:ring-2 focus:ring-[var(--accent)]/40 disabled:opacity-70"
                  />
                </div>
              )}

              {mode === 'signup' && !unlocked && (
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="auth-access-key"
                    className="px-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]"
                  >
                    Access key
                  </label>
                  <input
                    id="auth-access-key"
                    type="text"
                    value={accessKey}
                    onChange={(event) => setAccessKey(event.target.value.toUpperCase())}
                    placeholder="XXXX-XXXX-XXXX"
                    autoComplete="off"
                    spellCheck={false}
                    disabled={loading}
                    className="clay-inset w-full rounded-2xl px-4 py-3 text-sm font-semibold tracking-[0.18em] text-[var(--text-primary)] outline-none transition-all duration-200 ease-out placeholder:text-[var(--text-muted)] focus:ring-2 focus:ring-[var(--accent)]/40 disabled:opacity-60"
                  />
                  <span className="px-1 text-[10px] leading-relaxed text-[var(--text-muted)]">
                    Already approved? Leave this blank and continue.
                  </span>
                </div>
              )}

              {mode === 'request' && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="auth-req-name"
                      className="px-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]"
                    >
                      Your name
                    </label>
                    <input
                      id="auth-req-name"
                      type="text"
                      autoComplete="name"
                      value={reqName}
                      onChange={(event) => setReqName(event.target.value)}
                      placeholder="What should I call you?"
                      disabled={frozen}
                      className="clay-inset w-full rounded-2xl px-4 py-3 text-sm font-normal text-[var(--text-primary)] outline-none transition-all duration-200 ease-out placeholder:text-[var(--text-muted)] focus:ring-2 focus:ring-[var(--accent)]/40 disabled:opacity-60"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="auth-req-reason"
                      className="px-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]"
                    >
                      Why you&apos;d like in
                    </label>
                    <textarea
                      id="auth-req-reason"
                      value={reqReason}
                      onChange={(event) => setReqReason(event.target.value)}
                      placeholder="A line or two — how we know each other, what you'd use it for."
                      rows={3}
                      maxLength={500}
                      disabled={frozen}
                      className="clay-inset w-full resize-none rounded-2xl px-4 py-3 text-sm font-normal text-[var(--text-primary)] outline-none transition-all duration-200 ease-out placeholder:text-[var(--text-muted)] focus:ring-2 focus:ring-[var(--accent)]/40 disabled:opacity-60"
                    />
                  </div>
                </>
              )}

              {mode === 'verify-code' && (
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="auth-recovery-code"
                    className="px-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]"
                  >
                    Recovery code
                  </label>
                  <input
                    id="auth-recovery-code"
                    required
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    spellCheck={false}
                    value={recoveryCode}
                    onChange={(event) => setRecoveryCode(event.target.value.replace(/\s+/g, ''))}
                    placeholder="123456"
                    disabled={loading}
                    className="clay-inset w-full rounded-2xl px-4 py-3 text-center text-base font-semibold tracking-[0.28em] text-[var(--text-primary)] outline-none transition-all duration-200 ease-out placeholder:tracking-[0.2em] placeholder:text-[var(--text-muted)] focus:ring-2 focus:ring-[var(--accent)]/40 disabled:opacity-60"
                  />
                </div>
              )}

              {showPassword && (
                <PasswordField
                  id="auth-password"
                  label="Password"
                  value={password}
                  onChange={setPassword}
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  disabled={frozen}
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

              {showConfirm && (
                <PasswordField
                  id="auth-confirm-password"
                  label="Confirm password"
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                  autoComplete="new-password"
                  disabled={loading}
                  hint={
                    confirmPassword.length > 0 && password !== confirmPassword ? (
                      <span className="px-1 text-[10px] font-medium text-[#9F3223] dark:text-[#F6A192]">
                        Passwords do not match
                      </span>
                    ) : undefined
                  }
                />
              )}

              <button
                type="submit"
                disabled={frozen}
                className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-bold text-white shadow-sm transition-all duration-200 ease-out hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/50 active:scale-[0.99] disabled:opacity-60"
              >
                {loading ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                ) : (
                  getSubmitLabel(mode, unlocked)
                )}
              </button>

              {mode === 'signin' && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => switchMode('magic')}
                  className="mx-auto mt-0.5 cursor-pointer text-[11px] font-medium text-[var(--text-tertiary)] transition-colors duration-200 ease-out hover:text-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40 disabled:opacity-50"
                >
                  Email me a one-click sign-in link instead
                </button>
              )}
              {mode === 'forgot' && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => switchMode('verify-code')}
                  className="mx-auto mt-0.5 cursor-pointer text-[11px] font-medium text-[var(--text-tertiary)] transition-colors duration-200 ease-out hover:text-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40 disabled:opacity-50"
                >
                  Have a recovery code? Enter it here
                </button>
              )}

              {mode === 'verify-code' && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => switchMode('forgot')}
                  className="mx-auto mt-0.5 cursor-pointer text-[11px] font-medium text-[var(--text-tertiary)] transition-colors duration-200 ease-out hover:text-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40 disabled:opacity-50"
                >
                  Send a new reset email
                </button>
              )}
            </form>

            <div className="relative mt-5 text-center text-xs font-normal text-[var(--text-tertiary)]">
              {mode === 'signin' && (
                <p>
                  Been invited?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className="cursor-pointer font-bold text-[var(--accent)] hover:underline"
                  >
                    Use your access key
                  </button>
                </p>
              )}
              {(mode === 'magic' || mode === 'forgot' || mode === 'verify-code') && (
                <p>
                  Prefer a password?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="cursor-pointer font-bold text-[var(--accent)] hover:underline"
                  >
                    Sign in
                  </button>
                </p>
              )}
              {mode === 'signup' && !unlocked && (
                <p>
                  No key?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('request')}
                    className="cursor-pointer font-bold text-[var(--accent)] hover:underline"
                  >
                    Request access
                  </button>
                  {' · '}
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="cursor-pointer font-bold text-[var(--accent)] hover:underline"
                  >
                    Sign in
                  </button>
                </p>
              )}
              {mode === 'signup' && unlocked && (
                <p>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="cursor-pointer font-bold text-[var(--accent)] hover:underline"
                  >
                    Sign in
                  </button>
                </p>
              )}
              {mode === 'request' && (
                <p>
                  Got a key after all?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className="cursor-pointer font-bold text-[var(--accent)] hover:underline"
                  >
                    Enter it
                  </button>
                </p>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export default AuthModal;
