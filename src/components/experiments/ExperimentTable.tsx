import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Eye,
  FlaskConical,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { LEARNING_METHOD_MAP } from '@/data/experimentsData';
import { cn } from '@/lib/cn';
import { Badge, buttonClasses, EmptyState } from '@/components/ui';
import type {
  ExperimentRecord,
  ExperimentSortKey,
  SortDirection,
} from '@/types';
import { ExperimentStatusBadge } from './ExperimentStatusBadge';

export interface ExperimentTableProps {
  experiments: ExperimentRecord[];
  sortKey: ExperimentSortKey;
  sortDirection: SortDirection;
  onSort: (key: ExperimentSortKey) => void;
  onClearFilters?: () => void;
  hasFilters?: boolean;
}

function SortIcon({
  column,
  activeKey,
  direction,
}: {
  column: ExperimentSortKey;
  activeKey: ExperimentSortKey;
  direction: SortDirection;
}) {
  if (column !== activeKey) {
    return (
      <ArrowUpDown
        className="h-3 w-3 text-text-muted/60"
        aria-hidden="true"
      />
    );
  }
  return direction === 'asc' ? (
    <ArrowUp className="h-3 w-3 text-accent-violet" aria-hidden="true" />
  ) : (
    <ArrowDown className="h-3 w-3 text-accent-violet" aria-hidden="true" />
  );
}

export function ExperimentTable({
  experiments,
  sortKey,
  sortDirection,
  onSort,
  onClearFilters,
  hasFilters = false,
}: ExperimentTableProps) {
  const renderSortableHeader = (
    key: ExperimentSortKey,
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
        'whitespace-nowrap px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted',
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
        <SortIcon
          column={key}
          activeKey={sortKey}
          direction={sortDirection}
        />
      </button>
    </th>
  );

  return (
    <div className="overflow-hidden rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-border-subtle bg-bg-sidebar/70">
              {renderSortableHeader('name', 'Experiment Name')}
              {renderSortableHeader('method', 'Learning Method')}
              {renderSortableHeader('model', 'Model')}
              <th
                scope="col"
                className="whitespace-nowrap px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted"
              >
                Dataset
              </th>
              {renderSortableHeader('tasks', 'Tasks', 'right')}
              {renderSortableHeader('status', 'Status')}
              {renderSortableHeader('updatedAt', 'Last Updated', 'right')}
              <th
                scope="col"
                className="whitespace-nowrap px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted"
              >
                Actions
              </th>
            </tr>
          </thead>

          {experiments.length > 0 && (
            <tbody className="divide-y divide-border-muted">
              {experiments.map((exp) => {
                const method = LEARNING_METHOD_MAP[exp.method];
                return (
                  <tr
                    key={exp.id}
                    className="transition-colors duration-[var(--nf-duration-fast)] hover:bg-bg-elevated/45"
                  >
                    <td className="px-4 py-3">
                      <div className="min-w-[200px]">
                        <Link
                          to={`/experiments/${exp.id}`}
                          className="font-medium text-text-primary transition-colors hover:text-accent-violet focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-violet rounded-[3px]"
                        >
                          {exp.name}
                        </Link>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[10.5px] text-text-muted">
                            {exp.id}
                          </span>
                          <Badge
                            variant={exp.isDemo ? 'neutral' : 'cyan'}
                            size="sm"
                          >
                            {exp.isDemo ? 'DEMO DATA' : 'Local Draft'}
                          </Badge>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-[12.5px] text-text-secondary">
                      {method.shortName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-[12px] text-text-secondary">
                      {exp.model.architecture}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-[12.5px] text-text-secondary">
                      {exp.dataset.name}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-[12.5px] tabular-nums text-text-primary">
                      {exp.taskSequence.tasks.length}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <ExperimentStatusBadge status={exp.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-[12px] text-text-muted">
                      {exp.updatedLabel}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <Link
                        to={`/experiments/${exp.id}`}
                        className={buttonClasses({
                          variant: 'outline',
                          size: 'sm',
                        })}
                      >
                        <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        View
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          )}
        </table>
      </div>

      {/* Render empty state outside horizontal scroll container so mobile centering stays crisp */}
      {experiments.length === 0 && (
        <EmptyState
          icon={<FlaskConical className="h-5 w-5" strokeWidth={1.7} />}
          title={
            hasFilters
              ? 'No experiments match your filters'
              : 'No experiments configured yet'
          }
          description={
            hasFilters
              ? 'Adjust your search query, status filter, or learning method selection to see matching records.'
              : 'Start by creating a new continual-learning experiment configuration.'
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
                to="/experiments/new"
                className={buttonClasses({ variant: 'primary', size: 'sm' })}
              >
                New Experiment
              </Link>
            )
          }
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-muted bg-bg-sidebar/40 px-4 py-2.5 text-[11.5px] text-text-muted">
        <span className="tabular-nums">
          {experiments.length}{' '}
          {experiments.length === 1 ? 'experiment' : 'experiments'}
        </span>
        <span className="font-mono">
          Frontend state · DEMO DATA &amp; local drafts only
        </span>
      </div>
    </div>
  );
}
