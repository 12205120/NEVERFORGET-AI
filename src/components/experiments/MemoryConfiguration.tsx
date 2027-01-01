import { Info } from 'lucide-react';
import { LEARNING_METHOD_MAP } from '@/data/experimentsData';
import { MEMORY_MECHANISM_MAP } from '@/data/memoryLabData';
import { useMemoryLab } from '@/context/MemoryLabContext';
import { Badge, Input, Select } from '@/components/ui';
import type {
  ExperimentMemoryConfig,
  LearningMethodId,
  MemoryUnit,
} from '@/types';

export interface MemoryConfigurationProps {
  value: ExperimentMemoryConfig;
  method: LearningMethodId;
  onChange: (next: ExperimentMemoryConfig) => void;
  errors?: {
    budget?: string;
    replayBufferCapacity?: string;
  };
}

const UNIT_OPTIONS = [
  { value: 'MB', label: 'MB (Megabytes)' },
  { value: 'GB', label: 'GB (Gigabytes)' },
];

export function MemoryConfiguration({
  value,
  method,
  onChange,
  errors,
}: MemoryConfigurationProps) {
  const { configs } = useMemoryLab();
  const methodMeta = LEARNING_METHOD_MAP[method];

  return (
    <div className="space-y-4">
      <Select
        label="Associate Saved Memory Lab Configuration (optional)"
        value={value.memoryConfigId ?? ''}
        options={[
          { value: '', label: 'Manual configuration (unlinked)' },
          ...configs.map((c) => ({
            value: c.id,
            label: `${c.id} · ${c.name} (${c.totalBudget} ${c.unit} · ${MEMORY_MECHANISM_MAP[c.strategy].shortName})`,
          })),
        ]}
        onChange={(e) => {
          const id = e.target.value;
          if (!id) {
            onChange({
              ...value,
              memoryConfigId: undefined,
              memoryStrategyName: undefined,
            });
            return;
          }
          const picked = configs.find((c) => c.id === id);
          if (!picked) return;
          onChange({
            ...value,
            memoryConfigId: picked.id,
            memoryStrategyName: MEMORY_MECHANISM_MAP[picked.strategy].shortName,
            budget: picked.totalBudget,
            unit: picked.unit,
            replayBufferCapacity: methodMeta.supportsReplayBuffer
              ? picked.replayBufferCapacity ?? value.replayBufferCapacity
              : undefined,
          });
        }}
        helperText="Optional link to a frontend Memory Lab config — no allocation executes."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          type="number"
          min={1}
          step="any"
          label="Memory Budget"
          value={value.budget || ''}
          error={errors?.budget}
          onChange={(e) => {
            const parsed = Number.parseFloat(e.target.value);
            onChange({
              ...value,
              budget: Number.isFinite(parsed) ? parsed : 0,
            });
          }}
          helperText="Upper budget stored as experiment metadata."
        />

        <Select
          label="Memory Unit"
          value={value.unit}
          options={UNIT_OPTIONS}
          onChange={(e) =>
            onChange({
              ...value,
              unit: e.target.value as MemoryUnit,
            })
          }
          helperText="Choose megabytes or gigabytes."
        />
      </div>

      {methodMeta.supportsReplayBuffer ? (
        <Input
          type="number"
          min={10}
          step={10}
          label="Replay Buffer Capacity (samples)"
          value={value.replayBufferCapacity ?? ''}
          error={errors?.replayBufferCapacity}
          onChange={(e) => {
            const parsed = Number.parseInt(e.target.value, 10);
            onChange({
              ...value,
              replayBufferCapacity: Number.isFinite(parsed) ? parsed : 0,
            });
          }}
          helperText="Applicable because Experience Replay is selected."
        />
      ) : (
        <div className="flex items-start gap-2.5 rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-canvas/70 px-3.5 py-3 text-[12px] text-text-secondary">
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-accent-cyan"
            aria-hidden="true"
          />
          <span>
            Replay buffer capacity is not applicable for{' '}
            <strong className="font-medium text-text-primary">
              {methodMeta.name}
            </strong>
            . Switch to Experience Replay in Step E to configure sample storage.
          </span>
        </div>
      )}

      {/* Configuration Summary Box */}
      <div className="rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-muted pb-2.5">
          <span className="text-[12px] font-semibold text-text-primary">
            Memory Configuration Summary
          </span>
          <Badge variant="neutral" size="sm">
            Config Only
          </Badge>
        </div>
        <dl className="mt-3 grid grid-cols-1 gap-3 text-[12.5px] sm:grid-cols-3">
          <div>
            <dt className="text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
              Method
            </dt>
            <dd className="mt-0.5 font-medium text-text-primary">
              {methodMeta.shortName}
            </dd>
          </div>
          <div>
            <dt className="text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
              Configured Budget
            </dt>
            <dd className="mt-0.5 font-mono tabular-nums text-accent-violet">
              {value.budget > 0 ? `${value.budget} ${value.unit}` : 'Unset'}
            </dd>
          </div>
          <div>
            <dt className="text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
              Buffer Capacity
            </dt>
            <dd className="mt-0.5 font-mono tabular-nums text-accent-cyan">
              {methodMeta.supportsReplayBuffer
                ? value.replayBufferCapacity && value.replayBufferCapacity > 0
                  ? `${value.replayBufferCapacity} samples`
                  : 'Unset'
                : 'N/A'}
            </dd>
          </div>
        </dl>
        <p className="mt-3 border-t border-border-muted pt-2.5 text-[11px] text-text-muted">
          No actual memory allocation or GPU buffer reservation occurs in Module 3.
        </p>
      </div>
    </div>
  );
}
