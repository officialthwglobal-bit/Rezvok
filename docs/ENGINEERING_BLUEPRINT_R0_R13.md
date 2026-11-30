# Rezvok Shopping Mall — Engineering Blueprint (Phases R0–R13)

> **Product Baseline:** Product Specification v2.0 (`https://rezvok.com`)
> **Document Role:** Master Phased Engineering Plan (R0 through R13)
> **Governance Notice:** **This blueprint is an engineering plan only — it is NOT authorization to execute any future phase.** Each phase requires explicit project owner approval before work begins. Unresolved items marked `OPEN DECISION` must never be fabricated or silently assumed during implementation.

---

## Global Engineering Constraints (Apply Across R0–R13)
- **Package Manager:** Bun `1.4.4` exclusively (`bun.lock` only; never add npm, Yarn, or pnpm lockfiles).
- **Accepted Baseline Preserved:** Phases `0.1` through `2.3` remain accepted history; Phase `2.4` is paused. Phase `2.3` vertical measurements remain `isProvisional: true` / `ownerApproved: false` until replaced by owner-approved specifications.
- **No Fabrication:** Never fabricate production users, merchants, stores, products, inventory, orders, world saves, server instance statuses, or unmeasured GPU FPS results.
- **Cloudflare Honesty:** Cloudflare Pages, Workers, Hono, Zod, D1, Drizzle ORM, R2, and Queues are unconfigured/unprovisioned until explicitly provisioned and tested.
- **Testing & Verification Honesty:** Distinguish automated unit/integration tests, headless Chromium/SwiftShader verification, and real-device desktop/Android GPU verification clearly in every phase report.

---

## Phase R0 — Product & Architecture Rebaseline
- **Objectives:** Align all canonical project documentation with Product Specification v2.0, preserve accepted Phase 0.1–2.3 history, define the four-surface architectural separation, and establish the full R0–R13 engineering blueprint and Open Decisions register.
- **Scope:** Documentation only (`docs/PROJECT_MEMORY.md`, `docs/ARCHITECTURE.md`, `docs/ENGINEERING_BLUEPRINT_R0_R13.md`). Zero source-code, dependency, lockfile, or environment changes.
- **Dependencies:** Project owner approval of Product Specification v2.0 and Phase R0 authorization.
- **Expected Deliverables:**
  - Updated `docs/PROJECT_MEMORY.md` reflecting v2.0 baseline, preserved Phase 0.1–2.3 history, Phase 2.3 provisional status, honest test limitations, and reconciliation backlog.
  - Updated `docs/ARCHITECTURE.md` defining the four-system architecture, v1.0→v2.0 transition plan, proposed Cloudflare stack (honestly marked unconfigured), and 3D streaming/LOD/memory requirements.
  - Complete `docs/ENGINEERING_BLUEPRINT_R0_R13.md`.
- **Technical Implementation Requirements:**
  - Strict documentation-only execution; preserve repository conventions (`docs/` UPPER_SNAKE_CASE files, zero duplicate docs).
  - Verify zero modifications to application source code, `package.json`, `bun.lock`, or config files.
- **Security Requirements:** Ensure no secrets, internal credentials, or fabricated operational claims appear in documentation; document server-side enforcement requirements for all subsequent phases.
- **Testing & Acceptance Criteria:**
  - All three documentation files verified internally consistent against Product Specification v2.0.
  - Checksum / diff verification confirming zero non-documentation files changed.
- **Known Risks:** Ambiguity between v1.0 legacy code (`shared/domain/entities.ts`, `SiteFooter.tsx`, `HomePage.tsx`) and v2.0 specs if reconciliation items are not tracked explicitly.
- **Unresolved Decisions:** All platform `OPEN DECISION` items listed in the Master Register below remain open; none are finalized in R0.
- **Explicit Phase Exit Criteria:** All R0 documentation delivered, verified clean against non-doc checksum, Phase R0 Completion Report accepted by owner, and execution stopped until R1 is explicitly authorized.

---

## Phase R1 — Game Launcher
- **Objectives:** Replace the traditional corporate homepage entry with a Modern Minecraft-inspired Game Launcher serving as the primary public entry to Rezvok Shopping Mall, while preserving clean navigation access to Business Portal and Admin Control Center boundaries.
- **Scope:**
  - Main launcher menu: **Singleplayer**, **Multiplayer** (honestly marked unavailable/planned until R11 — no fake server list), **Player Profile / Skin** (honest local preview/preset shell or preview state), **Settings** (graphics quality, render distance, resolution/render scale, audio volume, camera sensitivity, keyboard/touch controls, language, fullscreen toggle), and **Google Account / Sign In** (honest entry UI without fake authentication until backend OAuth is provisioned).
  - Singleplayer flow: Main Menu → World Selection (single genuine `Rezvok Mega Mall` world; zero fake saves/placeholder worlds) → Loading Screen → Enter `/world` (existing Babylon.js scene).
  - Reconcile `SiteFooter.tsx` / `index.html` / `metadata.json` v1.0 copy as authorized within R1.
- **Dependencies:** Approved Phase R0; owner decision on whether Zustand is installed in R1 for launcher/settings state.
- **Expected Deliverables:**
  - Game Launcher entry UI on `/` with responsive desktop and Android mobile layouts.
  - Singleplayer World Selection + genuine asset/scene Loading Screen transitioning cleanly into `/world`.
  - Settings panel persisted safely to browser local storage and wired into `WorldEngine` DPR/render-scale/quality hooks.
  - Player Profile / Skin screen foundation (non-fabricated presets/local preview).
  - Preserved, accessible links/routes for `/business` and `/admin`.
- **Technical Implementation Requirements:**
  - Install Zustand via Bun (`bun.lock` preserved) if approved for launcher/settings state.
  - Keep Babylon.js strictly code-split (`React.lazy`) so the launcher loads rapidly without downloading the 3D bundle until entering the world or 3D character preview.
  - Ensure zero `window.alert`/`window.open` and full keyboard/touch accessibility.
- **Security Requirements:**
  - Never implement fake login, hardcoded user sessions, or simulated Google OAuth tokens.
  - Validate and sanitize all locally stored settings before applying to WebGL/Babylon.js options (clamp render scale, sensitivity, and quality enums).
