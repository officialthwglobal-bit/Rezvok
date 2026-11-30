import { loadFrontendConfig } from '@/config/env.ts';
import { NavLink, PageContainer } from '@/design-system/index.ts';
import { Link } from '@/router/Link.tsx';

const FRONTEND_CONFIG = loadFrontendConfig();

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--color-line)] bg-[var(--color-surface)]">
      <PageContainer className="py-12">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link
              to="/"
              className="font-display text-base font-bold tracking-[0.14em] text-[var(--color-ink)] uppercase"
            >
              REZVOK
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[var(--color-ink-muted)]">
              Rezvok Shopping Mall is an independent browser-based 3D virtual shopping mall and
              electronics e-commerce platform.
            </p>
            <p className="mt-4 text-xs text-[var(--color-ink-muted)]">
              Official domain · {FRONTEND_CONFIG.officialDomain.replace('https://', '')}
            </p>
          </div>

          <div className="md:col-span-4">
            <h2 className="text-xs font-semibold tracking-wider text-[var(--color-ink)] uppercase">
              Platform Entry Points
            </h2>
            <ul className="mt-4 space-y-2.5">
              <li>
                <NavLink to="/" variant="footer">
                  Overview
                </NavLink>
              </li>
              <li>
                <NavLink to="/world" variant="footer">
                  Rezvok World
                </NavLink>
              </li>
              <li>
                <NavLink to="/business" variant="footer">
                  Rezvok Business Portal
                </NavLink>
              </li>
              <li>
                <NavLink to="/admin" variant="footer">
                  Rezvok Admin Control Center
                </NavLink>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h2 className="text-xs font-semibold tracking-wider text-[var(--color-ink)] uppercase">
              Build Notice
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[var(--color-ink-muted)]">
              Website entry, shared design system, and navigation foundation. 3D mall scenes,
              merchant tools, authentication, and live checkout are not yet active.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-[var(--color-line)] pt-6 text-xs text-[var(--color-ink-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>Rezvok Shopping Mall · Independent product</p>
          <p>Singleplayer release track · Initial category: Electronics</p>
        </div>
      </PageContainer>
    </footer>
  );
}
