import { useMemo, useState } from 'react';
import { ArrowLeft, FlaskConical, GitBranch, Layers } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useModels } from '@/context/ModelsContext';
import { useExperiments } from '@/context/ExperimentsContext';
import { useTaskSequences } from '@/context/TaskSequencesContext';
import { PageContainer, PageHeader } from '@/components/layout';
import {
  Badge,
  buttonClasses,
  Card,
  CardContent,
  CardHeader,
  ConfirmationDialog,
  EmptyState,
  useToast,
} from '@/components/ui';
import {
  ArchitectureOverview,
  ContinualLearningSuitability,
  ModelConfigurationPanel,
  ModelDetailHeader,
} from '@/components/models';
import { ExperimentStatusBadge } from '@/components/experiments';

export function ModelDetailPage() {
  const { modelId } = useParams<{ modelId: string }>();
  const { getModelById, compareIds, toggleCompare, deleteCustomModel } =
    useModels();
  const { experiments } = useExperiments();
  const { sequences } = useTaskSequences();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const model = modelId ? getModelById(modelId) : undefined;

  // Real cross-reference against live Experiments & Task Sequences (no fabricated relationships)
  const linkedExperiments = useMemo(() => {
    if (!model) return [];
    return experiments.filter(
      (exp) =>
        exp.model.architecture.toLowerCase() === model.name.toLowerCase() ||
        exp.model.identifier.toLowerCase() === model.id.toLowerCase(),
    );
  }, [experiments, model]);

  const linkedSequences = useMemo(() => {
    if (linkedExperiments.length === 0) return [];
    const expIds = new Set(linkedExperiments.map((e) => e.id));
    return sequences.filter((seq) =>
      seq.referencedExperimentIds.some((eid) => expIds.has(eid)),
    );
  }, [linkedExperiments, sequences]);

  if (!model) {
    return (
      <PageContainer>
        <PageHeader
          title="Model Not Found"
          breadcrumbs={[
            { label: 'Intelligence', to: '/' },
            { label: 'Models', to: '/models' },
            { label: modelId ?? 'Unknown' },
          ]}
          actions={
            <Link
              to="/models"
              className={buttonClasses({ variant: 'secondary' })}
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Back to Models
            </Link>
          }
        />
        <Card>
          <EmptyState
            icon={<Layers className="h-5 w-5" />}
            title={`No model found for “${modelId ?? ''}”`}
            description="Return to the Models catalog to explore built-in architectures or add a custom configuration."
            action={
              <Link
                to="/models"
                className={buttonClasses({ variant: 'primary' })}
              >
                Open Models Workspace
              </Link>
            }
          />
        </Card>
      </PageContainer>
    );
  }

  const handleConfirmDelete = async () => {
    const res = await deleteCustomModel(model.id);
    if (res.ok) {
      toast({
        variant: 'success',
        title: 'Model configuration deleted',
        description: `Removed ${model.name} from backend.`,
      });
      navigate('/models');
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
      <ModelDetailHeader
        model={model}
        isSelectedForCompare={compareIds.includes(model.id)}
        onToggleCompare={() => toggleCompare(model.id)}
        onDeleteRequest={model.isCustom ? () => setConfirmOpen(true) : undefined}
      />

      {/* Architecture + Configuration Specs */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-6">
          <ArchitectureOverview model={model} />
        </div>
        <div className="xl:col-span-6">
          <ModelConfigurationPanel model={model} />
        </div>
      </section>

      {/* Continual-Learning Suitability */}
      <ContinualLearningSuitability model={model} />

      {/* Usage Metadata cross-linked from real state */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card padded={false}>
          <CardHeader
            title="Experiments Referencing This Model"
            description="Derived live from current Experiments state."
            action={
              <Badge variant="violet" size="sm">
                {linkedExperiments.length} linked
              </Badge>
            }
          />
          <CardContent>
            {linkedExperiments.length > 0 ? (
              <ul className="divide-y divide-border-muted">
                {linkedExperiments.map((exp) => (
                  <li
                    key={exp.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/experiments/${exp.id}`}
                        className="truncate text-[13px] font-medium text-text-primary transition-colors hover:text-accent-violet"
                      >
                        {exp.name}
                      </Link>
                      <p className="font-mono text-[10.5px] text-text-muted">
                        {exp.id} · {exp.dataset.name}
                      </p>
                    </div>
                    <ExperimentStatusBadge status={exp.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                compact
                icon={<FlaskConical className="h-4.5 w-4.5" />}
                title="No experiments reference this model"
                description="Select this architecture in the New Experiment wizard to link it to a run configuration."
                action={
                  <Link
                    to="/experiments/new"
                    className={buttonClasses({ variant: 'secondary', size: 'sm' })}
                  >
                    New Experiment
                  </Link>
                }
              />
            )}
          </CardContent>
        </Card>

        <Card padded={false}>
          <CardHeader
            title="Associated Task Sequences"
            description="Sequences referenced by the experiments above."
            action={
              <Badge variant="cyan" size="sm">
                {linkedSequences.length} linked
              </Badge>
            }
          />
          <CardContent>
            {linkedSequences.length > 0 ? (
              <ul className="divide-y divide-border-muted">
                {linkedSequences.map((seq) => (
                  <li
                    key={seq.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/task-sequences/${seq.id}`}
                        className="truncate text-[13px] font-medium text-text-primary transition-colors hover:text-accent-violet"
                      >
                        {seq.name}
                      </Link>
                      <p className="font-mono text-[10.5px] text-text-muted">
                        {seq.id} · {seq.tasks.length} tasks
                      </p>
                    </div>
                    <Badge variant="neutral" size="sm">
                      {seq.dataset.name}
                    </Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                compact
                icon={<GitBranch className="h-4.5 w-4.5" />}
                title="No associated task sequences"
                description="Task sequences linked to experiments using this model will appear here automatically."
              />
            )}
          </CardContent>
        </Card>
      </section>

      <ConfirmationDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Custom Model Configuration"
        description={`Remove "${model.name}" (${model.id}) from frontend state?`}
        confirmLabel="Delete Configuration"
        danger
      />
    </PageContainer>
  );
}
