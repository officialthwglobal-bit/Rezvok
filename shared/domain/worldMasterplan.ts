/**
 * Canonical Rezvok Mega Mall Masterplan & Spatial World Contracts (Phase R2).
 *
 * Runtime-neutral: zero DOM, React, Babylon.js, Node, or Cloudflare runtime imports.
 * Shared across Rezvok World, future Business Portal store-slot assignment,
 * Admin Control Center world configuration, and Cloudflare Workers backend.
 *
 * All default building dimensions remain PROVISIONAL engineering defaults
 * (`isProvisional: true`, `ownerApproved: false`) until finalized by the project owner.
 */

export type FloorId = 'B1' | 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6' | 'L7' | 'L8';

export const CANONICAL_FLOOR_IDS: readonly FloorId[] = [
  'B1',
  'L1',
  'L2',
  'L3',
  'L4',
  'L5',
  'L6',
  'L7',
  'L8',
] as const;

/**
 * Contiguous vertical rank table for floor-distance math (prevents the B1=-1 / L1=1 gap).
 * Preserves public FloorId values and world elevations unchanged.
 */
export const CANONICAL_FLOOR_RANK: Readonly<Record<FloorId, number>> = {
  B1: 0,
  L1: 1,
  L2: 2,
  L3: 3,
  L4: 4,
  L5: 5,
  L6: 6,
  L7: 7,
  L8: 8,
} as const;

/**
 * Returns the exact contiguous floor separation between two canonical floors
 * (e.g. B1 <-> L1 = 1, L1 <-> L2 = 1, B1 <-> L2 = 2, L1 <-> L8 = 7).
 */
export function computeFloorDistance(floorA: FloorId, floorB: FloorId): number {
  return Math.abs(CANONICAL_FLOOR_RANK[floorA] - CANONICAL_FLOOR_RANK[floorB]);
}

export type ZoneId =
  | 'grand-arrival'
  | 'central-grand-atrium'
  | 'retail-wing-a'
  | 'retail-wing-b'
  | 'dining-district'
  | 'entertainment-district'
  | 'community-district'
  | 'services-district'
  | 'back-of-house-logistics';

export const CANONICAL_ZONE_IDS: readonly ZoneId[] = [
  'grand-arrival',
  'central-grand-atrium',
  'retail-wing-a',
  'retail-wing-b',
  'dining-district',
  'entertainment-district',
  'community-district',
  'services-district',
  'back-of-house-logistics',
] as const;

export type ZoneAccessClass = 'public' | 'restricted-service';

export type ArchitectureImplementationStatus =
  | 'prototype-active'
  | 'planned-architecture';

export type VerticalCirculationKind =
  | 'escalator-bank'
  | 'passenger-elevator-core'
  | 'service-elevator-core'
  | 'public-stair-core'
  | 'service-stair-core';

export type ChunkResidenceClass =
  | 'persistent-core'
  | 'streamed-zone'
  | 'on-demand-interior';

export interface WorldCoordinatePoint {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface AxisAlignedBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly minZ: number;
  readonly maxZ: number;
}

export interface DimensionalAssumption {
  readonly id: string;
  readonly parameter: string;
  readonly provisionalValue: string;
  readonly rationale: string;
}

/**
 * Centrally configurable provisional engineering defaults for the integrated
 * Mega Mall building. Every floor elevation, zone bounding volume, and streaming
 * chunk derives from this single configuration object.
 */
