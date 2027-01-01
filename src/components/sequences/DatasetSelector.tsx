import { Database, Info } from 'lucide-react';
import { SEQUENCE_DATASETS } from '@/data/taskSequencesData';
import { Badge, Select } from '@/components/ui';
import type { SequenceDatasetOption } from '@/types';

export interface DatasetSelectorProps {
  value: SequenceDatasetOption;
  onChange: (dataset: SequenceDatasetOption) => void;
}

export function DatasetSelector({ value, onChange }: DatasetSelectorProps) {
  return (
    <div className="space-y-4">
      <Select
        label="Illustrative Dataset"
        value={value.id}
        options={SEQUENCE_DATASETS.map((d) => ({
          value: d.id,
          label: `${d.name} · ${d.category} (${d.totalClasses} classes)`,
        }))}
        onChange={(e) => {
          const found = SEQUENCE_DATASETS.find((d) => d.id === e.target.value);
          if (found) onChange(found);
        }}
        helperText="Catalog reference only — no datasets are downloaded or preprocessed."
      />

      <div className="rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas/80 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--nf-radius-sm)] border border-accent-cyan-border bg-accent-cyan-soft text-accent-cyan">
              <Database className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h4 className="text-[13.5px] font-semibold text-text-primary">
                {value.name}
              </h4>
              <p className="text-[11.5px] text-text-muted">{value.category}</p>
            </div>
          </div>
          <Badge variant="warning" size="sm" dot>
            {value.availability}
          </Badge>
        </div>

        <p className="mt-3 text-[12.5px] leading-[1.5] text-text-secondary">
          {value.description}
        </p>

        <div className="mt-3 grid grid-cols-1 gap-3 border-t border-border-muted pt-3 text-[12px] sm:grid-cols-2">
          <div>
            <span className="text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
              Total Classes / Categories
            </span>
            <p className="mt-0.5 font-mono tabular-nums text-text-primary">
              {value.totalClasses}
            </p>
          </div>
          <div>
            <span className="text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
              Suggested Split Labels
            </span>
            <p className="mt-0.5 truncate text-text-secondary">
              {value.suggestedClasses.slice(0, 4).join(', ')}
              {value.suggestedClasses.length > 4 ? '…' : ''}
            </p>
          </div>
        </div>

        <p className="mt-3 flex items-center gap-1.5 text-[11px] text-text-muted">
          <Info className="h-3.5 w-3.5 shrink-0 text-accent-cyan" aria-hidden="true" />
          <span>Dataset downloading and ingestion are not implemented in Module 4.</span>
        </p>
      </div>
    </div>
  );
}
