import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react';
import { cn } from '@/lib/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leftAdornment?: ReactNode;
  rightAdornment?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      label,
      helperText,
      error,
      leftAdornment,
      rightAdornment,
      id,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-[12px] font-medium text-text-secondary"
          >
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {leftAdornment && (
            <span className="pointer-events-none absolute left-3 inline-flex text-text-muted">
              {leftAdornment}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={Boolean(error)}
            className={cn(
              'h-9 w-full rounded-[var(--nf-radius-sm)] border bg-bg-canvas px-3 text-[13px] text-text-primary placeholder:text-text-muted',
              'transition-colors duration-[var(--nf-duration-fast)] ease-[var(--nf-ease-out)]',
              'focus:border-accent-violet focus:outline-none focus:ring-2 focus:ring-accent-violet/25',
              'disabled:cursor-not-allowed disabled:opacity-50',
              error
                ? 'border-status-error focus:border-status-error focus:ring-status-error/25'
                : 'border-border-subtle hover:border-border-strong',
              leftAdornment && 'pl-9',
              rightAdornment && 'pr-9',
              className,
            )}
            {...props}
          />
          {rightAdornment && (
            <span className="absolute right-3 inline-flex text-text-muted">
              {rightAdornment}
            </span>
          )}
        </div>
        {error ? (
          <p className="text-[11.5px] text-status-error">{error}</p>
        ) : (
          helperText && (
            <p className="text-[11.5px] text-text-muted">{helperText}</p>
          )
        )}
      </div>
    );
  },
);

Input.displayName = 'Input';

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, helperText, error, id, ...props }, ref) => {
    const generatedId = useId();
    const textareaId = id ?? generatedId;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={textareaId}
            className="block text-[12px] font-medium text-text-secondary"
          >
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          aria-invalid={Boolean(error)}
          className={cn(
            'min-h-[88px] w-full resize-y rounded-[var(--nf-radius-sm)] border bg-bg-canvas px-3 py-2 text-[13px] leading-[1.5] text-text-primary placeholder:text-text-muted',
            'transition-colors duration-[var(--nf-duration-fast)] ease-[var(--nf-ease-out)]',
            'focus:border-accent-violet focus:outline-none focus:ring-2 focus:ring-accent-violet/25',
            'disabled:cursor-not-allowed disabled:opacity-50',
            error
              ? 'border-status-error focus:border-status-error focus:ring-status-error/25'
              : 'border-border-subtle hover:border-border-strong',
            className,
          )}
          {...props}
        />
        {error ? (
          <p className="text-[11.5px] text-status-error">{error}</p>
        ) : (
          helperText && (
            <p className="text-[11.5px] text-text-muted">{helperText}</p>
          )
        )}
      </div>
    );
  },
);

Textarea.displayName = 'Textarea';
