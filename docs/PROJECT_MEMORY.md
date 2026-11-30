# Rezvok Shopping Mall — Project Memory

> **Canonical Project Memory File.** Every development session must consult this document before making architectural decisions. Never silently overwrite confirmed decisions.

## 1. Project Identity
- **Name:** Rezvok Shopping Mall
- **Official Domain:** `https://rezvok.com`
- **Product Independence:** Rezvok is an independent product. It is **not** part of THW or Geromega.
- **Core Vision:** Browser-based 3D virtual shopping mall and real-world e-commerce marketplace.
- **Initial Release Priority:** Singleplayer first. Multiplayer is explicitly deferred and must not be implemented during initial phases.
- **Initial Marketplace Category:** Electronics (supporting both platform-owned stores and third-party merchant stores).

## 2. Three Connected Systems
All three systems share domain models, validation contracts, and a unified backend with server-side authentication and authorization:
1. **Rezvok World** — Browser-based 3D shopping experience (floors, commercial zones, storefronts, public areas, character exploration, real product browsing, shopping transactions).
2. **Rezvok Business Portal** — Dedicated merchant management system (stores, products, inventory, orders, staff, store decoration; unique Business Access Codes).
3. **Rezvok Admin Control Center** — Protected global platform administration system.

## 3. Confirmed Technology Decisions
- **Package Manager:** Bun `1.4.4` (`bun.lock` is the sole canonical lockfile; do not introduce `package-lock.json` or `yarn.lock`).
- **Repository Strategy:** Single repository with strict modular system boundaries (not a multi-app monorepo at this stage).
- **Frontend Stack:** React 19, TypeScript (strict mode), Vite, Tailwind CSS v4, Babylon.js (deferred to authorized 3D phase), Zustand (deferred), TanStack Query (deferred).
- **Target Backend Stack:** Cloudflare Workers, Hono, Zod, Cloudflare D1, Drizzle ORM, Cloudflare R2.
- **Hosting Targets:** Cloudflare Pages (frontend) + Cloudflare Workers (API).
- **Cost Discipline:** Prefer free tools and free tiers; never silently introduce paid services or recurring expenses.

## 4. Architectural Boundaries Established (Phase 0.2)
- `src/systems/world/` — Rezvok World frontend boundary.
- `src/systems/business-portal/` — Rezvok Business Portal frontend boundary.
- `src/systems/admin/` — Rezvok Admin Control Center frontend boundary.
- `src/config/` & `src/services/` — Frontend runtime configuration and backend-decoupled API transport interfaces.
- `shared/domain/`, `shared/validation/`, `shared/contracts/` — Runtime-agnostic types, validation contracts, and API schemas shared across frontend and backend (compiled under both frontend and Worker `tsconfig` with zero DOM/Node dependencies).
- `backend/` — Cloudflare Workers service interfaces, typed binding contracts (`D1`, `R2`, secrets/env), and `backend/migrations/` directory for future Drizzle ORM migrations.
- `tsconfig.json` (frontend + shared + tests) vs `tsconfig.worker.json` (backend + shared, ES2022 only, no DOM/Node globals) enforces compile-time isolation.
- `tests/` — Zero-dependency automated unit tests executed via `node:test` + `tsx`.

## 5. External Services & Honest Operational Status
- **Cloudflare Workers / Hono API:** Unconfigured (interface contracts only).
- **Cloudflare D1 / Drizzle ORM:** Unconfigured (no live database or tables provisioned).
- **Cloudflare R2:** Unconfigured (no buckets provisioned).
- **Authentication / Payments:** Not implemented. No mock or fabricated production records permitted.

## 6. Engineering & Governance Rules
- Build real, verifiable functionality; never fabricate production users, merchants, products, inventory, orders, or analytics.
- Clearly distinguish `test` data from `production` data via explicit `DataOrigin`.
- Never expose secrets in frontend code; enforce sensitive authorization server-side.
- Support desktop and Android browsers; design for 3D performance and memory discipline from the start.
- Strictly follow phase gating: never skip phases or start the next phase without explicit project owner approval.
- Never report untested functionality as PASS.

## 7. Phase Log
| Phase | Scope | Status | Notes |
| --- | --- | --- | --- |
| Phase 0.1 | Existing Project Inspection | Completed | Read-only environment, dependency, TS, Cloudflare, and Babylon.js audit delivered and approved. |
| Phase 0.2 | Engineering Foundation & Architectural Boundaries | Completed | Project identity, strict TS (frontend + worker boundary), Bun lockfile hygiene, modular system/shared/backend directories, docs, and unit test baseline verified. |
| Phase 1.1 | Official Website Entry & Navigation Foundation | Completed | Official Rezvok website entry (`/`), zero-dependency History API routing (`/`, `/world`, `/business`, `/admin`), text-only wordmark header, architectural visuals, responsive layout, and honest minimal system landing shells verified. |
| Phase 1.2 | Shared Design System & Production-Ready Navigation | Completed | Shared design tokens and reusable UI primitives (`src/design-system/`), 4 distinct visual contexts (`official`, `world`, `business`, `admin`), duplicate-history-free History API router with safe fallbacks, Cloudflare Pages SPA fallback (`public/_redirects`), image intrinsic sizing/priority, and expanded unit + browser verification. |
| Phase 1.3+ / Phase 2 | Pending Owner Authorization | Not Started | Must not begin until explicitly approved by project owner. |