- **Testing & Acceptance Criteria:**
  - Unit tests for launcher state, settings persistence/clamping, and Singleplayer world-entry flow.
  - `bun run typecheck`, `bun run test`, `bun run build` pass.
  - Headless Chromium desktop (`1440×900`) and mobile (`390×844`) verification of Singleplayer → World Selection → Loading → 3D World → Return to Launcher with clean engine disposal (`activeEngines` returns to `0` on exit, `1` on re-entry) and `0` console errors.
- **Known Risks:** Launcher visual clutter on narrow mobile screens (`390×844`); loading-screen desynchronization with asynchronous Babylon.js chunk loading.
- **Unresolved Decisions:**
  - `OPEN DECISION`: Exact set of supported languages for the Settings language selector.
  - `OPEN DECISION`: Guest character preset catalog and whether 3D character preview is static/procedural in R1 or deferred to R6.
  - `OPEN DECISION`: Exact visual placement of Business Portal / Admin links inside the Game Launcher footer/utility bar.
- **Explicit Phase Exit Criteria:** Launcher flow verified end-to-end into the live Babylon.js world and back without leaks, zero fake auth/multiplayer saves, all automated & browser checks passed, and owner sign-off received.

---

## Phase R2 — Mega Mall Masterplan & World Foundation
- **Objectives:** Establish the deterministic 3D spatial architecture required to scale Rezvok into a single integrated **8-retail-floor (`L1–L8`) + underground (`B1`)** Mega Mall without ever loading the entire mall into memory at once.
- **Scope:**
  - Shared world coordinate system (`1 unit = 1 meter`), floor elevation registry (`B1`, `L1–L8`), and multi-floor district/zone spatial metadata (`Grand Arrival District`, `Central Grand Atrium`, `Retail Wing A`, `Retail Wing B`, `Dining District`, `Entertainment District`, `Community District`, `Services District`, `Back-of-House & Logistics`).
  - Zone-based world streaming controller (async chunk mount/unmount with hysteresis).
  - LOD policy manager, occlusion/visibility culling hooks, instancing/material-sharing registry, GLB/texture asset loader abstraction (ready for R2 CDN later), and strict chunk-level GPU/memory disposal tracker.
  - Rebaseline `shared/domain/entities.ts` spatial models (multi-floor zones, third-party-only store types, expanded mall categories) and supersede Phase 2.3's provisional `FloorConfig` only once owner approves final building dimensions.
- **Dependencies:** Approved Phase R1; **blocking architectural Open Decisions** on Mega Mall dimensions and floor heights.
- **Expected Deliverables:**
  - Canonical `WorldMasterplanConfig` & spatial coordinate specification (`shared/` + `src/systems/world/masterplan/`).
  - Streaming Zone Manager (`ZoneStreamController`) supporting active/adjacent/unloaded states.
  - Asset & Resource Disposal Manifest (`ChunkDisposalTracker`) with deterministic GPU cleanup verification.
  - LOD & visibility culling scaffolding wired to user `Render Distance` and `Graphics Quality` settings.
  - Updated `shared/domain` floor/zone/store-type definitions aligned with v2.0.
- **Technical Implementation Requirements:**
  - Pure, Babylon-free spatial math and streaming state machines so core invariants are unit-tested in Node (`node:test`).
  - Zero monolithic scene loading: enforce configurable concurrent active-chunk and memory budgets.
  - Preserve existing working `/world` entry while migrating scene bootstrap onto the masterplan streaming shell.
- **Security Requirements:** Enforce strict URL/origin allowlists and schema validation on any external asset manifest or GLB loader interface to prevent untrusted asset injection.
- **Testing & Acceptance Criteria:**
  - Unit tests covering coordinate transforms, floor/zone containment queries, streaming load/unload hysteresis, and disposal accounting.
  - Automated soak test simulating repeated zone transitions confirming mesh/material/texture counts return cleanly to baseline (zero leaks).
  - Typecheck, build, and headless Chromium render check pass with zero console errors.
- **Known Risks:** Proceeding without owner-approved building dimensions forces rework in R3–R5; overly aggressive chunk unloading causes visual popping across the multi-floor central atrium.
- **Unresolved Decisions:**
  - `OPEN DECISION`: Exact Mega Mall building width, length, and total height.
  - `OPEN DECISION`: Exact floor-to-floor heights and clear ceiling heights for `B1` and `L1–L8`.
  - `OPEN DECISION`: Exact central atrium void dimensions and wing spans.
  - `OPEN DECISION`: Underground `B1` footprint and parking capacity.
  - `OPEN DECISION`: Final floor function assignments (`B1`, `L1–L8`) and store capacity per floor.
- **Explicit Phase Exit Criteria:** Owner approves spatial dimensions, streaming/disposal foundation passes deterministic soak tests and browser checks, and owner authorizes Phase R3.

---

## Phase R3 — Mega Mall Exterior & Arrival
- **Objectives:** Construct the Sunway-inspired exterior Mega Mall silhouette, geometric architectural facade, Grand Arrival District plaza, and main monumental entrance integrated into the R2 masterplan coordinate frame.
- **Scope:**
  - Exterior shell of the single integrated mega building (Sunway-inspired original geometric facade, canopy, signage monoliths, approach plaza, exterior lighting/sky atmosphere).
  - Seamless architectural transition from the Grand Arrival Plaza into the `L1` Grand Atrium entrance threshold.
  - Exterior LOD tiers (near plaza detail vs. macro building facade shell).
- **Dependencies:** Approved Phase R2 (finalized exterior envelope dimensions and streaming shell).
- **Expected Deliverables:**
  - Modular exterior & arrival plaza zone chunks (`Grand Arrival District`).
  - Original Sunway-inspired geometric architectural facade, arrival canopy, exterior groundscape, and official `REZVOK` entrance landmarks.
  - Exterior-to-interior portal/streaming trigger preparing `L1` Grand Atrium smoothly on approach.
- **Technical Implementation Requirements:**
  - Reuse and upgrade Phase 2.2 PBR materials, procedural textures, and ACES tone-mapping pipeline.
  - Instanced repetitive facade modules/louvers/lighting bollards to maintain lean draw calls.
  - No copyrighted or copied architectural ornaments/logos from Sunway Pyramid or any third-party property.
- **Security Requirements:** No untrusted external texture/skybox URLs; all bundled or R2 assets validated and served over HTTPS.
- **Testing & Acceptance Criteria:**
  - Unit tests for exterior coordinate alignment with `L1` entrance threshold and streaming trigger bounds.
  - Visual verification in desktop (`1440×900`) and mobile (`390×844`) viewports from exterior plaza, facade elevation, and entrance transition with zero clipping, floating meshes, or console errors.
