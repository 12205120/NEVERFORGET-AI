import { AlertTriangle, CheckCircle2, ClipboardCheck, FileWarning, Info } from 'lucide-react';
import { Badge, Card } from '@/components/ui';

type AuditBadgeVariant = 'success' | 'warning' | 'error' | 'neutral' | 'violet';

interface ScorecardRow {
  area: string;
  assessment: string;
  variant: AuditBadgeVariant;
  evidence: string;
}

interface AlgorithmRow {
  name: string;
  id: string;
  status: string;
  variant: AuditBadgeVariant;
  note: string;
}

interface ActionItem {
  id: string;
  priority: 'Critical' | 'High';
  variant: AuditBadgeVariant;
  summary: string;
  ref: string;
}

const SCORECARD_ROWS: ScorecardRow[] = [
  {
    area: 'Research question',
    assessment: 'Clear (refine novelty)',
    variant: 'neutral',
    evidence: 'RQ1–RQ7 defined explicitly in validation_suite.py; overlaps with MIR/ASER/HAL/RM.',
  },
  {
    area: 'Related work',
    assessment: 'Incomplete',
    variant: 'warning',
    evidence: '11 entries in review; missing EWC, LwF, iCaRL, CBRS, CL surveys, and DOI verification.',
  },
  {
    area: 'Algorithm correctness',
    assessment: 'Partial',
    variant: 'warning',
    evidence: '5 real PyTorch algorithms; RAAMA has ablation gate bug & unserialized RNG resume.',
  },
  {
    area: 'Baseline implementations',
    assessment: 'Partial',
    variant: 'warning',
    evidence: 'Empirical Fisher EWC, shared-head LwF only; no MIR/DER++/CBRS; untuned defaults.',
  },
  {
    area: 'Evaluation protocol',
    assessment: 'Partial',
    variant: 'warning',
    evidence: 'Zero test leakage verified; RAAMA note mislabeling & missing regression DB matrix.',
  },
  {
    area: 'Experimental evidence',
    assessment: 'Limited',
    variant: 'error',
    evidence: 'Synthetic R⁴ tabular benchmarks (T≤3) on CPU only; no persisted repo artifacts.',
  },
  {
    area: 'Statistical analysis',
    assessment: 'Incomplete',
    variant: 'warning',
    evidence: 'SciPy + Holm–Bonferroni sound; n=8 exploratory / n=5 descriptive; no power analysis.',
  },
  {
    area: 'Ablation studies',
    assessment: 'Incomplete',
    variant: 'warning',
    evidence: 'no_rebalancing and update_freq_2 confounded by Task-0-only monopolization bug.',
  },
  {
    area: 'Reproducibility',
    assessment: 'Partial',
    variant: 'warning',
    evidence: 'Single-run determinism verified; no Git repo, Postgres absent, RNG dropped on resume.',
  },
  {
    area: 'RAAMA contribution',
    assessment: 'Inconclusive',
    variant: 'error',
    evidence: 'At B=30 (n=8): 0.6833 ± 0.0882 vs Uniform 0.7052 ± 0.0458 (p_holm=1.0, lost 5/8 seeds).',
  },
  {
    area: 'Publication readiness',
    assessment: 'Major work needed',
    variant: 'error',
    evidence: 'Not ready for paper drafting; execute Critical & High-priority action plan items first.',
  },
];

const ALGORITHM_ROWS: AlgorithmRow[] = [
  {
    name: 'Naive Fine-tuning',
    id: 'naive_finetuning',
    status: 'Verified',
    variant: 'success',
    note: 'Single init, fresh optimizer per task, zero storage. Minor unused _last_optimizer_state.',
  },
  {
    name: 'Experience Replay (Balanced)',
    id: 'experience_replay (random_per_task)',
    status: 'Verified (resume caveat)',
    variant: 'success',
    note: 'Bounded ReplayBuffer verified; _rng state not serialized on checkpoint resume.',
  },
  {
    name: 'Reservoir Sampling',
    id: 'experience_replay (reservoir_sampling)',
    status: 'Verified (resume caveat)',
    variant: 'success',
    note: 'Algorithm R verified; _rng state not serialized on checkpoint resume.',
  },
  {
    name: 'EWC (Separate & Online)',
    id: 'ewc',
    status: 'Verified (empirical Fisher)',
    variant: 'warning',
    note: 'Manual Fisher equality & autograd verified; empirical Fisher vanishes on saturated outputs.',
  },
  {
    name: 'Learning without Forgetting',
    id: 'learning_without_forgetting',
    status: 'Verified (shared-head only)',
    variant: 'warning',
    note: 'Frozen teacher KL verified; rejects disjoint Class-IL and regression.',
  },
  {
    name: 'RAAMA (Experimental)',
    id: 'risk_aware_adaptive_memory',
    status: 'Partial (bugs + limits)',
    variant: 'error',
    note: 'Real policy & zero test leakage; ablation gate bug, RNG resume gap, irreversible eviction.',
  },
];

