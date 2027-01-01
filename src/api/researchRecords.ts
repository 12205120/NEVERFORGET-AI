import { apiRequest } from './client.ts';
import type {
  ApiPaginatedResponse,
  ApiResearchRecord,
  ApiResearchRecordCreate,
  ApiResearchRecordUpdate,
} from './types.ts';

export interface ListResearchRecordsParams {
  limit?: number;
  offset?: number;
  record_type?: string;
  experiment_id?: string;
}

export function listResearchRecords(
  params: ListResearchRecordsParams = {},
): Promise<ApiPaginatedResponse<ApiResearchRecord>> {
  return apiRequest<ApiPaginatedResponse<ApiResearchRecord>>(
    '/research-records',
    {
      query: {
        limit: params.limit ?? 100,
        offset: params.offset ?? 0,
        record_type: params.record_type,
        experiment_id: params.experiment_id,
      },
    },
  );
}

export function getResearchRecord(recordId: string): Promise<ApiResearchRecord> {
  return apiRequest<ApiResearchRecord>(
    `/research-records/${encodeURIComponent(recordId)}`,
  );
}

export function createResearchRecord(
  payload: ApiResearchRecordCreate,
): Promise<ApiResearchRecord> {
  return apiRequest<ApiResearchRecord>('/research-records', {
    method: 'POST',
    body: payload,
  });
}

export function updateResearchRecord(
  recordId: string,
  payload: ApiResearchRecordUpdate,
): Promise<ApiResearchRecord> {
  return apiRequest<ApiResearchRecord>(
    `/research-records/${encodeURIComponent(recordId)}`,
    {
      method: 'PATCH',
      body: payload,
    },
  );
}

export function deleteResearchRecord(recordId: string): Promise<void> {
  return apiRequest<void>(
    `/research-records/${encodeURIComponent(recordId)}`,
    {
      method: 'DELETE',
    },
  );
}
