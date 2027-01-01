import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Badge } from '@/components/ui';
import type { MetricDefinitionMeta } from '@/data/analyticsData';

export interface MetricDefinitionCardProps {
  definition: MetricDefinitionMeta;
  defaultExpanded?: boolean;
}

export function MetricDefinitionCard({
  definition,
  defaultExpanded = false,
}: MetricDefinitionCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <div className="rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface transition-colors hover:border-border-strong/80">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="flex w-full items-start justify-between gap-4 px-4 py-3.5 text-left"
      >
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[14px] font-semibold text-text-primary">
              {definition.name}
            </h3>
            <Badge variant="violet" size="sm">
              {definition.symbol}
            </Badge>
          </div>
          <p className="text-[12.5px] leading-relaxed text-text-secondary">
            {definition.summary}
          </p>
        </div>
        <span className="mt-0.5 shrink-0 text-text-muted" aria-hidden="true">
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </span>
      </button>

      {expanded && (
        <div className="space-y-3 border-t border-border-muted/80 bg-bg-canvas/70 px-4 py-3.5">
          <div className="rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-sidebar px-3.5 py-2.5">
            <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.07em] text-text-muted">
              Formal Definition
            </p>
            <p className="overflow-x-auto font-mono text-[13px] font-medium text-accent-cyan">
              {definition.formulaLatex}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.07em] text-text-muted">
                Indexing & Assumptions
              </p>
              <ul className="space-y-1 text-[12px] leading-relaxed text-text-secondary">
                {definition.assumptions.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent-violet" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.07em] text-text-muted">
                Interpretation
              </p>
              <p className="text-[12px] leading-relaxed text-text-secondary">
                {definition.interpretation}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
