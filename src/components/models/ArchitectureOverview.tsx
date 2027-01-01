import { Cpu } from 'lucide-react';
import { Badge, Card, CardContent, CardHeader } from '@/components/ui';
import type { ModelRecord } from '@/types';

export interface ArchitectureOverviewProps {
  model: ModelRecord;
}

export function ArchitectureOverview({ model }: ArchitectureOverviewProps) {
  const { architecture } = model;

  return (
    <Card padded={false} className="h-full">
      <CardHeader
        title="Architecture Overview"
        description={`${model.architectureType} · ${model.modality} modality`}
        action={
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--nf-radius-xs)] border border-border-muted bg-bg-canvas text-accent-violet">
            <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        }
      />
      <CardContent className="space-y-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
            Main Components
          </p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {architecture.components.map((comp) => (
              <Badge key={comp} variant="neutral" size="sm">
                {comp}
              </Badge>
            ))}
          </ul>
        </div>

        <dl className="grid grid-cols-1 gap-3 border-t border-border-muted pt-3 text-[12.5px]">
          <div>
            <dt className="text-[11px] uppercase tracking-[0.06em] text-text-muted">
              Feature Extraction Approach
            </dt>
            <dd className="mt-1 leading-[1.5] text-text-secondary">
              {architecture.featureExtraction}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-[0.06em] text-text-muted">
              Representation Type
            </dt>
            <dd className="mt-1 text-text-primary">
              {architecture.representationType}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-[0.06em] text-text-muted">
              Prediction Head
            </dt>
            <dd className="mt-1 text-text-secondary">
              {architecture.predictionHead}
            </dd>
          </div>
        </dl>

        <div className="border-t border-border-muted pt-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
            Key Properties
          </p>
          <ul className="mt-1.5 space-y-1 text-[12px] text-text-secondary">
            {architecture.keyProperties.map((prop) => (
              <li key={prop} className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-accent-cyan" aria-hidden="true" />
                {prop}
              </li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
