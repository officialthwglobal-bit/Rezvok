/**
 * Cloudflare Workers runtime binding contracts for the future Rezvok backend.
 *
 * IMPORTANT: No Cloudflare Workers, D1 databases, or R2 buckets are provisioned
 * in Phase 0.2. These structural interfaces preserve strict type isolation
 * without adding premature runtime packages.
 */

export type DeploymentEnvironment = 'development' | 'staging' | 'production';

export interface D1DatabaseBindingContract {
  prepare(query: string): unknown;
}

export interface R2BucketBindingContract {
  get(key: string): Promise<unknown>;
  put(key: string, value: ArrayBuffer | Uint8Array | string): Promise<unknown>;
  delete(key: string): Promise<void>;
}

export interface RezvokWorkerBindings {
  /** Cloudflare D1 primary relational database (Drizzle ORM target). */
  readonly DB?: D1DatabaseBindingContract;
  /** Cloudflare R2 bucket for 3D models, textures, and merchant product media. */
  readonly ASSETS_BUCKET?: R2BucketBindingContract;
  /** Deployment stage identifier. */
  readonly ENVIRONMENT?: DeploymentEnvironment;
  /** Server-side signing secret for sessions (never exposed to clients). */
  readonly SESSION_SECRET?: string;
  /** Comma-separated CORS origin allowlist. */
  readonly ALLOWED_ORIGINS?: string;
}

export interface BindingReadinessSummary {
  readonly d1Configured: boolean;
  readonly r2Configured: boolean;
  readonly authSecretConfigured: boolean;
  readonly allCoreBindingsReady: boolean;
}

export function inspectWorkerBindings(bindings: RezvokWorkerBindings): BindingReadinessSummary {
  const d1Configured = Boolean(bindings.DB);
  const r2Configured = Boolean(bindings.ASSETS_BUCKET);
  const authSecretConfigured =
    typeof bindings.SESSION_SECRET === 'string' && bindings.SESSION_SECRET.trim().length > 0;

  return {
    d1Configured,
    r2Configured,
    authSecretConfigured,
    allCoreBindingsReady: d1Configured && r2Configured && authSecretConfigured,
  };
}
