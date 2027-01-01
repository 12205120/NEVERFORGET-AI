import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Ban,
  Box,
  Clock,
  Cpu,
  FileJson,
  LineChart as LineChartIcon,
  Play,
  RefreshCw,
  ScrollText,
  ShieldCheck,
  SlidersHorizontal,
  Terminal,
} from 'lucide-react';
import {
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
  getRunArtifacts,
  getRunLogs,
  getRunReproducibility,
  getSystemHardware,
  listDatasets,
  listExperimentRuns,
  listRegisteredMlModels,
  startExperimentRun,
  type ApiDataset,
  type ApiExecutorType,
  type ApiExperimentRun,
  type ApiHardwareInfoResponse,
  type ApiRegisteredModelSpec,
  type ApiRunArtifact,
  type ApiRunLogEntry,
  type ApiRunReproducibility,
  type ApiRunStatus,
} from '@/api';
import type { BadgeVariant } from '@/types';
import { cn } from '@/lib/cn';
import {
  Badge,
  Button,
  Card,
  ConfirmationDialog,
  EmptyState,
  Input,
  Select,
  Switch,
  Tabs,
  useToast,
} from '@/components/ui';

const TERMINAL_STATUSES = new Set<ApiRunStatus>(['completed', 'failed', 'cancelled']);
const ACTIVE_STATUSES = new Set<ApiRunStatus>([
  'queued',
  'validating',
  'preparing',
  'running',
  'cancelling',
]);

const RUN_STATUS_META: Record<
  ApiRunStatus,
  { label: string; variant: BadgeVariant }
> = {
  queued: { label: 'Queued', variant: 'neutral' },
  validating: { label: 'Validating', variant: 'cyan' },
  preparing: { label: 'Preparing', variant: 'cyan' },
  running: { label: 'Running', variant: 'violet' },
  completed: { label: 'Completed', variant: 'success' },
  failed: { label: 'Failed', variant: 'error' },
  cancelling: { label: 'Cancelling', variant: 'warning' },
  cancelled: { label: 'Cancelled', variant: 'warning' },
};

const LOG_LEVEL_CLASS: Record<string, string> = {
  INFO: 'text-accent-cyan',
  WARNING: 'text-status-warning',
  ERROR: 'text-status-error',
};

function formatTimestamp(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatMetric(value: unknown, digits = 4): string {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value.toFixed(digits);
  }
  return '—';
}

interface EpochMetricRow {
  epoch: number;
  loss?: number;
  accuracy?: number;
  mse?: number;
  rmse?: number;
  mae?: number;
}

export interface ExperimentRunsPanelProps {
  experimentId: string;
}

