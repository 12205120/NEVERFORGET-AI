import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Copy,
  Eye,
  GitBranch,
  Pencil,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { LEARNING_SCENARIO_MAP } from '@/data/taskSequencesData';
import { cn } from '@/lib/cn';
import { Badge, buttonClasses, EmptyState, IconButton } from '@/components/ui';
import type {
  SequenceSortKey,
  SortDirection,
  TaskSequenceRecord,
} from '@/types';

export interface TaskSequenceTableProps {
  sequences: TaskSequenceRecord[];
  sortKey: SequenceSortKey;
  sortDirection: SortDirection;
  onSort: (key: SequenceSortKey) => void;
  onDuplicate: (id: string) => void;
  onDeleteRequest: (sequence: TaskSequenceRecord) => void;
  hasFilters?: boolean;
  onClearFilters?: () => void;
}

const DIFFICULTY_VARIANT = {
  Introductory: 'success',
  Standard: 'cyan',
  Advanced: 'violet',
} as const;

function SortIcon({
  col,
  active,
  dir,
}: {
  col: SequenceSortKey;
  active: SequenceSortKey;
  dir: SortDirection;
}) {
  if (col !== active) {
    return <ArrowUpDown className="h-3 w-3 text-text-muted/60" aria-hidden="true" />;
  }
  return dir === 'asc' ? (
    <ArrowUp className="h-3 w-3 text-accent-violet" aria-hidden="true" />
  ) : (
    <ArrowDown className="h-3 w-3 text-accent-violet" aria-hidden="true" />
  );
}

export function TaskSequenceTable({
  sequences,
  sortKey,
  sortDirection,
  onSort,
  onDuplicate,
  onDeleteRequest,
  hasFilters = false,
  onClearFilters,
}: TaskSequenceTableProps) {
  const renderSortableTh = (
    key: SequenceSortKey,
    label: string,
    align: 'left' | 'right' = 'left',
  ) => (
    <th
      scope="col"
      aria-sort={
        sortKey === key
          ? sortDirection === 'asc'
            ? 'ascending'
            : 'descending'
          : 'none'
      }
      className={cn(
        'whitespace-nowrap px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted',
        align === 'right' && 'text-right',
      )}
    >
      <button
        type="button"
        onClick={() => onSort(key)}
        className={cn(
          'inline-flex cursor-pointer items-center gap-1.5 uppercase tracking-[0.06em] transition-colors hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-violet rounded-[3px]',
          sortKey === key && 'text-text-primary',
          align === 'right' && 'flex-row-reverse',
        )}
      >
        <span>{label}</span>
        <SortIcon col={key} active={sortKey} dir={sortDirection} />
      </button>
    </th>
  );

  return (
    <div className="overflow-hidden rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-border-subtle bg-bg-sidebar/70">
              {renderSortableTh('name', 'Sequence Name')}
              <th
                scope="col"
                className="whitespace-nowrap px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted"
              >
                Description
              </th>
              {renderSortableTh('tasks', 'Tasks', 'right')}
              {renderSortableTh('dataset', 'Dataset')}
              {renderSortableTh('scenario', 'Scenario')}
              {renderSortableTh('difficulty', 'Difficulty')}
              {renderSortableTh('lastModified', 'Modified', 'right')}
              <th
                scope="col"
                className="whitespace-nowrap px-3 py-2.5 text-right text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted"
              >
                Actions
              </th>
            </tr>
          </thead>

          {sequences.length > 0 && (
            <tbody className="divide-y divide-border-muted">
              {sequences.map((seq) => {
                const scenario = LEARNING_SCENARIO_MAP[seq.scenario];
                return (
                  <tr
                    key={seq.id}
                    className="transition-colors duration-[var(--nf-duration-fast)] hover:bg-bg-elevated/45"
                  >
                    <td className="px-3 py-3">
                      <div className="min-w-[168px]">
                        <Link
                          to={`/task-sequences/${seq.id}`}
                          className="text-[13px] font-medium text-text-primary transition-colors hover:text-accent-violet"
                        >
                          {seq.name}
                        </Link>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[10.5px] text-text-muted">
                            {seq.id}
                          </span>
                          <Badge
                            variant={seq.isDemo ? 'neutral' : 'cyan'}
                            size="sm"
                            title={
                              seq.isDemo
                                ? 'DEMO CONFIGURATION'
                                : 'Local Sequence'
                            }
                          >
                            {seq.isDemo ? 'DEMO CONFIG' : 'Local'}
                          </Badge>
                          {seq.referencedExperimentIds.length > 0 && (
                            <Badge variant="violet" size="sm">
                              {seq.referencedExperimentIds.length} linked
                            </Badge>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="max-w-[165px] px-3 py-3">
                      <p className="line-clamp-2 text-[12px] leading-[1.4] text-text-secondary">
                        {seq.description}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right font-mono text-[12.5px] tabular-nums text-text-primary">
                      {seq.tasks.length}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 font-mono text-[11.5px] text-text-secondary">
                      {seq.dataset.name}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-[12px] text-text-secondary">
                      {scenario.shortLabel}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <Badge variant={DIFFICULTY_VARIANT[seq.difficulty]} size="sm">
                        {seq.difficulty}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right font-mono text-[11.5px] text-text-muted">
                      {seq.lastModifiedLabel}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right">
                      <div className="inline-flex items-center gap-0.5">
                        <Link
                          to={`/task-sequences/${seq.id}`}
                          aria-label={`View ${seq.name}`}
                          className={buttonClasses({ variant: 'outline', size: 'sm', className: 'h-7 px-2 text-[12px]' })}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                        <Link
                          to={`/task-sequences/${seq.id}/edit`}
                          aria-label={`Edit ${seq.name}`}
                          className={buttonClasses({ variant: 'ghost', size: 'sm', className: 'h-7 w-7 px-0' })}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                        <IconButton
                          label={`Duplicate ${seq.name}`}
                          variant="ghost"
                          size="sm"
                          onClick={() => onDuplicate(seq.id)}
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </IconButton>
                        <IconButton
                          label={`Delete ${seq.name}`}
                          variant="danger"
                          size="sm"
                          onClick={() => onDeleteRequest(seq)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </IconButton>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          )}
        </table>
      </div>

      {sequences.length === 0 && (
        <EmptyState
          icon={<GitBranch className="h-5 w-5" strokeWidth={1.7} />}
          title={
            hasFilters
              ? 'No task sequences match your filters'
              : 'No task sequences created yet'
          }
          description={
            hasFilters
              ? 'Adjust your search term, learning scenario, difficulty, or dataset filter.'
              : 'Create a sequential learning curriculum to organize tasks and class assignments.'
          }
          action={
            hasFilters && onClearFilters ? (
              <button
                type="button"
                onClick={onClearFilters}
                className={buttonClasses({ variant: 'secondary', size: 'sm' })}
              >
                Clear Filters
              </button>
            ) : (
              <Link
                to="/task-sequences/new"
                className={buttonClasses({ variant: 'primary', size: 'sm' })}
              >
                Create Task Sequence
              </Link>
            )
          }
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-muted bg-bg-sidebar/40 px-4 py-2.5 text-[11.5px] text-text-muted">
        <span className="tabular-nums">
          {sequences.length} {sequences.length === 1 ? 'sequence' : 'sequences'}
        </span>
        <span className="font-mono">
          Frontend state · DEMO CONFIGURATION &amp; local sequences
        </span>
      </div>
    </div>
  );
}
