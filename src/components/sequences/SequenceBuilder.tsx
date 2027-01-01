import { useMemo, useState } from 'react';
import { Check, Save } from 'lucide-react';
import {
  LEARNING_SCENARIO_MAP,
  LEARNING_SCENARIOS,
  SEQUENCE_DATASETS,
} from '@/data/taskSequencesData';
import { validateTaskSequence } from '@/lib/sequenceValidation';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  Input,
  Select,
  Tabs,
  Textarea,
} from '@/components/ui';
import type {
  LearningScenarioType,
  SequenceDifficulty,
  TaskSequenceDraftInput,
} from '@/types';
import { ClassDistributionVisualization } from './ClassDistributionVisualization';
import { DatasetSelector } from './DatasetSelector';
import { SequenceValidationPanel } from './SequenceValidationPanel';
import { TaskEditor } from './TaskEditor';
import { TaskSequenceTimeline } from './TaskSequenceTimeline';

export interface SequenceBuilderProps {
  initialValue?: TaskSequenceDraftInput;
  submitLabel?: string;
  onSave: (draft: TaskSequenceDraftInput) => void;
  onCancel: () => void;
}

const DIFFICULTY_OPTIONS = [
  { value: 'Introductory', label: 'Introductory' },
  { value: 'Standard', label: 'Standard' },
  { value: 'Advanced', label: 'Advanced' },
];

function buildDefaultDraft(): TaskSequenceDraftInput {
  const defaultDataset = SEQUENCE_DATASETS[0];
  return {
    name: '',
    description: '',
    objective: '',
    scenario: 'class-incremental',
    difficulty: 'Standard',
    dataset: defaultDataset,
    tasks: [
      {
        id: 'new-t1',
        order: 0,
        name: 'Task 1 · Initial Classes',
        description: 'Baseline task introducing initial categories.',
        classes: ['0', '1'],
        sampleCount: 6000,
        metadata: { domainTag: 'baseline', evaluationWeight: '1.0x' },
      },
      {
        id: 'new-t2',
        order: 1,
        name: 'Task 2 · Incremental Split',
        description: 'Follow-up disjoint task split.',
        classes: ['2', '3'],
        sampleCount: 6000,
        metadata: { domainTag: 'incremental', evaluationWeight: '1.0x' },
      },
    ],
  };
}

