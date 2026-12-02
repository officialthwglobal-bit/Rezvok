/**
 * GLB & Texture Asset Management Foundation (Phase R2).
 *
 * Provides:
 * - Strict URL / origin / extension allowlist validation (security gate for future R2 CDN assets).
 * - Device-aware triangle, material, texture resolution, and file-size budget validation.
 * - Deterministic LRU AssetCacheManager with explicit GPU disposal on eviction.
 * - Typed GlbAssetLoader interface ready for future Cloudflare R2 + glTF/GLB assets
 *   without fabricating downloads or adding unused dependencies in Phase R2.
 */

import type { DisposableHandle } from './types.ts';

export type AssetKind = 'glb-model' | 'texture-ktx2' | 'texture-webp' | 'texture-png';

export interface AssetUrlValidationResult {
  readonly valid: boolean;
  readonly reason?: string;
}

const ALLOWED_EXTENSIONS: Readonly<Record<AssetKind, readonly string[]>> = {
  'glb-model': ['.glb', '.gltf'],
  'texture-ktx2': ['.ktx2'],
  'texture-webp': ['.webp'],
  'texture-png': ['.png'],
};

const DEFAULT_ALLOWED_ORIGINS: readonly string[] = [
  'https://rezvok.com',
  'https://assets.rezvok.com',
];

const RELATIVE_VALIDATION_ORIGIN = 'https://rezvok-relative.invalid';
const CONTROL_CHAR_PATTERN = /[\u0000-\u001f\u007f]/;
const ENCODED_TRAVERSAL_OR_SEPARATOR_PATTERN = /%(?:2e|2f|5c)/i;
const SAFE_RELATIVE_PREFIXES: readonly string[] = ['/assets/', '/models/', '/textures/'];

/**
 * Enforces strict URL, protocol, origin, normalized-pathname, and file-extension
 * allowlisting on relative and external GLB/texture asset URLs to prevent
 * path traversal, query/fragment spoofing, and untrusted asset injection.
 */
export function validateAssetUrl(
  rawUrl: string,
  kind: AssetKind,
  allowedOrigins: readonly string[] = DEFAULT_ALLOWED_ORIGINS,
): AssetUrlValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, reason: 'Asset URL must not be empty.' };
  }

  if (CONTROL_CHAR_PATTERN.test(trimmed)) {
    return { valid: false, reason: 'Asset URL contains disallowed control characters.' };
  }

  if (/^(javascript|data|blob|vbscript|file):/i.test(trimmed)) {
    return { valid: false, reason: 'Disallowed URI scheme in asset URL.' };
  }

  if (trimmed.includes('\\')) {
    return { valid: false, reason: 'Backslashes are not permitted in asset URLs.' };
  }

  if (ENCODED_TRAVERSAL_OR_SEPARATOR_PATTERN.test(trimmed)) {
    return {
      valid: false,
      reason: 'Encoded dot segments or path separators (%2e, %2f, %5c) are not permitted in asset URLs.',
    };
  }

  let parsed: URL;
  const isRelative = trimmed.startsWith('/');

  if (isRelative) {
    if (trimmed.startsWith('//')) {
      return { valid: false, reason: 'Protocol-relative URLs are not permitted.' };
    }
    if (trimmed.includes('..') || trimmed.includes('/./') || trimmed.endsWith('/.')) {
      return { valid: false, reason: 'Dot-segment traversal is not permitted in relative asset paths.' };
    }

    try {
      parsed = new URL(trimmed, RELATIVE_VALIDATION_ORIGIN);
    } catch {
      return { valid: false, reason: 'Malformed relative asset path.' };
    }

    if (parsed.origin !== RELATIVE_VALIDATION_ORIGIN) {
      return { valid: false, reason: 'Relative asset path must not alter URL origin.' };
    }

    if (parsed.search.length > 0 || parsed.hash.length > 0 || trimmed.includes('?') || trimmed.includes('#')) {
      return {
        valid: false,
        reason: 'Query strings and URL fragments are not permitted in relative asset paths.',
      };
    }

    if (parsed.pathname !== trimmed) {
      return {
        valid: false,
        reason: 'Relative asset path must already be normalized without dot segments or redundant encoding.',
      };
    }

    const matchesAllowedPrefix = SAFE_RELATIVE_PREFIXES.some((prefix) =>
      parsed.pathname.startsWith(prefix),
    );
    if (!matchesAllowedPrefix) {
      return {
        valid: false,
        reason: `Relative asset path must start with an approved prefix (${SAFE_RELATIVE_PREFIXES.join(', ')}).`,
      };
    }
  } else {
    try {
      parsed = new URL(trimmed);
    } catch {
      return { valid: false, reason: 'Malformed asset URL.' };
    }

    if (parsed.protocol !== 'https:') {
      return { valid: false, reason: 'External asset URLs must use HTTPS.' };
    }

    if (!allowedOrigins.includes(parsed.origin)) {
      return {
        valid: false,
        reason: `Asset origin "${parsed.origin}" is not in the Rezvok allowlist.`,
      };
    }

    if (parsed.search.length > 0 || parsed.hash.length > 0 || trimmed.includes('?') || trimmed.includes('#')) {
      return {
        valid: false,
        reason: 'Query strings and URL fragments are not permitted in versioned asset URLs.',
      };
    }

    if (trimmed.includes('..')) {
      return { valid: false, reason: 'Dot-segment traversal is not permitted in external asset URLs.' };
    }
  }

  let decodedPathname: string;
  try {
    decodedPathname = decodeURIComponent(parsed.pathname);
  } catch {
    return { valid: false, reason: 'Asset URL contains malformed percent-encoding.' };
  }

  if (
    decodedPathname.includes('..') ||
    decodedPathname.includes('\\') ||
    decodedPathname.includes('//')
  ) {
    return { valid: false, reason: 'Decoded asset path contains disallowed traversal or separator sequences.' };
  }

  const lowerPath = parsed.pathname.toLowerCase();
  const validExt = ALLOWED_EXTENSIONS[kind].some((ext) => lowerPath.endsWith(ext));
  if (!validExt) {
    return {
      valid: false,
      reason: `Asset path "${parsed.pathname}" does not match allowed extensions (${ALLOWED_EXTENSIONS[kind].join(', ')}).`,
    };
  }

  return { valid: true };
}

