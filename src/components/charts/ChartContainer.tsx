import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Badge } from '@/components/ui/Badge';

export interface ChartSeriesMeta {
  name: string;
  role: 'primary' | 'secondary' | 'success' | 'warning' | 'error';
  unit?: string;
}

export interface ChartContainerProps {
  title: string;
  subtitle?: string;
  yAxisLabel?: string;
  xAxisLabel?: string;
  series?: ChartSeriesMeta[];
  controls?: ReactNode;
  heightClass?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  className?: string;
  children?: ReactNode;
}

const swatchClasses: Record<ChartSeriesMeta['role'], string> = {
  primary: 'bg-accent-violet',
  secondary: 'bg-accent-cyan',
  success: 'bg-status-success',
  warning: 'bg-status-warning',
  error: 'bg-status-error',
};

/**
 * Reusable scientific analytics chart shell adhering to the locked chart styling language:
 * violet primary series, cyan secondary series, tabular axis typography, dark chart surface.
 * Contains NO fabricated experiment series or fake curves.
 */
export function ChartContainer({
  title,
  subtitle,
  yAxisLabel = 'Metric',
  xAxisLabel = 'Task Sequence Step',
  series,
  controls,
  heightClass = 'h-[260px]',
  emptyTitle = 'No experiment data recorded',
  emptyDescription = 'Connect an evaluation stream in a future module to render verified series here.',
  className,
  children,
}: ChartContainerProps) {
  return (
    <section
      className={cn(
        'flex flex-col overflow-hidden rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface shadow-sm',
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-muted px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[13.5px] font-semibold tracking-[-0.01em] text-text-primary">
              {title}
            </h3>
            <Badge variant="neutral" size="sm">
              Standby
            </Badge>
          </div>
          {subtitle && (
            <p className="mt-0.5 text-[12px] text-text-secondary">{subtitle}</p>
          )}
        </div>
        {controls && <div className="shrink-0">{controls}</div>}
      </div>

      {/* Series legend row */}
      {series && series.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-border-muted/70 bg-bg-canvas/55 px-4 py-2 text-[11.5px] sm:px-5">
          {series.map((s) => (
            <div key={s.name} className="inline-flex items-center gap-1.5">
              <span
                className={cn('h-[3px] w-3.5 rounded-full', swatchClasses[s.role])}
                aria-hidden="true"
              />
              <span className="text-text-secondary">{s.name}</span>
              {s.unit && (
                <span className="font-mono text-[10.5px] text-text-muted">
                  ({s.unit})
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Plot area shell with real scientific axis frame */}
      <div className="bg-bg-canvas p-4 sm:p-5">
        {children ? (
          <div className={heightClass}>{children}</div>
        ) : (
          <div className={cn('flex flex-col', heightClass)}>
            <div className="relative flex flex-1 gap-3">
              {/* Y-axis label rail */}
              <div className="flex w-8 shrink-0 flex-col items-end justify-between py-1 font-mono text-[10px] text-text-muted tabular-nums">
                <span>1.0</span>
                <span>0.5</span>
                <span>0.0</span>
              </div>

              {/* Empty coordinate frame */}
              <div className="relative flex flex-1 items-center justify-center border-b border-l border-border-subtle">
                {/* Horizontal guide hairlines */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex flex-col justify-between py-1"
                >
                  <div className="border-t border-dashed border-border-muted/70" />
                  <div className="border-t border-dashed border-border-muted/70" />
                  <div />
                </div>

                <div className="relative z-10 max-w-[340px] rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-surface/92 px-4 py-3 text-center backdrop-blur-[2px]">
                  <p className="text-[12.5px] font-medium text-text-primary">
                    {emptyTitle}
                  </p>
                  <p className="mt-1 text-[11.5px] leading-[1.45] text-text-muted">
                    {emptyDescription}
                  </p>
                </div>
              </div>
            </div>

            {/* X-axis label row */}
            <div className="mt-2 flex items-center justify-between pl-11 font-mono text-[10px] text-text-muted">
              <span>{yAxisLabel}</span>
              <span className="uppercase tracking-[0.06em]">{xAxisLabel}</span>
              <span className="tabular-nums">T₀ → Tₙ</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
