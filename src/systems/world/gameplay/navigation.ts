/**
 * World Navigation & Spatial Directory Framework for Rezvok Mega Mall (Phase R3).
 *
 * Connects the playable entrance & lobby directly to the canonical Phase R2
 * masterplan (B1 + L1–L8), tracking player floor/zone location and Points of
 * Interest while keeping static vertical circulation and planned floors honest.
 */

import type { FloorId, WorldCoordinatePoint } from '../../../../shared/domain/worldMasterplan.ts';
import { MALL_LOBBY_SPEC } from '../environment/config.ts';
import {
  PROVISIONAL_ELEVATOR_CONFIG,
  PROVISIONAL_ESCALATOR_CONFIG,
} from '../environment/floors/FloorConfig.ts';
import { MEGA_MALL_EXTERIOR_SPEC } from '../environment/exterior/exteriorConfig.ts';
import {
  getFloorById,
  resolveFloorAtElevation,
  REZVOK_MEGAMALL_MASTERPLAN,
  type MegaMallMasterplan,
} from '../masterplan/index.ts';
import type { MallPointOfInterest, PlayerLocationReadout } from './types.ts';

export interface FloorNavigationEntry {
  readonly floorId: FloorId;
  readonly displayName: string;
  readonly elevationY: number;
  readonly summary: string;
  readonly status: 'playable-entrance-lobby' | 'planned-phase-r4';
}

/**
 * Canonical Points of Interest inside the playable Arrival Forecourt & Main Lobby,
 * plus honest landmarks for static vertical circulation and future retail wings.
 */
export const REZVOK_MALL_POIS: readonly MallPointOfInterest[] = [
  {
    id: 'poi-arrival-forecourt',
    name: 'Grand Arrival Forecourt',
    floorId: 'L1',
    zoneId: 'grand-arrival',
    category: 'entrance',
    position: { ...MEGA_MALL_EXTERIOR_SPEC.playerSpawn.position },
    status: 'accessible',
    description: 'Landscaped pedestrian arrival plaza facing the Rezvok Mega Mall main facade.',
  },
  {
    id: 'poi-main-entrance-portal',
    name: 'Main Entrance Portal',
    floorId: 'L1',
    zoneId: 'grand-arrival',
    category: 'entrance',
    position: { x: 0, y: 0, z: MALL_LOBBY_SPEC.entranceZ },
    status: 'accessible',
    description: 'Cantilevered arrival canopy and open 5.9m sliding-door threshold into the Main Lobby.',
  },
  {
    id: 'poi-central-reception',
    name: 'Reception & Concierge Desk',
    floorId: 'L1',
    zoneId: 'services-district',
    category: 'concierge',
    position: { x: 0, y: 0, z: MALL_LOBBY_SPEC.reception.centerZ - 1.5 },
    status: 'accessible',
    description: 'Central lobby marble concierge counter beneath the sunlit atrium skylight.',
  },
  {
    id: 'poi-west-lounge',
    name: 'West Lobby Lounge',
    floorId: 'L1',
    zoneId: 'central-grand-atrium',
    category: 'lounge',
    position: { x: MALL_LOBBY_SPEC.loungeOffsetsX[0], y: 0, z: MALL_LOBBY_SPEC.loungeCenterZ },
    status: 'accessible',
    description: 'Quiet architectural seating court flanking the west lobby colonnade.',
  },
  {
    id: 'poi-east-lounge',
    name: 'East Lobby Lounge',
    floorId: 'L1',
    zoneId: 'central-grand-atrium',
    category: 'lounge',
    position: { x: MALL_LOBBY_SPEC.loungeOffsetsX[1], y: 0, z: MALL_LOBBY_SPEC.loungeCenterZ },
    status: 'accessible',
    description: 'East seating court along the sunlit central lobby promenade.',
  },
  {
    id: 'poi-static-escalators',
    name: 'Atrium Escalator Bank',
    floorId: 'L1',
    zoneId: 'central-grand-atrium',
    category: 'vertical-circulation',
    position: {
      x: PROVISIONAL_ESCALATOR_CONFIG.inclineStartX - 1.6,
      y: 0,
      z: 7.8,
    },
    status: 'static-non-operational',
    description: 'Paired architectural escalator structure (static in Phase R3; operational transport in later phase).',
  },
  {
    id: 'poi-static-elevators',
    name: 'North-West Passenger Elevator Core',
    floorId: 'L1',
    zoneId: 'services-district',
    category: 'vertical-circulation',
    position: {
      x: PROVISIONAL_ELEVATOR_CONFIG.centerX,
      y: 0,
      z: PROVISIONAL_ELEVATOR_CONFIG.frontZ - 1.4,
    },
    status: 'static-non-operational',
    description: 'Twin-shaft glass & steel elevator core (static in Phase R3; B1–L8 floor travel in Phase R4+).',
  },
  {
    id: 'poi-future-retail-wings',
    name: 'Future Retail Concourse Threshold',
    floorId: 'L1',
    zoneId: 'retail-wing-a',
    category: 'future-wing',
    position: { x: 0, y: 0, z: MALL_LOBBY_SPEC.northWallZ - 1.2 },
    status: 'planned-phase-r4',
    description: 'North concourse portal boundary leading to future B1–L8 retail wings (Phase R4).',
  },
] as const;