export interface WorldDimensionSpec {
  readonly isProvisional: true;
  readonly ownerApproved: false;
  readonly unit: 'meters';
  /** Coordinate convention shared across all floors, zones, and engines. */
  readonly coordinateConvention: 'left-handed-y-up-babylon';
  /** Total footprint width along X (West Wing A + Central Atrium + East Wing B). */
  readonly buildingWidthX: number;
  /** Total footprint depth along Z (South Arrival threshold to North Logistics spine). */
  readonly buildingDepthZ: number;
  /** World Z coordinate where the main L1 arrival entrance facade sits (aligned to Phase 2.2). */
  readonly arrivalFacadeZ: number;
  /** Exterior arrival forecourt depth extending toward -Z from arrivalFacadeZ. */
  readonly arrivalPlazaDepthZ: number;
  /** Central Grand Atrium clear void width along X. */
  readonly grandAtriumWidthX: number;
  /** Central Grand Atrium span along Z. */
  readonly grandAtriumDepthZ: number;
  /** Primary north-south/east-west concourse clear walkway width. */
  readonly primaryConcourseWidth: number;
  /** Standard structural slab thickness across retail floors (meters). */
  readonly standardSlabThickness: number;
  /** Reinforced underground slab thickness for B1 (meters). */
  readonly basementSlabThickness: number;
  /** Floor-to-floor heights keyed by canonical FloorId (meters). */
  readonly floorHeights: Readonly<Record<FloorId, number>>;
  /** Back-of-house service corridor strip depth along the north perimeter (meters). */
  readonly backOfHouseDepthZ: number;
  /** Structural column bay grid module (meters). */
  readonly structuralGridModule: number;
}

export interface FloorStreamingMetadata {
  readonly chunkIds: readonly string[];
  readonly adjacentFloorIds: readonly FloorId[];
  readonly loadPriority: number;
  readonly maxConcurrentZoneChunks: number;
  readonly targetMemoryBudgetMb: number;
}

export interface MasterplanFloorMetadata {
  readonly id: FloorId;
  readonly label: string;
  readonly shortLabel: string;
  /** Integer level index: B1 = -1, L1 = 1 .. L8 = 8. */
  readonly levelIndex: number;
  /** World-space Y coordinate of the finished walking surface (meters). L1 = 0.0m. */
  readonly elevationY: number;
  /** Vertical distance to the next structural level (meters). */
  readonly floorToFloorHeight: number;
  /** Structural floor slab thickness (meters). */
  readonly slabThickness: number;
  /** Clear usable vertical headroom below structural slab above (meters). */
  readonly clearCeilingHeight: number;
  /** Provisional gross building floor plate area (square meters). */
  readonly grossAreaSqm: number;
  /** Provisional net usable interior area excluding exterior walls & shafts (square meters). */
  readonly usableAreaSqm: number;
  /** Provisional public concourse & atrium circulation area (square meters). */
  readonly circulationAreaSqm: number;
  /** Provisional commercial/functional target area (square meters). */
  readonly functionalTargetSqm: number;
  /** Connected vertical circulation core IDs serving this floor. */
  readonly verticalCirculationIds: readonly string[];
  /** Multi-floor and floor-local world zones present on this floor. */
  readonly zoneIds: readonly ZoneId[];
  /** World streaming metadata for this floor. */
  readonly streaming: FloorStreamingMetadata;
  /** Honest implementation state: never claim planned floors are built. */
  readonly implementationStatus: ArchitectureImplementationStatus;
  readonly implementationNote: string;
  readonly isProvisional: true;
  readonly ownerApproved: false;
}

export interface MasterplanZoneMetadata {
  readonly id: ZoneId;
  readonly code: string;
  readonly name: string;
  readonly description: string;
  readonly accessClass: ZoneAccessClass;
  /** Zones may span one or many floors in the shared world coordinate space. */
  readonly floorIds: readonly FloorId[];
  /** Enclosing world-space axis-aligned volume spanning all served floors. */
  readonly bounds: AxisAlignedBounds;
  readonly streamingGroup: string;
  readonly lodProfile: 'landmark-atrium' | 'retail-concourse' | 'high-bay-venue' | 'service-restricted';
  readonly verticalCirculationIds: readonly string[];
  readonly implementationStatus: ArchitectureImplementationStatus;
  readonly isProvisional: true;
  readonly ownerApproved: false;
}

