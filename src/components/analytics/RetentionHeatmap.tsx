import { useMemo } from 'react';
import { Card, CardContent, CardHeader, Select } from '@/components/ui';
import { COLORS } from '@/design-system';
import { computeRetentionSummary } from '@/lib/continualMetrics';
import type { ExperimentAnalyticsDataset } from '@/types';
import { AnalyticsEmptyState } from './AnalyticsEmptyState';
import { DataProvenanceBadge } from './DataProvenanceBadge';

export interface RetentionHeatmapProps {
  dataset: ExperimentAnalyticsDataset | null;
  experimentOptions: { value: string; label: string }[];
  selectedExperimentId: string;
  onSelectExperiment: (id: string) => void;
}

function getHeatmapCellStyle(value: number | null): {
  backgroundColor: string;
  color: string;
  borderColor: string;
} {
  if (value === null) {
    return {
      backgroundColor: 'rgba(16, 23, 41, 0.55)',
      color: COLORS.text.muted,
      borderColor: COLORS.border.subtle,
    };
  }
  if (value >= 85) {
    return {
      backgroundColor: 'rgba(56, 185, 139, 0.28)',
      color: COLORS.text.primary,
      borderColor: 'rgba(56, 185, 139, 0.45)',
    };
  }
  if (value >= 75) {
    return {
      backgroundColor: 'rgba(69, 213, 208, 0.22)',
      color: COLORS.text.primary,
      borderColor: 'rgba(69, 213, 208, 0.4)',
    };
  }
  if (value >= 65) {
    return {
      backgroundColor: 'rgba(146, 117, 255, 0.24)',
      color: COLORS.text.primary,
      borderColor: 'rgba(146, 117, 255, 0.42)',
    };
  }
  if (value >= 50) {
    return {
      backgroundColor: 'rgba(232, 182, 90, 0.22)',
      color: COLORS.text.primary,
      borderColor: 'rgba(232, 182, 90, 0.42)',
    };
  }
  return {
    backgroundColor: 'rgba(232, 117, 133, 0.24)',
    color: COLORS.text.primary,
    borderColor: 'rgba(232, 117, 133, 0.45)',
  };
}

export function RetentionHeatmap({
  dataset,
  experimentOptions,
  selectedExperimentId,
  onSelectExperiment,
}: RetentionHeatmapProps) {
  const summary = useMemo(
    () => (dataset ? computeRetentionSummary(dataset.matrix) : null),
    [dataset],
  );

  const stageCount = dataset ? dataset.matrix.length : 0;

  return (
    <Card padded={false} className="flex h-full flex-col">
      <CardHeader
        className="flex-col gap-3 sm:flex-row sm:items-start"
        title="Retention Heatmap (Task × Stage)"
        description="Lower-triangular matrix R[stage][task]. Rows represent tasks; columns represent learning stages."
        action={
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <div className="w-full min-w-0 flex-1 sm:w-[195px] sm:flex-initial">
              <Select
                aria-label="Select experiment for heatmap"
                value={selectedExperimentId}
                onChange={(e) => onSelectExperiment(e.target.value)}
                options={experimentOptions}
              />
            </div>
            <DataProvenanceBadge provenance={dataset?.provenance ?? 'demo'} />
          </div>
        }
      />

      {!dataset ? (
        <CardContent className="p-5">
          <AnalyticsEmptyState
            title="Heatmap unavailable"
            description="This experiment has no evaluation matrix yet (draft, failed, or awaiting measured runs). No values are fabricated."
          />
        </CardContent>
      ) : (
        <CardContent className="flex-1 space-y-4 bg-bg-canvas p-4 sm:p-5">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] border-separate border-spacing-1.5 text-center">
              <thead>
                <tr>
                  <th className="w-14 px-2 py-1 text-left font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-text-muted">
                    Task
                  </th>
                  {Array.from({ length: stageCount }, (_, sIdx) => (
                    <th
                      key={`stage-${sIdx}`}
                      className="px-2 py-1 font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-text-muted"
                    >
                      S{sIdx + 1}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {dataset.taskLabels.map((label, taskIdx) => (
                  <tr key={label}>
                    <td className="px-2 py-1 text-left font-mono text-[11.5px] font-semibold text-text-secondary">
                      {label}
                    </td>
                    {Array.from({ length: stageCount }, (_, stageIdx) => {
                      const val = dataset.matrix[stageIdx]?.[taskIdx] ?? null;
                      const style = getHeatmapCellStyle(val);
                      return (
                        <td key={`${label}-s${stageIdx}`} className="p-0">
                          <div
                            title={
                              val === null
                                ? `${label} at Stage ${stageIdx + 1}: Not yet observed / unavailable`
                                : `${label} after Stage ${stageIdx + 1}: ${val.toFixed(1)}% (DEMO DATA)`
                            }
                            className="flex h-10 items-center justify-center rounded-[var(--nf-radius-sm)] border font-mono text-[12px] tabular-nums transition-opacity hover:opacity-90"
                            style={style}
                          >
                            {val === null ? '—' : `${val.toFixed(1)}%`}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-muted/80 pt-3">
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-text-muted">
              <span className="font-mono uppercase tracking-[0.06em]">Scale:</span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-[2px] border border-status-error/50 bg-status-error/25" />
                &lt;50%
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-[2px] border border-status-warning/50 bg-status-warning/25" />
                50–64%
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-[2px] border border-accent-violet/50 bg-accent-violet/25" />
                65–74%
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-[2px] border border-accent-cyan/50 bg-accent-cyan/25" />
                75–84%
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-[2px] border border-status-success/50 bg-status-success/30" />
                ≥85%
              </span>
            </div>

            {summary && summary.average !== null && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] tabular-nums text-text-secondary">
                <span>
                  Avg: <strong className="text-text-primary">{summary.average}%</strong>
                </span>
                <span>
                  Min: <strong className="text-text-primary">{summary.min}%</strong>
                </span>
                <span>
                  Max: <strong className="text-text-primary">{summary.max}%</strong>
                </span>
                <span>
                  SD: <strong className="text-text-primary">{summary.stdDev}%</strong>
                </span>
              </div>
            )}
          </div>
          <p className="text-[11px] text-text-muted">{dataset.evaluationNote}</p>
        </CardContent>
      )}
    </Card>
  );
}
