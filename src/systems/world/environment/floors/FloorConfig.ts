/**
 * Provisional configuration and reusable architectural contracts for Rezvok
 * Shopping Mall multi-level floors, corridors, escalators, and elevators (Phase 2.3).
 *
 * IMPORTANT: All measurements below are PROVISIONAL architectural prototypes.
 * The project owner has NOT finalized total mall floor count, final floor names,
 * final floor-to-floor heights, overall mall dimensions, or tenant allocations.
 *
 * Kept free of Babylon.js imports so invariants can be unit-tested in Node.
 */

import { MALL_LOBBY_SPEC } from '../config.ts';

export interface ProvisionalNotice {
  readonly isProvisional: true;
  readonly ownerApproved: false;
  readonly note: string;
}

export interface CorridorSegmentDefinition {
  readonly id: string;
  readonly orientation: 'north-south' | 'east-west';
  /** World X center of the walkable corridor slab (meters). */
  readonly centerX: number;
  /** World Z center of the walkable corridor slab (meters). */
  readonly centerZ: number;
  /** Slab width along X (meters). */
  readonly widthX: number;
  /** Slab depth along Z (meters). */
  readonly depthZ: number;
  /** Clear pedestrian walkway width (meters). */
  readonly clearWalkwayWidth: number;
  /** Reserved depth along outer perimeter for future storefronts (meters). */
  readonly futureStorefrontSetback: number;
  /** Outer perimeter wall side if future storefront bays face this corridor. */
  readonly outerPerimeterSide?: 'west' | 'east' | 'north';
}

export interface AtriumRailingSpan {
  readonly id: string;
  readonly axis: 'x' | 'z';
  readonly start: number;
  readonly end: number;
  readonly fixedCoord: number;
}

export interface FloorSupportColumn {
  readonly id: string;
  readonly x: number;
  readonly z: number;
}

