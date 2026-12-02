/**
 * Unified 9-Level Floor Coordinate System (B1 + L1–L8) for Rezvok Mega Mall (Phase R2).
 *
 * All floors share a single continuous world coordinate space (`1 unit = 1 meter`,
 * `L1 = 0.0m`, `B1 < 0.0m`, `L2..L8 > 0.0m`). Pure TypeScript with zero Babylon.js
 * imports so all spatial math and coordinate transforms are unit-tested in Node.
 */

import {
  CANONICAL_FLOOR_IDS,
  type FloorId,
  type MasterplanFloorMetadata,
  type WorldCoordinatePoint,
  type WorldDimensionSpec,
  type ZoneId,
} from '../../../../shared/domain/worldMasterplan.ts';

interface FloorDefinitionTemplate {
  readonly id: FloorId;
  readonly label: string;
  readonly shortLabel: string;
  readonly levelIndex: number;
  readonly circulationRatio: number;
  readonly usableRatio: number;
  readonly zoneIds: readonly ZoneId[];
  readonly verticalCirculationIds: readonly string[];
  readonly loadPriority: number;
  readonly maxConcurrentZoneChunks: number;
  readonly targetMemoryBudgetMb: number;
  readonly implementationStatus: 'prototype-active' | 'planned-architecture';
  readonly implementationNote: string;
}

