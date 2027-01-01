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
import { Badge, Card, CardContent, CardHeader } from '@/components/ui';
import { ScientificTooltip } from '@/components/charts';
import type { RetentionOverviewPoint } from '@/types';

export interface RetentionOverviewChartProps {
  data: RetentionOverviewPoint[];
}

export function RetentionOverviewChart({ data }: RetentionOverviewChartProps) {
  const reducedMotion = useReducedMotion();

  return (
    <Card padded={false} className="flex h-full flex-col">
      <CardHeader
        title="Conceptual Retention Overview"
        description="Illustrative retention pattern as sequential tasks are introduced (not actual model behavior)."
        action={
          <Badge variant="violet" size="sm">
            ILLUSTRATIVE
          </Badge>
        }
      />
      <CardContent className="flex flex-1 flex-col justify-between gap-3 bg-bg-canvas px-2 pt-4 pb-3 sm:px-4">
        <div className="flex flex-wrap items-center gap-4 px-2 text-[11.5px]">
          <span className="inline-flex items-center gap-1.5 text-text-secondary">
            <span className="h-[2.5px] w-3.5 rounded-full bg-accent-violet" aria-hidden="true" />
            Protected Concept (Demo)
          </span>
          <span className="inline-flex items-center gap-1.5 text-text-secondary">
            <span
              className="inline-block w-3.5 border-t-2 border-dashed border-accent-cyan"
              aria-hidden="true"
            />
            Unmitigated Reference (Demo)
          </span>
        </div>

        <div className="h-[196px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data}
              margin={{ top: 8, right: 24, left: -16, bottom: 4 }}
            >
              <CartesianGrid
                stroke={CHART_THEME.gridLine}
                strokeDasharray="3 4"
                vertical={false}
              />
              <XAxis
                dataKey="stage"
                padding={{ left: 8, right: 12 }}
                stroke={CHART_THEME.axisLine}
                tickLine={false}
                tick={{
                  fill: CHART_THEME.tickLabel,
                  fontSize: 11,
                  fontFamily: CHART_THEME.monoFamily,
                }}
              />
              <YAxis
                domain={[20, 100]}
                ticks={[20, 40, 60, 80, 100]}
                unit="%"
                stroke={CHART_THEME.axisLine}
                tickLine={false}
                axisLine={false}
                tick={{
                  fill: CHART_THEME.tickLabel,
                  fontSize: 11,
                  fontFamily: CHART_THEME.monoFamily,
                }}
              />
              <Tooltip
                cursor={{ stroke: COLORS.border.strong, strokeDasharray: '3 3' }}
                content={
                  <ScientificTooltip
                    unit="%"
                    caption="Conceptual curve · NOT real experiment output"
                  />
                }
              />
              <Line
                type="monotone"
                dataKey="conceptualRetained"
                name="Protected Concept"
                stroke={COLORS.accent.violet}
                strokeWidth={2.2}
                dot={{ r: 3, fill: COLORS.background.canvas, stroke: COLORS.accent.violet, strokeWidth: 1.75 }}
                isAnimationActive={!reducedMotion}
              />
              <Line
                type="monotone"
                dataKey="unmitigatedReference"
                name="Unmitigated Reference"
                stroke={COLORS.accent.cyan}
                strokeWidth={1.8}
                strokeDasharray="5 4"
                dot={{ r: 3, fill: COLORS.background.canvas, stroke: COLORS.accent.cyan, strokeWidth: 1.75 }}
                isAnimationActive={!reducedMotion}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <p className="px-2 text-[11px] text-text-muted">
          Does not claim scientific performance — live telemetry connects in later execution modules.
        </p>
      </CardContent>
    </Card>
  );
}
