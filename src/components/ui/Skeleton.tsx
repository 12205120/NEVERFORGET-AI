import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  rounded?: 'sm' | 'md' | 'lg' | 'full';
}

const radiusClasses = {
  sm: 'rounded-[var(--nf-radius-xs)]',
  md: 'rounded-[var(--nf-radius-sm)]',
  lg: 'rounded-[var(--nf-radius-lg)]',
  full: 'rounded-full',
};

export function Skeleton({
  className,
  rounded = 'md',
  ...props
}: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn('nf-skeleton', radiusClasses[rounded], className)}
      {...props}
    />
  );
}

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'space-y-3 rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface p-4',
        className,
      )}
      aria-hidden="true"
    >
      <div className="flex items-center justify-between">
        <Skeleton className="h-3.5 w-28" />
        <Skeleton className="h-6 w-6" rounded="sm" />
      </div>
      <Skeleton className="h-7 w-20" />
      <Skeleton className="h-3 w-3/4" />
    </div>
  );
}
