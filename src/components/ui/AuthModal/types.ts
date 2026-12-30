import type { AuthSuggestedMode } from '@/lib/authErrors';

export type AuthModalMode =
  | 'signin'
  | 'magic'
  | 'signup'
  | 'forgot'
  | 'verify-code'
  | 'update-password'
  | 'request';

export type AuthModalInitialMode = 'signin' | 'signup' | 'forgot' | 'update-password';

export interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: AuthModalInitialMode;
  initialError?: string;
}

export interface AuthAlertProps {
  variant: 'error' | 'success';
  message: string;
  canRetry?: boolean;
  canResend?: boolean;
  suggestMode?: AuthSuggestedMode;
  suggestLabel?: string;
  busy?: boolean;
  onRetry?: () => void;
  onResend?: () => void;
  onSwitchMode?: (mode: AuthModalMode) => void;
}

export interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: 'current-password' | 'new-password';
  placeholder?: string;
  disabled?: boolean;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  headerAction?: React.ReactNode;
  hint?: React.ReactNode;
}
