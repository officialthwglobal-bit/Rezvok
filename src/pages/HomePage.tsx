import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { ArchitecturalImage } from '@/components/ui/ArchitecturalImage.tsx';
import {
  Card,
  LinkButton,
  PageContainer,
  SectionHeading,
  StatusIndicator,
} from '@/design-system/index.ts';
import { Link } from '@/router/Link.tsx';
import { ADMIN_SYSTEM_BOUNDARY } from '@/systems/admin/index.ts';
import { BUSINESS_PORTAL_SYSTEM_BOUNDARY } from '@/systems/business-portal/index.ts';
import { WORLD_SYSTEM_BOUNDARY } from '@/systems/world/index.ts';

const MALL_ATRIUM_IMAGE = '/src/assets/images/rezvok_mall_atrium_1796047395460.jpg';
const ELECTRONICS_GALLERY_IMAGE = '/src/assets/images/rezvok_electronics_gallery_1796047396294.jpg';

const PLATFORM_PILLARS = [
  {
    index: '01',
    title: 'Singleplayer-First Exploration',
    description:
      'Designed around multi-floor architectural promenades, commercial zones, and interactive storefronts running smoothly on desktop and Android browsers.',
    stage: 'Architecture ready · 3D scene scheduled for later phase',
  },
  {
    index: '02',
    title: 'Real Electronics Commerce',
    description:
      'Built to host both platform-owned flagships and third-party merchant stores selling real electronics rather than static virtual props.',
    stage: 'Domain contracts defined · Live catalog not yet active',
  },
  {
    index: '03',
    title: 'Unified Backend & Access Control',
    description:
      'Shoppers, merchants with Business Access Codes, and platform administrators operate on one shared architecture with server-enforced authorization.',
    stage: 'Backend interfaces defined · External services unconfigured',
  },
] as const;

