import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Badge, Card, CardContent, CardHeader } from '@/components/ui';
import type { MemoryMechanismMeta } from '@/types';

export interface MemoryMechanismCardProps {
  mechanism: MemoryMechanismMeta;
  action?: React.ReactNode;
}

export function MemoryMechanismCard({
  mechanism,
  action,
}: MemoryMechanismCardProps) {
  return (
    <Card padded={false} className="flex h-full flex-col">
      <CardHeader
        title={mechanism.name}
        description={mechanism.description}
        action={
          <Badge variant="violet" size="sm">
            {mechanism.category}
          </Badge>
        }
      />
      <CardContent className="flex flex-1 flex-col justify-between gap-4">
        <div className="space-y-4">
          <dl className="grid grid-cols-1 gap-3 rounded-[var(--nf-radius-sm)] border border-border-muted bg-bg-canvas p-3 text-[12px]">
            <div>
              <dt className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                Memory Representation
              </dt>
              <dd className="mt-0.5 text-text-primary">
                {mechanism.representation}
              </dd>
            </div>
            <div>
              <dt className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                Memory Requirements
              </dt>
              <dd className="mt-0.5 text-text-secondary">
                {mechanism.requirements}
              </dd>
            </div>
          </dl>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                Potential Benefits
              </p>
              <ul className="space-y-1.5 text-[12px] text-text-secondary">
                {mechanism.benefits.map((b) => (
                  <li key={b} className="flex items-start gap-1.5">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-success" aria-hidden="true" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                Limitations
              </p>
              <ul className="space-y-1.5 text-[12px] text-text-secondary">
                {mechanism.limitations.map((l) => (
                  <li key={l} className="flex items-start gap-1.5">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-warning" aria-hidden="true" />
                    <span>{l}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-muted pt-3">
          <div className="flex flex-wrap gap-1.5">
            {mechanism.scenarios.map((s) => (
              <Badge key={s} variant="cyan" size="sm">
                {s}
              </Badge>
            ))}
          </div>
          {action}
        </div>
      </CardContent>
    </Card>
  );
}
