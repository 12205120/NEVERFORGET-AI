import { cn } from '@/lib/cn';

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}

export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  className,
}: SwitchProps) {
  return (
    <div className={cn('flex items-center justify-between gap-4', className)}>
      <div className="min-w-0">
        <div className="text-[13px] font-medium text-text-primary">{label}</div>
        {description && (
          <p className="mt-0.5 text-[12px] text-text-secondary">{description}</p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-5.5 w-9.5 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-[var(--nf-duration-fast)] ease-[var(--nf-ease-out)]',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-violet',
          'disabled:cursor-not-allowed disabled:opacity-45',
          checked
            ? 'border-accent-violet bg-accent-violet'
            : 'border-border-strong bg-bg-canvas',
        )}
      >
        <span
          className={cn(
            'inline-block h-3.5 w-3.5 rounded-full bg-text-primary shadow-sm transition-transform duration-[var(--nf-duration-fast)] ease-[var(--nf-ease-out)]',
            checked ? 'translate-x-4.5' : 'translate-x-0.5',
          )}
        />
      </button>
    </div>
  );
}
