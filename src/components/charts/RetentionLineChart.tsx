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
import { useReducedMotion } from '@/hooks';
import { Badge } from '@/components/ui';
import type { RetentionSeriesPoint } from '@/types';
import { ScientificTooltip } from './ScientificTooltip';

export interface RetentionLineChartProps {
  data: RetentionSeriesPoint[];
}

const SERIES_CONFIG = [
  {
    key: 'experienceReplay' as const,
    name: 'Experience Replay',
    color: COLORS.accent.violet,
    dashed: false,
    width: 2.25,
  },
  {
    key: 'ewc' as const,
    name: 'EWC',
    color: COLORS.accent.cyan,
    dashed: false,
    width: 2,
  },
  {
    key: 'lwf' as const,
    name: 'LwF',
    color: COLORS.status.success,
    dashed: false,
    width: 1.75,
  },
  {
    key: 'naiveFineTuning' as const,
    name: 'Naive Fine-tuning',
    color: COLORS.status.warning,
    dashed: true,
    width: 1.75,
  },
];

export function RetentionLineChart({ data }: RetentionLineChartProps) {
  const reducedMotion = useReducedMotion();

  return (
    <section className="flex h-full flex-col overflow-hidden rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-muted px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[13.5px] font-semibold tracking-[-0.01em] text-text-primary">
              Knowledge Retention Across Learning Tasks
            </h3>
            <Badge variant="violet" size="sm">
              {DEMO_DATA_META.chartBadge}
            </Badge>
          </div>
          <p className="mt-0.5 text-[12px] text-text-secondary">
            Illustrative retention accuracy across sequential task updates (T1–T6).
          </p>
        </div>
      </div>

      {/* Explicit series legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-border-muted/70 bg-bg-canvas/55 px-4 py-2 text-[11.5px] sm:px-5">
        {SERIES_CONFIG.map((s) => (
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
                dataKey="task"
                padding={{ left: 8, right: 14 }}
                stroke={CHART_THEME.axisLine}
                tickLine={false}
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
                    caption="DEMO EXPERIMENT DATA · Not actual training output"
                  />
                }
              />
              {SERIES_CONFIG.map((s) => (
                <Line
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.name}
                  stroke={s.color}
                  strokeWidth={s.width}
                  strokeDasharray={s.dashed ? '5 4' : undefined}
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

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-muted bg-bg-sidebar/50 px-4 py-2 text-[11px] text-text-muted sm:px-5">
        <span>Horizontal axis: Task sequence · Vertical axis: Retention accuracy (%)</span>
        <span className="font-mono">Illustrative series only</span>
      </div>
    </section>
  );
}
