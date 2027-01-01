import { BrainCircuit, ShieldAlert, ShieldCheck } from 'lucide-react';
import { DEMO_DATA_META } from '@/data/demoDashboardData';
import { cn } from '@/lib/cn';
import { Badge } from '@/components/ui';
import type { MemoryIntelligenceSnapshot } from '@/types';

export interface MemoryIntelligencePanelProps {
  data: MemoryIntelligenceSnapshot;
}

const riskBarColor: Record<MemoryIntelligenceSnapshot['forgettingRiskLabel'], string> = {
  Low: 'bg-status-success',
  Moderate: 'bg-status-warning',
  Elevated: 'bg-status-error',
};

export function MemoryIntelligencePanel({
  data,
}: MemoryIntelligencePanelProps) {
  return (
    <section className="flex h-full flex-col overflow-hidden rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-muted px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[13.5px] font-semibold tracking-[-0.01em] text-text-primary">
              Memory Intelligence
            </h3>
            <Badge variant="cyan" size="sm">
              {DEMO_DATA_META.badge}
            </Badge>
          </div>
          <p className="mt-0.5 text-[12px] text-text-secondary">
            Illustrative memory utilization, stability, and forgetting-risk overview.
          </p>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-4 sm:p-5">
        {/* Three crisp illustrative meter strips */}
        <div className="space-y-4">
          {/* Memory Utilization */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[12.5px]">
              <span className="font-medium text-text-primary">
                Memory Utilization
              </span>
              <span className="font-mono text-[12px] tabular-nums text-text-secondary">
                {data.allocatedLabel} / {data.budgetLabel}{' '}
                <span className="text-accent-violet">
                  ({data.utilizationPercent}%)
                </span>
              </span>
            </div>
            <div
              className="h-2 w-full overflow-hidden rounded-full bg-bg-canvas ring-1 ring-border-muted"
              role="progressbar"
              aria-valuenow={data.utilizationPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Illustrative memory utilization"
            >
              <div
                className="h-full rounded-full bg-accent-violet transition-[width] duration-[var(--nf-duration-slow)] ease-[var(--nf-ease-out)]"
                style={{ width: `${data.utilizationPercent}%` }}
              />
            </div>
            <p className="text-[11px] text-text-muted">{data.bufferSummary}</p>
          </div>

          {/* Retention Stability */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[12.5px]">
              <span className="inline-flex items-center gap-1.5 font-medium text-text-primary">
                <ShieldCheck className="h-3.5 w-3.5 text-accent-cyan" aria-hidden="true" />
                Retention Stability
              </span>
              <span className="font-mono text-[12px] tabular-nums text-accent-cyan">
                {data.retentionStabilityPercent}%
              </span>
            </div>
            <div
              className="h-2 w-full overflow-hidden rounded-full bg-bg-canvas ring-1 ring-border-muted"
              role="progressbar"
              aria-valuenow={data.retentionStabilityPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Illustrative retention stability"
            >
              <div
                className="h-full rounded-full bg-accent-cyan transition-[width] duration-[var(--nf-duration-slow)] ease-[var(--nf-ease-out)]"
                style={{ width: `${data.retentionStabilityPercent}%` }}
              />
            </div>
            <p className="text-[11px] text-text-muted">{data.stabilityState}</p>
          </div>

          {/* Forgetting-Risk Indicator */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[12.5px]">
              <span className="inline-flex items-center gap-1.5 font-medium text-text-primary">
                <ShieldAlert className="h-3.5 w-3.5 text-text-muted" aria-hidden="true" />
                Forgetting-Risk Indicator
              </span>
              <Badge variant={data.forgettingRiskVariant} size="sm" dot>
                {data.forgettingRiskLabel}
              </Badge>
            </div>
            <div
              className="h-2 w-full overflow-hidden rounded-full bg-bg-canvas ring-1 ring-border-muted"
              role="progressbar"
              aria-valuenow={data.forgettingRiskScore}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Illustrative forgetting risk score"
            >
              <div
                className={cn(
                  'h-full rounded-full transition-[width] duration-[var(--nf-duration-slow)] ease-[var(--nf-ease-out)]',
                  riskBarColor[data.forgettingRiskLabel],
                )}
                style={{ width: `${data.forgettingRiskScore}%` }}
              />
            </div>
            <p className="text-[11px] tabular-nums text-text-muted">
              Illustrative drift score: {(data.forgettingRiskScore / 100).toFixed(2)} (0.00 low → 1.00 high)
            </p>
          </div>
        </div>

        {/* Memory Allocation Visualization Placeholder */}
        <div className="nf-canvas-grid relative mt-1 flex flex-1 min-h-[168px] flex-col items-center justify-center rounded-[var(--nf-radius-md)] border border-border-subtle p-4 text-center">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2.5 left-2.5 h-2.5 w-2.5 border-t border-l border-accent-violet/45"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-2.5 bottom-2.5 h-2.5 w-2.5 border-r border-b border-accent-cyan/45"
          />

          <span className="mb-2 flex h-9 w-9 items-center justify-center rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-surface text-accent-violet">
            <BrainCircuit className="h-4.5 w-4.5" strokeWidth={1.75} />
          </span>
          <p className="text-[12.5px] font-medium text-text-primary">
            Memory Allocation Visualization Placeholder
          </p>
          <p className="mt-1 max-w-[300px] text-[11.5px] leading-[1.45] text-text-muted">
            {data.consolidationNote}
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-3 font-mono text-[10px] text-text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-accent-violet" aria-hidden="true" />
              Core Weights
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-accent-cyan" aria-hidden="true" />
              Replay Buffer
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-text-muted" aria-hidden="true" />
              Free Capacity
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-muted bg-bg-sidebar/50 px-4 py-2 text-[11px] text-text-muted sm:px-5">
        <span>Adaptive allocation engine deferred</span>
        <span className="font-mono">Illustrative snapshot</span>
      </div>
    </section>
  );
}
