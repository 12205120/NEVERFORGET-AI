import { useState } from 'react';
import { ChevronDown, ChevronUp, ShieldAlert } from 'lucide-react';
import { Badge, Card } from '@/components/ui';
import type { IntegrationItem } from '@/types';
import { IntegrationStatusBadge } from './IntegrationStatusBadge';

export interface IntegrationCardProps {
  integration: IntegrationItem;
}

export function IntegrationCard({ integration }: IntegrationCardProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <Card className="flex flex-col justify-between space-y-3 p-4">
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-[14.5px] font-semibold text-text-primary">
              {integration.name}
            </h3>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
              {integration.category}
            </p>
          </div>
          <IntegrationStatusBadge status={integration.status} />
        </div>

        <p className="text-[12.5px] leading-relaxed text-text-secondary">
          {integration.purpose}
        </p>

        <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
          <span className="text-text-muted">Availability:</span>
          <Badge variant="neutral" size="sm">
            {integration.availability}
          </Badge>
        </div>
      </div>

      <div className="space-y-2.5 border-t border-border-muted/80 pt-3">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="flex w-full cursor-pointer items-center justify-between text-[12px] font-medium text-accent-violet transition-colors hover:text-accent-violet-hover"
        >
          <span>Configuration requirements ({integration.requiredConfig.length})</span>
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>

        {expanded && (
          <div className="space-y-2.5 rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas p-3 text-[12px]">
            <ul className="space-y-1.5 text-text-secondary">
              {integration.requiredConfig.map((req) => (
                <li key={req} className="flex items-start gap-2">
                  <span
                    className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent-cyan"
                    aria-hidden="true"
                  />
                  <span>{req}</span>
                </li>
              ))}
            </ul>
            <p className="flex items-start gap-2 rounded-[var(--nf-radius-sm)] border border-status-warning-border bg-status-warning-soft/35 px-2.5 py-2 text-[11.5px] text-status-warning">
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{integration.credentialNotice}</span>
            </p>
            <p className="text-[11px] text-text-muted">
              {integration.documentationHint}
            </p>
          </div>
        )}
      </div>
    </Card>
  );
}
