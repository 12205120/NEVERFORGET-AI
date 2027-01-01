import { useMemo, useState } from 'react';
import {
  Database,
  GitBranch,
  Info,
  LayoutGrid,
  Layers,
  List,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  LEARNING_SCENARIO_MAP,
  LEARNING_SCENARIOS,
  SEQUENCE_DATASETS,
} from '@/data/taskSequencesData';
import { useTaskSequences } from '@/context/TaskSequencesContext';
import { PageContainer, PageHeader } from '@/components/layout';
import {
  BackendSyncBanner,
  Badge,
  Button,
  buttonClasses,
  ConfirmationDialog,
  EmptyState,
  IconButton,
  SearchInput,
  Select,
  useToast,
} from '@/components/ui';
import {
  SequenceSummaryCard,
  SequentialTasksWorkbench,
  TaskSequenceCard,
  TaskSequenceTable,
} from '@/components/sequences';
import type {
  LearningScenarioType,
  SequenceDifficulty,
  SequenceFilterState,
  SequenceSortKey,
  SortDirection,
  TaskSequenceRecord,
} from '@/types';

const DEFAULT_FILTERS: SequenceFilterState = {
  search: '',
  scenario: 'all',
  difficulty: 'all',
  datasetId: 'all',
};

const DIFFICULTY_RANK: Record<SequenceDifficulty, number> = {
  Introductory: 1,
  Standard: 2,
  Advanced: 3,
};

