import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import {
  cn,
  getContextTheme,
  LinkButton,
  NavLink,
  PageContainer,
  resolveContextIdFromPath,
  REZVOK_FOCUS_RING,
  REZVOK_INTERACTION_TRANSITION,
} from '@/design-system/index.ts';
import { Link } from '@/router/Link.tsx';
import { APP_ROUTES } from '@/router/routes.ts';
import { useRouter } from '@/router/RouterProvider.tsx';

export function SiteHeader() {
  const { pathname } = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const contextTheme = getContextTheme(resolveContextIdFromPath(pathname));
  const isWorldContext = contextTheme.isDarkSurface;

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen]);

  return (
    <header
      className={cn(
        'sticky top-0 z-30 border-b backdrop-blur-sm',
        isWorldContext
          ? 'border-[var(--color-world-line)] bg-[var(--color-world-surface)]/95'
          : 'border-[var(--color-line)] bg-[var(--color-surface)]/95',
      )}
    >
      <PageContainer className="flex h-16 items-center justify-between gap-8">
        {/* Zone 1: Clean text-only Rezvok wordmark */}
        <Link
          to="/"
          className={cn(
            'font-display text-lg font-bold tracking-[0.14em] uppercase whitespace-nowrap shrink-0',
            REZVOK_FOCUS_RING,
            isWorldContext ? 'text-[var(--color-world-ink)]' : 'text-[var(--color-ink)]',
          )}
        >
          REZVOK
        </Link>

        {/* Zone 2: Single-line primary navigation */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {APP_ROUTES.map((route) => (
            <NavLink key={route.path} to={route.path} variant="header" inverted={isWorldContext}>
              {route.navLabel}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Single primary action (desktop) + mobile menu toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden md:flex">
            <LinkButton
              to={contextTheme.primaryCtaRoute}
              variant={isWorldContext ? 'inverse' : 'primary'}
              size="sm"
            >
              {contextTheme.primaryCtaLabel}
            </LinkButton>
          </div>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMobileMenuOpen((open) => !open)}
            className={cn(
              'inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] border md:hidden',
              REZVOK_INTERACTION_TRANSITION,
              REZVOK_FOCUS_RING,
              isWorldContext
                ? 'border-[var(--color-world-line)] text-[var(--color-world-ink)] hover:bg-[var(--color-world-surface-elevated)]'
                : 'border-[var(--color-line)] text-[var(--color-ink)] hover:bg-stone-100',
            )}
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </PageContainer>

      {/* Responsive mobile navigation drawer */}
      {mobileMenuOpen ? (
        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className={cn(
            'border-t px-4 py-4 md:hidden',
            isWorldContext
              ? 'border-[var(--color-world-line)] bg-[var(--color-world-surface)]'
              : 'border-[var(--color-line)] bg-[var(--color-surface)]',
          )}
        >
          <div className="flex flex-col gap-1">
            {APP_ROUTES.map((route) => (
              <NavLink
                key={route.path}
                to={route.path}
                variant="mobile"
                inverted={isWorldContext}
                trailingMeta={route.path}
                onClick={() => setMobileMenuOpen(false)}
              >
                {route.navLabel}
              </NavLink>
            ))}
          </div>
        </nav>
      ) : null}
    </header>
  );
}
