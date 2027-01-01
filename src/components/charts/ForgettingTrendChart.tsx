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
import { DEMO_DATA_META } from '@/data/demoDashboardData';
import { useMediaQuery, useReducedMotion } from '@/hooks';
import { Badge } from '@/components/ui';
import type { ForgettingTrendPoint } from '@/types';
import { ScientificTooltip } from './ScientificTooltip';

export interface ForgettingTrendChartProps {
  data: ForgettingTrendPoint[];
}

const SERIES = [
  {
    key: 'mitigatedReference' as const,
    name: 'Retention Target (Demo)',
    color: COLORS.accent.violet,
    dashed: true,
    width: 1.75,
  },
  {
    key: 'task1Accuracy' as const,
    name: 'Task 1 Accuracy',
    color: COLORS.status.error,
    dashed: false,
    width: 2.1,
  },
  {
    key: 'task2Accuracy' as const,
    name: 'Task 2 Accuracy',
    color: COLORS.accent.cyan,
    dashed: false,
    width: 1.85,
  },
  {
    key: 'task3Accuracy' as const,
    name: 'Task 3 Accuracy',
    color: COLORS.status.warning,
    dashed: false,
    width: 1.7,
  },
];

export function ForgettingTrendChart({ data }: ForgettingTrendChartProps) {
  const reducedMotion = useReducedMotion();
  const isCompactViewport = useMediaQuery('(max-width: 639px)');

  return (
    <section className="flex h-full flex-col overflow-hidden rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-muted px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[13.5px] font-semibold tracking-[-0.01em] text-text-primary">
              Catastrophic Forgetting Trend
            </h3>
            <Badge variant="cyan" size="sm">
              {DEMO_DATA_META.badge}
            </Badge>
          </div>
          <p className="mt-0.5 text-[12px] text-text-secondary">
            How earlier task performance can degrade as subsequent tasks are learned.
          </p>
        </div>
      </div>

      {/* Series legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-border-muted/70 bg-bg-canvas/55 px-4 py-2 text-[11.5px] sm:px-5">
        {SERIES.map((s) => (
          <div key={s.key} className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block w-3.5 shrink-0"
              style={{
                borderTop: `2px ${s.dashed ? 'dashed' : 'solid'} ${s.color}`,
              }}
            />
            <span className="text-text-secondary">{s.name}</span>
          </div>
        ))}
      </div>

      {/* Plot area */}
      <div className="flex-1 bg-bg-canvas px-2 pt-4 pb-3 sm:px-4">
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data}
              margin={{ top: 10, right: 28, left: -12, bottom: 6 }}
            >
              <CartesianGrid
                stroke={CHART_THEME.gridLine}
                strokeDasharray="3 4"
                vertical={false}
              />
              <XAxis
                dataKey="step"
                padding={{ left: 8, right: 14 }}
                stroke={CHART_THEME.axisLine}
                tickLine={false}
                tickFormatter={(value: string) =>
                  isCompactViewport ? value.replace('After ', '') : value
                }
                tick={{
                  fill: CHART_THEME.tickLabel,
                  fontSize: 11,
                  fontFamily: CHART_THEME.monoFamily,
                }}
                dy={6}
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
                cursor={{
                  stroke: COLORS.border.strong,
                  strokeWidth: 1,
                  strokeDasharray: '3 3',
                }}
                content={
                  <ScientificTooltip
                    unit="%"
                    caption="Illustrative forgetting trajectory · No scientific claim"
                  />
                }
              />
              {SERIES.map((s) => (
                <Line
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.name}
                  stroke={s.color}
                  strokeWidth={s.width}
                  strokeDasharray={s.dashed ? '5 4' : undefined}
                  connectNulls={false}
                  dot={{
                    r: 3,
                    fill: COLORS.background.canvas,
                    stroke: s.color,
                    strokeWidth: 1.75,
                  }}
                  activeDot={{
                    r: 5,
                    fill: s.color,
                    stroke: COLORS.background.canvas,
                    strokeWidth: 2,
                  }}
                  isAnimationActive={!reducedMotion}
                  animationDuration={450}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="border-t border-border-muted bg-bg-sidebar/50 px-4 py-2.5 text-[11.5px] leading-[1.45] text-text-muted sm:px-5">
        <span className="font-medium text-text-secondary">What forgetting represents:</span>{' '}
        when parameter updates for new tasks overwrite representations needed for earlier tasks, prior-task accuracy drops unless stability mechanisms are applied.
      </div>
    </section>
  );
}