const FLOOR_TEMPLATES: readonly FloorDefinitionTemplate[] = [
  {
    id: 'B1',
    label: 'Basement 1 — Parking, Services & Logistics',
    shortLabel: 'B1',
    levelIndex: -1,
    circulationRatio: 0.34,
    usableRatio: 0.88,
    zoneIds: ['grand-arrival', 'services-district', 'back-of-house-logistics'],
    verticalCirculationIds: [
      'vc-atrium-escalator-east',
      'vc-atrium-passenger-lift-west',
      'vc-wing-a-lift-core',
      'vc-wing-b-lift-core',
      'vc-north-service-lift-core',
      'vc-north-service-stair-core',
    ],
    loadPriority: 2,
    maxConcurrentZoneChunks: 4,
    targetMemoryBudgetMb: 72,
    implementationStatus: 'planned-architecture',
    implementationNote: 'Masterplan coordinates and streaming slot defined; 3D architecture scheduled for Phase R4.',
  },
  {
    id: 'L1',
    label: 'Level 1 — Grand Arrival & Ground Concourse',
    shortLabel: 'L1',
    levelIndex: 1,
    circulationRatio: 0.38,
    usableRatio: 0.9,
    zoneIds: [
      'grand-arrival',
      'central-grand-atrium',
      'retail-wing-a',
      'retail-wing-b',
      'dining-district',
      'services-district',
      'back-of-house-logistics',
    ],
    verticalCirculationIds: [
      'vc-atrium-escalator-east',
      'vc-atrium-escalator-west',
      'vc-atrium-passenger-lift-west',
      'vc-wing-a-lift-core',
      'vc-wing-b-lift-core',
      'vc-public-stair-east',
      'vc-north-service-lift-core',
      'vc-north-service-stair-core',
    ],
    loadPriority: 0,
    maxConcurrentZoneChunks: 6,
    targetMemoryBudgetMb: 96,
    implementationStatus: 'prototype-active',
    implementationNote:
      'Legacy Phase 2.2/2.3 Entrance, Main Lobby, and +4.8m Upper Gallery prototype mounted at world origin (Y = 0.0m–9.6m); full wings and exterior facade scheduled for Phases R3–R4.',
  },
  {
    id: 'L2',
    label: 'Level 2 — Upper Atrium Gallery & Retail Concourse',
    shortLabel: 'L2',
    levelIndex: 2,
    circulationRatio: 0.35,
    usableRatio: 0.86,
    zoneIds: [
      'grand-arrival',
      'central-grand-atrium',
      'retail-wing-a',
      'retail-wing-b',
      'services-district',
      'back-of-house-logistics',
    ],
    verticalCirculationIds: [
      'vc-atrium-escalator-east',
      'vc-atrium-escalator-west',
      'vc-atrium-passenger-lift-west',
      'vc-wing-a-lift-core',
      'vc-wing-b-lift-core',
      'vc-public-stair-east',
      'vc-north-service-lift-core',
      'vc-north-service-stair-core',
    ],
    loadPriority: 1,
    maxConcurrentZoneChunks: 5,
    targetMemoryBudgetMb: 84,
    implementationStatus: 'planned-architecture',
    implementationNote:
      'R2 planned L2 datum sits at +6.2m (full L2 construction scheduled for Phase R4). Existing legacy Phase 2.3 upper gallery prototype remains at +4.8m inside chunk-l1-grand-arrival.',
  },
  {
    id: 'L3',
    label: 'Level 3 — Retail Wings & Community Court',
    shortLabel: 'L3',
    levelIndex: 3,
    circulationRatio: 0.34,
    usableRatio: 0.86,
    zoneIds: [
      'central-grand-atrium',
      'retail-wing-a',
      'retail-wing-b',
      'community-district',
      'back-of-house-logistics',
    ],
    verticalCirculationIds: [
      'vc-atrium-escalator-east',
      'vc-atrium-escalator-west',
      'vc-atrium-passenger-lift-west',
      'vc-wing-a-lift-core',
      'vc-wing-b-lift-core',
      'vc-public-stair-east',
      'vc-north-service-lift-core',
      'vc-north-service-stair-core',
    ],
    loadPriority: 2,
    maxConcurrentZoneChunks: 5,
    targetMemoryBudgetMb: 80,
    implementationStatus: 'planned-architecture',
    implementationNote: 'Masterplan coordinates and zone boundaries defined; 3D architecture scheduled for Phase R4.',
  },
  {
    id: 'L4',
    label: 'Level 4 — Retail Wings & Mid-Level Dining Terrace',
    shortLabel: 'L4',
    levelIndex: 4,
    circulationRatio: 0.34,
    usableRatio: 0.86,
    zoneIds: [
      'central-grand-atrium',
      'retail-wing-a',
      'retail-wing-b',
      'dining-district',
      'back-of-house-logistics',
    ],
    verticalCirculationIds: [
      'vc-atrium-escalator-east',
      'vc-atrium-escalator-west',
      'vc-atrium-passenger-lift-west',
      'vc-wing-a-lift-core',
      'vc-wing-b-lift-core',
      'vc-public-stair-east',
      'vc-north-service-lift-core',
      'vc-north-service-stair-core',
    ],
    loadPriority: 2,
    maxConcurrentZoneChunks: 5,
    targetMemoryBudgetMb: 80,
    implementationStatus: 'planned-architecture',
    implementationNote: 'Masterplan coordinates and zone boundaries defined; 3D architecture scheduled for Phase R4.',
  },
  {
    id: 'L5',
    label: 'Level 5 — Retail Wings, Community & Services',
    shortLabel: 'L5',
    levelIndex: 5,
    circulationRatio: 0.34,
    usableRatio: 0.86,
    zoneIds: [
      'central-grand-atrium',
      'retail-wing-a',
      'retail-wing-b',
      'community-district',
      'services-district',
      'back-of-house-logistics',
    ],
    verticalCirculationIds: [
      'vc-atrium-escalator-east',
      'vc-atrium-escalator-west',
      'vc-atrium-passenger-lift-west',
      'vc-wing-a-lift-core',
      'vc-wing-b-lift-core',
      'vc-public-stair-east',
      'vc-north-service-lift-core',
      'vc-north-service-stair-core',
    ],
    loadPriority: 3,
    maxConcurrentZoneChunks: 5,
    targetMemoryBudgetMb: 80,
    implementationStatus: 'planned-architecture',
    implementationNote: 'Masterplan coordinates and zone boundaries defined; 3D architecture scheduled for Phase R4.',
  },
  {
    id: 'L6',
    label: 'Level 6 — Retail, Dining & Exhibition Gallery',
    shortLabel: 'L6',
    levelIndex: 6,
    circulationRatio: 0.35,
    usableRatio: 0.86,
    zoneIds: [
      'central-grand-atrium',
      'retail-wing-a',
      'retail-wing-b',
      'dining-district',
      'community-district',
      'back-of-house-logistics',
    ],
    verticalCirculationIds: [
      'vc-atrium-escalator-east',
      'vc-atrium-escalator-west',
      'vc-atrium-passenger-lift-west',
      'vc-wing-a-lift-core',
      'vc-wing-b-lift-core',
      'vc-public-stair-east',
      'vc-north-service-lift-core',
      'vc-north-service-stair-core',
    ],
    loadPriority: 3,
    maxConcurrentZoneChunks: 5,
    targetMemoryBudgetMb: 80,
    implementationStatus: 'planned-architecture',
    implementationNote: 'Masterplan coordinates and zone boundaries defined; 3D architecture scheduled for Phase R4.',
  },
  {
    id: 'L7',
    label: 'Level 7 — Upper Retail, Dining & Entertainment Entry',
    shortLabel: 'L7',
    levelIndex: 7,
    circulationRatio: 0.36,
    usableRatio: 0.86,
    zoneIds: [
      'central-grand-atrium',
      'retail-wing-a',
      'retail-wing-b',
      'dining-district',
      'entertainment-district',
      'back-of-house-logistics',
    ],
    verticalCirculationIds: [
      'vc-atrium-escalator-east',
      'vc-atrium-escalator-west',
      'vc-atrium-passenger-lift-west',
      'vc-wing-a-lift-core',
      'vc-wing-b-lift-core',
      'vc-public-stair-east',
      'vc-north-service-lift-core',
      'vc-north-service-stair-core',
    ],
    loadPriority: 3,
    maxConcurrentZoneChunks: 5,
    targetMemoryBudgetMb: 84,
    implementationStatus: 'planned-architecture',
    implementationNote: 'Masterplan coordinates and zone boundaries defined; 3D architecture scheduled for Phase R4.',
  },
  {
    id: 'L8',
    label: 'Level 8 — Crown Atrium & Entertainment District',
    shortLabel: 'L8',
    levelIndex: 8,
    circulationRatio: 0.32,
    usableRatio: 0.84,
    zoneIds: [
      'central-grand-atrium',
      'entertainment-district',
      'back-of-house-logistics',
    ],
    verticalCirculationIds: [
      'vc-atrium-escalator-east',
      'vc-atrium-passenger-lift-west',
      'vc-wing-a-lift-core',
      'vc-wing-b-lift-core',
      'vc-public-stair-east',
      'vc-north-service-lift-core',
      'vc-north-service-stair-core',
    ],
    loadPriority: 4,
    maxConcurrentZoneChunks: 4,
    targetMemoryBudgetMb: 88,
    implementationStatus: 'planned-architecture',
    implementationNote: 'Masterplan coordinates and skylight crown envelope defined; 3D architecture scheduled for Phase R4.',
  },
];

