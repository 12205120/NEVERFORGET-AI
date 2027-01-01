import { useState } from 'react';
import { Info, Save } from 'lucide-react';
import { MODEL_FAMILIES } from '@/data/modelsData';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  Input,
  Select,
  Textarea,
} from '@/components/ui';
import type {
  CustomModelDraftInput,
  ModelFamily,
  ModelModality,
} from '@/types';

export interface AddModelFormProps {
  initialValue?: CustomModelDraftInput;
  isEditing?: boolean;
  onSubmit: (
    draft: CustomModelDraftInput,
  ) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  onCancel: () => void;
}

type FormErrors = Partial<Record<keyof CustomModelDraftInput | 'form', string>>;

export function AddModelForm({
  initialValue,
  isEditing = false,
  onSubmit,
  onCancel,
}: AddModelFormProps) {
  const [draft, setDraft] = useState<CustomModelDraftInput>(
    initialValue ?? {
      id: '',
      name: '',
      family: 'Convolutional Network',
      architectureType: '',
      modality: 'Vision',
      description: '',
      parameterCountLabel: '',
      inputDimensions: '',
      configurationNotes: '',
    },
  );
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const nextErrors: FormErrors = {};

    if (draft.name.trim().length < 2) {
      nextErrors.name = 'Display name is required (at least 2 characters).';
    }
    if (!isEditing && !draft.id.trim()) {
      nextErrors.id = 'Unique model identifier is required.';
    }
    if (!draft.architectureType.trim()) {
      nextErrors.architectureType = 'Architecture type is required.';
    }
    if (draft.description.trim().length < 10) {
      nextErrors.description = 'Provide a short technical description (min 10 characters).';
    }
    if (!draft.parameterCountLabel.trim()) {
      nextErrors.parameterCountLabel = 'Provide an approximate parameter count or range.';
    }
    if (!draft.inputDimensions.trim()) {
      nextErrors.inputDimensions = 'Specify expected input dimensions.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await onSubmit(draft);
      if (!res.ok) {
        setErrors({ id: res.error, form: res.error });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <Card padded={false}>
        <CardHeader
          title={isEditing ? 'Edit Custom Model Metadata' : 'Define Custom Model Configuration'}
          description="Metadata only — does not import weights, call external registries, or enable inference."
          action={
            <Badge variant="cyan" size="sm">
              Custom Config
            </Badge>
          }
        />

        <CardContent className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-canvas/70 px-3.5 py-2.5 text-[12px] text-text-secondary">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-cyan" aria-hidden="true" />
            <span>
              Custom entries are stored in frontend application state and clearly separated from the built-in reference catalog.
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Model Display Name *"
              placeholder="e.g. ConvNeXt-Tiny-CL"
              value={draft.name}
              error={errors.name}
              onChange={(e) => {
                setDraft({ ...draft, name: e.target.value });
                if (errors.name) setErrors({ ...errors, name: undefined });
              }}
            />

            <Input
              label="Unique Model Identifier *"
              placeholder="e.g. convnext-tiny-cl"
              value={draft.id}
              disabled={isEditing}
              error={errors.id}
              helperText={
                isEditing
                  ? 'Identifier cannot be changed after creation.'
                  : 'Lowercase slug recommended (must be unique).'
              }
              onChange={(e) => {
                setDraft({ ...draft, id: e.target.value });
                if (errors.id) setErrors({ ...errors, id: undefined });
              }}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Select
              label="Model Family *"
              value={draft.family}
              options={MODEL_FAMILIES.map((f) => ({ value: f, label: f }))}
              onChange={(e) =>
                setDraft({ ...draft, family: e.target.value as ModelFamily })
              }
            />

            <Input
              label="Architecture Type *"
              placeholder="e.g. Hybrid CNN-ViT"
              value={draft.architectureType}
              error={errors.architectureType}
              onChange={(e) => {
                setDraft({ ...draft, architectureType: e.target.value });
                if (errors.architectureType)
                  setErrors({ ...errors, architectureType: undefined });
              }}
            />

            <Select
              label="Modality *"
              value={draft.modality}
              options={[
                { value: 'Vision', label: 'Vision' },
                { value: 'Language', label: 'Language' },
                { value: 'Multimodal', label: 'Multimodal' },
              ]}
              onChange={(e) =>
                setDraft({ ...draft, modality: e.target.value as ModelModality })
              }
            />
          </div>

          <Textarea
            label="Description *"
            placeholder="Summarize the architecture design and continual-learning research intent…"
            value={draft.description}
            error={errors.description}
            onChange={(e) => {
              setDraft({ ...draft, description: e.target.value });
              if (errors.description)
                setErrors({ ...errors, description: undefined });
            }}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Parameter Count / Approx. Range *"
              placeholder="e.g. ~28M params"
              value={draft.parameterCountLabel}
              error={errors.parameterCountLabel}
              onChange={(e) => {
                setDraft({ ...draft, parameterCountLabel: e.target.value });
                if (errors.parameterCountLabel)
                  setErrors({ ...errors, parameterCountLabel: undefined });
              }}
            />

            <Input
              label="Input Dimensions *"
              placeholder="e.g. 3 × 224 × 224"
              value={draft.inputDimensions}
              error={errors.inputDimensions}
              onChange={(e) => {
                setDraft({ ...draft, inputDimensions: e.target.value });
                if (errors.inputDimensions)
                  setErrors({ ...errors, inputDimensions: undefined });
              }}
            />
          </div>

          <Textarea
            label="Configuration Notes (optional)"
            placeholder="Record adaptation assumptions, normalization layers, or checkpoint references…"
            value={draft.configurationNotes ?? ''}
            onChange={(e) =>
              setDraft({ ...draft, configurationNotes: e.target.value })
            }
            className="min-h-[72px]"
          />
        </CardContent>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border-subtle bg-bg-sidebar/55 px-5 py-3.5">
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            leftIcon={<Save className="h-3.5 w-3.5" />}
          >
            {isEditing ? 'Save Changes' : 'Add Model Configuration'}
          </Button>
        </div>
      </Card>
    </form>
  );
}