export function TaskSequencesPage() {
  const {
    sequences,
    loading,
    error,
    isConnected,
    refreshSequences,
    duplicateSequence,
    deleteSequence,
  } = useTaskSequences();
  const { toast } = useToast();

  const [filters, setFilters] = useState<SequenceFilterState>(DEFAULT_FILTERS);
  const [sortKey, setSortKey] = useState<SequenceSortKey>('lastModified');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [deleteTarget, setDeleteTarget] = useState<TaskSequenceRecord | null>(
    null,
  );

  const stats = useMemo(() => {
    const totalSequences = sequences.length;
    const totalTasks = sequences.reduce((sum, s) => sum + s.tasks.length, 0);
    const avgTasks =
      totalSequences > 0 ? (totalTasks / totalSequences).toFixed(1) : '0.0';
    return {
      totalSequences,
      totalTasks,
      avgTasks,
      availableDatasets: SEQUENCE_DATASETS.length,
    };
  }, [sequences]);

  const filteredAndSorted = useMemo(() => {
    const needle = filters.search.trim().toLowerCase();
    const filtered = sequences.filter((seq) => {
      if (
        needle &&
        !seq.name.toLowerCase().includes(needle) &&
        !seq.description.toLowerCase().includes(needle)
      ) {
        return false;
      }
      if (filters.scenario !== 'all' && seq.scenario !== filters.scenario) {
        return false;
      }
      if (
        filters.difficulty !== 'all' &&
        seq.difficulty !== filters.difficulty
      ) {
        return false;
      }
      if (
        filters.datasetId !== 'all' &&
        seq.dataset.id !== filters.datasetId
      ) {
        return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      const dir = sortDirection === 'asc' ? 1 : -1;
      switch (sortKey) {
        case 'name':
          return a.name.localeCompare(b.name) * dir;
        case 'tasks':
          return (a.tasks.length - b.tasks.length) * dir;
        case 'dataset':
          return a.dataset.name.localeCompare(b.dataset.name) * dir;
        case 'scenario':
          return (
            LEARNING_SCENARIO_MAP[a.scenario].label.localeCompare(
              LEARNING_SCENARIO_MAP[b.scenario].label,
            ) * dir
          );
        case 'difficulty':
          return (
            (DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty]) *
            dir
          );
        case 'lastModified':
        default:
          return (
            (new Date(a.lastModified).getTime() -
              new Date(b.lastModified).getTime()) *
            dir
          );
      }
    });
  }, [sequences, filters, sortKey, sortDirection]);

  const handleSort = (nextKey: SequenceSortKey) => {
    if (nextKey === sortKey) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(nextKey);
      setSortDirection(nextKey === 'lastModified' ? 'desc' : 'asc');
    }
  };

  const handleDuplicate = async (id: string) => {
    try {
      const copy = await duplicateSequence(id);
      if (copy) {
        toast({
          variant: 'success',
          title: 'Sequence duplicated',
          description: `Created ${copy.name} in backend.`,
        });
      }
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Duplicate failed',
        description: err instanceof Error ? err.message : 'Unable to duplicate sequence.',
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const result = await deleteSequence(deleteTarget.id);
    if (result.ok) {
      toast({
        variant: 'success',
        title: 'Sequence deleted',
        description: `Removed ${deleteTarget.name} from backend.`,
      });
    } else {
      toast({
        variant: 'warning',
        title: 'Delete failed',
        description: result.reason,
      });
    }
    setDeleteTarget(null);
  };

  const hasFilters =
    filters.search.trim().length > 0 ||
    filters.scenario !== 'all' ||
    filters.difficulty !== 'all' ||
    filters.datasetId !== 'all';

  return (
    <PageContainer>
      <PageHeader
        title="Task Sequences"
        breadcrumbs={[{ label: 'Workspace', to: '/' }, { label: 'Task Sequences' }]}
        badge={
          <Badge variant={isConnected ? 'success' : 'neutral'} dot>
            {isConnected ? 'Persisted' : 'Backend Offline'}
          </Badge>
        }
        description="Design sequential learning scenarios and organize task progression."
        actions={
          <Link
            to="/task-sequences/new"
            className={buttonClasses({ variant: 'primary' })}
          >
            <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Create Task Sequence
          </Link>
        }
      />

      <BackendSyncBanner
        loading={loading}
        error={error}
        sourceLabel="/api/v1/task-sequences"
        onRetry={() => void refreshSequences()}
      />

      <div
        role="note"
        className="flex items-start gap-2.5 rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-surface/65 px-4 py-2.5 text-[12px] text-text-secondary sm:items-center"
      >
        <Info
          className="mt-0.5 h-4 w-4 shrink-0 text-accent-cyan sm:mt-0"
          aria-hidden="true"
        />
        <span>
          Task sequence definitions and task ordering are persisted via FastAPI. Dataset downloading and execution remain unimplemented.
        </span>
      </div>

      {/* Summary Cards */}
      <section aria-label="Task sequence summary">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SequenceSummaryCard
            label="Total Sequences"
            value={error ? '—' : stats.totalSequences}
            description="Persisted sequences"
            accent="violet"
            statusLabel={isConnected ? 'LIVE' : 'STANDBY'}
            statusVariant={isConnected ? 'success' : 'neutral'}
            icon={<GitBranch className="h-3.5 w-3.5" />}
          />
          <SequenceSummaryCard
            label="Total Tasks"
            value={error ? '—' : stats.totalTasks}
            description="Configured task stages"
            accent="cyan"
            statusLabel={isConnected ? 'LIVE' : 'STANDBY'}
            statusVariant={isConnected ? 'cyan' : 'neutral'}
            icon={<Layers className="h-3.5 w-3.5" />}
          />
          <SequenceSummaryCard
            label="Average Tasks per Sequence"
            value={error ? '—' : stats.avgTasks}
            description="Mean sequence depth"
            accent="neutral"
            statusLabel={isConnected ? 'LIVE' : 'STANDBY'}
            statusVariant="neutral"
            icon={<GitBranch className="h-3.5 w-3.5" />}
          />
          <SequenceSummaryCard
            label="Available Datasets"
            value={stats.availableDatasets}
            description="Reference metadata only"
            accent="neutral"
            statusLabel="CATALOG"
            statusVariant="neutral"
            icon={<Database className="h-3.5 w-3.5" />}
          />
        </div>
      </section>

      {/* Filters & View Switcher */}
      <div className="flex flex-col gap-3 rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface p-3.5">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <SearchInput
            value={filters.search}
            onChange={(e) =>
              setFilters({ ...filters, search: e.target.value })
            }
            onClear={() => setFilters({ ...filters, search: '' })}
            placeholder="Search sequence name…"
            aria-label="Search sequences"
          />

          <Select
            aria-label="Filter by learning scenario"
            value={filters.scenario}
            options={[
              { value: 'all', label: 'All scenarios' },
              ...LEARNING_SCENARIOS.map((s) => ({
                value: s.id,
                label: s.shortLabel,
              })),
            ]}
            onChange={(e) =>
              setFilters({
                ...filters,
                scenario: e.target.value as LearningScenarioType | 'all',
              })
            }
          />

          <Select
            aria-label="Filter by difficulty"
            value={filters.difficulty}
            options={[
              { value: 'all', label: 'All difficulties' },
              { value: 'Introductory', label: 'Introductory' },
              { value: 'Standard', label: 'Standard' },
              { value: 'Advanced', label: 'Advanced' },
            ]}
            onChange={(e) =>
              setFilters({
                ...filters,
                difficulty: e.target.value as SequenceDifficulty | 'all',
              })
            }
          />

          <Select
            aria-label="Filter by dataset"
            value={filters.datasetId}
            options={[
              { value: 'all', label: 'All datasets' },
              ...SEQUENCE_DATASETS.map((d) => ({
                value: d.id,
                label: d.name,
              })),
            ]}
            onChange={(e) =>
              setFilters({ ...filters, datasetId: e.target.value })
            }
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-muted pt-2.5">
          <div className="flex items-center gap-3">
            <span className="font-mono text-[11.5px] tabular-nums text-text-muted">
              {filteredAndSorted.length} / {sequences.length} shown
            </span>
            {hasFilters && (
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                onClick={() => setFilters(DEFAULT_FILTERS)}
              >
                Reset filters
              </Button>
            )}
          </div>

          <div className="flex items-center gap-1 rounded-[var(--nf-radius-sm)] border border-border-subtle bg-bg-canvas p-0.5">
            <IconButton
              label="Table view"
              variant={viewMode === 'table' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('table')}
            >
              <List className="h-3.5 w-3.5" />
            </IconButton>
            <IconButton
              label="Card view"
              variant={viewMode === 'cards' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('cards')}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </IconButton>
          </div>
        </div>
      </div>

      {/* Sequence Library */}
      {viewMode === 'table' ? (
        <TaskSequenceTable
          sequences={filteredAndSorted}
          sortKey={sortKey}
          sortDirection={sortDirection}
          onSort={handleSort}
          onDuplicate={handleDuplicate}
          onDeleteRequest={setDeleteTarget}
          hasFilters={hasFilters}
          onClearFilters={() => setFilters(DEFAULT_FILTERS)}
        />
      ) : filteredAndSorted.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredAndSorted.map((seq) => (
            <TaskSequenceCard
              key={seq.id}
              sequence={seq}
              onDuplicate={handleDuplicate}
              onDeleteRequest={setDeleteTarget}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface">
          <EmptyState
            icon={<GitBranch className="h-5 w-5" />}
            title="No task sequences match your filters"
            description="Adjust your search query or reset filters to view the sequence library."
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setFilters(DEFAULT_FILTERS)}
              >
                Clear Filters
              </Button>
            }
          />
        </div>
      )}

      {/* Phase 3.2 Formal Sequential Tasks & Sequence Validation Workbench */}
      <SequentialTasksWorkbench />

      {/* Safe Delete Confirmation Dialog */}
      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          if (deleteTarget.referencedExperimentIds.length > 0) {
            handleDuplicate(deleteTarget.id);
            setDeleteTarget(null);
            return;
          }
          handleConfirmDelete();
        }}
        title={
          deleteTarget && deleteTarget.referencedExperimentIds.length > 0
            ? 'Sequence Referenced by Experiments'
            : 'Delete Task Sequence'
        }
        description={
          deleteTarget
            ? deleteTarget.referencedExperimentIds.length > 0
              ? `"${deleteTarget.name}" (${deleteTarget.id}) is linked to existing experiment records and cannot be silently deleted.`
              : `Are you sure you want to delete "${deleteTarget.name}" (${deleteTarget.id}) from frontend state? This action cannot be undone.`
            : ''
        }
        warningText={
          deleteTarget && deleteTarget.referencedExperimentIds.length > 0
            ? `Referenced by: ${deleteTarget.referencedExperimentIds.join(', ')}. To customize without invalidating linked experiments, create a duplicate copy instead.`
            : undefined
        }
        confirmLabel={
          deleteTarget && deleteTarget.referencedExperimentIds.length > 0
            ? 'Duplicate Instead'
            : 'Delete Sequence'
        }
        danger={
          !(deleteTarget && deleteTarget.referencedExperimentIds.length > 0)
        }
      />
    </PageContainer>
  );
}
