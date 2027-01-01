import { apiRequest } from './client.ts';
import type {
  ApiDataset,
  ApiDatasetPreview,
  ApiDatasetType,
  ApiDatasetUpdate,
  ApiDatasetVersion,
  ApiPaginatedResponse,
  ApiValidationStatus,
} from './types.ts';

export interface ListDatasetsParams {
  limit?: number;
  offset?: number;
  dataset_type?: ApiDatasetType;
  validation_status?: ApiValidationStatus;
}

export interface UploadDatasetInput {
  file: File;
  name: string;
  description?: string;
  dataset_type?: ApiDatasetType;
  target_column?: string;
  metadata?: Record<string, unknown>;
}

export function listDatasets(
  params: ListDatasetsParams = {},
): Promise<ApiPaginatedResponse<ApiDataset>> {
  return apiRequest<ApiPaginatedResponse<ApiDataset>>('/datasets', {
    query: {
      limit: params.limit ?? 100,
      offset: params.offset ?? 0,
      dataset_type: params.dataset_type,
      validation_status: params.validation_status,
    },
  });
}

export function getDataset(datasetId: string): Promise<ApiDataset> {
  return apiRequest<ApiDataset>(`/datasets/${encodeURIComponent(datasetId)}`);
}

export function uploadDataset(input: UploadDatasetInput): Promise<ApiDataset> {
  const form = new FormData();
  form.append('file', input.file);
  form.append('name', input.name.trim());
  if (input.description?.trim()) {
    form.append('description', input.description.trim());
  }
  form.append('dataset_type', input.dataset_type ?? 'other');
  if (input.target_column?.trim()) {
    form.append('target_column', input.target_column.trim());
  }
  if (input.metadata) {
    form.append('metadata', JSON.stringify(input.metadata));
  }

  return apiRequest<ApiDataset>('/datasets/upload', {
    method: 'POST',
    body: form,
    timeoutMs: 60_000,
  });
}

export function uploadDatasetVersion(
  datasetId: string,
  file: File,
  targetColumn?: string,
): Promise<ApiDatasetVersion> {
  const form = new FormData();
  form.append('file', file);
  if (targetColumn?.trim()) {
    form.append('target_column', targetColumn.trim());
  }

  return apiRequest<ApiDatasetVersion>(
    `/datasets/${encodeURIComponent(datasetId)}/versions`,
    {
      method: 'POST',
      body: form,
      timeoutMs: 60_000,
    },
  );
}

export function updateDataset(
  datasetId: string,
  payload: ApiDatasetUpdate,
): Promise<ApiDataset> {
  return apiRequest<ApiDataset>(`/datasets/${encodeURIComponent(datasetId)}`, {
    method: 'PATCH',
    body: payload,
  });
}

export function deleteDataset(datasetId: string): Promise<void> {
  return apiRequest<void>(`/datasets/${encodeURIComponent(datasetId)}`, {
    method: 'DELETE',
  });
}

export function listDatasetVersions(
  datasetId: string,
): Promise<ApiDatasetVersion[]> {
  return apiRequest<ApiDatasetVersion[]>(
    `/datasets/${encodeURIComponent(datasetId)}/versions`,
  );
}

export function getDatasetPreview(
  datasetId: string,
  limit = 10,
  versionId?: string,
): Promise<ApiDatasetPreview> {
  return apiRequest<ApiDatasetPreview>(
    `/datasets/${encodeURIComponent(datasetId)}/preview`,
    {
      query: { limit, version_id: versionId },
    },
  );
}
