import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  badge?: ReactNode;
  action?: ReactNode;
  compact?: boolean;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  badge,
  action,
  compact = false,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center',
        compact ? 'px-4 py-8' : 'px-6 py-12',
        className,
      )}
    >
      {icon && (
        <div className="mb-3.5 flex h-11 w-11 items-center justify-center rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-elevated/70 text-accent-violet">
          {icon}
        </div>
      )}
      {badge && <div className="mb-2.5">{badge}</div>}
      <h3 className="text-[14px] font-semibold tracking-[-0.01em] text-text-primary">
        {title}
      </h3>
      <p className="mt-1.5 max-w-[420px] text-[12.5px] leading-[1.55] text-text-secondary">
        {description}
      </p>
      {action && <div className="mt-4 flex items-center gap-2">{action}</div>}
    </div>
  );
}
