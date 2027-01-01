import { useMemo } from 'react';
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
import { HardDrive } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui';
import { ScientificTooltip } from '@/components/charts';
import { useMemoryLab } from '@/context/MemoryLabContext';
import { DEMO_ANALYTICS_BY_EXPERIMENT } from '@/data/analyticsData';
import { CHART_THEME, COLORS } from '@/design-system';
import { useReducedMotion } from '@/hooks';
import type { ExperimentRecord } from '@/types';
import { DataProvenanceBadge } from './DataProvenanceBadge';

export interface MemoryAnalyticsPanelProps {
  experiments: ExperimentRecord[];
}

export function MemoryAnalyticsPanel({ experiments }: MemoryAnalyticsPanelProps) {
  const { configs } = useMemoryLab();
  const reducedMotion = useReducedMotion();

  const totalConfiguredBudgetMB = useMemo(
    () =>
      configs.reduce(
        (sum, cfg) =>
          sum + (cfg.unit === 'GB' ? cfg.totalBudget * 1024 : cfg.totalBudget),
        0,
      ),
    [configs],
  );

  const simulatedUsedMB = useMemo(
    () =>
      experiments.reduce(
        (sum, exp) => sum + (DEMO_ANALYTICS_BY_EXPERIMENT[exp.id]?.simulatedMemoryUsedMB ?? 0),
        0,
      ),
    [experiments],
  );

  const availableEstMB = Math.max(0, totalConfiguredBudgetMB - simulatedUsedMB);

  const categoryData = useMemo(() => {
    const primary = configs[0];
    if (!primary) return [];
    return [
      { category: 'Recent', pct: primary.proportions.recentExperiences, fill: COLORS.accent.cyan },
      { category: 'Important', pct: primary.proportions.importantExperiences, fill: COLORS.accent.violet },
      { category: 'Long-Term', pct: primary.proportions.longTermKnowledge, fill: COLORS.status.success },
      { category: 'Reserved', pct: primary.proportions.reservedCapacity, fill: COLORS.text.muted },
    ];
  }, [configs]);

  const usageAcrossTasks = useMemo(
    () => [
      { task: 'T1', configured: 1536, simulated: 420 },
      { task: 'T2', configured: 1536, simulated: 680 },
      { task: 'T3', configured: 1536, simulated: 890 },
      { task: 'T4', configured: 1536, simulated: 1090 },
      { task: 'T5', configured: 1536, simulated: 1210 },
      { task: 'T6', configured: 1536, simulated: 1310 },
    ],
    [],
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10.5px] uppercase tracking-[0.07em] text-text-muted">
              Configured Budget
            </span>
            <DataProvenanceBadge source="configured" />
          </div>
          <p className="font-mono text-[24px] font-semibold tabular-nums text-text-primary">
            {totalConfiguredBudgetMB.toLocaleString()} <span className="text-[13px] text-text-muted">MB</span>
          </p>
          <p className="text-[12px] text-text-secondary">
            Sum across {configs.length} Memory Lab configurations (approx. MB equivalent).
          </p>
        </Card>

        <Card className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10.5px] uppercase tracking-[0.07em] text-text-muted">
              Simulated Allocation
            </span>
            <DataProvenanceBadge source="simulated" />
          </div>
          <p className="font-mono text-[24px] font-semibold tabular-nums text-text-primary">
            {simulatedUsedMB.toLocaleString()} <span className="text-[13px] text-text-muted">MB</span>
          </p>
          <p className="text-[12px] text-text-secondary">
            Available headroom: {availableEstMB.toLocaleString()} MB (illustrative estimate).
          </p>
        </Card>

        <Card className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10.5px] uppercase tracking-[0.07em] text-text-muted">
              Measured Usage
            </span>
            <DataProvenanceBadge source="measured" />
          </div>
          <p className="font-mono text-[24px] font-semibold text-text-muted">
            Unavailable
          </p>
          <p className="text-[12px] text-text-secondary">
            No runtime GPU/RAM telemetry collected yet. Configured budgets are not measurements.
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Card padded={false} className="xl:col-span-5">
          <CardHeader
            title="Allocation Distribution by Category"
            description={
              configs[0]
                ? `From Memory Lab preset: ${configs[0].name}`
                : 'No memory configuration available'
            }
            action={<DataProvenanceBadge source="configured" />}
          />
          <CardContent className="bg-bg-canvas px-2 pt-4 pb-3 sm:px-4">
            <div className="h-[245px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
                  <CartesianGrid stroke={CHART_THEME.gridLine} strokeDasharray="3 4" vertical={false} />
                  <XAxis
                    dataKey="category"
                    stroke={CHART_THEME.axisLine}
                    tickLine={false}
                    tick={{ fill: CHART_THEME.tickLabel, fontSize: 11, fontFamily: CHART_THEME.monoFamily }}
                  />
                  <YAxis
                    domain={[0, 100]}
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
                        caption="CONFIGURED · Memory Lab target share"
                      />
                    }
                  />
                  <Bar dataKey="pct" name="Target Share" radius={[4, 4, 0, 0]} maxBarSize={42} isAnimationActive={!reducedMotion} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card padded={false} className="xl:col-span-7">
          <CardHeader
            title="Memory Footprint Across Sequential Tasks"
            description="Configured ceiling vs illustrative simulated allocation over 6 tasks."
            action={<DataProvenanceBadge source="simulated" />}
          />
          <CardContent className="bg-bg-canvas px-2 pt-4 pb-3 sm:px-4">
            <div className="h-[245px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={usageAcrossTasks} margin={{ top: 14, right: 24, left: 4, bottom: 4 }}>
                  <CartesianGrid stroke={CHART_THEME.gridLine} strokeDasharray="3 4" vertical={false} />
                  <XAxis
                    dataKey="task"
                    padding={{ left: 8, right: 12 }}
                    stroke={CHART_THEME.axisLine}
                    tickLine={false}
                    tick={{ fill: CHART_THEME.tickLabel, fontSize: 11, fontFamily: CHART_THEME.monoFamily }}
                  />
                  <YAxis
                    domain={[0, 1800]}
                    ticks={[0, 450, 900, 1350, 1800]}
                    width={64}
                    tickFormatter={(v: number) => `${v}\u00A0MB`}
                    stroke={CHART_THEME.axisLine}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: CHART_THEME.tickLabel, fontSize: 10.5, fontFamily: CHART_THEME.monoFamily }}
                  />
                  <Tooltip
                    cursor={{ stroke: COLORS.border.strong, strokeDasharray: '3 3' }}
                    content={
                      <ScientificTooltip
                        unit=" MB"
                        caption="SIMULATED vs CONFIGURED · Not measured RAM/VRAM"
                      />
                    }
                  />
                  <Line
                    type="stepAfter"
                    dataKey="configured"
                    name="Configured Budget"
                    stroke={COLORS.accent.violet}
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    dot={false}
                    isAnimationActive={!reducedMotion}
                  />
                  <Line
                    type="monotone"
                    dataKey="simulated"
                    name="Simulated Allocation"
                    stroke={COLORS.accent.cyan}
                    strokeWidth={2}
                    dot={{ r: 3, fill: COLORS.background.canvas, stroke: COLORS.accent.cyan, strokeWidth: 1.75 }}
                    isAnimationActive={!reducedMotion}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-start gap-2.5 rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-surface/70 px-4 py-3 text-[12px] text-text-secondary">
        <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-accent-violet" aria-hidden="true" />
        <p>
          Configured memory budgets originate directly from Module 6 (<span className="font-mono text-text-primary">MemoryLabContext</span>).
          Simulated allocations illustrate layout behavior only; actual runtime memory usage remains <strong className="text-text-primary">Unavailable</strong> until execution telemetry is connected.
        </p>
      </div>
    </div>
  );
}
