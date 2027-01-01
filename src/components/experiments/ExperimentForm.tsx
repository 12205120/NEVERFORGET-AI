import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Info,
} from 'lucide-react';
import {
  ILLUSTRATIVE_DATASETS,
  LEARNING_METHOD_MAP,
} from '@/data/experimentsData';
import { useModels } from '@/context/ModelsContext';
import { useMemoryLab } from '@/context/MemoryLabContext';
import { useSettings } from '@/context/SettingsContext';
import { cn } from '@/lib/cn';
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
import type { ExperimentDraftInput } from '@/types';
import { ExperimentConfigurationSummary } from './ExperimentConfigurationSummary';
import { MemoryConfiguration } from './MemoryConfiguration';
import { MethodSelector } from './MethodSelector';
import { TaskSequenceEditor } from './TaskSequenceEditor';

export interface ExperimentFormProps {
  onSubmit: (draft: ExperimentDraftInput) => void;
  onCancel: () => void;
}

const STEPS = [
  { id: 'basic', code: 'A', label: 'Basic Info', title: 'Basic Information' },
  { id: 'model', code: 'B', label: 'Model', title: 'Model Configuration' },
  { id: 'dataset', code: 'C', label: 'Dataset', title: 'Dataset Configuration' },
  { id: 'tasks', code: 'D', label: 'Tasks', title: 'Task Sequence' },
  { id: 'method', code: 'E', label: 'Method', title: 'Continual Learning Method' },
  { id: 'memory', code: 'F', label: 'Memory', title: 'Memory Configuration' },
  { id: 'review', code: 'G', label: 'Review', title: 'Review & Create' },
] as const;

type FormErrors = {
  name?: string;
  description?: string;
  objective?: string;
  modelIdentifier?: string;
  numClasses?: string;
  split?: string;
  tasks?: string;
  budget?: string;
  replayBufferCapacity?: string;
};

function createInitialDraft(
  defaults?: {
    modelArchitecture: string;
    modelIdentifier: string;
    method: ExperimentDraftInput['method'];
    memoryConfigId?: string;
    memoryStrategyName?: string;
    memoryBudget: number;
    memoryUnit: ExperimentDraftInput['memory']['unit'];
  },
): ExperimentDraftInput {
  const defaultDataset = ILLUSTRATIVE_DATASETS[0];
  return {
    name: '',
    description: '',
    objective: '',
    model: {
      architecture: defaults?.modelArchitecture ?? 'ResNet-18',
      identifier: defaults?.modelIdentifier ?? 'resnet-18',
      checkpoint: '',
    },
    dataset: {
      id: defaultDataset.id,
      name: defaultDataset.name,
      description: defaultDataset.description,
      numClasses: defaultDataset.defaultClasses,
      split: defaultDataset.defaultSplit,
    },
    taskSequence: {
      ordering: 'sequential',
      tasks: [
        { id: 'init-t1', name: 'Task 1' },
        { id: 'init-t2', name: 'Task 2' },
        { id: 'init-t3', name: 'Task 3' },
        { id: 'init-t4', name: 'Task 4' },
      ],
    },
    method: defaults?.method ?? 'experience-replay',
    memory: {
      budget: defaults?.memoryBudget ?? 2,
      unit: defaults?.memoryUnit ?? 'GB',
      replayBufferCapacity: 2000,
      memoryConfigId: defaults?.memoryConfigId,
      memoryStrategyName: defaults?.memoryStrategyName,
    },
  };
}