/**
 * Generates the B1–L8 floor navigation directory from the authoritative
 * Phase R2 Mega Mall masterplan without marking unbuilt floors as accessible.
 */
export function buildFloorNavigationDirectory(
  masterplan: MegaMallMasterplan = REZVOK_MEGAMALL_MASTERPLAN,
): readonly FloorNavigationEntry[] {
  return [...masterplan.floors].reverse().map((floor) => ({
    floorId: floor.id,
    displayName: floor.label,
    elevationY: floor.elevationY,
    summary: floor.implementationNote,
    status: floor.id === 'L1' ? 'playable-entrance-lobby' : 'planned-phase-r4',
  }));
}

/**
 * Resolves the player's real-time floor, spatial zone, interior/exterior state,
 * and nearest Point of Interest from world-space coordinates.
 */
export function resolvePlayerLocation(
  position: WorldCoordinatePoint,
  masterplan: MegaMallMasterplan = REZVOK_MEGAMALL_MASTERPLAN,
): PlayerLocationReadout {
  const floor = resolveFloorAtElevation(masterplan.floors, position.y);
  const floorMeta = getFloorById(masterplan.floors, floor.id) ?? floor;
  const isInsideMall =
    position.z > MALL_LOBBY_SPEC.entranceZ + 0.35 &&
    Math.abs(position.x) <= MALL_LOBBY_SPEC.lobbyWidth / 2;

  let areaName = 'Grand Arrival Forecourt';
  let zoneName = 'Grand Arrival District';

  if (!isInsideMall) {
    if (position.z > MALL_LOBBY_SPEC.entranceZ - 4.8 && Math.abs(position.x) <= 9.0) {
      areaName = 'Main Entrance Canopy';
      zoneName = 'Grand Arrival District';
    } else if (Math.abs(position.x) > 16) {
      areaName = position.x < 0 ? 'West Plaza Wing Promenade' : 'East Plaza Wing Promenade';
      zoneName = 'Grand Arrival District';
    } else {
      areaName = 'Grand Arrival Forecourt';
      zoneName = 'Grand Arrival District';
    }
  } else if (position.z < -6.5) {
    areaName = 'Main Entrance Threshold';
    zoneName = 'Grand Arrival District';
  } else if (position.z >= 5.5 && position.x < -4.2) {
    areaName = 'Elevator Lobby (Static Core)';
    zoneName = 'Services District';
  } else if (position.z >= 5.5 && position.x > -3.5) {
    areaName = 'Atrium Escalator Court';
    zoneName = 'Central Grand Atrium';
  } else if (position.x < -5.2) {
    areaName = 'West Lobby Lounge';
    zoneName = 'Central Grand Atrium';
  } else if (position.x > 5.2) {
    areaName = 'East Lobby Lounge';
    zoneName = 'Central Grand Atrium';
  } else if (position.z >= -1.0 && position.z <= 5.5) {
    areaName = 'Reception & Concierge';
    zoneName = 'Services District';
  } else {
    areaName = 'Main Lobby Promenade';
    zoneName = 'Central Grand Atrium';
  }

  let nearest = REZVOK_MALL_POIS[0]!;
  let minDist = Number.POSITIVE_INFINITY;
  for (const poi of REZVOK_MALL_POIS) {
    const dist = Math.hypot(
      position.x - poi.position.x,
      position.y - poi.position.y,
      position.z - poi.position.z,
    );
    if (dist < minDist) {
      minDist = dist;
      nearest = poi;
    }
  }

  return {
    floorId: floorMeta.id,
    floorLabel: `${floorMeta.id} · ${floorMeta.label}`,
    areaName,
    zoneName,
    isInsideMall,
    nearestPoiName: nearest.name,
    nearestPoiDistanceMeters: Number(minDist.toFixed(1)),
    nearestPoiStatus: nearest.status,
  };
}
