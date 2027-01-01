import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Play,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ApiClientError,
  getBenchmarkExportUrl,
  getBenchmarkJob,
  listBenchmarkJobs,
  listEvaluationBenchmarks,
  submitRepeatedSeedBenchmark,
  type ApiBenchmarkDefinition,
  type ApiBenchmarkJobDetail,
  type ApiBenchmarkJobSummary,
} from '@/api';
import { cn } from '@/lib/cn';
import { Badge, Button, Card, Input, Select, useToast } from '@/components/ui';

function fmt(val: number | null | undefined, digits = 4): string {
  if (typeof val === 'number' && Number.isFinite(val)) return val.toFixed(digits);
  return '—';
}

function fmtPct(val: number | null | undefined): string {
  if (typeof val === 'number' && Number.isFinite(val)) return `${(val * 100).toFixed(2)}%`;
  return '—';
}

const ALG_LABELS: Record<string, string> = {
  naive_finetuning: 'Naive Fine-tuning',
  experience_replay: 'Experience Replay',
  ewc: 'EWC',
  learning_without_forgetting: 'LwF',
  risk_aware_adaptive_memory: 'RAAMA (Exp.)',
};

export function ScientificBenchmarkPanel() {
  const { toast } = useToast();
  const [benchmarks, setBenchmarks] = useState<ApiBenchmarkDefinition[]>([]);
  const [selectedBenchmarkId, setSelectedBenchmarkId] = useState('synthetic_domain_il_shifted_2task');
  const [seedsInput, setSeedsInput] = useState('42,43,44,45,46');
  const [lwfAlpha, setLwfAlpha] = useState('0.5');
  const [ewcLambda, setEwcLambda] = useState('100');
  const [memCap, setMemCap] = useState('20');

  const [jobs, setJobs] = useState<ApiBenchmarkJobSummary[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [jobDetail, setJobDetail] = useState<ApiBenchmarkJobDetail | null>(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [bList, jList] = await Promise.all([
        listEvaluationBenchmarks(),
        listBenchmarkJobs(),
      ]);
      if (!mountedRef.current) return;
      setBenchmarks(bList);
      setJobs(jList);
      setSelectedJobId((prev) =>
        prev && jList.some((j) => j.job_id === prev) ? prev : jList[0]?.job_id ?? null,
      );
    } catch (err) {
      if (!mountedRef.current) return;
      setError(
        err instanceof ApiClientError
          ? err.detail
          : 'Backend evaluation API unreachable. Start FastAPI server to run live repeated-seed benchmarks.',
      );
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!selectedJobId) {
      setJobDetail(null);
      return;
    }
    void (async () => {
      try {
        const d = await getBenchmarkJob(selectedJobId);
        if (mountedRef.current) setJobDetail(d);
      } catch {
        if (mountedRef.current) setJobDetail(null);
      }
    })();
  }, [selectedJobId]);

  const activeJob = useMemo(
    () => jobs.find((j) => j.status === 'queued' || j.status === 'running') ?? null,
    [jobs],
  );

  useEffect(() => {
    if (!activeJob) return;
    const tid = window.setInterval(() => {
      void (async () => {
        try {
          const d = await getBenchmarkJob(activeJob.job_id);
          if (!mountedRef.current) return;
          setJobs((prev) =>
            prev.map((j) =>
              j.job_id === d.job_id
                ? { ...j, status: d.status, progress: d.progress, finished_at: d.finished_at, error: d.error }
                : j,
            ),
          );
          if (d.job_id === selectedJobId) setJobDetail(d);
        } catch {
          // Retry on manual refresh
        }
      })();
    }, 1500);
    return () => window.clearInterval(tid);
  }, [activeJob, selectedJobId]);

  const activeSpec = useMemo(
    () => benchmarks.find((b) => b.benchmark_id === selectedBenchmarkId) ?? benchmarks[0] ?? null,
    [benchmarks, selectedBenchmarkId],
  );

  const handleRun = async () => {
    if (!activeSpec) return;
    const seeds = seedsInput
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n >= 0);
    if (seeds.length === 0) {
      setError('Enter at least one non-negative integer seed (comma-separated).');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await submitRepeatedSeedBenchmark({
        benchmark_id: activeSpec.benchmark_id,
        algorithms: activeSpec.supported_algorithms,
        seeds,
        memory_capacity: Number(memCap),
        ewc_lambda: Number(ewcLambda),
        lwf_distill_weight: Number(lwfAlpha),
      });
      await loadAll();
      setSelectedJobId(res.job_id);
      toast({
        variant: 'info',
        title: 'Repeated-seed benchmark queued',
        description: `Running ${activeSpec.supported_algorithms.length} algorithm(s) across ${seeds.length} seed(s).`,
      });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.detail : 'Failed to submit benchmark job.');
    } finally {
      setSubmitting(false);
    }
  };

  const resourceChartData = useMemo(() => {
    const res = jobDetail?.resource_measurements ?? {};
    return Object.entries(res).map(([alg, r]) => ({
      algorithm: ALG_LABELS[alg] ?? alg,
      runtime_ms: Math.round(r.mean_runtime_seconds * 1000),
      extra_kb: Number((r.extra_state_bytes / 1024).toFixed(2)),
    }));
  }, [jobDetail]);

  const comparisonChartData = useMemo(() => {
    const agg = jobDetail?.aggregate_metrics ?? {};
    return Object.entries(agg).map(([alg, m]) => ({
      algorithm: ALG_LABELS[alg] ?? alg,
      avg_perf: m.average_performance?.mean != null ? Number((m.average_performance.mean * 100).toFixed(2)) : 0,
      forgetting: m.forgetting_measure?.mean != null ? Number((m.forgetting_measure.mean * 100).toFixed(2)) : 0,
    }));
  }, [jobDetail]);

  return (
    <div className="space-y-5">
      <Card className="space-y-4 p-5">
        <div className="flex flex-col gap-3 border-b border-border-subtle pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-[15px] font-semibold text-text-primary">
                Unified Repeated-Seed Scientific Benchmark
              </h3>
              <Badge variant="success" size="sm" dot>
                Measured PyTorch Data
              </Badge>
              <Badge variant="violet" size="sm">
                SciPy Paired Stats
              </Badge>
            </div>
            <p className="text-[12.5px] text-text-secondary">
              Runs supported continual-learning algorithms under shared initial weights, seeds,
              splits, and optimizer policy in a non-blocking background job with Holm–Bonferroni correction.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Play className="h-3.5 w-3.5" />}
              disabled={submitting || Boolean(activeJob) || !activeSpec}
              onClick={() => void handleRun()}
            >
              {activeJob ? `Running (${Math.round(activeJob.progress)}%)` : 'Run Benchmark'}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />}
              onClick={() => void loadAll()}
            >
              Refresh
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Select
            label="Benchmark Suite"
            value={selectedBenchmarkId}
            onChange={(e) => setSelectedBenchmarkId(e.target.value)}
            options={benchmarks.map((b) => ({
              value: b.benchmark_id,
              label: `${b.name} (${b.supported_algorithms.length} alg)`,
            }))}
            className="lg:col-span-2"
          />
          <Input
            label="Seeds (comma-separated)"
            value={seedsInput}
            onChange={(e) => setSeedsInput(e.target.value)}
            helperText="n >= 3 exploratory, >= 10 pilot"
          />
          <Input
            label="ER Cap / EWC λ"
            value={`${memCap}`}
            onChange={(e) => setMemCap(e.target.value)}
            helperText="ER buffer size"
          />
          <div className="grid grid-cols-2 gap-2">
            <Input label="EWC λ" type="number" value={ewcLambda} onChange={(e) => setEwcLambda(e.target.value)} />
            <Input label="LwF α" type="number" step="0.25" value={lwfAlpha} onChange={(e) => setLwfAlpha(e.target.value)} />
          </div>
        </div>

        {activeSpec && (
          <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-text-secondary">
            <span>Compatible algorithms:</span>
            {activeSpec.supported_algorithms.map((a) => (
              <Badge key={a} variant="neutral" size="sm">
                {ALG_LABELS[a] ?? a}
              </Badge>
            ))}
          </div>
        )}

        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-[var(--nf-radius-md)] border border-status-error-border bg-status-error-soft px-3.5 py-2.5 text-[12px] text-status-error">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </Card>

      {jobs.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {jobs.map((j) => (
            <button
              key={j.job_id}
              type="button"
              onClick={() => setSelectedJobId(j.job_id)}
              className={cn(
                'inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--nf-radius-sm)] border px-2.5 py-1 font-mono text-[11.5px]',
                j.job_id === selectedJobId
                  ? 'border-accent-violet bg-accent-violet-soft text-accent-violet'
                  : 'border-border-subtle bg-bg-canvas text-text-secondary hover:text-text-primary',
              )}
            >
              <span>{j.benchmark_id.replace('synthetic_', '')}</span>
              <Badge
                variant={j.status === 'completed' ? 'success' : j.status === 'failed' ? 'error' : 'violet'}
                size="sm"
              >
                {j.status}
              </Badge>
            </button>
          ))}
        </div>
      )}

      {jobDetail?.status === 'completed' && jobDetail.aggregate_metrics && (
        <div className="space-y-5">
          {/* Fair Comparison Protocol + Exports */}
          <Card className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2 text-[12px]">
              <ShieldCheck className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
              <strong className="text-text-primary">Fair Comparison Protocol:</strong>
              <Badge variant={jobDetail.fair_comparison?.strictly_comparable ? 'success' : 'warning'} size="sm">
                {jobDetail.fair_comparison?.strictly_comparable ? 'Strictly Comparable' : 'Issues Flagged'}
              </Badge>
              <span className="text-text-muted">
                · {jobDetail.seeds.length} shared seed(s) · {jobDetail.failed_runs?.length ?? 0} failed run(s)
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={getBenchmarkExportUrl(jobDetail.job_id, 'json')}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-[var(--nf-radius-sm)] border border-border-subtle bg-bg-elevated px-3 py-1.5 text-[12px] text-text-primary hover:border-accent-violet"
              >
                <Download className="h-3.5 w-3.5" /> Export JSON Report
              </a>
              <a
                href={getBenchmarkExportUrl(jobDetail.job_id, 'csv')}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-[var(--nf-radius-sm)] border border-border-subtle bg-bg-elevated px-3 py-1.5 text-[12px] text-text-primary hover:border-accent-cyan"
              >
                <Download className="h-3.5 w-3.5" /> Export CSV
              </a>
            </div>
          </Card>

          {/* Aggregate Comparison Table */}
          <Card className="space-y-3 p-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-status-success" />
              <h4 className="text-[13.5px] font-semibold text-text-primary">
                Aggregate Metrics Across Repeated Seeds (Mean ± SD, 95% CI)
              </h4>
            </div>
            <div className="overflow-x-auto rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-base">
              <table className="w-full text-left font-mono text-[11.5px]">
                <thead className="border-b border-border-subtle bg-bg-surface text-text-muted">
                  <tr>
                    <th className="px-3 py-2">Algorithm</th>
                    <th className="px-3 py-2">n (Valid/Att.)</th>
                    <th className="px-3 py-2">Avg Perf (95% CI)</th>
                    <th className="px-3 py-2">Forgetting (F_T)</th>
                    <th className="px-3 py-2">BWT_T</th>
                    <th className="px-3 py-2">Retention (Best)</th>
                    <th className="px-3 py-2">Runtime</th>
                    <th className="px-3 py-2">Extra Bytes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-muted">
                  {Object.entries(jobDetail.aggregate_metrics).map(([alg, m]) => {
                    const res = jobDetail.resource_measurements?.[alg];
                    return (
                      <tr key={alg}>
                        <td className="px-3 py-2 font-sans font-medium text-text-primary">
                          {ALG_LABELS[alg] ?? alg}
                        </td>
                        <td className="px-3 py-2 tabular-nums">
                          {m.average_performance?.n_valid}/{m.average_performance?.n_attempted}
                        </td>
                        <td className="px-3 py-2 text-accent-violet tabular-nums">
                          {fmtPct(m.average_performance?.mean)}{' '}
                          <span className="text-text-muted">
                            [{fmtPct(m.average_performance?.ci_low)}, {fmtPct(m.average_performance?.ci_high)}]
                          </span>
                        </td>
                        <td className="px-3 py-2 text-accent-cyan tabular-nums">
                          {fmt(m.forgetting_measure?.mean)}
                        </td>
                        <td className="px-3 py-2 tabular-nums">{fmt(m.backward_transfer?.mean)}</td>
                        <td className="px-3 py-2 tabular-nums">{fmtPct(m.retention_best?.mean)}</td>
                        <td className="px-3 py-2 tabular-nums">{fmt(res?.mean_runtime_seconds, 3)}s</td>
                        <td className="px-3 py-2 tabular-nums">{res?.extra_state_bytes ?? 0} B</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Charts: Performance vs Forgetting & Resource Overhead */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Card className="space-y-2 p-4">
              <h4 className="text-[13px] font-semibold text-text-primary">
                Final Average Performance vs Forgetting (%)
              </h4>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonChartData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                    <CartesianGrid stroke="#29334A" strokeDasharray="3 3" />
                    <XAxis dataKey="algorithm" stroke="#68748C" fontSize={11} />
                    <YAxis stroke="#68748C" fontSize={11} width={44} />
                    <RechartsTooltip contentStyle={{ backgroundColor: '#151E31', border: '1px solid #29334A', borderRadius: 8, fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="avg_perf" name="Avg Performance (%)" fill="#9275FF" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="forgetting" name="Forgetting F_T (%)" fill="#45D5D0" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card className="space-y-2 p-4">
              <h4 className="text-[13px] font-semibold text-text-primary">
                Mean Runtime (ms) &amp; Extra State (KB)
              </h4>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={resourceChartData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                    <CartesianGrid stroke="#29334A" strokeDasharray="3 3" />
                    <XAxis dataKey="algorithm" stroke="#68748C" fontSize={11} />
                    <YAxis stroke="#68748C" fontSize={11} width={48} />
                    <RechartsTooltip contentStyle={{ backgroundColor: '#151E31', border: '1px solid #29334A', borderRadius: 8, fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="runtime_ms" name="Runtime (ms)" fill="#E8B65A" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="extra_kb" name="Extra State (KB)" fill="#38B98B" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Mean Evaluation Matrix Heatmaps */}
          {jobDetail.mean_matrices && (
            <Card className="space-y-3 p-4">
              <h4 className="text-[13.5px] font-semibold text-text-primary">
                Mean Evaluation Matrices R[stage, task] (Future Unevaluated = —)
              </h4>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
                {Object.entries(jobDetail.mean_matrices).map(([alg, mat]) => (
                  <div key={alg} className="space-y-1.5 rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-canvas p-3">
                    <p className="text-[12px] font-semibold text-text-primary">
                      {ALG_LABELS[alg] ?? alg}
                    </p>
                    <table className="w-full text-center font-mono text-[11px]">
                      <thead>
                        <tr className="text-text-muted">
                          <th className="py-1" />
                          {(jobDetail.task_ids ?? []).map((t) => (
                            <th key={t} className="py-1">{t}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {mat.map((row, i) => (
                          <tr key={i}>
                            <th className="pr-1 text-left text-text-muted">S{i}</th>
                            {row.map((val, j) => (
                              <td
                                key={j}
                                className={cn(
                                  'rounded py-1.5 tabular-nums',
                                  val === null
                                    ? 'bg-bg-base text-text-muted'
                                    : i === j
                                      ? 'bg-accent-violet-soft text-accent-violet font-semibold'
                                      : 'bg-accent-cyan/15 text-accent-cyan',
                                )}
                              >
                                {val === null ? '—' : `${(val * 100).toFixed(1)}%`}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Paired Statistical Comparisons (Holm-Bonferroni) */}
          {jobDetail.statistical_comparisons && jobDetail.statistical_comparisons.length > 0 && (
            <Card className="space-y-2 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-[13.5px] font-semibold text-text-primary">
                  Paired Statistical Comparisons (Holm–Bonferroni FWER Corrected)
                </h4>
                <Badge variant="neutral" size="sm">
                  Descriptive — Not Proof of Significance
                </Badge>
              </div>
              <div className="overflow-x-auto rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-base">
                <table className="w-full text-left font-mono text-[11px]">
                  <thead className="border-b border-border-subtle bg-bg-surface text-text-muted">
                    <tr>
                      <th className="px-2.5 py-1.5">Pair (A − B)</th>
                      <th className="px-2.5 py-1.5">n</th>
                      <th className="px-2.5 py-1.5">Mean Diff</th>
                      <th className="px-2.5 py-1.5">95% CI</th>
                      <th className="px-2.5 py-1.5">Cohen&apos;s d_z</th>
                      <th className="px-2.5 py-1.5">p (t-test)</th>
                      <th className="px-2.5 py-1.5">p (Wilcoxon)</th>
                      <th className="px-2.5 py-1.5">p (Holm)</th>
                      <th className="px-2.5 py-1.5">Tier</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-muted">
                    {jobDetail.statistical_comparisons.map((c, idx) => (
                      <tr key={idx}>
                        <td className="px-2.5 py-1.5 font-sans text-text-primary">
                          {ALG_LABELS[c.label_a] ?? c.label_a} − {ALG_LABELS[c.label_b] ?? c.label_b}
                        </td>
                        <td className="px-2.5 py-1.5 tabular-nums">{c.n_paired}</td>
                        <td className="px-2.5 py-1.5 tabular-nums">{fmt(c.mean_diff_a_minus_b)}</td>
                        <td className="px-2.5 py-1.5 tabular-nums">
                          [{fmt(c.ci_low)}, {fmt(c.ci_high)}]
                        </td>
                        <td className="px-2.5 py-1.5 tabular-nums">{fmt(c.cohens_dz, 3)}</td>
                        <td className="px-2.5 py-1.5 tabular-nums">{fmt(c.paired_t_pvalue, 4)}</td>
                        <td className="px-2.5 py-1.5 tabular-nums">{fmt(c.wilcoxon_pvalue, 4)}</td>
                        <td className="px-2.5 py-1.5 font-semibold text-accent-violet tabular-nums">
                          {fmt(c.adjusted_pvalue, 4)}
                        </td>
                        <td className="px-2.5 py-1.5">
                          <Badge variant={c.evidence_tier === 'pilot_powered' ? 'success' : 'warning'} size="sm">
                            {c.evidence_tier}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