export interface AssetBudgetProfile {
  readonly profileName: 'desktop-standard' | 'android-mobile';
  readonly maxGlbFileBytes: number;
  readonly maxTrianglesPerAsset: number;
  readonly maxMaterialsPerAsset: number;
  readonly maxTextureDimensionPx: number;
  readonly maxTotalTextureCacheBytes: number;
}

export const DESKTOP_ASSET_BUDGET: AssetBudgetProfile = {
  profileName: 'desktop-standard',
  maxGlbFileBytes: 12 * 1024 * 1024, // 12 MB
  maxTrianglesPerAsset: 60_000,
  maxMaterialsPerAsset: 12,
  maxTextureDimensionPx: 2048,
  maxTotalTextureCacheBytes: 192 * 1024 * 1024, // 192 MB
};

export const ANDROID_ASSET_BUDGET: AssetBudgetProfile = {
  profileName: 'android-mobile',
  maxGlbFileBytes: 6 * 1024 * 1024, // 6 MB
  maxTrianglesPerAsset: 28_000,
  maxMaterialsPerAsset: 6,
  maxTextureDimensionPx: 1024,
  maxTotalTextureCacheBytes: 96 * 1024 * 1024, // 96 MB
};

export interface AssetDescriptorMetadata {
  readonly assetKey: string;
  readonly url: string;
  readonly kind: AssetKind;
  readonly fileBytes: number;
  readonly triangleCount?: number;
  readonly materialCount?: number;
  readonly maxTextureDimensionPx?: number;
}

export interface AssetBudgetValidationResult {
  readonly valid: boolean;
  readonly violations: readonly string[];
}

export function validateAssetAgainstBudget(
  asset: AssetDescriptorMetadata,
  budget: AssetBudgetProfile,
  allowedOrigins: readonly string[] = DEFAULT_ALLOWED_ORIGINS,
): AssetBudgetValidationResult {
  const violations: string[] = [];

  const urlCheck = validateAssetUrl(asset.url, asset.kind, allowedOrigins);
  if (!urlCheck.valid && urlCheck.reason) {
    violations.push(urlCheck.reason);
  }

  if (asset.fileBytes <= 0 || asset.fileBytes > budget.maxGlbFileBytes) {
    violations.push(
      `File size ${asset.fileBytes} bytes exceeds ${budget.profileName} limit (${budget.maxGlbFileBytes} bytes).`,
    );
  }

  if (
    typeof asset.triangleCount === 'number' &&
    asset.triangleCount > budget.maxTrianglesPerAsset
  ) {
    violations.push(
      `Triangle count ${asset.triangleCount} exceeds ${budget.profileName} limit (${budget.maxTrianglesPerAsset}).`,
    );
  }

  if (
    typeof asset.materialCount === 'number' &&
    asset.materialCount > budget.maxMaterialsPerAsset
  ) {
    violations.push(
      `Material count ${asset.materialCount} exceeds ${budget.profileName} limit (${budget.maxMaterialsPerAsset}).`,
    );
  }

  if (
    typeof asset.maxTextureDimensionPx === 'number' &&
    asset.maxTextureDimensionPx > budget.maxTextureDimensionPx
  ) {
    violations.push(
      `Texture dimension ${asset.maxTextureDimensionPx}px exceeds ${budget.profileName} limit (${budget.maxTextureDimensionPx}px).`,
    );
  }

  return {
    valid: violations.length === 0,
    violations,
  };
}

