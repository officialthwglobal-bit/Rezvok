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

export interface MegaMallFloorDirectoryEntry {
  readonly floorId: FloorId;
  readonly displayName: string;
  readonly elevationY: number;
  readonly summary: string;
  readonly status: 'walkable-now';
  readonly accessRoutes: string;
}

/**
 * Phase R4 live Points of Interest across the integrated 9-level Mega Mall
 * (preserving honest notes for restricted Back-of-House and future Phase R5+ store interiors).
 */
export const REZVOK_MEGAMALL_R4_POIS: readonly MallPointOfInterest[] = [
  {
    id: 'poi-r4-arrival-forecourt',
    name: 'Grand Arrival Forecourt',
    floorId: 'L1',
    zoneId: 'grand-arrival',
    category: 'entrance',
    position: { ...MEGA_MALL_EXTERIOR_SPEC.playerSpawn.position },
    status: 'accessible',
    description: 'Landscaped pedestrian plaza facing the Rezvok Mega Mall main entrance.',
  },
  {
    id: 'poi-r4-main-lobby',
    name: 'L1 Main Arrival Lobby',
    floorId: 'L1',
    zoneId: 'grand-arrival',
    category: 'concierge',
    position: { x: 0, y: 0, z: 2.0 },
    status: 'accessible',
    description: 'Preserved Phase 2.2/2.3 Arrival Lobby opening north through the Grand Concourse Portal.',
  },
  {
    id: 'poi-r4-grand-atrium',
    name: 'Central Grand Atrium Plaza',
    floorId: 'L1',
    zoneId: 'central-grand-atrium',
    category: 'lounge',
    position: { x: 0, y: 0, z: 32.0 },
    status: 'accessible',
    description: 'Soaring 8-level sunlit central atrium uniting L1–L8 retail galleries & sky-bridge.',
  },
  {
    id: 'poi-r4-elevator-sw',
    name: 'Atrium SW Panoramic Elevator (B1–L8)',
    floorId: 'L1',
    zoneId: 'central-grand-atrium',
    category: 'vertical-circulation',
    position: { x: -13.9, y: 0, z: 17.4 },
    status: 'accessible',
    description: 'Operational passenger lift serving all 9 levels B1 through L8.',
  },
  {
    id: 'poi-r4-elevator-ne',
    name: 'Atrium NE Panoramic Elevator (B1–L8)',
    floorId: 'L1',
    zoneId: 'central-grand-atrium',
    category: 'vertical-circulation',
    position: { x: 13.9, y: 0, z: 55.6 },
    status: 'accessible',
    description: 'Operational north-east panoramic lift serving all 9 levels B1 through L8.',
  },
  {
    id: 'poi-r4-escalator-spine',
    name: 'Operational Atrium Escalators (B1–L8)',
    floorId: 'L1',
    zoneId: 'central-grand-atrium',
    category: 'vertical-circulation',
    position: { x: -9.5, y: 0, z: 22.8 },
    status: 'accessible',
    description: 'Paired moving UP (West) and DOWN (East) escalators spanning every floor from B1 to L8.',
  },
  {
    id: 'poi-r4-east-staircase',
    name: 'East Atrium Walkable Staircase (B1–L8)',
    floorId: 'L1',
    zoneId: 'retail-wing-b',
    category: 'vertical-circulation',
    position: { x: 18.0, y: 0, z: 45.4 },
    status: 'accessible',
    description: 'Continuous dog-leg enclosed architectural staircase connecting all 9 levels B1–L8.',
  },
  {
    id: 'poi-r4-b1-parking',
    name: 'B1 Underground Parking & Transfer Hall',
    floorId: 'B1',
    zoneId: 'services-district',
    category: 'entrance',
    position: { x: 0, y: -5.2, z: 30.0 },
    status: 'accessible',
    description: 'Underground structural parking concourse & pedestrian transfer hub below L1.',
  },
  {
    id: 'poi-r4-l4-dining-terrace',
    name: 'L4 Dining Terrace & Pergola',
    floorId: 'L4',
    zoneId: 'dining-district',
    category: 'lounge',
    position: { x: 0, y: 16.6, z: 68.0 },
    status: 'accessible',
    description: 'Timber-pergola mid-level dining promenade overlooking the Grand Atrium.',
  },
  {
    id: 'poi-r4-l5-skybridge',
    name: 'L5 Cross-Atrium Sky-Bridge',
    floorId: 'L5',
    zoneId: 'central-grand-atrium',
    category: 'lounge',
    position: { x: 0, y: 21.8, z: 41.7 },
    status: 'accessible',
    description: 'Signature glass-balustrade sky-bridge spanning directly across the Grand Atrium at +21.8m.',
  },
  {
    id: 'poi-r4-l8-crown',
    name: 'L8 Crown Atrium & Skylight Roof',
    floorId: 'L8',
    zoneId: 'entertainment-district',
    category: 'lounge',
    position: { x: 0, y: 37.8, z: 56.0 },
    status: 'accessible',
    description: 'Top-level entertainment ring directly beneath the vaulted steel-and-glass skylight crown.',
  },
] as const;

const R4_FLOOR_SUMMARIES: Record<FloorId, string> = {
  B1: 'Underground Parking Bays, Pedestrian Transfer Concourse & Lift Lobby',
  L1: 'Arrival Forecourt, Preserved Main Lobby, Grand Concourse Portal & Atrium Plaza',
  L2: 'Main Retail Gallery Ring, Champagne-Bronze Balconies & Wings A / B',
  L3: 'Timber-Baffled Retail Galleries & North Community Seating Court',
  L4: 'Mid-Level Dining Terrace Pergola & Open Atrium Overlook',
  L5: 'Signature Cross-Atrium Sky-Bridge & Community Services Gallery',
  L6: 'Upper Exhibition Promenade & North-East Dining Gallery',
  L7: 'High-Bay Coffered Entertainment Concourse & Upper Retail Wings',
  L8: 'Crown Entertainment Ring & Vaulted Grand Atrium Skylight Roof',
};

