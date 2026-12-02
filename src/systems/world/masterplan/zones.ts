/**
 * Multi-Floor Zone Registry, Vertical Circulation Cores, and Chunk Manifest
 * Builder for Rezvok Mega Mall (Phase R2).
 *
 * Strictly separates architectural metadata from Babylon.js rendering so every
 * spatial invariant can be verified deterministically in Node unit tests.
 */

import {
  isPointWithinBounds,
  type AxisAlignedBounds,
  type ChunkResidenceClass,
  type FloorId,
  type MasterplanFloorMetadata,
  type MasterplanZoneMetadata,
  type VerticalCirculationNode,
  type WorldChunkDescriptor,
  type WorldCoordinatePoint,
  type WorldDimensionSpec,
  type ZoneId,
} from '../../../../shared/domain/worldMasterplan.ts';
import { MALL_LOBBY_SPEC } from '../environment/config.ts';
import { getFloorById } from './floors.ts';

function computeVerticalSpan(
  floors: readonly MasterplanFloorMetadata[],
  servedFloorIds: readonly FloorId[],
): { readonly minY: number; readonly maxY: number } {
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  for (const id of servedFloorIds) {
    const floor = getFloorById(floors, id);
    if (!floor) {
      continue;
    }
    minY = Math.min(minY, floor.elevationY);
    maxY = Math.max(maxY, floor.elevationY + floor.floorToFloorHeight);
  }

  return {
    minY: Number.isFinite(minY) ? Number(minY.toFixed(3)) : 0,
    maxY: Number.isFinite(maxY) ? Number(maxY.toFixed(3)) : 6.2,
  };
}

/**
 * Builds the 8 primary vertical circulation cores connecting B1 and L1–L8
 * (aligned in X/Z with the Phase 2.3 prototype escalator & northwest lift bay).
 */
