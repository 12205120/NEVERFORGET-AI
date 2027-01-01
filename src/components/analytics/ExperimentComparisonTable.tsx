import { Link } from 'react-router-dom';
import { DEMO_ANALYTICS_BY_EXPERIMENT } from '@/data/analyticsData';
import { LEARNING_METHOD_MAP } from '@/data/experimentsData';
import {
  computeAverageAccuracy,
  computeAverageForgetting,
} from '@/lib/continualMetrics';
import { Badge } from '@/components/ui';
import { ExperimentStatusBadge } from '@/components/experiments';
import type { ExperimentRecord } from '@/types';
import { AnalyticsEmptyState } from './AnalyticsEmptyState';

export interface ExperimentComparisonTableProps {
  experiments: ExperimentRecord[];
}

export function ExperimentComparisonTable({
  experiments,
}: ExperimentComparisonTableProps) {
  return (
    <div className="overflow-hidden rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-border-subtle bg-bg-sidebar/70">
              <th scope="col" className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                Experiment
              </th>
              <th scope="col" className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                Model
              </th>
              <th scope="col" className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                Method
              </th>
              <th scope="col" className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                Sequence
              </th>
              <th scope="col" className="px-3 py-2.5 text-right text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                Tasks
              </th>
              <th scope="col" className="px-3 py-2.5 text-right text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                Retention (Demo)
              </th>
              <th scope="col" className="px-3 py-2.5 text-right text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                Forgetting (Demo)
              </th>
              <th scope="col" className="px-3 py-2.5 text-right text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                Memory Config
              </th>
              <th scope="col" className="px-3 py-2.5 text-right text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                Status
              </th>
            </tr>
          </thead>

          {experiments.length > 0 && (
            <tbody className="divide-y divide-border-muted">
              {experiments.map((exp) => {
                const ds = DEMO_ANALYTICS_BY_EXPERIMENT[exp.id];
                const lastIdx = ds ? ds.matrix.length - 1 : -1;
                const retention = ds
                  ? computeAverageAccuracy(ds.matrix, lastIdx)
                  : null;
                const forgetting = ds
                  ? computeAverageForgetting(ds.matrix, lastIdx)
                  : null;

                return (
                  <tr
                    key={exp.id}
                    className="transition-colors hover:bg-bg-elevated/40"
                  >
                    <td className="px-3 py-3">
                      <Link
                        to={`/experiments/${exp.id}`}
                        className="font-medium text-text-primary transition-colors hover:text-accent-violet"
                      >
                        {exp.name}
                      </Link>
                      <p className="font-mono text-[10.5px] text-text-muted">
                        {exp.id}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 font-mono text-[12px] text-text-secondary">
                      {exp.model.architecture}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-[12px] text-text-secondary">
                      {LEARNING_METHOD_MAP[exp.method].shortName}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-[12px] text-text-secondary">
                      {exp.dataset.name}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right font-mono text-[12.5px] tabular-nums text-text-primary">
                      {exp.taskSequence.tasks.length}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right font-mono text-[12.5px] tabular-nums">
                      {retention !== null ? (
                        <span className="text-accent-violet">{retention}%</span>
                      ) : (
                        <Badge variant="neutral" size="sm">Unavailable</Badge>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right font-mono text-[12.5px] tabular-nums">
                      {forgetting !== null ? (
                        <span className="text-accent-cyan">{forgetting}%</span>
                      ) : (
                        <Badge variant="neutral" size="sm">Unavailable</Badge>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right font-mono text-[12px] tabular-nums text-text-secondary">
                      {exp.memory.budget} {exp.memory.unit}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right">
                      <ExperimentStatusBadge status={exp.status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          )}
        </table>
      </div>

      {experiments.length === 0 && (
        <AnalyticsEmptyState
          title="No experiments selected for comparison"
          description="Select one or more experiments above to inspect their configurations and illustrative analytics."
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-muted bg-bg-sidebar/40 px-4 py-2.5 text-[11.5px] text-text-muted">
        <span className="tabular-nums">{experiments.length} compared</span>
        <span className="font-mono">
          Draft/failed runs never receive fabricated measurements
        </span>
      </div>
    </div>
  );
}
