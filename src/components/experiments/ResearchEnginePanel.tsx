import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  GitBranch,
  RefreshCw,
  ShieldCheck,
  Sigma,
} from 'lucide-react';
import {
  ApiClientError,
  getResearchCapabilities,
  listResearchAlgorithms,
  listResearchProtocols,
  validateResearchConfig,
  type ApiAlgorithmMetadata,
  type ApiBenchmarkProtocol,
  type ApiResearchCapabilities,
  type ApiResearchConfigValidationResponse,
} from '@/api';
import type { BadgeVariant } from '@/types';
import { cn } from '@/lib/cn';
import { Badge, Button, Card, Input, Select, Tabs } from '@/components/ui';

function statusBadgeVariant(status: string): BadgeVariant {
  switch (status) {
    case 'implemented':
      return 'success';
    case 'contract_only':
      return 'cyan';
    case 'planned':
      return 'warning';
    default:
      return 'neutral';
  }
}

function statusLabel(status: string): string {
  switch (status) {
    case 'implemented':
      return 'Implemented';
    case 'contract_only':
      return 'Contract Only';
    case 'planned':
      return 'Planned';
    case 'unavailable':
      return 'Unavailable';
    default:
      return status;
  }
}

export function ResearchEnginePanel() {
  const [tab, setTab] = useState('readiness');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [capabilities, setCapabilities] = useState<ApiResearchCapabilities | null>(null);
  const [protocols, setProtocols] = useState<ApiBenchmarkProtocol[]>([]);
  const [algorithms, setAlgorithms] = useState<ApiAlgorithmMetadata[]>([]);

  // Configuration validator state
  const [protocolId, setProtocolId] = useState('standard_class_il_v1');
  const [algorithmId, setAlgorithmId] = useState('experience_replay');
  const [modelId, setModelId] = useState('simple_mlp');
  const [memoryStrategyId, setMemoryStrategyId] = useState('uniform_replay_buffer');
  const [memoryBudget, setMemoryBudget] = useState('500');
  const [randomSeed, setRandomSeed] = useState('42');
  const [epochsPerTask, setEpochsPerTask] = useState('5');
  const [validating, setValidating] = useState(false);
  const [validationResult, setValidationResult] =
    useState<ApiResearchConfigValidationResponse | null>(null);

  const loadEngineMetadata = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [caps, prots, algos] = await Promise.all([
        getResearchCapabilities(),
        listResearchProtocols(),
        listResearchAlgorithms(),
      ]);
      setCapabilities(caps);
      setProtocols(prots);
      setAlgorithms(algos);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.detail
          : 'Research engine API unavailable (start FastAPI backend to inspect live contracts).',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEngineMetadata();
  }, [loadEngineMetadata]);

  const handleValidate = async () => {
    setValidating(true);
    setValidationResult(null);
    try {
      const res = await validateResearchConfig({
        protocol_id: protocolId,
        algorithm_id: algorithmId,
        model_id: modelId,
        memory_strategy_id: memoryStrategyId,
        memory_budget_samples:
          memoryStrategyId !== 'none' && memoryBudget.trim()
            ? Number(memoryBudget)
            : null,
        random_seed: Number(randomSeed),
        epochs_per_task: Number(epochsPerTask),
        batch_size: 32,
        learning_rate: 0.001,
      });
      setValidationResult(res);
    } catch (err) {
      setValidationResult({
        valid: false,
        executable_now: false,
        errors: [
          err instanceof ApiClientError
            ? err.detail
            : 'Could not reach /api/v1/research/configs/validate.',
        ],
        warnings: [],
        normalized_config: null,
      });
    } finally {
      setValidating(false);
    }
  };

  return (
    <Card className="space-y-4 p-5">
      <div className="flex flex-col gap-3 border-b border-border-subtle pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-text-primary">
              Continual Learning Research Engine
            </h2>
            <Badge variant="cyan" size="sm" dot>
              Phase 3.1 Architecture
            </Badge>
            <Badge variant="warning" size="sm">
              Algorithms Planned Only
            </Badge>
          </div>
          <p className="text-[12.5px] text-text-secondary">
            {capabilities?.summary ??
              'Standardized benchmark protocols, metric contracts, and algorithm interfaces. Zero continual-learning algorithms are implemented yet.'}
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          leftIcon={
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
          }
          disabled={loading}
          onClick={() => void loadEngineMetadata()}
        >
          Refresh
        </Button>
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

      <Tabs
        ariaLabel="Research engine architecture sections"
        activeId={tab}
        onChange={setTab}
        items={[
          {
            id: 'readiness',
            label: 'Readiness',
            icon: <ShieldCheck className="h-3.5 w-3.5" />,
          },
          {
            id: 'protocols',
            label: 'Protocols',
            badge: protocols.length,
            icon: <GitBranch className="h-3.5 w-3.5" />,
          },
          {
            id: 'algorithms',
            label: 'Algorithms',
            badge: algorithms.length,
            icon: <FlaskConical className="h-3.5 w-3.5" />,
          },
          {
            id: 'metrics',
            label: 'Metric Equations',
            badge: capabilities?.metrics.length ?? 0,
            icon: <Sigma className="h-3.5 w-3.5" />,
          },
          {
            id: 'validator',
            label: 'Config Validator',
            icon: <BookOpen className="h-3.5 w-3.5" />,
          },
        ]}
      />

      {loading ? (
        <div className="rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-canvas px-4 py-6 text-center text-[12.5px] text-text-muted">
          Loading research-engine contracts from backend…
        </div>
      ) : (
        <div>
          {tab === 'readiness' && capabilities && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {capabilities.components.map((item) => (
                <div
                  key={item.key}
                  className="flex flex-col justify-between gap-2.5 rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas p-3.5"
                >
                  <p className="text-[12.5px] font-medium text-text-primary">
                    {item.label}
                  </p>
                  <div className="flex items-center justify-between">
                    <Badge
                      variant={statusBadgeVariant(item.status)}
                      size="sm"
                      dot
                    >
                      {statusLabel(item.status)}
                    </Badge>
                    <code className="font-mono text-[10px] text-text-muted">
                      {item.key}
                    </code>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'protocols' && (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
              {protocols.map((prot) => (
                <div
                  key={prot.protocol_id}
                  className="space-y-2.5 rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-[13.5px] font-semibold text-text-primary">
                        {prot.name}
                      </h3>
                      <code className="font-mono text-[10.5px] text-accent-violet">
                        {prot.protocol_id} · v{prot.version}
                      </code>
                    </div>
                    <Badge variant="cyan" size="sm">
                      {prot.scenario.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                  <p className="text-[12px] text-text-secondary">
                    {prot.description}
                  </p>
                  <dl className="grid grid-cols-2 gap-2 border-t border-border-muted pt-2.5 text-[11px]">
                    <div>
                      <dt className="text-text-muted">Task ID at eval</dt>
                      <dd className="font-mono text-text-primary">
                        {prot.requires_task_id_at_inference ? 'Required' : 'Hidden'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-text-muted">Disjoint classes</dt>
                      <dd className="font-mono text-text-primary">
                        {prot.requires_disjoint_classes ? 'Yes' : 'No'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-text-muted">FWT supported</dt>
                      <dd className="font-mono text-text-primary">
                        {prot.supports_forward_transfer ? 'If b_j given' : 'No'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-text-muted">Checkpoints</dt>
                      <dd className="font-mono text-text-primary">
                        {prot.checkpoint_after_each_task ? 'Per task' : 'Optional'}
                      </dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>
          )}

          {tab === 'algorithms' && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {algorithms.map((alg) => (
                <div
                  key={alg.algorithm_id}
                  className="space-y-2 rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-[13.5px] font-semibold text-text-primary">
                        {alg.name}
                      </h3>
                      <span className="text-[11px] text-text-muted">
                        Family: {alg.family} ·{' '}
                        <code className="font-mono">{alg.algorithm_id}</code>
                      </span>
                    </div>
                    <Badge
                      variant={statusBadgeVariant(alg.status)}
                      size="sm"
                      dot
                    >
                      {statusLabel(alg.status)}
                    </Badge>
                  </div>
                  <p className="text-[12px] text-text-secondary">
                    {alg.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {alg.supported_scenarios.map((s) => (
                      <Badge key={s} variant="neutral" size="sm">
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'metrics' && capabilities && (
            <div className="space-y-2.5">
              {capabilities.metrics.map((m) => (
                <div
                  key={m.metric_id}
                  className="rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-semibold text-text-primary">
                        {m.name}
                      </span>
                      <Badge variant="violet" size="sm">
                        {m.symbol}
                      </Badge>
                    </div>
                    <span className="font-mono text-[10.5px] text-text-muted">
                      {m.unit}
                    </span>
                  </div>
                  <code className="mt-1.5 block rounded-[var(--nf-radius-sm)] border border-border-muted bg-bg-base px-2.5 py-1.5 font-mono text-[11.5px] text-accent-cyan">
                    {m.formula}
                  </code>
                  <p className="mt-1.5 text-[12px] text-text-secondary">
                    {m.interpretation}
                  </p>
                  <p className="mt-1 text-[11px] text-text-muted">
                    <strong>Caveat:</strong> {m.limitations}
                  </p>
                </div>
              ))}
            </div>
          )}

          {tab === 'validator' && (
            <div className="space-y-4 rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Select
                  label="Benchmark Protocol"
                  value={protocolId}
                  onChange={(e) => setProtocolId(e.target.value)}
                  options={protocols.map((p) => ({
                    value: p.protocol_id,
                    label: p.name,
                  }))}
                />
                <Select
                  label="Algorithm (Metadata Only)"
                  value={algorithmId}
                  onChange={(e) => setAlgorithmId(e.target.value)}
                  options={algorithms.map((a) => ({
                    value: a.algorithm_id,
                    label: `${a.name} (${a.status})`,
                  }))}
                />
                <Select
                  label="Model (Phase 2.6 Registry)"
                  value={modelId}
                  onChange={(e) => setModelId(e.target.value)}
                  options={[
                    { value: 'simple_mlp', label: 'SimpleMLP' },
                    { value: 'logistic_regression', label: 'LogisticRegressionClassifier' },
                    { value: 'small_cnn', label: 'SmallCNN' },
                  ]}
                />
                <Select
                  label="Memory Strategy (Contract)"
                  value={memoryStrategyId}
                  onChange={(e) => setMemoryStrategyId(e.target.value)}
                  options={(capabilities?.memory_strategies ?? []).map((s) => ({
                    value: s.strategy_id,
                    label: `${s.name} (${s.status})`,
                  }))}
                />
                <Input
                  label="Memory Budget (samples)"
                  type="number"
                  min="1"
                  disabled={memoryStrategyId === 'none'}
                  value={memoryBudget}
                  onChange={(e) => setMemoryBudget(e.target.value)}
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    label="Seed"
                    type="number"
                    min="0"
                    value={randomSeed}
                    onChange={(e) => setRandomSeed(e.target.value)}
                  />
                  <Input
                    label="Epochs/Task"
                    type="number"
                    min="1"
                    max="200"
                    value={epochsPerTask}
                    onChange={(e) => setEpochsPerTask(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end">
                <Button
                  variant="primary"
                  size="sm"
                  disabled={validating}
                  onClick={() => void handleValidate()}
                >
                  {validating ? 'Validating…' : 'Validate Research Configuration'}
                </Button>
              </div>

              {validationResult && (
                <div
                  className={cn(
                    'space-y-2 rounded-[var(--nf-radius-md)] border p-3.5 text-[12px]',
                    validationResult.valid
                      ? 'border-status-success-border bg-status-success-soft text-status-success'
                      : 'border-status-error-border bg-status-error-soft text-status-error',
                  )}
                >
                  <div className="flex flex-wrap items-center gap-2 font-semibold">
                    {validationResult.valid ? (
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <AlertCircle className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>
                      {validationResult.valid
                        ? 'Configuration schema is valid'
                        : 'Configuration validation failed'}
                    </span>
                    <Badge variant="warning" size="sm">
                      Executable Now: {validationResult.executable_now ? 'Yes' : 'No (Phase 3.2+)'}
                    </Badge>
                  </div>
                  {validationResult.errors.length > 0 && (
                    <ul className="list-disc space-y-1 pl-5">
                      {validationResult.errors.map((errMsg, i) => (
                        <li key={i}>{errMsg}</li>
                      ))}
                    </ul>
                  )}
                  {validationResult.warnings.length > 0 && (
                    <ul className="list-disc space-y-1 pl-5 text-status-warning">
                      {validationResult.warnings.map((wMsg, i) => (
                        <li key={i}>{wMsg}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
