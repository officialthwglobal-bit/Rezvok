import type { ReactNode } from 'react';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import {
  Card,
  cn,
  EmptyState,
  getContextTheme,
  PageContainer,
  StatusIndicator,
  type RezvokContextId,
  type StatusTone,
} from '@/design-system/index.ts';
import { Link } from '@/router/Link.tsx';
import { REZVOK_SYSTEM_BOUNDARIES } from '@/systems/registry.ts';
import type { SystemBoundaryDescriptor } from '@/systems/world/index.ts';

export interface SystemReadinessItem {
  readonly label: string;
  readonly value: string;
}

export interface SystemEntryShellProps {
  readonly contextId: Exclude<RezvokContextId, 'official'>;
  readonly boundary: SystemBoundaryDescriptor;
  readonly contextTagline: string;
  readonly statusTone: StatusTone;
  readonly notYetActiveNotice: string;
  readonly primaryStage?: ReactNode;
  readonly structurePreviewTitle?: string;
  readonly structurePreviewDescription?: string;
  readonly readinessItems: readonly SystemReadinessItem[];
  readonly deferredModules: readonly string[];
}

export function SystemEntryShell({
  contextId,
  boundary,
  contextTagline,
  statusTone,
  notYetActiveNotice,
  primaryStage,
  structurePreviewTitle,
  structurePreviewDescription,
  readinessItems,
  deferredModules,
}: SystemEntryShellProps) {
  const theme = getContextTheme(contextId);
  const isDark = theme.isDarkSurface;
  const otherSystems = REZVOK_SYSTEM_BOUNDARIES.filter((item) => item.id !== boundary.id);

  return (
    <div className={cn(isDark ? 'bg-[#0b0e14] text-[var(--color-world-ink)]' : 'bg-[var(--color-canvas)]')}>
      {/* Distinct System Identity Header Band */}
      <section
        className={cn(
          'border-b',
          theme.stageSurfaceClass,
          theme.accentBorderClass,
        )}
      >
        <PageContainer className="py-10 sm:py-14">
          <Link
            to="/"
            className={cn(
              'inline-flex min-h-11 items-center gap-2 text-sm font-medium transition-colors duration-150',
              isDark
                ? 'text-[var(--color-world-ink-muted)] hover:text-[var(--color-world-ink)]'
                : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]',
            )}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Rezvok Overview</span>
          </Link>

          <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                <span className={cn('font-semibold', theme.accentClass)}>{contextTagline}</span>
                <span
                  aria-hidden="true"
                  className={isDark ? 'text-[var(--color-world-ink-muted)]' : 'text-stone-400'}
                >
                  ·
                </span>
                <span className={cn('font-mono', theme.stageTextClass)}>{boundary.routeBase}</span>
                <span
                  aria-hidden="true"
                  className={isDark ? 'text-[var(--color-world-ink-muted)]' : 'text-stone-400'}
                >
                  ·
                </span>
                <span className={theme.stageMutedTextClass}>{boundary.audience}</span>
              </div>

              <h1
                className={cn(
                  'mt-4 font-display text-3xl font-semibold tracking-tight [text-wrap:balance] sm:text-4xl',
                  theme.stageTextClass,
                )}
              >
                {boundary.name}
              </h1>

              <p
                className={cn(
                  'mt-4 max-w-2xl text-base leading-relaxed',
                  theme.stageMutedTextClass,
                )}
              >
                {boundary.scopeSummary}
              </p>
            </div>

            <div className="shrink-0">
              <StatusIndicator
                label={theme.shortLabel}
                detail={boundary.developmentStatus}
                tone={statusTone}
                inverted={isDark}
              />
            </div>
          </div>
        </PageContainer>
      </section>

      {/* Structured System Preparation Surface */}
      <PageContainer className="py-10 sm:py-14">
        {primaryStage ? <div className="mb-8">{primaryStage}</div> : null}

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <Card as="section" surface={isDark ? 'world' : 'default'}>
              <h2
                className={cn(
                  'font-display text-base font-semibold',
                  isDark ? 'text-[var(--color-world-ink)]' : 'text-[var(--color-ink)]',
                )}
              >
                Current Development Status
              </h2>
              <p
                className={cn(
                  'mt-2.5 text-sm leading-relaxed',
                  isDark ? 'text-[var(--color-world-ink-muted)]' : 'text-[var(--color-ink-muted)]',
                )}
              >
                {notYetActiveNotice}
              </p>

              <div
                className={cn(
                  'mt-8 grid gap-8 border-t pt-8 md:grid-cols-2',
                  isDark ? 'border-[var(--color-world-line)]' : 'border-[var(--color-line)]',
                )}
              >
                <div>
                  <h3
                    className={cn(
                      'font-display text-sm font-semibold',
                      isDark ? 'text-[var(--color-world-ink)]' : 'text-[var(--color-ink)]',
                    )}
                  >
                    Planned System Scope
                  </h3>
                  <ul
                    className={cn(
                      'mt-4 space-y-3 text-sm',
                      isDark ? 'text-[var(--color-world-ink-muted)]' : 'text-[var(--color-ink-muted)]',
                    )}
                  >
                    {boundary.plannedCapabilities.map((item) => (
                      <li key={item} className="flex items-start gap-3">
                        <span
                          className={cn(
                            'mt-2 h-1.5 w-1.5 shrink-0',
                            isDark ? 'bg-[var(--color-world-accent)]' : 'bg-[var(--color-ink)]',
                          )}
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3
                    className={cn(
                      'font-display text-sm font-semibold',
                      isDark ? 'text-[var(--color-world-ink)]' : 'text-[var(--color-ink)]',
                    )}
                  >
                    Not Yet Implemented
                  </h3>
                  <ul
                    className={cn(
                      'mt-4 space-y-3 text-sm',
                      isDark ? 'text-[var(--color-world-ink-muted)]' : 'text-[var(--color-ink-muted)]',
                    )}
                  >
                    {deferredModules.map((item) => (
                      <li key={item} className="flex items-start gap-3">
                        <span
                          className={cn(
                            'mt-2 h-1.5 w-1.5 shrink-0',
                            isDark ? 'bg-slate-500' : 'bg-stone-400',
                          )}
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Card>

            {structurePreviewTitle && structurePreviewDescription ? (
              <EmptyState
                title={structurePreviewTitle}
                description={structurePreviewDescription}
                inverted={isDark}
              />
            ) : null}
          </div>

          <aside aria-label="System Context Summary" className="lg:col-span-4">
            <Card surface={isDark ? 'world' : contextId}>
              <h2
                className={cn(
                  'font-display text-sm font-semibold',
                  isDark ? 'text-[var(--color-world-ink)]' : 'text-[var(--color-ink)]',
                )}
              >
                Context Specification
              </h2>
              <dl
                className={cn(
                  'mt-5 divide-y text-sm',
                  isDark ? 'divide-[var(--color-world-line)]' : 'divide-[var(--color-line)]',
                )}
              >
                {readinessItems.map((item) => (
                  <div key={item.label} className="py-3 first:pt-0 last:pb-0">
                    <dt
                      className={cn(
                        'text-xs font-medium',
                        isDark ? 'text-[var(--color-world-ink-muted)]' : 'text-[var(--color-ink-muted)]',
                      )}
                    >
                      {item.label}
                    </dt>
                    <dd
                      className={cn(
                        'mt-1 font-medium',
                        isDark ? 'text-[var(--color-world-ink)]' : 'text-[var(--color-ink)]',
                      )}
                    >
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </Card>
          </aside>
        </div>

        {/* Navigation Between All System Entries */}
        <section aria-label="Other Rezvok Systems" className="mt-10">
          <h2
            className={cn(
              'font-display text-sm font-semibold',
              isDark ? 'text-[var(--color-world-ink)]' : 'text-[var(--color-ink)]',
            )}
          >
            Other Platform Entry Points
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {otherSystems.map((system) => (
              <Link
                key={system.id}
                to={system.routeBase}
                className={cn(
                  'group flex items-start justify-between gap-4 rounded-[var(--radius-card)] border p-5 transition-colors duration-150',
                  isDark
                    ? 'border-[var(--color-world-line)] bg-[var(--color-world-surface)] hover:border-slate-500'
                    : 'border-[var(--color-line)] bg-[var(--color-surface)] hover:border-[var(--color-line-strong)]',
                )}
              >
                <div>
                  <p
                    className={cn(
                      'text-xs',
                      isDark ? 'text-[var(--color-world-ink-muted)]' : 'text-[var(--color-ink-muted)]',
                    )}
                  >
                    <span className="font-mono">{system.routeBase}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{system.developmentStatus}</span>
                  </p>
                  <p
                    className={cn(
                      'mt-1.5 font-display text-base font-semibold',
                      isDark ? 'text-[var(--color-world-ink)]' : 'text-[var(--color-ink)]',
                    )}
                  >
                    {system.name}
                  </p>
                  <p
                    className={cn(
                      'mt-1 text-sm',
                      isDark ? 'text-[var(--color-world-ink-muted)]' : 'text-[var(--color-ink-muted)]',
                    )}
                  >
                    {system.audience}
                  </p>
                </div>
                <ArrowUpRight
                  className={cn(
                    'h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5',
                    isDark
                      ? 'text-[var(--color-world-ink-muted)] group-hover:text-[var(--color-world-ink)]'
                      : 'text-[var(--color-ink-muted)] group-hover:text-[var(--color-ink)]',
                  )}
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </section>
      </PageContainer>
    </div>
  );
}