- **Known Risks:** Large exterior geometry blowing mobile vertex/draw-call budgets if facade panels are not instanced and LOD-gated.
- **Unresolved Decisions:**
  - `OPEN DECISION`: Final exterior architectural envelope, facade height, and arrival plaza footprint.
  - `OPEN DECISION`: Underground `B1` exterior vehicle ramp/access placement (if visible from arrival plaza).
- **Explicit Phase Exit Criteria:** Exterior and Grand Arrival Plaza render cleanly with verified streaming handoff into `L1`, zero visual/console defects, passing build/tests, and owner approval.

---

## Phase R4 — Complete Mall Architecture
- **Objectives:** Construct the complete integrated structural architecture of the Mega Mall across all **8 retail floors (`L1–L8`)** and **underground level(s) (`B1`)**, connected by the central multi-floor Grand Atrium, Retail Wings A & B, Dining/Entertainment/Community/Services shells, Back-of-House corridors, and vertical circulation cores.
- **Scope:**
  - Structural slabs, ceilings, columns, skylights, central multi-floor atrium voids, glass guardrails, and district circulation corridors across `B1` and `L1–L8`.
  - Complete vertical circulation architecture: multi-floor escalator banks, elevator banks/cores, and public/service stairwells connecting all floors.
  - Dedicated public vs. back-of-house/logistics (`B1` parking/storage/facilities) architectural zones.
  - Storefront structural shell envelopes for all store types (small, medium, large, flagship, anchor, F&B, entertainment) — **empty architectural shells only** (no fake tenant brands or store interiors yet).
- **Dependencies:** Approved Phase R3 and finalized floor heights, atrium dimensions, and per-floor store bay layouts.
- **Expected Deliverables:**
  - Streamed architectural chunks for `B1` and `L1–L8` registered in the R2 `ZoneStreamController`.
  - Central Grand Atrium multi-floor core with LODs for distant upper/lower galleries.
  - Complete escalator, elevator, and stair geometry aligned accurately across all 9+ elevations.
  - Structural storefront bay anchor metadata (`storeSlotId`, floor, zone, tier, bounding box) for R5/R7.
- **Technical Implementation Requirements:**
  - Heavy use of `InstancedMesh` / thin instances for columns, railings, escalator steps, ceiling baffles, and corridor bays.
  - Strict zone/floor streaming & occlusion culling so visiting `L3` does not keep high-detail `B1` or `L8` wing interiors resident in memory.
  - Verify smooth transition/disposal when traversing every floor (`B1` through `L8`).
- **Security Requirements:** Enforce logical separation metadata between public walkable spaces and restricted Back-of-House/Logistics zones (preparing for collision/access boundaries in R6).
- **Testing & Acceptance Criteria:**
  - Automated spatial tests verifying vertical alignment of all elevator shafts, stair cores, escalator landings, and non-overlapping storefront slots across `B1`–`L8`.
  - Streaming/memory soak tests stepping across all floors confirming bounded active mesh/material counts.
  - Visual browser inspection across representative floors (`B1`, `L1`, mid-level, `L8`) and central atrium sightlines.
- **Known Risks:** Vertical sightlines through an 8-floor open atrium can expose many floors simultaneously; requires disciplined atrium-facing LODs and material sharing to protect Android frame budgets.
- **Unresolved Decisions:**
  - `OPEN DECISION`: Final floor-by-floor architectural layout, store slot counts per floor, and distribution of store tiers (small/medium/large/flagship/anchor/F&B/entertainment).
  - `OPEN DECISION`: Whether there is 1 underground level (`B1`) or additional basement levels (`B2+`), and parking bay count.
- **Explicit Phase Exit Criteria:** All `B1` and `L1–L8` architectural zones, vertical cores, and storefront bay slots stream cleanly with verified alignment, zero leaks, passing tests/build, and owner approval.

---

## Phase R5 — Retail & Environment Systems
- **Objectives:** Build the reusable retail storefront shell systems, interior display fixtures, public amenities, wayfinding signage, lighting/atmosphere systems, and environment details that turn empty architectural bays into a realistic, livable virtual mall without inventing fake merchants or fake products.
- **Scope:**
  - Configurable storefront templates supporting all 7 store types (small, medium, large, flagship, anchor, F&B, entertainment) ready to bind to real merchant data in R7/R8.
  - Reusable retail interior fixtures (display tables, shelving, signage mounts, checkout counters, lighting rigs) and honest "Available Retail Space / Unleased Slot" states for unassigned bays.
  - Public area furnishings & amenities (seating lounges, planters, kiosks, restrooms signage, wayfinding directory boards, floor markers, ambient lighting zones, optional ambient audio hooks).
  - GLB & texture asset pipeline integration (loading structured asset bundles with LODs and disposal).
- **Dependencies:** Approved Phase R4 (storefront bay anchor slots and floor/zone chunks).
- **Expected Deliverables:**
  - Storefront template & interior slot builder (`StoreShellSystem`) parameterized by store tier and schema-validated decoration metadata.
  - Honest vacant-bay presentation (clearly labeled unoccupied/available — zero fake brands/products).
  - Public concourse environment kit (seating, planters, wayfinding totems reflecting real floor/zone metadata, ambient lighting profiles).
  - Asset-budget validator checking triangle, texture, and material limits per store tier.
- **Technical Implementation Requirements:**
  - All environment props instanced and assigned to their owning floor/zone chunk disposal manifests.
  - Store interior chunks stream only when the player approaches a storefront or enters its zone, keeping corridor traversal lightweight.
  - Maintain clear `DataOrigin` tagging for any developer test fixtures (never presented as real merchants/products).
- **Security Requirements:** Storefront rendering consumes strictly typed declarative configuration/validated asset references only — zero arbitrary script execution or unsanitized HTML/SVG texture injection from future merchant inputs.
- **Testing & Acceptance Criteria:**
  - Unit tests for store-slot binding, tier asset-budget enforcement, and vacant-bay fallback rendering.
  - Browser verification of corridor sightlines, public furnishings, wayfinding legibility, and storefront interior streaming/unloading on desktop and mobile viewports.
