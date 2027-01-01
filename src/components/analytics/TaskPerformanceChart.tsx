import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge, Card, CardContent, CardHeader, DataTable, type DataTableColumn } from '@/components/ui';
import { ScientificTooltip } from '@/components/charts';
import { CHART_THEME, COLORS } from '@/design-system';
import { useReducedMotion } from '@/hooks';
import { computePerTaskBreakdown } from '@/lib/continualMetrics';
import type { ExperimentAnalyticsDataset, PerTaskMetricBreakdown } from '@/types';
import { AnalyticsEmptyState } from './AnalyticsEmptyState';
import { DataProvenanceBadge } from './DataProvenanceBadge';

export interface TaskPerformanceChartProps {
  dataset: ExperimentAnalyticsDataset | null;
  experimentName: string;
  title?: string;
  description?: string;
}

export function TaskPerformanceChart({
  dataset,
  experimentName,
  title = 'Task-Level Performance (Initial vs Current)',
  description = 'Compares diagonal initial accuracy R_{i,i} against latest observed accuracy R_{T,i}.',
}: TaskPerformanceChartProps) {
  const reducedMotion = useReducedMotion();

  const breakdown = useMemo(() => {
    if (!dataset) return [];
    return computePerTaskBreakdown(dataset.matrix, dataset.taskLabels);
  }, [dataset]);

  const chartData = useMemo(
    () =>
      breakdown.map((row) => ({
        task: row.taskLabel,
        initial: row.initialPerformance,
        current: row.currentPerformance,
      })),
    [breakdown],
  );

  const columns: DataTableColumn<PerTaskMetricBreakdown>[] = [
    {
      key: 'task',
      header: 'Task',
      render: (row) => (
        <span className="font-mono text-[12px] font-semibold text-text-primary">
          {row.taskLabel}
        </span>
      ),
    },
    {
      key: 'initial',
      header: 'Initial (R_{i,i})',
      align: 'right',
      render: (row) => (
        <span className="font-mono text-[12px] tabular-nums text-text-secondary">
          {row.initialPerformance !== null ? `${row.initialPerformance.toFixed(1)}%` : '—'}
        </span>
      ),
    },
    {
      key: 'current',
      header: 'Current (R_{T,i})',
      align: 'right',
      render: (row) => (
        <span className="font-mono text-[12px] tabular-nums text-text-primary">
          {row.currentPerformance !== null ? `${row.currentPerformance.toFixed(1)}%` : '—'}
        </span>
      ),
    },
    {
      key: 'forgetting',
      header: 'Forgetting Est.',
      align: 'right',
      render: (row) => {
        if (row.forgetting === null) {
          return <span className="text-[11.5px] text-text-muted">N/A (latest)</span>;
        }
        const tone =
          row.forgetting <= 5
            ? 'text-status-success'
            : row.forgetting <= 15
              ? 'text-status-warning'
              : 'text-status-error';
        return (
          <span className={`font-mono text-[12px] tabular-nums font-medium ${tone}`}>
            {row.forgetting > 0 ? `+${row.forgetting.toFixed(1)}%` : `${row.forgetting.toFixed(1)}%`}
          </span>
        );
      },
    },
    {
      key: 'retention',
      header: 'Retention Ratio',
      align: 'right',
      render: (row) => (
        <span className="font-mono text-[12px] tabular-nums text-text-secondary">
          {row.retentionRatio !== null ? `${row.retentionRatio.toFixed(1)}%` : '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => {
        if (row.currentPerformance === null) {
          return <Badge variant="neutral">Unobserved</Badge>;
        }
        return <Badge variant="violet">Demo Evaluated</Badge>;
      },
    },
  ];

  return (
    <Card padded={false}>
      <CardHeader
        title={title}
        description={`${description} (${experimentName})`}
        action={<DataProvenanceBadge provenance={dataset?.provenance ?? 'demo'} />}
      />

      {!dataset ? (
        <CardContent className="p-5">
          <AnalyticsEmptyState
            title="No task-level metrics recorded"
            description="Selected experiment does not contain evaluation outputs yet. Draft and failed runs intentionally display no fabricated task scores."
          />
        </CardContent>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-border-muted/70 bg-bg-canvas/55 px-4 py-2 text-[11.5px]">
            <span className="inline-flex items-center gap-1.5 text-text-secondary">
              <span
                className="inline-block h-2.5 w-2.5 rounded-[2px]"
                style={{ backgroundColor: COLORS.accent.cyan }}
                aria-hidden="true"
              />
              Initial accuracy (R<sub>i,i</sub>)
            </span>
            <span className="inline-flex items-center gap-1.5 text-text-secondary">
              <span
                className="inline-block h-2.5 w-2.5 rounded-[2px]"
                style={{ backgroundColor: COLORS.accent.violet }}
                aria-hidden="true"
              />
              Current accuracy (R<sub>T,i</sub>)
            </span>
          </div>

          <CardContent className="bg-bg-canvas px-2 pt-3 pb-2 sm:px-4">
            <div className="h-[245px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 20, left: -12, bottom: 4 }}>
                  <CartesianGrid stroke={CHART_THEME.gridLine} strokeDasharray="3 4" vertical={false} />
                  <XAxis
                    dataKey="task"
                    stroke={CHART_THEME.axisLine}
                    tickLine={false}
                    tick={{ fill: CHART_THEME.tickLabel, fontSize: 11, fontFamily: CHART_THEME.monoFamily }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    ticks={[0, 25, 50, 75, 100]}
                    unit="%"
                    stroke={CHART_THEME.axisLine}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: CHART_THEME.tickLabel, fontSize: 11, fontFamily: CHART_THEME.monoFamily }}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(27, 39, 64, 0.45)' }}
                    content={
                      <ScientificTooltip
                        unit="%"
                        caption="DEMO DATA · Illustrative per-task accuracy"
                      />
                    }
                  />
                  <Bar
                    dataKey="initial"
                    name="Initial Accuracy"
                    fill={COLORS.accent.cyan}
                    radius={[3, 3, 0, 0]}
                    maxBarSize={26}
                    isAnimationActive={!reducedMotion}
                  />
                  <Bar
                    dataKey="current"
                    name="Current Accuracy"
                    fill={COLORS.accent.violet}
                    radius={[3, 3, 0, 0]}
                    maxBarSize={26}
                    isAnimationActive={!reducedMotion}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>

          <div className="border-t border-border-subtle">
            <DataTable
              className="rounded-none border-0 shadow-none"
              columns={columns}
              data={breakdown}
              keyExtractor={(row) => `${dataset.experimentId}-${row.taskIndex}`}
              emptyState={
                <AnalyticsEmptyState
                  title="No task breakdown available"
                  description="No evaluation entries exist for this task sequence yet."
                />
              }
            />
          </div>
        </div>
      )}
    </Card>
  );
}
