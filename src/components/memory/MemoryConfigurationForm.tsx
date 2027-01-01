import { useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import {
  ALLOCATION_PREFERENCE_PRESETS,
  MEMORY_MECHANISM_MAP,
} from '@/data/memoryLabData';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  Input,
  Select,
  Textarea,
} from '@/components/ui';
import type {
  AllocationPreferenceId,
  MemoryBudgetUnit,
  MemoryConfigurationDraft,
} from '@/types';
import { MemoryStrategySelector } from './MemoryStrategySelector';

export interface MemoryConfigurationFormProps {
  draft: MemoryConfigurationDraft;
  editingId?: string;
  onChange: (next: MemoryConfigurationDraft) => void;
  onSave: () => void;
  onReset: () => void;
}

export function MemoryConfigurationForm({
  draft,
  editingId,
  onChange,
  onSave,
  onReset,
}: MemoryConfigurationFormProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const mechanism = MEMORY_MECHANISM_MAP[draft.strategy];

  const proportionSum =
    draft.proportions.recentExperiences +
    draft.proportions.importantExperiences +
    draft.proportions.longTermKnowledge +
    draft.proportions.reservedCapacity;

  const validateAndSave = () => {
    const nextErrors: Record<string, string> = {};
    if (draft.name.trim().length < 3) {
      nextErrors.name = 'Configuration name is required (min 3 characters).';
    }
    if (!Number.isFinite(draft.totalBudget) || draft.totalBudget <= 0) {
      nextErrors.totalBudget = 'Total budget must be greater than 0.';
    }
    if (!Number.isFinite(draft.maxCapacity) || draft.maxCapacity <= 0) {
      nextErrors.maxCapacity = 'Maximum capacity must be greater than 0.';
    } else if (draft.totalBudget > draft.maxCapacity) {
      nextErrors.totalBudget = 'Budget cannot exceed maximum capacity.';
    }
    if (proportionSum !== 100) {
      nextErrors.proportions = `Allocation proportions must total 100% (currently ${proportionSum}%).`;
    }
    if (
      mechanism.fields.replayBufferCapacity &&
      (!draft.replayBufferCapacity || draft.replayBufferCapacity <= 0)
    ) {
      nextErrors.replayBufferCapacity = 'Enter a positive replay buffer capacity.';
    }
    if (
      mechanism.fields.storedSamples &&
      (!draft.storedSamples || draft.storedSamples <= 0)
    ) {
      nextErrors.storedSamples = 'Enter a positive stored samples count.';
    }
    if (
      mechanism.fields.importanceThreshold &&
      (draft.importanceThreshold === undefined ||
        draft.importanceThreshold < 0 ||
        draft.importanceThreshold > 1)
    ) {
      nextErrors.importanceThreshold = 'Threshold must be between 0.0 and 1.0.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    onSave();
  };

  const applyPreferencePreset = (prefId: AllocationPreferenceId) => {
    onChange({
      ...draft,
      allocationPreference: prefId,
      proportions: { ...ALLOCATION_PREFERENCE_PRESETS[prefId].proportions },
    });
    if (errors.proportions) setErrors({ ...errors, proportions: '' });
  };

  return (
    <Card padded={false}>
      <CardHeader
        title={
          editingId
            ? `Edit Configuration · ${editingId}`
            : 'Memory Configuration Builder'
        }
        description="Saved configurations are frontend metadata only — distinct from executed memory algorithms."
        action={
          <Badge variant={editingId ? 'cyan' : 'violet'} size="sm">
            {editingId ? 'Editing' : 'Config Only'}
          </Badge>
        }
      />

      <CardContent className="space-y-5">
        <div className="space-y-3">
          <Input
            label="Configuration Name *"
            placeholder="e.g. Constrained Importance Buffer"
            value={draft.name}
            error={errors.name}
            onChange={(e) => {
              onChange({ ...draft, name: e.target.value });
              if (errors.name) setErrors({ ...errors, name: '' });
            }}
          />
          <Textarea
            label="Description"
            placeholder="Document the intent of this memory configuration…"
            value={draft.description}
            onChange={(e) => onChange({ ...draft, description: e.target.value })}
            className="min-h-[68px]"
          />
        </div>

        {/* Strategy */}
        <div className="space-y-2 border-t border-border-muted pt-4">
          <p className="text-[12px] font-semibold text-text-primary">
            Memory Strategy
          </p>
          <MemoryStrategySelector
            value={draft.strategy}
            onChange={(strategy) => {
              const nextMech = MEMORY_MECHANISM_MAP[strategy];
              onChange({
                ...draft,
                strategy,
                replayBufferCapacity: nextMech.fields.replayBufferCapacity
                  ? draft.replayBufferCapacity ?? 2000
                  : undefined,
                storedSamples: nextMech.fields.storedSamples
                  ? draft.storedSamples ?? 1000
                  : undefined,
                importanceThreshold: nextMech.fields.importanceThreshold
                  ? draft.importanceThreshold ?? 0.6
                  : undefined,
                retentionPreference: nextMech.fields.retentionPreference
                  ? draft.retentionPreference ?? 75
                  : undefined,
              });
              setErrors({});
            }}
          />
        </div>

        {/* Budget */}
        <div className="grid grid-cols-1 gap-4 border-t border-border-muted pt-4 sm:grid-cols-3">
          <Input
            type="number"
            min={1}
            step="any"
            label="Total Memory Budget *"
            value={draft.totalBudget || ''}
            error={errors.totalBudget}
            onChange={(e) => {
              const val = Number.parseFloat(e.target.value);
              onChange({ ...draft, totalBudget: Number.isFinite(val) ? val : 0 });
              if (errors.totalBudget) setErrors({ ...errors, totalBudget: '' });
            }}
          />
          <Input
            type="number"
            min={1}
            step="any"
            label="Maximum Capacity *"
            value={draft.maxCapacity || ''}
            error={errors.maxCapacity}
            onChange={(e) => {
              const val = Number.parseFloat(e.target.value);
              onChange({ ...draft, maxCapacity: Number.isFinite(val) ? val : 0 });
              if (errors.maxCapacity) setErrors({ ...errors, maxCapacity: '' });
            }}
          />
          <Select
            label="Memory Unit"
            value={draft.unit}
            options={[
              { value: 'MB', label: 'MB (Megabytes)' },
              { value: 'GB', label: 'GB (Gigabytes)' },
            ]}
            onChange={(e) =>
              onChange({ ...draft, unit: e.target.value as MemoryBudgetUnit })
            }
          />
        </div>

        {/* Allocation Preferences & Proportions */}
        <div className="space-y-3 border-t border-border-muted pt-4">
          <Select
            label="Allocation Preference Preset"
            value={draft.allocationPreference}
            options={Object.entries(ALLOCATION_PREFERENCE_PRESETS).map(
              ([id, meta]) => ({ value: id, label: meta.label }),
            )}
            onChange={(e) =>
              applyPreferencePreset(e.target.value as AllocationPreferenceId)
            }
            helperText={
              ALLOCATION_PREFERENCE_PRESETS[draft.allocationPreference].description
            }
          />

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Input
              type="number"
              min={0}
              max={100}
              label="Recent (%)"
              value={draft.proportions.recentExperiences}
              onChange={(e) => {
                const v = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                onChange({
                  ...draft,
                  proportions: { ...draft.proportions, recentExperiences: v },
                });
              }}
            />
            <Input
              type="number"
              min={0}
              max={100}
              label="Important (%)"
              value={draft.proportions.importantExperiences}
              onChange={(e) => {
                const v = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                onChange({
                  ...draft,
                  proportions: { ...draft.proportions, importantExperiences: v },
                });
              }}
            />
            <Input
              type="number"
              min={0}
              max={100}
              label="Long-Term (%)"
              value={draft.proportions.longTermKnowledge}
              onChange={(e) => {
                const v = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                onChange({
                  ...draft,
                  proportions: { ...draft.proportions, longTermKnowledge: v },
                });
              }}
            />
            <Input
              type="number"
              min={0}
              max={100}
              label="Reserved (%)"
              value={draft.proportions.reservedCapacity}
              onChange={(e) => {
                const v = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                onChange({
                  ...draft,
                  proportions: { ...draft.proportions, reservedCapacity: v },
                });
              }}
            />
          </div>
          {errors.proportions && (
            <p className="text-[11.5px] text-status-error">{errors.proportions}</p>
          )}
        </div>

        {/* Conditional Strategy-Specific Parameters */}
        <div className="space-y-3 border-t border-border-muted pt-4">
          <p className="text-[12px] font-semibold text-text-primary">
            Strategy-Specific Parameters ({mechanism.shortName})
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {mechanism.fields.replayBufferCapacity && (
              <Input
                type="number"
                min={1}
                label="Replay Buffer Capacity (samples) *"
                value={draft.replayBufferCapacity ?? ''}
                error={errors.replayBufferCapacity}
                onChange={(e) => {
                  const v = Number.parseInt(e.target.value, 10);
                  onChange({
                    ...draft,
                    replayBufferCapacity: Number.isFinite(v) ? v : 0,
                  });
                }}
              />
            )}
            {mechanism.fields.storedSamples && (
              <Input
                type="number"
                min={1}
                label="Number of Stored Samples *"
                value={draft.storedSamples ?? ''}
                error={errors.storedSamples}
                onChange={(e) => {
                  const v = Number.parseInt(e.target.value, 10);
                  onChange({
                    ...draft,
                    storedSamples: Number.isFinite(v) ? v : 0,
                  });
                }}
              />
            )}
            {mechanism.fields.importanceThreshold && (
              <Input
                type="number"
                min={0}
                max={1}
                step={0.05}
                label="Importance Threshold (0.0 – 1.0) *"
                value={draft.importanceThreshold ?? ''}
                error={errors.importanceThreshold}
                onChange={(e) => {
                  const v = Number.parseFloat(e.target.value);
                  onChange({
                    ...draft,
                    importanceThreshold: Number.isFinite(v) ? v : 0,
                  });
                }}
              />
            )}
            {mechanism.fields.retentionPreference && (
              <Input
                type="number"
                min={0}
                max={100}
                label="Retention Preference (%)"
                value={draft.retentionPreference ?? ''}
                onChange={(e) => {
                  const v = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                  onChange({ ...draft, retentionPreference: v });
                }}
              />
            )}
          </div>
        </div>
      </CardContent>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-bg-sidebar/55 px-5 py-3.5">
        <Button
          variant="ghost"
          leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
          onClick={() => {
            setErrors({});
            onReset();
          }}
        >
          Reset
        </Button>
        <Button
          variant="primary"
          leftIcon={<Save className="h-3.5 w-3.5" />}
          onClick={validateAndSave}
        >
          {editingId ? 'Save Changes' : 'Save Configuration'}
        </Button>
      </div>
    </Card>
  );
}
