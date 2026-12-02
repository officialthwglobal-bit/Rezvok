# Rezvok Shopping Mall — Architecture Rebaseline (Product Specification v2.0)

> **Baseline:** Product Specification v2.0 (`rezvok.com`) · **Phase:** R0 Rebaseline
> **Status Note:** This document defines the architectural boundaries and transition plan from the accepted Phase 0.1–2.3 foundation to the approved v2.0 Mega Mall platform. All Cloudflare services listed below remain **unconfigured and unprovisioned** until explicitly provisioned and verified in later authorized phases.

---

## 1. Platform Architecture: Four Separated Systems

Rezvok Shopping Mall separates customer-facing 3D gameplay, third-party merchant operations, global platform governance, and authoritative backend commerce into four clear architectural boundaries within a single modular repository:

```
┌────────────────────────────────────────────────────────────────────────────┐
│                         REZVOK SHOPPING MALL (rezvok.com)                  │
├─────────────────────────────┬──────────────────────┬───────────────────────┤
│ 1. Game Launcher &          │ 2. Business Portal   │ 3. Admin Control      │
│    Customer World           │    (/business)       │    Center (/admin)    │
│    (/ , /world)             │                      │                       │
│  - Minecraft-inspired UI    │  - Merchant signup   │  - Merchant/store     │
│  - Singleplayer selection   │  - Verification      │    approvals          │
│  - Settings & Profile/Skin  │  - Store designer    │  - Product moderation │
│  - Babylon.js 3D Mega Mall  │  - Products/stock    │  - Orders & payments  │
│  - Guest exploration + cart │  - Orders/analytics  │  - World/platform cfg │
│  - Future multi-instance    │  - Strict tenant     │  - Audit logs & RBAC  │
│    multiplayer entry        │    isolation         │                       │
└──────────────┬──────────────┴──────────┬───────────┴──────────┬────────────┘
               │                         │                      │
               └─────────────────────────┼──────────────────────┘
                                         ▼
┌────────────────────────────────────────────────────────────────────────────┐
│              4. Shared Marketplace & Backend Services                      │
│  shared/ (Runtime-neutral domain types, Zod schemas, API contracts)        │
│  backend/ (Cloudflare Workers + Hono + Zod + D1/Drizzle + R2 + Queues)     │
│  - Authoritative pricing, inventory, carts, orders, commissions, refunds   │
│  - Server-side AuthN/AuthZ (Guest vs Shopper vs Merchant vs Admin)         │
│  - Future Multiplayer Instance Coordinator (isolated world state / shared  │
│    authoritative marketplace state)                                        │
└────────────────────────────────────────────────────────────────────────────┘
```

### Surface Boundaries
1. **Game Launcher / Customer World (`src/systems/world/`, transitioning `/` & `/world` in R1):**
   - Public entry point becomes a Modern Minecraft-inspired Game Launcher (Singleplayer, Multiplayer, Player Profile / Skin, Settings, Google Account / Sign In).
   - Launches into the Babylon.js 3D Mega Mall (`Rezvok Mega Mall` singleplayer world first; multi-instance selection in R11).
   - Code-split so 3D engine assets load strictly on demand (never blocking launcher startup or portal routes).
2. **Rezvok Business Portal (`src/systems/business-portal/`, `/business`):**
   - Dedicated third-party merchant workspace. Zero platform-owned store paths under v2.0.
   - Strict server-enforced tenant isolation: merchants can only read/write their own business profile, stores, designs, products, inventory, promotions, and orders.
3. **Rezvok Admin Control Center (`src/systems/admin/`, `/admin`):**
   - Protected global administration interface with independent route guard and **mandatory server-side RBAC** (frontend route gating is UX only, never a security boundary).
   - Covers merchant approval, store approval, product moderation, user/order/payment monitoring, reports/complaints, platform/world configuration, security controls, and immutable audit logs.
4. **Shared Marketplace & Backend Services (`shared/` & `backend/`):**
   - Single authoritative source of truth for store records, product catalogues, stock reservations, pricing, carts, orders, commission calculations, refunds, shipping status, and world/zone metadata.

---

## 2. Transition Plan: Existing Foundation (Phases 0.1–2.3) → v2.0 Target

Existing accepted code is **preserved and selectively evolved**, not discarded:

