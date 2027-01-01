import { useMemo, useState } from 'react';
import {
  Cpu,
  FlaskConical,
  GitCompare,
  Info,
  Layers,
  Plus,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { MODEL_FAMILIES, MODELS_CATALOG_NOTICE } from '@/data/modelsData';
import { useModels } from '@/context/ModelsContext';
import { useExperiments } from '@/context/ExperimentsContext';
import { PageContainer, PageHeader } from '@/components/layout';
import {
  BackendSyncBanner,
  Badge,
  Button,
  buttonClasses,
  ConfirmationDialog,
  useToast,
} from '@/components/ui';
import {
  ModelCard,
  ModelEmptyState,
  ModelFilters,
  ModelSummaryCard,
  ModelTable,
} from '@/components/models';
import type { ModelFilterState, ModelRecord, ModelSortKey } from '@/types';

const DEFAULT_FILTERS: ModelFilterState = {
  search: '',
  family: 'all',
  architectureType: 'all',
  modality: 'all',
  availability: 'all',
};

export function ModelsPage() {
  const {
    models,
    persistedModels,
    loading,
    error,
    isConnected,
    refreshModels,
    compareIds,
    toggleCompare,
    clearCompare,
    deleteCustomModel,
  } = useModels();
  const { experiments } = useExperiments();
  const { toast } = useToast();

  const [filters, setFilters] = useState<ModelFilterState>(DEFAULT_FILTERS);
  const [sortKey, setSortKey] = useState<ModelSortKey>('name');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [deleteTarget, setDeleteTarget] = useState<ModelRecord | null>(null);

  const architectureOptions = useMemo(
    () => Array.from(new Set(models.map((m) => m.architectureType))).sort(),
    [models],
  );

  // Real cross-reference against live ExperimentsContext state
  const usedInExperimentsCount = useMemo(() => {
    const referencedArchs = new Set(
      experiments.map((exp) => exp.model.architecture.toLowerCase()),
    );
    const referencedIds = new Set(
      experiments.map((exp) => exp.model.identifier.toLowerCase()),
    );
    return models.filter(
      (m) =>
        referencedArchs.has(m.name.toLowerCase()) ||
        referencedIds.has(m.id.toLowerCase()),
    ).length;
  }, [models, experiments]);

  const filteredAndSorted = useMemo(() => {
    const needle = filters.search.trim().toLowerCase();
    const filtered = models.filter((m) => {
      if (
        needle &&
        !m.name.toLowerCase().includes(needle) &&
        !m.id.toLowerCase().includes(needle) &&
        !m.description.toLowerCase().includes(needle)
      ) {
        return false;
      }
      if (filters.family !== 'all' && m.family !== filters.family) return false;
      if (
        filters.architectureType !== 'all' &&
        m.architectureType !== filters.architectureType
      ) {
        return false;
      }
      if (filters.modality !== 'all' && m.modality !== filters.modality) {
        return false;
      }
      if (
        filters.availability !== 'all' &&
        m.availability !== filters.availability
      ) {
        return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      switch (sortKey) {
        case 'family':
          return a.family.localeCompare(b.family) || a.name.localeCompare(b.name);
        case 'parameters':
          return a.parameterCountNumeric - b.parameterCountNumeric;
        case 'modality':
          return a.modality.localeCompare(b.modality) || a.name.localeCompare(b.name);
        case 'availability':
          return a.availability.localeCompare(b.availability);
        case 'name':
        default:
          return a.name.localeCompare(b.name);
      }
    });
  }, [models, filters, sortKey]);

  const hasFilters =
    filters.search.trim().length > 0 ||
    filters.family !== 'all' ||
    filters.architectureType !== 'all' ||
    filters.modality !== 'all' ||
    filters.availability !== 'all';

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const res = await deleteCustomModel(deleteTarget.id);
    if (res.ok) {
      toast({
        variant: 'success',
        title: 'Model configuration deleted',
        description: `Deleted ${deleteTarget.name} from backend.`,
      });
    } else {
      toast({
        variant: 'warning',
        title: 'Cannot delete model',
        description: res.reason,
      });
    }
    setDeleteTarget(null);
  };

  return (
    <PageContainer>
      <PageHeader
        title="Models"
        breadcrumbs={[{ label: 'Intelligence', to: '/' }, { label: 'Models' }]}
        badge={
          <Badge variant={isConnected ? 'success' : 'neutral'} dot>
            {isConnected ? `${persistedModels.length} Saved + Catalog` : 'Catalog Only'}
          </Badge>
        }
        description="Explore and manage model architectures for continual-learning research."
        actions={
          <>
            <Link
              to="/models/compare"
              className={buttonClasses({ variant: 'secondary' })}
            >
              <GitCompare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Compare ({compareIds.length})
            </Link>
            <Link
              to="/models/new"
              className={buttonClasses({ variant: 'primary' })}
            >
              <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Add Model
            </Link>
          </>
        }
      />

      <BackendSyncBanner
        loading={loading}
        error={error}
        sourceLabel="/api/v1/model-configurations"
        onRetry={() => void refreshModels()}
      />

      <div
        role="note"
        className="flex items-start gap-2.5 rounded-[var(--nf-radius-md)] border border-accent-violet-border/60 bg-accent-violet-soft/55 px-4 py-2.5 text-[12px] text-text-secondary sm:items-center"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-violet sm:mt-0" aria-hidden="true" />
        <span>
          {MODELS_CATALOG_NOTICE} Saved custom configurations are metadata records stored via FastAPI — no model weights are instantiated, trained, or executed.
        </span>
      </div>

      {/* Summary Cards */}
      <section aria-label="Models summary">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <ModelSummaryCard
            label="Total Models"
            value={models.length}
            description="Catalog & custom configs"
            accent="violet"
            statusLabel="DEMO DATA"
            statusVariant="violet"
            icon={<Layers className="h-3.5 w-3.5" />}
          />
          <ModelSummaryCard
            label="Model Families"
            value={MODEL_FAMILIES.length}
            description="CNN, ViT, NLP, Lightweight"
            accent="cyan"
            statusLabel="DEMO DATA"
            statusVariant="cyan"
            icon={<Cpu className="h-3.5 w-3.5" />}
          />
          <ModelSummaryCard
            label="Available Configurations"
            value={models.length}
            description="Metadata definitions only"
            accent="neutral"
            statusLabel="DEMO DATA"
            statusVariant="neutral"
            icon={<Sparkles className="h-3.5 w-3.5" />}
          />
          <ModelSummaryCard
            label="Models Used in Experiments"
            value={usedInExperimentsCount}
            description="Matched in Experiments"
            accent="neutral"
            statusLabel="DEMO DATA"
            statusVariant="success"
            icon={<FlaskConical className="h-3.5 w-3.5" />}
          />
        </div>
      </section>

      {/* Compare Bar */}
      {compareIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--nf-radius-md)] border border-accent-cyan-border/60 bg-accent-cyan-soft/40 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
            <GitCompare className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
            <span className="font-medium text-text-primary">
              {compareIds.length} {compareIds.length === 1 ? 'model' : 'models'} selected for comparison
            </span>
            <span className="hidden text-text-muted sm:inline">
              (up to 4 models)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={clearCompare}>
              Clear
            </Button>
            <Link
              to="/models/compare"
              className={buttonClasses({ variant: 'primary', size: 'sm' })}
            >
              Open Comparison
            </Link>
          </div>
        </div>
      )}

      {/* Filters */}
      <ModelFilters
        filters={filters}
        architectureOptions={architectureOptions}
        sortKey={sortKey}
        onSortChange={setSortKey}
        onChange={setFilters}
        onReset={() => setFilters(DEFAULT_FILTERS)}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        totalCount={models.length}
        filteredCount={filteredAndSorted.length}
      />

      {/* Library Grid or Table */}
      {filteredAndSorted.length === 0 ? (
        <ModelEmptyState
          hasFilters={hasFilters}
          onResetFilters={() => setFilters(DEFAULT_FILTERS)}
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredAndSorted.map((model) => (
            <ModelCard
              key={model.id}
              model={model}
              isSelectedForCompare={compareIds.includes(model.id)}
              onToggleCompare={toggleCompare}
              onDeleteRequest={setDeleteTarget}
            />
          ))}
        </div>
      ) : (
        <ModelTable
          models={filteredAndSorted}
          compareIds={compareIds}
          onToggleCompare={toggleCompare}
          onDeleteRequest={setDeleteTarget}
        />
      )}

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Custom Model Configuration"
        description={
          deleteTarget
            ? `Remove "${deleteTarget.name}" (${deleteTarget.id}) from frontend state? Built-in catalog models are never affected.`
            : ''
        }
        confirmLabel="Delete Configuration"
        danger
      />
    </PageContainer>
  );
}
