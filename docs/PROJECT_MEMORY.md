# Rezvok Shopping Mall — Project Memory

> **Canonical Project Memory File.** Every development session must consult this document before making architectural decisions. Never silently overwrite confirmed decisions or accepted implementation history.

## 1. Authoritative Product Baseline (Product Specification v2.0)
- **Product Name:** Rezvok Shopping Mall
- **Official Domain:** `https://rezvok.com`
- **Product Independence:** Rezvok is an independent product. It is **not** part of THW or Geromega.
- **Core Vision:** Game-like interactive 3D shopping platform built around a single integrated Mega Mall. The 3D shopping world is the primary customer experience; the marketplace, Business Portal, and Admin Control Center operate as connected platform services.
- **Public Entry Point:** Modern **Minecraft-inspired Game Launcher** (Singleplayer, Multiplayer, Player Profile / Skin, Settings, Google Account / Sign In) rather than a traditional corporate homepage.
- **Building Scale & Architectural Direction:**
  - Single integrated Mega Mall building.
  - **8 retail floors (`L1–L8`)** plus **at least 1 underground level (`B1`)**.
  - **Sunway-inspired** architectural direction (original design; never copy proprietary architectural layouts, trademarks, or assets).
  - Preliminary floor functions (`B1` Parking/Logistics/Facilities through `L8` Entertainment & Experiences) are planning proposals only — **not** approved final architectural specifications.
