/**
 * Unified Rezvok Mega Mall Architectural Masterplan Entry Point (Phase R2).
 *
 * Exposes a single configurable factory (`createMegaMallMasterplan`) plus the
 * default canonical instance (`REZVOK_MEGAMALL_MASTERPLAN`) connecting the
 * preserved Phase 2.2/2.3 entrance & lobby prototype into the B1 + L1–L8 world.
 */

import {
  validateFloorMetadata,
  validateZoneMetadata,
  type DimensionalAssumption,
  type FloorId,
  type MasterplanFloorMetadata,
  type MasterplanValidationIssue,
  type MasterplanValidationResult,
  type MasterplanZoneMetadata,
  type VerticalCirculationNode,
  type WorldChunkDescriptor,
  type WorldDimensionSpec,
} from '../../../../shared/domain/worldMasterplan.ts';
import { MALL_LOBBY_SPEC } from '../environment/config.ts';
import { PROVISIONAL_FLOOR_SYSTEM_CONFIG } from '../environment/floors/FloorConfig.ts';
import {
  DEFAULT_MEGAMALL_DIMENSIONS,
  DIMENSION_ASSUMPTION_LOG,
  resolveMegaMallDimensions,
  type WorldDimensionOverrides,
} from './dimensions.ts';
import {
  buildFloorRegistry,
  floorLocalToWorld,
  getFloorById,
  resolveFloorAtElevation,
  worldToFloorLocal,
} from './floors.ts';
import {
  buildVerticalCirculationRegistry,
  buildWorldChunkCatalog,
  buildZoneRegistry,
  getZoneById,
  getZonesContainingPoint,
  getZonesForFloor,
} from './zones.ts';

export interface Phase23BridgeMetadata {
  readonly activePrototypeChunkId: string;
  readonly anchoredFloorId: FloorId;
  readonly entranceFacadeZ: number;
  readonly lobbyGroundElevationY: number;
  readonly phase23UpperPrototypeElevationY: number;
  readonly phase23MeasurementStatus: 'provisional-prototype-preserved';
  readonly note: string;
}

export interface MegaMallMasterplan {
  readonly schemaVersion: '2.0.0-r2';
  readonly buildingName: 'Rezvok Mega Mall';
  readonly isProvisional: true;
  readonly ownerApproved: false;
  readonly dimensions: WorldDimensionSpec;
  readonly assumptions: readonly DimensionalAssumption[];
  readonly floors: readonly MasterplanFloorMetadata[];
  readonly zones: readonly MasterplanZoneMetadata[];
  readonly verticalCores: readonly VerticalCirculationNode[];
  readonly chunks: readonly WorldChunkDescriptor[];
  readonly phase23Bridge: Phase23BridgeMetadata;
}

export function createMegaMallMasterplan(
  overrides: WorldDimensionOverrides = {},
): MegaMallMasterplan {
  const dimensions = resolveMegaMallDimensions(overrides);
  const floors = buildFloorRegistry(dimensions);
  const zones = buildZoneRegistry(dimensions, floors);
  const verticalCores = buildVerticalCirculationRegistry(dimensions);
  const chunks = buildWorldChunkCatalog(floors, zones);

  return {
    schemaVersion: '2.0.0-r2',
    buildingName: 'Rezvok Mega Mall',
    isProvisional: true,
    ownerApproved: false,
    dimensions,
    assumptions: DIMENSION_ASSUMPTION_LOG,
    floors,
    zones,
    verticalCores,
    chunks,
    phase23Bridge: {
      activePrototypeChunkId: 'chunk-l1-grand-arrival',
      anchoredFloorId: 'L1',
      entranceFacadeZ: MALL_LOBBY_SPEC.entranceZ,
      lobbyGroundElevationY: PROVISIONAL_FLOOR_SYSTEM_CONFIG.groundElevationY,
      phase23UpperPrototypeElevationY:
        PROVISIONAL_FLOOR_SYSTEM_CONFIG.provisionalFloorToFloorHeight,
      phase23MeasurementStatus: 'provisional-prototype-preserved',
      note: 'Phase 2.2 Entrance/Lobby and Phase 2.3 Upper Gallery prototype remain anchored at L1 datum (Y=0, Z=-12m) inside chunk-l1-grand-arrival until R3/R4 expand the full B1 + L1–L8 architectural shell.',
    },
  };
}

