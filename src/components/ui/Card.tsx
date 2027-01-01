import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type CardVariant = 'default' | 'elevated' | 'inset' | 'interactive';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padded?: boolean;
}

const variantClasses: Record<CardVariant, string> = {
  default: 'bg-bg-surface border border-border-subtle shadow-sm',
  elevated: 'bg-bg-elevated border border-border-strong/80 shadow-md',
  inset: 'bg-bg-canvas border border-border-muted',
  interactive:
    'bg-bg-surface border border-border-subtle shadow-sm transition-colors duration-[var(--nf-duration-fast)] ease-[var(--nf-ease-out)] hover:border-accent-violet-border hover:bg-bg-elevated/60',
};

export function Card({
  className,
  variant = 'default',
  padded = true,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-[var(--nf-radius-lg)]',
        variantClasses[variant],
        padded && 'p-5',
        className,
      )}
      {...props}
    />
  );
}

/** Semantic alias for larger structural layout panels. */
export const Panel = Card;

export interface CardHeaderProps extends HTMLAttributes<HTMLDivElement> {
  title: string;
  description?: string;
  action?: ReactNode;
}

export function CardHeader({
  title,
  description,
  action,
  className,
  ...props
}: CardHeaderProps) {
  return (
    <div
      className={cn(
        'flex items-start justify-between gap-4 border-b border-border-muted px-5 py-4',
        className,
      )}
      {...props}
    >
      <div className="min-w-0">
        <h3 className="text-[13.5px] font-semibold tracking-[-0.01em] text-text-primary">
          {title}
        </h3>
        {description && (
          <p className="mt-1 text-[12px] leading-[1.45] text-text-secondary">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function CardContent({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-5', className)} {...props} />;
}

export function CardFooter({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-3 border-t border-border-muted px-5 py-3 text-[12px] text-text-muted',
        className,
      )}
      {...props}
    />
  );
}
