/**
 * Public frontend runtime configuration reader.
 * Strictly limited to safe browser-visible VITE_* variables—never reads secrets.
 */

export type FrontendRuntimeEnv = 'development' | 'staging' | 'production';

export interface RezvokFrontendConfig {
  readonly appName: string;
  readonly officialDomain: string;
  readonly apiBaseUrl: string | null;
  readonly runtimeEnv: FrontendRuntimeEnv;
}

export interface RawFrontendEnvSource {
  readonly VITE_REZVOK_API_BASE_URL?: string;
  readonly VITE_REZVOK_ENV?: string;
}

function normalizeBaseUrl(rawValue: string | undefined): string | null {
  if (!rawValue) {
    return null;
  }

  const trimmed = rawValue.trim();
  if (trimmed.length === 0) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.toString().replace(/\/+$/, '');
  } catch {
    return null;
  }
}

function normalizeRuntimeEnv(rawValue: string | undefined): FrontendRuntimeEnv {
  if (rawValue === 'production' || rawValue === 'staging' || rawValue === 'development') {
    return rawValue;
  }
  return 'development';
}

export function resolveFrontendConfig(source: RawFrontendEnvSource): RezvokFrontendConfig {
  return {
    appName: 'Rezvok Shopping Mall',
    officialDomain: 'https://rezvok.com',
    apiBaseUrl: normalizeBaseUrl(source.VITE_REZVOK_API_BASE_URL),
    runtimeEnv: normalizeRuntimeEnv(source.VITE_REZVOK_ENV),
  };
}

export function loadFrontendConfig(): RezvokFrontendConfig {
  const viteEnv = (import.meta.env ?? {}) as RawFrontendEnvSource;
  return resolveFrontendConfig(viteEnv);
}