| Existing Module / Artifact | Accepted Phase | v2.0 Transition Path |
| --- | --- | --- |
| Bun `1.4.4` + `bun.lock` + strict dual `tsconfig` | Phase 0.2 | **Keep as-is.** Exclusive package manager and compile-time isolation boundary. |
| `src/design-system/` + `src/router/` + `public/_redirects` | Phases 1.1–1.2 | **Reuse & extend.** Preserve `business` and `admin` visual contexts; introduce Game Launcher UI shell on `/` in **R1** while preserving portal links and SPA fallback. |
| `src/pages/HomePage.tsx` & `SiteFooter.tsx` | Phases 1.1–1.2 | **Transition in R1.** Replaced/refactored from traditional corporate homepage to Game Launcher entry while retaining clean access to Business Portal and Admin routes. |
| `src/systems/world/engine/` (`WorldEngine`, `WorldCanvas`, DPR, StrictMode disposal) | Phase 2.1 | **Keep & extend.** Extend in R1/R2 to accept user graphics settings (quality, render scale, render distance) and lifecycle hooks for zone streaming. |
| `src/systems/world/environment/` (Entrance, Main Lobby, 25 PBR materials, DynamicTextures) | Phase 2.2 | **Evaluate & evolve in R2–R3.** Reuse PBR material architecture, procedural texture patterns, and lighting/shadow discipline when constructing the Sunway-inspired Mega Mall arrival plaza and Grand Atrium. |
| `src/systems/world/environment/floors/` (`FloorConfig`, `MallFloor`, `MallCorridor`, `EscalatorStructure`, `ElevatorStructure`) | Phase 2.3 | **Reuse pattern; replace provisional dimensions in R2/R4.** Existing measurements remain `isProvisional: true, ownerApproved: false` until owner approves Mega Mall dimensions. Instanced escalator treads and config-driven floor definitions directly inform the 8-floor + B1 modular builder. |
| `shared/domain/entities.ts` | Phase 0.2 | **Rebaseline in R2 / R7 / R8.** Remove v1.0 `PlatformOwned` store type, expand beyond electronics-only categories, support multi-floor zones, and add Guest, Commission, and WorldInstance schemas. |
| `backend/bindings.ts` & `backend/interfaces/` | Phase 0.2 | **Extend in R7–R11.** Add Cloudflare Queues binding contract where async jobs require queueing; implement concrete Hono/Zod/D1/Drizzle/R2 adapters only when Cloudflare is provisioned. |

---

## 3. Repository Layout & TypeScript Boundary Enforcement

Current repository layout (updated through Phase R4):
- `src/` — Browser frontend (React `19.0.1`, TypeScript `7.0.2`, Vite `8.4.0`, Tailwind CSS `4.3.3`, Zustand `5.1.0`).
  - `src/design-system/` — Design tokens, identity contexts, reusable UI primitives.
  - `src/router/` — Zero-dependency History API router with duplicate-history & external-URL guards (`/`, `/world`, `/business`, `/admin`, `/overview`).
  - `src/systems/launcher/` — Phase R1 Modern Minecraft-inspired Game Launcher on `/`.
  - `src/systems/world/` — Customer 3D World boundary (`engine/`, `environment/`, `environment/floors/`, `architecture/`, `gameplay/`, `masterplan/`, `streaming/`, `components/`, `React.lazy` split; `38` registered public chunk adapters across `B1–L8` with `9` restricted BOH chunks honestly `planned-unimplemented`).
  - `src/systems/business-portal/` — Merchant Portal boundary.
  - `src/systems/admin/` — Admin Control Center boundary.
  - `src/config/` & `src/services/` — Public `VITE_*` config and backend-decoupled API client abstraction.
- `public/_redirects` — Cloudflare Pages SPA fallback (`/* /index.html 200`).
- `shared/` — Runtime-neutral domain entities (`entities.ts`, `worldMasterplan.ts`), validation contracts, API contracts (zero DOM, React, Node, or Cloudflare runtime imports).
- `backend/` — Cloudflare Workers contracts (`bindings.ts`, `interfaces/`, `migrations/`).
- `tests/` — Deterministic unit tests (`node:test` via `tsx`).
- `docs/` — Canonical `PROJECT_MEMORY.md`, `ARCHITECTURE.md`, and `ENGINEERING_BLUEPRINT_R0_R13.md`.

### Compile-Time Isolation
- `tsconfig.json` validates `src/`, `shared/`, `tests/`, and `vite.config.ts` (`strict: true`, aliases `@/*` and `@shared/*`).
- `tsconfig.worker.json` validates `backend/` and `shared/` (`strict: true`, `lib: ["ES2022"]`, `types: []`), guaranteeing zero accidental browser DOM or Node.js imports in Worker or shared code.

