import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'center' | 'right';
  width?: string;
  numeric?: boolean;
  render: (row: T) => ReactNode;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  keyExtractor: (row: T) => string;
  emptyState?: ReactNode;
  footer?: ReactNode;
  onRowClick?: (row: T) => void;
  className?: string;
}

const alignClasses = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

export function DataTable<T>({
  columns,
  data,
  keyExtractor,
  emptyState,
  footer,
  onRowClick,
  className,
}: DataTableProps<T>) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-[var(--nf-radius-lg)] border border-border-subtle bg-bg-surface shadow-sm',
        className,
      )}
    >
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-border-subtle bg-bg-sidebar/70">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  style={col.width ? { width: col.width } : undefined}
                  className={cn(
                    'whitespace-nowrap px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted',
                    alignClasses[col.align ?? (col.numeric ? 'right' : 'left')],
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          {data.length > 0 && (
            <tbody className="divide-y divide-border-muted">
              {data.map((row) => (
                <tr
                  key={keyExtractor(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    'transition-colors duration-[var(--nf-duration-fast)] ease-[var(--nf-ease-out)]',
                    onRowClick
                      ? 'cursor-pointer hover:bg-bg-elevated/55'
                      : 'hover:bg-bg-elevated/35',
                  )}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cn(
                        'px-4 py-3 text-[13px] text-text-secondary',
                        col.numeric && 'tabular-nums font-mono text-[12.5px]',
                        alignClasses[col.align ?? (col.numeric ? 'right' : 'left')],
                      )}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          )}
        </table>
      </div>

      {/* Render empty state outside horizontal scroll container so it always stays centered on mobile */}
      {data.length === 0 && (
        <div className="w-full">
          {emptyState ?? (
            <div className="px-4 py-10 text-center text-[12.5px] text-text-muted">
              No records available.
            </div>
          )}
        </div>
      )}

      {footer && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-muted bg-bg-sidebar/40 px-4 py-2.5 text-[11.5px] text-text-muted">
          {footer}
        </div>
      )}
    </div>
  );
}
