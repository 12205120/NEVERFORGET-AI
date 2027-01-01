import { Copy, Eye, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LEARNING_SCENARIO_MAP } from '@/data/taskSequencesData';
import { Badge, buttonClasses, Card, IconButton } from '@/components/ui';
import type { TaskSequenceRecord } from '@/types';

export interface TaskSequenceCardProps {
  sequence: TaskSequenceRecord;
  onDuplicate: (id: string) => void;
  onDeleteRequest: (sequence: TaskSequenceRecord) => void;
}

const DIFFICULTY_VARIANT = {
  Introductory: 'success',
  Standard: 'cyan',
  Advanced: 'violet',
} as const;

export function TaskSequenceCard({
  sequence,
  onDuplicate,
  onDeleteRequest,
}: TaskSequenceCardProps) {
  const scenario = LEARNING_SCENARIO_MAP[sequence.scenario];

  return (
    <Card variant="interactive" className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10.5px] text-text-muted">
              {sequence.id}
            </span>
            <Badge variant={sequence.isDemo ? 'neutral' : 'cyan'} size="sm">
              {sequence.isDemo ? 'DEMO CONFIGURATION' : 'Local Sequence'}
            </Badge>
          </div>
          <Badge variant={DIFFICULTY_VARIANT[sequence.difficulty]} size="sm">
            {sequence.difficulty}
          </Badge>
        </div>

        <Link
          to={`/task-sequences/${sequence.id}`}
          className="mt-3 block text-[14.5px] font-semibold tracking-[-0.01em] text-text-primary transition-colors hover:text-accent-violet"
        >
          {sequence.name}
        </Link>

        <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-[1.5] text-text-secondary">
          {sequence.description}
        </p>

        <dl className="mt-3.5 grid grid-cols-3 gap-2 border-t border-border-muted pt-3 text-[11.5px]">
          <div>
            <dt className="text-text-muted">Tasks</dt>
            <dd className="mt-0.5 font-mono font-semibold tabular-nums text-text-primary">
              {sequence.tasks.length}
            </dd>
          </div>
          <div>
            <dt className="text-text-muted">Dataset</dt>
            <dd className="mt-0.5 truncate font-mono text-text-secondary">
              {sequence.dataset.name}
            </dd>
          </div>
          <div>
            <dt className="text-text-muted">Scenario</dt>
            <dd className="mt-0.5 truncate text-text-secondary">
              {scenario.shortLabel}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-border-muted pt-3">
        <span className="font-mono text-[11px] text-text-muted">
          Updated {sequence.lastModifiedLabel}
        </span>
        <div className="flex items-center gap-1">
          <Link
            to={`/task-sequences/${sequence.id}`}
            className={buttonClasses({ variant: 'outline', size: 'sm' })}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            View
          </Link>
          <Link
            to={`/task-sequences/${sequence.id}/edit`}
            aria-label={`Edit ${sequence.name}`}
            className={buttonClasses({ variant: 'ghost', size: 'sm' })}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <IconButton
            label={`Duplicate ${sequence.name}`}
            variant="ghost"
            size="sm"
            onClick={() => onDuplicate(sequence.id)}
          >
            <Copy className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton
            label={`Delete ${sequence.name}`}
            variant="danger"
            size="sm"
            onClick={() => onDeleteRequest(sequence)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </IconButton>
        </div>
      </div>
    </Card>
  );
}
