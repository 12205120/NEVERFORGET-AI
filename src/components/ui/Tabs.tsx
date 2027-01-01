import { type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface TabItem {
  id: string;
  label: string;
  icon?: ReactNode;
  badge?: string | number;
  disabled?: boolean;
}

export interface TabsProps {
  items: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
  variant?: 'underline' | 'pill';
  className?: string;
  ariaLabel?: string;
}

export function Tabs({
  items,
  activeId,
  onChange,
  variant = 'underline',
  className,
  ariaLabel = 'Tabs',
}: TabsProps) {
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const enabledItems = items
      .map((item, i) => ({ item, i }))
      .filter(({ item }) => !item.disabled);
    const currentPos = enabledItems.findIndex(({ i }) => i === index);
    if (currentPos === -1) return;

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      const next = enabledItems[(currentPos + 1) % enabledItems.length];
      onChange(next.item.id);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      const prev =
        enabledItems[(currentPos - 1 + enabledItems.length) % enabledItems.length];
      onChange(prev.item.id);
    }
  };

  if (variant === 'pill') {
    return (
      <div
        role="tablist"
        aria-label={ariaLabel}
        className={cn(
          'inline-flex flex-wrap items-center gap-1 rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas p-1',
          className,
        )}
      >
        {items.map((item, idx) => {
          const isActive = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              disabled={item.disabled}
              tabIndex={isActive ? 0 : -1}
              onClick={() => onChange(item.id)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={cn(
                'inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--nf-radius-sm)] px-3 py-1.5 text-[12.5px] font-medium whitespace-nowrap',
                'transition-colors duration-[var(--nf-duration-fast)] ease-[var(--nf-ease-out)]',
                'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent-violet',
                'disabled:pointer-events-none disabled:opacity-45',
                isActive
                  ? 'bg-bg-elevated text-text-primary shadow-sm ring-1 ring-border-strong/70'
                  : 'text-text-secondary hover:bg-bg-surface/80 hover:text-text-primary',
              )}
            >
              {item.icon && <span className="inline-flex shrink-0">{item.icon}</span>}
              {item.label}
              {item.badge !== undefined && (
                <span className="ml-0.5 rounded-full bg-bg-surface px-1.5 py-[1px] font-mono text-[10px] text-text-muted tabular-nums">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'flex items-center gap-1 overflow-x-auto border-b border-border-subtle',
        className,
      )}
    >
      {items.map((item, idx) => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            disabled={item.disabled}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(item.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={cn(
              'relative inline-flex cursor-pointer items-center gap-2 px-3 py-2.5 text-[13px] font-medium whitespace-nowrap',
              'transition-colors duration-[var(--nf-duration-fast)] ease-[var(--nf-ease-out)]',
              'focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent-violet',
              'disabled:pointer-events-none disabled:opacity-45',
              isActive
                ? 'text-text-primary'
                : 'text-text-secondary hover:text-text-primary',
            )}
          >
            {item.icon && (
              <span
                className={cn(
                  'inline-flex shrink-0',
                  isActive ? 'text-accent-violet' : 'text-text-muted',
                )}
              >
                {item.icon}
              </span>
            )}
            {item.label}
            {item.badge !== undefined && (
              <span
                className={cn(
                  'rounded-full border px-1.5 py-[1px] font-mono text-[10px] tabular-nums',
                  isActive
                    ? 'border-accent-violet-border bg-accent-violet-soft text-accent-violet'
                    : 'border-border-subtle bg-bg-surface text-text-muted',
                )}
              >
                {item.badge}
              </span>
            )}
            <span
              className={cn(
                'pointer-events-none absolute right-2 bottom-0 left-2 h-[2px] rounded-full transition-opacity duration-[var(--nf-duration-fast)]',
                isActive ? 'bg-accent-violet opacity-100' : 'opacity-0',
              )}
              aria-hidden="true"
            />
          </button>
        );
      })}
    </div>
  );
}
