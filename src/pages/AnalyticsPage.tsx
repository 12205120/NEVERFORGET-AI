import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  FlaskConical,
  HardDrive,
  Layers,
  ShieldCheck,
  TrendingDown,
} from 'lucide-react';
import { PageContainer, PageHeader, SectionHeader } from '@/components/layout';
import { Badge, Card, CardContent, CardHeader, Select, Tabs } from '@/components/ui';
import {
  AnalyticsMetricCard,
  AnalyticsRetentionLineChart,
  DataProvenanceBadge,
  ExperimentComparisonSelector,
  ExperimentComparisonTable,
  ForgettingProgressionChart,
  MemoryAnalyticsPanel,
  MetricDefinitionCard,
  PublicationReadinessPanel,
  RetentionHeatmap,
  ScientificBenchmarkPanel,
  TaskPerformanceChart,
  ValidationSuitePanel,
  type MethodForgettingComparisonItem,
  type RetentionComparisonSeries,
} from '@/components/analytics';
import { useExperiments } from '@/context/ExperimentsContext';
import {
  ANALYTICS_DEMO_NOTICE,
  DEMO_ANALYTICS_BY_EXPERIMENT,
  METRIC_DEFINITIONS,
  STATISTICAL_READINESS_ITEMS,
} from '@/data/analyticsData';
import { LEARNING_METHOD_MAP, LEARNING_METHODS } from '@/data/experimentsData';
import { COLORS } from '@/design-system';
import {
  computeAverageAccuracy,
  computeAverageForgetting,
  computeBackwardTransfer,
  computeStageProgression,
} from '@/lib/continualMetrics';

const SERIES_COLORS = [
  COLORS.accent.violet,
  COLORS.accent.cyan,
  COLORS.status.success,
  COLORS.status.warning,
  COLORS.status.error,
];