export function ExperimentRunsPanel({ experimentId }: ExperimentRunsPanelProps) {
  const { toast } = useToast();

  // Runtime & catalog metadata
  const [hardware, setHardware] = useState<ApiHardwareInfoResponse | null>(null);
  const [hardwareError, setHardwareError] = useState<string | null>(null);
  const [registeredModels, setRegisteredModels] = useState<ApiRegisteredModelSpec[]>([]);
  const [datasets, setDatasets] = useState<ApiDataset[]>([]);

  // Runs state
  const [runs, setRuns] = useState<ApiExperimentRun[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<string>('progress');
  const [logs, setLogs] = useState<ApiRunLogEntry[]>([]);
  const [logsTotal, setLogsTotal] = useState(0);
  const [artifacts, setArtifacts] = useState<ApiRunArtifact[]>([]);
  const [repro, setRepro] = useState<ApiRunReproducibility | null>(null);

  // Submission controls
  const [executorMode, setExecutorMode] = useState<ApiExecutorType>('pytorch_trainer');
  const [showTrainingForm, setShowTrainingForm] = useState(false);
  const [modelId, setModelId] = useState('simple_mlp');
  const [datasetId, setDatasetId] = useState('');
  const [targetColumn, setTargetColumn] = useState('');
  const [taskType, setTaskType] = useState<'classification' | 'binary_classification' | 'regression'>('classification');
  const [valSplit, setValSplit] = useState('0.2');
  const [optimizer, setOptimizer] = useState<'adam' | 'adamw' | 'sgd'>('adam');
  const [learningRate, setLearningRate] = useState('0.01');
  const [batchSize, setBatchSize] = useState('16');
  const [epochs, setEpochs] = useState('10');
  const [randomSeed, setRandomSeed] = useState('42');
  const [devicePref, setDevicePref] = useState<'auto' | 'cpu' | 'cuda'>('auto');
  const [deterministic, setDeterministic] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Async flags
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadRuntimeMetadata = useCallback(async () => {
    try {
      const [hw, mlModels, dsRes] = await Promise.all([
        getSystemHardware(),
        listRegisteredMlModels(),
        listDatasets({ limit: 100 }),
      ]);
      if (!mountedRef.current) return;
      setHardware(hw);
      setHardwareError(null);
      setRegisteredModels(mlModels);
      setDatasets(dsRes.items);
      if (!datasetId) {
        const firstValid = dsRes.items.find(
          (d) => d.validation_status === 'valid' && (d.file_format === 'csv' || d.file_format === 'jsonl'),
        );
        if (firstValid) {
          setDatasetId(firstValid.id);
          if (firstValid.target_column) {
            setTargetColumn(firstValid.target_column);
          }
        }
      }
    } catch (err) {
      if (!mountedRef.current) return;
      setHardwareError(
        err instanceof ApiClientError
          ? err.detail
          : 'Hardware probe unavailable (backend offline).',
      );
    }
  }, [datasetId]);

  const loadRunDetails = useCallback(async (runId: string) => {
    try {
      const [detail, logsRes, artsRes, reproRes] = await Promise.all([
        getRun(runId),
        getRunLogs(runId, { limit: 250 }),
        getRunArtifacts(runId),
        getRunReproducibility(runId),
      ]);
      if (!mountedRef.current) return;
      setRuns((prev) => {
        const exists = prev.some((r) => r.id === detail.id);
        return exists
          ? prev.map((r) => (r.id === detail.id ? detail : r))
          : [detail, ...prev];
      });
      setLogs(logsRes.items);
      setLogsTotal(logsRes.total);
      setArtifacts(artsRes);
      setRepro(reproRes);
    } catch (err) {
      if (!mountedRef.current) return;
      if (err instanceof ApiClientError && err.status === 404) return;
      setError(
        err instanceof ApiClientError
          ? err.detail
          : 'Failed to load run details from backend.',
      );
    }
  }, []);

  const loadRuns = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const res = await listExperimentRuns(experimentId, { limit: 50 });
        if (!mountedRef.current) return;
        setRuns(res.items);
        setSelectedRunId((prev) => {
          if (prev && res.items.some((r) => r.id === prev)) return prev;
          return res.items[0]?.id ?? null;
        });
      } catch (err) {
        if (!mountedRef.current) return;
        setError(
          err instanceof ApiClientError
            ? err.detail
            : 'Unable to reach orchestration API.',
        );
      } finally {
        if (mountedRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [experimentId],
  );

  useEffect(() => {
    void loadRuntimeMetadata();
    void loadRuns(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [experimentId]);

  useEffect(() => {
    if (!selectedRunId) {
      setLogs([]);
      setLogsTotal(0);
      setArtifacts([]);
      setRepro(null);
      return;
    }
    void loadRunDetails(selectedRunId);
  }, [selectedRunId, loadRunDetails]);

  const activeRun = useMemo(
    () => runs.find((r) => ACTIVE_STATUSES.has(r.status)) ?? null,
    [runs],
  );

  const selectedRun = useMemo(
    () => runs.find((r) => r.id === selectedRunId) ?? null,
    [runs, selectedRunId],
  );

  const selectedDataset = useMemo(
    () => datasets.find((d) => d.id === datasetId) ?? null,
    [datasets, datasetId],
  );

  const executableModels = useMemo(
    () =>
      registeredModels.filter((m) => m.supported_tasks.includes(taskType)),
    [registeredModels, taskType],
  );

  // Poll ONLY while an active run is in flight; strictly stops on terminal state or unmount.
  useEffect(() => {
    if (!activeRun) return;
    const pollTargetId = activeRun.id;
    const timer = window.setInterval(() => {
      void (async () => {
        try {
          const updated = await getRun(pollTargetId);
          if (!mountedRef.current) return;
          setRuns((prev) =>
            prev.map((r) => (r.id === updated.id ? updated : r)),
          );
          if (selectedRunId === pollTargetId) {
            const [logsRes, artsRes, reproRes] = await Promise.all([
              getRunLogs(pollTargetId, { limit: 250 }),
              getRunArtifacts(pollTargetId),
              getRunReproducibility(pollTargetId),
            ]);
            if (!mountedRef.current) return;
            setLogs(logsRes.items);
            setLogsTotal(logsRes.total);
            setArtifacts(artsRes);
            setRepro(reproRes);
          }
        } catch {
          // Transient poll failures are surfaced on manual refresh.
        }
      })();
    }, 1500);
    return () => {
      window.clearInterval(timer);
    };
  }, [activeRun, selectedRunId]);

  const handleStartRun = async () => {
    if (submitting || activeRun) return;
    setError(null);
    setFormError(null);

    if (executorMode === 'pytorch_trainer') {
      const parsedValSplit = Number(valSplit);
      const parsedLr = Number(learningRate);
      const parsedBatch = Number(batchSize);
      const parsedEpochs = Number(epochs);
      const parsedSeed = randomSeed.trim() ? Number(randomSeed) : null;

      if (!datasetId) {
        setFormError('Select a validated CSV or JSONL dataset from the managed registry.');
        setShowTrainingForm(true);
        return;
      }
      if (!targetColumn.trim()) {
        setFormError('Specify the target column explicitly (silent guessing is disabled).');
        setShowTrainingForm(true);
        return;
      }
      if (!Number.isFinite(parsedValSplit) || parsedValSplit < 0.05 || parsedValSplit > 0.5) {
        setFormError('Validation split must be between 0.05 and 0.50.');
        setShowTrainingForm(true);
        return;
      }
      if (!Number.isFinite(parsedLr) || parsedLr <= 0 || parsedLr > 10) {
        setFormError('Learning rate must be in (0, 10].');
        setShowTrainingForm(true);
        return;
      }
      if (!Number.isInteger(parsedBatch) || parsedBatch < 1 || parsedBatch > 1024) {
        setFormError('Batch size must be an integer between 1 and 1024.');
        setShowTrainingForm(true);
        return;
      }
      if (!Number.isInteger(parsedEpochs) || parsedEpochs < 1 || parsedEpochs > 200) {
        setFormError('Epochs must be an integer between 1 and 200.');
        setShowTrainingForm(true);
        return;
      }
      if (parsedSeed !== null && (!Number.isInteger(parsedSeed) || parsedSeed < 0)) {
        setFormError('Random seed must be a non-negative integer.');
        setShowTrainingForm(true);
        return;
      }

      setSubmitting(true);
      try {
        const created = await startExperimentRun(experimentId, {
          execution_mode: 'local',
          executor_type: 'pytorch_trainer',
          random_seed: parsedSeed,
          training_config: {
            model_id: modelId,
            task_type: taskType,
            target_column: targetColumn.trim(),
            dataset_id: datasetId,
            val_split: parsedValSplit,
            missing_strategy: 'drop',
            optimizer,
            learning_rate: parsedLr,
            batch_size: parsedBatch,
            epochs: parsedEpochs,
            device: devicePref,
            deterministic,
          },
        });
        if (!mountedRef.current) return;
        setRuns((prev) => [created, ...prev]);
        setSelectedRunId(created.id);
        setInspectorTab('progress');
        toast({
          variant: 'info',
          title: `PyTorch Run #${created.run_number} queued`,
          description: `Training ${modelId} (${taskType}) for ${parsedEpochs} epochs on ${devicePref}.`,
        });
      } catch (err) {
        if (!mountedRef.current) return;
        const detail =
          err instanceof ApiClientError
            ? err.detail
            : 'Could not submit PyTorch training run.';
        setError(detail);
        toast({ variant: 'error', title: 'Run submission failed', description: detail });
      } finally {
        if (mountedRef.current) setSubmitting(false);
      }
      return;
    }

    // Safe orchestration test mode (no ML training)
    setSubmitting(true);
    try {
      const created = await startExperimentRun(experimentId, {
        execution_mode: 'local',
        executor_type: 'test_lifecycle',
      });
      if (!mountedRef.current) return;
      setRuns((prev) => [created, ...prev]);
      setSelectedRunId(created.id);
      setInspectorTab('progress');
      toast({
        variant: 'info',
        title: `Test Run #${created.run_number} queued`,
        description: 'Running safe test_lifecycle executor (no ML training).',
      });
    } catch (err) {
      if (!mountedRef.current) return;
      const detail =
        err instanceof ApiClientError
          ? err.detail
          : 'Could not start orchestration test run.';
      setError(detail);
      toast({ variant: 'error', title: 'Run submission failed', description: detail });
    } finally {
      if (mountedRef.current) setSubmitting(false);
    }
  };

  const handleConfirmCancel = async () => {
    const target =
      activeRun ??
      (selectedRun && !TERMINAL_STATUSES.has(selectedRun.status)
        ? selectedRun
        : null);
    if (!target) {
      setCancelConfirmOpen(false);
      return;
    }
    setCancelling(true);
    try {
      const updated = await cancelRun(target.id);
      if (!mountedRef.current) return;
      setRuns((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      toast({
        variant: 'warning',
        title: `Cancellation requested for Run #${updated.run_number}`,
        description: `Current lifecycle status: ${updated.status}.`,
      });
      void loadRunDetails(updated.id);
    } catch (err) {
      if (!mountedRef.current) return;
      toast({
        variant: 'error',
        title: 'Cancel failed',
        description:
          err instanceof ApiClientError ? err.detail : 'Could not cancel run.',
      });
    } finally {
      if (mountedRef.current) {
        setCancelling(false);
        setCancelConfirmOpen(false);
      }
    }
  };

  // Extract real measured PyTorch chart series when present (never fabricated)
  const summary = useMemo(
    () => (selectedRun?.result_summary ?? {}) as Record<string, unknown>,
    [selectedRun],
  );
  const isMeasuredMl = summary.is_ml_training === true;
  const chartData = useMemo(() => {
    if (!isMeasuredMl) return [];
    const tr = Array.isArray(summary.training_history)
      ? (summary.training_history as EpochMetricRow[])
      : [];
    const va = Array.isArray(summary.validation_history)
      ? (summary.validation_history as EpochMetricRow[])
      : [];
    const vaMap = new Map<number, EpochMetricRow>(va.map((r) => [r.epoch, r]));
    return tr.map((row) => {
      const v = vaMap.get(row.epoch);
      return {
        epoch: row.epoch,
        train_loss: row.loss ?? null,
        val_loss: v?.loss ?? null,
        train_acc: typeof row.accuracy === 'number' ? Number((row.accuracy * 100).toFixed(2)) : null,
        val_acc: typeof v?.accuracy === 'number' ? Number((v.accuracy * 100).toFixed(2)) : null,
        val_rmse: v?.rmse ?? null,
      };
    });
  }, [isMeasuredMl, summary]);

  const finalVal = (summary.final_val_metrics ?? {}) as Record<string, unknown>;
  const bestVal = (summary.best_val_metrics ?? {}) as Record<string, unknown>;
  const confusionMatrix = Array.isArray(summary.confusion_matrix)
    ? (summary.confusion_matrix as number[][])
    : null;
  const classLabels = Array.isArray(summary.class_labels)
    ? (summary.class_labels as string[])
    : [];
  const isClfResult =
    summary.task_type === 'classification' ||
    summary.task_type === 'binary_classification';

  return (
    <Card className="space-y-5 p-5">
      {/* Live Runtime Hardware Strip */}
      <div className="rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-3 text-[12px]">
            <span className="inline-flex items-center gap-1.5 font-medium text-text-primary">
              <Cpu className="h-3.5 w-3.5 text-accent-violet" aria-hidden="true" />
              ML Runtime
            </span>
            {hardware ? (
              <>
                <Badge
                  variant={hardware.pytorch_installed ? 'success' : 'error'}
                  size="sm"
                  dot
                >
                  PyTorch {hardware.pytorch_version ?? 'Not Installed'}
                </Badge>
                <Badge variant={hardware.cpu_available ? 'cyan' : 'neutral'} size="sm">
                  CPU Available
                </Badge>
                <Badge
                  variant={hardware.cuda_available ? 'success' : 'warning'}
                  size="sm"
                >
                  {hardware.cuda_available
                    ? `CUDA ${hardware.cuda_version ?? ''} (${hardware.gpu_count} GPU)`
                    : 'CUDA Unavailable'}
                </Badge>
                <span className="font-mono text-[11px] text-text-secondary">
                  Default device:{' '}
                  <strong className="text-text-primary">
                    {hardware.default_device}
                  </strong>
                </span>
              </>
            ) : (
              <span className="text-text-muted">
                {hardwareError ?? 'Probing runtime hardware…'}
              </span>
            )}
          </div>
          {hardware?.gpus && hardware.gpus.length > 0 && (
            <span className="font-mono text-[11px] text-text-muted">
              {hardware.gpus[0].name}
              {hardware.gpus[0].total_memory_bytes
                ? ` (${(hardware.gpus[0].total_memory_bytes / 1024 ** 3).toFixed(1)} GiB)`
                : ''}
            </span>
          )}
        </div>
        {hardware?.device_note && (
          <p className="mt-1.5 text-[11px] text-text-muted">
            {hardware.device_note}
          </p>
        )}
      </div>

      {/* Header & Execution Mode Controls */}
      <div className="flex flex-col gap-3 border-b border-border-subtle pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-text-primary">
              Execution &amp; Training Runs
            </h3>
            {executorMode === 'pytorch_trainer' ? (
              <Badge variant="violet" dot size="sm">
                PyTorch Execution Ready
              </Badge>
            ) : (
              <Badge variant="warning" dot size="sm">
                ORCHESTRATION TEST MODE — No ML Training
              </Badge>
            )}
          </div>
          <p className="text-[12.5px] text-text-secondary">
            Submit genuine single-task PyTorch runs with measured metrics and{' '}
            <code className="font-mono text-text-primary">state_dict</code>{' '}
            checkpoints, or run the safe{' '}
            <code className="font-mono text-text-primary">test_lifecycle</code>{' '}
            adapter. Continual-learning retention/forgetting metrics arrive in Phase 3.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Executor mode"
            value={executorMode}
            onChange={(e) => {
              const next = e.target.value as ApiExecutorType;
              setExecutorMode(next);
              if (next === 'pytorch_trainer') setShowTrainingForm(true);
            }}
            options={[
              { value: 'pytorch_trainer', label: 'PyTorch Trainer' },
              { value: 'test_lifecycle', label: 'Orchestration Test Only' },
            ]}
            className="w-48"
          />
          {executorMode === 'pytorch_trainer' && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<SlidersHorizontal className="h-3.5 w-3.5" />}
              onClick={() => setShowTrainingForm((v) => !v)}
            >
              {showTrainingForm ? 'Hide Config' : 'Configure'}
            </Button>
          )}
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Play className="h-3.5 w-3.5" />}
            disabled={submitting || Boolean(activeRun)}
            onClick={() => void handleStartRun()}
          >
            {submitting
              ? 'Submitting…'
              : activeRun
                ? `Run #${activeRun.run_number} Active`
                : executorMode === 'pytorch_trainer'
                  ? 'Run PyTorch Training'
                  : 'Start Test Run'}
          </Button>
          <Button
            variant="danger"
            size="sm"
            leftIcon={<Ban className="h-3.5 w-3.5" />}
            disabled={!activeRun || cancelling}
            onClick={() => setCancelConfirmOpen(true)}
          >
            Cancel Run
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={
              <RefreshCw
                className={cn('h-3.5 w-3.5', refreshing && 'animate-spin')}
              />
            }
            disabled={refreshing || loading}
            onClick={() => {
              void loadRuntimeMetadata();
              void loadRuns(true);
              if (selectedRunId) void loadRunDetails(selectedRunId);
            }}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* PyTorch Training Configuration Form */}
      {executorMode === 'pytorch_trainer' && showTrainingForm && (
        <div className="space-y-4 rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-[13px] font-semibold text-text-primary">
              PyTorch Training Configuration
            </h4>
            <span className="text-[11px] text-text-muted">
              Only backend-approved models, losses, optimizers, and managed datasets are accepted.
            </span>
          </div>

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[var(--nf-radius-sm)] border border-status-error-border bg-status-error-soft px-3 py-2 text-[12px] text-status-error"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Select
              label="Dataset (Managed Registry)"
              value={datasetId}
              onChange={(e) => {
                const nextId = e.target.value;
                setDatasetId(nextId);
                const found = datasets.find((d) => d.id === nextId);
                if (found?.target_column) setTargetColumn(found.target_column);
              }}
              options={[
                { value: '', label: datasets.length ? 'Select dataset…' : 'No datasets uploaded' },
                ...datasets.map((d) => ({
                  value: d.id,
                  label: `${d.name} (${d.file_format ?? '?'} · ${d.validation_status ?? 'pending'})`,
                })),
              ]}
            />
            <Input
              label="Target Column"
              placeholder="e.g. label or target"
              value={targetColumn}
              onChange={(e) => setTargetColumn(e.target.value)}
              helperText={
                selectedDataset?.columns?.length
                  ? `Columns: ${selectedDataset.columns.slice(0, 5).map((c) => c.name).join(', ')}`
                  : 'Required explicitly (no guessing)'
              }
            />
            <Select
              label="Task Type"
              value={taskType}
              onChange={(e) => {
                const nextTask = e.target.value as typeof taskType;
                setTaskType(nextTask);
                const validModels = registeredModels.filter((m) =>
                  m.supported_tasks.includes(nextTask),
                );
                if (validModels.length && !validModels.some((m) => m.model_id === modelId)) {
                  setModelId(validModels[0].model_id);
                }
              }}
              options={[
                { value: 'classification', label: 'Multiclass Classification' },
                { value: 'binary_classification', label: 'Binary Classification' },
                { value: 'regression', label: 'Regression' },
              ]}
            />
            <Select
              label="Registered Model"
              value={modelId}
              onChange={(e) => setModelId(e.target.value)}
              options={
                executableModels.length
                  ? executableModels.map((m) => ({
                      value: m.model_id,
                      label: m.name,
                    }))
                  : [
                      { value: 'simple_mlp', label: 'SimpleMLP' },
                      { value: 'logistic_regression', label: 'LogisticRegressionClassifier' },
                    ]
              }
            />
            <Select
              label="Optimizer"
              value={optimizer}
              onChange={(e) => setOptimizer(e.target.value as typeof optimizer)}
              options={[
                { value: 'adam', label: 'Adam' },
                { value: 'adamw', label: 'AdamW' },
                { value: 'sgd', label: 'SGD (momentum=0.9)' },
              ]}
            />
            <Input
              label="Learning Rate"
              type="number"
              step="0.0001"
              value={learningRate}
              onChange={(e) => setLearningRate(e.target.value)}
            />
            <Input
              label="Batch Size"
              type="number"
              min="1"
              max="1024"
              value={batchSize}
              onChange={(e) => setBatchSize(e.target.value)}
            />
            <Input
              label="Epochs"
              type="number"
              min="1"
              max="200"
              value={epochs}
              onChange={(e) => setEpochs(e.target.value)}
            />
            <Input
              label="Val Split (0.05–0.50)"
              type="number"
              step="0.05"
              min="0.05"
              max="0.5"
              value={valSplit}
              onChange={(e) => setValSplit(e.target.value)}
            />
            <Input
              label="Random Seed"
              type="number"
              min="0"
              placeholder="Optional"
              value={randomSeed}
              onChange={(e) => setRandomSeed(e.target.value)}
            />
            <Select
              label="Device"
              value={devicePref}
              onChange={(e) => setDevicePref(e.target.value as typeof devicePref)}
              options={[
                { value: 'auto', label: 'Auto (CUDA if available, else CPU)' },
                { value: 'cpu', label: 'CPU' },
                {
                  value: 'cuda',
                  label: hardware?.cuda_available
                    ? 'CUDA (available)'
                    : 'CUDA (unavailable — will fail fast)',
                },
              ]}
            />
            <div className="flex items-end pb-1">
              <Switch
                checked={deterministic}
                onChange={setDeterministic}
                label="Deterministic mode"
                description="May reduce GPU throughput; no bitwise guarantee"
              />
            </div>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--nf-radius-md)] border border-status-error-border bg-status-error-soft px-3.5 py-2.5 text-[12.5px] text-status-error"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <ConfirmationDialog
        open={cancelConfirmOpen}
        onClose={() => setCancelConfirmOpen(false)}
        onConfirm={() => void handleConfirmCancel()}
        title="Cancel Active Run?"
        description={
          activeRun
            ? `Send a graceful cancellation signal to Run #${activeRun.run_number} (${activeRun.status})?`
            : 'Send a graceful cancellation signal to the active run?'
        }
        warningText="Partial logs, run record, and any already-registered artifacts are preserved for audit history."
        confirmLabel={cancelling ? 'Cancelling…' : 'Cancel Run'}
        danger
      />

      {loading ? (
        <div className="rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-canvas px-4 py-8 text-center text-[12.5px] text-text-muted">
          Loading execution runs from backend…
        </div>
      ) : runs.length === 0 ? (
        <EmptyState
          compact
          icon={<Terminal className="h-4 w-4" />}
          title="No execution runs yet"
          description="Configure and launch a genuine PyTorch training run or submit a safe local orchestration test run."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Run History Table */}
          <div className="space-y-2.5 xl:col-span-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-text-muted">
                Run History ({runs.length})
              </span>
              {activeRun && (
                <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-accent-violet">
                  <span
                    className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent-violet"
                    aria-hidden="true"
                  />
                  Polling…
                </span>
              )}
            </div>
            <div className="overflow-hidden rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas">
              <div className="max-h-[460px] overflow-y-auto">
                <table className="w-full text-left text-[12px]">
                  <thead className="sticky top-0 border-b border-border-subtle bg-bg-surface text-[10.5px] font-medium uppercase tracking-[0.05em] text-text-muted">
                    <tr>
                      <th className="px-3 py-2">Run</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Progress</th>
                      <th className="px-3 py-2">Started</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-muted">
                    {runs.map((run) => {
                      const meta = RUN_STATUS_META[run.status] ?? {
                        label: run.status,
                        variant: 'neutral' as BadgeVariant,
                      };
                      const isSelected = run.id === selectedRunId;
                      return (
                        <tr
                          key={run.id}
                          onClick={() => setSelectedRunId(run.id)}
                          className={cn(
                            'cursor-pointer transition-colors',
                            isSelected
                              ? 'bg-accent-violet-soft/60'
                              : 'hover:bg-bg-surface/70',
                          )}
                        >
                          <td className="px-3 py-2.5">
                            <div className="font-mono font-semibold text-text-primary tabular-nums">
                              #{run.run_number}
                            </div>
                            <div className="font-mono text-[10px] text-text-muted">
                              {run.executor_type}
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <Badge variant={meta.variant} dot size="sm">
                              {meta.label}
                            </Badge>
                          </td>
                          <td className="px-3 py-2.5 font-mono text-text-secondary tabular-nums">
                            {Math.round(run.progress)}%
                          </td>
                          <td className="px-3 py-2.5 font-mono text-[10.5px] text-text-muted whitespace-nowrap">
                            {formatTimestamp(run.started_at ?? run.created_at)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Selected Run Inspector */}
          <div className="space-y-3 xl:col-span-8">
            {selectedRun ? (
              <div className="rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[13px] font-semibold text-text-primary">
                      Run #{selectedRun.run_number}
                    </span>
                    <Badge
                      variant={
                        RUN_STATUS_META[selectedRun.status]?.variant ?? 'neutral'
                      }
                      dot
                      size="sm"
                    >
                      {RUN_STATUS_META[selectedRun.status]?.label ??
                        selectedRun.status}
                    </Badge>
                    {isMeasuredMl ? (
                      <Badge variant="success" size="sm">
                        MEASURED PYTORCH RESULT
                      </Badge>
                    ) : selectedRun.executor_type === 'test_lifecycle' ? (
                      <Badge variant="warning" size="sm">
                        TEST LIFECYCLE ONLY
                      </Badge>
                    ) : null}
                  </div>
                  <code className="font-mono text-[10.5px] text-text-muted">
                    {selectedRun.id}
                  </code>
                </div>

                <Tabs
                  ariaLabel="Run Inspector Tabs"
                  activeId={inspectorTab}
                  onChange={setInspectorTab}
                  items={[
                    {
                      id: 'progress',
                      label: 'Progress & Status',
                      icon: <Activity className="h-3.5 w-3.5" />,
                    },
                    ...(isMeasuredMl
                      ? [
                          {
                            id: 'metrics',
                            label: 'Metrics & Charts',
                            icon: <LineChartIcon className="h-3.5 w-3.5" />,
                          },
                        ]
                      : []),
                    {
                      id: 'logs',
                      label: 'Logs',
                      badge: logsTotal,
                      icon: <ScrollText className="h-3.5 w-3.5" />,
                    },
                    {
                      id: 'artifacts',
                      label: 'Artifacts',
                      badge: artifacts.length,
                      icon: <Box className="h-3.5 w-3.5" />,
                    },
                    {
                      id: 'reproducibility',
                      label: 'Reproducibility',
                      icon: <ShieldCheck className="h-3.5 w-3.5" />,
                    },
                  ]}
                />

                <div className="pt-4">
                  {inspectorTab === 'progress' && (
                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="text-text-secondary">
                            Stage:{' '}
                            <strong className="font-mono font-medium text-text-primary">
                              {selectedRun.current_stage ?? '—'}
                            </strong>
                          </span>
                          <span className="font-mono font-semibold text-accent-violet tabular-nums">
                            {Math.round(selectedRun.progress)}%
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-bg-elevated">
                          <div
                            className={cn(
                              'h-full rounded-full transition-all duration-300',
                              selectedRun.status === 'failed'
                                ? 'bg-status-error'
                                : selectedRun.status === 'cancelled' ||
                                    selectedRun.status === 'cancelling'
                                  ? 'bg-status-warning'
                                  : selectedRun.status === 'completed'
                                    ? 'bg-status-success'
                                    : 'bg-accent-violet',
                            )}
                            style={{
                              width: `${Math.max(0, Math.min(100, selectedRun.progress))}%`,
                            }}
                          />
                        </div>
                        {selectedRun.stage_description && (
                          <p className="text-[12px] text-text-muted">
                            {selectedRun.stage_description}
                          </p>
                        )}
                      </div>

                      {selectedRun.error_message && (
                        <div className="rounded-[var(--nf-radius-md)] border border-status-error-border bg-status-error-soft p-3 text-[12px] text-status-error">
                          <strong className="font-semibold">Error: </strong>
                          {selectedRun.error_message}
                        </div>
                      )}

                      <dl className="grid grid-cols-1 gap-3 rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-surface p-3 text-[12px] sm:grid-cols-2 lg:grid-cols-4">
                        <div>
                          <dt className="text-[10.5px] uppercase tracking-[0.04em] text-text-muted">
                            Executor
                          </dt>
                          <dd className="mt-0.5 font-mono text-text-primary">
                            {selectedRun.executor_type}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[10.5px] uppercase tracking-[0.04em] text-text-muted">
                            Device Used
                          </dt>
                          <dd className="mt-0.5 font-mono text-text-primary">
                            {typeof summary.device_used === 'string'
                              ? summary.device_used
                              : '—'}
                          </dd>
                        </div>
                        <div>
                          <dt className="inline-flex items-center gap-1 text-[10.5px] uppercase tracking-[0.04em] text-text-muted">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            Started
                          </dt>
                          <dd className="mt-0.5 font-mono text-text-secondary">
                            {formatTimestamp(selectedRun.started_at)}
                          </dd>
                        </div>
                        <div>
                          <dt className="inline-flex items-center gap-1 text-[10.5px] uppercase tracking-[0.04em] text-text-muted">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            Finished
                          </dt>
                          <dd className="mt-0.5 font-mono text-text-secondary">
                            {formatTimestamp(selectedRun.finished_at)}
                          </dd>
                        </div>
                      </dl>

                      {isMeasuredMl && (
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                          <div className="rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-surface p-3">
                            <p className="text-[10.5px] uppercase text-text-muted">
                              Best Val {isClfResult ? 'Accuracy' : 'RMSE'}
                            </p>
                            <p className="mt-1 font-mono text-[17px] font-semibold text-accent-violet tabular-nums">
                              {isClfResult
                                ? `${(Number(bestVal.accuracy ?? 0) * 100).toFixed(2)}%`
                                : formatMetric(bestVal.rmse)}
                            </p>
                          </div>
                          <div className="rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-surface p-3">
                            <p className="text-[10.5px] uppercase text-text-muted">
                              Final Val Loss
                            </p>
                            <p className="mt-1 font-mono text-[17px] font-semibold text-accent-cyan tabular-nums">
                              {formatMetric(finalVal.loss)}
                            </p>
                          </div>
                          <div className="rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-surface p-3">
                            <p className="text-[10.5px] uppercase text-text-muted">
                              Best Epoch
                            </p>
                            <p className="mt-1 font-mono text-[17px] font-semibold text-text-primary tabular-nums">
                              {String(summary.best_epoch ?? '—')} / {String(summary.epochs_completed ?? '—')}
                            </p>
                          </div>
                          <div className="rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-surface p-3">
                            <p className="text-[10.5px] uppercase text-text-muted">
                              Parameters
                            </p>
                            <p className="mt-1 font-mono text-[17px] font-semibold text-text-primary tabular-nums">
                              {typeof summary.parameter_count === 'number'
                                ? summary.parameter_count.toLocaleString()
                                : '—'}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {inspectorTab === 'metrics' && isMeasuredMl && (
                    <div className="space-y-5">
                      <div className="rounded-[var(--nf-radius-md)] border border-status-success-border bg-status-success-soft px-3 py-2 text-[11.5px] text-status-success">
                        All metrics and charts below are actual measured outputs from
                        PyTorch execution ({String(summary.model_id ?? '')} on{' '}
                        {String(summary.device_used ?? 'cpu')}). Not demo data.
                      </div>

                      {/* Loss curve */}
                      <div className="space-y-2 rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-surface p-3">
                        <p className="text-[12px] font-medium text-text-primary">
                          Training vs Validation Loss ({String(summary.loss ?? '')})
                        </p>
                        <div className="h-56 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                              <CartesianGrid stroke="#29334A" strokeDasharray="3 3" />
                              <XAxis dataKey="epoch" stroke="#68748C" fontSize={11} />
                              <YAxis stroke="#68748C" fontSize={11} width={52} />
                              <RechartsTooltip
                                contentStyle={{
                                  backgroundColor: '#151E31',
                                  border: '1px solid #29334A',
                                  borderRadius: 8,
                                  fontSize: 12,
                                }}
                              />
                              <Legend wrapperStyle={{ fontSize: 11 }} />
                              <Line
                                type="monotone"
                                dataKey="train_loss"
                                name="Train Loss"
                                stroke="#9275FF"
                                strokeWidth={2}
                                dot={{ r: 2.5 }}
                              />
                              <Line
                                type="monotone"
                                dataKey="val_loss"
                                name="Val Loss"
                                stroke="#45D5D0"
                                strokeWidth={2}
                                dot={{ r: 2.5 }}
                              />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      {/* Accuracy curve (classification only) */}
                      {isClfResult && (
                        <div className="space-y-2 rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-surface p-3">
                          <p className="text-[12px] font-medium text-text-primary">
                            Training vs Validation Accuracy (%)
                          </p>
                          <div className="h-52 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              <LineChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                                <CartesianGrid stroke="#29334A" strokeDasharray="3 3" />
                                <XAxis dataKey="epoch" stroke="#68748C" fontSize={11} />
                                <YAxis domain={[0, 100]} stroke="#68748C" fontSize={11} width={44} />
                                <RechartsTooltip
                                  contentStyle={{
                                    backgroundColor: '#151E31',
                                    border: '1px solid #29334A',
                                    borderRadius: 8,
                                    fontSize: 12,
                                  }}
                                />
                                <Legend wrapperStyle={{ fontSize: 11 }} />
                                <Line
                                  type="monotone"
                                  dataKey="train_acc"
                                  name="Train Acc %"
                                  stroke="#9275FF"
                                  strokeWidth={2}
                                  dot={{ r: 2.5 }}
                                />
                                <Line
                                  type="monotone"
                                  dataKey="val_acc"
                                  name="Val Acc %"
                                  stroke="#45D5D0"
                                  strokeWidth={2}
                                  dot={{ r: 2.5 }}
                                />
                              </LineChart>
                            </ResponsiveContainer>
                          </div>
                        </div>
                      )}

                      {/* Final validation metric breakdown */}
                      <dl className="grid grid-cols-2 gap-3 rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-surface p-3 text-[12px] sm:grid-cols-4">
                        {isClfResult ? (
                          <>
                            <div>
                              <dt className="text-[10.5px] uppercase text-text-muted">Precision (Macro)</dt>
                              <dd className="mt-0.5 font-mono text-text-primary tabular-nums">{formatMetric(finalVal.precision_macro)}</dd>
                            </div>
                            <div>
                              <dt className="text-[10.5px] uppercase text-text-muted">Recall (Macro)</dt>
                              <dd className="mt-0.5 font-mono text-text-primary tabular-nums">{formatMetric(finalVal.recall_macro)}</dd>
                            </div>
                            <div>
                              <dt className="text-[10.5px] uppercase text-text-muted">F1 (Macro)</dt>
                              <dd className="mt-0.5 font-mono text-text-primary tabular-nums">{formatMetric(finalVal.f1_macro)}</dd>
                            </div>
                            <div>
                              <dt className="text-[10.5px] uppercase text-text-muted">F1 (Weighted)</dt>
                              <dd className="mt-0.5 font-mono text-text-primary tabular-nums">{formatMetric(finalVal.f1_weighted)}</dd>
                            </div>
                          </>
                        ) : (
                          <>
                            <div>
                              <dt className="text-[10.5px] uppercase text-text-muted">Val MSE</dt>
                              <dd className="mt-0.5 font-mono text-text-primary tabular-nums">{formatMetric(finalVal.mse)}</dd>
                            </div>
                            <div>
                              <dt className="text-[10.5px] uppercase text-text-muted">Val RMSE</dt>
                              <dd className="mt-0.5 font-mono text-text-primary tabular-nums">{formatMetric(finalVal.rmse)}</dd>
                            </div>
                            <div>
                              <dt className="text-[10.5px] uppercase text-text-muted">Val MAE</dt>
                              <dd className="mt-0.5 font-mono text-text-primary tabular-nums">{formatMetric(finalVal.mae)}</dd>
                            </div>
                            <div>
                              <dt className="text-[10.5px] uppercase text-text-muted">Val Samples</dt>
                              <dd className="mt-0.5 font-mono text-text-primary tabular-nums">{String(finalVal.sample_count ?? '—')}</dd>
                            </div>
                          </>
                        )}
                      </dl>

                      {/* Confusion matrix */}
                      {confusionMatrix && (
                        <div className="space-y-2">
                          <p className="text-[11px] font-medium uppercase tracking-[0.05em] text-text-muted">
                            Validation Confusion Matrix (Rows = True, Cols = Predicted)
                          </p>
                          <div className="overflow-x-auto rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-base">
                            <table className="w-full text-center font-mono text-[11.5px]">
                              <thead className="border-b border-border-subtle bg-bg-surface text-text-muted">
                                <tr>
                                  <th className="px-2.5 py-1.5 text-left">True \ Pred</th>
                                  {confusionMatrix.map((_, cIdx) => (
                                    <th key={cIdx} className="px-2.5 py-1.5">
                                      {classLabels[cIdx] ?? cIdx}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-border-muted">
                                {confusionMatrix.map((row, rIdx) => (
                                  <tr key={rIdx}>
                                    <th className="px-2.5 py-1.5 text-left text-text-secondary">
                                      {classLabels[rIdx] ?? rIdx}
                                    </th>
                                    {row.map((val, cIdx) => (
                                      <td
                                        key={cIdx}
                                        className={cn(
                                          'px-2.5 py-1.5 tabular-nums',
                                          rIdx === cIdx && val > 0
                                            ? 'bg-accent-violet-soft font-semibold text-accent-violet'
                                            : 'text-text-muted',
                                        )}
                                      >
                                        {val}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {inspectorTab === 'logs' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[11px] text-text-muted">
                        <span>
                          Showing {logs.length} of {logsTotal} bounded log entries
                        </span>
                        <span className="font-mono">run.log.jsonl</span>
                      </div>
                      {logs.length === 0 ? (
                        <div className="rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-base p-4 text-center text-[12px] text-text-muted">
                          No log entries recorded yet.
                        </div>
                      ) : (
                        <div className="max-h-72 overflow-y-auto rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-base p-3 font-mono text-[11.5px] leading-relaxed">
                          {logs.map((entry) => (
                            <div
                              key={entry.id}
                              className="flex flex-wrap gap-x-2 border-b border-border-muted/40 py-1 last:border-b-0"
                            >
                              <span className="text-text-muted tabular-nums">
                                {formatTimestamp(entry.timestamp)}
                              </span>
                              <span
                                className={cn(
                                  'font-semibold',
                                  LOG_LEVEL_CLASS[entry.level] ??
                                    'text-text-secondary',
                                )}
                              >
                                [{entry.level}]
                              </span>
                              <span className="text-accent-violet">
                                {entry.source}:
                              </span>
                              <span className="text-text-primary">
                                {entry.message}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {inspectorTab === 'artifacts' && (
                    <div className="space-y-2">
                      {artifacts.length === 0 ? (
                        <div className="rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-base p-4 text-center text-[12px] text-text-muted">
                          No artifacts registered for this run yet.
                        </div>
                      ) : (
                        <div className="overflow-x-auto rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-base">
                          <table className="w-full text-left text-[12px]">
                            <thead className="border-b border-border-subtle bg-bg-surface text-[10.5px] uppercase tracking-[0.05em] text-text-muted">
                              <tr>
                                <th className="px-3 py-2">Artifact</th>
                                <th className="px-3 py-2">Type</th>
                                <th className="px-3 py-2">Size</th>
                                <th className="px-3 py-2">SHA-256</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border-muted">
                              {artifacts.map((art) => (
                                <tr key={art.id}>
                                  <td className="px-3 py-2 font-mono text-text-primary">
                                    <span className="inline-flex items-center gap-1.5">
                                      <FileJson
                                        className={cn(
                                          'h-3.5 w-3.5',
                                          art.artifact_type.startsWith('checkpoint_')
                                            ? 'text-accent-violet'
                                            : 'text-accent-cyan',
                                        )}
                                        aria-hidden="true"
                                      />
                                      {art.name}
                                    </span>
                                  </td>
                                  <td className="px-3 py-2">
                                    <Badge
                                      variant={
                                        art.artifact_type.startsWith('checkpoint_')
                                          ? 'violet'
                                          : 'neutral'
                                      }
                                      size="sm"
                                    >
                                      {art.artifact_type}
                                    </Badge>
                                  </td>
                                  <td className="px-3 py-2 font-mono text-text-secondary tabular-nums">
                                    {formatBytes(art.size_bytes)}
                                  </td>
                                  <td className="px-3 py-2 font-mono text-[10.5px] text-text-muted">
                                    {art.checksum_sha256.slice(0, 16)}…
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                      <p className="text-[11px] text-text-muted">
                        Checkpoints use safe <code className="font-mono">state_dict</code>{' '}
                        serialization (<code className="font-mono">weights_only=True</code> on
                        reload). Managed server paths are withheld from API responses.
                      </p>
                    </div>
                  )}

                  {inspectorTab === 'reproducibility' && (
                    <div className="space-y-3">
                      <div className="rounded-[var(--nf-radius-md)] border border-accent-cyan-border bg-accent-cyan-soft px-3 py-2 text-[11.5px] text-accent-cyan">
                        Snapshot records configuration, linked dataset SHA-256,
                        seed settings, and runtime versions.{' '}
                        <strong>
                          bitwise_reproducibility_guaranteed: false
                        </strong>
                        .
                      </div>
                      <pre className="max-h-72 overflow-auto rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-base p-3 font-mono text-[11px] text-text-secondary">
                        {JSON.stringify(
                          repro?.reproducibility_snapshot ?? {},
                          null,
                          2,
                        )}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-canvas p-6 text-center text-[12.5px] text-text-muted">
                Select a run from the history table to inspect progress, measured
                metrics, logs, artifacts, and reproducibility metadata.
              </div>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
