import { useMemo, useState } from 'react';
import {
  Database,
  FileText,
  FlaskConical,
  GitBranch,
  Info,
  Layers,
  Plus,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { computePersistedDashboardStats } from '@/api';
import { useExperiments } from '@/context/ExperimentsContext';
import { useTaskSequences } from '@/context/TaskSequencesContext';
import { useModels } from '@/context/ModelsContext';
import { useReports } from '@/context/ReportsContext';
import {
  DEMO_DASHBOARD_BY_PERIOD,
  DEMO_DATA_META,
  DEMO_RECENT_EXPERIMENTS,
  REPORTING_PERIOD_OPTIONS,
} from '@/data/demoDashboardData';
import { PageContainer, PageHeader, SectionHeader } from '@/components/layout';
import {
  BackendSyncBanner,
  Badge,
  buttonClasses,
  MetricCard,
  Tabs,
} from '@/components/ui';
import {
  ForgettingTrendChart,
  RetentionLineChart,
  StrategyComparisonPanel,
} from '@/components/charts';
import {
  MemoryIntelligencePanel,
  RecentExperimentsTable,
} from '@/components/dashboard';
import type { ReportingPeriod } from '@/types';

export function OverviewPage() {
  const [period, setPeriod] = useState<ReportingPeriod>('30d');
  const dataset = DEMO_DASHBOARD_BY_PERIOD[period];

  const {
    apiExperiments,
    loading: expLoading,
    error: expError,
    isConnected: expConnected,
    refreshExperiments,
  } = useExperiments();
  const {
    sequences,
    loading: seqLoading,
    error: seqError,
    refreshSequences,
  } = useTaskSequences();
  const {
    persistedModels,
    loading: modelLoading,
    error: modelError,
    refreshModels,
  } = useModels();
  const {
    apiRecords,
    loading: recLoading,
    error: recError,
    refreshReports,
  } = useReports();

  const anyLoading = expLoading || seqLoading || modelLoading || recLoading;
  const firstError = expError || seqError || modelError || recError;
  const backendConnected = expConnected && !firstError;

  const stats = useMemo(
    () =>
      computePersistedDashboardStats({
        experiments: apiExperiments,
        taskSequencesCount: sequences.length,
        modelConfigurationsCount: persistedModels.length,
        researchRecordsCount: apiRecords.length,
      }),
    [apiExperiments, sequences.length, persistedModels.length, apiRecords.length],
  );

  const refreshAll = () => {
    void Promise.all([
      refreshExperiments(),
      refreshSequences(),
      refreshModels(),
      refreshReports(),
    ]);
  };

  return (
    <PageContainer>
      <PageHeader
        title="Research Overview"
        badge={
          <Badge variant="violet" dot>
            {DEMO_DATA_META.badge}
          </Badge>
        }
        description="Monitor continual learning, knowledge retention and model performance."
        actions={
          <>
            <Tabs
              variant="pill"
              ariaLabel="Reporting period"
              activeId={period}
              onChange={(id) => setPeriod(id as ReportingPeriod)}
              items={REPORTING_PERIOD_OPTIONS.map((opt) => ({
                id: opt.id,
                label: opt.shortLabel,
              }))}
            />
            <Link
              to="/experiments/new"
              className={buttonClasses({ variant: 'primary' })}
            >
              <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              New Experiment
            </Link>
          </>
        }
      />

      {/* Honest Backend Sync Banner */}
      <BackendSyncBanner
        loading={anyLoading}
        error={firstError}
        sourceLabel="FastAPI Backend (/api/v1)"
        onRetry={refreshAll}
      />

      {/* Persisted Backend Record Counts (derived solely from real API responses) */}
      <section aria-label="Persisted workspace records" className="space-y-3">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Saved Experiments"
            value={backendConnected ? stats.totalExperiments : '—'}
            accent="violet"
            icon={<FlaskConical className="h-3.5 w-3.5" />}
            description={
              backendConnected
                ? `${stats.statusBreakdown.draft} draft · ${stats.statusBreakdown.queued} queued · ${stats.statusBreakdown.completed} completed`
                : 'Backend unavailable'
            }
            statusLabel={backendConnected ? 'LIVE API' : 'STANDBY'}
            statusVariant={backendConnected ? 'success' : 'neutral'}
          />
          <MetricCard
            label="Task Sequences"
            value={backendConnected ? stats.totalTaskSequences : '—'}
            accent="cyan"
            icon={<GitBranch className="h-3.5 w-3.5" />}
            description="Persisted sequential blueprints"
            statusLabel={backendConnected ? 'LIVE API' : 'STANDBY'}
            statusVariant={backendConnected ? 'success' : 'neutral'}
          />
          <MetricCard
            label="Model Configurations"
            value={backendConnected ? stats.totalModelConfigurations : '—'}
            accent="neutral"
            icon={<Layers className="h-3.5 w-3.5" />}
            description="Saved metadata configs (no weights)"
            statusLabel={backendConnected ? 'LIVE API' : 'STANDBY'}
            statusVariant={backendConnected ? 'success' : 'neutral'}
          />
          <MetricCard
            label="Research Records"
            value={backendConnected ? stats.totalResearchRecords : '—'}
            accent="neutral"
            icon={<FileText className="h-3.5 w-3.5" />}
            description="Persisted notes & report drafts"
            statusLabel={backendConnected ? 'LIVE API' : 'STANDBY'}
            statusVariant={backendConnected ? 'success' : 'neutral'}
          />
        </div>
        {backendConnected && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-surface/55 px-4 py-2 font-mono text-[11px] tabular-nums text-text-secondary">
            <span className="inline-flex items-center gap-1.5 text-text-primary">
              <Database className="h-3.5 w-3.5 text-accent-violet" aria-hidden="true" />
              Experiment Status Breakdown:
            </span>
            <span>draft: {stats.statusBreakdown.draft}</span>
            <span>queued: {stats.statusBreakdown.queued}</span>
            <span>running: {stats.statusBreakdown.running}</span>
            <span>completed: {stats.statusBreakdown.completed}</span>
            <span>failed: {stats.statusBreakdown.failed}</span>
            <span>cancelled: {stats.statusBreakdown.cancelled}</span>
          </div>
        )}
      </section>

      {/* Restrained, explicit DEMO DATA notice for execution-dependent charts below */}
      <div
        role="note"
        className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--nf-radius-md)] border border-accent-violet-border/60 bg-accent-violet-soft/60 px-4 py-2.5 text-[12px] text-text-secondary"
      >
        <div className="flex items-start gap-2.5 sm:items-center">
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-accent-violet sm:mt-0"
            aria-hidden="true"
          />
          <span>
            <strong className="font-semibold text-text-primary">
              Illustrative demo analytics below:
            </strong>{' '}
            {DEMO_DATA_META.disclaimer}
          </span>
        </div>
        <span className="shrink-0 font-mono text-[10.5px] text-accent-violet">
          Window: {REPORTING_PERIOD_OPTIONS.find((p) => p.id === period)?.label}
        </span>
      </div>

      {/* Primary Scientific Charts: Retention + Catastrophic Forgetting */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-6">
          <RetentionLineChart data={dataset.retentionSeries} />
        </div>
        <div className="xl:col-span-6">
          <ForgettingTrendChart data={dataset.forgettingTrend} />
        </div>
      </section>

      {/* Strategy Comparison + Memory Intelligence */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <StrategyComparisonPanel data={dataset.strategyComparison} />
        </div>
        <div className="xl:col-span-5">
          <MemoryIntelligencePanel data={dataset.memoryIntelligence} />
        </div>
      </section>

      {/* Recent Experiments Table (with demo/empty-state preview switcher) */}
      <section className="space-y-3.5">
        <SectionHeader
          eyebrow="Activity Log"
          title="Recent Experiments"
          description="Illustrative continual-learning experiment records structured for future backend synchronization."
        />
        <RecentExperimentsTable
          records={DEMO_RECENT_EXPERIMENTS}
          period={period}
        />
      </section>
    </PageContainer>
  );
}
