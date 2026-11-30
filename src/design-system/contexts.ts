import type { AppRoutePath } from '../router/routes.ts';

/**
 * Distinct visual and structural identity descriptors for the four Rezvok contexts:
 * 1. Rezvok Official Website (/)
 * 2. Rezvok World (/world)
 * 3. Rezvok Business Portal (/business)
 * 4. Rezvok Admin Control Center (/admin)
 */

export type RezvokContextId = 'official' | 'world' | 'business' | 'admin';

export interface RezvokContextTheme {
  readonly id: RezvokContextId;
  readonly route: AppRoutePath;
  readonly label: string;
  readonly shortLabel: string;
  readonly accessLevel: string;
  readonly isDarkSurface: boolean;
  readonly accentClass: string;
  readonly accentBorderClass: string;
  readonly stageSurfaceClass: string;
  readonly stageTextClass: string;
  readonly stageMutedTextClass: string;
  readonly primaryCtaLabel: string;
  readonly primaryCtaRoute: AppRoutePath;
}

export const REZVOK_CONTEXT_THEMES: Readonly<Record<RezvokContextId, RezvokContextTheme>> = {
  official: {
    id: 'official',
    route: '/',
    label: 'Rezvok Official Website',
    shortLabel: 'Official',
    accessLevel: 'Public storefront & platform overview',
    isDarkSurface: false,
    accentClass: 'text-[var(--color-accent)]',
    accentBorderClass: 'border-[var(--color-line)]',
    stageSurfaceClass: 'bg-[var(--color-surface)]',
    stageTextClass: 'text-[var(--color-ink)]',
    stageMutedTextClass: 'text-[var(--color-ink-muted)]',
    primaryCtaLabel: 'Open World',
    primaryCtaRoute: '/world',
  },
  world: {
    id: 'world',
    route: '/world',
    label: 'Rezvok World',
    shortLabel: 'World',
    accessLevel: 'Player-facing 3D mall entry context',
    isDarkSurface: true,
    accentClass: 'text-[var(--color-world-accent)]',
    accentBorderClass: 'border-[var(--color-world-line)]',
    stageSurfaceClass: 'bg-[var(--color-world-surface)]',
    stageTextClass: 'text-[var(--color-world-ink)]',
    stageMutedTextClass: 'text-[var(--color-world-ink-muted)]',
    primaryCtaLabel: 'Platform Overview',
    primaryCtaRoute: '/',
  },
  business: {
    id: 'business',
    route: '/business',
    label: 'Rezvok Business Portal',
    shortLabel: 'Business Portal',
    accessLevel: 'Merchant-facing operations context · Business Access Code required in later phase',
    isDarkSurface: false,
    accentClass: 'text-[var(--color-business-accent)]',
    accentBorderClass: 'border-[var(--color-business-line)]',
    stageSurfaceClass: 'bg-[var(--color-business-surface)]',
    stageTextClass: 'text-[var(--color-ink)]',
    stageMutedTextClass: 'text-[var(--color-ink-muted)]',
    primaryCtaLabel: 'Open World',
    primaryCtaRoute: '/world',
  },
  admin: {
    id: 'admin',
    route: '/admin',
    label: 'Rezvok Admin Control Center',
    shortLabel: 'Admin Control Center',
    accessLevel: 'Restricted platform governance context · Server-enforced RBAC in later phase',
    isDarkSurface: false,
    accentClass: 'text-[var(--color-admin-accent)]',
    accentBorderClass: 'border-[var(--color-admin-line)]',
    stageSurfaceClass: 'bg-[var(--color-admin-surface)]',
    stageTextClass: 'text-[var(--color-ink)]',
    stageMutedTextClass: 'text-[var(--color-ink-muted)]',
    primaryCtaLabel: 'Platform Overview',
    primaryCtaRoute: '/',
  },
};

export function resolveContextIdFromPath(pathname: string): RezvokContextId {
  switch (pathname) {
    case '/world':
      return 'world';
    case '/business':
      return 'business';
    case '/admin':
      return 'admin';
    default:
      return 'official';
  }
}

export function getContextTheme(contextId: RezvokContextId): RezvokContextTheme {
  return REZVOK_CONTEXT_THEMES[contextId];
}
