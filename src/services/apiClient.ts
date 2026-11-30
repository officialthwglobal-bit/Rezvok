import type { ApiResponse } from '../../shared/contracts/api.ts';

/**
 * Frontend API transport boundary.
 * Keeps frontend modules independent of backend implementation details.
 *
 * When no backend base URL is configured, requests return a deterministic
 * SERVICE_UNCONFIGURED error instead of fabricating mock API data.
 */

export interface RezvokApiRequestOptions {
  readonly method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  readonly body?: unknown;
  readonly signal?: AbortSignal;
}

export interface RezvokApiClient {
  readonly isConfigured: boolean;
  request<T>(path: string, options?: RezvokApiRequestOptions): Promise<ApiResponse<T>>;
}

export function createRezvokApiClient(baseUrl: string | null): RezvokApiClient {
  const normalizedBaseUrl = baseUrl ? baseUrl.replace(/\/+$/, '') : null;

  return {
    isConfigured: normalizedBaseUrl !== null,

    async request<T>(path: string, options: RezvokApiRequestOptions = {}): Promise<ApiResponse<T>> {
      if (normalizedBaseUrl === null) {
        return {
          ok: false,
          error: {
            code: 'SERVICE_UNCONFIGURED',
            message: 'Rezvok backend API is not configured in this environment.',
          },
        };
      }

      const targetUrl = `${normalizedBaseUrl}${path.startsWith('/') ? path : `/${path}`}`;
      const response = await fetch(targetUrl, {
        method: options.method ?? 'GET',
        headers: {
          Accept: 'application/json',
          ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        },
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        signal: options.signal,
      });

      const payload = (await response.json()) as ApiResponse<T>;
      return payload;
    },
  };
}
