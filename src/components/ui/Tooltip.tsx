import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/cn';

export interface TooltipProps {
  content: ReactNode;
  side?: 'top' | 'right' | 'bottom' | 'left';
  disabled?: boolean;
  children: ReactNode;
  className?: string;
}

const GAP = 8;

/**
 * Portal-rendered accessible tooltip that never clips inside scroll containers
 * (e.g. collapsed sidebar navigation with overflow-y-auto).
 */
export function Tooltip({
  content,
  side = 'top',
  disabled = false,
  children,
  className,
}: TooltipProps) {
  const [visible, setVisible] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLSpanElement>(null);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();

    let top = 0;
    let left = 0;

    switch (side) {
      case 'right':
        top = rect.top + rect.height / 2;
        left = rect.right + GAP;
        break;
      case 'left':
        top = rect.top + rect.height / 2;
        left = rect.left - GAP;
        break;
      case 'bottom':
        top = rect.bottom + GAP;
        left = rect.left + rect.width / 2;
        break;
      case 'top':
      default:
        top = rect.top - GAP;
        left = rect.left + rect.width / 2;
        break;
    }

    setCoords({ top, left });
  }, [side]);

  useLayoutEffect(() => {
    if (!visible) return;
    updatePosition();
  }, [visible, updatePosition]);

  useEffect(() => {
    if (!visible) return;
    const handleReflow = () => updatePosition();
    window.addEventListener('scroll', handleReflow, true);
    window.addEventListener('resize', handleReflow);
    return () => {
      window.removeEventListener('scroll', handleReflow, true);
      window.removeEventListener('resize', handleReflow);
    };
  }, [visible, updatePosition]);

  if (disabled) {
    return <>{children}</>;
  }

  const transformClass =
    side === 'right'
      ? '-translate-y-1/2'
      : side === 'left'
        ? '-translate-x-full -translate-y-1/2'
        : side === 'bottom'
          ? '-translate-x-1/2'
          : '-translate-x-1/2 -translate-y-full';

  return (
    <span
      ref={triggerRef}
      className={cn('inline-flex', className)}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      {visible &&
        coords &&
        createPortal(
          <span
            role="tooltip"
            style={{ top: coords.top, left: coords.left }}
            className={cn(
              'nf-animate-fade-in pointer-events-none fixed z-[var(--nf-z-tooltip)] whitespace-nowrap rounded-[var(--nf-radius-sm)] border border-border-strong bg-bg-elevated px-2.5 py-1.5 text-[11.5px] font-medium text-text-primary shadow-md',
              transformClass,
            )}
          >
            {content}
          </span>,
          document.body,
        )}
    </span>
  );
}