- **Access & Commerce Model:**
  - **Full Guest Exploration:** Guests may enter the mall, explore public areas, visit public stores, browse products, and build a shopping cart.
  - **Checkout Gate:** User authentication is strictly required before checkout, order placement, order management, and purchase history access.
  - **Store Ownership:** **Third-party merchants only** (supersedes v1.0's platform-owned + third-party split). No fake merchants, tenant brands, or products may be presented as real.
  - **Platform Revenue Model:** Commission per successful transaction (`Commission = Eligible Transaction Amount × Commission Rate`). Exact rates, bases, and settlement rules remain `OPEN DECISION`.
- **World & Future Multiplayer Model:**
  - Initial Singleplayer release provides **one genuine main world** (Rezvok Mega Mall) — never create fake saves or placeholder worlds.
  - Future Multiplayer supports **multiple instances of the same Mega Mall world** (e.g., Instance 01, 02, 03) sharing authoritative marketplace data (stores, products, prices, inventory) while isolating real-time player world state per instance.

## 2. Four Separated Platform Surfaces & Services
All systems share runtime-neutral domain models, validation schemas, and an authoritative backend with server-side authentication and authorization:
1. **Game Launcher / Customer World** — Public entry launcher, world selection, settings, player profile/skin preview, and the Babylon.js 3D Mega Mall experience.
2. **Rezvok Business Portal** — Isolated third-party merchant management application (onboarding, verification, store application, store design, products, inventory, orders, promotions, analytics).
3. **Rezvok Admin Control Center** — Protected global administration system (merchant/store approval, product moderation, user/order/payment monitoring, reports, platform & world config, audit logs, security/RBAC).
4. **Shared Marketplace & Backend Services** — Authoritative server-side API, pricing/inventory validation, checkout, order lifecycle, asset storage, and future multiplayer coordination.

## 3. Confirmed Technology Stack & Operational Status
- **Package Manager:** Bun `1.4.4` exclusively (`bun.lock` is the sole canonical lockfile; never introduce `package-lock.json`, `yarn.lock`, or `pnpm-lock.yaml`).
- **Repository Strategy:** Single repository with strict modular domain and TypeScript runtime boundaries (`tsconfig.json` vs `tsconfig.worker.json`).
- **Frontend Stack:**
  - Currently installed & active: React `19.0.1`, TypeScript `7.0.2` (strict mode), Vite `8.3.0`, Tailwind CSS `4.3.3`, `@babylonjs/core` `^9.38.0` (isolated under `src/systems/world/`), `zustand` `^5.1.0` (installed via Bun `1.4.4` in Phase R1 for launcher state, settings, and guest profile management).
  - Planned / deferred until authorized phases: **TanStack Query** (optional server-state caching where warranted).
- **Proposed Backend & Hosting Stack (ALL UNCONFIGURED / UNPROVISIONED):**
  - **Cloudflare Pages:** Unconfigured (frontend hosting target; `public/_redirects` SPA fallback exists locally only).
  - **Cloudflare Workers + Hono + Zod:** Unconfigured (interface contracts only in `backend/`; not installed or deployed).
  - **Cloudflare D1 + Drizzle ORM:** Unconfigured (no database provisioned, no live tables or migrations executed).
  - **Cloudflare R2:** Unconfigured (no buckets provisioned for GLB/textures/product media).
  - **Cloudflare Queues:** Unconfigured (proposed where async workflows such as order/media/payout processing require queueing).
  - **Authentication, Google Sign-In, & Payments:** Not implemented. No mock auth, fake payment flows, or fabricated production records permitted.
- **Cost Discipline:** Prefer free development tools and free service tiers; never silently introduce paid dependencies or recurring infrastructure costs without owner approval.

## 4. Accepted Implementation History (Phases 0.1 – 2.3)
All accepted work below is preserved as historical baseline and evaluated for selective reuse under the R0–R13 roadmap:

| Phase | Scope | Status | Preserved Implementation & Verification Notes |
| --- | --- | --- | --- |
| Phase 0.1 | Read-only Inspection | Completed & Accepted | Read-only audit of project layout, dependencies, TypeScript, Vite, Tailwind, Babylon.js, and Cloudflare readiness. |
| Phase 0.2 | Engineering Foundation | Completed & Accepted | Strict TS separation (`tsconfig.json` + `tsconfig.worker.json`), Bun `1.4.4` / `bun.lock` hygiene, `src/systems/*`, `shared/`, `backend/` contracts, `docs/`, and `node:test` + `tsx` harness. |
| Phase 1.1 | Public Site and Routes | Completed & Accepted | Initial public entry (`/`), zero-dependency History API routing (`/`, `/world`, `/business`, `/admin`), text-only REZVOK wordmark, responsive layouts, and honest minimal system shells. |
| Phase 1.2 | Shared Design System and Navigation | Completed & Accepted | Shared tokens & UI primitives (`src/design-system/`), 4 visual identity contexts (`official`, `world`, `business`, `admin`), duplicate-history-free router, `public/_redirects`, and expanded tests. |
| Phase 2.1 | Babylon.js Engine Foundation | Completed & Accepted | Installed `@babylonjs/core@9.38.0` via Bun; isolated `src/systems/world/engine/` lifecycle modules (`config.ts`, `createEngine.ts`, `createScene.ts`, `WorldCanvas.tsx`); `React.lazy` code-splitting on `/world`; conservative DPR caps; StrictMode-safe disposal; WebGL fallback. |
| Phase 2.2 | Mall Entrance and Lobby | Completed & Accepted | Modular procedural entrance & main lobby under `src/systems/world/environment/` (`config.ts`, `materials.ts`, `MallEntrance.ts`, `MainLobby.ts`, `LobbyReception.ts`, `MallSignage.ts`, `buildMallLobbyEnvironment.ts`), 25 shared PBR/procedural materials, ACES tone mapping, 5-light budget, one-shot `REFRESHRATE_RENDER_ONCE` shadows, bounded orbit camera with Reset Camera. |
| Phase 2.3 | Mall Floors, Corridors and Vertical Circulation | Completed & Accepted | Modular floor/corridor/vertical circulation prototype under `src/systems/world/environment/floors/` (`FloorConfig.ts`, `MallFloor.ts`, `MallCorridor.ts`, `UpperFloorPrototype.ts`, `EscalatorStructure.ts`, `ElevatorStructure.ts`): single representative upper-floor gallery, connected corridors with storefront setback envelopes, static paired escalators (`InstancedMesh` treads), and static twin-shaft elevator core. |
| Phase 2.4 | (Legacy v1.0 Next Step) | **Paused** | Explicitly paused upon Product Specification v2.0 rebaseline; superseded by Phases R0–R13. |

### Phase 2.3 Provisional Dimension Status (Mandatory Preservation)
All Phase 2.3 vertical prototype measurements in `src/systems/world/environment/floors/FloorConfig.ts` retain:
- `isProvisional: true`
- `ownerApproved: false`
- `isOperational: false` (escalators and elevators are static architectural structures only)

Specifically, the `4.8m` floor-to-floor height, `0.42m` slab thickness, `10.8m` atrium void width, `7.2m` side gallery decks (`4.8m` clear walkway + `2.0m` storefront setback), `4.05m` north overlook bridge, `1.1m` guardrails, paired escalator geometry (`~33.7°`, 24 steps/unit), and twin-shaft elevator dimensions are **provisional prototype figures only** and are **NOT** approved final specifications for the 8-floor + B1 Mega Mall.

### Verified Test & Browser Baseline (Honest Limitations)
- **Automated Tests (as of Phase 2.3 acceptance):** `30/30` passing unit tests via `bun run test` (`node:test` + `tsx`); `bun run typecheck` and `bun run build` passing (`index.js`: `486.16 kB` / `142.96 kB` gzip; lazy `WorldEntryPage`: `1,408.63 kB` / `351.10 kB` gzip).
- **Browser Verification Scope & Limitations:** Phase 2.1–2.3 browser verification was performed strictly in **headless Chromium using SwiftShader software WebGL2** (`1440×900` desktop and `390×844` mobile viewports, `0` console errors/warnings, `526` active meshes, `25` shared materials). **No physical Android device testing and no real hardware GPU FPS benchmarks have been performed.** Desktop `60 FPS` and Android `30 FPS` remain unverified performance targets requiring real-device testing.

## 5. R0–R13 Roadmap Status
Canonical detailed blueprint: `docs/ENGINEERING_BLUEPRINT_R0_R13.md` (plan only — not authorization to execute future phases).

| Phase | Name | Status |
| --- | --- | --- |
| R0 | Product & Architecture Rebaseline | **Completed & Accepted** |
| R1 | Game Launcher | **Completed & Accepted** |
| R2 | Mega Mall Masterplan & World Foundation | **Completed (Audited)** |
| R2.1 | Compatibility & Lifecycle Remediation | **Completed & Accepted** |
| R3 | Playable Mega Mall Foundation & Exterior | **Completed & Accepted** |
| R4 | Complete Multi-Floor Mega Mall Architecture | **Completed (Awaiting Owner Review)** |
| R5 | Retail & Environment Systems | Not Started (Requires Approval) |
| R6 | Player & Game Systems | Not Started (Requires Approval) |
| R7 | Business Portal & Store Designer | Not Started (Requires Approval) |
| R8 | Real Marketplace | Not Started (Requires Approval) |
| R9 | Admin Control Center | Not Started (Requires Approval) |
| R10 | Payments & Logistics | Not Started (Requires Approval) |
| R11 | Multiplayer Instances | Not Started (Requires Approval) |
| R12 | NPC & Advanced Experiences | Not Started (Requires Approval) |
| R13 | Production & Release | Not Started (Requires Approval) |

### Phase R4 Architectural Delivery & Verification Notes (Provisional Dimensions Retained)
- **9-Level Integrated Architecture (`B1`–`L8`):** Built modular multi-floor architecture under `src/systems/world/architecture/` (`megaMallLayoutSpec.ts`, `buildMegaMallMaterials.ts`, `buildFloorChunkMesh.ts`, `ElevatorSystem.ts`, `EscalatorSystem.ts`, `StaircaseSystem.ts`, `multiFloorCollision.ts`) aligned to canonical provisional datums (`B1 -5.2m`, `L1 0.0m`, `L2 +6.2m`, `L3 +11.4m`, `L4 +16.6m`, `L5 +21.8m`, `L6 +27.0m`, `L7 +32.2m`, `L8 +37.8m`, skylight crown `44.6m`). All dimensions remain explicitly `isProvisional: true, ownerApproved: false`, and the preserved Phase 2.3 `+4.8m` lobby gallery remains distinct from canonical `L2 (+6.2m)`.
- **Seamless Entry & Operational Vertical Circulation:** Opened the Lobby Grand Concourse Portal (`Z = +14.0, X ∈ [-5.1, +5.1]`, preserved across chunk remounts via `onMount`) connecting Exterior → Lobby → `L1` Grand Atrium → all 9 floors via 2 panoramic passenger elevators (`elev-atrium-sw`, `elev-atrium-ne`, serving `B1–L8`), 16 paired animated UP/DOWN escalators (`B1–L8`), and 1 continuous walkable East Atrium dog-leg staircase core (`B1–L8`), plus the `L5` Cross-Atrium Sky-Bridge and `L8` vaulted skylight canopy.
- **Modular Streaming & Scene-Level Ownership:** Registered 38 real Babylon chunk adapters (`chunk-l1-grand-arrival` + 37 public `B1–L8` floor-zone chunks) in `ZoneStreamController` with 9 restricted Back-of-House chunks honestly kept `planned-unimplemented`. Global daylight (`hemiLight`, `sunKeyLight`, `playerFillLight`) and shared base PBR materials are scene-owned in `createScene.ts` so upper floors (`L4–L8`) remain brightly sunlit when `chunk-l1-grand-arrival` streams out, with deterministic disposal via `ResourceDisposalTracker`.
- **Verified Automated & Browser Baseline (Honest Limitations):** `bun run typecheck` (`0` errors), `bun run lint` (`0` errors), `bun run test` (`69/69` passing across Phases `0.1–R4`), and `bun run build` passing; zero new npm packages added. Live browser verification ran in **headless Chromium with SwiftShader software WebGL2** (`1440×900` desktop, `390×844` mobile portrait, `844×390` mobile landscape; `0` console/page errors) covering Exterior→Lobby→Atrium, SW Elevator (`L1→B1→L2→L5→L8→L1`), UP Escalator (`L1→L2`), Dog-Leg Staircase (`L2→L3`), `L5` Sky-Bridge, `L8` Crown Overlook, Mall Directory, Launcher round-trip (`activeEngines === 1`), Touch Controls, and preserved routes (`/overview`, `/business`, `/admin`). **No physical Android device testing or hardware GPU FPS benchmarks have been performed.**

## 6. Development Queue & v1.0 → v2.0 Code Reconciliation Backlog
The following existing codebase items predate Product Specification v2.0 and were intentionally **not** modified during Phase R0 (documentation-only). They must be addressed only in their respective authorized phases:
1. `src/components/layout/SiteFooter.tsx` — Contains outdated Phase 1.2 Build Notice ("3D mall scenes... are not yet active") and v1.0 electronics-only copy.
2. `src/pages/HomePage.tsx` — Transitioned off `/` during **Phase R1** (public `/` now renders the Modern Minecraft-inspired Game Launcher under `src/systems/launcher/LauncherPage.tsx`); previous `HomePage.tsx` is preserved non-destructively at `/overview`.
3. `shared/domain/entities.ts` — Legacy v1.0 entity exports preserved for backward compatibility while canonical v2.0 spatial masterplan contracts (`FloorId`, `ZoneId`, `WorldDimensionSpec`, `MasterplanFloorMetadata`, `MasterplanZoneMetadata`, `WorldChunkDescriptor`) were added in `shared/domain/worldMasterplan.ts` during **Phase R2**. Commerce/store entity migration (`PlatformOwned` removal, Commission, Guest, WorldInstance) remains scoped to **Phases R7 / R8 / R11**.
4. `backend/bindings.ts` — Does not yet include a typed Cloudflare Queues binding contract (update when backend implementation begins).
5. `package.json` — Legacy template dependencies (`@google/genai`, `express`, `dotenv`, `motion`) remain untouched until audited and resolved in an authorized phase. Zero new dependencies were added in Phase R2.

## 7. Open Decisions Summary (`OPEN DECISION`)
Full register maintained in `docs/ENGINEERING_BLUEPRINT_R0_R13.md`. None of the following may be invented during implementation:
- Exact Mega Mall building dimensions (width, length, height), floor area, ceiling heights, atrium envelope, B1 dimensions, and parking capacity.
- Final floor functions (`B1`, `L1–L8`) and store capacity / tenant mix per floor.
- Merchant store-design freedom, 3D model (GLB) upload limits, store approval workflow, and product moderation policies.
- Commission percentage, commission calculation basis, shipping-fee treatment, refund/cancellation/chargeback commission rules, payment provider, processing fees, and merchant payout/settlement model.
- Shipping, fulfillment, and logistics provider integration model.
- Guest cart persistence duration, guest character persistence, guest-to-account migration rules, and account recovery policies.
- Multiplayer maximum players per instance, instance allocation (auto/manual), friends/invitations, private instances, and instance lifecycle/cost limits.
- Production Cloudflare tier sizing, R2/D1/Workers/Queues cost ceilings, and operating budget.

## 8. Mandatory Governance Rules
1. Never advance to another phase without explicit project owner approval.
2. Never modify unrelated features while executing an authorized phase.
3. Never fabricate users, merchants, products, inventory, orders, saves, server statuses, or GPU FPS results.
4. Never claim unprovisioned external services or untested code are operational.
5. Clearly separate `test` and `production` data (`DataOrigin`).
6. Enforce authentication, merchant isolation, pricing/stock integrity, and admin RBAC server-side.
7. Never deploy without explicit owner authorization.

