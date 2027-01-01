import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui';
import type { SequenceValidationResult } from '@/types';

export interface SequenceValidationPanelProps {
  validation: SequenceValidationResult;
  onSelectTask?: (taskId: string) => void;
}

export function SequenceValidationPanel({
  validation,
  onSelectTask,
}: SequenceValidationPanelProps) {
  const { isValid, errors, warnings } = validation;

  return (
    <div className="space-y-3 rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas/75 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {isValid ? (
            <CheckCircle2 className="h-4 w-4 text-status-success" aria-hidden="true" />
          ) : (
            <XCircle className="h-4 w-4 text-status-error" aria-hidden="true" />
          )}
          <h4 className="text-[13px] font-semibold text-text-primary">
            Sequence Validation
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {errors.length > 0 && (
            <Badge variant="error" size="sm">
              {errors.length} {errors.length === 1 ? 'error' : 'errors'}
            </Badge>
          )}
          {warnings.length > 0 && (
            <Badge variant="warning" size="sm">
              {warnings.length} {warnings.length === 1 ? 'warning' : 'warnings'}
            </Badge>
          )}
          {errors.length === 0 && warnings.length === 0 && (
            <Badge variant="success" size="sm" dot>
              All checks passed
            </Badge>
          )}
        </div>
      </div>

      {errors.length === 0 && warnings.length === 0 ? (
        <p className="text-[12px] leading-[1.5] text-text-secondary">
          Sequence name, task count, ordering, and class/category assignments are valid and ready to save.
        </p>
      ) : (
        <ul className="space-y-2">
          {errors.map((issue) => (
            <li
              key={issue.id}
              className="flex items-start gap-2.5 rounded-[var(--nf-radius-sm)] border border-status-error-border bg-status-error-soft/45 px-3 py-2 text-[12px] text-status-error"
            >
              <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="flex-1">{issue.message}</span>
              {issue.taskId && onSelectTask && (
                <button
                  type="button"
                  onClick={() => onSelectTask(issue.taskId!)}
                  className="shrink-0 cursor-pointer font-mono text-[11px] underline hover:opacity-80"
                >
                  Inspect
                </button>
              )}
            </li>
          ))}
          {warnings.map((issue) => (
            <li
              key={issue.id}
              className="flex items-start gap-2.5 rounded-[var(--nf-radius-sm)] border border-status-warning-border bg-status-warning-soft/45 px-3 py-2 text-[12px] text-status-warning"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="flex-1">{issue.message}</span>
              {issue.taskId && onSelectTask && (
                <button
                  type="button"
                  onClick={() => onSelectTask(issue.taskId!)}
                  className="shrink-0 cursor-pointer font-mono text-[11px] underline hover:opacity-80"
                >
                  Inspect
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