- **Known Risks:** Excessive unique materials or dynamic textures across dozens of storefronts causing shader stalls or VRAM spikes on mobile browsers.
- **Unresolved Decisions:**
  - `OPEN DECISION`: Storefront visual standards and architectural restrictions per store tier (signage size, facade glass rules, lighting limits).
  - `OPEN DECISION`: Ambient audio licensing/sourcing strategy (royalty-free / procedural / silent by default).
- **Explicit Phase Exit Criteria:** Reusable retail shell & public environment systems verified across store tiers with honest vacant states, strict asset-budget enforcement, passing tests/build/browser checks, and owner sign-off.

---

## Phase R6 — Player & Game Systems
- **Objectives:** Implement playable third-person/first-person (as configured) singleplayer character navigation, desktop and Android controls, collision/vertical traversal, interactive world objects, customizable player appearance/skins, and local/account-ready save systems.
- **Scope:**
  - **Movement & Camera:** Desktop WASD + mouse camera control; Android virtual touch joystick + touch camera drag; smooth collision detection against mall floors, walls, railings, escalators, and restricted back-of-house barriers.
  - **Functional Vertical Transport:** Walkable stairs, operational escalators (player transport between floors), and functional elevators (floor selector UI transporting player between `B1` and `L1–L8` with synchronized zone streaming).
  - **Interaction System:** Contextual interaction prompts (raycast/proximity) for elevator panels, mall directory kiosks, store doors, and product inspection points.
  - **Player Profile & Skins:** 3D character mesh/rig, appearance presets, skin selector integrated with the R1 Launcher Player Profile screen.
  - **Save & Persistence System:** Local guest state persistence (last valid floor/zone position, camera/graphics/audio settings, selected appearance/skin) with clean hooks for account-linked sync once auth is live in R8.
- **Dependencies:** Approved Phase R5 (walkable mall floors, vertical circulation geometry, and interaction anchors).
- **Expected Deliverables:**
  - Player controller & collision/navigation subsystem (`src/systems/world/player/`).
  - Input abstraction supporting desktop keyboard/mouse and mobile touch joystick/drag + sensitivity settings.
  - Operational escalator transport and elevator floor-selection system integrated with `ZoneStreamController`.
  - Interaction raycast/HUD prompt framework and in-world directory/minimap wayfinding.
  - 3D character customization & versioned local save manager (`SaveSchemaVersion`).
- **Technical Implementation Requirements:**
  - Frame-rate-independent movement physics (`deltaTime` clamped to prevent tunneling during tab switches or frame drops).
  - Collision geometry decoupled from high-poly render meshes (lightweight invisible collision proxies per streamed chunk).
  - Full WebGL/pointer-lock/touch-event cleanup on unmount or return to Launcher.
- **Security Requirements:**
  - Treat all client-side player position and local save data as untrusted input; validate/clamp restored coordinates against valid walkable public floor bounds on load so corrupted local storage cannot trap or clip the player into restricted areas.
  - Never allow client saves to store authoritative pricing, balances, or privileges.
- **Testing & Acceptance Criteria:**
  - Unit tests for movement clamping, collision/spawn validation, elevator floor-transition logic, interaction targeting, and save-file migration/validation.
  - Browser verification on desktop (`1440×900`) and mobile (`390×844`) exercising walking, camera look, escalator ride, elevator travel across floors (`B1`–`L8`), directory interaction, and reload persistence.
  - Explicitly note that real Android touch-feel and 30 FPS validation require physical Android device testing (planned formally in R13, or earlier if device testing is supplied).
- **Known Risks:** Pointer-lock or touch-gesture conflicts inside iframe/mobile browsers; falling through floor slabs when streaming transitions happen during elevator movement.
- **Unresolved Decisions:**
  - `OPEN DECISION`: Default camera perspective (third-person vs. toggleable first/third-person).
  - `OPEN DECISION`: Guest character persistence lifetime and merge rules when signing into a Google account.
  - `OPEN DECISION`: Allowed skin upload/customization format (presets only vs. custom skin textures with moderation).
- **Explicit Phase Exit Criteria:** Player can seamlessly enter via Launcher, walk all public floors, ride escalators and elevators with stable zone streaming, interact with mall fixtures, customize appearance, persist settings/location safely, and pass all verification checks with owner approval.

---

## Phase R7 — Business Portal & Store Designer
- **Objectives:** Provision the initial real backend foundation (Cloudflare Workers + Hono + Zod + D1 + Drizzle ORM + R2) and deliver the **Rezvok Business Portal** for **third-party merchants only**, enabling merchant registration, verification submission, store applications, store design/layout configuration, product/inventory management, promotions, and analytics views.
- **Scope:**
  - **Backend Foundation Provisioning (First Real Cloudflare Phase):** Provision and verify Cloudflare Workers (Hono + Zod), Cloudflare D1 (Drizzle ORM schema & migrations), Cloudflare R2 (media/3D asset storage), and Cloudflare Queues if required for media/approval jobs.
  - **Merchant Identity & Auth:** Real server-side authentication for merchants (including unique Business Access Codes and role separation between `MerchantOwner` and `MerchantStaff`).
  - **Merchant Workflows:** Registration, business verification document submission, store slot application (targeting real available `B1`–`L8` slots), store profile management, product CRUD + SKU/inventory management, order fulfillment views (wired fully in R8/R10), promotions management, and real database-backed analytics (zero fabricated metrics — empty states when `0` orders exist).
  - **Store Designer:** Browser-based 3D/2D store layout & decoration tool allowing approved merchants to customize permitted fixtures, signage, lighting, and product placements within their leased store tier and asset budget, persisting validated layouts to D1/R2 so the 3D mall renders them dynamically.
- **Dependencies:** Approved Phase R6; owner authorization to provision Cloudflare Workers/D1/R2 (and review free-tier limits/cost implications); resolution of merchant design/upload Open Decisions.
- **Expected Deliverables:**
  - Live, tested Cloudflare Worker API (Hono + Zod) + Drizzle D1 schema migrations + R2 presigned/validated upload pipeline.
  - Functional `/business` portal for third-party merchants (onboarding, verification status, store applications, Store Designer, product & inventory manager, promotions, real analytics).
  - Dynamic 3D store-loading bridge in Rezvok World rendering approved merchant store designs (clearly distinguishing `test` vs. `production` records via `DataOrigin`).
- **Technical Implementation Requirements:**
  - Strictly third-party merchants only (no platform-owned store paths).
  - Zod schema validation on every request/response; parameterized Drizzle ORM queries only.
  - Strict server-side R2 upload validation (file size, MIME/magic-byte check, glTF/GLB structural validation, polygon/texture budget checks).
