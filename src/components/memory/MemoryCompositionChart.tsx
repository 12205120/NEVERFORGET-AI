import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CHART_THEME, COLORS } from '@/design-system';
import { useReducedMotion } from '@/hooks';
import { Badge, Card, CardContent, CardHeader } from '@/components/ui';
import { ScientificTooltip } from '@/components/charts';
import type { MemoryAllocationProportions } from '@/types';

export interface MemoryCompositionChartProps {
  proportions: MemoryAllocationProportions;
}

export function MemoryCompositionChart({
  proportions,
}: MemoryCompositionChartProps) {
  const reducedMotion = useReducedMotion();

  const data = [
    { name: 'Recent', value: proportions.recentExperiences, color: COLORS.accent.violet },
    { name: 'Important', value: proportions.importantExperiences, color: COLORS.accent.cyan },
    { name: 'Long-Term', value: proportions.longTermKnowledge, color: COLORS.status.success },
    { name: 'Reserved', value: proportions.reservedCapacity, color: COLORS.status.warning },
  ];

  return (
    <Card padded={false} className="flex h-full flex-col">
      <CardHeader
        title="Memory Composition"
        description="Conceptual categories for this prototype — not a validated memory architecture."
        action={
          <Badge variant="cyan" size="sm">
            DEMO DATA
          </Badge>
        }
      />
      <CardContent className="flex flex-1 flex-col justify-between gap-3 bg-bg-canvas px-2 pt-4 pb-3 sm:px-4">
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 8, right: 16, left: -16, bottom: 4 }}
            >
              <CartesianGrid
                stroke={CHART_THEME.gridLine}
                strokeDasharray="3 4"
                vertical={false}
              />
              <XAxis
                dataKey="name"
                stroke={CHART_THEME.axisLine}
                tickLine={false}
                tick={{
                  fill: CHART_THEME.tickLabel,
                  fontSize: 11,
                  fontFamily: CHART_THEME.monoFamily,
                }}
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
                    caption="Conceptual category share · ILLUSTRATIVE"
                  />
                }
              />
              <Bar
                dataKey="value"
                name="Allocated Share"
                radius={[4, 4, 0, 0]}
                maxBarSize={42}
                isAnimationActive={!reducedMotion}
                animationDuration={350}
              >
                {data.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="px-2 text-[11px] text-text-muted">
          Categories illustrate conceptual budgeting trade-offs across recent, important, consolidated, and reserved pools.
        </p>
      </CardContent>
    </Card>
  );
}
