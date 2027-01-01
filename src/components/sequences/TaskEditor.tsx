import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  GripVertical,
  Plus,
  Trash2,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { Badge, Button, IconButton } from '@/components/ui';
import type { SequenceDatasetOption, SequenceTaskItem } from '@/types';
import { TaskConfigurationPanel } from './TaskConfigurationPanel';

export interface TaskEditorProps {
  tasks: SequenceTaskItem[];
  dataset: SequenceDatasetOption;
  selectedTaskId?: string;
  duplicateClasses?: string[];
  onSelectTask: (id: string) => void;
  onChange: (nextTasks: SequenceTaskItem[]) => void;
}

function reindex(items: SequenceTaskItem[]): SequenceTaskItem[] {
  return items.map((t, idx) => ({ ...t, order: idx }));
}

export function TaskEditor({
  tasks,
  dataset,
  selectedTaskId,
  duplicateClasses = [],
  onSelectTask,
  onChange,
}: TaskEditorProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const selectedIndex = tasks.findIndex((t) => t.id === selectedTaskId);
  const activeTask =
    selectedIndex >= 0 ? tasks[selectedIndex] : tasks[0];
  const activeIdx = selectedIndex >= 0 ? selectedIndex : 0;

  const addTask = () => {
    const nextNum = tasks.length + 1;
    const newTask: SequenceTaskItem = {
      id: `task-${Date.now()}-${nextNum}`,
      order: tasks.length,
      name: `Task ${nextNum}`,
      description: '',
      classes: [],
      sampleCount: 5000,
      metadata: { evaluationWeight: '1.0x' },
    };
    const next = reindex([...tasks, newTask]);
    onChange(next);
    onSelectTask(newTask.id);
  };

  const duplicateTask = (task: SequenceTaskItem) => {
    const copy: SequenceTaskItem = {
      ...task,
      id: `task-${Date.now()}-dup`,
      name: `${task.name} (Copy)`,
      classes: [...task.classes],
      metadata: { ...task.metadata },
    };
    const idx = tasks.findIndex((t) => t.id === task.id);
    const next = [...tasks];
    next.splice(idx + 1, 0, copy);
    onChange(reindex(next));
    onSelectTask(copy.id);
  };

  const removeTask = (id: string) => {
    if (tasks.length <= 1) return;
    const next = reindex(tasks.filter((t) => t.id !== id));
    onChange(next);
    if (selectedTaskId === id && next[0]) {
      onSelectTask(next[0].id);
    }
  };

  const moveTask = (from: number, to: number) => {
    if (to < 0 || to >= tasks.length || from === to) return;
    const next = [...tasks];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(reindex(next));
  };

  const updateTask = (updated: SequenceTaskItem) => {
    onChange(
      reindex(tasks.map((t) => (t.id === updated.id ? updated : t))),
    );
  };

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      {/* Left: Interactive ordered list with DnD + Move Up/Down */}
      <div className="space-y-3 xl:col-span-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-[13px] font-semibold text-text-primary">
              Ordered Tasks ({tasks.length})
            </h4>
            <p className="text-[11.5px] text-text-muted">
              Drag to reorder or use move arrows.
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus className="h-3.5 w-3.5" />}
            onClick={addTask}
          >
            Add Task
          </Button>
        </div>

        <ul className="space-y-2">
          {tasks.map((task, idx) => {
            const isActive = activeTask?.id === task.id;
            const isOver = dragOverIndex === idx && dragIndex !== idx;
            return (
              <li
                key={task.id}
                draggable
                onDragStart={() => setDragIndex(idx)}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverIndex(idx);
                }}
                onDragLeave={() => setDragOverIndex(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIndex !== null) {
                    moveTask(dragIndex, idx);
                  }
                  setDragIndex(null);
                  setDragOverIndex(null);
                }}
                onDragEnd={() => {
                  setDragIndex(null);
                  setDragOverIndex(null);
                }}
                className={cn(
                  'rounded-[var(--nf-radius-md)] border bg-bg-canvas p-2.5 transition-colors duration-[var(--nf-duration-fast)]',
                  isActive
                    ? 'border-accent-violet bg-accent-violet-soft/35'
                    : isOver
                      ? 'border-accent-cyan ring-1 ring-accent-cyan/45'
                      : 'border-border-subtle hover:border-border-strong',
                )}
              >
                <div className="flex items-start gap-2">
                  <span
                    className="mt-1.5 cursor-grab text-text-muted active:cursor-grabbing"
                    aria-hidden="true"
                  >
                    <GripVertical className="h-4 w-4" />
                  </span>

                  <button
                    type="button"
                    onClick={() => onSelectTask(task.id)}
                    className="min-w-0 flex-1 cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-violet rounded-[3px]"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10.5px] font-semibold text-accent-violet">
                        T{idx + 1}
                      </span>
                      <span className="truncate text-[13px] font-medium text-text-primary">
                        {task.name.trim() || `Untitled Task ${idx + 1}`}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-text-muted">
                      <Badge variant="neutral" size="sm">
                        {task.classes.length} {task.classes.length === 1 ? 'class' : 'classes'}
                      </Badge>
                      <span className="font-mono tabular-nums">
                        {task.sampleCount.toLocaleString()} samples
                      </span>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-0.5">
                    <IconButton
                      label={`Move task ${idx + 1} up`}
                      variant="ghost"
                      size="sm"
                      disabled={idx === 0}
                      onClick={() => moveTask(idx, idx - 1)}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </IconButton>
                    <IconButton
                      label={`Move task ${idx + 1} down`}
                      variant="ghost"
                      size="sm"
                      disabled={idx === tasks.length - 1}
                      onClick={() => moveTask(idx, idx + 1)}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </IconButton>
                    <IconButton
                      label={`Duplicate task ${idx + 1}`}
                      variant="ghost"
                      size="sm"
                      onClick={() => duplicateTask(task)}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </IconButton>
                    <IconButton
                      label={`Remove task ${idx + 1}`}
                      variant="danger"
                      size="sm"
                      disabled={tasks.length <= 1}
                      onClick={() => removeTask(task.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </IconButton>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Right: Selected Task Configuration Panel */}
      <div className="xl:col-span-7">
        {activeTask ? (
          <TaskConfigurationPanel
            task={activeTask}
            taskIndex={activeIdx}
            dataset={dataset}
            duplicateClasses={duplicateClasses}
            onChange={updateTask}
          />
        ) : (
          <div className="rounded-[var(--nf-radius-md)] border border-border-muted bg-bg-canvas p-8 text-center text-[12.5px] text-text-muted">
            Select or add a task to configure its metadata and class assignments.
          </div>
        )}
      </div>
    </div>
  );
}