export interface VerticalCirculationNode {
  readonly id: string;
  readonly kind: VerticalCirculationKind;
  readonly label: string;
  readonly worldX: number;
  readonly worldZ: number;
  readonly servedFloors: readonly FloorId[];
  readonly zoneIds: readonly ZoneId[];
  readonly accessClass: ZoneAccessClass;
  readonly isOperational: false;
  readonly isProvisional: true;
  readonly ownerApproved: false;
}

export interface ChunkPerformanceBudget {
  readonly maxDrawCalls: number;
  readonly maxTriangles: number;
  readonly maxTextureMemoryMb: number;
}

export interface WorldChunkDescriptor {
  readonly chunkId: string;
  readonly label: string;
  readonly floorId: FloorId;
  readonly zoneId: ZoneId;
  readonly bounds: AxisAlignedBounds;
  readonly residenceClass: ChunkResidenceClass;
  readonly loadPriority: number;
  /** True only when real 3D geometry is currently registered for this chunk. */
  readonly hasActiveRenderer: boolean;
  /** Future versioned GLB/texture manifest keys (empty until R3–R5/R7). */
  readonly assetManifestRefs: readonly string[];
  readonly budget: ChunkPerformanceBudget;
}

export interface MasterplanValidationIssue {
  readonly code: string;
  readonly message: string;
}

export interface MasterplanValidationResult {
  readonly valid: boolean;
  readonly issues: readonly MasterplanValidationIssue[];
}

export function isPointWithinBounds(
  point: WorldCoordinatePoint,
  bounds: AxisAlignedBounds,
  margin = 0,
): boolean {
  return (
    point.x >= bounds.minX - margin &&
    point.x <= bounds.maxX + margin &&
    point.y >= bounds.minY - margin &&
    point.y <= bounds.maxY + margin &&
    point.z >= bounds.minZ - margin &&
    point.z <= bounds.maxZ + margin
  );
}

