import type { SystemSurface } from '../domain/entities.ts';

/**
 * Shared API envelope and route contract definitions between frontend systems
 * and the future Cloudflare Workers + Hono backend.
 *
 * No live endpoints are active in Phase 0.2.
 */

export const API_VERSION = 'v1' as const;

export const API_ENDPOINTS = {
  health: `/api/${API_VERSION}/health`,
  world: {
    mallLayout: `/api/${API_VERSION}/world/layout`,
    stores: `/api/${API_VERSION}/world/stores`,
    products: `/api/${API_VERSION}/world/products`,
  },
  businessPortal: {
    access: `/api/${API_VERSION}/portal/access`,
    stores: `/api/${API_VERSION}/portal/stores`,
    inventory: `/api/${API_VERSION}/portal/inventory`,
    orders: `/api/${API_VERSION}/portal/orders`,
  },
  admin: {
    overview: `/api/${API_VERSION}/admin/overview`,
    merchants: `/api/${API_VERSION}/admin/merchants`,
    stores: `/api/${API_VERSION}/admin/stores`,
  },
} as const;

export type ApiErrorCode =
  | 'SERVICE_UNCONFIGURED'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'INTERNAL_ERROR';

export interface ApiErrorPayload {
  readonly code: ApiErrorCode;
  readonly message: string;
  readonly details?: Readonly<Record<string, unknown>>;
}

export type ApiResponse<T> =
  | {
      readonly ok: true;
      readonly data: T;
      readonly requestId?: string;
    }
  | {
      readonly ok: false;
      readonly error: ApiErrorPayload;
      readonly requestId?: string;
    };

export interface ServiceHealthPayload {
  readonly service: 'rezvok-api';
  readonly version: string;
  readonly surfaceScope: readonly SystemSurface[];
  readonly bindingsConfigured: {
    readonly d1: boolean;
    readonly r2: boolean;
  };
}