const ACTION_ITEMS: ActionItem[] = [
  {
    id: 'C1',
    priority: 'Critical',
    variant: 'error',
    summary: 'Fix Task-0-only monopolization when rebalancing is disabled/skipped and re-run ablations.',
    ref: 'raama.py L401–L421',
  },
  {
    id: 'C2',
    priority: 'Critical',
    variant: 'error',
    summary: 'Fix RAAMA overhead_note/run note mislabeling and forward epsilon from API config.',
    ref: 'comparison_validator.py L96–L108; sequential_runner.py L338–L353, L821–L833',
  },
  {
    id: 'C3',
    priority: 'Critical',
    variant: 'error',
    summary: 'Persist NumPy RNG bit_generator state and RAAMA replay fields in checkpoints.',
    ref: 'replay_buffer.py L398–L427; raama.py L534–L549',
  },
  {
    id: 'C4',
    priority: 'Critical',
    variant: 'error',
    summary: 'Store norm_score_matrix inside ResearchEvaluation.evaluation_matrix for regression runs.',
    ref: 'sequential_runner.py L754',
  },
  {
    id: 'H1',
    priority: 'High',
    variant: 'warning',
    summary: 'Add image/real-tabular loaders and evaluate ≥3 real benchmarks with T≥5–10 tasks.',
    ref: 'adapters.py; model_registry.py',
  },
  {
    id: 'H2',
    priority: 'High',
    variant: 'warning',
    summary: 'Tune baseline hyperparameters on val splits and compare against CBRS/DER++/MIR.',
    ref: 'docs/research/publication/research_action_plan.md',
  },
  {
    id: 'H3',
    priority: 'High',
    variant: 'warning',
    summary: 'Run power analysis (n≥15–30 seeds) and archive self-contained run manifests in Git.',
    ref: 'docs/research/publication/reproducibility_audit.md',
  },
];

export function PublicationReadinessPanel() {
  return (
    <div className="space-y-5">
      <Card className="space-y-4 p-5">
        <div className="flex flex-col gap-3 border-b border-border-subtle pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-accent-violet" aria-hidden="true" />
              <h3 className="text-[15px] font-semibold text-text-primary">
                Phase 4.1 — Research Audit &amp; Publication Readiness
              </h3>
              <Badge variant="error" size="sm">
                Major work needed
              </Badge>
              <Badge variant="neutral" size="sm">
                Read-only Snapshot · 2026-12-30
              </Badge>
            </div>
            <p className="text-[12.5px] text-text-secondary">
              Qualitative, evidence-backed audit of actual repository source code, tests, and
              experiment records. No arbitrary readiness percentages or novelty claims are assigned.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-[var(--nf-radius-md)] border border-status-warning-border bg-status-warning-soft/40 px-3.5 py-2.5 text-[12px] leading-relaxed text-text-secondary">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-status-warning" aria-hidden="true" />
          <p>
            <strong className="text-text-primary">Evidence &amp; Environment Disclosure:</strong>{' '}
            All documented experiments used synthetic low-dimensional tabular benchmarks on CPU-only{' '}
            <code className="font-mono text-[11px]">torch 2.16.0+cpu</code> (
            <code className="font-mono text-[11px]">cuda_available: false</code>). PostgreSQL is not
            installed locally, no Git repository is initialized, and zero persisted run artifacts
            exist inside the repository (<code className="font-mono text-[11px]">phase39_report.json</code>{' '}
            lives in scratch storage only).
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[12.5px]">
            <thead>
              <tr className="border-b border-border-subtle text-[11px] uppercase tracking-wider text-text-muted">
                <th className="py-2 pr-4 font-medium">Area</th>
                <th className="py-2 pr-4 font-medium">Assessment</th>
                <th className="py-2 font-medium">Evidence &amp; Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle/70">
              {SCORECARD_ROWS.map((row) => (
                <tr key={row.area} className="align-top">
                  <td className="whitespace-nowrap py-2.5 pr-4 font-medium text-text-primary">
                    {row.area}
                  </td>
                  <td className="whitespace-nowrap py-2.5 pr-4">
                    <Badge variant={row.variant} size="sm">
                      {row.assessment}
                    </Badge>
                  </td>
                  <td className="py-2.5 text-text-secondary">{row.evidence}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
            <h4 className="text-[14px] font-semibold text-text-primary">
              Algorithm Verification Status
            </h4>
          </div>
          <div className="space-y-2.5">
            {ALGORITHM_ROWS.map((alg) => (
              <div
                key={alg.id}
                className="rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[12.5px] font-semibold text-text-primary">{alg.name}</p>
                    <p className="font-mono text-[10.5px] text-text-muted">{alg.id}</p>
                  </div>
                  <Badge variant={alg.variant} size="sm">
                    {alg.status}
                  </Badge>
                </div>
                <p className="mt-1.5 text-[12px] text-text-secondary">{alg.note}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2">
            <FileWarning className="h-4 w-4 text-status-error" aria-hidden="true" />
            <h4 className="text-[14px] font-semibold text-text-primary">
              Outstanding Pre-Publication Action Items
            </h4>
          </div>
          <div className="space-y-2.5">
            {ACTION_ITEMS.map((item) => (
              <div
                key={item.id}
                className="rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas p-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={item.variant} size="sm">
                    {item.id} · {item.priority}
                  </Badge>
                  <span className="font-mono text-[10.5px] text-text-muted">{item.ref}</span>
                </div>
                <p className="mt-1.5 flex items-start gap-1.5 text-[12px] text-text-secondary">
                  {item.priority === 'Critical' && (
                    <AlertTriangle
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-error"
                      aria-hidden="true"
                    />
                  )}
                  <span>{item.summary}</span>
                </p>
              </div>
            ))}
          </div>
          <p className="text-[11.5px] text-text-muted">
            Full audit reports stored under{' '}
            <code className="font-mono">docs/research/publication/</code> (7 markdown documents).
          </p>
        </Card>
      </div>
    </div>
  );
}
