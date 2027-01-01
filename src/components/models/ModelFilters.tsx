import { LayoutGrid, List, RotateCcw } from 'lucide-react';
import { MODEL_FAMILIES } from '@/data/modelsData';
import { Button, IconButton, SearchInput, Select } from '@/components/ui';
import type {
  ModelAvailability,
  ModelFamily,
  ModelFilterState,
  ModelModality,
  ModelSortKey,
} from '@/types';

export interface ModelFiltersProps {
  filters: ModelFilterState;
  architectureOptions: string[];
  sortKey: ModelSortKey;
  onSortChange: (next: ModelSortKey) => void;
  onChange: (next: ModelFilterState) => void;
  onReset: () => void;
  viewMode: 'grid' | 'list';
  onViewModeChange: (mode: 'grid' | 'list') => void;
  totalCount: number;
  filteredCount: number;
}

export function ModelFilters({
  filters,
  architectureOptions,
  sortKey,
  onSortChange,
  onChange,
  onReset,
  viewMode,
  onViewModeChange,
  totalCount,
  filteredCount,
}: ModelFiltersProps) {
  const hasActiveFilter =
    filters.search.trim().length > 0 ||
    filters.family !== 'all' ||
    filters.architectureType !== 'all' ||
    filters.modality !== 'all' ||
    filters.availability !== 'all';

  return (
    <div className="flex flex-col gap-3 rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface p-3.5">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        <SearchInput
          value={filters.search}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
          onClear={() => onChange({ ...filters, search: '' })}
          placeholder="Search model name or ID…"
          aria-label="Search models"
        />

        <Select
          aria-label="Filter by model family"
          value={filters.family}
          options={[
            { value: 'all', label: 'All families' },
            ...MODEL_FAMILIES.map((f) => ({ value: f, label: f })),
          ]}
          onChange={(e) =>
            onChange({ ...filters, family: e.target.value as ModelFamily | 'all' })
          }
        />

        <Select
          aria-label="Filter by architecture type"
          value={filters.architectureType}
          options={[
            { value: 'all', label: 'All architectures' },
            ...architectureOptions.map((a) => ({ value: a, label: a })),
          ]}
          onChange={(e) =>
            onChange({ ...filters, architectureType: e.target.value })
          }
        />

        <Select
          aria-label="Filter by modality"
          value={filters.modality}
          options={[
            { value: 'all', label: 'All modalities' },
            { value: 'Vision', label: 'Vision' },
            { value: 'Language', label: 'Language' },
            { value: 'Multimodal', label: 'Multimodal' },
          ]}
          onChange={(e) =>
            onChange({
              ...filters,
              modality: e.target.value as ModelModality | 'all',
            })
          }
        />

        <Select
          aria-label="Filter by availability"
          value={filters.availability}
          options={[
            { value: 'all', label: 'All sources' },
            { value: 'Catalog Metadata', label: 'Catalog Metadata' },
            { value: 'Custom Configuration', label: 'Custom Config' },
          ]}
          onChange={(e) =>
            onChange({
              ...filters,
              availability: e.target.value as ModelAvailability | 'all',
            })
          }
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-muted pt-2.5">
        <div className="flex flex-wrap items-center gap-3">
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

        <div className="flex items-center gap-2">
          <Select
            aria-label="Sort models"
            value={sortKey}
            options={[
              { value: 'name', label: 'Sort: Name' },
              { value: 'family', label: 'Sort: Family' },
              { value: 'parameters', label: 'Sort: Params (est.)' },
              { value: 'modality', label: 'Sort: Modality' },
              { value: 'availability', label: 'Sort: Source' },
            ]}
            onChange={(e) => onSortChange(e.target.value as ModelSortKey)}
            className="h-8 w-[164px] text-[12px]"
          />

          <div className="flex items-center gap-1 rounded-[var(--nf-radius-sm)] border border-border-subtle bg-bg-canvas p-0.5">
            <IconButton
              label="Grid view"
              variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => onViewModeChange('grid')}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </IconButton>
            <IconButton
              label="List view"
              variant={viewMode === 'list' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => onViewModeChange('list')}
            >
              <List className="h-3.5 w-3.5" />
            </IconButton>
          </div>
        </div>
      </div>
    </div>
  );
}
