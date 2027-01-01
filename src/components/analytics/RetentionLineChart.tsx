import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CHART_THEME, COLORS } from '@/design-system';
import { useReducedMotion } from '@/hooks';
import { Card, CardContent, CardHeader } from '@/components/ui';
import { ScientificTooltip } from '@/components/charts';
import { DataProvenanceBadge } from './DataProvenanceBadge';

export interface RetentionComparisonSeries {
  key: string;
  label: string;
  color: string;
  dashed?: boolean;
}

export interface AnalyticsRetentionLineChartProps {
  data: Record<string, string | number | null>[];
  series: RetentionComparisonSeries[];
}

export function AnalyticsRetentionLineChart({
  data,
  series,
}: AnalyticsRetentionLineChartProps) {
  const reducedMotion = useReducedMotion();

  return (
    <Card padded={false} className="flex h-full flex-col">
      <CardHeader
        title="Retention Across Sequential Stages"
        description="Illustrative Average Accuracy (A_T) computed from lower-triangular demo matrices."
        action={<DataProvenanceBadge provenance="demo" />}
      />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-border-muted/70 bg-bg-canvas/55 px-4 py-2 text-[11.5px]">
        {series.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5 text-text-secondary">
            <span
              className="inline-block w-3.5 shrink-0"
              style={{
                borderTop: `2px ${s.dashed ? 'dashed' : 'solid'} ${s.color}`,
              }}
              aria-hidden="true"
            />
            {s.label}
          </span>
        ))}
      </div>
      <CardContent className="flex-1 bg-bg-canvas px-2 pt-4 pb-3 sm:px-4">
        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 24, left: -12, bottom: 4 }}>
              <CartesianGrid stroke={CHART_THEME.gridLine} strokeDasharray="3 4" vertical={false} />
              <XAxis
                dataKey="stage"
                padding={{ left: 8, right: 12 }}
                stroke={CHART_THEME.axisLine}
                tickLine={false}
                tick={{ fill: CHART_THEME.tickLabel, fontSize: 11, fontFamily: CHART_THEME.monoFamily }}
              />
              <YAxis
                domain={[30, 100]}
                ticks={[30, 50, 70, 90, 100]}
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
                    caption="DEMO DATA · Calculated from illustrative matrix R"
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
  );
}
