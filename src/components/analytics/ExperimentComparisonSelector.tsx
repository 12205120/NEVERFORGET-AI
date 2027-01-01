import { Check, RotateCcw } from 'lucide-react';
import { LEARNING_METHOD_MAP, LEARNING_METHODS } from '@/data/experimentsData';
import { DEMO_ANALYTICS_BY_EXPERIMENT } from '@/data/analyticsData';
import { cn } from '@/lib/cn';
import { Badge, Button, Card, CardContent, CardHeader, Select } from '@/components/ui';
import type { ExperimentRecord } from '@/types';

export interface ExperimentComparisonSelectorProps {
  experiments: ExperimentRecord[];
  selectedIds: string[];
  methodFilter: string;
  modelFilter: string;
  sequenceFilter: string;
  statusFilter: string;
  onToggleExperiment: (id: string) => void;
  onFilterChange: (patch: {
    methodFilter?: string;
    modelFilter?: string;
    sequenceFilter?: string;
    statusFilter?: string;
  }) => void;
  onReset: () => void;
}

export function ExperimentComparisonSelector({
  experiments,
  selectedIds,
  methodFilter,
  modelFilter,
  sequenceFilter,
  statusFilter,
  onToggleExperiment,
  onFilterChange,
  onReset,
}: ExperimentComparisonSelectorProps) {
  const modelOptions = Array.from(
    new Set(experiments.map((e) => e.model.architecture)),
  ).sort();
  const sequenceOptions = Array.from(
    new Set(experiments.map((e) => e.dataset.name)),
  ).sort();

  const filtered = experiments.filter((e) => {
    if (methodFilter !== 'all' && e.method !== methodFilter) return false;
    if (modelFilter !== 'all' && e.model.architecture !== modelFilter) return false;
    if (sequenceFilter !== 'all' && e.dataset.name !== sequenceFilter) return false;
    if (statusFilter !== 'all' && e.status !== statusFilter) return false;
    return true;
  });

  return (
    <Card padded={false}>
      <CardHeader
        title="Experiment Selection & Comparison"
        description="Select experiments to compare. Draft or failed configurations honestly display metrics as unavailable."
        action={
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            onClick={onReset}
          >
            Reset Selection
          </Button>
        }
      />
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <Select
            aria-label="Filter by learning method"
            value={methodFilter}
            options={[
              { value: 'all', label: 'All methods' },
              ...LEARNING_METHODS.map((m) => ({ value: m.id, label: m.shortName })),
            ]}
            onChange={(e) => onFilterChange({ methodFilter: e.target.value })}
          />
          <Select
            aria-label="Filter by model"
            value={modelFilter}
            options={[
              { value: 'all', label: 'All models' },
              ...modelOptions.map((m) => ({ value: m, label: m })),
            ]}
            onChange={(e) => onFilterChange({ modelFilter: e.target.value })}
          />
          <Select
            aria-label="Filter by dataset / sequence"
            value={sequenceFilter}
            options={[
              { value: 'all', label: 'All sequences' },
              ...sequenceOptions.map((s) => ({ value: s, label: s })),
            ]}
            onChange={(e) => onFilterChange({ sequenceFilter: e.target.value })}
          />
          <Select
            aria-label="Filter by status"
            value={statusFilter}
            options={[
              { value: 'all', label: 'All statuses' },
              { value: 'Completed', label: 'Completed' },
              { value: 'Running', label: 'Running' },
              { value: 'Draft', label: 'Draft' },
              { value: 'Failed', label: 'Failed' },
            ]}
            onChange={(e) => onFilterChange({ statusFilter: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((exp) => {
            const isSelected = selectedIds.includes(exp.id);
            const hasDemoData = Boolean(DEMO_ANALYTICS_BY_EXPERIMENT[exp.id]);
            return (
              <button
                key={exp.id}
                type="button"
                onClick={() => onToggleExperiment(exp.id)}
                className={cn(
                  'flex cursor-pointer items-start justify-between gap-2 rounded-[var(--nf-radius-md)] border p-3 text-left transition-colors',
                  isSelected
                    ? 'border-accent-violet bg-accent-violet-soft/50'
                    : 'border-border-subtle bg-bg-canvas hover:border-border-strong',
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[10.5px] text-text-muted">
                      {exp.id}
                    </span>
                    <Badge
                      variant={hasDemoData ? 'cyan' : 'neutral'}
                      size="sm"
                    >
                      {hasDemoData ? 'Demo Matrix' : 'No Results'}
                    </Badge>
                  </div>
                  <p className="mt-1 truncate text-[12.5px] font-medium text-text-primary">
                    {exp.name}
                  </p>
                  <p className="truncate text-[11px] text-text-muted">
                    {exp.model.architecture} · {LEARNING_METHOD_MAP[exp.method].shortName}
                  </p>
                </div>
                <span
                  className={cn(
                    'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] border',
                    isSelected
                      ? 'border-accent-violet bg-accent-violet text-text-inverse'
                      : 'border-border-strong bg-bg-surface',
                  )}
                  aria-hidden="true"
                >
                  {isSelected && <Check className="h-3 w-3" />}
                </span>
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