export function buildVerticalCirculationRegistry(
  dimensions: WorldDimensionSpec,
): readonly VerticalCirculationNode[] {
  const halfW = dimensions.buildingWidthX / 2;
  const northSpineZ = dimensions.arrivalFacadeZ + dimensions.buildingDepthZ - dimensions.backOfHouseDepthZ;
  const wingCenterX = (dimensions.grandAtriumWidthX / 2 + halfW) / 2;

  return [
    {
      id: 'vc-atrium-escalator-east',
      kind: 'escalator-bank',
      label: 'Grand Atrium East Escalator Bank',
      worldX: 5.2, // Aligned near Phase 2.3 prototype escalator landing
      worldZ: 7.8,
      servedFloors: ['B1', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8'],
      zoneIds: ['central-grand-atrium', 'grand-arrival', 'retail-wing-b'],
      accessClass: 'public',
      isOperational: false,
      isProvisional: true,
      ownerApproved: false,
    },
    {
      id: 'vc-atrium-escalator-west',
      kind: 'escalator-bank',
      label: 'Grand Atrium West Escalator Bank',
      worldX: -5.2,
      worldZ: 34.0,
      servedFloors: ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7'],
      zoneIds: ['central-grand-atrium', 'retail-wing-a'],
      accessClass: 'public',
      isOperational: false,
      isProvisional: true,
      ownerApproved: false,
    },
    {
      id: 'vc-atrium-passenger-lift-west',
      kind: 'passenger-elevator-core',
      label: 'North-West Atrium Panoramic Lift Core',
      worldX: -8.1, // Exact X alignment with Phase 2.3 northwest elevator core
      worldZ: 11.95, // Exact Z alignment with Phase 2.3 northwest elevator core
      servedFloors: ['B1', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8'],
      zoneIds: ['central-grand-atrium', 'services-district', 'retail-wing-a'],
      accessClass: 'public',
      isOperational: false,
      isProvisional: true,
      ownerApproved: false,
    },
    {
      id: 'vc-wing-a-lift-core',
      kind: 'passenger-elevator-core',
      label: 'Retail Wing A Passenger Lift Core',
      worldX: -Number(wingCenterX.toFixed(2)),
      worldZ: 42.0,
      servedFloors: ['B1', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8'],
      zoneIds: ['retail-wing-a', 'community-district', 'entertainment-district'],
      accessClass: 'public',
      isOperational: false,
      isProvisional: true,
      ownerApproved: false,
    },
    {
      id: 'vc-wing-b-lift-core',
      kind: 'passenger-elevator-core',
      label: 'Retail Wing B Passenger Lift Core',
      worldX: Number(wingCenterX.toFixed(2)),
      worldZ: 42.0,
      servedFloors: ['B1', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8'],
      zoneIds: ['retail-wing-b', 'dining-district', 'entertainment-district'],
      accessClass: 'public',
      isOperational: false,
      isProvisional: true,
      ownerApproved: false,
    },
    {
      id: 'vc-public-stair-east',
      kind: 'public-stair-core',
      label: 'East Atrium Feature & Egress Stair Core',
      worldX: dimensions.grandAtriumWidthX / 2 + 4,
      worldZ: 48.0,
      servedFloors: ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8'],
      zoneIds: ['central-grand-atrium', 'retail-wing-b', 'dining-district'],
      accessClass: 'public',
      isOperational: false,
      isProvisional: true,
      ownerApproved: false,
    },
    {
      id: 'vc-north-service-lift-core',
      kind: 'service-elevator-core',
      label: 'North Logistics Freight & Service Lift Core',
      worldX: -24.0,
      worldZ: Number((northSpineZ + 6).toFixed(2)),
      servedFloors: ['B1', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8'],
      zoneIds: ['back-of-house-logistics'],
      accessClass: 'restricted-service',
      isOperational: false,
      isProvisional: true,
      ownerApproved: false,
    },
    {
      id: 'vc-north-service-stair-core',
      kind: 'service-stair-core',
      label: 'North Logistics Service & Fire Stair Core',
      worldX: 24.0,
      worldZ: Number((northSpineZ + 6).toFixed(2)),
      servedFloors: ['B1', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8'],
      zoneIds: ['back-of-house-logistics'],
      accessClass: 'restricted-service',
      isOperational: false,
      isProvisional: true,
      ownerApproved: false,
    },
  ];
}

/**
 * Builds the 9 canonical architectural zones/districts, explicitly supporting
 * multi-floor vertical spans inside the shared Mega Mall world coordinate system.
 */
export function buildZoneRegistry(
  dimensions: WorldDimensionSpec,
  floors: readonly MasterplanFloorMetadata[],
): readonly MasterplanZoneMetadata[] {
  const halfW = dimensions.buildingWidthX / 2; // 90m
  const atriumHalfW = dimensions.grandAtriumWidthX / 2; // 18m
  const facadeZ = dimensions.arrivalFacadeZ; // -12m
  const plazaStartZ = facadeZ - dimensions.arrivalPlazaDepthZ; // -40m
  const buildingBackZ = facadeZ + dimensions.buildingDepthZ; // +128m
  const bohStartZ = buildingBackZ - dimensions.backOfHouseDepthZ; // +112m
  const atriumEndZ = facadeZ + dimensions.grandAtriumDepthZ; // +56m

  const makeBounds = (
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    servedFloors: readonly FloorId[],
  ): AxisAlignedBounds => {
    const vertical = computeVerticalSpan(floors, servedFloors);
    return {
      minX: Number(minX.toFixed(3)),
      maxX: Number(maxX.toFixed(3)),
      minY: vertical.minY,
      maxY: vertical.maxY,
      minZ: Number(minZ.toFixed(3)),
      maxZ: Number(maxZ.toFixed(3)),
    };
  };

  const arrivalFloors: readonly FloorId[] = ['B1', 'L1', 'L2'];
  const atriumFloors: readonly FloorId[] = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8'];
  const wingFloors: readonly FloorId[] = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7'];
  const diningFloors: readonly FloorId[] = ['L1', 'L4', 'L6', 'L7'];
  const entertainmentFloors: readonly FloorId[] = ['L7', 'L8'];
  const communityFloors: readonly FloorId[] = ['L3', 'L5', 'L6'];
  const servicesFloors: readonly FloorId[] = ['B1', 'L1', 'L2', 'L5'];
  const bohFloors: readonly FloorId[] = ['B1', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8'];

  return [
    {
      id: 'grand-arrival',
      code: 'ZN-ARR',
      name: 'Grand Arrival District',
      description:
        'South exterior arrival forecourt, cantilevered entrance portal, B1 drop-off/parking transition, and L1–L2 arrival lobby gallery.',
      accessClass: 'public',
      floorIds: arrivalFloors,
      bounds: makeBounds(-48, 48, plazaStartZ, facadeZ + 26, arrivalFloors),
      streamingGroup: 'core-arrival',
      lodProfile: 'landmark-atrium',
      verticalCirculationIds: ['vc-atrium-escalator-east', 'vc-atrium-passenger-lift-west'],
      implementationStatus: 'prototype-active',
      isProvisional: true,
      ownerApproved: false,
    },
    {
      id: 'central-grand-atrium',
      code: 'ZN-ATR',
      name: 'Central Grand Atrium',
      description:
        'Eight-level sunlit architectural spine uniting all retail levels with panoramic sky-bridge crossings, escalators, and visual wayfinding.',
      accessClass: 'public',
      floorIds: atriumFloors,
      bounds: makeBounds(-atriumHalfW, atriumHalfW, facadeZ, atriumEndZ, atriumFloors),
      streamingGroup: 'core-atrium',
      lodProfile: 'landmark-atrium',
      verticalCirculationIds: [
        'vc-atrium-escalator-east',
        'vc-atrium-escalator-west',
        'vc-atrium-passenger-lift-west',
        'vc-public-stair-east',
      ],
      implementationStatus: 'prototype-active',
      isProvisional: true,
      ownerApproved: false,
    },
    {
      id: 'retail-wing-a',
      code: 'ZN-WGA',
      name: 'Retail Wing A',
      description:
        'West multi-floor commercial retail wing (L1–L7) organized on the 9m modular bay grid for future third-party merchant storefronts.',
      accessClass: 'public',
      floorIds: wingFloors,
      bounds: makeBounds(-halfW, -atriumHalfW, facadeZ, bohStartZ - 20, wingFloors),
      streamingGroup: 'wing-west',
      lodProfile: 'retail-concourse',
      verticalCirculationIds: ['vc-atrium-escalator-west', 'vc-wing-a-lift-core'],
      implementationStatus: 'planned-architecture',
      isProvisional: true,
      ownerApproved: false,
    },
    {
      id: 'retail-wing-b',
      code: 'ZN-WGB',
      name: 'Retail Wing B',
      description:
        'East multi-floor commercial retail wing (L1–L7) symmetrical to Wing A with dedicated anchor bays and concourse promenades.',
      accessClass: 'public',
      floorIds: wingFloors,
      bounds: makeBounds(atriumHalfW, halfW, facadeZ, bohStartZ - 20, wingFloors),
      streamingGroup: 'wing-east',
      lodProfile: 'retail-concourse',
      verticalCirculationIds: [
        'vc-atrium-escalator-east',
        'vc-wing-b-lift-core',
        'vc-public-stair-east',
      ],
      implementationStatus: 'planned-architecture',
      isProvisional: true,
      ownerApproved: false,
    },
    {
      id: 'dining-district',
      code: 'ZN-DIN',
      name: 'Dining District',
      description:
        'Multi-level culinary promenade spanning L1 cafe frontage and L4/L6/L7 north-east dining terraces overlooking the atrium.',
      accessClass: 'public',
      floorIds: diningFloors,
      bounds: makeBounds(12, halfW, atriumEndZ, bohStartZ, diningFloors),
      streamingGroup: 'north-dining',
      lodProfile: 'retail-concourse',
      verticalCirculationIds: ['vc-wing-b-lift-core', 'vc-public-stair-east'],
      implementationStatus: 'planned-architecture',
      isProvisional: true,
      ownerApproved: false,
    },
    {
      id: 'entertainment-district',
      code: 'ZN-ENT',
      name: 'Entertainment District',
      description:
        'High-ceiling crown levels (L7–L8) reserved for interactive venues, cinema-scale halls, and panoramic sky-level attractions.',
      accessClass: 'public',
      floorIds: entertainmentFloors,
      bounds: makeBounds(-halfW, halfW, atriumEndZ - 16, bohStartZ, entertainmentFloors),
      streamingGroup: 'crown-entertainment',
      lodProfile: 'high-bay-venue',
      verticalCirculationIds: [
        'vc-atrium-escalator-east',
        'vc-atrium-passenger-lift-west',
        'vc-wing-a-lift-core',
        'vc-wing-b-lift-core',
      ],
      implementationStatus: 'planned-architecture',
      isProvisional: true,
      ownerApproved: false,
    },
    {
      id: 'community-district',
      code: 'ZN-COM',
      name: 'Community District',
      description:
        'Multi-level civic lounges, exhibition courts, and event plazas spanning L3, L5, and L6 along the north-west quadrant.',
      accessClass: 'public',
      floorIds: communityFloors,
      bounds: makeBounds(-halfW, -12, atriumEndZ, bohStartZ, communityFloors),
      streamingGroup: 'north-community',
      lodProfile: 'retail-concourse',
      verticalCirculationIds: ['vc-wing-a-lift-core', 'vc-atrium-passenger-lift-west'],
      implementationStatus: 'planned-architecture',
      isProvisional: true,
      ownerApproved: false,
    },
    {
      id: 'services-district',
      code: 'ZN-SRV',
      name: 'Services District',
      description:
        'Visitor concierge, mobility assistance, parking lobby links, restrooms, and public wayfinding hubs across B1, L1, L2, and L5.',
      accessClass: 'public',
      floorIds: servicesFloors,
      bounds: makeBounds(-32, 32, facadeZ + 8, atriumEndZ + 18, servicesFloors),
      streamingGroup: 'core-services',
      lodProfile: 'retail-concourse',
      verticalCirculationIds: ['vc-atrium-passenger-lift-west', 'vc-atrium-escalator-east'],
      implementationStatus: 'prototype-active',
      isProvisional: true,
      ownerApproved: false,
    },
    {
      id: 'back-of-house-logistics',
      code: 'ZN-BOH',
      name: 'Back-of-House and Logistics',
      description:
        'Restricted service spine spanning B1 through L8 along the north perimeter for loading bays, freight lifts, MEP risers, and merchant logistics.',
      accessClass: 'restricted-service',
      floorIds: bohFloors,
      bounds: makeBounds(-halfW, halfW, bohStartZ, buildingBackZ, bohFloors),
      streamingGroup: 'north-logistics',
      lodProfile: 'service-restricted',
      verticalCirculationIds: ['vc-north-service-lift-core', 'vc-north-service-stair-core'],
      implementationStatus: 'planned-architecture',
      isProvisional: true,
      ownerApproved: false,
    },
  ];
}

/**
 * Generates modular per-(floor, zone) streaming chunk descriptors from the
 * floor & zone registries. Strictly marks only the active Phase 2.2/2.3
 * prototype chunk as `hasActiveRenderer: true` so no unloaded R3/R4 geometry
 * is ever misreported as rendered.
 */
export function buildWorldChunkCatalog(
  floors: readonly MasterplanFloorMetadata[],
  zones: readonly MasterplanZoneMetadata[],
): readonly WorldChunkDescriptor[] {
  const chunks: WorldChunkDescriptor[] = [];

  for (const floor of floors) {
    for (const zoneId of floor.zoneIds) {
      const zone = zones.find((z) => z.id === zoneId);
      if (!zone) {
        continue;
      }

      const chunkId = `chunk-${floor.id.toLowerCase()}-${zoneId}`;
      const isActiveLobbyPrototype = floor.id === 'L1' && zoneId === 'grand-arrival';
      const residenceClass: ChunkResidenceClass =
        zoneId === 'central-grand-atrium' || isActiveLobbyPrototype
          ? 'persistent-core'
          : zoneId === 'back-of-house-logistics'
            ? 'on-demand-interior'
            : 'streamed-zone';

      const defaultChunkMaxY = floor.elevationY + floor.floorToFloorHeight;
      // Preserve legacy Phase 2.2/2.3 lobby ceiling & elevator crown (Y = 9.6m) inside chunk-l1-grand-arrival bounds
      const chunkMaxY = isActiveLobbyPrototype
        ? Math.max(defaultChunkMaxY, MALL_LOBBY_SPEC.ceilingHeight)
        : defaultChunkMaxY;

      chunks.push({
        chunkId,
        label: `${floor.shortLabel} · ${zone.name}`,
        floorId: floor.id,
        zoneId,
        bounds: {
          minX: zone.bounds.minX,
          maxX: zone.bounds.maxX,
          minY: floor.elevationY,
          maxY: Number(chunkMaxY.toFixed(3)),
          minZ: zone.bounds.minZ,
          maxZ: zone.bounds.maxZ,
        },
        residenceClass,
        loadPriority: residenceClass === 'persistent-core' ? 0 : floor.streaming.loadPriority + 1,
        hasActiveRenderer: isActiveLobbyPrototype,
        assetManifestRefs: [],
        budget:
          residenceClass === 'persistent-core'
            ? { maxDrawCalls: 140, maxTriangles: 120_000, maxTextureMemoryMb: 32 }
            : { maxDrawCalls: 95, maxTriangles: 80_000, maxTextureMemoryMb: 24 },
      });
    }
  }

  return chunks;
}

export function getZoneById(
  zones: readonly MasterplanZoneMetadata[],
  zoneId: ZoneId,
): MasterplanZoneMetadata | undefined {
  return zones.find((z) => z.id === zoneId);
}

export function getZonesForFloor(
  zones: readonly MasterplanZoneMetadata[],
  floorId: FloorId,
): readonly MasterplanZoneMetadata[] {
  return zones.filter((z) => z.floorIds.includes(floorId));
}

export function getZonesContainingPoint(
  zones: readonly MasterplanZoneMetadata[],
  point: WorldCoordinatePoint,
): readonly MasterplanZoneMetadata[] {
  return zones.filter((zone) => isPointWithinBounds(point, zone.bounds));
}
