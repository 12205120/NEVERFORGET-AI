import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  GitBranch,
  HardDrive,
  Play,
  RefreshCw,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ApiClientError,
  cancelRun,
  getRun,
  getRunEvaluation,
  listExperimentRuns,
  listTaskSequences,
  startExperimentRun,
  type ApiExperimentRun,
  type ApiRunEvaluationResponse,
  type ApiRunStatus,
  type ApiTaskSequence,
} from '@/api';
import type { BadgeVariant } from '@/types';
import { cn } from '@/lib/cn';
import { Badge, Button, Card, Input, Select, Switch, Tabs, useToast } from '@/components/ui';

const ACTIVE_STATUSES = new Set<ApiRunStatus>([
  'queued',
  'validating',
  'preparing',
  'running',
  'cancelling',
]);

function formatPct(value: unknown): string {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return `${(value * 100).toFixed(2)}%`;
  }
  return '—';
}

function formatNum(value: unknown, digits = 4): string {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value.toFixed(digits);
  }
  return '—';
}

export interface SequentialBaselinePanelProps {
  experimentId: string;
}

export function SequentialBaselinePanel({ experimentId }: SequentialBaselinePanelProps) {
  const { toast } = useToast();

  const [sequences, setSequences] = useState<ApiTaskSequence[]>([]);
  const [runs, setRuns] = useState<ApiExperimentRun[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<ApiRunEvaluationResponse | null>(null);
  const [tab, setTab] = useState('matrix');

  // Form
  const [algorithmId, setAlgorithmId] = useState<
    | 'naive_finetuning'
    | 'experience_replay'
    | 'ewc'
    | 'learning_without_forgetting'
    | 'risk_aware_adaptive_memory'
  >('experience_replay');
  const [sequenceId, setSequenceId] = useState('');
  const [modelId, setModelId] = useState('simple_mlp');
  const [optimizer, setOptimizer] = useState<'adam' | 'adamw' | 'sgd'>('adam');
  const [learningRate, setLearningRate] = useState('0.02');
  const [batchSize, setBatchSize] = useState('16');
  const [epochsPerTask, setEpochsPerTask] = useState('8');
  const [randomSeed, setRandomSeed] = useState('42');
  const [device, setDevice] = useState<'auto' | 'cpu' | 'cuda'>('cpu');
  const [deterministic, setDeterministic] = useState(true);

  // Experience Replay specific config
  const [memoryCapacity, setMemoryCapacity] = useState('40');
  const [selectionStrategy, setSelectionStrategy] = useState<'reservoir_sampling' | 'random_per_task'>('reservoir_sampling');
  const [replayRatio, setReplayRatio] = useState('1.0');
  const [replayBatchSize, setReplayBatchSize] = useState('');

  // EWC specific config (Phase 3.5)
  const [ewcStrategy, setEwcStrategy] = useState<'separate' | 'online'>('separate');
  const [ewcLambda, setEwcLambda] = useState('100');
  const [fisherSamples, setFisherSamples] = useState('');
  const [onlineDecay, setOnlineDecay] = useState('0.9');

  // LwF specific config (Phase 3.6)
  const [lwfTemperature, setLwfTemperature] = useState('2.0');
  const [lwfDistillWeight, setLwfDistillWeight] = useState('1.0');

  // RAAMA adaptive memory & ablation config (Phase 3.8)
  const [raamaPolicy, setRaamaPolicy] = useState<'risk_aware' | 'uniform' | 'random'>('risk_aware');
  const [raamaBeta, setRaamaBeta] = useState('0.5');
  const [raamaSensitivity, setRaamaSensitivity] = useState('1.0');
  const [raamaMinQuota, setRaamaMinQuota] = useState('1');
  const [raamaTaskAge, setRaamaTaskAge] = useState(false);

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

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [seqRes, runRes] = await Promise.all([
        listTaskSequences({ limit: 100 }),
        listExperimentRuns(experimentId, { limit: 50 }),
      ]);
      if (!mountedRef.current) return;
      setSequences(seqRes.items);
      const seqRuns = runRes.items.filter((r) => r.executor_type === 'sequential_cl');
      setRuns(seqRuns);
      setSelectedRunId((prev) =>
        prev && seqRuns.some((r) => r.id === prev) ? prev : seqRuns[0]?.id ?? null,
      );
      if (!sequenceId) {
        const firstValid = seqRes.items.find((s) => s.validation_status === 'valid');
        if (firstValid) setSequenceId(firstValid.id);
        else if (seqRes.items[0]) setSequenceId(seqRes.items[0].id);
      }
    } catch (err) {
      if (!mountedRef.current) return;
      setError(err instanceof ApiClientError ? err.detail : 'Unable to load sequential runs.');
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [experimentId, sequenceId]);

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [experimentId]);

  useEffect(() => {
    if (!selectedRunId) {
      setEvaluation(null);
      return;
    }
    void (async () => {
      try {
        const ev = await getRunEvaluation(selectedRunId);
        if (mountedRef.current) setEvaluation(ev);
      } catch {
        if (mountedRef.current) setEvaluation(null);
      }
    })();
  }, [selectedRunId]);

  const activeRun = useMemo(
    () => runs.find((r) => ACTIVE_STATUSES.has(r.status)) ?? null,
    [runs],
  );
  const selectedRun = useMemo(
    () => runs.find((r) => r.id === selectedRunId) ?? null,
    [runs, selectedRunId],
  );

  // Poll strictly while active; stops on terminal state or unmount.
  useEffect(() => {
    if (!activeRun) return;
    const tid = window.setInterval(() => {
      void (async () => {
        try {
          const updated = await getRun(activeRun.id);
          if (!mountedRef.current) return;
          setRuns((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
          if (updated.status === 'completed' && updated.id === selectedRunId) {
            const ev = await getRunEvaluation(updated.id);
            if (mountedRef.current) setEvaluation(ev);
          }
        } catch {
          // Handled on manual refresh
        }
      })();
    }, 1500);
    return () => window.clearInterval(tid);
  }, [activeRun, selectedRunId]);

  const handleLaunch = async () => {
    if (!sequenceId) {
      setError('Select a validated task sequence before launching sequential training.');
      return;
    }
    if (algorithmId === 'experience_replay') {
      const cap = Number(memoryCapacity);
      if (!Number.isInteger(cap) || cap < 1) {
        setError('Experience Replay memory capacity must be a positive integer (>= 1).');
        return;
      }
    }
    if (algorithmId === 'ewc') {
      const lam = Number(ewcLambda);
      if (!Number.isFinite(lam) || lam < 0 || lam > 1_000_000) {
        setError('EWC lambda must be a finite number between 0 and 1,000,000.');
        return;
      }
      if (fisherSamples.trim()) {
        const fs = Number(fisherSamples);
        if (!Number.isInteger(fs) || fs < 1) {
          setError('Fisher sample limit must be a positive integer (>= 1).');
          return;
        }
      }
      if (ewcStrategy === 'online') {
        const d = Number(onlineDecay);
        if (!Number.isFinite(d) || d <= 0 || d > 1) {
          setError('Online EWC decay (gamma) must be in (0, 1].');
          return;
        }
      }
    }
    if (algorithmId === 'learning_without_forgetting') {
      const t = Number(lwfTemperature);
      if (!Number.isFinite(t) || t <= 0 || t > 100) {
        setError('LwF distillation temperature (T) must be in (0, 100].');
        return;
      }
      const a = Number(lwfDistillWeight);
      if (!Number.isFinite(a) || a < 0 || a > 1000) {
        setError('LwF distillation weight (alpha) must be in [0, 1000].');
        return;
      }
    }
    setSubmitting(true);
    setError(null);
    try {
      const created = await startExperimentRun(experimentId, {
        execution_mode: 'local',
        executor_type: 'sequential_cl',
        random_seed: Number(randomSeed),
        sequential_config: {
          algorithm_id: algorithmId,
          sequence_id: sequenceId,
          model_id: modelId,
          optimizer,
          learning_rate: Number(learningRate),
          batch_size: Number(batchSize),
          epochs_per_task: Number(epochsPerTask),
          device,
          deterministic,
          ...(algorithmId === 'experience_replay'
            ? {
                memory_capacity: Number(memoryCapacity),
                selection_strategy: selectionStrategy,
                replay_ratio: Number(replayRatio),
                replay_batch_size: replayBatchSize.trim() ? Number(replayBatchSize) : null,
              }
            : {}),
          ...(algorithmId === 'ewc'
            ? {
                ewc_strategy: ewcStrategy,
                ewc_lambda: Number(ewcLambda),
                fisher_samples: fisherSamples.trim() ? Number(fisherSamples) : null,
                online_decay: ewcStrategy === 'online' ? Number(onlineDecay) : 0.9,
              }
            : {}),
          ...(algorithmId === 'learning_without_forgetting'
            ? {
                temperature: Number(lwfTemperature),
                distill_weight: Number(lwfDistillWeight),
              }
            : {}),
          ...(algorithmId === 'risk_aware_adaptive_memory'
            ? {
                memory_capacity: Number(memoryCapacity),
                replay_ratio: Number(replayRatio),
                policy_type: raamaPolicy,
                risk_smoothing_beta: Number(raamaBeta),
                risk_sensitivity: Number(raamaSensitivity),
                min_quota_per_task: Number(raamaMinQuota),
                enable_task_age: raamaTaskAge,
                enable_dynamic_rebalancing: true,
              }
            : {}),
        },
      });
      setRuns((prev) => [created, ...prev]);
      setSelectedRunId(created.id);
      toast({
        variant: 'info',
        title: `${algorithmId} Run #${created.run_number} queued`,
        description:
          algorithmId === 'experience_replay'
            ? `Bounded memory=${memoryCapacity} (${selectionStrategy}), fresh optimizer per task.`
            : algorithmId === 'ewc'
              ? `EWC (${ewcStrategy}, lambda=${ewcLambda}), empirical Fisher from training data only.`
              : algorithmId === 'learning_without_forgetting'
                ? `LwF (T=${lwfTemperature}, alpha=${lwfDistillWeight}), frozen teacher distillation.`
                : 'Fresh optimizer per task, zero replay/EWC/LwF.',
      });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.detail : 'Failed to launch sequential run.');
    } finally {
      setSubmitting(false);
    }
  };

  const summary = useMemo(
    () => (selectedRun?.result_summary ?? {}) as Record<string, unknown>,
    [selectedRun],
  );
  const taskIds = Array.isArray(summary.task_ids) ? (summary.task_ids as string[]) : [];
  const perTaskTraining = Array.isArray(summary.per_task_training)
    ? (summary.per_task_training as Record<string, unknown>[])
    : [];
  const memUsage = useMemo(
    () => (summary.memory_usage ?? {}) as Record<string, unknown>,
    [summary],
  );
  const memChartData = useMemo(() => {
    const counts = (memUsage.per_task_counts ?? {}) as Record<string, number>;
    return Object.entries(counts).map(([taskKey, count]) => ({
      task: taskKey,
      stored: count,
    }));
  }, [memUsage]);

  const accuracyMatrix = evaluation?.evaluation_matrix ?? [];
  const stageMetrics = evaluation?.stage_metrics ?? [];

  const statusVariant = (status: string): BadgeVariant =>
    status === 'completed'
      ? 'success'
      : status === 'failed'
        ? 'error'
        : status === 'running'
          ? 'violet'
          : 'neutral';

  const isErRun = summary.algorithm_id === 'experience_replay';
  const isEwcRun = summary.algorithm_id === 'ewc';
  const isLwfRun = summary.algorithm_id === 'learning_without_forgetting';
  const isRaamaRun = summary.algorithm_id === 'risk_aware_adaptive_memory';
  const raamaState = useMemo(
    () => (summary.raama_state ?? {}) as Record<string, unknown>,
    [summary],
  );
  const raamaAllocHistory = useMemo(
    () =>
      Array.isArray(raamaState.allocation_history)
        ? (raamaState.allocation_history as Record<string, unknown>[])
        : [],
    [raamaState],
  );
  const raamaRisks = useMemo(
    () => (raamaState.current_risk_scores ?? {}) as Record<string, number>,
    [raamaState],
  );
  const lwfState = useMemo(
    () => (summary.lwf_state ?? {}) as Record<string, unknown>,
    [summary],
  );
  const teacherHistory = useMemo(
    () =>
      Array.isArray(lwfState.teacher_history)
        ? (lwfState.teacher_history as Record<string, unknown>[])
        : [],
    [lwfState],
  );
  const ewcState = useMemo(
    () => (summary.ewc_state ?? {}) as Record<string, unknown>,
    [summary],
  );
  const fisherHistory = useMemo(
    () =>
      Array.isArray(ewcState.fisher_history)
        ? (ewcState.fisher_history as Record<string, unknown>[])
        : [],
    [ewcState],
  );
  const totalFisherSeconds = useMemo(
    () =>
      fisherHistory.reduce(
        (acc, item) => acc + (typeof item.estimation_seconds === 'number' ? item.estimation_seconds : 0),
        0,
      ),
    [fisherHistory],
  );
  const configuredCap = typeof memUsage.max_capacity === 'number' ? memUsage.max_capacity : 0;
  const actualOcc =
    typeof memUsage.occupancy === 'number'
      ? memUsage.occupancy
      : typeof memUsage.samples_stored === 'number'
        ? memUsage.samples_stored
        : 0;
  const utilPct = configuredCap > 0 ? Math.min(100, (actualOcc / configuredCap) * 100) : 0;

  return (
    <Card className="space-y-5 p-5">
      <div className="flex flex-col gap-3 border-b border-border-subtle pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="flex items-center gap-1.5 text-[15px] font-semibold text-text-primary">
              <GitBranch className="h-4 w-4 text-accent-violet" aria-hidden="true" />
              Sequential Continual-Learning Baselines
            </h3>
            <Badge variant="violet" size="sm" dot>
              {algorithmId}
            </Badge>
            <Badge variant="neutral" size="sm">
              Fresh Optimizer / Task
            </Badge>
          </div>
          <p className="text-[12.5px] text-text-secondary">
            Compare <strong>Naive Fine-tuning</strong> (0 memory),{' '}
            <strong>Experience Replay</strong> (bounded buffer),{' '}
            <strong>EWC</strong> (diagonal empirical Fisher penalty), and{' '}
            <strong>LwF</strong> (frozen teacher distillation, shared classification head)
            under the exact same sequence, initialization, optimizer policy, and test splits.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Play className="h-3.5 w-3.5" />}
            disabled={submitting || Boolean(activeRun)}
            onClick={() => void handleLaunch()}
          >
            {submitting
              ? 'Submitting…'
              : activeRun
                ? `Run #${activeRun.run_number} Running`
                : algorithmId === 'experience_replay'
                  ? 'Run Experience Replay'
                  : algorithmId === 'ewc'
                    ? 'Run EWC'
                    : algorithmId === 'learning_without_forgetting'
                      ? 'Run LwF'
                      : algorithmId === 'risk_aware_adaptive_memory'
                        ? 'Run RAAMA'
                        : 'Run Naive Fine-tuning'}
          </Button>
          <Button
            variant="danger"
            size="sm"
            leftIcon={<Ban className="h-3.5 w-3.5" />}
            disabled={!activeRun}
            onClick={() => activeRun && void cancelRun(activeRun.id)}
          >
            Cancel
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />}
            onClick={() => void loadData()}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Config Form */}
      <div className="space-y-3 rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select
            label="Algorithm"
            value={algorithmId}
            onChange={(e) => setAlgorithmId(e.target.value as typeof algorithmId)}
            options={[
              { value: 'experience_replay', label: 'Experience Replay (Bounded Memory)' },
              { value: 'risk_aware_adaptive_memory', label: 'RAAMA — Adaptive Memory (Experimental)' },
              { value: 'ewc', label: 'Elastic Weight Consolidation (EWC)' },
              { value: 'learning_without_forgetting', label: 'Learning without Forgetting (LwF)' },
              { value: 'naive_finetuning', label: 'Naive Fine-tuning (0 Memory)' },
            ]}
          />
          <Select
            label="Validated Task Sequence"
            value={sequenceId}
            onChange={(e) => setSequenceId(e.target.value)}
            options={[
              { value: '', label: sequences.length ? 'Select sequence…' : 'No sequences found' },
              ...sequences.map((s) => ({
                value: s.id,
                label: `${s.name} (${s.validation_status ?? 'unvalidated'})`,
              })),
            ]}
          />
          <Select
            label="Compatible Model"
            value={modelId}
            onChange={(e) => setModelId(e.target.value)}
            options={[
              { value: 'simple_mlp', label: 'SimpleMLP' },
              { value: 'logistic_regression', label: 'LogisticRegressionClassifier' },
            ]}
          />
          <Select
            label="Optimizer (Reset Per Task)"
            value={optimizer}
            onChange={(e) => setOptimizer(e.target.value as typeof optimizer)}
            options={[
              { value: 'adam', label: 'Adam' },
              { value: 'adamw', label: 'AdamW' },
              { value: 'sgd', label: 'SGD (momentum=0.9)' },
            ]}
          />
          <Input label="Learning Rate" type="number" step="0.001" value={learningRate} onChange={(e) => setLearningRate(e.target.value)} />
          <Input label="Epochs / Task" type="number" min="1" max="200" value={epochsPerTask} onChange={(e) => setEpochsPerTask(e.target.value)} />
          <Input label="Batch Size" type="number" min="1" max="1024" value={batchSize} onChange={(e) => setBatchSize(e.target.value)} />
          <Input label="Random Seed" type="number" min="0" value={randomSeed} onChange={(e) => setRandomSeed(e.target.value)} />
        </div>

        {algorithmId === 'experience_replay' && (
          <div className="grid grid-cols-1 gap-3 border-t border-border-muted pt-3 sm:grid-cols-2 lg:grid-cols-4">
            <Input
              label="Memory Capacity (examples)"
              type="number"
              min="1"
              value={memoryCapacity}
              onChange={(e) => setMemoryCapacity(e.target.value)}
              helperText="Strict upper bound on stored samples"
            />
            <Select
              label="Selection Strategy"
              value={selectionStrategy}
              onChange={(e) => setSelectionStrategy(e.target.value as typeof selectionStrategy)}
              options={[
                { value: 'reservoir_sampling', label: 'Reservoir Sampling (Algorithm R)' },
                { value: 'random_per_task', label: 'Random Per-Task Quota' },
              ]}
            />
            <Input
              label="Replay Ratio (× current batch)"
              type="number"
              step="0.25"
              min="0.1"
              max="5"
              value={replayRatio}
              onChange={(e) => setReplayRatio(e.target.value)}
            />
            <Input
              label="Explicit Replay Batch (opt.)"
              type="number"
              min="1"
              placeholder="Overrides ratio"
              value={replayBatchSize}
              onChange={(e) => setReplayBatchSize(e.target.value)}
            />
          </div>
        )}

        {algorithmId === 'ewc' && (
          <div className="grid grid-cols-1 gap-3 border-t border-border-muted pt-3 sm:grid-cols-2 lg:grid-cols-4">
            <Select
              label="EWC Strategy"
              value={ewcStrategy}
              onChange={(e) => setEwcStrategy(e.target.value as typeof ewcStrategy)}
              options={[
                { value: 'separate', label: 'Separate-Task EWC (O(T·|θ|))' },
                { value: 'online', label: 'Online EWC (O(|θ|))' },
              ]}
            />
            <Input
              label="Regularization Strength (λ)"
              type="number"
              min="0"
              max="1000000"
              step="10"
              value={ewcLambda}
              onChange={(e) => setEwcLambda(e.target.value)}
              helperText="Classification tasks only"
            />
            <Input
              label="Fisher Samples Cap (opt.)"
              type="number"
              min="1"
              placeholder="All train examples"
              value={fisherSamples}
              onChange={(e) => setFisherSamples(e.target.value)}
              helperText="Estimated from train split only"
            />
            {ewcStrategy === 'online' ? (
              <Input
                label="Online Decay (γ)"
                type="number"
                min="0.01"
                max="1"
                step="0.05"
                value={onlineDecay}
                onChange={(e) => setOnlineDecay(e.target.value)}
                helperText="Decays consolidated Fisher"
              />
            ) : (
              <div className="flex items-end pb-1 text-[11px] text-text-muted">
                Retains separate Fisher &amp; anchor snapshots per task boundary.
              </div>
            )}
          </div>
        )}

        {algorithmId === 'learning_without_forgetting' && (
          <div className="grid grid-cols-1 gap-3 border-t border-border-muted pt-3 sm:grid-cols-2 lg:grid-cols-4">
            <Input
              label="Distillation Temperature (T)"
              type="number"
              min="0.1"
              max="100"
              step="0.5"
              value={lwfTemperature}
              onChange={(e) => setLwfTemperature(e.target.value)}
              helperText="Scales softmax logits (T² · KL)"
            />
            <Input
              label="Distillation Weight (α)"
              type="number"
              min="0"
              max="1000"
              step="0.25"
              value={lwfDistillWeight}
              onChange={(e) => setLwfDistillWeight(e.target.value)}
              helperText="L_total = L_current + α · L_KD"
            />
            <div className="flex items-end pb-1 text-[11px] text-text-muted sm:col-span-2">
              Shared-output classification only (Domain-IL / identical-label Task-IL). Distills
              from a frozen previous-task teacher using current-task inputs only; zero exemplars stored.
            </div>
          </div>
        )}

        {algorithmId === 'risk_aware_adaptive_memory' && (
          <div className="grid grid-cols-1 gap-3 border-t border-border-muted pt-3 sm:grid-cols-2 lg:grid-cols-5">
            <Input label="Global Budget (B)" type="number" min="1" value={memoryCapacity} onChange={(e) => setMemoryCapacity(e.target.value)} />
            <Select
              label="Allocation Policy"
              value={raamaPolicy}
              onChange={(e) => setRaamaPolicy(e.target.value as typeof raamaPolicy)}
              options={[
                { value: 'risk_aware', label: 'Risk-Aware' },
                { value: 'uniform', label: 'Uniform Control' },
                { value: 'random', label: 'Random Control' },
              ]}
            />
            <Input label="Risk Sensitivity" type="number" min="0" max="10" step="0.25" value={raamaSensitivity} onChange={(e) => setRaamaSensitivity(e.target.value)} />
            <Input label="EMA Smoothing (β)" type="number" min="0" max="0.99" step="0.1" value={raamaBeta} onChange={(e) => setRaamaBeta(e.target.value)} />
            <div className="flex flex-col justify-end gap-2">
              <Input label="Min Quota" type="number" min="0" value={raamaMinQuota} onChange={(e) => setRaamaMinQuota(e.target.value)} />
              <Switch checked={raamaTaskAge} onChange={setRaamaTaskAge} label="Task age weight" />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-4 border-t border-border-muted pt-2.5">
          <Select
            aria-label="Device"
            value={device}
            onChange={(e) => setDevice(e.target.value as typeof device)}
            options={[
              { value: 'cpu', label: 'CPU' },
              { value: 'auto', label: 'Auto' },
              { value: 'cuda', label: 'CUDA' },
            ]}
            className="w-28"
          />
          <Switch checked={deterministic} onChange={setDeterministic} label="Deterministic mode" />
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-[var(--nf-radius-md)] border border-status-error-border bg-status-error-soft px-3.5 py-2.5 text-[12px] text-status-error">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {runs.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {runs.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedRunId(r.id)}
                className={cn(
                  'inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--nf-radius-sm)] border px-2.5 py-1 font-mono text-[11.5px]',
                  r.id === selectedRunId
                    ? 'border-accent-violet bg-accent-violet-soft text-accent-violet'
                    : 'border-border-subtle bg-bg-canvas text-text-secondary hover:text-text-primary',
                )}
              >
                <span>Run #{r.run_number}</span>
                <Badge variant={statusVariant(r.status)} size="sm">
                  {r.status}
                </Badge>
              </button>
            ))}
          </div>

          {selectedRun && (
            <div className="space-y-4 rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas p-4">
              {selectedRun.error_message && (
                <div className="rounded-[var(--nf-radius-sm)] border border-status-error-border bg-status-error-soft px-3 py-2 text-[12px] text-status-error">
                  <strong>Execution Error:</strong> {selectedRun.error_message}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
                <Badge variant="success" size="sm" dot>
                  <CheckCircle2 className="mr-1 h-3 w-3" aria-hidden="true" />
                  Measured Sequential Result
                </Badge>
                <Badge variant="violet" size="sm">
                  {String(summary.algorithm_id ?? 'sequential_cl')}
                </Badge>
                <span className="font-mono text-text-muted">
                  model_init_count: {String(summary.model_init_count ?? '—')} · stored:{' '}
                  {actualOcc}
                  {configuredCap > 0 ? `/${configuredCap}` : ''} · progress:{' '}
                  {Math.round(selectedRun.progress)}%
                </span>
              </div>

              <Tabs
                ariaLabel="Sequential evaluation inspector"
                activeId={tab}
                onChange={setTab}
                items={[
                  { id: 'matrix', label: 'Evaluation Matrix (Test Splits)' },
                  { id: 'training', label: 'Per-Task Train/Val Curves' },
                  {
                    id: 'memory',
                    label: isEwcRun
                      ? 'EWC State & Memory'
                      : isLwfRun
                        ? 'Teacher–Student & Memory'
                        : isRaamaRun
                          ? 'Adaptive Risk & Allocation'
                          : 'Memory Utilization',
                    icon: <HardDrive className="h-3.5 w-3.5" />,
                  },
                  { id: 'metrics', label: 'Retention Metrics (A_T / BWT / F_T)' },
                ]}
              />

              {tab === 'matrix' && (
                <div className="space-y-2">
                  {accuracyMatrix.length === 0 ? (
                    <p className="text-[12px] text-text-muted">
                      Evaluation matrix awaiting completed task boundaries (no fabricated values).
                    </p>
                  ) : (
                    <div className="overflow-x-auto rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-base">
                      <table className="w-full text-center font-mono text-[12px]">
                        <thead className="border-b border-border-subtle bg-bg-surface text-text-muted">
                          <tr>
                            <th className="px-3 py-2 text-left">After Stage \ Eval Task</th>
                            {taskIds.map((t, j) => (
                              <th key={t} className="px-3 py-2">
                                T{j}: {t}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border-muted">
                          {accuracyMatrix.map((row, i) => (
                            <tr key={i}>
                              <th className="px-3 py-2 text-left text-text-secondary">
                                After T{i}
                              </th>
                              {row.map((val, j) => (
                                <td
                                  key={j}
                                  className={cn(
                                    'px-3 py-2 tabular-nums',
                                    val === null
                                      ? 'text-text-muted'
                                      : i === j
                                        ? 'bg-accent-violet-soft font-semibold text-accent-violet'
                                        : 'text-accent-cyan',
                                  )}
                                >
                                  {val === null ? '—' : formatPct(val)}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {tab === 'training' && (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {perTaskTraining.map((pt) => {
                    const history = (pt.epoch_history ?? []) as Record<string, unknown>[];
                    return (
                      <div key={String(pt.task_key)} className="space-y-2 rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-surface p-3">
                        <div className="flex items-center justify-between text-[12px]">
                          <strong className="font-mono text-text-primary">
                            T{String(pt.position)}: {String(pt.task_key)}
                          </strong>
                          <span className="font-mono text-[10.5px] text-text-muted">
                            {isEwcRun
                              ? `ewc_pen: ${formatNum(pt.final_ewc_penalty, 4)} · ckpt: ${String(pt.checkpoint_name)}`
                              : isLwfRun
                                ? `kd: ${formatNum(pt.final_distill_loss, 4)} · teacher: ${String(pt.teacher_checkpoint_name ?? 'none')} · student: ${String(pt.checkpoint_name)}`
                                : `replayed: ${String(pt.replayed_samples_during_task ?? 0)} · ckpt: ${String(pt.checkpoint_name)}`}
                          </span>
                        </div>
                        <div className="h-44 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={history} margin={{ top: 6, right: 12, left: 0, bottom: 2 }}>
                              <CartesianGrid stroke="#29334A" strokeDasharray="3 3" />
                              <XAxis dataKey="epoch" stroke="#68748C" fontSize={10.5} />
                              <YAxis stroke="#68748C" fontSize={10.5} width={44} />
                              <RechartsTooltip contentStyle={{ backgroundColor: '#151E31', border: '1px solid #29334A', borderRadius: 8, fontSize: 11.5 }} />
                              <Legend wrapperStyle={{ fontSize: 10.5 }} />
                              <Line type="monotone" dataKey="train_loss" name="Train Loss" stroke="#9275FF" strokeWidth={2} dot={false} />
                              <Line type="monotone" dataKey="val_loss" name="Val Loss" stroke="#45D5D0" strokeWidth={2} dot={false} />
                              {isEwcRun && (
                                <Line type="monotone" dataKey="ewc_penalty" name="EWC Penalty" stroke="#E8B65A" strokeWidth={1.5} strokeDasharray="4 3" dot={false} />
                              )}
                              {isLwfRun && (
                                <>
                                  <Line type="monotone" dataKey="distill_loss" name="Distill Loss (L_KD)" stroke="#E8B65A" strokeWidth={1.5} strokeDasharray="4 3" dot={false} />
                                  <Line type="monotone" dataKey="total_loss" name="Total Loss" stroke="#38B98B" strokeWidth={1.5} dot={false} />
                                </>
                              )}
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {tab === 'memory' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-surface p-3">
                      <p className="text-[10.5px] uppercase text-text-muted">Configured Capacity</p>
                      <p className="mt-1 font-mono text-[17px] font-semibold text-text-primary tabular-nums">
                        {isErRun ? configuredCap : 0}
                      </p>
                    </div>
                    <div className="rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-surface p-3">
                      <p className="text-[10.5px] uppercase text-text-muted">Actual Occupancy</p>
                      <p className="mt-1 font-mono text-[17px] font-semibold text-accent-violet tabular-nums">
                        {actualOcc}
                      </p>
                    </div>
                    <div className="rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-surface p-3">
                      <p className="text-[10.5px] uppercase text-text-muted">Total Replayed</p>
                      <p className="mt-1 font-mono text-[17px] font-semibold text-accent-cyan tabular-nums">
                        {String(memUsage.total_replayed_samples ?? 0)}
                      </p>
                    </div>
                    <div className="rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-surface p-3">
                      <p className="text-[10.5px] uppercase text-text-muted">Est. Buffer Bytes</p>
                      <p className="mt-1 font-mono text-[17px] font-semibold text-text-primary tabular-nums">
                        {String(memUsage.estimated_bytes ?? 0)} B
                      </p>
                    </div>
                  </div>

                  {isErRun && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11.5px] text-text-secondary">
                        <span>
                          Strategy:{' '}
                          <code className="font-mono text-text-primary">
                            {String(memUsage.selection_strategy ?? 'reservoir_sampling')}
                          </code>
                        </span>
                        <span className="font-mono tabular-nums">
                          {utilPct.toFixed(1)}% utilized ({actualOcc} / {configuredCap})
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-bg-elevated">
                        <div
                          className="h-full rounded-full bg-accent-violet transition-all duration-300"
                          style={{ width: `${utilPct}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {isEwcRun && (
                    <div className="space-y-3 rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-surface p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[12px] font-medium text-text-primary">
                          Diagonal Empirical Fisher &amp; Regularization Telemetry (Measured)
                        </p>
                        <Badge variant="violet" size="sm">
                          strategy: {String(ewcState.ewc_strategy ?? 'separate')} · λ={String(ewcState.ewc_lambda ?? '—')}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div>
                          <p className="text-[10.5px] uppercase text-text-muted">Stored Snapshots</p>
                          <p className="mt-0.5 font-mono text-[15px] font-semibold text-accent-violet tabular-nums">
                            {String(ewcState.stored_task_estimates ?? 0)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10.5px] uppercase text-text-muted">Tracked Params</p>
                          <p className="mt-0.5 font-mono text-[15px] font-semibold text-text-primary tabular-nums">
                            {String(ewcState.tracked_parameter_count ?? 0)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10.5px] uppercase text-text-muted">Fisher Est. Time</p>
                          <p className="mt-0.5 font-mono text-[15px] font-semibold text-accent-cyan tabular-nums">
                            {fisherHistory.length > 0 ? `${totalFisherSeconds.toFixed(4)}s` : '—'}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10.5px] uppercase text-text-muted">Last EWC Penalty</p>
                          <p className="mt-0.5 font-mono text-[15px] font-semibold text-text-primary tabular-nums">
                            {formatNum(ewcState.last_penalty_value, 4)}
                          </p>
                        </div>
                      </div>
                      {fisherHistory.length > 0 && (
                        <div className="overflow-x-auto rounded-[var(--nf-radius-sm)] border border-border-muted bg-bg-base">
                          <table className="w-full text-left font-mono text-[11px]">
                            <thead className="border-b border-border-subtle bg-bg-surface text-text-muted">
                              <tr>
                                <th className="px-2.5 py-1.5">Task</th>
                                <th className="px-2.5 py-1.5">Train Samples</th>
                                <th className="px-2.5 py-1.5">Fisher Mean</th>
                                <th className="px-2.5 py-1.5">Fisher Max</th>
                                <th className="px-2.5 py-1.5">Est. Time</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border-muted">
                              {fisherHistory.map((fh, idx) => (
                                <tr key={idx}>
                                  <td className="px-2.5 py-1.5 text-text-primary">
                                    T{String(fh.task_index)}: {String(fh.task_id)}
                                  </td>
                                  <td className="px-2.5 py-1.5 tabular-nums">{String(fh.num_samples_used)}</td>
                                  <td className="px-2.5 py-1.5 tabular-nums">{formatNum(fh.fisher_mean, 6)}</td>
                                  <td className="px-2.5 py-1.5 tabular-nums">{formatNum(fh.fisher_max, 6)}</td>
                                  <td className="px-2.5 py-1.5 tabular-nums">{formatNum(fh.estimation_seconds, 4)}s</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {isLwfRun && (
                    <div className="space-y-3 rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-surface p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[12px] font-medium text-text-primary">
                          Frozen Teacher–Student Distillation Telemetry (Measured)
                        </p>
                        <Badge variant="violet" size="sm">
                          T={String(lwfState.temperature ?? '—')} · α={String(lwfState.distill_weight ?? '—')}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div>
                          <p className="text-[10.5px] uppercase text-text-muted">Teacher Status</p>
                          <p className="mt-0.5 font-mono text-[15px] font-semibold text-accent-cyan">
                            {lwfState.has_frozen_teacher ? 'Frozen' : 'None'}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10.5px] uppercase text-text-muted">Last Sup. Loss</p>
                          <p className="mt-0.5 font-mono text-[15px] font-semibold text-text-primary tabular-nums">
                            {formatNum(lwfState.last_supervised_loss, 4)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10.5px] uppercase text-text-muted">Last L_KD</p>
                          <p className="mt-0.5 font-mono text-[15px] font-semibold text-accent-violet tabular-nums">
                            {formatNum(lwfState.last_distill_loss, 4)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10.5px] uppercase text-text-muted">Last Total Loss</p>
                          <p className="mt-0.5 font-mono text-[15px] font-semibold text-text-primary tabular-nums">
                            {formatNum(lwfState.last_total_loss, 4)}
                          </p>
                        </div>
                      </div>
                      {teacherHistory.length > 0 && (
                        <div className="overflow-x-auto rounded-[var(--nf-radius-sm)] border border-border-muted bg-bg-base">
                          <table className="w-full text-left font-mono text-[11px]">
                            <thead className="border-b border-border-subtle bg-bg-surface text-text-muted">
                              <tr>
                                <th className="px-2.5 py-1.5">Snapshot Source</th>
                                <th className="px-2.5 py-1.5">Output Dim</th>
                                <th className="px-2.5 py-1.5">Parameters</th>
                                <th className="px-2.5 py-1.5">Teacher Bytes</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border-muted">
                              {teacherHistory.map((th, idx) => (
                                <tr key={idx}>
                                  <td className="px-2.5 py-1.5 text-text-primary">
                                    T{String(th.source_task_index)}: {String(th.source_task_id)}
                                  </td>
                                  <td className="px-2.5 py-1.5 tabular-nums">{String(th.output_dim)}</td>
                                  <td className="px-2.5 py-1.5 tabular-nums">{String(th.parameter_count)}</td>
                                  <td className="px-2.5 py-1.5 tabular-nums">{String(th.teacher_state_bytes)} B</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                      <p className="text-[11px] text-text-muted">
                        Distillation uses current-task inputs only ({String(lwfState.output_compatibility ?? 'shared_classification_head')}). Zero raw historical examples stored.
                      </p>
                    </div>
                  )}

                  {isRaamaRun && (
                    <div className="space-y-3 rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-surface p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[12px] font-medium text-text-primary">
                          RAAMA Retained-Probe Forgetting Risk &amp; Rebalancing Telemetry (Experimental)
                        </p>
                        <Badge variant="violet" size="sm">
                          policy: {String(raamaState.policy_type ?? 'risk_aware')}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-text-muted">
                        Proxy disclaimer: Retained-probe degradation is an uncalibrated relative
                        priority signal, NOT population-level forgetting probability.
                        Evicted examples cannot be recovered.
                      </p>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div>
                          <p className="text-[10.5px] uppercase text-text-muted">Inserted / Evicted</p>
                          <p className="mt-0.5 font-mono text-[14px] font-semibold text-text-primary tabular-nums">
                            {String(memUsage.total_inserted ?? 0)} / {String(memUsage.total_evicted ?? 0)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10.5px] uppercase text-text-muted">Probe Time</p>
                          <p className="mt-0.5 font-mono text-[14px] font-semibold text-accent-cyan tabular-nums">
                            {String(raamaState.probe_seconds_total ?? 0)}s
                          </p>
                        </div>
                        <div>
                          <p className="text-[10.5px] uppercase text-text-muted">Rebalance Time</p>
                          <p className="mt-0.5 font-mono text-[14px] font-semibold text-text-primary tabular-nums">
                            {String(raamaState.rebalance_seconds_total ?? 0)}s
                          </p>
                        </div>
                        <div>
                          <p className="text-[10.5px] uppercase text-text-muted">Temp Rebalance</p>
                          <p className="mt-0.5 font-mono text-[14px] font-semibold text-text-primary tabular-nums">
                            {String(memUsage.last_rebalance_temp_bytes ?? 0)} B
                          </p>
                        </div>
                      </div>
                      {Object.keys(raamaRisks).length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {Object.entries(raamaRisks).map(([tid, score]) => (
                            <Badge key={tid} variant="neutral" size="sm">
                              {tid} risk proxy: {score.toFixed(4)}
                            </Badge>
                          ))}
                        </div>
                      )}
                      {raamaAllocHistory.length > 0 && (
                        <div className="overflow-x-auto rounded-[var(--nf-radius-sm)] border border-border-muted bg-bg-base">
                          <table className="w-full text-left font-mono text-[11px]">
                            <thead className="border-b border-border-subtle bg-bg-surface text-text-muted">
                              <tr>
                                <th className="px-2.5 py-1.5">Stage</th>
                                <th className="px-2.5 py-1.5">Target Quotas</th>
                                <th className="px-2.5 py-1.5">Evicted</th>
                                <th className="px-2.5 py-1.5">Policy Explanation</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border-muted">
                              {raamaAllocHistory.map((ev, idx) => (
                                <tr key={idx}>
                                  <td className="px-2.5 py-1.5 text-text-primary">T{String(ev.stage_index)}</td>
                                  <td className="px-2.5 py-1.5">{JSON.stringify(ev.target_quotas)}</td>
                                  <td className="px-2.5 py-1.5 tabular-nums">{String(ev.evicted_total ?? 0)}</td>
                                  <td className="px-2.5 py-1.5 font-sans text-text-secondary">{String(ev.reason)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {memChartData.length > 0 ? (
                    <div className="space-y-2 rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-surface p-3">
                      <p className="text-[12px] font-medium text-text-primary">
                        Stored Replay Examples by Task (Measured)
                      </p>
                      <div className="h-44 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={memChartData} margin={{ top: 6, right: 16, left: 0, bottom: 2 }}>
                            <CartesianGrid stroke="#29334A" strokeDasharray="3 3" />
                            <XAxis dataKey="task" stroke="#68748C" fontSize={11} />
                            <YAxis stroke="#68748C" fontSize={11} width={40} allowDecimals={false} />
                            <RechartsTooltip contentStyle={{ backgroundColor: '#151E31', border: '1px solid #29334A', borderRadius: 8, fontSize: 12 }} />
                            <Bar dataKey="stored" name="Stored Examples" fill="#9275FF" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  ) : isEwcRun ? (
                    <p className="text-[12px] text-text-muted">
                      Zero raw training examples retained in memory (EWC stores Fisher importance &amp; anchor parameter tensors instead).
                    </p>
                  ) : isLwfRun ? (
                    <p className="text-[12px] text-text-muted">
                      Zero raw training examples retained in memory (LwF retains one frozen teacher model snapshot of size {String(lwfState.teacher_state_bytes ?? 0)} B).
                    </p>
                  ) : (
                    <p className="text-[12px] text-text-muted">
                      Zero historical examples retained in memory (Naive Fine-tuning or empty buffer).
                    </p>
                  )}
                </div>
              )}

              {tab === 'metrics' && (
                <div className="overflow-x-auto rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-base">
                  <table className="w-full text-left font-mono text-[12px]">
                    <thead className="border-b border-border-subtle bg-bg-surface text-text-muted">
                      <tr>
                        <th className="px-3 py-2">Stage</th>
                        <th className="px-3 py-2">Avg Acc (A_T)</th>
                        <th className="px-3 py-2">BWT_T</th>
                        <th className="px-3 py-2">Forgetting (F_T)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-muted">
                      {stageMetrics.map((sm, idx) => (
                        <tr key={idx}>
                          <td className="px-3 py-2 text-text-primary">After T{String(sm.stage_index)}</td>
                          <td className="px-3 py-2 text-accent-violet tabular-nums">{formatPct(sm.average_accuracy)}</td>
                          <td className="px-3 py-2 text-text-secondary tabular-nums">{formatNum(sm.backward_transfer)}</td>
                          <td className="px-3 py-2 text-accent-cyan tabular-nums">{formatNum(sm.forgetting_measure)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
