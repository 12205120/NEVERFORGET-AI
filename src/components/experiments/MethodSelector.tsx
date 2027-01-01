import { CheckCircle2 } from 'lucide-react';
import { LEARNING_METHODS } from '@/data/experimentsData';
import { cn } from '@/lib/cn';
import { Badge } from '@/components/ui';
import type { LearningMethodId } from '@/types';

export interface MethodSelectorProps {
  value: LearningMethodId;
  onChange: (method: LearningMethodId) => void;
}

export function MethodSelector({ value, onChange }: MethodSelectorProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Continual learning method"
      className="grid grid-cols-1 gap-3.5 md:grid-cols-2"
    >
      {LEARNING_METHODS.map((method) => {
        const selected = method.id === value;
        return (
          <button
            key={method.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(method.id)}
            className={cn(
              'flex h-full cursor-pointer flex-col justify-between rounded-[var(--nf-radius-lg)] border p-4 text-left',
              'transition-colors duration-[var(--nf-duration-fast)] ease-[var(--nf-ease-out)]',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-violet',
              selected
                ? 'border-accent-violet bg-accent-violet-soft/60 shadow-sm'
                : 'border-border-subtle bg-bg-canvas/80 hover:border-border-strong hover:bg-bg-elevated/50',
            )}
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[13.5px] font-semibold text-text-primary">
                      {method.name}
                    </span>
                  </div>
                  <Badge
                    variant={selected ? 'violet' : 'neutral'}
                    size="sm"
                  >
                    {method.category}
                  </Badge>
                </div>
                <CheckCircle2
                  className={cn(
                    'h-4.5 w-4.5 shrink-0 transition-opacity',
                    selected
                      ? 'text-accent-violet opacity-100'
                      : 'text-text-muted/35 opacity-60',
                  )}
                  aria-hidden="true"
                />
              </div>

              <p className="mt-2.5 text-[12.5px] leading-[1.5] text-text-secondary">
                {method.description}
              </p>
            </div>

            <div className="mt-3.5 flex items-center justify-between border-t border-border-muted pt-2.5 text-[11px] text-text-muted">
              <span>Memory overhead: {method.overheadLabel}</span>
              <span className="font-mono">
                {method.supportsReplayBuffer ? 'Buffer configurable' : 'No raw buffer'}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