/**
 * Generates the live Phase R4 floor directory reflecting all 9 genuinely walkable
 * floors (B1–L8) accessible via Operational Elevators, Escalators, and Staircases.
 */
export function buildMegaMallFloorDirectory(
  masterplan: MegaMallMasterplan = REZVOK_MEGAMALL_MASTERPLAN,
): readonly MegaMallFloorDirectoryEntry[] {
  return [...masterplan.floors].reverse().map((floor) => ({
    floorId: floor.id,
    displayName: floor.label,
    elevationY: floor.elevationY,
    summary: R4_FLOOR_SUMMARIES[floor.id],
    status: 'walkable-now',
    accessRoutes: 'Elevators · Escalators · East Staircase',
  }));
}

/**
 * Multi-floor Phase R4 spatial location resolver reporting accurate live floor
 * (`B1`–`L8`), architectural area/zone, interior/exterior state, and nearest POI.
 */
export function resolveMegaMallLocation(
  position: WorldCoordinatePoint,
  masterplan: MegaMallMasterplan = REZVOK_MEGAMALL_MASTERPLAN,
): PlayerLocationReadout {
  const floor = resolveFloorAtElevation(masterplan.floors, position.y);
  const floorMeta = getFloorById(masterplan.floors, floor.id) ?? floor;

  // Player is inside if on any non-L1 floor OR past the L1 entrance facade plane
  const isInsideMall =
    floorMeta.id !== 'L1' ||
    position.z > MALL_LOBBY_SPEC.entranceZ + 0.35;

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
  } else if (floorMeta.id === 'L1' && position.z <= MALL_LOBBY_SPEC.northWallZ + 0.2) {
    // Inside preserved Phase 2.2/2.3 Arrival Lobby
    if (position.z < -6.5) {
      areaName = 'Main Entrance Threshold';
      zoneName = 'Grand Arrival District';
    } else if (position.z > 12.0 && Math.abs(position.x) <= 5.4) {
      areaName = 'Grand Concourse Portal';
      zoneName = 'Central Grand Atrium';
    } else if (position.x < -5.2) {
      areaName = 'West Lobby Lounge';
      zoneName = 'Grand Arrival District';
    } else if (position.x > 5.2) {
      areaName = 'East Lobby Lounge';
      zoneName = 'Grand Arrival District';
    } else {
      areaName = 'Main Arrival Lobby';
      zoneName = 'Grand Arrival District';
    }
  } else if (position.x >= 18.0 && position.x <= 25.6 && position.z >= 41.8 && position.z <= 49.0) {
    areaName = `${floorMeta.id} East Atrium Staircase`;
    zoneName = 'Vertical Circulation Core';
  } else if (position.z >= 62.0) {
    if (floorMeta.id === 'B1') {
      areaName = 'B1 North Underground Parking Bay';
      zoneName = 'Services District';
    } else if (floorMeta.id === 'L3') {
      areaName = 'L3 Community Seating Court';
      zoneName = 'Community District';
    } else if (floorMeta.id === 'L4') {
      areaName = 'L4 Dining Terrace & Pergola';
      zoneName = 'Dining District';
    } else if (floorMeta.id === 'L6') {
      areaName = 'L6 Upper Exhibition & Dining Court';
      zoneName = 'Dining District';
    } else if (floorMeta.id === 'L7' || floorMeta.id === 'L8') {
      areaName = `${floorMeta.id} Entertainment Concourse`;
      zoneName = 'Entertainment District';
    } else {
      areaName = `${floorMeta.id} North Feature Concourse`;
      zoneName = 'Services District';
    }
  } else if (position.x < -18.0) {
    areaName =
      floorMeta.id === 'B1'
        ? 'B1 West Underground Parking'
        : `${floorMeta.id} West Retail Wing A`;
    zoneName = floorMeta.id === 'B1' ? 'Services District' : 'Retail Wing A';
  } else if (position.x > 18.0) {
    areaName =
      floorMeta.id === 'B1'
        ? 'B1 East Underground Parking'
        : `${floorMeta.id} East Retail Wing B`;
    zoneName = floorMeta.id === 'B1' ? 'Services District' : 'Retail Wing B';
  } else if (
    floorMeta.id === 'L5' &&
    Math.abs(position.x) < 10.8 &&
    position.z >= 39.0 &&
    position.z <= 44.4
  ) {
    areaName = 'L5 Cross-Atrium Sky-Bridge';
    zoneName = 'Central Grand Atrium';
  } else if (floorMeta.id === 'B1') {
    areaName = 'B1 Central Transfer & Lift Hall';
    zoneName = 'Services District';
  } else if (floorMeta.id === 'L1') {
    areaName = 'L1 Central Grand Atrium Plaza';
    zoneName = 'Central Grand Atrium';
  } else if (floorMeta.id === 'L8') {
    areaName = 'L8 Crown Atrium & Skylight Ring';
    zoneName = 'Central Grand Atrium';
  } else {
    areaName = `${floorMeta.id} Grand Atrium Gallery`;
    zoneName = 'Central Grand Atrium';
  }

  let nearest = REZVOK_MEGAMALL_R4_POIS[0]!;
  let minDist = Number.POSITIVE_INFINITY;
  for (const poi of REZVOK_MEGAMALL_R4_POIS) {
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

