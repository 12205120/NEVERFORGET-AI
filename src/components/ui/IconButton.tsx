import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import type { ButtonSize, ButtonVariant } from '@/types';

export interface IconButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Extract<ButtonVariant, 'secondary' | 'outline' | 'ghost' | 'primary' | 'danger'>;
  size?: ButtonSize;
  label: string;
  children: ReactNode;
}

const variantClasses: Record<NonNullable<IconButtonProps['variant']>, string> = {
  primary:
    'bg-accent-violet text-text-inverse border border-transparent hover:bg-accent-violet-hover',
  secondary:
    'bg-bg-elevated text-text-secondary border border-border-subtle hover:bg-bg-hover hover:text-text-primary hover:border-border-strong',
  outline:
    'bg-transparent text-text-secondary border border-border-subtle hover:bg-bg-surface hover:text-text-primary hover:border-border-strong',
  ghost:
    'bg-transparent text-text-secondary border border-transparent hover:bg-bg-elevated/80 hover:text-text-primary',
  danger:
    'bg-transparent text-status-error border border-transparent hover:bg-status-error-soft hover:border-status-error-border',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-7 w-7 rounded-[var(--nf-radius-sm)]',
  md: 'h-8.5 w-8.5 rounded-[var(--nf-radius-sm)]',
  lg: 'h-10 w-10 rounded-[var(--nf-radius-md)]',
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    {
      className,
      variant = 'ghost',
      size = 'md',
      label,
      children,
      type = 'button',
      ...props
    },
    ref,
  ) => (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      className={cn(
        'inline-flex shrink-0 cursor-pointer items-center justify-center',
        'transition-colors duration-[var(--nf-duration-fast)] ease-[var(--nf-ease-out)]',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-violet',
        'disabled:pointer-events-none disabled:opacity-45',
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  ),
);

IconButton.displayName = 'IconButton';
