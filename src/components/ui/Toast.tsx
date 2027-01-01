import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
  XCircle,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import type { ToastItem, ToastVariant } from '@/types';

interface ToastContextValue {
  toast: (options: Omit<ToastItem, 'id'>) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const variantMeta: Record<
  ToastVariant,
  { icon: typeof Info; accentClass: string; borderClass: string }
> = {
  info: {
    icon: Info,
    accentClass: 'text-accent-violet',
    borderClass: 'border-l-accent-violet',
  },
  success: {
    icon: CheckCircle2,
    accentClass: 'text-status-success',
    borderClass: 'border-l-status-success',
  },
  warning: {
    icon: AlertTriangle,
    accentClass: 'text-status-warning',
    borderClass: 'border-l-status-warning',
  },
  error: {
    icon: XCircle,
    accentClass: 'text-status-error',
    borderClass: 'border-l-status-error',
  },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (options: Omit<ToastItem, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const duration = options.durationMs ?? 4200;

      setItems((prev) => [...prev.slice(-3), { ...options, id }]);

      window.setTimeout(() => {
        dismiss(id);
      }, duration);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed right-4 bottom-4 z-[var(--nf-z-toast)] flex w-full max-w-[360px] flex-col gap-2"
      >
        {items.map((item) => {
          const meta = variantMeta[item.variant];
          const Icon = meta.icon;
          return (
            <div
              key={item.id}
              role="status"
              className={cn(
                'nf-animate-toast-in pointer-events-auto flex items-start gap-3 rounded-[var(--nf-radius-md)] border border-l-[3px] border-border-strong bg-bg-elevated p-3.5 shadow-lg',
                meta.borderClass,
              )}
            >
              <Icon
                className={cn('mt-0.5 h-4 w-4 shrink-0', meta.accentClass)}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium text-text-primary">
                  {item.title}
                </p>
                {item.description && (
                  <p className="mt-0.5 text-[12px] leading-[1.45] text-text-secondary">
                    {item.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismiss(item.id)}
                className="inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-[var(--nf-radius-xs)] text-text-muted transition-colors hover:bg-bg-hover hover:text-text-primary"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
