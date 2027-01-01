import { cn } from '@/lib/cn';

interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * Original minimal geometric symbol for NEVERFORGET AI.
 * Represents persistent memory (broken outer orbital ring symbolizing continual intake),
 * neural bridge connectivity (geometric "N" conduit), and anchored synaptic nodes.
 * Uses CSS variable tokens so the mark stays synchronized with the locked palette.
 */
export function BrandMark({ size = 30, className }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('shrink-0', className)}
      aria-hidden="true"
    >
      <rect
        x="0.5"
        y="0.5"
        width="31"
        height="31"
        rx="7.5"
        fill="var(--nf-bg-surface)"
        stroke="var(--nf-border-subtle)"
        strokeWidth="1"
      />
      <path
        d="M16 5.5A10.5 10.5 0 1 1 7.2 21.6"
        stroke="var(--nf-accent-violet)"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M6.4 12.1A10.5 10.5 0 0 1 12.3 6.2"
        stroke="var(--nf-accent-cyan)"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M11.5 21V11L20.5 21V11"
        stroke="var(--nf-text-primary)"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="11.5" cy="11" r="1.65" fill="var(--nf-accent-cyan)" />
      <circle cx="20.5" cy="21" r="1.65" fill="var(--nf-accent-violet)" />
    </svg>
  );
}

interface BrandLogoProps {
  collapsed?: boolean;
  className?: string;
}

export function BrandLogo({ collapsed = false, className }: BrandLogoProps) {
  return (
    <div
      className={cn(
        'flex items-center select-none',
        collapsed ? 'justify-center' : 'gap-2.5',
        className,
      )}
    >
      <BrandMark size={30} />
      {!collapsed && (
        <div className="min-w-0 leading-none">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-[13.5px] font-semibold tracking-[0.07em] text-text-primary">
              NEVERFORGET
            </span>
            <span className="rounded-[4px] border border-accent-violet-border bg-accent-violet-soft px-1 py-[1px] font-mono text-[9.5px] font-semibold tracking-[0.06em] text-accent-violet">
              AI
            </span>
          </div>
          <p className="mt-1 truncate text-[10.5px] font-medium tracking-[0.02em] text-text-muted">
            Continual Learning Lab
          </p>
        </div>
      )}
    </div>
  );
}