function computeFloorElevations(
  dimensions: WorldDimensionSpec,
): Readonly<Record<FloorId, number>> {
  const b1 = -dimensions.floorHeights.B1;
  const l1 = 0;
  const l2 = l1 + dimensions.floorHeights.L1;
  const l3 = l2 + dimensions.floorHeights.L2;
  const l4 = l3 + dimensions.floorHeights.L3;
  const l5 = l4 + dimensions.floorHeights.L4;
  const l6 = l5 + dimensions.floorHeights.L5;
  const l7 = l6 + dimensions.floorHeights.L6;
  const l8 = l7 + dimensions.floorHeights.L7;

  return {
    B1: Number(b1.toFixed(3)),
    L1: Number(l1.toFixed(3)),
    L2: Number(l2.toFixed(3)),
    L3: Number(l3.toFixed(3)),
    L4: Number(l4.toFixed(3)),
    L5: Number(l5.toFixed(3)),
    L6: Number(l6.toFixed(3)),
    L7: Number(l7.toFixed(3)),
    L8: Number(l8.toFixed(3)),
  };
}

/**
 * Generates the unified 9-floor registry (`B1` + `L1–L8`) from a single
 * configurable `WorldDimensionSpec`.
 */
export function buildFloorRegistry(
  dimensions: WorldDimensionSpec,
): readonly MasterplanFloorMetadata[] {
  const elevations = computeFloorElevations(dimensions);
  const fullPlateSqm = dimensions.buildingWidthX * dimensions.buildingDepthZ;
  const atriumVoidSqm = dimensions.grandAtriumWidthX * dimensions.grandAtriumDepthZ;

  return FLOOR_TEMPLATES.map((template, index) => {
    const height = dimensions.floorHeights[template.id];
    const slabThickness =
      template.id === 'B1'
        ? dimensions.basementSlabThickness
        : dimensions.standardSlabThickness;
    const clearCeilingHeight = Number((height - slabThickness).toFixed(3));

    // Upper levels L2–L8 open onto the multi-floor central atrium void
    const hasAtriumVoid = template.levelIndex >= 2;
    const grossAreaSqm = Math.round(
      hasAtriumVoid ? fullPlateSqm - atriumVoidSqm : fullPlateSqm,
    );
    const usableAreaSqm = Math.round(grossAreaSqm * template.usableRatio);
    const circulationAreaSqm = Math.round(usableAreaSqm * template.circulationRatio);
    const functionalTargetSqm = usableAreaSqm - circulationAreaSqm;

    const adjacentFloorIds: FloorId[] = [];
    const prevFloor = CANONICAL_FLOOR_IDS[index - 1];
    const nextFloor = CANONICAL_FLOOR_IDS[index + 1];
    if (prevFloor) {
      adjacentFloorIds.push(prevFloor);
    }
    if (nextFloor) {
      adjacentFloorIds.push(nextFloor);
    }

    const chunkIds = template.zoneIds.map(
      (zoneId) => `chunk-${template.id.toLowerCase()}-${zoneId}`,
    );

    return {
      id: template.id,
      label: template.label,
      shortLabel: template.shortLabel,
      levelIndex: template.levelIndex,
      elevationY: elevations[template.id],
      floorToFloorHeight: height,
      slabThickness,
      clearCeilingHeight,
      grossAreaSqm,
      usableAreaSqm,
      circulationAreaSqm,
      functionalTargetSqm,
      verticalCirculationIds: template.verticalCirculationIds,
      zoneIds: template.zoneIds,
      streaming: {
        chunkIds,
        adjacentFloorIds,
        loadPriority: template.loadPriority,
        maxConcurrentZoneChunks: template.maxConcurrentZoneChunks,
        targetMemoryBudgetMb: template.targetMemoryBudgetMb,
      },
      implementationStatus: template.implementationStatus,
      implementationNote: template.implementationNote,
      isProvisional: true,
      ownerApproved: false,
    };
  });
}

