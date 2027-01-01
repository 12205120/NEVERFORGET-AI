import { useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BrainCircuit,
  Clock,
  FlaskConical,
  GitBranch,
  History,
  Info,
  Pencil,
  Trash2,
  TrendingDown,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiClientError } from '@/api';
import { LEARNING_METHOD_MAP } from '@/data/experimentsData';
import { useExperiments } from '@/context/ExperimentsContext';
import { PageContainer, PageHeader, SectionHeader } from '@/components/layout';
import {
  Badge,
  Button,
  buttonClasses,
  Card,
  ConfirmationDialog,
  EmptyState,
  Input,
  Modal,
  Textarea,
  useToast,
} from '@/components/ui';
import {
  ExperimentConfigurationSummary,
  ExperimentDetailSection,
  ExperimentRunsPanel,
  ExperimentStatusBadge,
  SequentialBaselinePanel,
} from '@/components/experiments';

const FUTURE_RESULT_SECTIONS = [
  {
    id: 'retention',
    title: 'Knowledge Retention',
    description: 'Average and per-task retention accuracy across sequential updates.',
    emptyTitle: 'No retention metrics recorded',
    emptyDescription:
      'Evaluation results will appear here once a training and evaluation engine executes this configuration.',
    icon: <Activity className="h-3.5 w-3.5" />,
  },
  {
    id: 'forgetting',
    title: 'Forgetting Analysis',
    description: 'Backward transfer and performance drop measured on earlier tasks.',
    emptyTitle: 'No forgetting measurements available',
    emptyDescription:
      'Catastrophic forgetting curves and drift deltas are deferred to future execution modules.',
    icon: <TrendingDown className="h-3.5 w-3.5" />,
  },
  {
    id: 'task-performance',
    title: 'Task Performance',
    description: 'Per-task accuracy matrix comparing initial vs. post-sequence states.',
    emptyTitle: 'Task matrix awaiting execution',
    emptyDescription:
      'No synthetic task scores are displayed. Live evaluation matrices populate after backend integration.',
    icon: <BarChart3 className="h-3.5 w-3.5" />,
  },
  {
    id: 'memory-utilization',
    title: 'Memory Utilization',
    description: 'Actual buffer occupancy and parameter snapshot footprint during runs.',
    emptyTitle: 'No live memory telemetry',
    emptyDescription:
      'Configured budget metadata is shown above. Runtime memory allocation monitoring is not yet implemented.',
    icon: <BrainCircuit className="h-3.5 w-3.5" />,
  },
  {
    id: 'training-history',
    title: 'Training History',
    description: 'Epoch progression, loss logs, and checkpoint event timeline.',
    emptyTitle: 'No training logs recorded',
    emptyDescription:
      'Chronological run logs and checkpoints will stream here once GPU orchestration is connected.',
    icon: <History className="h-3.5 w-3.5" />,
  },
];

