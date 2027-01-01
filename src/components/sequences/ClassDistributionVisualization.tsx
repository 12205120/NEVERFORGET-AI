import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CHART_THEME, COLORS } from '@/design-system';
import { useReducedMotion } from '@/hooks';
import { Badge } from '@/components/ui';
import { ScientificTooltip } from '@/components/charts';
import type { SequenceTaskItem } from '@/types';

export interface ClassDistributionVisualizationProps {
  tasks: SequenceTaskItem[];
  totalDatasetClasses: number;
}

export function ClassDistributionVisualization({
  tasks,
  totalDatasetClasses,
}: ClassDistributionVisualizationProps) {
  const reducedMotion = useReducedMotion();

  const chartData = tasks.map((task, idx) => ({
    label: `T${idx + 1}`,
    classesCount: task.classes.filter((c) => c.trim().length > 0).length,
    samplesK: Number((Math.max(0, task.sampleCount) / 1000).toFixed(1)),
  }));

  const uniqueClassCount = new Set(
    tasks.flatMap((t) =>
      t.classes.map((c) => c.trim().toLowerCase()).filter(Boolean),
    ),
  ).size;

  const totalSamples = tasks.reduce(
    (sum, t) => sum + (Number.isFinite(t.sampleCount) ? Math.max(0, t.sampleCount) : 0),
    0,
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
        <div className="flex flex-wrap items-center gap-3 text-text-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-accent-violet" aria-hidden="true" />
            Classes / Categories per Task
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-accent-cyan" aria-hidden="true" />
            Illustrative Samples (k)
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="neutral" size="sm">
            {uniqueClassCount} assigned / {totalDatasetClasses} dataset classes
          </Badge>
          <Badge variant="cyan" size="sm">
            {totalSamples.toLocaleString()} total samples (demo)
          </Badge>
        </div>
      </div>

      <div className="overflow-hidden rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas px-2 pt-4 pb-2 sm:px-4">
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 8, right: 16, left: -16, bottom: 4 }}
              barGap={4}
            >
              <CartesianGrid
                stroke={CHART_THEME.gridLine}
                strokeDasharray="3 4"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                stroke={CHART_THEME.axisLine}
                tickLine={false}
                tick={{
                  fill: CHART_THEME.tickLabel,
                  fontSize: 11,
                  fontFamily: CHART_THEME.monoFamily,
                }}
              />
              <YAxis
                yAxisId="left"
                allowDecimals={false}
                stroke={CHART_THEME.axisLine}
                tickLine={false}
                axisLine={false}
                tick={{
                  fill: CHART_THEME.tickLabel,
                  fontSize: 11,
                  fontFamily: CHART_THEME.monoFamily,
                }}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                stroke={CHART_THEME.axisLine}
                tickLine={false}
                axisLine={false}
                unit="k"
                tick={{
                  fill: CHART_THEME.tickLabel,
                  fontSize: 11,
                  fontFamily: CHART_THEME.monoFamily,
                }}
              />
              <Tooltip
                cursor={{ fill: 'rgba(146, 117, 255, 0.08)' }}
                content={
                  <ScientificTooltip
                    unit=""
                    caption="Illustrative class & sample distribution · DEMO CONFIG"
                  />
                }
              />
              <Bar
                yAxisId="left"
                dataKey="classesCount"
                name="Assigned Classes"
                fill={COLORS.accent.violet}
                radius={[4, 4, 0, 0]}
                maxBarSize={24}
                isAnimationActive={!reducedMotion}
                animationDuration={350}
              />
              <Bar
                yAxisId="right"
                dataKey="samplesK"
                name="Samples (×1,000)"
                fill={COLORS.accent.cyan}
                radius={[4, 4, 0, 0]}
                maxBarSize={24}
                isAnimationActive={!reducedMotion}
                animationDuration={350}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
