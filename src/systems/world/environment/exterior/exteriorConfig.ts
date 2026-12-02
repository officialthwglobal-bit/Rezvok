/**
 * Provisional Architectural Specification for the Rezvok Mega Mall Exterior &
 * Playable Arrival Forecourt (Phase R3).
 *
 * IMPORTANT: All exterior massing dimensions remain PROVISIONAL engineering
 * defaults aligned with the unapproved Phase R2 masterplan target envelope.
 * Preserves all Phase 2.2/2.3 entrance, lobby, and +4.8m gallery coordinates.
 *
 * Kept free of Babylon.js imports so layout, spawn clearance, and collision
 * alignment can be deterministically unit-tested in Node.
 */

import { MALL_LOBBY_SPEC } from '../config.ts';

export interface ExteriorVector3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface ExteriorPlanterPlacement {
  readonly id: string;
  readonly centerX: number;
  readonly centerZ: number;
  readonly widthX: number;
  readonly depthZ: number;
  readonly height: number;
  readonly hasTree: boolean;
}

export interface ExteriorBenchPlacement {
  readonly id: string;
  readonly centerX: number;
  readonly centerZ: number;
  readonly widthX: number;
  readonly depthZ: number;
}

export const MEGA_MALL_EXTERIOR_SPEC = {
  isProvisional: true as const,
  ownerApproved: false as const,
  architecturalDirection: 'Original contemporary Malaysian mega-mall identity (tropical modernist stone, bronze, glass & warm architectural soffit lighting)',

  /** Overall articulated south facade width (stays within the provisional 180m masterplan X span). */
  facadeTotalWidthX: 156,
  /** Depth of the exterior wing shell massing behind the south facade plane (Z = -12 toward +Z). */
  wingMassingDepthZ: 48,
  /** Main retail wing parapet elevation above L1 ground (provisional multi-floor visual scale). */
  wingHeightY: 28.4,
  /** Central Grand Atrium glazed lantern crown height rising above the preserved lobby. */
  atriumCrownTopY: 35.2,
  /** Central atrium crown width spanning directly over the preserved entrance lobby. */
  atriumCrownWidthX: 34,
  /** South facade alignment plane anchored cleanly to Phase 2.2 entranceZ (-12m). */
  facadePlaneZ: MALL_LOBBY_SPEC.entranceZ,

  /** Playable pedestrian arrival forecourt boundaries (meters). */
  playablePlaza: {
    minX: -36,
    maxX: 36,
    minZ: -40,
    maxZ: MALL_LOBBY_SPEC.entranceZ,
  },

  /** Validated open player spawn point outside the main entrance facing +Z into the mall. */
  playerSpawn: {
    position: { x: 0, y: 0, z: -28.0 } satisfies ExteriorVector3,
    /** Yaw = 0 faces +Z (straight through the open Rezvok Main Entrance into the Lobby). */
    yawRad: 0,
  },

  /** Clear walk-through doorway half-width matching the Phase 2.2 open sliding doors. */
  entrancePortalHalfWidthX: 2.95,

  /** Sculpted tropical planters framing the grand arrival promenade & plaza flanks. */
  planters: [
    // Flanking the central arrival promenade (leaving a wide 12m unobstructed walkway!)
    { id: 'plaza-planter-sw-near', centerX: -10.5, centerZ: -21.5, widthX: 4.4, depthZ: 3.2, height: 0.78, hasTree: true },
    { id: 'plaza-planter-se-near', centerX: 10.5, centerZ: -21.5, widthX: 4.4, depthZ: 3.2, height: 0.78, hasTree: true },
    { id: 'plaza-planter-sw-mid', centerX: -10.5, centerZ: -31.0, widthX: 4.4, depthZ: 3.2, height: 0.78, hasTree: true },
    { id: 'plaza-planter-se-mid', centerX: 10.5, centerZ: -31.0, widthX: 4.4, depthZ: 3.2, height: 0.78, hasTree: true },
    // Outer wing landscape planters anchoring west & east edges of the playable forecourt
    { id: 'plaza-planter-west-wing', centerX: -26.5, centerZ: -19.5, widthX: 6.4, depthZ: 3.8, height: 0.84, hasTree: true },
    { id: 'plaza-planter-east-wing', centerX: 26.5, centerZ: -19.5, widthX: 6.4, depthZ: 3.8, height: 0.84, hasTree: true },
    { id: 'plaza-planter-west-south', centerX: -26.5, centerZ: -31.5, widthX: 6.4, depthZ: 3.8, height: 0.84, hasTree: true },
    { id: 'plaza-planter-east-south', centerX: 26.5, centerZ: -31.5, widthX: 6.4, depthZ: 3.8, height: 0.84, hasTree: true },
  ] as readonly ExteriorPlanterPlacement[],

  /** Low architectural granite & warm-oak plaza benches beside the promenade planters. */
  benches: [
    { id: 'plaza-bench-west-1', centerX: -7.1, centerZ: -26.2, widthX: 0.9, depthZ: 3.2 },
    { id: 'plaza-bench-east-1', centerX: 7.1, centerZ: -26.2, widthX: 0.9, depthZ: 3.2 },
    { id: 'plaza-bench-west-2', centerX: -18.5, centerZ: -25.5, widthX: 3.2, depthZ: 0.9 },
    { id: 'plaza-bench-east-2', centerX: 18.5, centerZ: -25.5, widthX: 3.2, depthZ: 0.9 },
  ] as readonly ExteriorBenchPlacement[],

  /** Exterior illuminated architectural wayfinding pylons flanking the forecourt entrance. */
  wayfindingPylons: [
    { id: 'plaza-pylon-west', centerX: -14.8, centerZ: -26.5, widthX: 1.5, depthZ: 0.55, height: 3.8 },
    { id: 'plaza-pylon-east', centerX: 14.8, centerZ: -26.5, widthX: 1.5, depthZ: 0.55, height: 3.8 },
  ] as readonly {
    readonly id: string;
    readonly centerX: number;
    readonly centerZ: number;
    readonly widthX: number;
    readonly depthZ: number;
    readonly height: number;
  }[],

  /** Repeated architectural facade louvers, bollards, and lamp posts (instanced in Babylon.js). */
  instancingCounts: {
    wingSunFinsPerSide: 22,
    plazaBollards: 28,
    plazaLampPosts: 10,
  },
} as const;
