import type { ApiErrorResponse } from './types.ts';

const DEFAULT_API_BASE_URL = 'http://127.0.0.1:8000/api/v1';
const DEFAULT_TIMEOUT_MS = 10_000;

export function getApiBaseUrl(): string {
  const fromVite =
    typeof import.meta !== 'undefined' && import.meta.env
      ? import.meta.env.VITE_API_BASE_URL
      : undefined;
  const raw = (fromVite || DEFAULT_API_BASE_URL).trim();
  return raw.replace(/\/+$/, '');
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly detail: string;
  readonly isNetworkError: boolean;
  readonly isTimeout: boolean;

  constructor(
    message: string,
    options: {
      status?: number;
      detail?: string;
      isNetworkError?: boolean;
      isTimeout?: boolean;
    } = {},
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = options.status ?? 0;
    this.detail = options.detail ?? message;
    this.isNetworkError = options.isNetworkError ?? false;
    this.isTimeout = options.isTimeout ?? false;
  }
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  timeoutMs?: number;
  query?: Record<string, string | number | undefined | null>;
}

function buildUrl(
  path: string,
  query?: Record<string, string | number | undefined | null>,
): string {
  const base = getApiBaseUrl();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${base}${normalizedPath}`);
  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    });
  }
  return url.toString();
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { body, timeoutMs = DEFAULT_TIMEOUT_MS, query, headers, ...rest } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const isFormData =
    typeof FormData !== 'undefined' && body instanceof FormData;

  const requestHeaders = new Headers(headers);
  requestHeaders.set('Accept', 'application/json');
  // Never manually set Content-Type for FormData so the browser generates the multipart boundary.
  if (body !== undefined && !isFormData) {
    requestHeaders.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      ...rest,
      headers: requestHeaders,
      body:
        body === undefined
          ? undefined
          : isFormData
            ? body
            : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timer);
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiClientError(
        'Request timed out while contacting the backend API.',
        { isTimeout: true, isNetworkError: true },
      );
    }
    throw new ApiClientError(
      'Unable to reach the backend API. Confirm FastAPI is running at the configured URL.',
      { isNetworkError: true },
    );
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');
  const parsedBody = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    const apiErr = parsedBody as Partial<ApiErrorResponse> | null;
    const detail =
      typeof apiErr?.detail === 'string' && apiErr.detail.trim()
        ? apiErr.detail
        : `Request failed with HTTP ${response.status}.`;
    throw new ApiClientError(detail, { status: response.status, detail });
  }

  return parsedBody as T;
}
