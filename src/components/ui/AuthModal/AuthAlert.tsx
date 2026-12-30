'use client';

import React from 'react';
import type { AuthAlertProps } from './types';

function AuthAlert({
  variant,
  message,
  canRetry,
  canResend,
  suggestMode,
  suggestLabel,
  busy,
  onRetry,
  onResend,
  onSwitchMode,
}: AuthAlertProps) {
  const isError = variant === 'error';
  const hasActions = Boolean(
    isError && ((canRetry && onRetry) || (canResend && onResend) || (suggestMode && suggestLabel && onSwitchMode))
  );

  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`rounded-2xl border px-3.5 py-2.5 text-xs font-normal leading-relaxed transition-all duration-200 ease-out ${
        isError
          ? 'border-[#D66A5B]/30 bg-[#D66A5B]/12 text-[#9F3223] dark:border-[#F08A78]/30 dark:bg-[#D66A5B]/15 dark:text-[#F6A192]'
          : 'border-[#2F9E6E]/30 bg-[#2F9E6E]/12 text-[#1E6D4B] dark:border-[#6ED3A5]/30 dark:bg-[#2F9E6E]/15 dark:text-[#7CE0B3]'
      }`}
    >
      <p>{message}</p>

      {hasActions && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {canRetry && onRetry && (
            <button
              type="button"
              disabled={busy}
              onClick={onRetry}
              className="cursor-pointer rounded-full border border-current/30 bg-current/10 px-2.5 py-1 text-[11px] font-semibold transition-all duration-200 ease-out hover:bg-current/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current/40 active:scale-95 disabled:opacity-50"
            >
              Try again
            </button>
          )}
          {canResend && onResend && (
            <button
              type="button"
              disabled={busy}
              onClick={onResend}
              className="cursor-pointer rounded-full border border-current/30 bg-current/10 px-2.5 py-1 text-[11px] font-semibold transition-all duration-200 ease-out hover:bg-current/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current/40 active:scale-95 disabled:opacity-50"
            >
              Resend link
            </button>
          )}
          {suggestMode && suggestLabel && onSwitchMode && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onSwitchMode(suggestMode)}
              className="cursor-pointer text-[11px] font-semibold underline underline-offset-2 transition-opacity duration-200 ease-out hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current/40 disabled:opacity-50"
            >
              {suggestLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default AuthAlert;
