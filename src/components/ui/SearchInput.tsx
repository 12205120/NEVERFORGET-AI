import { forwardRef, type InputHTMLAttributes } from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface SearchInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  onClear?: () => void;
  shortcut?: string;
}

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  ({ className, value, onClear, shortcut, placeholder = 'Search…', ...props }, ref) => {
    const hasValue = typeof value === 'string' && value.length > 0;

    return (
      <div className={cn('relative flex items-center', className)}>
        <Search
          className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-text-muted"
          aria-hidden="true"
        />
        <input
          ref={ref}
          type="search"
          value={value}
          placeholder={placeholder}
          className={cn(
            'h-9 w-full rounded-[var(--nf-radius-sm)] border border-border-subtle bg-bg-canvas pl-8.5 text-[13px] text-text-primary placeholder:text-text-muted',
            'transition-colors duration-[var(--nf-duration-fast)] ease-[var(--nf-ease-out)]',
            'hover:border-border-strong focus:border-accent-violet focus:outline-none focus:ring-2 focus:ring-accent-violet/25',
            hasValue ? 'pr-8' : shortcut ? 'pr-14' : 'pr-3',
            '[&::-webkit-search-cancel-button]:hidden',
          )}
          {...props}
        />
        {hasValue && onClear ? (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear search"
            className="absolute right-2 inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-[var(--nf-radius-xs)] text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : (
          shortcut && (
            <kbd className="pointer-events-none absolute right-2 rounded-[4px] border border-border-subtle bg-bg-elevated/80 px-1.5 py-[2px] font-mono text-[10px] font-medium text-text-muted">
              {shortcut}
            </kbd>
          )
        )}
      </div>
    );
  },
);

SearchInput.displayName = 'SearchInput';