export interface FloorExtensionAnchor {
  readonly id: string;
  readonly kind: 'corridor-connection' | 'vertical-circulation' | 'future-storefront-zone';
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface MallFloorDefinition {
  readonly id: string;
  readonly provisionalLabel: string;
  readonly elevationY: number;
  readonly slabThickness: number;
  readonly clearCeilingHeight: number;
  readonly railingHeight: number;
  readonly corridors: readonly CorridorSegmentDefinition[];
  readonly railingSpans: readonly AtriumRailingSpan[];
  readonly supportColumns: readonly FloorSupportColumn[];
  readonly extensionAnchors: readonly FloorExtensionAnchor[];
}

export interface EscalatorUnitConfig {
  readonly id: string;
  readonly centerZ: number;
}

export interface EscalatorBankConfig {
  readonly metadata: ProvisionalNotice;
  readonly id: string;
  readonly isOperational: false;
  readonly fromElevationY: number;
  readonly toElevationY: number;
  /** World X where inclined truss begins at bottom landing (meters). */
  readonly inclineStartX: number;
  /** World X where inclined truss meets upper landing (meters). */
  readonly inclineEndX: number;
  /** Horizontal landing plate length at bottom and top (meters). */
  readonly landingLength: number;
  readonly unitWidth: number;
  readonly dividerWidth: number;
  readonly stepCount: number;
  readonly balustradeHeight: number;
  readonly trussDepth: number;
  readonly units: readonly EscalatorUnitConfig[];
}

export interface ElevatorCoreConfig {
  readonly metadata: ProvisionalNotice;
  readonly id: string;
  readonly isOperational: false;
  readonly centerX: number;
  /** World Z of the south-facing elevator door front plane (meters). */
  readonly frontZ: number;
  readonly shaftDepth: number;
  readonly shaftCount: number;
  readonly shaftWidth: number;
  readonly dividerWidth: number;
  readonly doorWidth: number;
  readonly doorHeight: number;
  readonly totalShaftHeight: number;
  readonly servedElevationsY: readonly number[];
  readonly lobbyApronDepth: number;
}

export const PROVISIONAL_FLOOR_SYSTEM_CONFIG = {
  metadata: {
    isProvisional: true,
    ownerApproved: false,
    note: 'Provisional Phase 2.3 vertical prototype measurements; final floor count, names, heights, and store zones await project owner approval.',
  } satisfies ProvisionalNotice,
  groundElevationY: 0,
  provisionalFloorToFloorHeight: 4.8,
  slabThickness: 0.42,
  railingHeight: 1.1,
  atriumVoidHalfWidth: 5.4,
  westEastDeckStartZ: -7.6,
  westEastDeckEndZ: 13.85,
  northBridgeStartZ: 9.8,
  northBridgeEndZ: 13.85,
  outerDeckHalfWidth: 12.6,
  corridorClearWalkwayWidth: 4.8,
  futureStorefrontSetback: 2.0,
} as const;

const UPPER_Y = PROVISIONAL_FLOOR_SYSTEM_CONFIG.provisionalFloorToFloorHeight;
const SLAB_H = PROVISIONAL_FLOOR_SYSTEM_CONFIG.slabThickness;
const INNER_X = PROVISIONAL_FLOOR_SYSTEM_CONFIG.atriumVoidHalfWidth; // 5.4
const OUTER_X = PROVISIONAL_FLOOR_SYSTEM_CONFIG.outerDeckHalfWidth; // 12.6
const SIDE_DECK_WIDTH = OUTER_X - INNER_X; // 7.2
const SIDE_DECK_CENTER_X = INNER_X + SIDE_DECK_WIDTH / 2; // 9.0
const SIDE_START_Z = PROVISIONAL_FLOOR_SYSTEM_CONFIG.westEastDeckStartZ; // -7.6
const SIDE_END_Z = PROVISIONAL_FLOOR_SYSTEM_CONFIG.westEastDeckEndZ; // 13.85
const NORTH_START_Z = PROVISIONAL_FLOOR_SYSTEM_CONFIG.northBridgeStartZ; // 9.8
const NORTH_END_Z = PROVISIONAL_FLOOR_SYSTEM_CONFIG.northBridgeEndZ; // 13.85

/**
 * Single representative upper-floor prototype connected to the Phase 2.2 Main Lobby.
 * Demonstrates reusable floor architecture without fixing a final total floor count
 * or inventing final floor names.
 */
export const REPRESENTATIVE_UPPER_FLOOR_DEF: MallFloorDefinition = {
  id: 'representative-upper-level',
  provisionalLabel: 'Representative Upper Level (Provisional)',
  elevationY: UPPER_Y,
  slabThickness: SLAB_H,
  clearCeilingHeight: MALL_LOBBY_SPEC.ceilingHeight - UPPER_Y,
  railingHeight: PROVISIONAL_FLOOR_SYSTEM_CONFIG.railingHeight,
  corridors: [
    {
      id: 'upper-west-corridor',
      orientation: 'north-south',
      centerX: -SIDE_DECK_CENTER_X,
      centerZ: (SIDE_START_Z + SIDE_END_Z) / 2,
      widthX: SIDE_DECK_WIDTH,
      depthZ: SIDE_END_Z - SIDE_START_Z,
      clearWalkwayWidth: PROVISIONAL_FLOOR_SYSTEM_CONFIG.corridorClearWalkwayWidth,
      futureStorefrontSetback: PROVISIONAL_FLOOR_SYSTEM_CONFIG.futureStorefrontSetback,
      outerPerimeterSide: 'west',
    },
    {
      id: 'upper-east-corridor',
      orientation: 'north-south',
      centerX: SIDE_DECK_CENTER_X,
      centerZ: (SIDE_START_Z + SIDE_END_Z) / 2,
      widthX: SIDE_DECK_WIDTH,
      depthZ: SIDE_END_Z - SIDE_START_Z,
      clearWalkwayWidth: PROVISIONAL_FLOOR_SYSTEM_CONFIG.corridorClearWalkwayWidth,
      futureStorefrontSetback: PROVISIONAL_FLOOR_SYSTEM_CONFIG.futureStorefrontSetback,
      outerPerimeterSide: 'east',
    },
    {
      id: 'upper-north-bridge-corridor',
      orientation: 'east-west',
      centerX: 0,
      centerZ: (NORTH_START_Z + NORTH_END_Z) / 2,
      widthX: INNER_X * 2,
      depthZ: NORTH_END_Z - NORTH_START_Z,
      clearWalkwayWidth: NORTH_END_Z - NORTH_START_Z - 0.5,
      futureStorefrontSetback: 0,
      outerPerimeterSide: 'north',
    },
  ],
  railingSpans: [
    // South end-caps of West and East upper galleries facing the entrance glass facade
    { id: 'west-south-end', axis: 'x', start: -OUTER_X + 0.35, end: -INNER_X, fixedCoord: SIDE_START_Z + 0.08 },
    { id: 'east-south-end', axis: 'x', start: INNER_X, end: OUTER_X - 0.35, fixedCoord: SIDE_START_Z + 0.08 },
    // West atrium edge running full length from south balcony corner to north bridge
    { id: 'west-atrium-edge', axis: 'z', start: SIDE_START_Z + 0.08, end: NORTH_START_Z, fixedCoord: -INNER_X - 0.06 },
    // East atrium edge split cleanly around the upper escalator arrival opening (z = 6.25..9.35)
    { id: 'east-atrium-south', axis: 'z', start: SIDE_START_Z + 0.08, end: 6.25, fixedCoord: INNER_X + 0.06 },
    { id: 'east-atrium-north', axis: 'z', start: 9.35, end: NORTH_START_Z, fixedCoord: INNER_X + 0.06 },
    // North bridge overlook railing facing south across the central atrium & reception
    { id: 'north-bridge-overlook', axis: 'x', start: -INNER_X, end: INNER_X, fixedCoord: NORTH_START_Z + 0.08 },
  ],
  supportColumns: [
    { id: 'west-col-south', x: -5.75, z: -7.2 },
    { id: 'west-col-mid-south', x: -5.75, z: -1.6 },
    { id: 'west-col-mid-north', x: -5.75, z: 4.8 },
    { id: 'west-col-north', x: -5.75, z: 10.1 },
    { id: 'east-col-south', x: 5.75, z: -7.2 },
    { id: 'east-col-mid-south', x: 5.75, z: -1.6 },
    { id: 'east-col-mid-north', x: 5.75, z: 4.8 },
    { id: 'east-col-north', x: 5.75, z: 10.1 },
  ],
  extensionAnchors: [
    { id: 'anchor-west-storefront-zone', kind: 'future-storefront-zone', x: -11.4, y: UPPER_Y, z: 2.0 },
    { id: 'anchor-east-storefront-zone', kind: 'future-storefront-zone', x: 11.4, y: UPPER_Y, z: 2.0 },
    { id: 'anchor-north-concourse-extension', kind: 'corridor-connection', x: 0, y: UPPER_Y, z: NORTH_END_Z },
    { id: 'anchor-upper-escalator-landing', kind: 'vertical-circulation', x: INNER_X, y: UPPER_Y, z: 7.8 },
    { id: 'anchor-upper-elevator-lobby', kind: 'vertical-circulation', x: -8.1, y: UPPER_Y, z: 10.8 },
  ],
};

/**
 * Paired static architectural escalator bank ascending from Ground Lobby (y = 0)
 * to the East Upper Corridor edge (x = +5.4, y = 4.8m).
 */
export const PROVISIONAL_ESCALATOR_CONFIG: EscalatorBankConfig = {
  metadata: {
    isProvisional: true,
    ownerApproved: false,
    note: 'Provisional paired static escalator geometry sized for the 4.8m representative upper-floor prototype; non-operational in Phase 2.3.',
  },
  id: 'lobby-to-upper-escalator-bank',
  isOperational: false,
  fromElevationY: PROVISIONAL_FLOOR_SYSTEM_CONFIG.groundElevationY,
  toElevationY: UPPER_Y,
  inclineStartX: -2.0,
  inclineEndX: 5.2,
  landingLength: 1.35,
  unitWidth: 1.28,
  dividerWidth: 0.28,
  stepCount: 24,
  balustradeHeight: 1.0,
  trussDepth: 0.62,
  units: [
    { id: 'escalator-south', centerZ: 7.02 },
    { id: 'escalator-north', centerZ: 8.58 },
  ],
};

/**
 * Static twin-shaft architectural elevator core anchored along the North-West
 * bay, vertically aligned between Ground Lobby (y = 0) and Representative Upper
 * Floor (y = 4.8m).
 */
export const PROVISIONAL_ELEVATOR_CONFIG: ElevatorCoreConfig = {
  metadata: {
    isProvisional: true,
    ownerApproved: false,
    note: 'Provisional twin-shaft static elevator installation aligned to Ground Lobby and representative upper level; non-operational in Phase 2.3.',
  },
  id: 'northwest-elevator-core',
  isOperational: false,
  centerX: -8.1,
  frontZ: 11.95,
  shaftDepth: 1.9,
  shaftCount: 2,
  shaftWidth: 2.15,
  dividerWidth: 0.34,
  doorWidth: 1.36,
  doorHeight: 2.35,
  totalShaftHeight: MALL_LOBBY_SPEC.ceilingHeight,
  servedElevationsY: [PROVISIONAL_FLOOR_SYSTEM_CONFIG.groundElevationY, UPPER_Y],
  lobbyApronDepth: 1.85,
};

/**
 * Computes the escalator inclination angle in degrees for validation tests.
 */
export function computeEscalatorSlopeDegrees(config: EscalatorBankConfig): number {
  const rise = config.toElevationY - config.fromElevationY;
  const run = config.inclineEndX - config.inclineStartX;
  return (Math.atan2(rise, run) * 180) / Math.PI;
}

/**
 * Verifies that every elevator served floor matches a known floor elevation.
 */
export function verifyElevatorVerticalAlignment(
  config: ElevatorCoreConfig,
  floorElevations: readonly number[],
): boolean {
  return config.servedElevationsY.every((servedY) =>
    floorElevations.some((floorY) => Math.abs(floorY - servedY) < 0.001),
  );
}
