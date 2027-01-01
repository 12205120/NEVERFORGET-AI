import { MEMORY_MECHANISM_MAP } from '@/data/memoryLabData';
import { Badge, Card, CardContent, CardHeader } from '@/components/ui';
import type { MemoryConfigurationDraft } from '@/types';
import { MemoryCapacityVisualization } from './MemoryCapacityVisualization';

export interface AllocationPreviewProps {
  draft: MemoryConfigurationDraft;
}

export function AllocationPreview({ draft }: AllocationPreviewProps) {
  const mechanism = MEMORY_MECHANISM_MAP[draft.strategy];
  const proportionSum =
    draft.proportions.recentExperiences +
    draft.proportions.importantExperiences +
    draft.proportions.longTermKnowledge +
    draft.proportions.reservedCapacity;

  return (
    <div className="space-y-4">
      <MemoryCapacityVisualization
        totalBudget={draft.totalBudget}
        maxCapacity={draft.maxCapacity}
        unit={draft.unit}
        proportions={draft.proportions}
        strategyLabel={mechanism.shortName}
        compact
      />

      <Card padded={false}>
        <CardHeader
          title="Allocation Preview Status"
          description="Reflects live configuration changes — not an executed optimization."
          action={
            <Badge variant={proportionSum === 100 ? 'success' : 'warning'} size="sm">
              Total Share: {proportionSum}%
            </Badge>
          }
        />
        <CardContent className="space-y-2 text-[12px] text-text-secondary">
          <div className="flex items-center justify-between">
            <span>Selected Strategy</span>
            <span className="font-medium text-text-primary">{mechanism.name}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Allocation Preference</span>
            <span className="font-mono text-accent-cyan">{draft.allocationPreference}</span>
          </div>
          {mechanism.fields.replayBufferCapacity && (
            <div className="flex items-center justify-between">
              <span>Replay Buffer Capacity</span>
              <span className="font-mono tabular-nums text-text-primary">
                {draft.replayBufferCapacity ?? '—'} samples
              </span>
            </div>
          )}
          {mechanism.fields.storedSamples && (
            <div className="flex items-center justify-between">
              <span>Stored Samples Limit</span>
              <span className="font-mono tabular-nums text-text-primary">
                {draft.storedSamples ?? '—'} samples
              </span>
            </div>
          )}
          {mechanism.fields.importanceThreshold && (
            <div className="flex items-center justify-between">
              <span>Importance Threshold</span>
              <span className="font-mono tabular-nums text-text-primary">
                {draft.importanceThreshold !== undefined
                  ? draft.importanceThreshold.toFixed(2)
                  : '—'}
              </span>
            </div>
          )}
          {mechanism.fields.retentionPreference && (
            <div className="flex items-center justify-between">
              <span>Retention Preference</span>
              <span className="font-mono tabular-nums text-text-primary">
                {draft.retentionPreference ?? '—'}%
              </span>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
