import { Copy, Download, Eye, Pencil, Trash2 } from 'lucide-react';
import {
  DataTable,
  IconButton,
  type DataTableColumn,
} from '@/components/ui';
import { AnalyticsEmptyState, DataProvenanceBadge } from '@/components/analytics';
import type { ResearchReportRecord } from '@/types';

export interface ReportManagementTableProps {
  reports: ResearchReportRecord[];
  onPreview: (report: ResearchReportRecord) => void;
  onEdit: (report: ResearchReportRecord) => void;
  onDuplicate: (report: ResearchReportRecord) => void;
  onExport: (report: ResearchReportRecord) => void;
  onDelete: (report: ResearchReportRecord) => void;
}

export function ReportManagementTable({
  reports,
  onPreview,
  onEdit,
  onDuplicate,
  onExport,
  onDelete,
}: ReportManagementTableProps) {
  const columns: DataTableColumn<ResearchReportRecord>[] = [
    {
      key: 'id',
      header: 'ID',
      render: (row) => (
        <span className="whitespace-nowrap font-mono text-[12px] font-medium text-accent-violet">
          {row.id}
        </span>
      ),
    },
    {
      key: 'title',
      header: 'Report Title',
      render: (row) => (
        <div className="min-w-[200px] max-w-[340px]">
          <button
            type="button"
            onClick={() => onPreview(row)}
            className="cursor-pointer text-left text-[13px] font-semibold text-text-primary transition-colors hover:text-accent-violet"
          >
            {row.title}
          </button>
          <p className="mt-0.5 line-clamp-1 text-[11.5px] text-text-muted">
            {row.description || row.researchQuestion || 'No description'}
          </p>
        </div>
      ),
    },
    {
      key: 'author',
      header: 'Author',
      render: (row) => (
        <span className="whitespace-nowrap text-[12.5px] text-text-secondary">
          {row.author || 'Unspecified'}
        </span>
      ),
    },
    {
      key: 'experiments',
      header: 'Experiments',
      align: 'center',
      numeric: true,
      render: (row) => row.experimentIds.length,
    },
    {
      key: 'sections',
      header: 'Sections',
      align: 'center',
      render: (row) => {
        const included = row.sections.filter((s) => s.included).length;
        return (
          <span className="font-mono text-[12px] tabular-nums text-text-secondary">
            {included}/{row.sections.length}
          </span>
        );
      },
    },
    {
      key: 'provenance',
      header: 'Provenance',
      render: (row) => <DataProvenanceBadge provenance={row.provenance} />,
    },
    {
      key: 'updated',
      header: 'Updated',
      numeric: true,
      render: (row) => (
        <span className="whitespace-nowrap text-[11.5px] text-text-muted">
          {row.updatedAt.slice(0, 10)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1">
          <IconButton
            label={`Preview ${row.title}`}
            size="sm"
            variant="ghost"
            onClick={() => onPreview(row)}
          >
            <Eye className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton
            label={`Edit ${row.title}`}
            size="sm"
            variant="ghost"
            onClick={() => onEdit(row)}
          >
            <Pencil className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton
            label={`Duplicate ${row.title}`}
            size="sm"
            variant="ghost"
            onClick={() => onDuplicate(row)}
          >
            <Copy className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton
            label={`Export ${row.title} as Markdown`}
            size="sm"
            variant="ghost"
            onClick={() => onExport(row)}
          >
            <Download className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton
            label={`Delete ${row.title}`}
            size="sm"
            variant="ghost"
            className="hover:text-status-error"
            onClick={() => onDelete(row)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </IconButton>
        </div>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={reports}
      keyExtractor={(row) => row.id}
      emptyState={
        <AnalyticsEmptyState
          title="No matching reports"
          description="Create a new research report draft or clear your search filter."
        />
      }
      footer={
        <>
          <span className="tabular-nums">
            {reports.length} report draft{reports.length === 1 ? '' : 's'}
          </span>
          <span className="font-mono">
            Stored in frontend state · Not publication-ready without real results
          </span>
        </>
      }
    />
  );
}