export function HomePage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-[var(--color-line)] bg-[var(--color-surface)]">
        <PageContainer className="py-12 sm:py-16 lg:py-20">
          <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col justify-between lg:col-span-5">
              <div>
                <p className="text-xs font-medium text-[var(--color-ink-muted)]">
                  rezvok.com · Browser-based 3D mall &amp; electronics marketplace
                </p>

                <h1 className="mt-5 font-display text-[clamp(2.1rem,3.2vw,2.95rem)] font-semibold leading-[1.1] tracking-tight text-[var(--color-ink)] [text-wrap:balance]">
                  A virtual shopping mall built for real commerce.
                </h1>

                <p className="mt-5 text-base leading-relaxed text-[var(--color-ink-muted)]">
                  Rezvok Shopping Mall brings multi-floor 3D spatial exploration together with real
                  merchant-operated electronics stores, backed by dedicated tools for merchants and
                  platform governance.
                </p>
              </div>

              <div className="mt-8 pt-6">
                <div className="flex flex-wrap items-center gap-4">
                  <LinkButton to="/world" variant="primary" size="lg">
                    <span>Open Rezvok World</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </LinkButton>

                  <Link
                    to="#systems"
                    className="inline-flex min-h-11 items-center px-2 py-2 text-sm font-medium text-[var(--color-ink)] underline decoration-stone-300 underline-offset-4 whitespace-nowrap transition-colors duration-150 hover:decoration-[var(--color-ink)]"
                  >
                    Explore platform systems
                  </Link>
                </div>

                <StatusIndicator
                  className="mt-6"
                  label="Current stage"
                  detail="Official website entry, shared design system & route foundation"
                  tone="neutral"
                />
              </div>
            </div>

            <div className="lg:col-span-7">
              <ArchitecturalImage
                src={MALL_ATRIUM_IMAGE}
                alt="Architectural visualization of the multi-level Rezvok Shopping Mall sunlit glass atrium and electronics storefronts"
                width={1376}
                height={768}
                priority
                aspectClassName="aspect-video lg:aspect-auto lg:h-full lg:min-h-[420px]"
                className="border border-[var(--color-line)]"
                fallbackLabel="Rezvok Shopping Mall Atrium"
              />
            </div>
          </div>
        </PageContainer>
      </section>

      {/* Three Connected Systems */}
      <section id="systems" aria-labelledby="systems-heading">
        <PageContainer className="py-16 sm:py-20">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <SectionHeading
              id="systems-heading"
              eyebrow="Three connected systems"
              title="One platform, three dedicated entry points."
            />
            <p className="max-w-md text-sm leading-relaxed text-[var(--color-ink-muted)]">
              Each system opens on its own route with a distinct context and is being delivered in
              controlled phases. Current destinations display minimal shells until their underlying
              services are authorized.
            </p>
          </div>

          {/* 01. Featured System: Rezvok World */}
          <Card
            as="article"
            padded={false}
            className="mt-10 grid items-stretch overflow-hidden lg:grid-cols-12"
          >
            <div className="lg:col-span-6">
              <ArchitecturalImage
                src={ELECTRONICS_GALLERY_IMAGE}
                alt="Architectural preview of a contemporary electronics gallery storefront inside Rezvok World"
                width={1200}
                height={896}
                aspectClassName="aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[340px]"
                fallbackLabel="Rezvok World Electronics Gallery"
              />
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-6 lg:p-10">
              <div>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--color-ink-muted)]">
                  <span className="font-mono text-[var(--color-ink)]">01</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{WORLD_SYSTEM_BOUNDARY.routeBase}</span>
                  <span aria-hidden="true">·</span>
                  <StatusIndicator
                    label="Player context"
                    detail={WORLD_SYSTEM_BOUNDARY.developmentStatus}
                    tone="info"
                  />
                </div>

                <h3 className="mt-4 font-display text-2xl font-semibold tracking-tight text-[var(--color-ink)]">
                  {WORLD_SYSTEM_BOUNDARY.name}
                </h3>

                <p className="mt-3 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                  {WORLD_SYSTEM_BOUNDARY.scopeSummary}
                </p>

                <ul className="mt-6 space-y-2.5 border-t border-[var(--color-line)] pt-5 text-sm text-[var(--color-ink)]">
                  {WORLD_SYSTEM_BOUNDARY.plannedCapabilities.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span
                        className="mt-2 h-1.5 w-1.5 shrink-0 bg-[var(--color-ink)]"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 pt-2">
                <Link
                  to={WORLD_SYSTEM_BOUNDARY.routeBase}
                  className="group inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--color-ink)] transition-colors duration-150 hover:text-[var(--color-accent)]"
                >
                  <span>Open Rezvok World entry</span>
                  <ArrowUpRight
                    className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>
          </Card>

          {/* 02 & 03. Merchant & Admin Systems */}
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {[
              {
                num: '02',
                boundary: BUSINESS_PORTAL_SYSTEM_BOUNDARY,
                contextLabel: 'Merchant context',
                tone: 'success' as const,
                cta: 'Open Business Portal entry',
              },
              {
                num: '03',
                boundary: ADMIN_SYSTEM_BOUNDARY,
                contextLabel: 'Restricted governance',
                tone: 'danger' as const,
                cta: 'Open Admin Control Center entry',
              },
            ].map(({ num, boundary, contextLabel, tone, cta }) => (
              <Card as="article" key={boundary.id} className="flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--color-ink-muted)]">
                    <span className="font-mono text-[var(--color-ink)]">{num}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{boundary.routeBase}</span>
                    <span aria-hidden="true">·</span>
                    <StatusIndicator
                      label={contextLabel}
                      detail={boundary.developmentStatus}
                      tone={tone}
                    />
                  </div>

                  <h3 className="mt-4 font-display text-xl font-semibold tracking-tight text-[var(--color-ink)]">
                    {boundary.name}
                  </h3>

                  <p className="mt-1 text-xs font-medium text-[var(--color-ink-muted)]">
                    {boundary.audience}
                  </p>

                  <p className="mt-4 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                    {boundary.scopeSummary}
                  </p>

                  <ul className="mt-5 space-y-2 border-t border-[var(--color-line)] pt-5 text-sm text-[var(--color-ink)]">
                    {boundary.plannedCapabilities.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <span
                          className="mt-2 h-1.5 w-1.5 shrink-0 bg-stone-500"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 pt-2">
                  <Link
                    to={boundary.routeBase}
                    className="group inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--color-ink)] transition-colors duration-150 hover:text-[var(--color-accent)]"
                  >
                    <span>{cta}</span>
                    <ArrowUpRight
                      className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </PageContainer>
      </section>

      {/* Platform Direction & Honest Status */}
      <section
        aria-labelledby="direction-heading"
        className="border-t border-[var(--color-line)] bg-[var(--color-surface)]"
      >
        <PageContainer className="py-16 sm:py-20">
          <SectionHeading
            id="direction-heading"
            eyebrow="Product direction"
            title="Built progressively for real stores and verifiable functionality."
            className="max-w-xl"
          />

          <div className="mt-10 grid gap-8 border-t border-[var(--color-line)] pt-10 md:grid-cols-3">
            {PLATFORM_PILLARS.map((pillar) => (
              <div key={pillar.index} className="flex flex-col justify-between gap-5">
                <div>
                  <p className="font-mono text-xs text-[var(--color-ink-muted)]">{pillar.index}</p>
                  <h3 className="mt-3 font-display text-base font-semibold text-[var(--color-ink)]">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                    {pillar.description}
                  </p>
                </div>
                <p className="text-xs text-[var(--color-ink-muted)]">{pillar.stage}</p>
              </div>
            ))}
          </div>
        </PageContainer>
      </section>
    </div>
  );
}