- **Security Requirements:**
  - **Strict Tenant Isolation:** Every database query scoped by authenticated `merchantId` and verified store ownership; horizontal privilege escalation tests mandatory.
  - **Server-Side Auth & RBAC:** HttpOnly/Secure/SameSite session cookies or signed bearer tokens with `SESSION_SECRET` in Worker Secrets; zero credentials in frontend bundles.
  - Rate limiting on registration, login, and asset uploads; malware/script stripping for all uploaded assets.
- **Testing & Acceptance Criteria:**
  - Automated backend unit & integration tests (including explicit cross-merchant unauthorized access tests returning `403`).
  - End-to-end test: register test merchant (`DataOrigin.Test`) → apply for store → configure Store Designer layout → publish test product → verify layout/product schema persistence.
  - Verified Cloudflare D1 migrations and R2 upload/fetch round-trip in staging/dev environment.
- **Known Risks:** Merchant-uploaded GLB models causing GPU crashes or excessive draw calls in Rezvok World if validation tolerances are loose; Cloudflare free-tier limits on R2/D1 operations under heavy upload testing.
- **Unresolved Decisions:**
  - `OPEN DECISION`: Level of merchant store-design freedom (curated modular fixtures only vs. custom 3D GLB model uploads).
  - `OPEN DECISION`: Exact 3D model upload restrictions (max file size, triangle count, texture resolution, animation rules).
  - `OPEN DECISION`: Merchant business verification requirements and store approval workflow states.
  - `OPEN DECISION`: Product moderation rules (pre-publication approval vs. post-publication moderation).
- **Explicit Phase Exit Criteria:** Real Cloudflare backend verified operational, third-party merchant isolation security tests 100% passing, Store Designer and product/inventory CRUD working with real persistence, zero fabricated data, and owner approval.

---

## Phase R8 — Real Marketplace
- **Objectives:** Connect the 3D Rezvok World and Launcher to the live backend marketplace so guests can explore real stores, inspect real products, and manage a shopping cart, while authenticated shoppers can securely complete checkout preparation, order creation, and order tracking.
- **Scope:**
  - **Shopper Authentication (Google Sign-In / Account Entry):** Real server-verified authentication integrated into the R1 Launcher `Google Account / Sign In` menu and in-world checkout prompt.
  - **3D & Overlay Product Discovery:** Interacting with products/displays in approved 3D stores opens real product detail views backed by Workers/D1 (live pricing, stock status, merchant info, R2 product imagery).
  - **Guest Exploration + Shopping Cart:** Guests browse freely and add items to a cart; signing in triggers secure server-side cart merge with authoritative re-validation of prices and stock.
  - **Authoritative Checkout & Order Lifecycle:** Server-side inventory reservation/validation, order creation, order status lifecycle (`draft`, `pending_payment`, `paid`, `fulfilled`, `cancelled`, `refunded`), and shopper order-history view. *(Live payment settlement & commission disbursements completed in R10; R8 must NOT fake live card/payment capture.)*
  - **Account-Linked Player Profile Sync:** Sync player profile/skin preferences to authenticated user account.
- **Dependencies:** Approved Phase R7 (live Cloudflare Workers/D1/R2 backend and real merchant store/product records); owner decisions on guest cart persistence and account merge rules.
- **Expected Deliverables:**
  - Real shopper authentication flow (Google OAuth / verified server session).
  - Authoritative Marketplace API (`/products`, `/stores`, `/cart`, `/cart/merge`, `/orders`) with Zod validation and transactional D1 inventory checks.
  - In-world 3D store product inspection UI, persistent shopping cart drawer, authenticated checkout pre-payment review, and shopper order history.
- **Technical Implementation Requirements:**
  - **Server Authority:** Client never submits trusted prices, discounts, or totals; server recomputes every line item from D1 product records inside atomic stock-check transactions.
  - Prevent overselling via atomic conditional SQL stock updates (`WHERE stock_quantity >= ?`) and reservation expiry (via Cloudflare Queues / scheduled Worker cleanup if needed).
  - Clear UI separation between checkout order creation and real payment gateway execution (honestly marked pending Phase R10 payment integration if R8 is tested prior to R10).
- **Security Requirements:**
  - Enforce authentication gate on `/checkout` and all `/orders` endpoints (`401` for guests).
  - CSRF protection, OAuth state/PKCE verification, secure session rotation on login, and strict user-id scoping on order history.
  - Protect against cart-merge poisoning and race-condition double-spend/stock depletion.
- **Testing & Acceptance Criteria:**
  - Automated concurrency tests for stock reservation/decrement, server-side price tampering rejection, guest-to-authenticated cart merge, and unauthorized order access (`401`/`403`).
  - Browser end-to-end verification: Guest enters 3D mall → enters test store → inspects product → adds to cart → blocked at checkout until sign-in → signs in → cart merges cleanly → order created in D1 with authoritative totals.
- **Known Risks:** D1 SQLite write-concurrency contention during simultaneous checkout bursts; stale client-side product prices cached in 3D overlays.
- **Unresolved Decisions:**
  - `OPEN DECISION`: Guest cart persistence storage and TTL (browser-only vs. anonymous server session token).
  - `OPEN DECISION`: Guest-to-account cart conflict resolution (sum quantities vs. keep newest vs. prompt user).
  - `OPEN DECISION`: Account recovery, email verification, and session timeout policies.
- **Explicit Phase Exit Criteria:** Real guest exploration, authenticated checkout gate, server-authoritative pricing/inventory, and order creation verified against live D1 without fake payments, passing all security/integration tests, and approved by owner.

---

## Phase R9 — Admin Control Center
- **Objectives:** Deliver the protected **Rezvok Admin Control Center** (`/admin`) with full backend-enforced RBAC and immutable audit logging for governing merchants, stores, products, users, orders, reports, platform configuration, and 3D world configuration.
- **Scope:**
  - **Governance Modules:**
    - Merchant Approval (review verification documents, approve/reject/suspend merchants).
    - Store Approval (approve/reject store slot leases and Store Designer layouts before going live in 3D World).
    - Product Moderation (approve/flag/delist violating products).
    - User Management (view accounts, suspend/restore access, role management).
    - Order Monitoring & Payment Monitoring (read/audit views; live payment settlement telemetry linked in R10).
    - Reports & Complaints Queue (shopper/merchant dispute intake and resolution tracking).
    - Platform Configuration & World Configuration (manage floor/zone active flags, store slot availability, announcement banners).
    - Audit Logs & Security/Access Control (immutable append-only admin action log, admin session/permission management).