export function getFloorById(
  floors: readonly MasterplanFloorMetadata[],
  floorId: FloorId,
): MasterplanFloorMetadata | undefined {
  return floors.find((floor) => floor.id === floorId);
}

/**
 * Resolves which canonical floor contains a world-space Y coordinate.
 * Clamps safely to B1 below basement or L8 above roof crown.
 */
export function resolveFloorAtElevation(
  floors: readonly MasterplanFloorMetadata[],
  worldY: number,
): MasterplanFloorMetadata {
  const fallback = floors[0];
  if (!fallback) {
    throw new Error('Floor registry must contain at least one floor.');
  }
  for (const floor of floors) {
    const topY = floor.elevationY + floor.floorToFloorHeight;
    if (worldY >= floor.elevationY - 0.001 && worldY < topY - 0.001) {
      return floor;
    }
  }
  if (worldY < fallback.elevationY) {
    return fallback;
  }
  return floors[floors.length - 1] ?? fallback;
}

/**
 * Converts a shared world-space point into floor-local height coordinates (`localY = worldY - floor.elevationY`).
 */
export function worldToFloorLocal(
  point: WorldCoordinatePoint,
  floor: MasterplanFloorMetadata,
): WorldCoordinatePoint {
  return {
    x: point.x,
    y: Number((point.y - floor.elevationY).toFixed(4)),
    z: point.z,
  };
}

/**
 * Converts a floor-local point back into the unified Mega Mall world coordinate system.
 */
export function floorLocalToWorld(
  localPoint: WorldCoordinatePoint,
  floor: MasterplanFloorMetadata,
): WorldCoordinatePoint {
  return {
    x: localPoint.x,
    y: Number((localPoint.y + floor.elevationY).toFixed(4)),
    z: localPoint.z,
  };
}
