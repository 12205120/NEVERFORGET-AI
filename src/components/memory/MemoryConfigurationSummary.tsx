import {
  ALLOCATION_PREFERENCE_PRESETS,
  MEMORY_MECHANISM_MAP,
} from '@/data/memoryLabData';
import { Badge } from '@/components/ui';
import type { MemoryConfigurationRecord } from '@/types';

export interface MemoryConfigurationSummaryProps {
  config: MemoryConfigurationRecord;
}

export function MemoryConfigurationSummary({
  config,
}: MemoryConfigurationSummaryProps) {
  const mechanism = MEMORY_MECHANISM_MAP[config.strategy];
  const pref = ALLOCATION_PREFERENCE_PRESETS[config.allocationPreference];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="violet" size="sm">
          {mechanism.shortName}
        </Badge>
        <Badge variant={config.isDemo ? 'neutral' : 'cyan'} size="sm">
          {config.isDemo ? 'DEMO CONFIG' : 'Saved Config'}
        </Badge>
      </div>

      <p className="text-[13px] leading-[1.5] text-text-secondary">
        {config.description}
      </p>

      <dl className="grid grid-cols-2 gap-3 rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-canvas p-3.5 text-[12.5px]">
        <div>
          <dt className="text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
            Budget / Max Cap
          </dt>
          <dd className="mt-0.5 font-mono tabular-nums text-text-primary">
            {config.totalBudget} / {config.maxCapacity} {config.unit}
          </dd>
        </div>
        <div>
          <dt className="text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
            Allocation Preference
          </dt>
          <dd className="mt-0.5 text-text-primary">{pref.label}</dd>
        </div>
        {mechanism.fields.replayBufferCapacity && (
          <div>
            <dt className="text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
              Replay Buffer
            </dt>
            <dd className="mt-0.5 font-mono tabular-nums text-accent-cyan">
              {config.replayBufferCapacity ?? '—'} samples
            </dd>
          </div>
        )}
        {mechanism.fields.storedSamples && (
          <div>
            <dt className="text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
              Stored Samples
            </dt>
            <dd className="mt-0.5 font-mono tabular-nums text-accent-cyan">
              {config.storedSamples ?? '—'} samples
            </dd>
          </div>
        )}
        {mechanism.fields.importanceThreshold && (
          <div>
            <dt className="text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
              Importance Threshold
            </dt>
            <dd className="mt-0.5 font-mono tabular-nums text-accent-violet">
              {config.importanceThreshold?.toFixed(2) ?? '—'}
            </dd>
          </div>
        )}
        {mechanism.fields.retentionPreference && (
          <div>
            <dt className="text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
              Retention Preference
            </dt>
            <dd className="mt-0.5 font-mono tabular-nums text-accent-violet">
              {config.retentionPreference ?? '—'}%
            </dd>
          </div>
        )}
      </dl>

      <p className="text-[11px] text-text-muted">
        Saved frontend configuration only — no adaptive memory algorithm is active.
      </p>
    </div>
  );
}
