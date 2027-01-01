import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { Button, IconButton, Input, Select } from '@/components/ui';
import type {
  ExperimentTaskItem,
  ExperimentTaskSequenceConfig,
  TaskOrdering,
} from '@/types';

export interface TaskSequenceEditorProps {
  value: ExperimentTaskSequenceConfig;
  onChange: (next: ExperimentTaskSequenceConfig) => void;
  error?: string;
}

const ORDERING_OPTIONS = [
  { value: 'sequential', label: 'Sequential (T1 → Tn)' },
  { value: 'curriculum', label: 'Curriculum (Easy → Hard)' },
  { value: 'shuffled', label: 'Shuffled (Seeded permutation)' },
];

export function TaskSequenceEditor({
  value,
  onChange,
  error,
}: TaskSequenceEditorProps) {
  const { ordering, tasks } = value;

  const updateTaskName = (id: string, name: string) => {
    onChange({
      ...value,
      tasks: tasks.map((t) => (t.id === id ? { ...t, name } : t)),
    });
  };

  const addTask = () => {
    const nextIndex = tasks.length + 1;
    const newTask: ExperimentTaskItem = {
      id: `task-${Date.now()}-${nextIndex}`,
      name: `Task ${nextIndex}`,
    };
    onChange({ ...value, tasks: [...tasks, newTask] });
  };

  const removeTask = (id: string) => {
    if (tasks.length <= 2) return;
    onChange({
      ...value,
      tasks: tasks.filter((t) => t.id !== id),
    });
  };

  const moveTask = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= tasks.length) return;
    const updated = [...tasks];
    const [moved] = updated.splice(index, 1);
    updated.splice(target, 0, moved);
    onChange({ ...value, tasks: updated });
  };

  const handleCountChange = (rawCount: string) => {
    const parsed = Number.parseInt(rawCount, 10);
    if (!Number.isFinite(parsed)) return;
    const clamped = Math.max(2, Math.min(12, parsed));
    if (clamped === tasks.length) return;
    if (clamped < tasks.length) {
      onChange({ ...value, tasks: tasks.slice(0, clamped) });
    } else {
      const additions: ExperimentTaskItem[] = [];
      for (let i = tasks.length + 1; i <= clamped; i++) {
        additions.push({
          id: `task-${Date.now()}-${i}`,
          name: `Task ${i}`,
        });
      }
      onChange({ ...value, tasks: [...tasks, ...additions] });
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          type="number"
          min={2}
          max={12}
          label="Number of Sequential Tasks"
          value={tasks.length}
          onChange={(e) => handleCountChange(e.target.value)}
          helperText="Configure between 2 and 12 tasks."
        />

        <Select
          label="Task Ordering"
          value={ordering}
          options={ORDERING_OPTIONS}
          onChange={(e) =>
            onChange({
              ...value,
              ordering: e.target.value as TaskOrdering,
            })
          }
          helperText="Ordering mode stored as configuration metadata."
        />
      </div>

      <div className="space-y-2 rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas/70 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
          <span className="text-[12px] font-medium text-text-secondary">
            Editable Task Sequence ({tasks.length})
          </span>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Plus className="h-3.5 w-3.5" />}
            disabled={tasks.length >= 12}
            onClick={addTask}
          >
            Add Task
          </Button>
        </div>

        <ul className="space-y-2">
          {tasks.map((task, idx) => (
            <li
              key={task.id}
              className="flex items-center gap-2 rounded-[var(--nf-radius-sm)] border border-border-muted bg-bg-surface p-2"
            >
              <span className="flex h-8 w-10 shrink-0 items-center justify-center rounded-[var(--nf-radius-xs)] border border-accent-violet-border bg-accent-violet-soft font-mono text-[11px] font-semibold text-accent-violet">
                T{idx + 1}
              </span>
              <input
                type="text"
                value={task.name}
                aria-label={`Task ${idx + 1} name`}
                placeholder={`Task ${idx + 1} name`}
                onChange={(e) => updateTaskName(task.id, e.target.value)}
                className="h-8 min-w-0 flex-1 rounded-[var(--nf-radius-xs)] border border-border-subtle bg-bg-canvas px-2.5 text-[13px] text-text-primary placeholder:text-text-muted focus:border-accent-violet focus:outline-none focus:ring-2 focus:ring-accent-violet/25"
              />
              <div className="flex shrink-0 items-center gap-0.5">
                <IconButton
                  label={`Move task ${idx + 1} up`}
                  variant="ghost"
                  size="sm"
                  disabled={idx === 0}
                  onClick={() => moveTask(idx, -1)}
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </IconButton>
                <IconButton
                  label={`Move task ${idx + 1} down`}
                  variant="ghost"
                  size="sm"
                  disabled={idx === tasks.length - 1}
                  onClick={() => moveTask(idx, 1)}
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </IconButton>
                <IconButton
                  label={`Remove task ${idx + 1}`}
                  variant="danger"
                  size="sm"
                  disabled={tasks.length <= 2}
                  onClick={() => removeTask(task.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </IconButton>
              </div>
            </li>
          ))}
        </ul>

        {error && (
          <p className="pt-1 text-[11.5px] text-status-error">{error}</p>
        )}
      </div>
    </div>
  );
}
