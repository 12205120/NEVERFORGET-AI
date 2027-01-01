import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import type { BadgeVariant } from '@/types';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
  dot?: boolean;
  children: ReactNode;
}

const variantClasses: Record<BadgeVariant, string> = {
  neutral: 'bg-bg-elevated/80 text-text-secondary border-border-subtle',
  violet: 'bg-accent-violet-soft text-accent-violet border-accent-violet-border',
  cyan: 'bg-accent-cyan-soft text-accent-cyan border-accent-cyan-border',
  success:
    'bg-status-success-soft text-status-success border-status-success-border',
  warning:
    'bg-status-warning-soft text-status-warning border-status-warning-border',
  error: 'bg-status-error-soft text-status-error border-status-error-border',
};

const dotClasses: Record<BadgeVariant, string> = {
  neutral: 'bg-text-muted',
  violet: 'bg-accent-violet',
  cyan: 'bg-accent-cyan',
  success: 'bg-status-success',
  warning: 'bg-status-warning',
  error: 'bg-status-error',
};

export function Badge({
  className,
  variant = 'neutral',
  size = 'md',
  dot = false,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border font-medium tracking-[0.01em]',
        size === 'sm' ? 'px-2 py-[2px] text-[10.5px]' : 'px-2.5 py-[3px] text-[11px]',
        variantClasses[variant],
        className,
      )}
      {...props}
    >
      {dot && (
        <span
          className={cn('h-1.5 w-1.5 rounded-full', dotClasses[variant])}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}
