import { apiRequest } from './client.ts';
import type {
  ApiPaginatedResponse,
  ApiSequenceMemberTask,
  ApiSequenceValidationReport,
  ApiSequentialTask,
  ApiSequentialTaskCreate,
} from './types.ts';

export function listSequentialTasks(
  params: { limit?: number; offset?: number } = {},
): Promise<ApiPaginatedResponse<ApiSequentialTask>> {
  return apiRequest<ApiPaginatedResponse<ApiSequentialTask>>('/tasks', {
    query: {
      limit: params.limit ?? 50,
      offset: params.offset ?? 0,
    },
  });
}

export function createSequentialTask(
  payload: ApiSequentialTaskCreate,
): Promise<ApiSequentialTask> {
  return apiRequest<ApiSequentialTask>('/tasks', {
    method: 'POST',
    body: payload,
  });
}

export function previewSequentialTask(
  taskId: string,
): Promise<Record<string, unknown>> {
  return apiRequest<Record<string, unknown>>(
    `/tasks/${encodeURIComponent(taskId)}/preview`,
  );
}

export function replaceSequenceMembers(
  sequenceId: string,
  payload: {
    task_ids: string[];
    scenario?: string | null;
    random_seed?: number | null;
    bump_version?: boolean;
  },
): Promise<ApiSequenceMemberTask[]> {
  return apiRequest<ApiSequenceMemberTask[]>(
    `/task-sequences/${encodeURIComponent(sequenceId)}/members`,
    {
      method: 'POST',
      body: payload,
    },
  );
}

export function getSequenceTasks(
  sequenceId: string,
): Promise<ApiSequenceMemberTask[]> {
  return apiRequest<ApiSequenceMemberTask[]>(
    `/task-sequences/${encodeURIComponent(sequenceId)}/tasks`,
  );
}

export function validateTaskSequenceRemote(
  sequenceId: string,
): Promise<ApiSequenceValidationReport> {
  return apiRequest<ApiSequenceValidationReport>(
    `/task-sequences/${encodeURIComponent(sequenceId)}/validate`,
    {
      method: 'POST',
    },
  );
}

export function getSequenceValidationReport(sequenceId: string): Promise<{
  sequence_id: string;
  sequence_version: number;
  validation_status: string;
  report: ApiSequenceValidationReport | Record<string, never>;
}> {
  return apiRequest(`/task-sequences/${encodeURIComponent(sequenceId)}/validation-report`);
}
