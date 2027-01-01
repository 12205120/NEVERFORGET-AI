import { apiRequest } from './client.ts';
import type {
  ApiPaginatedResponse,
  ApiTaskSequence,
  ApiTaskSequenceCreate,
  ApiTaskSequenceUpdate,
} from './types.ts';

export interface ListTaskSequencesParams {
  limit?: number;
  offset?: number;
}

export function listTaskSequences(
  params: ListTaskSequencesParams = {},
): Promise<ApiPaginatedResponse<ApiTaskSequence>> {
  return apiRequest<ApiPaginatedResponse<ApiTaskSequence>>('/task-sequences', {
    query: {
      limit: params.limit ?? 100,
      offset: params.offset ?? 0,
    },
  });
}

export function getTaskSequence(sequenceId: string): Promise<ApiTaskSequence> {
  return apiRequest<ApiTaskSequence>(
    `/task-sequences/${encodeURIComponent(sequenceId)}`,
  );
}

export function createTaskSequence(
  payload: ApiTaskSequenceCreate,
): Promise<ApiTaskSequence> {
  return apiRequest<ApiTaskSequence>('/task-sequences', {
    method: 'POST',
    body: payload,
  });
}

export function updateTaskSequence(
  sequenceId: string,
  payload: ApiTaskSequenceUpdate,
): Promise<ApiTaskSequence> {
  return apiRequest<ApiTaskSequence>(
    `/task-sequences/${encodeURIComponent(sequenceId)}`,
    {
      method: 'PATCH',
      body: payload,
    },
  );
}

export function deleteTaskSequence(sequenceId: string): Promise<void> {
  return apiRequest<void>(`/task-sequences/${encodeURIComponent(sequenceId)}`, {
    method: 'DELETE',
  });
}