export function SequenceBuilder({
  initialValue,
  submitLabel = 'Save Sequence',
  onSave,
  onCancel,
}: SequenceBuilderProps) {
  const [draft, setDraft] = useState<TaskSequenceDraftInput>(
    initialValue ?? buildDefaultDraft,
  );
  const [activeTab, setActiveTab] = useState<'editor' | 'dataset' | 'review'>(
    'editor',
  );
  const [selectedTaskId, setSelectedTaskId] = useState<string>(
    (initialValue ?? buildDefaultDraft()).tasks[0]?.id ?? '',
  );
  const [attemptedSave, setAttemptedSave] = useState(false);

  const validation = useMemo(() => validateTaskSequence(draft), [draft]);

  const handleSave = () => {
    setAttemptedSave(true);
    if (!validation.isValid) {
      setActiveTab('review');
      return;
    }
    onSave(draft);
  };

  const handleInspectTask = (taskId: string) => {
    setSelectedTaskId(taskId);
    setActiveTab('editor');
  };

  const scenarioMeta = LEARNING_SCENARIO_MAP[draft.scenario];

  return (
    <div className="space-y-5">
      {/* Section A: Sequence Information */}
      <Card padded={false}>
        <CardHeader
          title="A. Sequence Information"
          description="Define the sequence identity, research objective, continual-learning scenario, and complexity label."
          action={
            <Badge
              variant={validation.isValid ? 'success' : 'warning'}
              size="sm"
              dot
            >
              {validation.isValid ? 'Valid Spec' : `${validation.errors.length} to resolve`}
            </Badge>
          }
        />
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <Input
                label="Sequence Name *"
                placeholder="e.g. Split CIFAR-100 — Five Stage Curriculum"
                value={draft.name}
                error={
                  attemptedSave && draft.name.trim().length < 3
                    ? 'Sequence name is required (at least 3 characters).'
                    : undefined
                }
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
            </div>

            <Select
              label="Difficulty / Complexity"
              value={draft.difficulty}
              options={DIFFICULTY_OPTIONS}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  difficulty: e.target.value as SequenceDifficulty,
                })
              }
            />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Select
              label="Learning Scenario"
              value={draft.scenario}
              options={LEARNING_SCENARIOS.map((s) => ({
                value: s.id,
                label: s.label,
              }))}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  scenario: e.target.value as LearningScenarioType,
                })
              }
              helperText={scenarioMeta.description}
            />

            <Input
              label="Research Objective"
              placeholder="e.g. Evaluate sequential class-incremental boundaries"
              value={draft.objective}
              onChange={(e) =>
                setDraft({ ...draft, objective: e.target.value })
              }
            />
          </div>

          <Textarea
            label="Sequence Description"
            placeholder="Summarize the intended task progression, distribution shift, or benchmark design…"
            value={draft.description}
            onChange={(e) =>
              setDraft({ ...draft, description: e.target.value })
            }
            className="min-h-[72px]"
          />
        </CardContent>
      </Card>

      {/* Builder Tabs: Tasks & Live Timeline | Dataset Config | Review & Validation */}
      <Tabs
        variant="pill"
        activeId={activeTab}
        onChange={(id) => setActiveTab(id as 'editor' | 'dataset' | 'review')}
        items={[
          {
            id: 'editor',
            label: 'Tasks & Progression',
            badge: draft.tasks.length,
          },
          { id: 'dataset', label: 'B. Dataset Configuration' },
          {
            id: 'review',
            label: 'F. Review & Save',
            badge: validation.errors.length + validation.warnings.length || undefined,
          },
        ]}
      />

      {activeTab === 'editor' && (
        <div className="space-y-5">
          {/* Live Sequence Visualization */}
          <Card padded={false}>
            <CardHeader
              title="D. Live Sequence Visualization"
              description="Updates immediately as tasks are added, edited, removed, or reordered. Select any task to inspect it below."
            />
            <CardContent className="space-y-5">
              <TaskSequenceTimeline
                tasks={draft.tasks}
                duplicateClasses={validation.duplicateClasses}
                selectedTaskId={selectedTaskId}
                onSelectTask={setSelectedTaskId}
              />
              <ClassDistributionVisualization
                tasks={draft.tasks}
                totalDatasetClasses={draft.dataset.totalClasses}
              />
            </CardContent>
          </Card>

          {/* Interactive Task Editor */}
          <Card padded={false}>
            <CardHeader
              title="C. Task Sequence Editor"
              description="Add, remove, duplicate, reorder, rename, and assign classes/categories to each sequential task."
            />
            <CardContent>
              <TaskEditor
                tasks={draft.tasks}
                dataset={draft.dataset}
                selectedTaskId={selectedTaskId}
                duplicateClasses={validation.duplicateClasses}
                onSelectTask={setSelectedTaskId}
                onChange={(nextTasks) => setDraft({ ...draft, tasks: nextTasks })}
              />
            </CardContent>
          </Card>

          {/* Inline Live Validation Panel */}
          <SequenceValidationPanel
            validation={validation}
            onSelectTask={handleInspectTask}
          />
        </div>
      )}

      {activeTab === 'dataset' && (
        <Card padded={false}>
          <CardHeader
            title="B. Dataset Configuration"
            description="Select an illustrative dataset specification for class suggestions and category metadata."
          />
          <CardContent>
            <DatasetSelector
              value={draft.dataset}
              onChange={(dataset) => setDraft({ ...draft, dataset })}
            />
          </CardContent>
        </Card>
      )}

      {activeTab === 'review' && (
        <Card padded={false}>
          <CardHeader
            title="F. Review Configuration & Save"
            description="Inspect the final sequence summary, class distribution, and validation checks before saving to frontend state."
          />
          <CardContent className="space-y-5">
            <SequenceValidationPanel
              validation={validation}
              onSelectTask={handleInspectTask}
            />

            <dl className="grid grid-cols-1 gap-4 rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-canvas/75 p-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <dt className="text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
                  Sequence Name
                </dt>
                <dd className="mt-1 font-medium text-text-primary">
                  {draft.name.trim() || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
                  Learning Scenario
                </dt>
                <dd className="mt-1 text-text-primary">{scenarioMeta.label}</dd>
              </div>
              <div>
                <dt className="text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
                  Dataset
                </dt>
                <dd className="mt-1 font-mono text-text-primary">
                  {draft.dataset.name}
                </dd>
              </div>
              <div>
                <dt className="text-[10.5px] uppercase tracking-[0.06em] text-text-muted">
                  Tasks / Unique Classes
                </dt>
                <dd className="mt-1 font-mono tabular-nums text-text-primary">
                  {draft.tasks.length} tasks · {validation.uniqueClasses.length} classes
                </dd>
              </div>
            </dl>

            <TaskSequenceTimeline
              tasks={draft.tasks}
              duplicateClasses={validation.duplicateClasses}
            />

            <ClassDistributionVisualization
              tasks={draft.tasks}
              totalDatasetClasses={draft.dataset.totalClasses}
            />
          </CardContent>
        </Card>
      )}

      {/* Persistent action footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface px-5 py-3.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-2 text-[12px] text-text-muted">
          <Check className="h-3.5 w-3.5 text-accent-violet" aria-hidden="true" />
          <span>
            {validation.isValid
              ? 'Ready to save in frontend application state.'
              : 'Resolve validation errors before saving.'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            variant="primary"
            leftIcon={<Save className="h-3.5 w-3.5" />}
            onClick={handleSave}
          >
            {submitLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
