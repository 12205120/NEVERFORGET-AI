import { RotateCcw } from 'lucide-react';
import { LEARNING_METHODS } from '@/data/experimentsData';
import { Button, SearchInput, Select } from '@/components/ui';
import type {
  ExperimentFilterState,
  ExperimentStatus,
  LearningMethodId,
} from '@/types';

export interface ExperimentFiltersProps {
  filters: ExperimentFilterState;
  onChange: (next: ExperimentFilterState) => void;
  onReset: () => void;
  totalCount: number;
  filteredCount: number;
}

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'Draft', label: 'Draft' },
  { value: 'Running', label: 'Running' },
  { value: 'Completed', label: 'Completed' },
  { value: 'Failed', label: 'Failed' },
];

const METHOD_OPTIONS = [
  { value: 'all', label: 'All methods' },
  ...LEARNING_METHODS.map((m) => ({ value: m.id, label: m.name })),
];

export function ExperimentFilters({
  filters,
  onChange,
  onReset,
  totalCount,
  filteredCount,
}: ExperimentFiltersProps) {
  const hasActiveFilter =
    filters.search.trim().length > 0 ||
    filters.status !== 'all' ||
    filters.method !== 'all';

  return (
    <div className="flex flex-col gap-3 rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface p-3.5 lg:flex-row lg:items-center lg:justify-between">
      <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-3">
        <SearchInput
          value={filters.search}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
          onClear={() => onChange({ ...filters, search: '' })}
          placeholder="Search experiment name…"
          aria-label="Search experiments by name"
        />

        <Select
          aria-label="Filter by status"
          value={filters.status}
          options={STATUS_OPTIONS}
          onChange={(e) =>
            onChange({
              ...filters,
              status: e.target.value as ExperimentStatus | 'all',
            })
          }
        />

        <Select
          aria-label="Filter by learning method"
          value={filters.method}
          options={METHOD_OPTIONS}
          onChange={(e) =>
            onChange({
              ...filters,
              method: e.target.value as LearningMethodId | 'all',
            })
          }
        />
      </div>

      <div className="flex shrink-0 items-center justify-between gap-3 lg:justify-end">
        <span className="font-mono text-[11.5px] tabular-nums text-text-muted">
          {filteredCount} / {totalCount} shown
        </span>
        {hasActiveFilter && (
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            onClick={onReset}
          >
            Reset
          </Button>
        )}
      </div>
    </div>
  );
}
