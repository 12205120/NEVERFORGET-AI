import { useMemo, useState } from 'react';
import { FlaskConical } from 'lucide-react';
import { DEMO_DATA_META } from '@/data/demoDashboardData';
import {
  Badge,
  DataTable,
  EmptyState,
  Tabs,
  type DataTableColumn,
} from '@/components/ui';
import type {
  BadgeVariant,
  DemoExperimentRecord,
  ExperimentDemoStatus,
  ReportingPeriod,
} from '@/types';

export interface RecentExperimentsTableProps {
  records: DemoExperimentRecord[];
  period: ReportingPeriod;
}

const statusVariantMap: Record<ExperimentDemoStatus, BadgeVariant> = {
  Completed: 'success',
  'In Progress': 'violet',
  Queued: 'cyan',
  Paused: 'warning',
};

const COLUMNS: DataTableColumn<DemoExperimentRecord>[] = [
  {
    key: 'name',
    header: 'Experiment Name',
    render: (row) => (
      <div className="min-w-[180px]">
        <p className="font-medium text-text-primary">{row.name}</p>
        <p className="font-mono text-[10.5px] text-text-muted">
          {row.id} · Demo Record
        </p>
      </div>
    ),
  },
  {
    key: 'model',
    header: 'Model',
    render: (row) => (
      <span className="whitespace-nowrap font-mono text-[12px] text-text-secondary">
        {row.model}
      </span>
    ),
  },
  {
    key: 'strategy',
    header: 'Learning Strategy',
    render: (row) => (
      <span className="whitespace-nowrap text-text-secondary">
        {row.strategy}
      </span>
    ),
  },
  {
    key: 'tasks',
    header: 'Tasks',
    numeric: true,
    render: (row) => row.tasks,
  },
  {
    key: 'status',
    header: 'Status',
    align: 'left',
    render: (row) => (
      <Badge variant={statusVariantMap[row.status]} size="sm" dot>
        {row.status}
      </Badge>
    ),
  },
  {
    key: 'lastUpdated',
    header: 'Last Updated',
    align: 'right',
    render: (row) => (
      <span className="whitespace-nowrap font-mono text-[12px] text-text-muted">
        {row.lastUpdated}
      </span>
    ),
  },
];

export function RecentExperimentsTable({
  records,
  period,
}: RecentExperimentsTableProps) {
  const [viewMode, setViewMode] = useState<'demo' | 'empty'>('demo');

  const filtered = useMemo(
    () =>
      viewMode === 'empty'
        ? []
        : records.filter((rec) => rec.periodBucket.includes(period)),
    [records, period, viewMode],
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="violet" size="sm">
            {DEMO_DATA_META.badge}
          </Badge>
          <span className="text-[12px] text-text-muted">
            Preview illustrative records or inspect the future real-data empty state.
          </span>
        </div>

        <Tabs
          variant="pill"
          ariaLabel="Recent experiments preview mode"
          activeId={viewMode}
          onChange={(id) => setViewMode(id as 'demo' | 'empty')}
          items={[
            { id: 'demo', label: 'Demo Records', badge: records.filter((r) => r.periodBucket.includes(period)).length },
            { id: 'empty', label: 'Empty State Preview' },
          ]}
        />
      </div>

      <DataTable<DemoExperimentRecord>
        columns={COLUMNS}
        data={filtered}
        keyExtractor={(row) => row.id}
        emptyState={
          <EmptyState
            icon={<FlaskConical className="h-5 w-5" strokeWidth={1.7} />}
            title="No experiments recorded yet"
            description="When real continual-learning runs are connected in a future module, your active and completed experiments will appear here with live retention and forgetting status."
            badge={
              <Badge variant="neutral" size="sm">
                Future Real-Data State
              </Badge>
            }
          />
        }
        footer={
          <>
            <span className="tabular-nums">
              {filtered.length}{' '}
              {filtered.length === 1 ? 'demo record' : 'demo records'}
            </span>
            <span className="font-mono">
              {viewMode === 'demo'
                ? 'DEMO DATA · Illustrative activity log'
                : 'Empty state ready for backend integration'}
            </span>
          </>
        }
      />
    </div>
  );
}
