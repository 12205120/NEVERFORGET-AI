import { apiRequest } from './client.ts';
import type {
  ApiExperiment,
  ApiExperimentCreate,
  ApiExperimentStatus,
  ApiExperimentUpdate,
  ApiPaginatedResponse,
} from './types.ts';

export interface ListExperimentsParams {
  limit?: number;
  offset?: number;
  status?: ApiExperimentStatus;
  method?: string;
}

export function listExperiments(
  params: ListExperimentsParams = {},
): Promise<ApiPaginatedResponse<ApiExperiment>> {
  return apiRequest<ApiPaginatedResponse<ApiExperiment>>('/experiments', {
    query: {
      limit: params.limit ?? 100,
      offset: params.offset ?? 0,
      status: params.status,
      method: params.method,
    },
  });
}

export function getExperiment(experimentId: string): Promise<ApiExperiment> {
  return apiRequest<ApiExperiment>(`/experiments/${encodeURIComponent(experimentId)}`);
}

export function createExperiment(
  payload: ApiExperimentCreate,
): Promise<ApiExperiment> {
  return apiRequest<ApiExperiment>('/experiments', {
    method: 'POST',
    body: payload,
  });
}

export function updateExperiment(
  experimentId: string,
  payload: ApiExperimentUpdate,
): Promise<ApiExperiment> {
  return apiRequest<ApiExperiment>(
    `/experiments/${encodeURIComponent(experimentId)}`,
    {
      method: 'PATCH',
      body: payload,
    },
  );
}

export function deleteExperiment(experimentId: string): Promise<void> {
  return apiRequest<void>(`/experiments/${encodeURIComponent(experimentId)}`, {
    method: 'DELETE',
  });
}
