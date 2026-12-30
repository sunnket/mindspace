'use client';

import React, { useState } from 'react';
import type { PasswordFieldProps } from './types';

function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  placeholder = '••••••••',
  disabled,
  inputRef,
  headerAction,
  hint,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);

  const handleKeyState = (event: React.KeyboardEvent<HTMLInputElement>) => {
    setCapsLockOn(event.getModifierState('CapsLock'));
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between px-1">
        <label
          htmlFor={id}
          className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]"
        >
          {label}
        </label>
        {headerAction}
      </div>

      <div className="relative">
        <input
          id={id}
          ref={inputRef}
          required
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyUp={handleKeyState}
          onKeyDown={handleKeyState}
          onBlur={() => setCapsLockOn(false)}
          autoComplete={autoComplete}
          placeholder={placeholder}
          disabled={disabled}
          className="clay-inset w-full rounded-2xl py-3 pl-4 pr-11 text-sm font-normal text-[var(--text-primary)] outline-none transition-all duration-200 ease-out placeholder:text-[var(--text-muted)] focus:ring-2 focus:ring-[var(--accent)]/40 disabled:opacity-60"
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          tabIndex={-1}
          disabled={disabled}
          className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[var(--text-tertiary)] transition-all duration-200 ease-out hover:bg-[var(--bg-tertiary)]/50 hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40 active:scale-95 disabled:opacity-40"
        >
          {visible ? (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
              <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
              <line x1="1" y1="1" x2="23" y2="23" />
            </svg>
          ) : (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          )}
        </button>
      </div>

      {capsLockOn && (
        <span className="px-1 text-[10px] font-medium text-[var(--accent)]">
          Caps Lock is on
        </span>
      )}
      {hint}
    </div>
  );
}

export default PasswordField;
