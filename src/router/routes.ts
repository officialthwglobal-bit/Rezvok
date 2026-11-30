/**
 * Canonical client-side route table, pure pathname matching, and
 * duplicate-history-free navigation resolution for Rezvok Shopping Mall.
 */

export type AppRoutePath = '/' | '/world' | '/business' | '/admin';
export type LegacyRoutePath = '/overview';
export type SupportedRoutePath = AppRoutePath | LegacyRoutePath;

export interface RouteDefinition {
  readonly path: SupportedRoutePath;
  readonly navLabel: string;
  readonly documentTitle: string;
}

export const APP_ROUTES: readonly RouteDefinition[] = [
  {
    path: '/',
    navLabel: 'Launcher',
    documentTitle: 'Rezvok Shopping Mall — Game Launcher',
  },
  {
    path: '/world',
    navLabel: 'World',
    documentTitle: 'Rezvok Mega Mall — Rezvok World',
  },
  {
    path: '/business',
    navLabel: 'Business Portal',
    documentTitle: 'Rezvok Business Portal — Rezvok Shopping Mall',
  },
  {
    path: '/admin',
    navLabel: 'Admin',
    documentTitle: 'Rezvok Admin Control Center — Rezvok Shopping Mall',
  },
] as const;

export const LEGACY_ROUTES: readonly RouteDefinition[] = [
  {
    path: '/overview',
    navLabel: 'Overview',
    documentTitle: 'Platform Overview — Rezvok Shopping Mall',
  },
] as const;

export function isExternalHref(rawTarget: string): boolean {
  const trimmed = rawTarget.trim().toLowerCase();
  return (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('tel:') ||
    trimmed.startsWith('//')
  );
}

export function normalizePathname(rawPath: string): string {
  const withoutHash = rawPath.split('#')[0] ?? '/';
  const withoutQuery = withoutHash.split('?')[0] ?? '/';
  const trimmed = withoutQuery.trim();

  if (trimmed.length === 0 || trimmed === '/') {
    return '/';
  }

  const withLeadingSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  const collapsed = withLeadingSlash.replace(/\/+/g, '/');
  return collapsed.length > 1 ? collapsed.replace(/\/+$/, '') : collapsed;
}

export function normalizeHash(rawHash: string | undefined): string {
  if (!rawHash) {
    return '';
  }
  const cleaned = rawHash.trim().replace(/^#+/, '');
  return cleaned.length > 0 ? `#${cleaned}` : '';
}

export function matchRoute(rawPath: string): RouteDefinition | null {
  const normalized = normalizePathname(rawPath);
  const matched =
    APP_ROUTES.find((route) => route.path === normalized) ??
    LEGACY_ROUTES.find((route) => route.path === normalized);
  return matched ?? null;
}

export interface RouterLocationState {
  readonly pathname: string;
  readonly hash: string;
}

export type NavigationAction =
  | {
      readonly kind: 'external';
      readonly href: string;
    }
  | {
      readonly kind: 'noop';
      readonly pathname: string;
      readonly hash: string;
    }
  | {
      readonly kind: 'push' | 'replace';
      readonly pathname: string;
      readonly hash: string;
      readonly url: string;
    };

/**
 * Resolves a navigation request cleanly and prevents duplicate history entries
 * when navigating to the already-active pathname + hash.
 */
export function resolveNavigationAction(
  current: RouterLocationState,
  rawTarget: string,
  options?: { readonly replace?: boolean },
): NavigationAction {
  const trimmed = rawTarget.trim();

  if (isExternalHref(trimmed)) {
    return { kind: 'external', href: trimmed };
  }

  const currentPathname = normalizePathname(current.pathname);
  const currentHash = normalizeHash(current.hash);

  if (trimmed.startsWith('#')) {
    const nextHash = normalizeHash(trimmed);
    if (nextHash === currentHash) {
      return { kind: 'noop', pathname: currentPathname, hash: currentHash };
    }
    return {
      kind: options?.replace ? 'replace' : 'push',
      pathname: currentPathname,
      hash: nextHash,
      url: `${currentPathname}${nextHash}`,
    };
  }

  const hashIndex = trimmed.indexOf('#');
  const rawPathPart = hashIndex >= 0 ? trimmed.slice(0, hashIndex) : trimmed;
  const rawHashPart = hashIndex >= 0 ? trimmed.slice(hashIndex) : '';

  const nextPathname = normalizePathname(rawPathPart);
  const nextHash = normalizeHash(rawHashPart);

  if (nextPathname === currentPathname && nextHash === currentHash) {
    return { kind: 'noop', pathname: currentPathname, hash: currentHash };
  }

  return {
    kind: options?.replace ? 'replace' : 'push',
    pathname: nextPathname,
    hash: nextHash,
    url: `${nextPathname}${nextHash}`,
  };
}
