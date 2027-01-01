import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  Copy,
  Database,
  GitBranch,
  Layers,
  Pencil,
  Trash2,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { LEARNING_SCENARIO_MAP } from '@/data/taskSequencesData';
import { validateTaskSequence } from '@/lib/sequenceValidation';
import { useTaskSequences } from '@/context/TaskSequencesContext';
import { PageContainer, PageHeader } from '@/components/layout';
import {
  Badge,
  Button,
  buttonClasses,
  Card,
  ConfirmationDialog,
  EmptyState,
  useToast,
} from '@/components/ui';
import {
  ClassDistributionVisualization,
  SequenceDetailSection,
  SequenceValidationPanel,
  TaskSequenceTimeline,
} from '@/components/sequences';

const DIFFICULTY_VARIANT = {
  Introductory: 'success',
  Standard: 'cyan',
  Advanced: 'violet',
} as const;

export function TaskSequenceDetailPage() {
  const { sequenceId } = useParams<{ sequenceId: string }>();
  const { getSequenceById, duplicateSequence, deleteSequence } =
    useTaskSequences();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const sequence = sequenceId ? getSequenceById(sequenceId) : undefined;

  const validation = useMemo(
    () => (sequence ? validateTaskSequence(sequence) : null),
    [sequence],
  );

  if (!sequence || !validation) {
    return (
      <PageContainer>
        <PageHeader
          title="Task Sequence Not Found"
          breadcrumbs={[
            { label: 'Workspace', to: '/' },
            { label: 'Task Sequences', to: '/task-sequences' },
            { label: sequenceId ?? 'Unknown' },
          ]}
          actions={
            <Link
              to="/task-sequences"
              className={buttonClasses({ variant: 'secondary' })}
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Back to Library
            </Link>
          }
        />
        <Card>
          <EmptyState
            icon={<GitBranch className="h-5 w-5" />}
            title={`No sequence found for “${sequenceId ?? ''}”`}
            description="Sequences created in this session live in frontend memory. Return to the Task Sequences library to choose an existing sequence or build a new one."
            action={
              <Link
                to="/task-sequences"
                className={buttonClasses({ variant: 'primary' })}
              >
                Open Library
              </Link>
            }
          />
        </Card>
      </PageContainer>
    );
  }

  const scenario = LEARNING_SCENARIO_MAP[sequence.scenario];
  const isReferenced = sequence.referencedExperimentIds.length > 0;

  const handleDuplicate = async () => {
    try {
      const copy = await duplicateSequence(sequence.id);
      if (copy) {
        toast({
          variant: 'success',
          title: 'Sequence duplicated',
          description: `Created ${copy.name} in backend.`,
        });
        navigate(`/task-sequences/${copy.id}`);
      }
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Duplicate failed',
        description: err instanceof Error ? err.message : 'Could not duplicate sequence.',
      });
    }
  };

  const handleDeleteConfirm = async () => {
    if (isReferenced) {
      await handleDuplicate();
      setConfirmOpen(false);
      return;
    }
    const res = await deleteSequence(sequence.id);
    if (res.ok) {
      toast({
        variant: 'success',
        title: 'Sequence deleted',
        description: `Removed ${sequence.name} from backend.`,
      });
      navigate('/task-sequences');
    } else {
      toast({
        variant: 'warning',
        title: 'Delete failed',
        description: res.reason,
      });
    }
    setConfirmOpen(false);
  };

  return (
    <PageContainer>
      <PageHeader
        title={sequence.name}
        breadcrumbs={[
          { label: 'Workspace', to: '/' },
          { label: 'Task Sequences', to: '/task-sequences' },
          { label: sequence.id },
        ]}
        badge={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={sequence.isDemo ? 'neutral' : 'cyan'}>
              {sequence.isDemo ? 'DEMO CONFIGURATION' : 'Local Sequence'}
            </Badge>
            <Badge variant={DIFFICULTY_VARIANT[sequence.difficulty]}>
              {sequence.difficulty}
            </Badge>
          </div>
        }
        description={sequence.description}
        actions={
          <>
            <Link
              to={`/task-sequences/${sequence.id}/edit`}
              className={buttonClasses({ variant: 'secondary' })}
            >
              <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Edit Sequence
            </Link>
            <Button
              variant="outline"
              leftIcon={<Copy className="h-3.5 w-3.5" />}
              onClick={handleDuplicate}
            >
              Duplicate
            </Button>
            <Button
              variant="danger"
              leftIcon={<Trash2 className="h-3.5 w-3.5" />}
              onClick={() => setConfirmOpen(true)}
            >
              Delete
            </Button>
          </>
        }
      />

      {/* Referenced Experiments Safe Notice */}
      {isReferenced && (
        <div
          role="note"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--nf-radius-md)] border border-status-warning-border bg-status-warning-soft/45 px-4 py-2.5 text-[12px] text-status-warning"
        >
          <div className="flex items-start gap-2.5 sm:items-center">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 sm:mt-0" aria-hidden="true" />
            <span>
              Referenced by experiment(s):{' '}
              {sequence.referencedExperimentIds.map((expId, idx) => (
                <span key={expId}>
                  {idx > 0 && ', '}
                  <Link
                    to={`/experiments/${expId}`}
                    className="font-mono font-semibold underline hover:opacity-80"
                  >
                    {expId}
                  </Link>
                </span>
              ))}
              . Deletion is guarded to avoid silently invalidating linked experiments.
            </span>
          </div>
        </div>
      )}

      {/* Metadata strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface p-4">
          <p className="text-[11px] uppercase tracking-[0.06em] text-text-muted">
            Learning Scenario
          </p>
          <p className="mt-1.5 text-[13.5px] font-semibold text-text-primary">
            {scenario.label}
          </p>
        </div>
        <div className="rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface p-4">
          <p className="text-[11px] uppercase tracking-[0.06em] text-text-muted">
            Dataset Reference
          </p>
          <p className="mt-1.5 font-mono text-[13.5px] font-semibold text-accent-cyan">
            {sequence.dataset.name}
          </p>
        </div>
        <div className="rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface p-4">
          <p className="text-[11px] uppercase tracking-[0.06em] text-text-muted">
            Tasks / Unique Classes
          </p>
          <p className="mt-1.5 font-mono tabular-nums text-[13.5px] font-semibold text-text-primary">
            {sequence.tasks.length} tasks · {validation.uniqueClasses.length} classes
          </p>
        </div>
        <div className="rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface p-4">
          <p className="text-[11px] uppercase tracking-[0.06em] text-text-muted">
            Last Modified
          </p>
          <p className="mt-1.5 inline-flex items-center gap-1.5 font-mono text-[13px] text-text-primary">
            <Clock className="h-3.5 w-3.5 text-text-muted" aria-hidden="true" />
            {sequence.lastModifiedLabel}
          </p>
        </div>
      </div>

      {/* Research Objective & Dataset Details */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <SequenceDetailSection
          title="Research Objective & Scenario"
          description={scenario.description}
          badgeLabel={sequence.id}
          badgeVariant="violet"
          icon={<GitBranch className="h-3.5 w-3.5" />}
        >
          <p className="text-[13px] leading-[1.55] text-text-primary">
            {sequence.objective || 'No specific objective recorded.'}
          </p>
        </SequenceDetailSection>

        <SequenceDetailSection
          title="Dataset Information"
          description={sequence.dataset.category}
          badgeLabel={sequence.dataset.availability}
          badgeVariant="warning"
          icon={<Database className="h-3.5 w-3.5" />}
        >
          <p className="text-[13px] leading-[1.55] text-text-secondary">
            {sequence.dataset.description}
          </p>
          <p className="mt-3 font-mono text-[12px] tabular-nums text-text-muted">
            Catalog classes: {sequence.dataset.totalClasses} · Total illustrative samples:{' '}
            {validation.totalSamples.toLocaleString()}
          </p>
        </SequenceDetailSection>
      </div>

      {/* Ordered Task Progression Timeline */}
      <SequenceDetailSection
        title="Ordered Task Progression"
        description="Sequential visual flow showing task boundaries, assigned categories, and illustrative sample counts."
        badgeLabel="Live Timeline"
        badgeVariant="cyan"
        icon={<Layers className="h-3.5 w-3.5" />}
      >
        <TaskSequenceTimeline
          tasks={sequence.tasks}
          duplicateClasses={validation.duplicateClasses}
        />
      </SequenceDetailSection>

      {/* Class / Category Distribution Visualization */}
      <SequenceDetailSection
        title="Class & Sample Distribution"
        description="Illustrative class count and sample distribution per sequential task."
        badgeLabel="DEMO CONFIGURATION"
      >
        <ClassDistributionVisualization
          tasks={sequence.tasks}
          totalDatasetClasses={sequence.dataset.totalClasses}
        />
      </SequenceDetailSection>

      {/* Task-Level Breakdown */}
      <SequenceDetailSection
        title="Task-Level Details"
        description="Complete configuration metadata for every task in this sequence."
      >
        <div className="divide-y divide-border-muted">
          {sequence.tasks.map((task, idx) => (
            <div
              key={task.id}
              className="flex flex-col gap-2 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-[4px] border border-accent-violet-border bg-accent-violet-soft px-1.5 py-[1px] font-mono text-[10.5px] font-semibold text-accent-violet">
                    T{idx + 1}
                  </span>
                  <h4 className="text-[13.5px] font-semibold text-text-primary">
                    {task.name}
                  </h4>
                  {task.metadata.domainTag && (
                    <Badge variant="neutral" size="sm">
                      {task.metadata.domainTag}
                    </Badge>
                  )}
                </div>
                {task.description && (
                  <p className="text-[12.5px] leading-[1.45] text-text-secondary">
                    {task.description}
                  </p>
                )}
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {task.classes.map((cls) => (
                    <Badge key={cls} variant="cyan" size="sm">
                      {cls}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="shrink-0 text-left font-mono text-[11.5px] tabular-nums text-text-muted sm:text-right">
                <p>{task.sampleCount.toLocaleString()} samples</p>
                {task.metadata.evaluationWeight && (
                  <p className="mt-0.5">Weight: {task.metadata.evaluationWeight}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </SequenceDetailSection>

      {/* Validation Status */}
      <SequenceValidationPanel validation={validation} />

      <div className="pt-1">
        <Link
          to="/task-sequences"
          className={buttonClasses({ variant: 'secondary' })}
        >
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Back to Task Sequences
        </Link>
      </div>

      {/* Safe Deletion Dialog */}
      <ConfirmationDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleDeleteConfirm}
        title={
          isReferenced
            ? 'Sequence Referenced by Experiments'
            : 'Delete Task Sequence'
        }
        description={
          isReferenced
            ? `"${sequence.name}" (${sequence.id}) is linked to active experiment records and cannot be silently deleted.`
            : `Are you sure you want to delete "${sequence.name}" (${sequence.id}) from frontend state? This action cannot be undone.`
        }
        warningText={
          isReferenced
            ? `Referenced by: ${sequence.referencedExperimentIds.join(', ')}. Duplicate this sequence instead to create an independent editable copy.`
            : undefined
        }
        confirmLabel={isReferenced ? 'Duplicate Instead' : 'Delete Sequence'}
        danger={!isReferenced}
      />
    </PageContainer>
  );
}
