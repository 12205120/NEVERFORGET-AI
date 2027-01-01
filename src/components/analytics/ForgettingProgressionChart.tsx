import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Info } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui';
import { ScientificTooltip } from '@/components/charts';
import { CHART_THEME, COLORS } from '@/design-system';
import { useReducedMotion } from '@/hooks';
import type { RetentionComparisonSeries } from './RetentionLineChart';
import { DataProvenanceBadge } from './DataProvenanceBadge';

export interface MethodForgettingComparisonItem {
  method: string;
  finalForgetting: number;
  backwardTransfer: number;
  fill: string;
}

export interface ForgettingProgressionChartProps {
  progressionData: Record<string, string | number | null>[];
  series: RetentionComparisonSeries[];
  methodComparison: MethodForgettingComparisonItem[];
}

export function ForgettingProgressionChart({
  progressionData,
  series,
  methodComparison,
}: ForgettingProgressionChartProps) {
  const reducedMotion = useReducedMotion();

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Card padded={false} className="flex flex-col xl:col-span-7">
          <CardHeader
            title="Catastrophic Forgetting Progression (F_T)"
            description="Illustrative stage-by-stage forgetting (peak prior − current). Defined from Stage 2 onward."
            action={<DataProvenanceBadge provenance="demo" />}
          />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-border-muted/70 bg-bg-canvas/55 px-4 py-2 text-[11.5px]">
            {series.map((s) => (
              <span key={s.key} className="inline-flex items-center gap-1.5 text-text-secondary">
                <span
                  className="inline-block w-3.5 shrink-0"
                  style={{ borderTop: `2px ${s.dashed ? 'dashed' : 'solid'} ${s.color}` }}
                  aria-hidden="true"
                />
                {s.label}
              </span>
            ))}
          </div>
          <CardContent className="flex-1 bg-bg-canvas px-2 pt-4 pb-3 sm:px-4">
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={progressionData} margin={{ top: 8, right: 24, left: -12, bottom: 4 }}>
                  <CartesianGrid stroke={CHART_THEME.gridLine} strokeDasharray="3 4" vertical={false} />
                  <XAxis
                    dataKey="stage"
                    padding={{ left: 8, right: 12 }}
                    stroke={CHART_THEME.axisLine}
                    tickLine={false}
                    tick={{ fill: CHART_THEME.tickLabel, fontSize: 11, fontFamily: CHART_THEME.monoFamily }}
                  />
                  <YAxis
                    domain={[0, 'auto']}
                    unit="%"
                    stroke={CHART_THEME.axisLine}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: CHART_THEME.tickLabel, fontSize: 11, fontFamily: CHART_THEME.monoFamily }}
                  />
                  <Tooltip
                    cursor={{ stroke: COLORS.border.strong, strokeDasharray: '3 3' }}
                    content={
                      <ScientificTooltip
                        unit="%"
                        caption="DEMO DATA · Lower forgetting indicates better retention"
                      />
                    }
                  />
                  {series.map((s) => (
                    <Line
                      key={s.key}
                      type="monotone"
                      dataKey={s.key}
                      name={s.label}
                      stroke={s.color}
                      strokeWidth={2}
                      strokeDasharray={s.dashed ? '5 4' : undefined}
                      connectNulls={false}
                      dot={{ r: 3, fill: COLORS.background.canvas, stroke: s.color, strokeWidth: 1.75 }}
                      isAnimationActive={!reducedMotion}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card padded={false} className="flex flex-col xl:col-span-5">
          <CardHeader
            title="Final Forgetting by Method"
            description="Illustrative final-stage F_T comparison across demo strategies (not empirical claims)."
            action={<DataProvenanceBadge provenance="demo" />}
          />
          <CardContent className="flex-1 bg-bg-canvas px-2 pt-4 pb-3 sm:px-4">
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={methodComparison} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
                  <CartesianGrid stroke={CHART_THEME.gridLine} strokeDasharray="3 4" vertical={false} />
                  <XAxis
                    dataKey="method"
                    stroke={CHART_THEME.axisLine}
                    tickLine={false}
                    tick={{ fill: CHART_THEME.tickLabel, fontSize: 10.5, fontFamily: CHART_THEME.monoFamily }}
                  />
                  <YAxis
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
                        caption="DEMO DATA · Fixed protocol required for real comparison"
                      />
                    }
                  />
                  <Bar
                    dataKey="finalForgetting"
                    name="Final Avg Forgetting (F_T)"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={44}
                    isAnimationActive={!reducedMotion}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-start gap-2.5 rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-surface/70 px-4 py-3 text-[12.5px] leading-relaxed text-text-secondary">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-cyan" aria-hidden="true" />
        <p>
          <strong className="font-medium text-text-primary">Methodology note:</strong>{' '}
          Comparing forgetting across Naive Fine-tuning, Experience Replay, EWC, and LwF
          requires identical task orderings, class partitions, model backbones, training
          epochs, and repeated random seeds. Demo values above illustrate visualization
          formatting only and do not imply any strategy outperforms another.
        </p>
      </div>
    </div>
  );
}
