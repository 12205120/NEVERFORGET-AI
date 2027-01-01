import { AlertTriangle, ArrowDown, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Badge } from '@/components/ui';
import type { SequenceTaskItem } from '@/types';

export interface TaskSequenceTimelineProps {
  tasks: SequenceTaskItem[];
  duplicateClasses?: string[];
  selectedTaskId?: string;
  onSelectTask?: (taskId: string) => void;
  orientation?: 'horizontal' | 'vertical';
}

export function TaskSequenceTimeline({
  tasks,
  duplicateClasses = [],
  selectedTaskId,
  onSelectTask,
  orientation = 'horizontal',
}: TaskSequenceTimelineProps) {
  const duplicateSet = new Set(duplicateClasses.map((c) => c.toLowerCase()));

  if (tasks.length === 0) {
    return (
      <div className="nf-canvas-dots rounded-[var(--nf-radius-md)] border border-border-muted px-4 py-8 text-center text-[12.5px] text-text-muted">
        Add tasks to visualize the sequential learning progression.
      </div>
    );
  }

  return (
    <div className="nf-canvas-dots relative overflow-x-auto rounded-[var(--nf-radius-md)] border border-border-subtle p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-text-muted">
        <span className="font-mono uppercase tracking-[0.06em]">
          Sequential Progression · {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-accent-violet" aria-hidden="true" />
            Task Boundary
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-accent-cyan" aria-hidden="true" />
            Classes Assigned
          </span>
          {duplicateClasses.length > 0 && (
            <span className="inline-flex items-center gap-1.5 text-status-warning">
              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
              Class Overlap
            </span>
          )}
        </div>
      </div>

      <ol
        className={cn(
          orientation === 'horizontal'
            ? 'flex min-w-max items-stretch gap-2.5 pb-1'
            : 'flex flex-col gap-2.5',
        )}
      >
        {tasks.map((task, idx) => {
          const isSelected = task.id === selectedTaskId;
          const hasOverlap = task.classes.some((c) =>
            duplicateSet.has(c.trim().toLowerCase()),
          );

          const cardContent = (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-[4px] border border-accent-violet-border bg-accent-violet-soft px-1.5 py-[1px] font-mono text-[10.5px] font-semibold text-accent-violet">
                  T{idx + 1}
                </span>
                <div className="flex items-center gap-1.5">
                  {hasOverlap && (
                    <AlertTriangle
                      className="h-3.5 w-3.5 text-status-warning"
                      aria-label="Overlapping class assignment"
                    />
                  )}
                  <span className="font-mono text-[10.5px] tabular-nums text-text-muted">
                    {task.sampleCount.toLocaleString()} samples
                  </span>
                </div>
              </div>

              <p className="mt-2 truncate text-[13px] font-semibold text-text-primary">
                {task.name.trim() || `Untitled Task ${idx + 1}`}
              </p>

              {task.classes.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1">
                  {task.classes.slice(0, 4).map((cls, cIdx) => {
                    const isDup = duplicateSet.has(cls.trim().toLowerCase());
                    return (
                      <Badge
                        key={`${task.id}-${cls}-${cIdx}`}
                        variant={isDup ? 'warning' : 'cyan'}
                        size="sm"
                      >
                        {cls}
                      </Badge>
                    );
                  })}
                  {task.classes.length > 4 && (
                    <Badge variant="neutral" size="sm">
                      +{task.classes.length - 4}
                    </Badge>
                  )}
                </div>
              ) : (
                <p className="mt-2 text-[11px] italic text-text-muted">
                  No classes assigned
                </p>
              )}
            </>
          );

          return (
            <li
              key={task.id}
              className={cn(
                'flex items-center gap-2.5',
                orientation === 'vertical' && 'flex-col items-stretch',
              )}
            >
              {onSelectTask ? (
                <button
                  type="button"
                  onClick={() => onSelectTask(task.id)}
                  className={cn(
                    'flex h-full cursor-pointer flex-col justify-between rounded-[var(--nf-radius-md)] border bg-bg-surface p-3 text-left shadow-sm',
                    'transition-colors duration-[var(--nf-duration-fast)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-violet',
                    orientation === 'horizontal' ? 'w-[216px]' : 'w-full',
                    isSelected
                      ? 'border-accent-violet ring-1 ring-accent-violet/45'
                      : hasOverlap
                        ? 'border-status-warning-border hover:border-status-warning'
                        : 'border-border-subtle hover:border-border-strong',
                  )}
                >
                  {cardContent}
                </button>
              ) : (
                <div
                  className={cn(
                    'flex h-full flex-col justify-between rounded-[var(--nf-radius-md)] border bg-bg-surface p-3 shadow-sm',
                    orientation === 'horizontal' ? 'w-[216px]' : 'w-full',
                    hasOverlap ? 'border-status-warning-border' : 'border-border-subtle',
                  )}
                >
                  {cardContent}
                </div>
              )}

              {idx < tasks.length - 1 &&
                (orientation === 'horizontal' ? (
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-text-muted"
                    aria-hidden="true"
                  />
                ) : (
                  <ArrowDown
                    className="mx-auto h-4 w-4 shrink-0 text-text-muted"
                    aria-hidden="true"
                  />
                ))}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
