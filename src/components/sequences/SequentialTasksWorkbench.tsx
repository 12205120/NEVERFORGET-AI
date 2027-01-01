import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Database,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  ApiClientError,
  createSequentialTask,
  getSequenceTasks,
  getSequenceValidationReport,
  listDatasets,
  listSequentialTasks,
  replaceSequenceMembers,
  validateTaskSequenceRemote,
  type ApiDataset,
  type ApiSequenceMemberTask,
  type ApiSequenceValidationReport,
  type ApiSequentialTask,
} from '@/api';
import { useTaskSequences } from '@/context/TaskSequencesContext';
import { cn } from '@/lib/cn';
import { Badge, Button, Card, Input, Select, Switch, useToast } from '@/components/ui';

export function SequentialTasksWorkbench() {
  const { sequences, refreshSequences } = useTaskSequences();
  const { toast } = useToast();

  const [datasets, setDatasets] = useState<ApiDataset[]>([]);
  const [tasks, setTasks] = useState<ApiSequentialTask[]>([]);
  const [selectedSeqId, setSelectedSeqId] = useState<string>('');
  const [orderedMembers, setOrderedMembers] = useState<ApiSequenceMemberTask[]>([]);
  const [draftOrderIds, setDraftOrderIds] = useState<string[]>([]);
  const [scenario, setScenario] = useState<string>('class_incremental');
  const [seqSeed, setSeqSeed] = useState<string>('42');
  const [validationReport, setValidationReport] =
    useState<ApiSequenceValidationReport | null>(null);

  // New task creation state
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [taskKey, setTaskKey] = useState('');
  const [taskName, setTaskName] = useState('');
  const [datasetId, setDatasetId] = useState('');
  const [taskType, setTaskType] = useState<'classification' | 'regression'>('classification');
  const [featureColsRaw, setFeatureColsRaw] = useState('');
  const [targetCol, setTargetCol] = useState('');
  const [missingStrategy, setMissingStrategy] = useState<'drop' | 'mean' | 'error'>('drop');
  const [standardize, setStandardize] = useState(false);
  const [trainRatio, setTrainRatio] = useState('0.7');
  const [valRatio, setValRatio] = useState('0.15');
  const [testRatio, setTestRatio] = useState('0.15');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [validating, setValidating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dsRes, tasksRes] = await Promise.all([
        listDatasets({ limit: 100 }),
        listSequentialTasks({ limit: 100 }),
      ]);
      setDatasets(dsRes.items);
      setTasks(tasksRes.items);
      if (!datasetId) {
        const firstValid = dsRes.items.find(
          (d) =>
            d.validation_status === 'valid' &&
            (d.file_format === 'csv' || d.file_format === 'json' || d.file_format === 'jsonl'),
        );
        if (firstValid) {
          setDatasetId(firstValid.id);
          if (firstValid.target_column) setTargetCol(firstValid.target_column);
        }
      }
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.detail
          : 'Sequential task API unavailable (start FastAPI backend to manage formal tasks).',
      );
    } finally {
      setLoading(false);
    }
  }, [datasetId]);

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedSeqId && sequences.length > 0) {
      setSelectedSeqId(sequences[0].id);
    }
  }, [sequences, selectedSeqId]);

  useEffect(() => {
    if (!selectedSeqId) return;
    void (async () => {
      try {
        const [members, rep] = await Promise.all([
          getSequenceTasks(selectedSeqId),
          getSequenceValidationReport(selectedSeqId),
        ]);
        setOrderedMembers(members);
        setDraftOrderIds(members.map((m) => m.task.id));
        if (rep.report && 'validation_status' in rep.report) {
          setValidationReport(rep.report as ApiSequenceValidationReport);
        } else {
          setValidationReport(null);
        }
      } catch {
        setOrderedMembers([]);
        setDraftOrderIds([]);
        setValidationReport(null);
      }
    })();
  }, [selectedSeqId]);

  const selectedDataset = useMemo(
    () => datasets.find((d) => d.id === datasetId) ?? null,
    [datasets, datasetId],
  );

  const taskMap = useMemo(
    () => new Map(tasks.map((t) => [t.id, t])),
    [tasks],
  );

  const handleCreateTask = async () => {
    if (!taskKey.trim() || !taskName.trim() || !selectedDataset?.current_version_id || !targetCol.trim()) {
      setError('Task key, name, dataset with valid version, and target column are all required.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const featureCols = featureColsRaw
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      const created = await createSequentialTask({
        task_key: taskKey.trim(),
        name: taskName.trim(),
        dataset_id: selectedDataset.id,
        dataset_version_id: selectedDataset.current_version_id,
        task_type: taskType,
        feature_columns: featureCols,
        target_column: targetCol.trim(),
        preprocessing_config: {
          missing_strategy: missingStrategy,
          standardize,
        },
        split_config: {
          train_ratio: Number(trainRatio),
          val_ratio: Number(valRatio),
          test_ratio: Number(testRatio),
        },
      });
      setTasks((prev) => [created, ...prev]);
      setDraftOrderIds((prev) => [...prev, created.id]);
      setTaskKey('');
      setTaskName('');
      setShowCreateTask(false);
      toast({
        variant: 'success',
        title: `Task '${created.task_key}' created`,
        description: `Bound to dataset ${selectedDataset.name} v${selectedDataset.current_version}.`,
      });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.detail : 'Could not create task.');
    } finally {
      setSaving(false);
    }
  };

  const moveDraftTask = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= draftOrderIds.length) return;
    setDraftOrderIds((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(nextIdx, 0, item);
      return copy;
    });
  };

  const handleSaveOrder = async () => {
    if (!selectedSeqId) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await replaceSequenceMembers(selectedSeqId, {
        task_ids: draftOrderIds,
        scenario,
        random_seed: seqSeed.trim() ? Number(seqSeed) : null,
        bump_version: true,
      });
      setOrderedMembers(updated);
      setValidationReport(null);
      await refreshSequences();
      toast({
        variant: 'success',
        title: 'Ordered sequence saved',
        description: `${updated.length} formal tasks attached. Run validation before execution.`,
      });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.detail : 'Failed to save task order.');
    } finally {
      setSaving(false);
    }
  };

  const handleValidate = async () => {
    if (!selectedSeqId) return;
    setValidating(true);
    setError(null);
    try {
      const report = await validateTaskSequenceRemote(selectedSeqId);
      setValidationReport(report);
      await refreshSequences();
      toast({
        variant: report.valid ? 'success' : 'warning',
        title: report.valid ? 'Sequence validated' : 'Sequence validation failed',
        description: report.valid
          ? `All ${report.task_count} tasks verified with leak-free splits & provenance.`
          : `${report.errors.length} error(s) found.`,
      });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.detail : 'Validation endpoint failed.');
    } finally {
      setValidating(false);
    }
  };

  return (
    <Card className="space-y-5 p-5">
      <div className="flex flex-col gap-3 border-b border-border-subtle pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-text-primary">
              Formal Sequential Tasks &amp; Dataset Provenance
            </h2>
            <Badge variant="cyan" size="sm" dot>
              Phase 3.2 Infrastructure
            </Badge>
            <Badge variant="neutral" size="sm">
              No CL Algorithms Yet
            </Badge>
          </div>
          <p className="text-[12.5px] text-text-secondary">
            Bind reusable tasks to registered datasets and versions, order them into a
            versioned sequence, and validate split integrity, class mappings, and scenario rules.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Plus className="h-3.5 w-3.5" />}
            onClick={() => setShowCreateTask((v) => !v)}
          >
            {showCreateTask ? 'Close Task Form' : 'New Formal Task'}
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

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[var(--nf-radius-md)] border border-status-error-border bg-status-error-soft px-3.5 py-2.5 text-[12px] text-status-error"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {showCreateTask && (
        <div className="space-y-3 rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas p-4">
          <h3 className="text-[13px] font-semibold text-text-primary">
            Create Dataset-Backed Task Definition
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Input
              label="Task Key (unique)"
              placeholder="e.g. task_digits_0_4"
              value={taskKey}
              onChange={(e) => setTaskKey(e.target.value)}
            />
            <Input
              label="Task Name"
              placeholder="e.g. Digits 0–4"
              value={taskName}
              onChange={(e) => setTaskName(e.target.value)}
            />
            <Select
              label="Dataset (Managed Registry)"
              value={datasetId}
              onChange={(e) => {
                setDatasetId(e.target.value);
                const found = datasets.find((d) => d.id === e.target.value);
                if (found?.target_column) setTargetCol(found.target_column);
              }}
              options={[
                { value: '', label: datasets.length ? 'Select dataset…' : 'No datasets' },
                ...datasets.map((d) => ({
                  value: d.id,
                  label: `${d.name} (v${d.current_version} · ${d.file_format ?? '?'})`,
                })),
              ]}
            />
            <Select
              label="Task Type"
              value={taskType}
              onChange={(e) => setTaskType(e.target.value as typeof taskType)}
              options={[
                { value: 'classification', label: 'Classification' },
                { value: 'regression', label: 'Regression' },
              ]}
            />
            <Input
              label="Target Column"
              placeholder="label"
              value={targetCol}
              onChange={(e) => setTargetCol(e.target.value)}
            />
            <Input
              label="Feature Columns (comma-sep)"
              placeholder="Leave empty for all non-target"
              value={featureColsRaw}
              onChange={(e) => setFeatureColsRaw(e.target.value)}
            />
            <Select
              label="Missing Policy"
              value={missingStrategy}
              onChange={(e) => setMissingStrategy(e.target.value as typeof missingStrategy)}
              options={[
                { value: 'drop', label: 'Drop missing rows' },
                { value: 'mean', label: 'Impute numeric mean (train only)' },
                { value: 'error', label: 'Fail on missing values' },
              ]}
            />
            <div className="flex items-end pb-1">
              <Switch
                checked={standardize}
                onChange={setStandardize}
                label="Standardize (train only)"
              />
            </div>
            <Input label="Train Ratio" type="number" step="0.05" value={trainRatio} onChange={(e) => setTrainRatio(e.target.value)} />
            <Input label="Val Ratio" type="number" step="0.05" value={valRatio} onChange={(e) => setValRatio(e.target.value)} />
            <Input label="Test Ratio" type="number" step="0.05" value={testRatio} onChange={(e) => setTestRatio(e.target.value)} />
            <div className="flex items-end">
              <Button variant="primary" size="sm" disabled={saving} onClick={() => void handleCreateTask()}>
                {saving ? 'Creating…' : 'Create Task'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Sequence Binding & Ordering */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-4">
          <Select
            label="Target Task Sequence"
            value={selectedSeqId}
            onChange={(e) => setSelectedSeqId(e.target.value)}
            options={[
              { value: '', label: sequences.length ? 'Select sequence…' : 'Create a sequence first' },
              ...sequences.map((s) => ({ value: s.id, label: s.name })),
            ]}
          />
          <Select
            label="Continual-Learning Setting"
            value={scenario}
            onChange={(e) => setScenario(e.target.value)}
            options={[
              { value: 'class_incremental', label: 'Class-Incremental (disjoint classes)' },
              { value: 'domain_incremental', label: 'Domain-Incremental (shared labels)' },
              { value: 'task_incremental', label: 'Task-Incremental (task ID at eval)' },
            ]}
          />
          <Input
            label="Sequence Random Seed"
            type="number"
            min="0"
            value={seqSeed}
            onChange={(e) => setSeqSeed(e.target.value)}
          />
          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              variant="primary"
              size="sm"
              disabled={!selectedSeqId || saving}
              onClick={() => void handleSaveOrder()}
            >
              Save Order &amp; Version
            </Button>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<ShieldCheck className="h-3.5 w-3.5" />}
              disabled={!selectedSeqId || validating}
              onClick={() => void handleValidate()}
            >
              {validating ? 'Validating…' : 'Validate Sequence'}
            </Button>
          </div>
        </div>

        <div className="space-y-3 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.05em] text-text-muted">
              Ordered Sequence Tasks ({draftOrderIds.length})
            </span>
            <Select
              aria-label="Add task to sequence"
              value=""
              onChange={(e) => {
                const tid = e.target.value;
                if (tid && !draftOrderIds.includes(tid)) {
                  setDraftOrderIds((prev) => [...prev, tid]);
                }
              }}
              options={[
                { value: '', label: '+ Attach existing task…' },
                ...tasks
                  .filter((t) => !draftOrderIds.includes(t.id))
                  .map((t) => ({ value: t.id, label: `${t.name} (${t.task_key})` })),
              ]}
              className="w-60"
            />
          </div>

          {draftOrderIds.length === 0 ? (
            <div className="rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-canvas px-4 py-6 text-center text-[12px] text-text-muted">
              No formal tasks attached to this sequence yet. Create or attach at least 2 tasks.
            </div>
          ) : (
            <ol className="space-y-2">
              {draftOrderIds.map((tid, idx) => {
                const task = taskMap.get(tid);
                const member = orderedMembers.find((m) => m.task.id === tid);
                return (
                  <li
                    key={tid}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas px-3.5 py-2.5 text-[12px]"
                  >
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Badge variant="violet" size="sm">
                        T{idx}
                      </Badge>
                      <span className="font-medium text-text-primary">
                        {task?.name ?? member?.task.name ?? tid}
                      </span>
                      <code className="font-mono text-[10.5px] text-text-muted">
                        {task?.task_key ?? member?.task.task_key}
                      </code>
                      {member?.dataset_name && (
                        <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-accent-cyan">
                          <Database className="h-3 w-3" aria-hidden="true" />
                          {member.dataset_name} v{member.dataset_version_number}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="sm" disabled={idx === 0} onClick={() => moveDraftTask(idx, -1)} aria-label="Move up">
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="sm" disabled={idx === draftOrderIds.length - 1} onClick={() => moveDraftTask(idx, 1)} aria-label="Move down">
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDraftOrderIds((prev) => prev.filter((x) => x !== tid))}
                        aria-label="Remove task"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-status-error" />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          {validationReport && (
            <div
              className={cn(
                'space-y-2 rounded-[var(--nf-radius-md)] border p-3.5 text-[12px]',
                validationReport.valid
                  ? 'border-status-success-border bg-status-success-soft text-status-success'
                  : 'border-status-error-border bg-status-error-soft text-status-error',
              )}
            >
              <div className="flex flex-wrap items-center gap-2 font-semibold">
                {validationReport.valid ? (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <AlertCircle className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  Validation Status: {validationReport.validation_status.toUpperCase()}
                </span>
                <Badge variant="neutral" size="sm">
                  v{validationReport.sequence_version}
                </Badge>
              </div>
              {validationReport.errors.length > 0 && (
                <ul className="list-disc space-y-1 pl-5">
                  {validationReport.errors.map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ul>
              )}
              {validationReport.warnings.length > 0 && (
                <ul className="list-disc space-y-1 pl-5 text-status-warning">
                  {validationReport.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              )}
              {validationReport.provenance.length > 0 && (
                <div className="border-t border-border-muted/50 pt-2 font-mono text-[10.5px] text-text-secondary">
                  {validationReport.provenance.map((p) => (
                    <div key={p.task_id}>
                      T{p.position} ({p.task_key}): {p.dataset_name ?? p.dataset_id} v
                      {p.version_number ?? '?'} · sha256=
                      {p.checksum_sha256 ? `${p.checksum_sha256.slice(0, 12)}…` : '?'}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
