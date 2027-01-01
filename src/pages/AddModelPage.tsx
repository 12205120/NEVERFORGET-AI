import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useModels } from '@/context/ModelsContext';
import { PageContainer, PageHeader } from '@/components/layout';
import { Badge, buttonClasses, Card, EmptyState, useToast } from '@/components/ui';
import { AddModelForm } from '@/components/models';
import type { CustomModelDraftInput } from '@/types';

export function AddModelPage() {
  const { modelId } = useParams<{ modelId: string }>();
  const isEditing = Boolean(modelId);
  const { getModelById, addCustomModel, updateCustomModel } = useModels();
  const navigate = useNavigate();
  const { toast } = useToast();

  const existing = modelId ? getModelById(modelId) : undefined;

  if (isEditing && (!existing || !existing.isCustom)) {
    return (
      <PageContainer>
        <PageHeader
          title="Cannot Edit Model"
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
            title="Only custom model configurations can be edited"
            description="Built-in reference catalog entries are read-only. Create a new custom model configuration instead."
            action={
              <Link
                to="/models/new"
                className={buttonClasses({ variant: 'primary' })}
              >
                Add Custom Model
              </Link>
            }
          />
        </Card>
      </PageContainer>
    );
  }

  const initialValue: CustomModelDraftInput | undefined = existing
    ? {
        id: existing.id,
        name: existing.name,
        family: existing.family,
        architectureType: existing.architectureType,
        modality: existing.modality,
        description: existing.description,
        parameterCountLabel: existing.parameterCountLabel,
        inputDimensions: existing.configuration.inputDimensions,
        configurationNotes: existing.configuration.settingsNote ?? '',
      }
    : undefined;

  const handleSubmit = async (draft: CustomModelDraftInput) => {
    if (isEditing && existing) {
      const res = await updateCustomModel(existing.id, draft);
      if (!res.ok) {
        toast({ variant: 'error', title: 'Update failed', description: res.error });
        return { ok: false, error: res.error };
      }
      toast({
        variant: 'success',
        title: 'Model configuration updated',
        description: `Saved changes to ${draft.name} via backend API.`,
      });
      navigate(`/models/${existing.id}`);
      return { ok: true };
    }

    const res = await addCustomModel(draft);
    if (!res.ok || !res.model) {
      toast({ variant: 'error', title: 'Save failed', description: res.error });
      return { ok: false, error: res.error };
    }
    toast({
      variant: 'success',
      title: 'Model configuration saved',
      description: `${res.model.name} persisted to backend (metadata only — not instantiated).`,
    });
    navigate(`/models/${res.model.id}`);
    return { ok: true };
  };

  return (
    <PageContainer>
      <PageHeader
        title={isEditing ? `Edit ${existing?.name}` : 'Add Custom Model'}
        breadcrumbs={[
          { label: 'Intelligence', to: '/' },
          { label: 'Models', to: '/models' },
          ...(isEditing && existing
            ? [{ label: existing.id, to: `/models/${existing.id}` }, { label: 'Edit' }]
            : [{ label: 'New Model' }]),
        ]}
        badge={
          <Badge variant="cyan" dot>
            Metadata Only
          </Badge>
        }
        description="Register a custom model architecture description in frontend state for planning and experiment selection."
        actions={
          <Link
            to={isEditing && existing ? `/models/${existing.id}` : '/models'}
            className={buttonClasses({ variant: 'secondary' })}
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {isEditing ? 'Back to Details' : 'Back to Models'}
          </Link>
        }
      />

      <AddModelForm
        initialValue={initialValue}
        isEditing={isEditing}
        onSubmit={handleSubmit}
        onCancel={() =>
          navigate(isEditing && existing ? `/models/${existing.id}` : '/models')
        }
      />
    </PageContainer>
  );
}
