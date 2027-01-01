import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiClientError } from '@/api';
import { useTaskSequences } from '@/context/TaskSequencesContext';
import { PageContainer, PageHeader } from '@/components/layout';
import { Badge, buttonClasses, Card, EmptyState, useToast } from '@/components/ui';
import { SequenceBuilder } from '@/components/sequences';
import type { TaskSequenceDraftInput } from '@/types';

export function TaskSequenceBuilderPage() {
  const { sequenceId } = useParams<{ sequenceId: string }>();
  const isEditing = Boolean(sequenceId);
  const { getSequenceById, createSequence, updateSequence } = useTaskSequences();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);

  const existing = sequenceId ? getSequenceById(sequenceId) : undefined;

  if (isEditing && !existing) {
    return (
      <PageContainer>
        <PageHeader
          title="Sequence Not Found"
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
              Back to Task Sequences
            </Link>
          }
        />
        <Card>
          <EmptyState
            title={`Cannot edit unknown sequence “${sequenceId}”`}
            description="Return to the Task Sequences library to select an existing sequence or create a new one."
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

  const initialValue: TaskSequenceDraftInput | undefined = existing
    ? {
        name: existing.name,
        description: existing.description,
        objective: existing.objective,
        scenario: existing.scenario,
        difficulty: existing.difficulty,
        dataset: existing.dataset,
        tasks: existing.tasks.map((t) => ({
          ...t,
          classes: [...t.classes],
          metadata: { ...t.metadata },
        })),
      }
    : undefined;

  const handleSave = async (draft: TaskSequenceDraftInput) => {
    if (saving) return;
    setSaving(true);
    try {
      if (isEditing && sequenceId) {
        const updated = await updateSequence(sequenceId, draft);
        toast({
          variant: 'success',
          title: 'Sequence updated',
          description: `${updated.name} saved to backend.`,
        });
        navigate(`/task-sequences/${updated.id}`);
      } else {
        const created = await createSequence(draft);
        toast({
          variant: 'success',
          title: 'Task sequence created',
          description: `${created.name} persisted to backend.`,
        });
        navigate(`/task-sequences/${created.id}`);
      }
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Save failed',
        description:
          err instanceof ApiClientError
            ? err.detail
            : 'Unable to save task sequence to backend.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title={isEditing ? `Edit ${existing?.id}` : 'Create Task Sequence'}
        breadcrumbs={[
          { label: 'Workspace', to: '/' },
          { label: 'Task Sequences', to: '/task-sequences' },
          ...(isEditing && existing
            ? [
                { label: existing.id, to: `/task-sequences/${existing.id}` },
                { label: 'Edit' },
              ]
            : [{ label: 'New Sequence' }]),
        ]}
        badge={
          <Badge variant="violet" dot>
            {isEditing ? 'Editing Sequence' : 'Sequence Builder'}
          </Badge>
        }
        description="Assemble ordered continual-learning tasks, assign classes or domains, inspect distributions, and validate before saving."
        actions={
          <Link
            to={
              isEditing && existing
                ? `/task-sequences/${existing.id}`
                : '/task-sequences'
            }
            className={buttonClasses({ variant: 'secondary' })}
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {isEditing ? 'Back to Details' : 'Back to Library'}
          </Link>
        }
      />

      <SequenceBuilder
        initialValue={initialValue}
        submitLabel={saving ? 'Saving…' : isEditing ? 'Save Changes' : 'Save Sequence'}
        onSave={(draft) => void handleSave(draft)}
        onCancel={() =>
          navigate(
            isEditing && existing
              ? `/task-sequences/${existing.id}`
              : '/task-sequences',
          )
        }
      />
    </PageContainer>
  );
}
