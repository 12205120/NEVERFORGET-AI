import { ArrowRight, FlaskConical, Lightbulb } from 'lucide-react';
import {
  ADAPTIVE_ALLOCATION_STEPS,
  FUTURE_EVALUATION_BASELINES,
} from '@/data/memoryLabData';
import { Badge, Card, CardContent, CardHeader } from '@/components/ui';

export function AdaptiveAllocationWorkflow() {
  return (
    <div className="space-y-5">
      {/* Research Header & Hypothesis Card */}
      <Card padded={false}>
        <CardHeader
          title="Adaptive Memory Allocation"
          description="Explore the hypothesis that limited memory capacity can be distributed according to estimated knowledge importance and forgetting vulnerability."
          action={
            <Badge variant="violet" size="sm" dot>
              Research Hypothesis
            </Badge>
          }
        />
        <CardContent className="space-y-5">
          <div className="flex items-start gap-3 rounded-[var(--nf-radius-md)] border border-accent-violet-border bg-accent-violet-soft/55 p-4">
            <Lightbulb
              className="mt-0.5 h-5 w-5 shrink-0 text-accent-violet"
              aria-hidden="true"
            />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-accent-violet">
                Core Research Hypothesis (Unverified)
              </p>
              <blockquote className="mt-1.5 text-[14px] leading-[1.55] font-medium text-text-primary">
                &ldquo;Knowledge with high importance and high estimated forgetting vulnerability may deserve greater protection under a constrained memory budget.&rdquo;
              </blockquote>
              <p className="mt-1.5 text-[12px] text-text-secondary">
                Presented as an open research hypothesis for future experimentation — not an established empirical result.
              </p>
            </div>
          </div>

          {/* 6-Stage Conceptual Process Diagram */}
          <div className="space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
              Conceptual Adaptive Allocation Workflow
            </p>
            <div className="nf-canvas-dots overflow-x-auto rounded-[var(--nf-radius-md)] border border-border-subtle p-4">
              <ol className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {ADAPTIVE_ALLOCATION_STEPS.map((stage, idx) => (
                  <li
                    key={stage.step}
                    className="relative flex flex-col justify-between rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-surface p-3.5 shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-[4px] border border-accent-violet-border bg-accent-violet-soft px-1.5 py-[1px] font-mono text-[10.5px] font-semibold text-accent-violet">
                        Step {stage.step}
                      </span>
                      {idx < ADAPTIVE_ALLOCATION_STEPS.length - 1 && (
                        <ArrowRight className="h-3.5 w-3.5 text-accent-cyan/70" aria-hidden="true" />
                      )}
                    </div>
                    <h4 className="mt-2.5 text-[13px] font-semibold text-text-primary">
                      {stage.title}
                    </h4>
                    <p className="mt-1 text-[12px] leading-[1.45] text-text-secondary">
                      {stage.description}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Future Evaluation Baseline Matrix */}
      <Card padded={false}>
        <CardHeader
          title="Future Evaluation Comparison Framework"
          description="Planned baselines for evaluating adaptive allocation once backend training modules exist. No performance claims shown."
          action={
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--nf-radius-xs)] border border-border-muted bg-bg-canvas text-accent-cyan">
              <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          }
        />
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-border-subtle bg-bg-sidebar/70">
                  <th scope="col" className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                    Allocation Strategy
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                    Conceptual Principle
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                    Budget Mode
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-muted">
                {FUTURE_EVALUATION_BASELINES.map((row) => (
                  <tr key={row.id} className="hover:bg-bg-elevated/35">
                    <td className="whitespace-nowrap px-4 py-3 text-[13px] font-medium text-text-primary">
                      {row.name}
                    </td>
                    <td className="px-4 py-3 text-[12.5px] text-text-secondary">
                      {row.principle}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-[12px] text-text-muted">
                      {row.capacityUsage}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <Badge
                        variant={row.id === 'adaptive' ? 'violet' : 'neutral'}
                        size="sm"
                      >
                        {row.evaluationStatus}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
