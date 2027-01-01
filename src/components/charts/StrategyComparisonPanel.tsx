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
import { DEMO_DATA_META } from '@/data/demoDashboardData';
import { useReducedMotion } from '@/hooks';
import { Badge } from '@/components/ui';
import type { StrategyComparisonItem } from '@/types';
import { ScientificTooltip } from './ScientificTooltip';

export interface StrategyComparisonPanelProps {
  data: StrategyComparisonItem[];
}

export function StrategyComparisonPanel({
  data,
}: StrategyComparisonPanelProps) {
  const reducedMotion = useReducedMotion();

  return (
    <section className="flex h-full flex-col overflow-hidden rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-muted px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[13.5px] font-semibold tracking-[-0.01em] text-text-primary">
              Learning Strategy Comparison
            </h3>
            <Badge variant="violet" size="sm">
              {DEMO_DATA_META.badge}
            </Badge>
          </div>
          <p className="mt-0.5 text-[12px] text-text-secondary">
            Illustrative retention vs. forgetting metrics across common continual-learning strategies.
          </p>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-border-muted/70 bg-bg-canvas/55 px-4 py-2 text-[11.5px] sm:px-5">
        <div className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-[2px] bg-accent-violet"
            aria-hidden="true"
          />
          <span className="text-text-secondary">Avg Retention (%)</span>
        </div>
        <div className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-[2px] bg-accent-cyan"
            aria-hidden="true"
          />
          <span className="text-text-secondary">Forgetting Drop (%)</span>
        </div>
      </div>

      {/* Grouped Bar Chart */}
      <div className="bg-bg-canvas px-2 pt-4 pb-2 sm:px-4">
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 6, right: 12, left: -16, bottom: 2 }}
              barGap={4}
              barCategoryGap="24%"
            >
              <CartesianGrid
                stroke={CHART_THEME.gridLine}
                strokeDasharray="3 4"
                vertical={false}
              />
              <XAxis
                dataKey="shortName"
                stroke={CHART_THEME.axisLine}
                tickLine={false}
                tick={{
                  fill: CHART_THEME.tickLabel,
                  fontSize: 11,
                  fontFamily: CHART_THEME.monoFamily,
                }}
                dy={4}
              />
              <YAxis
                domain={[0, 100]}
                ticks={[0, 25, 50, 75, 100]}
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
                cursor={{ fill: 'rgba(146, 117, 255, 0.08)' }}
                content={
                  <ScientificTooltip
                    unit="%"
                    caption="Illustrative comparison · No scientific claim"
                  />
                }
              />
              <Bar
                dataKey="retention"
                name="Avg Retention"
                fill={COLORS.accent.violet}
                radius={[4, 4, 0, 0]}
                maxBarSize={26}
                isAnimationActive={!reducedMotion}
                animationDuration={420}
              />
              <Bar
                dataKey="forgetting"
                name="Forgetting Drop"
                fill={COLORS.accent.cyan}
                radius={[4, 4, 0, 0]}
                maxBarSize={26}
                isAnimationActive={!reducedMotion}
                animationDuration={420}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Concise structured readout */}
      <div className="divide-y divide-border-muted border-t border-border-muted">
        {data.map((item) => (
          <div
            key={item.id}
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-[12.5px] transition-colors hover:bg-bg-elevated/35 sm:px-5"
          >
            <div className="min-w-0">
              <p className="font-medium text-text-primary">{item.name}</p>
              <p className="text-[11px] text-text-muted">
                {item.category} · Memory overhead: {item.memoryOverhead}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-4 font-mono text-[12px] tabular-nums">
              <span className="text-accent-violet">{item.retention}% ret</span>
              <span className="text-accent-cyan">{item.forgetting}% drop</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
