import type { ReactNode } from 'react';
import { Link } from '../../router/Link.tsx';
import { useRouter } from '../../router/RouterProvider.tsx';
import { cn, REZVOK_FOCUS_RING, REZVOK_INTERACTION_TRANSITION } from '../tokens.ts';

export interface NavLinkProps {
  readonly to: string;
  readonly children: ReactNode;
  readonly variant?: 'header' | 'mobile' | 'footer';
  readonly inverted?: boolean;
  readonly trailingMeta?: string;
  readonly className?: string;
  readonly onClick?: () => void;
}

export function NavLink({
  to,
  children,
  variant = 'header',
  inverted = false,
  trailingMeta,
  className,
  onClick,
}: NavLinkProps) {
  const { pathname } = useRouter();
  const isActive = pathname === to;

  if (variant === 'mobile') {
    return (
      <Link
        to={to}
        onClick={onClick}
        aria-current={isActive ? 'page' : undefined}
        className={cn(
          'flex min-h-11 items-center justify-between rounded-[var(--radius-control)] px-3 text-sm font-medium',
          REZVOK_INTERACTION_TRANSITION,
          REZVOK_FOCUS_RING,
          inverted
            ? isActive
              ? 'bg-[var(--color-world-surface-elevated)] text-[var(--color-world-ink)]'
              : 'text-[var(--color-world-ink-muted)] hover:bg-[var(--color-world-surface-elevated)] hover:text-[var(--color-world-ink)]'
            : isActive
              ? 'bg-stone-100 text-[var(--color-ink)]'
              : 'text-[var(--color-ink-muted)] hover:bg-stone-50 hover:text-[var(--color-ink)]',
          className,
        )}
      >
        <span>{children}</span>
        {trailingMeta ? (
          <span
            className={cn(
              'font-mono text-xs',
              inverted ? 'text-[var(--color-world-ink-muted)]' : 'text-[var(--color-ink-muted)]',
            )}
          >
            {trailingMeta}
          </span>
        ) : null}
      </Link>
    );
  }

  if (variant === 'footer') {
    return (
      <Link
        to={to}
        onClick={onClick}
        aria-current={isActive ? 'page' : undefined}
        className={cn(
          'text-sm whitespace-nowrap',
          REZVOK_INTERACTION_TRANSITION,
          REZVOK_FOCUS_RING,
          isActive
            ? 'font-medium text-[var(--color-ink)] underline decoration-stone-400 underline-offset-4'
            : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]',
          className,
        )}
      >
        {children}
      </Link>
    );
  }

  return (
    <Link
      to={to}
      onClick={onClick}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        'relative py-1 text-sm font-medium whitespace-nowrap shrink-0',
        REZVOK_INTERACTION_TRANSITION,
        REZVOK_FOCUS_RING,
        inverted
          ? isActive
            ? 'text-[var(--color-world-ink)] after:absolute after:inset-x-0 after:-bottom-[21px] after:h-[2px] after:bg-[var(--color-world-accent)]'
            : 'text-[var(--color-world-ink-muted)] hover:text-[var(--color-world-ink)]'
          : isActive
            ? 'text-[var(--color-ink)] after:absolute after:inset-x-0 after:-bottom-[21px] after:h-[2px] after:bg-[var(--color-ink)]'
            : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]',
        className,
      )}
    >
      {children}
    </Link>
  );
}
