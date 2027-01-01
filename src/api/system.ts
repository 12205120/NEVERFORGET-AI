import { apiRequest } from './client.ts';
import type {
  ApiHardwareInfoResponse,
  ApiHealthResponse,
  ApiRegisteredModelSpec,
  ApiSystemInfoResponse,
} from './types.ts';

export function getHealth(): Promise<ApiHealthResponse> {
  return apiRequest<ApiHealthResponse>('/health');
}

export function getSystemInfo(): Promise<ApiSystemInfoResponse> {
  return apiRequest<ApiSystemInfoResponse>('/system/info');
}

export function getSystemHardware(): Promise<ApiHardwareInfoResponse> {
  return apiRequest<ApiHardwareInfoResponse>('/system/hardware');
}

export function listRegisteredMlModels(): Promise<ApiRegisteredModelSpec[]> {
  return apiRequest<ApiRegisteredModelSpec[]>('/system/ml-models');
}
