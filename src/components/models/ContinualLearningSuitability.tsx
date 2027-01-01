import { AlertTriangle, CheckCircle2, Info, Sparkles } from 'lucide-react';
import { Badge, Card, CardContent, CardHeader } from '@/components/ui';
import type { AdaptationFlexibility, ModelRecord } from '@/types';

const FLEXIBILITY_VARIANT: Record<
  AdaptationFlexibility,
  'success' | 'cyan' | 'warning'
> = {
  High: 'success',
  Moderate: 'cyan',
  Low: 'warning',
};

export interface ContinualLearningSuitabilityProps {
  model: ModelRecord;
}

export function ContinualLearningSuitability({
  model,
}: ContinualLearningSuitabilityProps) {
  const cl = model.continualLearning;

  return (
    <Card padded={false}>
      <CardHeader
        title="Continual-Learning Suitability"
        description="General technical reasoning for sequential learning — not experimentally verified benchmark results."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={FLEXIBILITY_VARIANT[cl.adaptationFlexibility]} size="sm" dot>
              Flexibility: {cl.adaptationFlexibility}
            </Badge>
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--nf-radius-xs)] border border-border-muted bg-bg-canvas text-accent-violet">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </div>
        }
      />

      <CardContent className="space-y-5">
        <div className="flex items-start gap-2.5 rounded-[var(--nf-radius-md)] border border-accent-violet-border/60 bg-accent-violet-soft/50 px-3.5 py-2.5 text-[12px] text-text-secondary">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-violet" aria-hidden="true" />
          <span>
            <strong className="font-medium text-text-primary">Reasoned estimate:</strong>{' '}
            {cl.suitabilitySummary}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
              Potential Sequential-Learning Benefits
            </p>
            <ul className="space-y-2 text-[12.5px] leading-[1.5] text-text-secondary">
              {cl.benefits.map((b) => (
                <li key={b} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-success" aria-hidden="true" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
              Limitations &amp; Trade-Offs
            </p>
            <ul className="space-y-2 text-[12.5px] leading-[1.5] text-text-secondary">
              {cl.limitations.map((l) => (
                <li key={l} className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-warning" aria-hidden="true" />
                  <span>{l}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 border-t border-border-muted pt-4 sm:grid-cols-2">
          <div className="rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-canvas p-3.5">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-text-muted">
              Memory &amp; Parameter Considerations
            </p>
            <p className="mt-1.5 text-[12.5px] leading-[1.5] text-text-secondary">
              {cl.memoryConsiderations}
            </p>
          </div>
          <div className="rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-canvas p-3.5">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-text-muted">
              Computational Considerations
            </p>
            <p className="mt-1.5 text-[12.5px] leading-[1.5] text-text-secondary">
              {cl.computationalConsiderations}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-border-muted pt-3">
          <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-text-muted">
            Common Adaptation Strategies:
          </span>
          {cl.adaptationStrategies.map((strat) => (
            <Badge key={strat} variant="cyan" size="sm">
              {strat}
            </Badge>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
