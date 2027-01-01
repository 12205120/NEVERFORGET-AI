import { apiRequest } from './client.ts';
import type {
  ApiModelConfiguration,
  ApiModelConfigurationCreate,
  ApiModelConfigurationUpdate,
  ApiPaginatedResponse,
} from './types.ts';

export interface ListModelConfigurationsParams {
  limit?: number;
  offset?: number;
  architecture?: string;
  framework?: string;
}

export function listModelConfigurations(
  params: ListModelConfigurationsParams = {},
): Promise<ApiPaginatedResponse<ApiModelConfiguration>> {
  return apiRequest<ApiPaginatedResponse<ApiModelConfiguration>>(
    '/model-configurations',
    {
      query: {
        limit: params.limit ?? 100,
        offset: params.offset ?? 0,
        architecture: params.architecture,
        framework: params.framework,
      },
    },
  );
}

export function getModelConfiguration(
  configurationId: string,
): Promise<ApiModelConfiguration> {
  return apiRequest<ApiModelConfiguration>(
    `/model-configurations/${encodeURIComponent(configurationId)}`,
  );
}

export function createModelConfiguration(
  payload: ApiModelConfigurationCreate,
): Promise<ApiModelConfiguration> {
  return apiRequest<ApiModelConfiguration>('/model-configurations', {
    method: 'POST',
    body: payload,
  });
}

export function updateModelConfiguration(
  configurationId: string,
  payload: ApiModelConfigurationUpdate,
): Promise<ApiModelConfiguration> {
  return apiRequest<ApiModelConfiguration>(
    `/model-configurations/${encodeURIComponent(configurationId)}`,
    {
      method: 'PATCH',
      body: payload,
    },
  );
}

export function deleteModelConfiguration(configurationId: string): Promise<void> {
  return apiRequest<void>(
    `/model-configurations/${encodeURIComponent(configurationId)}`,
    {
      method: 'DELETE',
    },
  );
}