- **Dependencies:** Approved Phase R8 (live merchant, store, product, user, and order data in D1).
- **Expected Deliverables:**
  - Protected `/admin` UI covering all planned governance modules using the `admin` design-system context.
  - Dedicated `/api/admin/*` Worker routes enforced by server-side `PlatformAdmin` middleware.
  - Immutable `audit_logs` D1 table recording actor, action, target entity, before/after diff summary, timestamp, and request metadata for every administrative mutation.
- **Technical Implementation Requirements:**
  - Zero reliance on frontend route hiding for security: unauthenticated or non-admin requests to `/api/admin/*` always return `401`/`403`.
  - Server-side pagination, filtering, and search across all moderation/monitoring tables.
  - World Configuration changes immediately reflected in subsequent world metadata fetches without requiring code redeploys.
- **Security Requirements:**
  - Strict least-privilege server-side RBAC; step-up/re-authentication or MFA policy for sensitive admin actions (e.g., suspending merchants, modifying platform config).
  - Immutable audit trail (no `UPDATE`/`DELETE` endpoints exposed on `audit_logs`).
  - Strict XSS/injection prevention when rendering user-submitted complaints, merchant names, or product descriptions inside admin moderation views.
- **Testing & Acceptance Criteria:**
  - Security test suite confirming Guests, Shoppers, MerchantOwners, and MerchantStaff are all rejected (`401`/`403`) on every `/api/admin/*` endpoint.
  - End-to-end approval workflow test: Merchant submits store → Admin approves in `/admin` → audit log written → store becomes visible in Rezvok World.
  - Full typecheck, test, build, and desktop/mobile browser verification.
- **Known Risks:** Privilege escalation via misconfigured role claims; incomplete audit coverage on indirect state mutations.
- **Unresolved Decisions:**
  - `OPEN DECISION`: Admin role granularity (single `PlatformAdmin` vs. sub-roles such as Moderator, Finance Admin, Super Admin).
  - `OPEN DECISION`: Exact SLA/workflow states for merchant approval, store approval, and complaint escalation.
  - `OPEN DECISION`: Audit log retention period and export compliance requirements.
- **Explicit Phase Exit Criteria:** All Admin modules operational against real D1 data, 100% server-side RBAC and audit-log tests passing, zero mock monitoring data, and owner sign-off received.

---

## Phase R10 — Payments & Logistics
- **Objectives:** Integrate real payment processing, owner-approved commission calculation and accounting, refund/cancellation handling, merchant payout tracking, and real shipping/delivery tracking.
- **Scope:**
  - **Payment Provider Integration:** Real hosted/tokenized payment checkout (never store raw card numbers on Rezvok servers), cryptographic webhook verification, and idempotent payment state transitions.
  - **Commission Engine:** Server-side calculation strictly following owner-approved rules (`Commission = Eligible Transaction Amount × Commission Rate`), recording gross amount, commission, payment fees, and net merchant payable per order in an append-only financial ledger.
  - **Refunds & Cancellations:** Server-side refund workflows, inventory restoration rules, and commission adjustment handling.
  - **Merchant Settlement & Payouts:** Payout ledger visibility in Business Portal and monitoring in Admin Control Center.
  - **Shipping & Delivery Tracking:** Shipping address validation, merchant fulfillment/tracking number entry, carrier status updates, and shopper delivery tracking UI.
- **Dependencies:** Approved Phase R9; **blocking commercial/legal Open Decisions** on payment provider, commission percentage/rules, settlement model, refund/chargeback rules, and logistics integration.
- **Expected Deliverables:**
  - Server-side payment adapter + verified webhook endpoint (idempotent, signature-checked) using Cloudflare Queues where async webhook/settlement reliability is required.
  - Append-only financial & commission ledger schema in D1.
  - Shopper payment completion, refund request/status, and shipping/delivery tracking views.
  - Merchant fulfillment/shipping management and payout ledger in Business Portal; Payment Monitoring controls in Admin Control Center.
- **Technical Implementation Requirements:**
  - Integer minor-unit currency arithmetic exclusively (`priceMinorUnits`, never floating-point money calculations).
  - Idempotency keys on all payment intent creations, captures, refunds, and webhook handlers.
  - Strict separation of sandbox/test payment credentials (`DataOrigin.Test`) from live production credentials.
- **Security Requirements:**
  - PCI-DSS scope minimization (tokenized provider elements/checkout only; zero raw PAN/CVV handling).
  - Constant-time cryptographic verification of every payment provider webhook signature + replay protection.
  - Server-side reconciliation preventing order fulfillment before authoritative payment confirmation.
- **Testing & Acceptance Criteria:**
  - Automated unit & integration tests for minor-unit commission math, partial/full refunds, duplicate webhook idempotency, tampered webhook rejection, and order-state invariants.
  - Full sandbox payment end-to-end verification (shopper checkout → provider sandbox capture → webhook → ledger commission entry → merchant shipment tracking → refund test).
- **Known Risks:** Payment provider regional/marketplace split-payout eligibility restrictions; chargeback liability and refund-commission mismatches; recurring payment gateway and logistics API fees.
- **Unresolved Decisions:**
  - `OPEN DECISION`: Commission percentage (`%`) and whether tiered by store type/category.
  - `OPEN DECISION`: Commission calculation basis and treatment of shipping fees and taxes.
  - `OPEN DECISION`: Refund, cancellation, and chargeback commission adjustment policies.
  - `OPEN DECISION`: Payment provider selection, regional eligibility, and merchant settlement/payout schedule (direct split vs. scheduled payout).
  - `OPEN DECISION`: Who absorbs payment processing fees.
  - `OPEN DECISION`: Shipping/logistics architecture (merchant self-ship with tracking numbers vs. integrated carrier APIs).
- **Explicit Phase Exit Criteria:** Owner-approved commercial/payment rules implemented verbatim, sandbox payment/refund/commission/shipping lifecycle verified end-to-end with idempotency and signature tests passing, cost implications documented, and owner sign-off received.

---