---

## 4. Proposed Technical Stack & Cloudflare Readiness

| Layer | Technology | Current Operational Status |
| --- | --- | --- |
| Package Management | Bun `1.4.4` (`bun.lock`) | **Active & Verified** |
| Frontend UI | React 19, TypeScript, Vite, Tailwind CSS v4 | **Active & Verified** |
| Frontend State | Zustand (`^5.1.0`, installed via Bun in R1) | **Active & Verified** |
| 3D Rendering | Babylon.js (`@babylonjs/core@^9.38.0`, tree-shakeable subpath imports) | **Active & Verified (WebGL2 via SwiftShader)** |
| Frontend Hosting | Cloudflare Pages | **Unconfigured / Not Provisioned** |
| Backend Runtime & API | Cloudflare Workers + Hono + Zod | **Unconfigured / Not Provisioned** (interfaces only) |
| Primary Database | Cloudflare D1 + Drizzle ORM | **Unconfigured / Not Provisioned** |
| Binary / Media Storage | Cloudflare R2 (GLB models, textures, product & store media) | **Unconfigured / Not Provisioned** |
| Async Job Processing | Cloudflare Queues (where required: order events, media pipelines, payouts) | **Unconfigured / Not Provisioned** |

### Target Cloudflare Worker Bindings (Planned Contract — Unprovisioned)

| Binding Name | Cloudflare Service | Purpose | Status |
| --- | --- | --- | --- |
| `DB` | Cloudflare D1 | Relational storage for users, merchants, stores, products, inventory, carts, orders, commissions, audit logs, and world metadata (Drizzle ORM). | Unconfigured |
| `ASSETS_BUCKET` | Cloudflare R2 | Streaming GLB chunks, compressed textures, player skins, store assets, and verified product images. | Unconfigured |
| `JOBS_QUEUE` *(planned)* | Cloudflare Queues | Asynchronous non-blocking workflows (moderation jobs, asset validation, webhook/order notifications, settlement tasks) where required. | Unconfigured (not yet in `backend/bindings.ts`) |
| `ENVIRONMENT` | Worker Var | Runtime stage (`development` \| `staging` \| `production`). | Unconfigured |
| `SESSION_SECRET` | Worker Secret | Server-side session/token signing secret (never exposed to frontend). | Unconfigured |
| `ALLOWED_ORIGINS` | Worker Var | Explicit CORS allowlist (`https://rezvok.com` and approved preview origins). | Unconfigured |

---

## 5. 3D Mega Mall Architecture (8 Retail Floors + B1)

Scaling from the Phase 2.3 prototype (single lobby + 1 provisional upper floor, `526` meshes, loaded eagerly) to a single integrated **8-retail-floor (`L1–L8`) + underground (`B1`) Mega Mall** makes monolithic scene loading unviable on browser and Android memory budgets.

**Core Rule:** The entire Mega Mall must **never** be loaded into CPU/GPU memory at once.

### Required 3D Architectural Subsystems (Phases R2–R6)
1. **Shared World Coordinate System & Spatial Registry (`R2`):**
   - Single authoritative metric coordinate frame (`1 unit = 1 meter`, right-handed/Babylon left-handed Y-up convention documented and tested identically across floor builders, navigation, store anchors, and future multiplayer sync).
   - Canonical floor elevation table (`B1`, `L1`–`L8`) and multi-floor zone bounding volumes (`Grand Arrival District`, `Central Grand Atrium`, `Retail Wing A`, `Retail Wing B`, `Dining District`, `Entertainment District`, `Community District`, `Services District`, `Back-of-House & Logistics`). Exact dimensions remain `OPEN DECISION`.
2. **Zone-Based World Streaming (`R2`, `R4`, `R5`):**
   - Hierarchical spatial partitioning: **Persistent Core Shell** (central atrium framing, major vertical cores, sky/distant exterior silhouette) + **Streamed Floor/Zone Chunks** (corridor segments, wing interiors, store shells, merchant store interiors).
   - Asynchronous load/unload controller keyed to player position, active floor, and user `Render Distance` setting, with hysteresis buffers to prevent thrashing across zone boundaries.
