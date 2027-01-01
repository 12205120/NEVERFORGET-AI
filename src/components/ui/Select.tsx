import { forwardRef, useId, type SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  helperText?: string;
  error?: string;
  options: SelectOption[];
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, helperText, error, options, id, ...props }, ref) => {
    const generatedId = useId();
    const selectId = id ?? generatedId;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={selectId}
            className="block text-[12px] font-medium text-text-secondary"
          >
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          <select
            ref={ref}
            id={selectId}
            aria-invalid={Boolean(error)}
            style={{ appearance: 'none', WebkitAppearance: 'none' }}
            className={cn(
              'nf-select h-9 w-full cursor-pointer appearance-none rounded-[var(--nf-radius-sm)] border bg-bg-canvas pr-8 pl-3 text-[13px] text-text-primary',
              'transition-colors duration-[var(--nf-duration-fast)] ease-[var(--nf-ease-out)]',
              'focus:border-accent-violet focus:outline-none focus:ring-2 focus:ring-accent-violet/25',
              'disabled:cursor-not-allowed disabled:opacity-50',
              error
                ? 'border-status-error focus:border-status-error focus:ring-status-error/25'
                : 'border-border-subtle hover:border-border-strong',
              className,
            )}
            {...props}
          >
            {options.map((opt) => (
              <option
                key={opt.value}
                value={opt.value}
                disabled={opt.disabled}
                className="bg-bg-elevated text-text-primary"
              >
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2.5 h-4 w-4 text-text-muted"
            aria-hidden="true"
          />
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

Select.displayName = 'Select';
