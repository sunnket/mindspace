import type { AuthSuggestedMode } from '@/lib/authErrors';

export type AuthModalMode = 'signin' | 'signup' | 'forgot' | 'update-password';

export type AuthModalInitialMode = AuthModalMode;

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
  suggestMode?: AuthSuggestedMode;
  suggestLabel?: string;
  busy?: boolean;
  onRetry?: () => void;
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
