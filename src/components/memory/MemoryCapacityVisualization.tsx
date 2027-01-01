import { Badge, Card, CardContent, CardHeader } from '@/components/ui';
import type { MemoryAllocationProportions, MemoryBudgetUnit } from '@/types';

export interface MemoryCapacityVisualizationProps {
  totalBudget: number;
  maxCapacity: number;
  unit: MemoryBudgetUnit;
  proportions: MemoryAllocationProportions;
  strategyLabel?: string;
  compact?: boolean;
}

export function MemoryCapacityVisualization({
  totalBudget,
  maxCapacity,
  unit,
  proportions,
  strategyLabel,
  compact = false,
}: MemoryCapacityVisualizationProps) {
  const safeMax = Math.max(maxCapacity, totalBudget, 1);
  const clampedBudget = Math.max(0, Math.min(totalBudget, safeMax));
  const available = Math.max(0, safeMax - clampedBudget);
  const utilizationPct = Math.round((clampedBudget / safeMax) * 100);

  const totalParts =
    proportions.recentExperiences +
    proportions.importantExperiences +
    proportions.longTermKnowledge +
    proportions.reservedCapacity;
  const norm = totalParts > 0 ? totalParts : 100;

  const segments = [
    {
      label: 'Recent Experiences',
      pctOfMax: (proportions.recentExperiences / norm) * (clampedBudget / safeMax) * 100,
      amount: (clampedBudget * (proportions.recentExperiences / norm)),
      barClass: 'bg-accent-violet',
      dotClass: 'bg-accent-violet',
    },
    {
      label: 'Important Experiences',
      pctOfMax: (proportions.importantExperiences / norm) * (clampedBudget / safeMax) * 100,
      amount: (clampedBudget * (proportions.importantExperiences / norm)),
      barClass: 'bg-accent-cyan',
      dotClass: 'bg-accent-cyan',
    },
    {
      label: 'Long-Term Knowledge',
      pctOfMax: (proportions.longTermKnowledge / norm) * (clampedBudget / safeMax) * 100,
      amount: (clampedBudget * (proportions.longTermKnowledge / norm)),
      barClass: 'bg-status-success',
      dotClass: 'bg-status-success',
    },
    {
      label: 'Reserved Capacity',
      pctOfMax: (proportions.reservedCapacity / norm) * (clampedBudget / safeMax) * 100,
      amount: (clampedBudget * (proportions.reservedCapacity / norm)),
      barClass: 'bg-status-warning',
      dotClass: 'bg-status-warning',
    },
  ];

  const formatAmt = (val: number) =>
    unit === 'GB' ? `${val.toFixed(2)} GB` : `${Math.round(val)} MB`;

  return (
    <Card padded={false}>
      <CardHeader
        title="Memory Capacity & Allocation"
        description={
          strategyLabel
            ? `Illustrative segmented budget for ${strategyLabel}.`
            : 'Illustrative segmented budget across conceptual memory pools.'
        }
        action={
          <Badge variant="violet" size="sm">
            ILLUSTRATIVE
          </Badge>
        }
      />
      <CardContent className="space-y-4">
        <div
          className={
            compact
              ? 'grid grid-cols-2 gap-2.5'
              : 'grid grid-cols-2 gap-3 sm:grid-cols-4'
          }
        >
          <div className="rounded-[var(--nf-radius-sm)] border border-border-muted bg-bg-canvas p-3">
            <p className="text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
              Max Capacity
            </p>
            <p className="mt-1 font-mono text-[15px] font-semibold tabular-nums text-text-primary">
              {formatAmt(safeMax)}
            </p>
          </div>
          <div className="rounded-[var(--nf-radius-sm)] border border-border-muted bg-bg-canvas p-3">
            <p className="text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
              Allocated Budget
            </p>
            <p className="mt-1 font-mono text-[15px] font-semibold tabular-nums text-accent-violet">
              {formatAmt(clampedBudget)}
            </p>
          </div>
          <div className="rounded-[var(--nf-radius-sm)] border border-border-muted bg-bg-canvas p-3">
            <p className="text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
              Available Headroom
            </p>
            <p className="mt-1 font-mono text-[15px] font-semibold tabular-nums text-accent-cyan">
              {formatAmt(available)}
            </p>
          </div>
          <div className="rounded-[var(--nf-radius-sm)] border border-border-muted bg-bg-canvas p-3">
            <p className="text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
              Utilization
            </p>
            <p className="mt-1 font-mono text-[15px] font-semibold tabular-nums text-text-primary">
              {utilizationPct}%
            </p>
          </div>
        </div>

        {/* Segmented horizontal allocation bar */}
        <div
          className="flex h-5 w-full overflow-hidden rounded-[var(--nf-radius-sm)] border border-border-subtle bg-bg-canvas"
          role="img"
          aria-label={`Segmented memory capacity: ${utilizationPct}% allocated`}
        >
          {segments.map((seg) => (
            <div
              key={seg.label}
              title={`${seg.label}: ${formatAmt(seg.amount)}`}
              style={{ width: `${Math.max(0, seg.pctOfMax)}%` }}
              className={`${seg.barClass} h-full transition-[width] duration-[var(--nf-duration-slow)] ease-[var(--nf-ease-out)] first:rounded-l-[var(--nf-radius-xs)] border-r border-bg-canvas/70 last:border-r-0`}
            />
          ))}
        </div>

        <ul
          className={
            compact
              ? 'grid grid-cols-1 gap-2 sm:grid-cols-2'
              : 'grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4'
          }
        >
          {segments.map((seg) => (
            <li
              key={seg.label}
              className="flex items-center justify-between gap-2 rounded-[var(--nf-radius-sm)] border border-border-muted bg-bg-canvas/60 px-2.5 py-2 text-[11.5px]"
            >
              <span className="inline-flex min-w-0 items-center gap-1.5 text-text-secondary">
                <span className={`h-2 w-2 shrink-0 rounded-full ${seg.dotClass}`} aria-hidden="true" />
                <span className={compact ? 'text-[11px] leading-tight' : 'truncate'}>
                  {seg.label}
                </span>
              </span>
              <span className="shrink-0 font-mono tabular-nums text-text-primary">
                {formatAmt(seg.amount)}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