## Phase R11 — Multiplayer Instances
- **Objectives:** Enable genuine server-authoritative multiplayer via **multiple concurrent instances of the same Mega Mall world** (e.g., `Rezvok Mall — Instance 01`, `02`, `03`), where player presence and real-time movement are isolated per instance while all instances share the single authoritative marketplace (stores, products, prices, inventory, orders).
- **Scope:**
  - **Launcher Multiplayer UI:** Live instance browser displaying genuine server-reported instance list, real occupancy counts, and connection status (zero fake instances or fabricated player counts).
  - **Real-Time Instance Infrastructure:** Genuine server-side synchronization backend (e.g., Cloudflare Durable Objects / WebSocket rooms or approved equivalent — cost and tier evaluated before provisioning).
  - **Player Replication:** Networked avatar spawning, movement interpolation, skin/appearance synchronization, floor/zone interest management (only replicate nearby players on the same floor/zone), and graceful join/leave/disconnect cleanup.
  - **Shared Commerce Consistency:** Purchasing or stock depletion in Instance 01 immediately reflects authoritative stock across Instances 02 and 03 via the shared Workers/D1 backend.
- **Dependencies:** Approved Phase R10; owner authorization of real-time server infrastructure & operating cost model; resolution of multiplayer capacity/social Open Decisions.
- **Expected Deliverables:**
  - Server-authoritative Multiplayer Instance service & WebSocket protocol with Zod-validated message schemas.
  - Launcher `Multiplayer` menu wired to real live instance discovery & join/leave flow.
  - Client-side remote avatar pool with interpolation, LOD culling, and strict disposal on disconnect/zone exit.
  - Instance administration visibility in Admin Control Center (live real occupancy, instance health, moderation kick/mute hooks).
- **Technical Implementation Requirements:**
  - Interest management by floor and zone so clients never receive updates for players across the entire 8-floor Mega Mall.
  - Reconnection backoff, heartbeat/timeout eviction, and graceful fallback to Singleplayer if multiplayer services are unavailable.
  - Strict caps on simultaneous rendered remote avatars + avatar LODs to protect Desktop 60 FPS / Android 30 FPS targets.
- **Security Requirements:**
  - Authenticated or rate-limited WebSocket handshakes; server-side validation of movement speed/bounds and message rates (anti-flood/anti-teleport).
  - Strict isolation between instance ephemeral state and authoritative D1 commerce transactions.
  - Abuse/harassment moderation hooks (block/report/kick) before enabling any social chat if later approved.
- **Testing & Acceptance Criteria:**
  - Multi-client automated load & synchronization tests verifying isolated instance state (`Instance 01` players invisible in `Instance 02`), shared inventory updates across instances, and clean disconnect resource disposal.
  - Browser multi-tab/multi-client verification showing real-time movement sync, zero console errors, and accurate live instance counts.
- **Known Risks:** WebSocket/Durable Objects recurring cost scaling with concurrent users; mobile GPU/CPU degradation when many customized avatars cluster in the Grand Atrium.
- **Unresolved Decisions:**
  - `OPEN DECISION`: Maximum players per mall instance.
  - `OPEN DECISION`: Automatic load-balanced instance assignment vs. manual instance selection (or both).
  - `OPEN DECISION`: Friend lists, friend invitations, and private/invite-only instances.
  - `OPEN DECISION`: Instance auto-scaling lifecycle (spin-up/spin-down thresholds) and monthly cost ceiling.
  - `OPEN DECISION`: Whether player-to-player text/voice chat is in scope or excluded.
- **Explicit Phase Exit Criteria:** Genuine multi-instance synchronization verified across multiple real clients, shared authoritative marketplace consistency proven, rate-limiting/security tests passed, cost profile approved, and owner sign-off received.

---

## Phase R12 — NPC & Advanced Experiences
- **Objectives:** Enhance mall liveliness and customer utility with structured non-player characters (mall concierges, store attendants where authorized), interactive events/experiences in `L7`/`L8` (Community & Entertainment districts), and optional AI-assisted discovery features strictly scoped and approved by the owner.
- **Scope:**
  - Lightweight, LOD-aware ambient/service NPCs (e.g., Grand Atrium concierge/wayfinding guide, optional merchant store-attendant presets) that never impersonate real human players or fake marketplace activity.
  - Interactive district experiences for `L7` (Community & Events) and `L8` (Entertainment & Experiences) aligned with finalized floor plans.
  - Optional server-proxied AI shopping/wayfinding concierge **only if explicitly approved** with clear API cost ceilings (never exposing API keys in frontend).
- **Dependencies:** Approved Phase R11 (or approved standalone after R6/R8 if owner decouples NPCs from multiplayer); explicit owner decision on AI vs. deterministic NPC scope and costs.
- **Expected Deliverables:**
  - Modular NPC behavior & instanced/LOD animation manager integrated with `ZoneStreamController` (NPCs unload cleanly with their zones).
  - Deterministic interactive mall concierge / wayfinding helper backed by real store/floor directory data from D1.
  - Approved interactive experiences for `L7`/`L8` zones.
- **Technical Implementation Requirements:**
  - Strict CPU/draw-call budgets for NPCs; pause/cull off-screen and out-of-zone NPCs automatically.
  - Clearly label NPCs as virtual guides/attendants — never disguise NPCs as live shoppers or fake multiplayer occupancy.
  - Any external LLM/AI service must run server-side behind rate limits and explicit budget guards.
- **Security Requirements:**
  - Prompt-injection safeguards and strict read-only data scoping if any AI concierge queries real store/product data; zero frontend API keys.
  - Prevent NPC interaction payloads from mutating orders, carts, or merchant data without explicit user action.
- **Testing & Acceptance Criteria:**
  - Unit tests for NPC zone lifecycle, deterministic wayfinding queries, and rate-limiting.
  - Browser verification confirming NPCs spawn/dispose cleanly across floor transitions without memory leaks or frame-time regression.
- **Known Risks:** Skinned mesh/animation overhead hurting Android 30 FPS target; recurring per-token AI costs if AI features are enabled without strict quotas.
- **Unresolved Decisions:**
  - `OPEN DECISION`: Scope of NPCs (deterministic wayfinding guides only vs. merchant-configurable store attendants vs. ambient crowds).
  - `OPEN DECISION`: Whether AI-assisted concierge features are included and their monthly API cost cap.
  - `OPEN DECISION`: Specific interactive entertainment/community mini-experiences planned for `L7` and `L8`.
