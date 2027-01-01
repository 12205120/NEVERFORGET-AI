import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Badge } from './Badge';
import type { BadgeVariant } from '@/types';

export interface MetricCardProps {
  label: string;
  value?: string | number;
  unit?: string;
  description?: string;
  statusLabel?: string;
  statusVariant?: BadgeVariant;
  accent?: 'violet' | 'cyan' | 'neutral';
  icon?: ReactNode;
  className?: string;
}

const accentTopBorder: Record<NonNullable<MetricCardProps['accent']>, string> = {
  violet: 'border-t-accent-violet/70',
  cyan: 'border-t-accent-cyan/70',
  neutral: 'border-t-border-subtle',
};

/**
 * Scientific metric display card with strict tabular numerals.
 * Defaults to an explicit uninitialized state ("—") so Module 1 never displays fabricated values.
 */
export function MetricCard({
  label,
  value = '—',
  unit,
  description,
  statusLabel,
  statusVariant = 'neutral',
  accent = 'neutral',
  icon,
  className,
}: MetricCardProps) {
  return (
    <div
      className={cn(
        'group flex flex-col justify-between rounded-[var(--nf-radius-lg)] border border-t-2 border-border-subtle bg-bg-surface p-4 shadow-sm',
        'transition-colors duration-[var(--nf-duration-fast)] ease-[var(--nf-ease-out)] hover:border-border-strong',
        accentTopBorder[accent],
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11.5px] font-medium tracking-[0.02em] text-text-secondary">
          {label}
        </span>
        {icon && (
          <span
            className={cn(
              'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[var(--nf-radius-xs)] border border-border-muted bg-bg-elevated/60 text-text-muted',
              accent === 'violet' && 'text-accent-violet',
              accent === 'cyan' && 'text-accent-cyan',
            )}
          >
            {icon}
          </span>
        )}
      </div>

      <div className="mt-3 flex items-baseline gap-1.5">
        <span
          className={cn(
            'tabular-nums text-[26px] font-semibold leading-none tracking-[-0.02em]',
            value === '—' ? 'text-text-muted' : 'text-text-primary',
          )}
        >
          {value}
        </span>
        {unit && (
          <span className="font-mono text-[11.5px] font-medium text-text-muted">
            {unit}
          </span>
        )}
      </div>

      {(description || statusLabel) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border-muted/80 pt-2.5">
          {description ? (
            <span className="min-w-0 text-[11.5px] leading-[1.35] text-text-muted">
              {description}
            </span>
          ) : (
            <span />
          )}
          {statusLabel && (
            <Badge variant={statusVariant} size="sm">
              {statusLabel}
            </Badge>
          )}
        </div>
      )}
    </div>
  );
}