interface CachedAssetEntry<T extends DisposableHandle> {
  readonly key: string;
  readonly kind: AssetKind;
  readonly bytes: number;
  readonly value: T;
  refCount: number;
  lastTouchedSeq: number;
}

export interface AssetCacheSnapshot {
  readonly entryCount: number;
  readonly totalBytes: number;
  readonly maxBytes: number;
  readonly evictionCount: number;
}

/**
 * Deterministic LRU GPU Asset Cache (textures & GLB containers).
 * Never evicts entries with active `refCount > 0`; automatically calls `.dispose()`
 * on evicted unreferenced resources when byte capacity is exceeded.
 */
export class AssetCacheManager<T extends DisposableHandle = DisposableHandle> {
  private readonly entries = new Map<string, CachedAssetEntry<T>>();
  private readonly maxBytes: number;
  private totalBytes = 0;
  private touchSeq = 1;
  private evictionCount = 0;

  constructor(maxBytes: number = DESKTOP_ASSET_BUDGET.maxTotalTextureCacheBytes) {
    this.maxBytes = Math.max(1, Math.round(maxBytes));
  }

  public set(key: string, kind: AssetKind, bytes: number, value: T, initialRefs = 1): void {
    const existing = this.entries.get(key);
    if (existing) {
      this.totalBytes -= existing.bytes;
      existing.value.dispose();
      this.entries.delete(key);
    }

    const safeBytes = Math.max(0, Math.round(bytes));
    this.entries.set(key, {
      key,
      kind,
      bytes: safeBytes,
      value,
      refCount: Math.max(0, initialRefs),
      lastTouchedSeq: this.touchSeq++,
    });
    this.totalBytes += safeBytes;
    this.evictIfNeeded(key);
  }

  public acquire(key: string): T | undefined {
    const entry = this.entries.get(key);
    if (!entry) {
      return undefined;
    }
    entry.refCount += 1;
    entry.lastTouchedSeq = this.touchSeq++;
    return entry.value;
  }

  public release(key: string): void {
    const entry = this.entries.get(key);
    if (!entry) {
      return;
    }
    entry.refCount = Math.max(0, entry.refCount - 1);
    entry.lastTouchedSeq = this.touchSeq++;
    this.evictIfNeeded();
  }

  public has(key: string): boolean {
    return this.entries.has(key);
  }

  public disposeAll(): number {
    let disposed = 0;
    for (const entry of this.entries.values()) {
      entry.value.dispose();
      disposed += 1;
    }
    this.entries.clear();
    this.totalBytes = 0;
    return disposed;
  }

  public getSnapshot(): AssetCacheSnapshot {
    return {
      entryCount: this.entries.size,
      totalBytes: this.totalBytes,
      maxBytes: this.maxBytes,
      evictionCount: this.evictionCount,
    };
  }

  private evictIfNeeded(protectedKey?: string): void {
    if (this.totalBytes <= this.maxBytes) {
      return;
    }

    const evictable = Array.from(this.entries.values())
      .filter((entry) => entry.refCount === 0 && entry.key !== protectedKey)
      .sort((a, b) => a.lastTouchedSeq - b.lastTouchedSeq);

    for (const candidate of evictable) {
      if (this.totalBytes <= this.maxBytes) {
        break;
      }
      candidate.value.dispose();
      this.entries.delete(candidate.key);
      this.totalBytes -= candidate.bytes;
      this.evictionCount += 1;
    }
  }
}

/**
 * Honest GLB loader interface boundary. External R2 GLB fetching is not yet
 * provisioned in Phase R2; attempting to fetch an unconfigured external GLB
 * returns a structured unavailable error rather than fabricating load success.
 */
export interface GlbAssetLoader {
  readonly isExternalCdnConfigured: boolean;
  loadGlb: (descriptor: AssetDescriptorMetadata) => Promise<DisposableHandle>;
}

export function createUnconfiguredGlbLoader(): GlbAssetLoader {
  return {
    isExternalCdnConfigured: false,
    async loadGlb(descriptor: AssetDescriptorMetadata): Promise<DisposableHandle> {
      const check = validateAssetUrl(descriptor.url, 'glb-model');
      if (!check.valid) {
        throw new Error(`Invalid GLB asset URL for "${descriptor.assetKey}": ${check.reason}`);
      }
      throw new Error(
        `GLB asset loading for "${descriptor.assetKey}" is not yet configured (Cloudflare R2 storage and glTF loaders are deferred to Phases R5/R7).`,
      );
    },
  };
}