- **Explicit Phase Exit Criteria:** Approved NPC and district experiences verified with clean zone disposal, honest labeling, passing tests/browser checks, approved operating costs, and owner sign-off.

---

## Phase R13 — Production & Release
- **Objectives:** Harden security, complete real-device desktop and Android performance profiling, finalize observability/backups/DR, remove unused template dependencies, verify legal/compliance readiness, and prepare `https://rezvok.com` for owner-authorized production deployment.
- **Scope:**
  - **Real-Device Performance Verification:** Benchmark real desktop GPUs against the **60 FPS** target and real physical Android devices against the **30 FPS** target across `B1`–`L8` streaming, Store interiors, and Multiplayer instances; tune LODs/textures/budgets until targets are genuinely met or documented honestly.
  - **Security & Penetration Hardening:** Full security audit across Auth, Guest-to-Account cart merge, Merchant tenant isolation, Admin RBAC, Payment webhooks, R2 asset validation, CORS/CSP headers, and rate limits.
  - **Operational Readiness:** Automated D1 backups/restore drill, R2 lifecycle rules, structured error/uptime monitoring, incident runbooks, dependency cleanup (removing unused starter packages), and production Cloudflare Pages + Workers + D1 + R2 + Queues configuration on `rezvok.com`.
  - **Deployment Gate:** Execute production deployment **only after** explicit written owner authorization.
- **Dependencies:** Approved Phases R0–R12 (or owner-approved MVP cutline if R11/R12 are staged post-launch); physical Android and desktop test hardware; finalized production budget and legal terms.
- **Expected Deliverables:**
  - Real-device Desktop & Android Performance Benchmark Report (measured FPS, memory, load times, thermal/battery notes).
  - Security Audit & Remediation Report (zero open critical/high vulnerabilities).
  - Production Operations Runbook (backups, rollback, secret rotation, cost alerts, incident response).
  - Production Release Candidate verified in staging and ready for owner-authorized cutover to `https://rezvok.com`.
- **Technical Implementation Requirements:**
  - Strict Content-Security-Policy (CSP), HSTS, CORS allowlist (`https://rezvok.com`), and source-map hygiene.
  - Zero `DataOrigin.Test` records leaked into production D1/R2 environments.
  - Verified automated CI checks (`typecheck`, `test`, `build`, Worker bundle check, migration dry-run).
- **Security Requirements:**
  - Independent verification of all OWASP Web/API Top 10 controls, secret rotation procedures, DDoS/WAF rules on Cloudflare, and financial ledger reconciliation checks.
- **Testing & Acceptance Criteria:**
  - 100% pass across automated unit, integration, security/RBAC, and E2E suites.
  - Verified real-device desktop (60 FPS target) and physical Android (30 FPS target) QA sign-off.
  - Verified D1 backup & restore test in staging.
- **Known Risks:** Real Android browser WebGL memory limits (`OOM` tab kills) under long multi-floor sessions; unexpected Cloudflare usage spikes without billing caps/alerts.
- **Unresolved Decisions:**
  - `OPEN DECISION`: Production Cloudflare tier selection, billing alerts, and monthly operating cost ceiling.
  - `OPEN DECISION`: Production launch cutline (whether R11 Multiplayer and R12 NPCs launch in v1.0 release or post-launch wave).
  - `OPEN DECISION`: Legal/compliance readiness (Terms of Service, Privacy Policy, Merchant Agreement, regional e-commerce/tax compliance).
- **Explicit Phase Exit Criteria:** Security audit clean, real-device desktop & Android benchmarks verified, staging soak & backup drills passed, operating costs approved, and explicit owner deployment authorization granted.

---

## Master Open Decisions Register (`OPEN DECISION`)

No engineer or development session may invent answers for the items below. Each item must be explicitly resolved by the project owner before its blocking phase begins:

| ID | Category | Unresolved Decision (`OPEN DECISION`) | Blocking Phase(s) |
| --- | --- | --- | --- |
| OD-01 | Architecture | Exact Mega Mall building width, length, and total height. | R2, R3, R4 |
| OD-02 | Architecture | Exact floor area, floor-to-floor height, and clear ceiling height for `B1` and `L1–L8` (replaces Phase 2.3 provisional `4.8m`). | R2, R4 |
| OD-03 | Architecture | Exact central multi-floor atrium void dimensions and wing spans. | R2, R4 |
| OD-04 | Architecture | Underground floor count (`B1` only vs. `B2+`), footprint dimensions, and parking capacity. | R2, R3, R4 |
| OD-05 | Architecture | Final floor function assignments (`B1`, `L1–L8`), store capacity per floor, and store-tier mix. | R2, R4, R5 |
| OD-06 | Launcher & UX | Supported languages, Business/Admin link placement in Launcher, and default player camera mode (3rd-person vs. toggleable). | R1, R6 |
| OD-07 | Guest & Account | Guest cart persistence mechanism/TTL, guest character persistence, guest-to-account merge rules, and account recovery policies. | R6, R8 |
| OD-08 | Merchant System | Merchant store-design freedom (curated modular catalog vs. custom 3D GLB uploads) and 3D upload technical limits. | R5, R7 |
| OD-09 | Merchant System | Business verification requirements, store approval workflow, and product moderation rules. | R7, R9 |
| OD-10 | Governance | Admin role granularity (single admin vs. sub-roles) and audit log retention/export policy. | R9 |
| OD-11 | Revenue & Payments | Commission percentage (`%`), calculation basis, and treatment of shipping fees and taxes. | R10 |
| OD-12 | Revenue & Payments | Payment provider selection, regional marketplace eligibility, processing-fee responsibility, and merchant settlement/payout schedule. | R10 |
| OD-13 | Revenue & Payments | Refund, cancellation, and chargeback commission adjustment policies. | R10 |
| OD-14 | Logistics | Shipping and fulfillment model (merchant self-ship tracking vs. integrated carrier APIs). | R10 |
| OD-15 | Multiplayer | Maximum players per instance, auto vs. manual instance selection, friends/invitations, private instances, chat scope, and instance lifecycle rules. | R11 |
| OD-16 | NPC & Experiences | NPC scope (deterministic guides vs. store attendants vs. AI concierge + API budget) and `L7`/`L8` interactive experiences. | R12 |
| OD-17 | Production & Cost | Production Cloudflare service tiers, operating cost ceiling, launch cutline (with/without R11–R12), and legal/tax compliance terms. | R7, R11, R13 |