export function ExperimentDetailPage() {
  const { experimentId } = useParams<{ experimentId: string }>();
  const { getExperimentById, updateExperiment, deleteExperiment } =
    useExperiments();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const experiment = experimentId ? getExperimentById(experimentId) : undefined;

  if (!experiment) {
    return (
      <PageContainer>
        <PageHeader
          title="Experiment Not Found"
          breadcrumbs={[
            { label: 'Workspace', to: '/' },
            { label: 'Experiments', to: '/experiments' },
            { label: experimentId ?? 'Unknown' },
          ]}
          actions={
            <Link
              to="/experiments"
              className={buttonClasses({ variant: 'secondary' })}
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Back to Experiments
            </Link>
          }
        />
        <Card>
          <EmptyState
            icon={<FlaskConical className="h-5 w-5" />}
            title={`No experiment found for “${experimentId ?? ''}”`}
            description="Experiments created in this session live in frontend memory. Return to the Experiments workspace to select an existing record or create a new draft."
            action={
              <Link
                to="/experiments"
                className={buttonClasses({ variant: 'primary' })}
              >
                Return to Experiments
              </Link>
            }
          />
        </Card>
      </PageContainer>
    );
  }

  const method = LEARNING_METHOD_MAP[experiment.method];

  return (
    <PageContainer>
      <PageHeader
        title={experiment.name}
        breadcrumbs={[
          { label: 'Workspace', to: '/' },
          { label: 'Experiments', to: '/experiments' },
          { label: experiment.id },
        ]}
        badge={
          <div className="flex flex-wrap items-center gap-2">
            <ExperimentStatusBadge status={experiment.status} size="md" />
            <Badge variant="success">Persisted Record</Badge>
          </div>
        }
        description={experiment.description}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Pencil className="h-3.5 w-3.5" />}
              onClick={() => {
                setEditName(experiment.name);
                setEditDescription(experiment.description);
                setEditOpen(true);
              }}
            >
              Edit Metadata
            </Button>
            <Button
              variant="danger"
              size="sm"
              leftIcon={<Trash2 className="h-3.5 w-3.5" />}
              onClick={() => setDeleteOpen(true)}
            >
              Delete
            </Button>
            <Link
              to="/experiments"
              className={buttonClasses({ variant: 'secondary' })}
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Back to Experiments
            </Link>
          </div>
        }
      />

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Experiment Metadata"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={saving || !editName.trim()}
              onClick={async () => {
                if (saving || !editName.trim()) return;
                setSaving(true);
                try {
                  await updateExperiment(experiment.id, {
                    name: editName.trim(),
                    description: editDescription.trim() || null,
                  });
                  toast({
                    variant: 'success',
                    title: 'Experiment updated',
                    description: 'Metadata persisted to backend.',
                  });
                  setEditOpen(false);
                } catch (err) {
                  toast({
                    variant: 'error',
                    title: 'Update failed',
                    description:
                      err instanceof ApiClientError
                        ? err.detail
                        : 'Could not update experiment.',
                  });
                } finally {
                  setSaving(false);
                }
              }}
            >
              {saving ? 'Saving…' : 'Save Changes'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="Experiment Name"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
          />
          <Textarea
            label="Description"
            rows={3}
            value={editDescription}
            onChange={(e) => setEditDescription(e.target.value)}
          />
        </div>
      </Modal>

      <ConfirmationDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={async () => {
          try {
            await deleteExperiment(experiment.id);
            toast({
              variant: 'success',
              title: 'Experiment deleted',
              description: `${experiment.name} deleted from backend. Linked research records were preserved.`,
            });
            navigate('/experiments');
          } catch (err) {
            toast({
              variant: 'error',
              title: 'Delete failed',
              description:
                err instanceof ApiClientError
                  ? err.detail
                  : 'Could not delete experiment.',
            });
          } finally {
            setDeleteOpen(false);
          }
        }}
        title="Delete Experiment?"
        description={`Permanently remove "${experiment.name}" from the backend database?`}
        warningText="Associated research records will NOT be deleted (their experiment link is set to null)."
        confirmLabel="Delete Experiment"
        danger
      />

      {/* Metadata strip */}
      <div
        role="note"
        className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-surface px-4 py-3 text-[12px]"
      >
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-text-secondary">
          <span>
            ID:{' '}
            <code className="font-mono text-text-primary">{experiment.id}</code>
          </span>
          <span>
            Method:{' '}
            <strong className="font-medium text-text-primary">
              {method.shortName}
            </strong>
          </span>
          <span>
            Owner:{' '}
            <strong className="font-medium text-text-primary">
              {experiment.owner}
            </strong>
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-text-muted">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Updated {experiment.updatedLabel}
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-accent-violet">
          <Info className="h-3.5 w-3.5" aria-hidden="true" />
          No model training executed
        </span>
      </div>

      {/* Structural Task Sequence Visualization */}
      <ExperimentDetailSection
        title="Configured Task Sequence"
        description={`Ordered representation of the ${experiment.taskSequence.tasks.length} sequential tasks (${experiment.taskSequence.ordering} ordering).`}
        badgeLabel="Configuration Blueprint"
        icon={<GitBranch className="h-3.5 w-3.5" />}
      >
        <div className="nf-canvas-dots overflow-x-auto rounded-[var(--nf-radius-md)] border border-border-muted p-4">
          <ol className="flex min-w-max items-center gap-2.5">
            {experiment.taskSequence.tasks.map((task, idx) => (
              <li key={task.id} className="flex items-center gap-2.5">
                <div className="min-w-[148px] rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-surface px-3 py-2.5 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] font-semibold text-accent-violet">
                      T{idx + 1}
                    </span>
                    <span className="h-1.5 w-1.5 rounded-full bg-accent-cyan" aria-hidden="true" />
                  </div>
                  <p className="mt-1 text-[12.5px] font-medium text-text-primary">
                    {task.name}
                  </p>
                </div>
                {idx < experiment.taskSequence.tasks.length - 1 && (
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-text-muted"
                    aria-hidden="true"
                  />
                )}
              </li>
            ))}
          </ol>
        </div>
      </ExperimentDetailSection>

      {/* Complete Configuration Summary */}
      <section className="space-y-3.5">
        <SectionHeader
          eyebrow="Specification"
          title="Experiment Configuration"
          description="Model, dataset, continual-learning strategy, memory metadata, and research objective."
        />
        <ExperimentConfigurationSummary config={experiment} />
      </section>

      {/* Orchestration & Execution Runs (Phase 2.5 Test Lifecycle Executor) */}
      <section className="space-y-3.5">
        <SectionHeader
          eyebrow="Orchestration"
          title="Execution Management"
          description="Validate configuration, submit safe local test runs, inspect structured logs, registered artifacts, and reproducibility snapshots."
        />
        <ExperimentRunsPanel experimentId={experiment.id} />
      </section>

      {/* Phase 3.3 Sequential Baseline (Naive Fine-tuning) */}
      <section className="space-y-3.5">
        <SectionHeader
          eyebrow="Continual Learning Baseline"
          title="Sequential Training (Naive Fine-tuning)"
          description="Reference sequential baseline across a validated task sequence with real task-by-task evaluation matrix and boundary checkpoints."
        />
        <SequentialBaselinePanel experimentId={experiment.id} />
      </section>

      {/* Structured Sections for Future Experimental Results */}
      <section className="space-y-3.5">
        <SectionHeader
          eyebrow="Future Modules"
          title="Evaluation & Results Placeholders"
          description="No fabricated experimental findings are shown. These sections reserve layout slots for future training and analytics modules."
        />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {FUTURE_RESULT_SECTIONS.map((sec, idx) => (
            <ExperimentDetailSection
              key={sec.id}
              title={sec.title}
              description={sec.description}
              badgeLabel="Awaiting Execution"
              icon={sec.icon}
              className={idx === FUTURE_RESULT_SECTIONS.length - 1 ? 'lg:col-span-2' : undefined}
            >
              <EmptyState
                compact
                title={sec.emptyTitle}
                description={sec.emptyDescription}
                badge={
                  <Badge variant="neutral" size="sm">
                    Future Result Slot
                  </Badge>
                }
              />
            </ExperimentDetailSection>
          ))}
        </div>
      </section>
    </PageContainer>
  );
}
