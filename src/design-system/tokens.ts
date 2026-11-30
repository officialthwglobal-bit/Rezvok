/**
 * Shared TypeScript design tokens and responsive layout constants
 * for Rezvok Shopping Mall across all four platform contexts.
 */

export const REZVOK_BREAKPOINTS = {
  mobile: 390,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  desktopBaseline: 1440,
} as const;

export const REZVOK_SPACING = {
  containerMax: 'max-w-6xl',
  containerNarrow: 'max-w-4xl',
  sectionPaddingY: 'py-12 sm:py-16 lg:py-20',
  containerPaddingX: 'px-4 sm:px-6 lg:px-8',
} as const;

export const REZVOK_FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]';

export const REZVOK_INTERACTION_TRANSITION = 'transition-colors duration-150';

export function cn(...classes: ReadonlyArray<string | false | null | undefined>): string {
  return classes.filter((item): item is string => typeof item === 'string' && item.length > 0).join(' ');
}