3. **Level of Detail (`LOD`), Occlusion Culling & Instancing (`R2`–`R5`):**
   - Multi-tier LODs for architectural modules, storefront facades, signage, and furniture/props (high detail near player → simplified proxy across atrium → culled beyond threshold).
   - Zone/portal visibility & frustum/occlusion culling so closed wings and distant floors do not issue draw calls.
   - Aggressive `InstancedMesh` / thin-instancing reuse (continuing Phase 2.3's instanced escalator tread pattern) and shared PBR material atlases to control draw calls and shader permutations.
4. **GLB & Texture Asset Management (`R2`, `R5`, `R7`):**
   - Standardized glTF/GLB pipeline (compressed textures/KTX2 or WebP where supported, strict triangle/texture/material budgets per store tier: small, medium, large, flagship, anchor, F&B, entertainment).
   - Assets fetched via versioned immutable URLs from Cloudflare R2 once provisioned, with strict client LRU cache ceilings and explicit validation before merchant asset publication.
5. **Interaction & Save Systems (`R6`):**
   - Unified raycast/proximity interaction manager for doors, escalators, elevators, mall directories, storefronts, and product displays.
   - Versioned player state persistence (position/floor, settings, character profile/skin, guest/account cart link) with clear separation between local guest persistence and account-synced backend storage.
6. **Memory & GPU Resource Disposal (`R2`–`R6`):**
   - Every streamed chunk tracks owned meshes, instances, materials, textures, animation groups, and physics/collision colliders in an explicit disposal manifest.
   - Unloading a zone or exiting `/world` must deterministically release GPU buffers and textures (verified via memory/resource-count assertions across repeated load/unload cycles).

### Platform Targets & Control Architecture
- **Desktop Browsers:** WASD movement + mouse camera control; performance target **60 FPS** *(target only — unverified on hardware)*.
- **Android Browsers:** Virtual touch joystick + touch camera drag; performance target **30 FPS** *(target only — unverified; real-device testing required before claiming compliance)*.
- **Adaptive Graphics Settings (`R1`–`R6`):** Graphics quality presets, render distance, resolution/render scale, audio volume, camera sensitivity, control options, language, and fullscreen toggle.

---

## 6. Security, Access Control & Multiplayer Topology

### Guest Exploration vs. Authenticated Checkout
- **Guests:** Unauthenticated visitors have full read access to public mall zones, public stores, and public product metadata, plus guest shopping-cart creation.
- **Checkout Authentication Gate:** Checkout, order creation, payment submission, order tracking, and account profile management require verified authentication (including Google Sign-In once implemented).
- **Authoritative Server Validation:** The frontend never supplies trusted prices, stock counts, commission rates, or order totals. All cart merges, inventory reservations, price calculations, and order state transitions are validated server-side in Workers/D1.

### Third-Party Merchant Isolation & Admin Governance
- Every merchant API route enforces authenticated merchant identity and ownership checks (`merchantId` / `storeId` scoped queries); cross-merchant reads or mutations are rejected server-side.
- Every admin API route enforces server-side `PlatformAdmin` role verification plus structured audit logging for approvals, rejections, moderations, and configuration changes.
- Merchant-uploaded media or 3D assets (once enabled in R7) must pass strict server-side MIME/schema/size/polygon/script sanitization checks before storage or public visibility.

### Future Multiplayer Instance Architecture (`R11`)
- Multiple concurrent instances of the same Mega Mall world (`Rezvok Mall — Instance 01`, `02`, `03`, etc.).
- **Shared Authoritative Layer:** All instances read and transact against the same D1/Workers marketplace truth (stores, product prices, live stock, orders).
- **Isolated World-State Layer:** Real-time player transforms, presence, and transient instance state are isolated per instance via genuine server-side synchronization (never frontend-only simulation). Capacity, allocation rules, friend invites, and private instances remain `OPEN DECISION`.

---

## 7. Dependency Hygiene Notes
- Build tooling (`vite`, `@vitejs/plugin-react`, `@tailwindcss/vite`, `tailwindcss`, `typescript`, `tsx`, `esbuild`) resides in `devDependencies`.
- `@babylonjs/core` (`^9.38.0`) is installed via Bun and strictly scoped to `src/systems/world/`.
- Template packages (`@google/genai`, `express`, `dotenv`, `motion`, `lucide-react`) remain untouched during R0; unused packages will be audited before production release.
- Zustand, Hono, Zod, Drizzle ORM, and Cloudflare SDKs remain uninstalled until their authorized implementation phases.

