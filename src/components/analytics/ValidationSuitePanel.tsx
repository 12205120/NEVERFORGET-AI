import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Eye, RefreshCw, ShieldAlert } from 'lucide-react';
import { apiRequest, ApiClientError } from '@/api';
import { Badge, Button, Card, Input } from '@/components/ui';

interface ResearchQuestion {
  id: string;
  question: string;
  metric_focus: string;
}

interface MatrixPreviewResponse {
  total_runs: number;
  max_auto_runs: number;
  exceeds_safety_limit: boolean;
  warning: string | null;
  orders: { order_id: string; indices: number[] }[];
}

export function ValidationSuitePanel() {
  const [questions, setQuestions] = useState<ResearchQuestion[]>([]);
  const [budgets, setBudgets] = useState('12,24,48');
  const [seeds, setSeeds] = useState('42,43,44,45,46,47,48,49');
  const [preview, setPreview] = useState<MatrixPreviewResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loadQuestions = useCallback(async () => {
    try {
      const rqs = await apiRequest<ResearchQuestion[]>(
        '/evaluation/validation/research-questions',
      );
      setQuestions(rqs);
      setError(null);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.detail
          : 'Backend validation API unreachable. Start FastAPI to preview live experiment matrices.',
      );
    }
  }, []);

  useEffect(() => {
    void loadQuestions();
  }, [loadQuestions]);

  const handlePreview = async () => {
    setLoading(true);
    setError(null);
    try {
      const parsedBudgets = budgets
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isInteger(n) && n >= 1);
      const parsedSeeds = seeds
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isInteger(n) && n >= 0);
      const res = await apiRequest<MatrixPreviewResponse>(
        '/evaluation/validation/matrix/preview',
        {
          method: 'POST',
          body: {
            benchmark_id: 'synthetic_domain_il_heterogeneous_3task',
            memory_budgets: parsedBudgets,
            seeds: parsedSeeds,
            ablations: ['default', 'uniform', 'no_risk', 'sens_0.5', 'sens_2.0'],
          },
        },
      );
      setPreview(res);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.detail : 'Failed to preview experiment matrix.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <Card className="space-y-4 p-5">
        <div className="flex flex-col gap-3 border-b border-border-subtle pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-[15px] font-semibold text-text-primary">
                Phase 3.9 — Validation Matrix, Robustness &amp; Failure Analysis
              </h3>
              <Badge variant="violet" size="sm">
                RQ1–RQ7
              </Badge>
              <Badge variant="neutral" size="sm">
                Strict Causal Checks
              </Badge>
            </div>
            <p className="text-[12.5px] text-text-secondary">
              Explicitly preview experiment matrix counts, task permutations, and hardware safety
              limits before launching validation runs. No fabricated or incomplete data shown as completed.
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={() => void loadQuestions()}
          >
            Refresh
          </Button>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-[var(--nf-radius-md)] border border-status-error-border bg-status-error-soft px-3.5 py-2.5 text-[12px] text-status-error"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {questions.map((rq) => (
            <div
              key={rq.id}
              className="rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas p-3"
            >
              <div className="flex items-center gap-2">
                <Badge variant="violet" size="sm">
                  {rq.id}
                </Badge>
                <span className="font-mono text-[10.5px] text-text-muted">{rq.metric_focus}</span>
              </div>
              <p className="mt-1.5 text-[12px] leading-relaxed text-text-secondary">
                {rq.question}
              </p>
            </div>
          ))}
        </div>
      </Card>

      <Card className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-[14px] font-semibold text-text-primary">
            Experiment Matrix Preview (Safety-Guarded)
          </h4>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Eye className="h-3.5 w-3.5" />}
            disabled={loading}
            onClick={() => void handlePreview()}
          >
            {loading ? 'Calculating…' : 'Preview Matrix'}
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            label="Memory Budgets (B, comma-separated)"
            value={budgets}
            onChange={(e) => setBudgets(e.target.value)}
            helperText="Strictly enforced across replay algorithms"
          />
          <Input
            label="Random Seeds (comma-separated)"
            value={seeds}
            onChange={(e) => setSeeds(e.target.value)}
            helperText="Shared seeds enable paired SciPy analysis"
          />
        </div>

        {preview && (
          <div className="space-y-3 rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-canvas p-4">
            <div className="flex flex-wrap items-center gap-3 text-[12.5px]">
              {preview.exceeds_safety_limit ? (
                <ShieldAlert className="h-4 w-4 text-status-warning" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-status-success" />
              )}
              <strong className="font-mono text-text-primary">
                {preview.total_runs} planned runs
              </strong>
              <span className="text-text-muted">
                (auto safety cap: {preview.max_auto_runs})
              </span>
              {preview.warning && (
                <Badge variant="warning" size="sm">
                  {preview.warning}
                </Badge>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {preview.orders.map((o) => (
                <Badge key={o.order_id} variant="neutral" size="sm">
                  {o.order_id}: [{o.indices.join(' → ')}]
                </Badge>
              ))}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
