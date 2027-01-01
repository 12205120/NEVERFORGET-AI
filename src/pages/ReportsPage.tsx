import { useMemo, useState } from 'react';
import { FileText, Plus } from 'lucide-react';
import { ApiClientError } from '@/api';
import { PageContainer, PageHeader } from '@/components/layout';
import {
  BackendSyncBanner,
  Badge,
  Button,
  ConfirmationDialog,
  Modal,
  SearchInput,
  useToast,
} from '@/components/ui';
import {
  ReportManagementTable,
  ResearchReportBuilder,
  ResearchReportPreview,
} from '@/components/reports';
import { useExperiments } from '@/context/ExperimentsContext';
import { useReports } from '@/context/ReportsContext';
import { downloadMarkdownReport } from '@/lib/reportExport';
import type { ResearchReportDraft, ResearchReportRecord } from '@/types';

type Mode = 'list' | 'create' | 'edit';

export function ReportsPage() {
  const { experiments } = useExperiments();
  const {
    reports,
    loading,
    error,
    isConnected,
    refreshReports,
    createReport,
    updateReport,
    duplicateReport,
    deleteReport,
  } = useReports();
  const { toast } = useToast();

  const [mode, setMode] = useState<Mode>('list');
  const [search, setSearch] = useState('');
  const [editingReport, setEditingReport] = useState<ResearchReportRecord | null>(null);
  const [previewReport, setPreviewReport] = useState<ResearchReportRecord | null>(null);
  const [deletingReport, setDeletingReport] = useState<ResearchReportRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const filteredReports = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return reports;
    return reports.filter(
      (r) =>
        r.id.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.author.toLowerCase().includes(q) ||
        r.researchQuestion.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q),
    );
  }, [reports, search]);

  const handleSaveDraft = async (draft: ResearchReportDraft, existingId?: string) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      if (existingId) {
        const updated = await updateReport(existingId, draft);
        toast({
          variant: 'success',
          title: 'Research record updated',
          description: `${updated.title} saved to backend.`,
        });
      } else {
        const created = await createReport(draft);
        toast({
          variant: 'success',
          title: 'Research record created',
          description: `${created.title} persisted to backend.`,
        });
      }
      setEditingReport(null);
      setMode('list');
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Save failed',
        description:
          err instanceof ApiClientError
            ? err.detail
            : 'Unable to save research record to backend.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDuplicate = async (report: ResearchReportRecord) => {
    try {
      const copy = await duplicateReport(report.id);
      if (copy) {
        toast({
          variant: 'info',
          title: 'Research record duplicated',
          description: `Created "${copy.title}" in backend.`,
        });
      }
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Duplicate failed',
        description:
          err instanceof ApiClientError
            ? err.detail
            : 'Unable to duplicate research record.',
      });
    }
  };

  const handleExport = (report: ResearchReportRecord) => {
    downloadMarkdownReport(report, experiments);
    toast({
      variant: 'success',
      title: 'Markdown report exported',
      description: `Downloaded ${report.id.toLowerCase().slice(0, 12)}.md with provenance labels.`,
    });
  };

  const confirmDelete = async () => {
    if (!deletingReport) return;
    try {
      await deleteReport(deletingReport.id);
      toast({
        variant: 'warning',
        title: 'Research record deleted',
        description: `"${deletingReport.title}" removed from backend.`,
      });
      if (previewReport?.id === deletingReport.id) setPreviewReport(null);
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Delete failed',
        description:
          err instanceof ApiClientError
            ? err.detail
            : 'Unable to delete research record.',
      });
    } finally {
      setDeletingReport(null);
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title="Research Reports"
        breadcrumbs={[{ label: 'Analysis', to: '/' }, { label: 'Research Reports' }]}
        badge={
          <Badge variant={isConnected ? 'success' : 'neutral'} size="md" dot>
            {isConnected ? 'Persisted' : 'Backend Offline'}
          </Badge>
        }
        description="Manage persisted research records and report drafts, optionally linked to experiments, with Markdown export."
        actions={
          mode === 'list' ? (
            <Button
              variant="primary"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => {
                setEditingReport(null);
                setMode('create');
              }}
            >
              New Report
            </Button>
          ) : undefined
        }
      />

      <BackendSyncBanner
        loading={loading}
        error={error}
        sourceLabel="/api/v1/research-records"
        onRetry={() => void refreshReports()}
      />

      {mode === 'list' ? (
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SearchInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch('')}
              placeholder="Search reports by ID, title, author…"
              className="w-full max-w-full sm:max-w-[360px]"
            />
            <div className="inline-flex items-center gap-2 text-[12px] text-text-muted">
              <FileText className="h-3.5 w-3.5 text-accent-violet" aria-hidden="true" />
              <span>Persisted records are drafts — not empirical conclusions.</span>
            </div>
          </div>

          <ReportManagementTable
            reports={filteredReports}
            onPreview={(r) => setPreviewReport(r)}
            onEdit={(r) => {
              setEditingReport(r);
              setMode('edit');
            }}
            onDuplicate={(r) => void handleDuplicate(r)}
            onExport={handleExport}
            onDelete={(r) => setDeletingReport(r)}
          />
        </div>
      ) : (
        <ResearchReportBuilder
          initialReport={editingReport}
          experiments={experiments}
          onSave={(draft, existingId) => void handleSaveDraft(draft, existingId)}
          onCancel={() => {
            setEditingReport(null);
            setMode('list');
          }}
          onExportPreview={handleExport}
        />
      )}

      <Modal
        open={Boolean(previewReport)}
        onClose={() => setPreviewReport(null)}
        title={previewReport ? `Report Preview · ${previewReport.title}` : 'Report Preview'}
        size="xl"
      >
        {previewReport && (
          <ResearchReportPreview
            report={previewReport}
            experiments={experiments}
            onExportMarkdown={handleExport}
            onClose={() => setPreviewReport(null)}
          />
        )}
      </Modal>

      <ConfirmationDialog
        open={Boolean(deletingReport)}
        onClose={() => setDeletingReport(null)}
        onConfirm={() => void confirmDelete()}
        danger
        confirmLabel="Delete Report"
        title="Delete research record?"
        description={
          deletingReport
            ? `Permanently delete "${deletingReport.title}" from the backend database? This action cannot be undone.`
            : ''
        }
        warningText="Deleted backend records cannot be recovered without a database backup."
      />
    </PageContainer>
  );
}
