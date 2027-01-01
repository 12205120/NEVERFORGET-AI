import { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  FileEdit,
  FlaskConical,
  Info,
  Plus,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { LEARNING_METHOD_MAP } from '@/data/experimentsData';
import { useExperiments } from '@/context/ExperimentsContext';
import { PageContainer, PageHeader } from '@/components/layout';
import { BackendSyncBanner, Badge, buttonClasses } from '@/components/ui';
import {
  ExperimentFilters,
  ExperimentSummaryCard,
  ExperimentTable,
  ResearchEnginePanel,
} from '@/components/experiments';
import type {
  ExperimentFilterState,
  ExperimentSortKey,
  SortDirection,
} from '@/types';

const DEFAULT_FILTERS: ExperimentFilterState = {
  search: '',
  status: 'all',
  method: 'all',
};

const STATUS_SORT_ORDER = {
  Running: 1,
  Draft: 2,
  Completed: 3,
  Failed: 4,
} as const;

export function ExperimentsPage() {
  const { experiments, loading, error, isConnected, refreshExperiments } =
    useExperiments();
  const [filters, setFilters] = useState<ExperimentFilterState>(DEFAULT_FILTERS);
  const [sortKey, setSortKey] = useState<ExperimentSortKey>('updatedAt');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const summary = useMemo(() => {
    const total = experiments.length;
    const completed = experiments.filter((e) => e.status === 'Completed').length;
    const running = experiments.filter((e) => e.status === 'Running').length;
    const drafts = experiments.filter((e) => e.status === 'Draft').length;
    return { total, completed, running, drafts };
  }, [experiments]);

  const filteredAndSorted = useMemo(() => {
    const needle = filters.search.trim().toLowerCase();

    const filtered = experiments.filter((exp) => {
      if (needle && !exp.name.toLowerCase().includes(needle)) return false;
      if (filters.status !== 'all' && exp.status !== filters.status) return false;
      if (filters.method !== 'all' && exp.method !== filters.method) return false;
      return true;
    });

    return [...filtered].sort((a, b) => {
      const dir = sortDirection === 'asc' ? 1 : -1;
      switch (sortKey) {
        case 'name':
          return a.name.localeCompare(b.name) * dir;
        case 'method':
          return (
            LEARNING_METHOD_MAP[a.method].name.localeCompare(
              LEARNING_METHOD_MAP[b.method].name,
            ) * dir
          );
        case 'model':
          return a.model.architecture.localeCompare(b.model.architecture) * dir;
        case 'tasks':
          return (
            (a.taskSequence.tasks.length - b.taskSequence.tasks.length) * dir
          );
        case 'status':
          return (STATUS_SORT_ORDER[a.status] - STATUS_SORT_ORDER[b.status]) * dir;
        case 'updatedAt':
        default:
          return (
            (new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()) *
            dir
          );
      }
    });
  }, [experiments, filters, sortKey, sortDirection]);

  const handleSort = (nextKey: ExperimentSortKey) => {
    if (nextKey === sortKey) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(nextKey);
      setSortDirection(nextKey === 'updatedAt' ? 'desc' : 'asc');
    }
  };

  const hasFilters =
    filters.search.trim().length > 0 ||
    filters.status !== 'all' ||
    filters.method !== 'all';

  return (
    <PageContainer>
      <PageHeader
        title="Experiments"
        breadcrumbs={[{ label: 'Workspace', to: '/' }, { label: 'Experiments' }]}
        badge={
          <Badge variant={isConnected ? 'success' : 'neutral'} dot>
            {isConnected ? 'Persisted' : 'Backend Offline'}
          </Badge>
        }
        description="Design, organize, and evaluate continual-learning experiments."
        actions={
          <Link
            to="/experiments/new"
            className={buttonClasses({ variant: 'primary' })}
          >
            <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            New Experiment
          </Link>
        }
      />

      <BackendSyncBanner
        loading={loading}
        error={error}
        sourceLabel="/api/v1/experiments"
        onRetry={() => void refreshExperiments()}
      />

      <div
        role="note"
        className="flex items-start gap-2.5 rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-surface/65 px-4 py-2.5 text-[12px] text-text-secondary sm:items-center"
      >
        <Info
          className="mt-0.5 h-4 w-4 shrink-0 text-accent-violet sm:mt-0"
          aria-hidden="true"
        />
        <span>
          CPU-safe PyTorch &amp; sequential continual-learning execution (Naive FT, ER, EWC, LwF, and experimental RAAMA) run via the backend research engine. Open audit defects (C1–C4) remain documented in Publication Audit.
        </span>
      </div>

      {/* Compact Summary Cards */}
      <section aria-label="Experiment summary">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <ExperimentSummaryCard
            label="Total Experiments"
            value={error ? '—' : summary.total}
            description="Persisted backend records"
            accent="violet"
            statusLabel={isConnected ? 'LIVE' : 'STANDBY'}
            statusVariant={isConnected ? 'success' : 'neutral'}
            icon={<FlaskConical className="h-3.5 w-3.5" />}
          />
          <ExperimentSummaryCard
            label="Completed"
            value={error ? '—' : summary.completed}
            description="Persisted status"
            accent="cyan"
            statusLabel={isConnected ? 'LIVE' : 'STANDBY'}
            statusVariant={isConnected ? 'success' : 'neutral'}
            icon={<CheckCircle2 className="h-3.5 w-3.5" />}
          />
          <ExperimentSummaryCard
            label="Running"
            value={error ? '—' : summary.running}
            description="Persisted status"
            accent="neutral"
            statusLabel={isConnected ? 'LIVE' : 'STANDBY'}
            statusVariant={isConnected ? 'violet' : 'neutral'}
            icon={<Activity className="h-3.5 w-3.5" />}
          />
          <ExperimentSummaryCard
            label="Drafts"
            value={error ? '—' : summary.drafts}
            description="Editable configurations"
            accent="neutral"
            statusLabel={isConnected ? 'LIVE' : 'STANDBY'}
            statusVariant={isConnected ? 'neutral' : 'neutral'}
            icon={<FileEdit className="h-3.5 w-3.5" />}
          />
        </div>
      </section>

      {/* Search & Filters */}
      <ExperimentFilters
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(DEFAULT_FILTERS)}
        totalCount={experiments.length}
        filteredCount={filteredAndSorted.length}
      />

      {/* Sortable Experiment Table */}
      <ExperimentTable
        experiments={filteredAndSorted}
        sortKey={sortKey}
        sortDirection={sortDirection}
        onSort={handleSort}
        hasFilters={hasFilters}
        onClearFilters={() => setFilters(DEFAULT_FILTERS)}
      />

      {/* Phase 3.1 Continual Learning Research Engine Architecture & Readiness */}
      <ResearchEnginePanel />
    </PageContainer>
  );
}
