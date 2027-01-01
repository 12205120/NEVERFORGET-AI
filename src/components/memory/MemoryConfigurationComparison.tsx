import { X } from 'lucide-react';
import {
  ALLOCATION_PREFERENCE_PRESETS,
  MEMORY_MECHANISM_MAP,
} from '@/data/memoryLabData';
import { Badge, IconButton } from '@/components/ui';
import type { MemoryConfigurationRecord } from '@/types';

export interface MemoryConfigurationComparisonProps {
  configs: MemoryConfigurationRecord[];
  onRemove: (id: string) => void;
}

export function MemoryConfigurationComparison({
  configs,
  onRemove,
}: MemoryConfigurationComparisonProps) {
  const rows: {
    label: string;
    render: (c: MemoryConfigurationRecord) => React.ReactNode;
  }[] = [
    {
      label: 'Memory Strategy',
      render: (c) => (
        <Badge variant="violet" size="sm">
          {MEMORY_MECHANISM_MAP[c.strategy].shortName}
        </Badge>
      ),
    },
    {
      label: 'Total Budget',
      render: (c) => (
        <span className="font-mono tabular-nums text-text-primary">
          {c.totalBudget} {c.unit}
        </span>
      ),
    },
    {
      label: 'Maximum Capacity',
      render: (c) => (
        <span className="font-mono tabular-nums text-text-secondary">
          {c.maxCapacity} {c.unit}
        </span>
      ),
    },
    {
      label: 'Allocation Preference',
      render: (c) => ALLOCATION_PREFERENCE_PRESETS[c.allocationPreference].label,
    },
    {
      label: 'Pool Split (R / I / LT / Res)',
      render: (c) => (
        <span className="font-mono text-[12px] tabular-nums text-accent-cyan">
          {c.proportions.recentExperiences}% / {c.proportions.importantExperiences}% /{' '}
          {c.proportions.longTermKnowledge}% / {c.proportions.reservedCapacity}%
        </span>
      ),
    },
    {
      label: 'Strategy Parameters',
      render: (c) => {
        const parts: string[] = [];
        if (c.replayBufferCapacity !== undefined)
          parts.push(`Buffer: ${c.replayBufferCapacity}`);
        if (c.storedSamples !== undefined)
          parts.push(`Samples: ${c.storedSamples}`);
        if (c.importanceThreshold !== undefined)
          parts.push(`Threshold: ${c.importanceThreshold.toFixed(2)}`);
        if (c.retentionPreference !== undefined)
          parts.push(`Retention: ${c.retentionPreference}%`);
        return (
          <span className="font-mono text-[12px] text-text-secondary">
            {parts.join(' · ') || 'None'}
          </span>
        );
      },
    },
    {
      label: 'Qualitative Trade-off Note',
      render: (c) => (
        <span className="text-[12px] leading-[1.45] text-text-secondary">
          {MEMORY_MECHANISM_MAP[c.strategy].benefits[0]}
        </span>
      ),
    },
  ];

  return (
    <div className="overflow-hidden rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-border-subtle bg-bg-sidebar/70">
              <th
                scope="col"
                className="min-w-[180px] px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted"
              >
                Attribute
              </th>
              {configs.map((c) => (
                <th
                  key={c.id}
                  scope="col"
                  className="min-w-[215px] border-l border-border-muted px-4 py-3 align-top"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[13px] font-semibold text-text-primary">
                        {c.name}
                      </p>
                      <p className="mt-0.5 font-mono text-[10.5px] font-normal text-text-muted">
                        {c.id}
                      </p>
                    </div>
                    <IconButton
                      label={`Remove ${c.name} from comparison`}
                      variant="ghost"
                      size="sm"
                      onClick={() => onRemove(c.id)}
                    >
                      <X className="h-3.5 w-3.5" />
                    </IconButton>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border-muted">
            {rows.map((row) => (
              <tr key={row.label} className="align-top">
                <th
                  scope="row"
                  className="bg-bg-sidebar/30 px-4 py-3 text-[12px] font-medium text-text-secondary"
                >
                  {row.label}
                </th>
                {configs.map((c) => (
                  <td
                    key={`${row.label}-${c.id}`}
                    className="border-l border-border-muted px-4 py-3 text-[12.5px]"
                  >
                    {row.render(c)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="border-t border-border-muted bg-bg-sidebar/40 px-4 py-2.5 text-[11.5px] text-text-muted">
        Qualitative metadata comparison only — no empirical performance measurements are shown.
      </div>
    </div>
  );
}