export function ExperimentForm({ onSubmit, onCancel }: ExperimentFormProps) {
  const { models } = useModels();
  const { configs: memoryConfigs } = useMemoryLab();
  const { settings } = useSettings();
  const [stepIndex, setStepIndex] = useState(0);
  const [draft, setDraft] = useState<ExperimentDraftInput>(() => {
    const matchedModel = models.find(
      (m) => m.id === settings.experimentDefaults.defaultModelId,
    );
    const matchedMemory = memoryConfigs.find(
      (c) => c.id === settings.experimentDefaults.defaultMemoryConfigId,
    );
    return createInitialDraft({
      modelArchitecture: matchedModel?.name ?? models[0]?.name ?? 'ResNet-18',
      modelIdentifier: matchedModel?.id ?? models[0]?.id ?? 'resnet-18',
      method: settings.experimentDefaults.defaultMethod,
      memoryConfigId: matchedMemory?.id,
      memoryStrategyName: matchedMemory ? matchedMemory.name : undefined,
      memoryBudget: settings.memory.defaultBudget,
      memoryUnit: settings.memory.preferredUnit,
    });
  });
  const [errors, setErrors] = useState<FormErrors>({});

  const currentStep = STEPS[stepIndex];

  const validateStep = (idx: number): FormErrors => {
    const nextErrors: FormErrors = {};
    if (idx === 0) {
      if (draft.name.trim().length < 3) {
        nextErrors.name = 'Enter an experiment name (at least 3 characters).';
      }
      if (draft.description.trim().length < 10) {
        nextErrors.description =
          'Provide a brief description (at least 10 characters).';
      }
      if (draft.objective.trim().length < 5) {
        nextErrors.objective = 'Specify the research objective.';
      }
    } else if (idx === 1) {
      if (!draft.model.identifier.trim()) {
        nextErrors.modelIdentifier =
          'Enter a model identifier or configuration name.';
      }
    } else if (idx === 2) {
      if (!Number.isFinite(draft.dataset.numClasses) || draft.dataset.numClasses < 2) {
        nextErrors.numClasses = 'Number of classes must be at least 2.';
      }
      if (!draft.dataset.split.trim()) {
        nextErrors.split = 'Specify a dataset split configuration.';
      }
    } else if (idx === 3) {
      if (draft.taskSequence.tasks.length < 2) {
        nextErrors.tasks = 'Configure at least 2 sequential tasks.';
      } else if (draft.taskSequence.tasks.some((t) => !t.name.trim())) {
        nextErrors.tasks = 'Every task in the sequence must have a name.';
      }
    } else if (idx === 5) {
      if (!Number.isFinite(draft.memory.budget) || draft.memory.budget <= 0) {
        nextErrors.budget = 'Memory budget must be greater than 0.';
      }
      const methodMeta = LEARNING_METHOD_MAP[draft.method];
      if (
        methodMeta.supportsReplayBuffer &&
        (!draft.memory.replayBufferCapacity ||
          draft.memory.replayBufferCapacity < 10)
      ) {
        nextErrors.replayBufferCapacity =
          'Replay buffer capacity must be at least 10 samples.';
      }
    }
    return nextErrors;
  };

  const validateAll = (): { valid: boolean; firstErrorStep: number; allErrors: FormErrors } => {
    let combined: FormErrors = {};
    let firstErrorStep = -1;
    for (let i = 0; i < STEPS.length - 1; i++) {
      const stepErrs = validateStep(i);
      if (Object.keys(stepErrs).length > 0 && firstErrorStep === -1) {
        firstErrorStep = i;
      }
      combined = { ...combined, ...stepErrs };
    }
    return {
      valid: Object.keys(combined).length === 0,
      firstErrorStep,
      allErrors: combined,
    };
  };

  const handleNext = () => {
    const stepErrors = validateStep(stepIndex);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }
    setErrors({});
    setStepIndex((prev) => Math.min(STEPS.length - 1, prev + 1));
  };

  const handleBack = () => {
    setErrors({});
    setStepIndex((prev) => Math.max(0, prev - 1));
  };

  const handleCreate = () => {
    const check = validateAll();
    if (!check.valid) {
      setErrors(check.allErrors);
      if (check.firstErrorStep >= 0) {
        setStepIndex(check.firstErrorStep);
      }
      return;
    }
    onSubmit(draft);
  };

  const selectedModelMeta = models.find(
    (m) =>
      m.name === draft.model.architecture ||
      m.id === draft.model.identifier,
  );

  return (
    <div className="space-y-5">
      {/* Step indicator rail */}
      <nav aria-label="Experiment configuration steps">
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {STEPS.map((step, idx) => {
            const isActive = idx === stepIndex;
            const isCompleted = idx < stepIndex;
            return (
              <li key={step.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (idx <= stepIndex) {
                      setErrors({});
                      setStepIndex(idx);
                    } else {
                      const stepErrors = validateStep(stepIndex);
                      if (Object.keys(stepErrors).length === 0) {
                        setErrors({});
                        setStepIndex(idx);
                      } else {
                        setErrors(stepErrors);
                      }
                    }
                  }}
                  aria-current={isActive ? 'step' : undefined}
                  className={cn(
                    'flex w-full cursor-pointer items-center gap-2 rounded-[var(--nf-radius-md)] border px-2.5 py-2 text-left',
                    'transition-colors duration-[var(--nf-duration-fast)]',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-violet',
                    isActive
                      ? 'border-accent-violet bg-accent-violet-soft text-text-primary'
                      : isCompleted
                        ? 'border-status-success-border bg-status-success-soft/45 text-text-primary hover:border-status-success'
                        : 'border-border-subtle bg-bg-surface text-text-muted hover:border-border-strong hover:text-text-secondary',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-full font-mono text-[10.5px] font-semibold',
                      isActive
                        ? 'bg-accent-violet text-text-inverse'
                        : isCompleted
                          ? 'bg-status-success text-text-inverse'
                          : 'bg-bg-elevated text-text-muted',
                    )}
                  >
                    {isCompleted ? <Check className="h-3 w-3" /> : step.code}
                  </span>
                  <span className="truncate text-[12px] font-medium">
                    {step.label}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Active step panel */}
      <Card padded={false}>
        <CardHeader
          title={`${currentStep.code}. ${currentStep.title}`}
          description={`Step ${stepIndex + 1} of ${STEPS.length} · Saved in frontend application state as a Draft configuration.`}
          action={
            <Badge variant="violet" size="sm">
              Config Only
            </Badge>
          }
        />

        <CardContent className="space-y-5">
          {stepIndex === 0 && (
            <div className="space-y-4">
              <Input
                label="Experiment Name *"
                placeholder="e.g. Split-CIFAR Replay Baseline"
                value={draft.name}
                error={errors.name}
                onChange={(e) => {
                  setDraft({ ...draft, name: e.target.value });
                  if (errors.name) setErrors({ ...errors, name: undefined });
                }}
              />
              <Textarea
                label="Description *"
                placeholder="Summarize the hypothesis, setup, and scope of this experiment configuration…"
                value={draft.description}
                error={errors.description}
                onChange={(e) => {
                  setDraft({ ...draft, description: e.target.value });
                  if (errors.description)
                    setErrors({ ...errors, description: undefined });
                }}
              />
              <Input
                label="Research Objective *"
                placeholder="e.g. Compare retention trade-offs under bounded replay memory"
                value={draft.objective}
                error={errors.objective}
                onChange={(e) => {
                  setDraft({ ...draft, objective: e.target.value });
                  if (errors.objective)
                    setErrors({ ...errors, objective: undefined });
                }}
              />
            </div>
          )}

          {stepIndex === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Select
                  label="Model Architecture (from Models Catalog)"
                  value={draft.model.architecture}
                  options={models.map((m) => ({
                    value: m.name,
                    label: `${m.name} (${m.family}${m.isCustom ? ' · Custom' : ''})`,
                  }))}
                  onChange={(e) => {
                    const chosen = models.find(
                      (m) => m.name === e.target.value,
                    );
                    setDraft({
                      ...draft,
                      model: {
                        ...draft.model,
                        architecture: e.target.value,
                        identifier: chosen?.id ?? draft.model.identifier,
                      },
                    });
                  }}
                />
                <Input
                  label="Model Identifier / Configuration Name *"
                  value={draft.model.identifier}
                  error={errors.modelIdentifier}
                  onChange={(e) => {
                    setDraft({
                      ...draft,
                      model: { ...draft.model, identifier: e.target.value },
                    });
                    if (errors.modelIdentifier)
                      setErrors({ ...errors, modelIdentifier: undefined });
                  }}
                />
              </div>

              <Input
                label="Initial Model Checkpoint (optional)"
                placeholder="e.g. ckpt://lab/resnet18-seed42"
                value={draft.model.checkpoint ?? ''}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    model: { ...draft.model, checkpoint: e.target.value },
                  })
                }
                helperText="Illustrative reference only — no weights are loaded."
              />

              {selectedModelMeta && (
                <div className="flex items-start gap-2.5 rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-canvas/70 p-3 text-[12px] text-text-secondary">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-violet" aria-hidden="true" />
                  <span>{selectedModelMeta.description}</span>
                </div>
              )}
            </div>
          )}

          {stepIndex === 2 && (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-[var(--nf-radius-md)] border border-accent-cyan-border/60 bg-accent-cyan-soft/45 px-3.5 py-2.5 text-[12px] text-text-secondary">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-cyan" aria-hidden="true" />
                <span>
                  Illustrative dataset options only — dataset downloading and loading are{' '}
                  <strong className="font-medium text-text-primary">not implemented</strong> in Module 3.
                </span>
              </div>

              <Select
                label="Dataset Selection"
                value={draft.dataset.id}
                options={ILLUSTRATIVE_DATASETS.map((d) => ({
                  value: d.id,
                  label: `${d.name} (${d.defaultClasses} classes)`,
                }))}
                onChange={(e) => {
                  const chosen = ILLUSTRATIVE_DATASETS.find(
                    (d) => d.id === e.target.value,
                  );
                  if (!chosen) return;
                  setDraft({
                    ...draft,
                    dataset: {
                      id: chosen.id,
                      name: chosen.name,
                      description: chosen.description,
                      numClasses: chosen.defaultClasses,
                      split: chosen.defaultSplit,
                    },
                  });
                }}
              />

              <Textarea
                label="Dataset Description"
                value={draft.dataset.description}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    dataset: { ...draft.dataset, description: e.target.value },
                  })
                }
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  type="number"
                  min={2}
                  label="Number of Classes *"
                  value={draft.dataset.numClasses || ''}
                  error={errors.numClasses}
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value, 10);
                    setDraft({
                      ...draft,
                      dataset: {
                        ...draft.dataset,
                        numClasses: Number.isFinite(parsed) ? parsed : 0,
                      },
                    });
                    if (errors.numClasses)
                      setErrors({ ...errors, numClasses: undefined });
                  }}
                />
                <Input
                  label="Dataset Split Configuration *"
                  value={draft.dataset.split}
                  error={errors.split}
                  onChange={(e) => {
                    setDraft({
                      ...draft,
                      dataset: { ...draft.dataset, split: e.target.value },
                    });
                    if (errors.split)
                      setErrors({ ...errors, split: undefined });
                  }}
                />
              </div>
            </div>
          )}

          {stepIndex === 3 && (
            <TaskSequenceEditor
              value={draft.taskSequence}
              error={errors.tasks}
              onChange={(next) => {
                setDraft({ ...draft, taskSequence: next });
                if (errors.tasks) setErrors({ ...errors, tasks: undefined });
              }}
            />
          )}

          {stepIndex === 4 && (
            <MethodSelector
              value={draft.method}
              onChange={(nextMethod) => {
                setDraft({
                  ...draft,
                  method: nextMethod,
                  memory: {
                    ...draft.memory,
                    replayBufferCapacity:
                      nextMethod === 'experience-replay'
                        ? draft.memory.replayBufferCapacity ?? 2000
                        : undefined,
                  },
                });
              }}
            />
          )}

          {stepIndex === 5 && (
            <MemoryConfiguration
              value={draft.memory}
              method={draft.method}
              errors={{
                budget: errors.budget,
                replayBufferCapacity: errors.replayBufferCapacity,
              }}
              onChange={(nextMemory) => {
                setDraft({ ...draft, memory: nextMemory });
                setErrors({
                  ...errors,
                  budget: undefined,
                  replayBufferCapacity: undefined,
                });
              }}
            />
          )}

          {stepIndex === 6 && (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-[var(--nf-radius-md)] border border-status-success-border/70 bg-status-success-soft/40 px-3.5 py-2.5 text-[12px] text-text-secondary">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-status-success"
                  aria-hidden="true"
                />
                <span>
                  Review all configuration settings below. Creating this experiment saves it as a{' '}
                  <strong className="font-medium text-text-primary">
                    Draft
                  </strong>{' '}
                  in frontend state — no training job will start.
                </span>
              </div>
              <ExperimentConfigurationSummary config={draft} />
            </div>
          )}
        </CardContent>

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle bg-bg-sidebar/55 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={onCancel}>
              Cancel
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
              disabled={stepIndex === 0}
              onClick={handleBack}
            >
              Back
            </Button>

            {stepIndex < STEPS.length - 1 ? (
              <Button
                variant="primary"
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                onClick={handleNext}
              >
                Continue
              </Button>
            ) : (
              <Button
                variant="primary"
                leftIcon={<Check className="h-3.5 w-3.5" />}
                onClick={handleCreate}
              >
                Create Experiment
              </Button>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