export function distancePointToBounds(
  point: WorldCoordinatePoint,
  bounds: AxisAlignedBounds,
): number {
  const dx =
    point.x < bounds.minX
      ? bounds.minX - point.x
      : point.x > bounds.maxX
        ? point.x - bounds.maxX
        : 0;
  const dy =
    point.y < bounds.minY
      ? bounds.minY - point.y
      : point.y > bounds.maxY
        ? point.y - bounds.maxY
        : 0;
  const dz =
    point.z < bounds.minZ
      ? bounds.minZ - point.z
      : point.z > bounds.maxZ
        ? point.z - bounds.maxZ
        : 0;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * Validates floor metadata invariants: canonical 9-floor coverage (B1 + L1–L8),
 * monotonic world-space elevations, L1 datum at Y=0, positive clearances, and
 * non-empty zone/vertical-circulation references.
 */
export function validateFloorMetadata(
  floors: readonly MasterplanFloorMetadata[],
): MasterplanValidationResult {
  const issues: MasterplanValidationIssue[] = [];
  const seenIds = new Set<string>();

  for (const requiredId of CANONICAL_FLOOR_IDS) {
    if (!floors.some((f) => f.id === requiredId)) {
      issues.push({
        code: 'MISSING_FLOOR',
        message: `Required canonical floor "${requiredId}" is missing.`,
      });
    }
  }

  let previousElevation: number | null = null;
  for (const floor of floors) {
    if (seenIds.has(floor.id)) {
      issues.push({
        code: 'DUPLICATE_FLOOR_ID',
        message: `Duplicate floor ID "${floor.id}".`,
      });
    }
    seenIds.add(floor.id);

    if (floor.id === 'L1' && Math.abs(floor.elevationY) > 0.0001) {
      issues.push({
        code: 'INVALID_L1_DATUM',
        message: `L1 elevationY must sit at 0.0m world datum (found ${floor.elevationY}).`,
      });
    }

    if (floor.id === 'B1' && floor.elevationY >= 0) {
      issues.push({
        code: 'INVALID_B1_ELEVATION',
        message: `Underground B1 elevationY must be negative (found ${floor.elevationY}).`,
      });
    }

    if (previousElevation !== null && floor.elevationY <= previousElevation) {
      issues.push({
        code: 'NON_MONOTONIC_ELEVATION',
        message: `Floor "${floor.id}" elevation (${floor.elevationY}m) must exceed previous floor (${previousElevation}m).`,
      });
    }
    previousElevation = floor.elevationY;

    if (floor.floorToFloorHeight <= floor.slabThickness || floor.clearCeilingHeight <= 2.4) {
      issues.push({
        code: 'INVALID_FLOOR_CLEARANCE',
        message: `Floor "${floor.id}" has invalid vertical clearance (${floor.clearCeilingHeight}m).`,
      });
    }

    if (floor.usableAreaSqm <= 0 || floor.usableAreaSqm > floor.grossAreaSqm) {
      issues.push({
        code: 'INVALID_FLOOR_AREA',
        message: `Floor "${floor.id}" usableAreaSqm (${floor.usableAreaSqm}) must be > 0 and <= grossAreaSqm (${floor.grossAreaSqm}).`,
      });
    }

    if (floor.zoneIds.length === 0) {
      issues.push({
        code: 'FLOOR_WITHOUT_ZONES',
        message: `Floor "${floor.id}" must reference at least one world zone.`,
      });
    }

    if (floor.verticalCirculationIds.length === 0) {
      issues.push({
        code: 'FLOOR_WITHOUT_VERTICAL_CIRCULATION',
        message: `Floor "${floor.id}" must connect to at least one vertical circulation core.`,
      });
    }
  }

  return { valid: issues.length === 0, issues };
}

/**
 * Validates zone metadata invariants: all 9 required architectural districts
 * exist with stable IDs, valid bounds, valid served floors, and multi-floor capability.
 */
export function validateZoneMetadata(
  zones: readonly MasterplanZoneMetadata[],
  floors: readonly MasterplanFloorMetadata[],
): MasterplanValidationResult {
  const issues: MasterplanValidationIssue[] = [];
  const floorIdSet = new Set<FloorId>(floors.map((f) => f.id));
  const seenIds = new Set<string>();

  for (const requiredZone of CANONICAL_ZONE_IDS) {
    if (!zones.some((z) => z.id === requiredZone)) {
      issues.push({
        code: 'MISSING_ZONE',
        message: `Required canonical zone "${requiredZone}" is missing.`,
      });
    }
  }

  let multiFloorZoneCount = 0;
  for (const zone of zones) {
    if (seenIds.has(zone.id)) {
      issues.push({
        code: 'DUPLICATE_ZONE_ID',
        message: `Duplicate zone ID "${zone.id}".`,
      });
    }
    seenIds.add(zone.id);

    if (zone.floorIds.length === 0) {
      issues.push({
        code: 'ZONE_WITHOUT_FLOORS',
        message: `Zone "${zone.id}" must belong to at least one floor.`,
      });
    }
    if (zone.floorIds.length > 1) {
      multiFloorZoneCount += 1;
    }

    for (const floorId of zone.floorIds) {
      if (!floorIdSet.has(floorId)) {
        issues.push({
          code: 'ZONE_UNKNOWN_FLOOR',
          message: `Zone "${zone.id}" references unknown floor "${floorId}".`,
        });
      }
    }

    const { minX, maxX, minY, maxY, minZ, maxZ } = zone.bounds;
    if (maxX <= minX || maxY <= minY || maxZ <= minZ) {
      issues.push({
        code: 'INVALID_ZONE_BOUNDS',
        message: `Zone "${zone.id}" has degenerate axis-aligned bounds.`,
      });
    }
  }

  if (multiFloorZoneCount === 0) {
    issues.push({
      code: 'NO_MULTI_FLOOR_ZONES',
      message: 'Zone system must support zones spanning multiple floors.',
    });
  }

  return { valid: issues.length === 0, issues };
}
