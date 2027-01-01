import {
  cloneElement,
  isValidElement,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/cn';

export interface DropdownMenuItem {
  id: string;
  label: string;
  description?: string;
  icon?: ReactNode;
  shortcut?: string;
  danger?: boolean;
  disabled?: boolean;
  onSelect?: () => void;
}

export interface DropdownMenuProps {
  trigger: ReactElement<{
    onClick?: (e: ReactMouseEvent<HTMLElement>) => void;
    'aria-haspopup'?: 'menu' | 'listbox' | 'dialog' | boolean;
    'aria-expanded'?: boolean;
  }>;
  items: DropdownMenuItem[];
  header?: ReactNode;
  align?: 'left' | 'right';
  menuClassName?: string;
  className?: string;
}

export function DropdownMenu({
  trigger,
  items,
  header,
  align = 'right',
  menuClassName,
  className,
}: DropdownMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const clonedTrigger = isValidElement(trigger)
    ? cloneElement(trigger, {
        'aria-haspopup': 'menu',
        'aria-expanded': open,
        onClick: (e: ReactMouseEvent<HTMLElement>) => {
          trigger.props.onClick?.(e);
          setOpen((prev) => !prev);
        },
      })
    : trigger;

  return (
    <div ref={containerRef} className={cn('relative inline-flex', className)}>
      {clonedTrigger}

      {open && (
        <div
          role="menu"
          className={cn(
            'nf-animate-menu-in absolute top-[calc(100%+6px)] z-[var(--nf-z-overlay)] min-w-[216px] overflow-hidden rounded-[var(--nf-radius-md)] border border-border-strong/90 bg-bg-elevated p-1 shadow-lg',
            align === 'right' ? 'right-0' : 'left-0',
            menuClassName,
          )}
        >
          {header && (
            <div className="border-b border-border-subtle px-2.5 py-2">
              {header}
            </div>
          )}
          <div className="py-0.5">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                disabled={item.disabled}
                onClick={() => {
                  item.onSelect?.();
                  setOpen(false);
                }}
                className={cn(
                  'flex w-full cursor-pointer items-center gap-2.5 rounded-[var(--nf-radius-xs)] px-2.5 py-2 text-left text-[12.5px]',
                  'transition-colors duration-[var(--nf-duration-fast)] ease-[var(--nf-ease-out)]',
                  'disabled:pointer-events-none disabled:opacity-45',
                  item.danger
                    ? 'text-status-error hover:bg-status-error-soft'
                    : 'text-text-primary hover:bg-bg-hover',
                )}
              >
                {item.icon && (
                  <span
                    className={cn(
                      'inline-flex shrink-0',
                      item.danger ? 'text-status-error' : 'text-text-muted',
                    )}
                  >
                    {item.icon}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{item.label}</div>
                  {item.description && (
                    <div className="truncate text-[11px] text-text-muted">
                      {item.description}
                    </div>
                  )}
                </div>
                {item.shortcut && (
                  <kbd className="font-mono text-[10px] text-text-muted">
                    {item.shortcut}
                  </kbd>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