export function AnalyticsPage() {
  const { experiments } = useExperiments();

  const [activeTab, setActiveTab] = useState('benchmark-lab');
  const [selectedIds, setSelectedIds] = useState<string[]>([
    'EXP-101',
    'EXP-102',
    'EXP-103',
    'EXP-104',
  ]);
  const [methodFilter, setMethodFilter] = useState('all');
  const [modelFilter, setModelFilter] = useState('all');
  const [sequenceFilter, setSequenceFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [heatmapExpId, setHeatmapExpId] = useState('EXP-101');
  const [taskExpId, setTaskExpId] = useState('EXP-101');
  const [taskMethodFilter, setTaskMethodFilter] = useState('all');
  const [taskModelFilter, setTaskModelFilter] = useState('all');

  const selectedExperiments = useMemo(
    () => experiments.filter((e) => selectedIds.includes(e.id)),
    [experiments, selectedIds],
  );

  const toggleExperiment = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const resetSelection = () => {
    setSelectedIds(['EXP-101', 'EXP-102', 'EXP-103', 'EXP-104']);
    setMethodFilter('all');
    setModelFilter('all');
    setSequenceFilter('all');
    setStatusFilter('all');
  };

  // Overview KPIs derived strictly from available demo matrices
  const overviewStats = useMemo(() => {
    const datasets = Object.values(DEMO_ANALYTICS_BY_EXPERIMENT);
    const accuracies: number[] = [];
    const forgettings: number[] = [];
    let totalTasksEvaluated = 0;

    datasets.forEach((ds) => {
      const lastIdx = ds.matrix.length - 1;
      const a = computeAverageAccuracy(ds.matrix, lastIdx);
      const f = computeAverageForgetting(ds.matrix, lastIdx);
      if (a !== null) accuracies.push(a);
      if (f !== null) forgettings.push(f);
      totalTasksEvaluated += ds.matrix.length;
    });

    const avgAcc =
      accuracies.length > 0
        ? (accuracies.reduce((s, v) => s + v, 0) / accuracies.length).toFixed(1)
        : '—';
    const avgForg =
      forgettings.length > 0
        ? (forgettings.reduce((s, v) => s + v, 0) / forgettings.length).toFixed(1)
        : '—';

    return {
      analyzedCount: datasets.length,
      avgAcc,
      avgForg,
      totalTasksEvaluated,
    };
  }, []);

  // Multi-series stage progression for retention & forgetting charts
  const comparisonSeries = useMemo<RetentionComparisonSeries[]>(() => {
    const withData = selectedExperiments.filter(
      (exp) => DEMO_ANALYTICS_BY_EXPERIMENT[exp.id],
    );
    return withData.map((exp, idx) => ({
      key: exp.id,
      label: `${exp.id} · ${LEARNING_METHOD_MAP[exp.method].shortName}`,
      color: SERIES_COLORS[idx % SERIES_COLORS.length],
      dashed: idx >= 2,
    }));
  }, [selectedExperiments]);

  const retentionProgressionData = useMemo(() => {
    const maxStages = Math.max(
      1,
      ...selectedExperiments.map(
        (exp) => DEMO_ANALYTICS_BY_EXPERIMENT[exp.id]?.matrix.length ?? 0,
      ),
    );
    return Array.from({ length: maxStages }, (_, stageIdx) => {
      const point: Record<string, string | number | null> = {
        stage: `S${stageIdx + 1}`,
      };
      selectedExperiments.forEach((exp) => {
        const ds = DEMO_ANALYTICS_BY_EXPERIMENT[exp.id];
        if (!ds) return;
        const prog = computeStageProgression(ds.matrix);
        point[exp.id] = prog[stageIdx]?.averageAccuracy ?? null;
      });
      return point;
    });
  }, [selectedExperiments]);

  const forgettingProgressionData = useMemo(() => {
    const maxStages = Math.max(
      1,
      ...selectedExperiments.map(
        (exp) => DEMO_ANALYTICS_BY_EXPERIMENT[exp.id]?.matrix.length ?? 0,
      ),
    );
    return Array.from({ length: maxStages }, (_, stageIdx) => {
      const point: Record<string, string | number | null> = {
        stage: `S${stageIdx + 1}`,
      };
      selectedExperiments.forEach((exp) => {
        const ds = DEMO_ANALYTICS_BY_EXPERIMENT[exp.id];
        if (!ds) return;
        const prog = computeStageProgression(ds.matrix);
        point[exp.id] = prog[stageIdx]?.averageForgetting ?? null;
      });
      return point;
    });
  }, [selectedExperiments]);

  const methodForgettingComparison = useMemo<MethodForgettingComparisonItem[]>(() => {
    const colorMap: Record<string, string> = {
      'experience-replay': COLORS.accent.violet,
      ewc: COLORS.accent.cyan,
      lwf: COLORS.status.warning,
      'naive-fine-tuning': COLORS.status.error,
    };
    return ['EXP-101', 'EXP-102', 'EXP-103', 'EXP-104']
      .map((id) => {
        const exp = experiments.find((e) => e.id === id);
        const ds = DEMO_ANALYTICS_BY_EXPERIMENT[id];
        if (!exp || !ds) return null;
        const lastIdx = ds.matrix.length - 1;
        return {
          method: LEARNING_METHOD_MAP[exp.method].shortName,
          finalForgetting: computeAverageForgetting(ds.matrix, lastIdx) ?? 0,
          backwardTransfer: computeBackwardTransfer(ds.matrix, lastIdx) ?? 0,
          fill: colorMap[exp.method] ?? COLORS.accent.violet,
        };
      })
      .filter((x): x is MethodForgettingComparisonItem => x !== null);
  }, [experiments]);

  const experimentSelectOptions = useMemo(
    () =>
      experiments.map((e) => ({
        value: e.id,
        label: `${e.id} · ${e.model.architecture}${DEMO_ANALYTICS_BY_EXPERIMENT[e.id] ? ' (Demo)' : ' (No Data)'}`,
      })),
    [experiments],
  );

  const taskFilteredExperiments = useMemo(
    () =>
      experiments.filter((e) => {
        if (taskMethodFilter !== 'all' && e.method !== taskMethodFilter) return false;
        if (taskModelFilter !== 'all' && e.model.architecture !== taskModelFilter) return false;
        return true;
      }),
    [experiments, taskMethodFilter, taskModelFilter],
  );

  const activeTaskExperiment =
    taskFilteredExperiments.find((e) => e.id === taskExpId) ??
    taskFilteredExperiments[0] ??
    null;

  const modelFilterOptions = useMemo(
    () =>
      Array.from(new Set(experiments.map((e) => e.model.architecture)))
        .sort()
        .map((m) => ({ value: m, label: m })),
    [experiments],
  );

  return (
    <PageContainer>
      <PageHeader
        title="Research Analytics"
        breadcrumbs={[{ label: 'Analysis', to: '/' }, { label: 'Research Analytics' }]}
        badge={<DataProvenanceBadge provenance="demo" size="md" />}
        description="Analyze knowledge retention, catastrophic forgetting, task performance, and memory behavior across continual-learning experiments."
      />

      {/* Unmistakable Data Provenance Banner */}
      <div className="flex items-start gap-3 rounded-[var(--nf-radius-md)] border border-accent-violet/35 bg-accent-violet-soft/35 px-4 py-3 text-[12.5px] leading-relaxed text-text-secondary">
        <AlertTriangle
          className="mt-0.5 h-4 w-4 shrink-0 text-accent-violet"
          aria-hidden="true"
        />
        <p>{ANALYTICS_DEMO_NOTICE}</p>
      </div>

      {/* 5 Overview Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <AnalyticsMetricCard
          label="Experiments Analyzed"
          value={overviewStats.analyzedCount}
          description={`${experiments.length - overviewStats.analyzedCount} draft/failed excluded`}
          accent="violet"
          icon={<FlaskConical className="h-4 w-4" />}
        />
        <AnalyticsMetricCard
          label="Avg Knowledge Retention"
          value={overviewStats.avgAcc}
          unit="%"
          description="Mean final-stage A_T"
          accent="violet"
          icon={<Activity className="h-4 w-4" />}
        />
        <AnalyticsMetricCard
          label="Average Forgetting"
          value={overviewStats.avgForg}
          unit="%"
          description="Mean final-stage F_T"
          accent="cyan"
          icon={<TrendingDown className="h-4 w-4" />}
        />
        <AnalyticsMetricCard
          label="Tasks Evaluated"
          value={overviewStats.totalTasksEvaluated}
          description="Completed demo stages"
          accent="neutral"
          icon={<Layers className="h-4 w-4" />}
        />
        <AnalyticsMetricCard
          label="Memory Utilization"
          value="Unavailable"
          description="No measured telemetry yet"
          accent="neutral"
          icon={<HardDrive className="h-4 w-4" />}
        />
      </div>

      <Tabs
        ariaLabel="Research analytics sections"
        activeId={activeTab}
        onChange={setActiveTab}
        items={[
          { id: 'benchmark-lab', label: 'Live Benchmark Lab', icon: <ShieldCheck className="h-3.5 w-3.5" /> },
          { id: 'validation-suite', label: 'Validation & Robustness', icon: <AlertTriangle className="h-3.5 w-3.5" /> },
          { id: 'publication-audit', label: 'Publication Audit', icon: <ClipboardCheck className="h-3.5 w-3.5" /> },
          { id: 'comparison', label: 'Demo Comparison', icon: <BarChart3 className="h-3.5 w-3.5" /> },
          { id: 'retention', label: 'Retention', icon: <Activity className="h-3.5 w-3.5" /> },
          { id: 'forgetting', label: 'Forgetting', icon: <TrendingDown className="h-3.5 w-3.5" /> },
          { id: 'memory', label: 'Memory', icon: <HardDrive className="h-3.5 w-3.5" /> },
          { id: 'tasks', label: 'Task Performance', icon: <Layers className="h-3.5 w-3.5" /> },
          { id: 'methodology', label: 'Metrics & Methodology', icon: <BookOpen className="h-3.5 w-3.5" /> },
        ]}
      />

      {activeTab === 'benchmark-lab' && <ScientificBenchmarkPanel />}

      {activeTab === 'validation-suite' && <ValidationSuitePanel />}

      {activeTab === 'publication-audit' && <PublicationReadinessPanel />}

      {activeTab === 'comparison' && (
        <div className="space-y-5">
          <ExperimentComparisonSelector
            experiments={experiments}
            selectedIds={selectedIds}
            methodFilter={methodFilter}
            modelFilter={modelFilter}
            sequenceFilter={sequenceFilter}
            statusFilter={statusFilter}
            onToggleExperiment={toggleExperiment}
            onFilterChange={(patch) => {
              if (patch.methodFilter !== undefined) setMethodFilter(patch.methodFilter);
              if (patch.modelFilter !== undefined) setModelFilter(patch.modelFilter);
              if (patch.sequenceFilter !== undefined) setSequenceFilter(patch.sequenceFilter);
              if (patch.statusFilter !== undefined) setStatusFilter(patch.statusFilter);
            }}
            onReset={resetSelection}
          />
          <ExperimentComparisonTable experiments={selectedExperiments} />
        </div>
      )}

      {activeTab === 'retention' && (
        <div className="space-y-5">
          <SectionHeader
            title="Knowledge Retention Analytics"
            description="Knowledge retention measures how well performance on previously learned tasks is preserved after learning subsequent tasks."
          />
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <div className="xl:col-span-6">
              <AnalyticsRetentionLineChart
                data={retentionProgressionData}
                series={comparisonSeries}
              />
            </div>
            <div className="xl:col-span-6">
              <RetentionHeatmap
                dataset={DEMO_ANALYTICS_BY_EXPERIMENT[heatmapExpId] ?? null}
                experimentOptions={experimentSelectOptions}
                selectedExperimentId={heatmapExpId}
                onSelectExperiment={setHeatmapExpId}
              />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'forgetting' && (
        <div className="space-y-5">
          <SectionHeader
            title="Catastrophic Forgetting Analytics"
            description="Forgetting measures degradation in performance on previously learned tasks after subsequent learning stages."
          />
          <ForgettingProgressionChart
            progressionData={forgettingProgressionData}
            series={comparisonSeries}
            methodComparison={methodForgettingComparison}
          />
        </div>
      )}

      {activeTab === 'memory' && (
        <div className="space-y-5">
          <SectionHeader
            title="Memory Analytics"
            description="Strictly separates configured memory budgets, illustrative simulated allocation, and uncollected runtime measurements."
          />
          <MemoryAnalyticsPanel experiments={experiments} />
        </div>
      )}

      {activeTab === 'tasks' && (
        <div className="space-y-4">
          <SectionHeader
            title="Task-Level Performance Analytics"
            description="Inspect per-task initial vs current performance, forgetting estimates, and retention ratios."
          />
          <Card className="p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Select
                label="Learning Method"
                value={taskMethodFilter}
                options={[
                  { value: 'all', label: 'All methods' },
                  ...LEARNING_METHODS.map((m) => ({ value: m.id, label: m.shortName })),
                ]}
                onChange={(e) => setTaskMethodFilter(e.target.value)}
              />
              <Select
                label="Model Backbone"
                value={taskModelFilter}
                options={[
                  { value: 'all', label: 'All models' },
                  ...modelFilterOptions,
                ]}
                onChange={(e) => setTaskModelFilter(e.target.value)}
              />
              <Select
                label="Experiment"
                value={activeTaskExperiment?.id ?? ''}
                options={
                  taskFilteredExperiments.length > 0
                    ? taskFilteredExperiments.map((e) => ({
                        value: e.id,
                        label: `${e.id} · ${e.name}`,
                      }))
                    : [{ value: '', label: 'No matching experiments' }]
                }
                onChange={(e) => setTaskExpId(e.target.value)}
              />
            </div>
          </Card>

          <TaskPerformanceChart
            dataset={
              activeTaskExperiment
                ? (DEMO_ANALYTICS_BY_EXPERIMENT[activeTaskExperiment.id] ?? null)
                : null
            }
            experimentName={
              activeTaskExperiment
                ? `${activeTaskExperiment.id} · ${activeTaskExperiment.name}`
                : 'No experiment selected'
            }
          />
        </div>
      )}

      {activeTab === 'methodology' && (
        <div className="space-y-6">
          <div className="space-y-3">
            <SectionHeader
              title="Research Metric Definitions"
              description="Formal definitions and indexing conventions implemented in src/lib/continualMetrics.ts."
            />
            <div className="space-y-3">
              {METRIC_DEFINITIONS.map((def, idx) => (
                <MetricDefinitionCard
                  key={def.id}
                  definition={def}
                  defaultExpanded={idx === 0}
                />
              ))}
            </div>
          </div>

          <Card padded={false}>
            <CardHeader
              title="Statistical Analysis Readiness"
              description="Planned rigorous evaluation capabilities. No fabricated p-values, confidence intervals, or significance claims are generated."
              action={
                <Badge variant="neutral" size="sm">
                  Planned Capabilities
                </Badge>
              }
            />
            <CardContent className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2 lg:grid-cols-3">
              {STATISTICAL_READINESS_ITEMS.map((item) => (
                <div
                  key={item.title}
                  className="rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas p-3.5"
                >
                  <div className="flex items-center gap-2">
                    <ShieldCheck
                      className="h-3.5 w-3.5 shrink-0 text-accent-cyan"
                      aria-hidden="true"
                    />
                    <h4 className="text-[13px] font-semibold text-text-primary">
                      {item.title}
                    </h4>
                  </div>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-text-secondary">
                    {item.description}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </PageContainer>
  );
}
