import type { ReactNode } from 'react';
import { Maximize2, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Badge } from '@/components/ui/Badge';
import { IconButton } from '@/components/ui/IconButton';
import { Tooltip } from '@/components/ui/Tooltip';

export interface VisualizationLegendItem {
  label: string;
  colorToken: 'violet' | 'cyan' | 'success' | 'warning' | 'muted';
}

export interface VisualizationContainerProps {
  title: string;
  subtitle?: string;
  pattern?: 'dots' | 'grid';
  heightClass?: string;
  toolbar?: ReactNode;
  legend?: VisualizationLegendItem[];
  statusLabel?: string;
  showViewportControls?: boolean;
  children?: ReactNode;
  footerMeta?: string;
  className?: string;
}

const dotColorClasses: Record<VisualizationLegendItem['colorToken'], string> = {
  violet: 'bg-accent-violet',
  cyan: 'bg-accent-cyan',
  success: 'bg-status-success',
  warning: 'bg-status-warning',
  muted: 'bg-text-muted',
};

/**
 * Reusable dark scientific canvas container prepared for future continual-learning
 * visualizations (neural topologies, knowledge transfer graphs, memory maps).
 * Renders architectural blueprint styling only — no fabricated ML data.
 */
export function VisualizationContainer({
  title,
  subtitle,
  pattern = 'dots',
  heightClass = 'min-h-[300px]',
  toolbar,
  legend,
  statusLabel = 'Canvas Ready',
  showViewportControls = true,
  children,
  footerMeta = 'Renderer unbound · Ready for live graph/topology data',
  className,
}: VisualizationContainerProps) {
  return (
    <section
      className={cn(
        'flex flex-col overflow-hidden rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface shadow-sm',
        className,
      )}
    >
      {/* Header toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[13.5px] font-semibold tracking-[-0.01em] text-text-primary">
              {title}
            </h3>
            <Badge variant="violet" size="sm" dot>
              {statusLabel}
            </Badge>
          </div>
          {subtitle && (
            <p className="mt-0.5 text-[12px] text-text-secondary">{subtitle}</p>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {toolbar}
          {showViewportControls && (
            <div className="flex items-center gap-0.5 rounded-[var(--nf-radius-sm)] border border-border-subtle bg-bg-canvas p-0.5">
              <Tooltip content="Zoom out (unbound)" side="bottom">
                <IconButton label="Zoom out" variant="ghost" size="sm" disabled>
                  <ZoomOut className="h-3.5 w-3.5" />
                </IconButton>
              </Tooltip>
              <Tooltip content="Zoom in (unbound)" side="bottom">
                <IconButton label="Zoom in" variant="ghost" size="sm" disabled>
                  <ZoomIn className="h-3.5 w-3.5" />
                </IconButton>
              </Tooltip>
              <Tooltip content="Reset view (unbound)" side="bottom">
                <IconButton label="Reset view" variant="ghost" size="sm" disabled>
                  <RotateCcw className="h-3.5 w-3.5" />
                </IconButton>
              </Tooltip>
              <Tooltip content="Expand canvas (unbound)" side="bottom">
                <IconButton
                  label="Expand canvas"
                  variant="ghost"
                  size="sm"
                  disabled
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </IconButton>
              </Tooltip>
            </div>
          )}
        </div>
      </div>

      {/* Dark scientific canvas region */}
      <div
        className={cn(
          'relative flex flex-1 items-center justify-center overflow-hidden p-6',
          pattern === 'dots' ? 'nf-canvas-dots' : 'nf-canvas-grid',
          heightClass,
        )}
      >
        {/* Fine architectural corner registration marks */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 left-3 h-3 w-3 border-t border-l border-accent-violet/45"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 right-3 h-3 w-3 border-t border-r border-accent-cyan/40"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 left-3 h-3 w-3 border-b border-l border-accent-cyan/40"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 bottom-3 h-3 w-3 border-r border-b border-accent-violet/45"
        />

        <div className="relative z-10 w-full">{children}</div>
      </div>

      {/* Legend & status bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-muted bg-bg-sidebar/55 px-4 py-2.5 text-[11.5px] sm:px-5">
        {legend && legend.length > 0 ? (
          <ul className="flex flex-wrap items-center gap-4">
            {legend.map((item) => (
              <li
                key={item.label}
                className="inline-flex items-center gap-1.5 text-text-secondary"
              >
                <span
                  className={cn(
                    'h-2 w-2 rounded-full',
                    dotColorClasses[item.colorToken],
                  )}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
        ) : (
          <span className="text-text-muted">No active layers</span>
        )}
        <span className="font-mono text-[10.5px] text-text-muted">
          {footerMeta}
        </span>
      </div>
    </section>
  );
}
