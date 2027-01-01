import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Badge, Button, Input, Textarea } from '@/components/ui';
import type { SequenceDatasetOption, SequenceTaskItem } from '@/types';

export interface TaskConfigurationPanelProps {
  task: SequenceTaskItem;
  taskIndex: number;
  dataset: SequenceDatasetOption;
  duplicateClasses?: string[];
  onChange: (updated: SequenceTaskItem) => void;
}

export function TaskConfigurationPanel({
  task,
  taskIndex,
  dataset,
  duplicateClasses = [],
  onChange,
}: TaskConfigurationPanelProps) {
  const [classDraft, setClassDraft] = useState('');
  const duplicateSet = new Set(duplicateClasses.map((c) => c.toLowerCase()));

  const addClassTag = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    if (task.classes.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      setClassDraft('');
      return;
    }
    onChange({
      ...task,
      classes: [...task.classes, trimmed],
    });
    setClassDraft('');
  };

  const removeClassTag = (cls: string) => {
    onChange({
      ...task,
      classes: task.classes.filter((c) => c !== cls),
    });
  };

  return (
    <div className="space-y-4 rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas/75 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-muted pb-3">
        <div className="flex items-center gap-2">
          <span className="rounded-[4px] border border-accent-violet-border bg-accent-violet-soft px-2 py-[2px] font-mono text-[11px] font-semibold text-accent-violet">
            T{taskIndex + 1}
          </span>
          <h4 className="text-[13.5px] font-semibold text-text-primary">
            Task Configuration
          </h4>
        </div>
        <span className="font-mono text-[11px] text-text-muted">
          Order index: {taskIndex + 1}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Task Name *"
          value={task.name}
          placeholder={`Task ${taskIndex + 1}`}
          onChange={(e) => onChange({ ...task, name: e.target.value })}
        />
        <Input
          type="number"
          min={0}
          step={100}
          label="Illustrative Sample Count"
          value={task.sampleCount || ''}
          onChange={(e) => {
            const parsed = Number.parseInt(e.target.value, 10);
            onChange({
              ...task,
              sampleCount: Number.isFinite(parsed) && parsed >= 0 ? parsed : 0,
            });
          }}
          helperText="Demo metadata only."
        />
      </div>

      <Textarea
        label="Task Description"
        placeholder="Describe this sequential stage, distribution shift, or class split…"
        value={task.description}
        onChange={(e) => onChange({ ...task, description: e.target.value })}
        className="min-h-[72px]"
      />

      {/* Assigned Classes / Categories */}
      <div className="space-y-2">
        <label className="block text-[12px] font-medium text-text-secondary">
          Assigned Classes / Categories
        </label>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={classDraft}
            placeholder="Type a class or category and press Enter…"
            aria-label="Add class or category"
            onChange={(e) => setClassDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addClassTag(classDraft);
              }
            }}
            className="h-9 min-w-0 flex-1 rounded-[var(--nf-radius-sm)] border border-border-subtle bg-bg-surface px-3 text-[13px] text-text-primary placeholder:text-text-muted focus:border-accent-violet focus:outline-none focus:ring-2 focus:ring-accent-violet/25"
          />
          <Button
            variant="secondary"
            leftIcon={<Plus className="h-3.5 w-3.5" />}
            onClick={() => addClassTag(classDraft)}
          >
            Assign
          </Button>
        </div>

        {/* Active tags */}
        <div className="flex min-h-[34px] flex-wrap items-center gap-1.5 rounded-[var(--nf-radius-sm)] border border-border-muted bg-bg-surface/60 p-2">
          {task.classes.length > 0 ? (
            task.classes.map((cls) => {
              const isDup = duplicateSet.has(cls.trim().toLowerCase());
              return (
                <span
                  key={cls}
                  className={
                    isDup
                      ? 'inline-flex items-center gap-1 rounded-full border border-status-warning-border bg-status-warning-soft px-2.5 py-[2px] text-[11.5px] font-medium text-status-warning'
                      : 'inline-flex items-center gap-1 rounded-full border border-accent-cyan-border bg-accent-cyan-soft px-2.5 py-[2px] text-[11.5px] font-medium text-accent-cyan'
                  }
                >
                  {cls}
                  <button
                    type="button"
                    aria-label={`Remove ${cls}`}
                    onClick={() => removeClassTag(cls)}
                    className="cursor-pointer rounded-full p-[1px] hover:bg-bg-base/40"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              );
            })
          ) : (
            <span className="text-[11.5px] text-text-muted">
              No classes or categories assigned to this task yet.
            </span>
          )}
        </div>

        {/* Quick-assign suggestions from selected dataset */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] text-text-muted">Quick assign from {dataset.name}:</span>
          {dataset.suggestedClasses.slice(0, 6).map((suggestion) => {
            const alreadyAssigned = task.classes.some(
              (c) => c.toLowerCase() === suggestion.toLowerCase(),
            );
            return (
              <button
                key={suggestion}
                type="button"
                disabled={alreadyAssigned}
                onClick={() => addClassTag(suggestion)}
                className="cursor-pointer rounded-full border border-border-subtle bg-bg-surface px-2 py-[2px] text-[10.5px] text-text-secondary transition-colors hover:border-accent-cyan-border hover:text-accent-cyan disabled:cursor-default disabled:opacity-40"
              >
                + {suggestion}
              </button>
            );
          })}
        </div>
      </div>

      {/* Optional Task Metadata */}
      <div className="grid grid-cols-1 gap-4 border-t border-border-muted pt-3 sm:grid-cols-2">
        <Input
          label="Domain Tag (optional)"
          placeholder="e.g. natural, synthetic, sketch"
          value={task.metadata.domainTag ?? ''}
          onChange={(e) =>
            onChange({
              ...task,
              metadata: { ...task.metadata, domainTag: e.target.value },
            })
          }
        />
        <Input
          label="Evaluation Weight (optional)"
          placeholder="e.g. 1.0x"
          value={task.metadata.evaluationWeight ?? ''}
          onChange={(e) =>
            onChange({
              ...task,
              metadata: { ...task.metadata, evaluationWeight: e.target.value },
            })
          }
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-text-muted">
        <span>Task ID: <code className="font-mono">{task.id}</code></span>
        <Badge variant="neutral" size="sm">
          {task.classes.length} {task.classes.length === 1 ? 'class' : 'classes'}
        </Badge>
      </div>
    </div>
  );
}
