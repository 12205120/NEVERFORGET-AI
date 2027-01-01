import { apiRequest } from './client.ts';
import type {
  ApiExperimentRun,
  ApiPaginatedResponse,
  ApiRunArtifact,
  ApiRunCreateRequest,
  ApiRunEvaluationResponse,
  ApiRunLogEntry,
  ApiRunProgress,
  ApiRunReproducibility,
} from './types.ts';

export function startExperimentRun(
  experimentId: string,
  payload: ApiRunCreateRequest = {},
): Promise<ApiExperimentRun> {
  return apiRequest<ApiExperimentRun>(
    `/experiments/${encodeURIComponent(experimentId)}/runs`,
    {
      method: 'POST',
      body: {
        execution_mode: payload.execution_mode ?? 'local',
        executor_type: payload.executor_type ?? 'test_lifecycle',
        ...(payload.random_seed !== undefined ? { random_seed: payload.random_seed } : {}),
        ...(payload.simulate_failure !== undefined
          ? { simulate_failure: payload.simulate_failure }
          : {}),
        ...(payload.training_config !== undefined
          ? { training_config: payload.training_config }
          : {}),
        ...(payload.sequential_config !== undefined
          ? { sequential_config: payload.sequential_config }
          : {}),
      },
    },
  );
}

export function listExperimentRuns(
  experimentId: string,
  params: { limit?: number; offset?: number } = {},
): Promise<ApiPaginatedResponse<ApiExperimentRun>> {
  return apiRequest<ApiPaginatedResponse<ApiExperimentRun>>(
    `/experiments/${encodeURIComponent(experimentId)}/runs`,
    {
      query: {
        limit: params.limit ?? 50,
        offset: params.offset ?? 0,
      },
    },
  );
}

export function getRun(runId: string): Promise<ApiExperimentRun> {
  return apiRequest<ApiExperimentRun>(`/runs/${encodeURIComponent(runId)}`);
}

export function cancelRun(runId: string): Promise<ApiExperimentRun> {
  return apiRequest<ApiExperimentRun>(`/runs/${encodeURIComponent(runId)}/cancel`, {
    method: 'POST',
  });
}

export function getRunProgress(runId: string): Promise<ApiRunProgress> {
  return apiRequest<ApiRunProgress>(`/runs/${encodeURIComponent(runId)}/progress`);
}

export function getRunLogs(
  runId: string,
  params: { limit?: number; offset?: number } = {},
): Promise<ApiPaginatedResponse<ApiRunLogEntry>> {
  return apiRequest<ApiPaginatedResponse<ApiRunLogEntry>>(
    `/runs/${encodeURIComponent(runId)}/logs`,
    {
      query: {
        limit: params.limit ?? 200,
        offset: params.offset ?? 0,
      },
    },
  );
}

export function getRunArtifacts(runId: string): Promise<ApiRunArtifact[]> {
  return apiRequest<ApiRunArtifact[]>(`/runs/${encodeURIComponent(runId)}/artifacts`);
}

export function getRunReproducibility(
  runId: string,
): Promise<ApiRunReproducibility> {
  return apiRequest<ApiRunReproducibility>(
    `/runs/${encodeURIComponent(runId)}/reproducibility`,
  );
}

export function getRunEvaluation(
  runId: string,
): Promise<ApiRunEvaluationResponse> {
  return apiRequest<ApiRunEvaluationResponse>(
    `/runs/${encodeURIComponent(runId)}/evaluation`,
  );
}
