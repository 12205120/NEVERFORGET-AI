import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { ButtonSize, ButtonVariant } from '@/types';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-accent-violet text-text-inverse font-medium hover:bg-accent-violet-hover border border-transparent shadow-sm',
  secondary:
    'bg-bg-elevated text-text-primary border border-border-subtle hover:bg-bg-hover hover:border-border-strong',
  outline:
    'bg-transparent text-text-primary border border-border-subtle hover:bg-bg-surface hover:border-border-strong',
  ghost:
    'bg-transparent text-text-secondary border border-transparent hover:bg-bg-elevated/70 hover:text-text-primary',
  danger:
    'bg-status-error-soft text-status-error border border-status-error-border hover:bg-status-error/20',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-[12.5px] gap-1.5 rounded-[var(--nf-radius-sm)]',
  md: 'h-9 px-3.5 text-[13px] gap-2 rounded-[var(--nf-radius-sm)]',
  lg: 'h-10 px-4.5 text-[13.5px] gap-2 rounded-[var(--nf-radius-md)]',
};

// eslint-disable-next-line react-refresh/only-export-components
export function buttonClasses({
  variant = 'secondary',
  size = 'md',
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}): string {
  return cn(
    'inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap font-medium',
    'transition-colors duration-[var(--nf-duration-fast)] ease-[var(--nf-ease-out)]',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-violet',
    'disabled:pointer-events-none disabled:opacity-45',
    variantClasses[variant],
    sizeClasses[size],
    className,
  );
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'secondary',
      size = 'md',
      isLoading = false,
      disabled,
      leftIcon,
      rightIcon,
      children,
      type = 'button',
      ...props
    },
    ref,
  ) => {
    const isDisabled = disabled || isLoading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        className={buttonClasses({ variant, size, className })}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        ) : (
          leftIcon && <span className="inline-flex shrink-0">{leftIcon}</span>
        )}
        {children}
        {!isLoading && rightIcon && (
          <span className="inline-flex shrink-0">{rightIcon}</span>
        )}
      </button>
    );
  },
);

Button.displayName = 'Button';