/**
 * Validates cross-registry integrity across floors, multi-floor zones,
 * vertical circulation cores, and chunk descriptors.
 */
export function validateMegaMallMasterplan(
  masterplan: MegaMallMasterplan,
): MasterplanValidationResult {
  const floorCheck = validateFloorMetadata(masterplan.floors);
  const zoneCheck = validateZoneMetadata(masterplan.zones, masterplan.floors);
  const issues: MasterplanValidationIssue[] = [...floorCheck.issues, ...zoneCheck.issues];

  const floorIds = new Set(masterplan.floors.map((f) => f.id));
  const zoneIds = new Set(masterplan.zones.map((z) => z.id));
  const coreIds = new Set(masterplan.verticalCores.map((c) => c.id));
  const chunkIds = new Set<string>();

  for (const floor of masterplan.floors) {
    for (const zId of floor.zoneIds) {
      if (!zoneIds.has(zId)) {
        issues.push({
          code: 'FLOOR_UNKNOWN_ZONE',
          message: `Floor "${floor.id}" references unknown zone "${zId}".`,
        });
      }
    }
    for (const coreId of floor.verticalCirculationIds) {
      if (!coreIds.has(coreId)) {
        issues.push({
          code: 'FLOOR_UNKNOWN_VERTICAL_CORE',
          message: `Floor "${floor.id}" references unknown vertical circulation core "${coreId}".`,
        });
      }
    }
  }

  for (const core of masterplan.verticalCores) {
    if (core.servedFloors.length < 2) {
      issues.push({
        code: 'VERTICAL_CORE_INSUFFICIENT_FLOORS',
        message: `Vertical core "${core.id}" must connect at least two floors.`,
      });
    }
    for (const fId of core.servedFloors) {
      if (!floorIds.has(fId)) {
        issues.push({
          code: 'VERTICAL_CORE_UNKNOWN_FLOOR',
          message: `Vertical core "${core.id}" references unknown floor "${fId}".`,
        });
      }
    }
  }

  for (const chunk of masterplan.chunks) {
    if (chunkIds.has(chunk.chunkId)) {
      issues.push({
        code: 'DUPLICATE_CHUNK_ID',
        message: `Duplicate chunk ID "${chunk.chunkId}".`,
      });
    }
    chunkIds.add(chunk.chunkId);
    if (!floorIds.has(chunk.floorId) || !zoneIds.has(chunk.zoneId)) {
      issues.push({
        code: 'ORPHAN_CHUNK',
        message: `Chunk "${chunk.chunkId}" references invalid floor/zone.`,
      });
    }
  }

  if (!chunkIds.has(masterplan.phase23Bridge.activePrototypeChunkId)) {
    issues.push({
      code: 'MISSING_PROTOTYPE_BRIDGE_CHUNK',
      message: `Phase 2.3 bridge chunk "${masterplan.phase23Bridge.activePrototypeChunkId}" does not exist in chunk catalog.`,
    });
  }

  return {
    valid: issues.length === 0,
    issues,
  };
}

export const REZVOK_MEGAMALL_MASTERPLAN: MegaMallMasterplan = createMegaMallMasterplan();

export {
  DEFAULT_MEGAMALL_DIMENSIONS,
  DIMENSION_ASSUMPTION_LOG,
  resolveMegaMallDimensions,
  buildFloorRegistry,
  getFloorById,
  resolveFloorAtElevation,
  worldToFloorLocal,
  floorLocalToWorld,
  buildVerticalCirculationRegistry,
  buildZoneRegistry,
  buildWorldChunkCatalog,
  getZoneById,
  getZonesForFloor,
  getZonesContainingPoint,
  type WorldDimensionOverrides,
};
