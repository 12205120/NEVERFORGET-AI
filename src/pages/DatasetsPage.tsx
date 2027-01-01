import { useCallback, useEffect, useState, type DragEvent } from 'react';
import {
  CheckCircle2,
  Database,
  Eye,
  FileUp,
  History,
  Info,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ApiClientError,
  deleteDataset,
  getDatasetPreview,
  listDatasets,
  listDatasetVersions,
  updateDataset,
  uploadDataset,
  uploadDatasetVersion,
  type ApiDataset,
  type ApiDatasetPreview,
  type ApiDatasetType,
  type ApiDatasetVersion,
  type ApiValidationStatus,
} from '@/api';
import { PageContainer, PageHeader } from '@/components/layout';
import {
  BackendSyncBanner,
  Badge,
  Button,
  Card,
  ConfirmationDialog,
  DataTable,
  EmptyState,
  IconButton,
  Input,
  Modal,
  Select,
  Tabs,
  Textarea,
  useToast,
  type DataTableColumn,
} from '@/components/ui';

function formatBytes(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function ValidationBadge({ status }: { status: ApiValidationStatus | null }) {
  if (status === 'valid') {
    return (
      <Badge variant="success" size="sm" dot>
        Valid
      </Badge>
    );
  }
  if (status === 'invalid') {
    return (
      <Badge variant="error" size="sm" dot>
        Invalid
      </Badge>
    );
  }
  return (
    <Badge variant="warning" size="sm">
      Pending
    </Badge>
  );
}

const DATASET_TYPE_OPTIONS = [
  { value: 'classification', label: 'Classification' },
  { value: 'regression', label: 'Regression' },
  { value: 'text', label: 'Text' },
  { value: 'image', label: 'Image' },
  { value: 'other', label: 'Other' },
];

export function DatasetsPage() {
  const { toast } = useToast();

  const [datasets, setDatasets] = useState<ApiDataset[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);

  // Import modal state
  const [importOpen, setImportOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadName, setUploadName] = useState('');
  const [uploadDescription, setUploadDescription] = useState('');
  const [uploadType, setUploadType] = useState<ApiDatasetType>('classification');
  const [uploadTarget, setUploadTarget] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  // Detail modal state
  const [selected, setSelected] = useState<ApiDataset | null>(null);
  const [detailTab, setDetailTab] = useState('metadata');
  const [versions, setVersions] = useState<ApiDatasetVersion[]>([]);
  const [preview, setPreview] = useState<ApiDatasetPreview | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editType, setEditType] = useState<ApiDatasetType>('other');
  const [editTarget, setEditTarget] = useState('');
  const [savingMeta, setSavingMeta] = useState(false);
  const [newVersionFile, setNewVersionFile] = useState<File | null>(null);
  const [uploadingVersion, setUploadingVersion] = useState(false);

  // Delete dialog state
  const [deleteTarget, setDeleteTarget] = useState<ApiDataset | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await listDatasets({ limit: 100, offset: 0 });
      setDatasets(resp.items);
      setIsConnected(true);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.detail
          : 'Failed to load datasets from the backend API.',
      );
      setIsConnected(false);
      setDatasets([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const openDetail = async (dataset: ApiDataset) => {
    setSelected(dataset);
    setDetailTab('metadata');
    setEditName(dataset.name);
    setEditDescription(dataset.description ?? '');
    setEditType(dataset.dataset_type);
    setEditTarget(dataset.target_column ?? '');
    setDetailError(null);
    setPreview(null);
    setVersions([]);
    setNewVersionFile(null);
    setDetailLoading(true);
    try {
      const [verList, prevData] = await Promise.all([
        listDatasetVersions(dataset.id),
        getDatasetPreview(dataset.id, 10),
      ]);
      setVersions(verList);
      setPreview(prevData);
    } catch (err) {
      setDetailError(
        err instanceof ApiClientError
          ? err.detail
          : 'Failed to load dataset version history or preview.',
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const resetImportForm = () => {
    setUploadFile(null);
    setUploadName('');
    setUploadDescription('');
    setUploadType('classification');
    setUploadTarget('');
    setUploadError(null);
    setDragging(false);
  };

  const handleFileChosen = (file: File | null) => {
    setUploadFile(file);
    setUploadError(null);
    if (file && !uploadName.trim()) {
      setUploadName(file.name.replace(/\.[^.]+$/, ''));
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0] ?? null;
    handleFileChosen(file);
  };

  const handleUploadSubmit = async () => {
    if (!uploadFile) {
      setUploadError('Select a dataset file to upload.');
      return;
    }
    if (!uploadName.trim()) {
      setUploadError('Dataset name is required.');
      return;
    }
    if (uploading) return;
    setUploading(true);
    setUploadError(null);
    try {
      const created = await uploadDataset({
        file: uploadFile,
        name: uploadName.trim(),
        description: uploadDescription.trim() || undefined,
        dataset_type: uploadType,
        target_column: uploadTarget.trim() || undefined,
      });
      setDatasets((prev) => [created, ...prev]);
      setIsConnected(true);
      setImportOpen(false);
      resetImportForm();
      toast({
        variant: 'success',
        title: 'Dataset uploaded',
        description: `${created.name} (v${created.current_version}) stored with status: ${created.validation_status}.`,
      });
    } catch (err) {
      setUploadError(
        err instanceof ApiClientError
          ? err.detail
          : 'Upload failed while contacting the backend API.',
      );
    } finally {
      setUploading(false);
    }
  };

  const handleSaveMetadata = async () => {
    if (!selected || savingMeta || !editName.trim()) return;
    setSavingMeta(true);
    try {
      const updated = await updateDataset(selected.id, {
        name: editName.trim(),
        description: editDescription.trim() || null,
        dataset_type: editType,
        target_column: editTarget.trim() || null,
      });
      setSelected(updated);
      setDatasets((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      toast({
        variant: 'success',
        title: 'Dataset metadata updated',
        description: `Saved changes to ${updated.name}.`,
      });
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Update failed',
        description:
          err instanceof ApiClientError
            ? err.detail
            : 'Unable to update dataset metadata.',
      });
    } finally {
      setSavingMeta(false);
    }
  };

  const handleUploadNewVersion = async () => {
    if (!selected || !newVersionFile || uploadingVersion) return;
    setUploadingVersion(true);
    try {
      const ver = await uploadDatasetVersion(
        selected.id,
        newVersionFile,
        editTarget.trim() || undefined,
      );
      toast({
        variant: 'success',
        title: `Uploaded version v${ver.version_number}`,
        description: `Validation status: ${ver.validation_status}. Previous versions remain preserved.`,
      });
      setNewVersionFile(null);
      await refresh();
      const [verList, prevData] = await Promise.all([
        listDatasetVersions(selected.id),
        getDatasetPreview(selected.id, 10, ver.id),
      ]);
      setVersions(verList);
      setPreview(prevData);
      setSelected((prev) =>
        prev
          ? {
              ...prev,
              current_version: ver.version_number,
              current_version_id: ver.id,
              file_format: ver.file_format,
              original_filename: ver.original_filename,
              file_size_bytes: ver.file_size_bytes,
              checksum_sha256: ver.checksum_sha256,
              sample_count: ver.sample_count,
              feature_count: ver.feature_count,
              validation_status: ver.validation_status,
            }
          : null,
      );
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Version upload failed',
        description:
          err instanceof ApiClientError
            ? err.detail
            : 'Could not upload new dataset version.',
      });
    } finally {
      setUploadingVersion(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteDataset(deleteTarget.id);
      setDatasets((prev) => prev.filter((d) => d.id !== deleteTarget.id));
      if (selected?.id === deleteTarget.id) setSelected(null);
      toast({
        variant: 'success',
        title: 'Dataset deleted',
        description: `Removed "${deleteTarget.name}" and managed files.`,
      });
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Delete blocked or failed',
        description:
          err instanceof ApiClientError
            ? err.detail
            : 'Could not delete dataset.',
      });
    } finally {
      setDeleteTarget(null);
    }
  };

  const columns: DataTableColumn<ApiDataset>[] = [
    {
      key: 'name',
      header: 'Dataset',
      render: (row) => (
        <div className="min-w-[180px]">
          <button
            type="button"
            onClick={() => void openDetail(row)}
            className="cursor-pointer text-left text-[13px] font-semibold text-text-primary transition-colors hover:text-accent-violet"
          >
            {row.name}
          </button>
          <p className="mt-0.5 line-clamp-1 font-mono text-[10.5px] text-text-muted">
            {row.original_filename ?? row.id.slice(0, 8)}
          </p>
        </div>
      ),
    },
    {
      key: 'format',
      header: 'Format',
      render: (row) => (
        <Badge variant="neutral" size="sm">
          {row.file_format ? row.file_format.toUpperCase() : '—'}
        </Badge>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (row) => (
        <span className="capitalize text-[12.5px] text-text-secondary">
          {row.dataset_type}
        </span>
      ),
    },
    {
      key: 'size',
      header: 'Size',
      numeric: true,
      render: (row) => formatBytes(row.file_size_bytes),
    },
    {
      key: 'samples',
      header: 'Records',
      numeric: true,
      render: (row) =>
        row.sample_count !== null && row.sample_count !== undefined
          ? row.sample_count.toLocaleString()
          : '—',
    },
    {
      key: 'status',
      header: 'Validation',
      render: (row) => <ValidationBadge status={row.validation_status} />,
    },
    {
      key: 'version',
      header: 'Version',
      align: 'center',
      render: (row) => (
        <span className="font-mono text-[12px] text-accent-violet">
          v{row.current_version}
        </span>
      ),
    },
    {
      key: 'created',
      header: 'Created',
      numeric: true,
      render: (row) => (
        <span className="whitespace-nowrap text-[11.5px] text-text-muted">
          {row.created_at.slice(0, 10)}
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
            label={`Inspect ${row.name}`}
            size="sm"
            variant="ghost"
            onClick={() => void openDetail(row)}
          >
            <Eye className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton
            label={`Delete ${row.name}`}
            size="sm"
            variant="ghost"
            className="hover:text-status-error"
            onClick={() => setDeleteTarget(row)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </IconButton>
        </div>
      ),
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        title="Datasets"
        breadcrumbs={[{ label: 'Workspace', to: '/' }, { label: 'Datasets' }]}
        badge={
          <Badge variant={isConnected ? 'success' : 'neutral'} dot>
            {isConnected ? 'Managed Registry' : 'Backend Offline'}
          </Badge>
        }
        description="Import, validate, preview, and version local research datasets stored outside public web directories."
        actions={
          <Button
            variant="primary"
            leftIcon={<Upload className="h-3.5 w-3.5" />}
            onClick={() => {
              resetImportForm();
              setImportOpen(true);
            }}
          >
            Import Dataset
          </Button>
        }
      />

      <BackendSyncBanner
        loading={loading}
        error={error}
        sourceLabel="/api/v1/datasets"
        onRetry={() => void refresh()}
      />

      <div
        role="note"
        className="flex items-start gap-2.5 rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-surface/65 px-4 py-2.5 text-[12px] text-text-secondary sm:items-center"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-cyan sm:mt-0" aria-hidden="true" />
        <span>
          Supported formats: <code className="font-mono text-text-primary">CSV, JSON, JSONL, TXT, Parquet</code>.
          Trusted single-user local environment (authentication not yet implemented). Uploaded files are never executed or exposed via raw filesystem paths.
        </span>
      </div>

      <DataTable
        columns={columns}
        data={datasets}
        keyExtractor={(row) => row.id}
        emptyState={
          <EmptyState
            icon={<Database className="h-5 w-5" />}
            title={error ? 'Dataset registry unavailable' : 'No datasets registered yet'}
            description={
              error
                ? 'Start the FastAPI backend and PostgreSQL database, then click Retry.'
                : 'Import a CSV, JSON, JSONL, TXT, or Parquet dataset to validate metadata, compute SHA-256 checksums, and inspect bounded previews.'
            }
            action={
              !error ? (
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Upload className="h-3.5 w-3.5" />}
                  onClick={() => {
                    resetImportForm();
                    setImportOpen(true);
                  }}
                >
                  Import Dataset
                </Button>
              ) : undefined
            }
          />
        }
        footer={
          <>
            <span className="tabular-nums">
              {datasets.length} registered dataset{datasets.length === 1 ? '' : 's'}
            </span>
            <span className="font-mono">
              Immutable versions · Bounded previews only
            </span>
          </>
        }
      />

      {/* Import Modal */}
      <Modal
        open={importOpen}
        onClose={() => !uploading && setImportOpen(false)}
        title="Import Dataset (Version 1)"
        size="lg"
        footer={
          <>
            <Button
              variant="ghost"
              disabled={uploading}
              onClick={() => setImportOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={uploading || !uploadFile || !uploadName.trim()}
              onClick={() => void handleUploadSubmit()}
            >
              {uploading ? 'Uploading & Validating…' : 'Upload Dataset'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`flex flex-col items-center justify-center rounded-[var(--nf-radius-md)] border border-dashed px-4 py-6 text-center transition-colors ${
              dragging
                ? 'border-accent-violet bg-accent-violet-soft/30'
                : 'border-border-strong bg-bg-canvas/70'
            }`}
          >
            <FileUp className="mb-2 h-6 w-6 text-accent-violet" aria-hidden="true" />
            <p className="text-[13px] font-medium text-text-primary">
              {uploadFile ? uploadFile.name : 'Drag & drop a dataset file here'}
            </p>
            <p className="mt-1 text-[11.5px] text-text-muted">
              {uploadFile
                ? `${formatBytes(uploadFile.size)} selected`
                : 'CSV, JSON, JSONL, TXT, or Parquet · Max 50 MB default (configurable)'}
            </p>
            <label className="mt-3 cursor-pointer rounded-[var(--nf-radius-sm)] border border-border-subtle bg-bg-elevated px-3 py-1.5 text-[12px] font-medium text-text-primary hover:border-border-strong">
              Choose File
              <input
                type="file"
                accept=".csv,.json,.jsonl,.txt,.parquet"
                className="sr-only"
                onChange={(e) => handleFileChosen(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Dataset Name *"
              placeholder="e.g. Split CIFAR Metadata"
              value={uploadName}
              onChange={(e) => setUploadName(e.target.value)}
            />
            <Select
              label="Dataset Type"
              value={uploadType}
              options={DATASET_TYPE_OPTIONS}
              onChange={(e) => setUploadType(e.target.value as ApiDatasetType)}
            />
          </div>

          <Input
            label="Target Column (optional)"
            placeholder="e.g. label"
            value={uploadTarget}
            onChange={(e) => setUploadTarget(e.target.value)}
          />

          <Textarea
            label="Description (optional)"
            rows={2}
            value={uploadDescription}
            onChange={(e) => setUploadDescription(e.target.value)}
            placeholder="Provenance note, source reference, or split description."
          />

          {uploadError && (
            <p
              role="alert"
              className="rounded-[var(--nf-radius-sm)] border border-status-error-border bg-status-error-soft/35 px-3 py-2 text-[12px] text-status-error"
            >
              {uploadError}
            </p>
          )}
        </div>
      </Modal>

      {/* Dataset Detail Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.name} · v${selected.current_version}` : 'Dataset Details'}
        size="xl"
      >
        {selected && (
          <div className="space-y-4">
            <Tabs
              ariaLabel="Dataset detail tabs"
              activeId={detailTab}
              onChange={setDetailTab}
              items={[
                { id: 'metadata', label: 'Metadata & Validation', icon: <CheckCircle2 className="h-3.5 w-3.5" /> },
                { id: 'preview', label: 'Bounded Preview', icon: <Eye className="h-3.5 w-3.5" /> },
                { id: 'versions', label: `Versions (${versions.length})`, icon: <History className="h-3.5 w-3.5" /> },
              ]}
            />

            {detailError && (
              <p className="rounded-[var(--nf-radius-sm)] border border-status-error-border bg-status-error-soft/35 px-3 py-2 text-[12px] text-status-error">
                {detailError}
              </p>
            )}

            {detailTab === 'metadata' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Card className="p-3">
                    <p className="font-mono text-[10px] uppercase text-text-muted">Format</p>
                    <p className="mt-1 font-mono text-[13px] font-semibold uppercase text-text-primary">
                      {selected.file_format ?? '—'}
                    </p>
                  </Card>
                  <Card className="p-3">
                    <p className="font-mono text-[10px] uppercase text-text-muted">File Size</p>
                    <p className="mt-1 font-mono text-[13px] font-semibold tabular-nums text-text-primary">
                      {formatBytes(selected.file_size_bytes)}
                    </p>
                  </Card>
                  <Card className="p-3">
                    <p className="font-mono text-[10px] uppercase text-text-muted">Records</p>
                    <p className="mt-1 font-mono text-[13px] font-semibold tabular-nums text-text-primary">
                      {selected.sample_count !== null && selected.sample_count !== undefined
                        ? selected.sample_count.toLocaleString()
                        : '—'}
                    </p>
                  </Card>
                  <Card className="p-3">
                    <p className="font-mono text-[10px] uppercase text-text-muted">Validation</p>
                    <div className="mt-1">
                      <ValidationBadge status={selected.validation_status} />
                    </div>
                  </Card>
                </div>

                {selected.checksum_sha256 && (
                  <div className="rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas px-3.5 py-2.5">
                    <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-text-muted">
                      SHA-256 Checksum
                    </p>
                    <p className="mt-1 break-all font-mono text-[11.5px] text-accent-cyan">
                      {selected.checksum_sha256}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Input
                    label="Dataset Name"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                  />
                  <Select
                    label="Dataset Type"
                    value={editType}
                    options={DATASET_TYPE_OPTIONS}
                    onChange={(e) => setEditType(e.target.value as ApiDatasetType)}
                  />
                </div>
                <Input
                  label="Target Column"
                  value={editTarget}
                  onChange={(e) => setEditTarget(e.target.value)}
                />
                <Textarea
                  label="Description"
                  rows={2}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                />
                <div className="flex justify-end">
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={savingMeta || !editName.trim()}
                    onClick={() => void handleSaveMetadata()}
                  >
                    {savingMeta ? 'Saving…' : 'Save Metadata'}
                  </Button>
                </div>
              </div>
            )}

            {detailTab === 'preview' && (
              <div className="space-y-3">
                {detailLoading ? (
                  <p className="text-[12.5px] text-text-muted">Loading bounded preview…</p>
                ) : !preview ? (
                  <p className="text-[12.5px] text-text-muted">No preview available.</p>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-text-muted">
                      <span>
                        Showing up to {preview.limit} items from v{preview.version_number} (
                        {preview.file_format.toUpperCase()})
                      </span>
                      {preview.truncated && (
                        <Badge variant="cyan" size="sm">
                          Truncated Preview
                        </Badge>
                      )}
                    </div>

                    {preview.warnings.length > 0 && (
                      <div className="rounded-[var(--nf-radius-sm)] border border-status-warning-border bg-status-warning-soft/25 px-3 py-2 text-[12px] text-status-warning">
                        {preview.warnings.join(' ')}
                      </div>
                    )}

                    {preview.columns.length > 0 && preview.structure === 'table' ? (
                      <div className="overflow-x-auto rounded-[var(--nf-radius-md)] border border-border-subtle">
                        <table className="w-full border-collapse text-left text-[12px]">
                          <thead className="border-b border-border-subtle bg-bg-surface">
                            <tr>
                              {preview.columns.map((col) => (
                                <th key={col} className="whitespace-nowrap px-3 py-2 font-mono text-[10.5px] text-text-secondary">
                                  {col}
                                  {preview.inferred_types[col] && (
                                    <span className="ml-1.5 text-text-muted">
                                      ({preview.inferred_types[col]})
                                    </span>
                                  )}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border-muted/70">
                            {preview.rows.map((row, idx) => {
                              const rec = row as Record<string, unknown>;
                              return (
                                <tr key={idx}>
                                  {preview.columns.map((col) => (
                                    <td key={col} className="whitespace-nowrap px-3 py-2 font-mono text-text-primary">
                                      {String(rec[col] ?? '')}
                                    </td>
                                  ))}
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <pre className="max-h-[300px] overflow-auto rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas p-3 font-mono text-[11.5px] text-text-secondary">
                        {JSON.stringify(preview.rows, null, 2)}
                      </pre>
                    )}
                  </>
                )}
              </div>
            )}

            {detailTab === 'versions' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-canvas p-3.5">
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-medium text-text-primary">
                      Upload New Immutable Version
                    </p>
                    <p className="text-[11.5px] text-text-muted">
                      Creates v{selected.current_version + 1} without overwriting earlier files.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="file"
                      accept=".csv,.json,.jsonl,.txt,.parquet"
                      className="text-[11.5px] text-text-secondary"
                      onChange={(e) => setNewVersionFile(e.target.files?.[0] ?? null)}
                    />
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={!newVersionFile || uploadingVersion}
                      onClick={() => void handleUploadNewVersion()}
                    >
                      {uploadingVersion ? 'Uploading…' : 'Upload Version'}
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  {versions.map((ver) => (
                    <div
                      key={ver.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--nf-radius-md)] border border-border-subtle bg-bg-surface px-3.5 py-2.5 text-[12px]"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-accent-violet">
                            v{ver.version_number}
                          </span>
                          <span className="text-text-primary">{ver.original_filename}</span>
                          <ValidationBadge status={ver.validation_status} />
                        </div>
                        <p className="font-mono text-[10.5px] text-text-muted">
                          {formatBytes(ver.file_size_bytes)} · SHA-256: {ver.checksum_sha256.slice(0, 16)}… ·{' '}
                          {ver.created_at.slice(0, 10)}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={async () => {
                          setDetailTab('preview');
                          const prevData = await getDatasetPreview(selected.id, 10, ver.id);
                          setPreview(prevData);
                        }}
                      >
                        Preview
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        danger
        confirmLabel="Delete Dataset"
        title="Delete registered dataset?"
        description={
          deleteTarget
            ? `Remove "${deleteTarget.name}" and its managed version files? Deletion is blocked with HTTP 409 if referenced by any experiment or task sequence.`
            : ''
        }
        warningText="Managed dataset files in backend storage are deleted permanently. Ensure you back up both PostgreSQL and storage/datasets/."
      />
    </PageContainer>
  );
}
