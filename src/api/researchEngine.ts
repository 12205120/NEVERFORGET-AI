import { apiRequest } from './client.ts';
import type {
  ApiAlgorithmMetadata,
  ApiBenchmarkProtocol,
  ApiResearchCapabilities,
  ApiResearchConfigValidationRequest,
  ApiResearchConfigValidationResponse,
} from './types.ts';

export function listResearchProtocols(): Promise<ApiBenchmarkProtocol[]> {
  return apiRequest<ApiBenchmarkProtocol[]>('/research/protocols');
}

export function listResearchAlgorithms(): Promise<ApiAlgorithmMetadata[]> {
  return apiRequest<ApiAlgorithmMetadata[]>('/research/algorithms');
}

export function getResearchCapabilities(): Promise<ApiResearchCapabilities> {
  return apiRequest<ApiResearchCapabilities>('/research/capabilities');
}

export function validateResearchConfig(
  payload: ApiResearchConfigValidationRequest,
): Promise<ApiResearchConfigValidationResponse> {
  return apiRequest<ApiResearchConfigValidationResponse>(
    '/research/configs/validate',
    {
      method: 'POST',
      body: payload,
    },
  );
}
