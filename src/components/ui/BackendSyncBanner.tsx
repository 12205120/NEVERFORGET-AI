import { AlertCircle, CheckCircle2, Loader2, RefreshCw } from 'lucide-react';
import { Button } from './Button';

export interface BackendSyncBannerProps {
  loading: boolean;
  error: string | null;
  sourceLabel?: string;
  onRetry?: () => void;
}

/**
 * Honest backend connectivity & sync banner matching the Midnight Research Lab theme.
 * Never silently falls back to fake data when the API is unavailable.
 */
export function BackendSyncBanner({
  loading,
  error,
  sourceLabel = 'PostgreSQL Backend API',
  onRetry,
}: BackendSyncBannerProps) {
  if (loading) {
    return (
      <div
        role="status"
        className="flex items-center gap-2.5 rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-surface/75 px-4 py-2.5 text-[12px] text-text-secondary"
      >
        <Loader2
          className="h-4 w-4 shrink-0 animate-spin text-accent-violet"
          aria-hidden="true"
        />
        <span>Loading persisted records from {sourceLabel}…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--nf-radius-md)] border border-status-error-border bg-status-error-soft/35 px-4 py-2.5 text-[12px] text-text-primary"
      >
        <div className="flex min-w-0 items-start gap-2.5 sm:items-center">
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-status-error sm:mt-0"
            aria-hidden="true"
          />
          <span className="min-w-0">
            <strong className="font-semibold text-status-error">
              Backend unavailable:
            </strong>{' '}
            <span className="text-text-secondary">{error}</span>
          </span>
        </div>
        {onRetry && (
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={onRetry}
          >
            Retry
          </Button>
        )}
      </div>
    );
  }

  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--nf-radius-md)] border border-status-success-border/60 bg-status-success-soft/20 px-4 py-2 text-[11.5px] text-text-secondary"
    >
      <span className="inline-flex items-center gap-2">
        <CheckCircle2
          className="h-3.5 w-3.5 shrink-0 text-status-success"
          aria-hidden="true"
        />
        <span>
          Synced with <strong className="text-text-primary">{sourceLabel}</strong>
        </span>
      </span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex cursor-pointer items-center gap-1 font-mono text-[10.5px] text-text-muted transition-colors hover:text-text-primary"
        >
          <RefreshCw className="h-3 w-3" aria-hidden="true" />
          Refresh
        </button>
      )}
    </div>
  );
}
