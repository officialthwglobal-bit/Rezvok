# Rezvok Shopping Mall — Architectural Boundaries

## 1. Repository Layout
Single repository organized by strict domain and runtime boundaries:

- `src/` — Browser frontend (React + Vite + Tailwind CSS).
  - `src/design-system/` — Shared design tokens, 4-context identity themes (`official`, `world`, `business`, `admin`), and reusable UI primitives (buttons, nav links, cards, containers, headings, status indicators, state views, form controls).
  - `src/router/` — Zero-dependency History API router with duplicate-history protection and external-URL guards.
  - `src/systems/world/` — Rezvok World surface boundary.
  - `src/systems/business-portal/` — Rezvok Business Portal surface boundary.
  - `src/systems/admin/` — Rezvok Admin Control Center surface boundary.
  - `src/config/` — Typed public browser runtime configuration (`VITE_*`).
  - `src/services/` — Frontend API transport abstraction (decoupled from backend implementation).
- `public/_redirects` — Cloudflare Pages SPA fallback (`/* /index.html 200`) copied into `dist/_redirects` at build time.
- `shared/` — Runtime-neutral domain types, validation contracts, and API contracts. Must remain free of DOM, React, Node.js, and Cloudflare-specific runtime imports.
- `backend/` — Cloudflare Workers target architecture boundary.
  - `backend/bindings.ts` — Typed Cloudflare Worker binding contract.
  - `backend/interfaces/` — Repository, storage, and auth service contracts.
  - `backend/migrations/` — Reserved for Drizzle ORM D1 SQL migrations.
- `tests/` — Deterministic unit tests (`node:test` via `tsx`).
- `docs/` — Canonical project memory and architectural records.

## 2. TypeScript Boundary Enforcement
- `tsconfig.json` checks `src/`, `shared/`, `tests/`, and `vite.config.ts` with `strict: true` and path aliases `@/* -> ./src/*` and `@shared/* -> ./shared/*`.
- `tsconfig.worker.json` checks `backend/` and `shared/` with `strict: true`, `lib: ["ES2022"]`, and `types: []` so Worker and shared code cannot accidentally import browser DOM or Node-only globals.

## 3. Target Cloudflare Bindings (Unconfigured)
None of the resources below are provisioned yet. They are documented here as the Phase 1+ contract:

| Binding Name | Cloudflare Service | Purpose | Current Status |
| --- | --- | --- | --- |
| `DB` | Cloudflare D1 | Relational marketplace, merchant, inventory, order, and mall layout storage (via Drizzle ORM). | Unconfigured |
| `ASSETS_BUCKET` | Cloudflare R2 | 3D models (glTF/GLB), textures, product images, and store media assets. | Unconfigured |
| `ENVIRONMENT` | Worker Var | Runtime environment identifier (`development` \| `staging` \| `production`). | Unconfigured |
| `SESSION_SECRET` | Worker Secret | Server-side signing secret for authenticated sessions (never exposed to frontend). | Unconfigured |
| `ALLOWED_ORIGINS` | Worker Var | Explicit CORS origin allowlist (`https://rezvok.com` and approved preview origins). | Unconfigured |

## 4. Dependency Notes
- Build plugins (`vite`, `@vitejs/plugin-react`, `@tailwindcss/vite`) live in `devDependencies`.
- Legacy `autoprefixer` (unused with Tailwind CSS v4) has been removed.
- Google AI Studio template packages (`@google/genai`, `lucide-react`, `motion`, `express`, `dotenv`) remain untouched until later phases confirm removal or integration.
- Babylon.js, Zustand, TanStack Query, Hono, Zod, and Drizzle ORM are intentionally deferred until authorized phases.
