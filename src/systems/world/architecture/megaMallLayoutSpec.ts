/**
 * Rezvok Mega Mall — Complete Multi-Floor Architectural Layout Specification (Phase R4).
 *
 * Single source of truth for the integrated 9-level walkable shopping mall
 * (`B1` + `L1`–`L8`), derived directly from `REZVOK_MEGAMALL_MASTERPLAN.floors`
 * (`B1 = -5.2m`, `L1 = 0.0m`, `L2 = +6.2m`, ..., `L8 = +37.8m`, roof `44.6m`).
 *
 * Compatibility Guarantee:
 * - Preserves Phase 2.2/2.3 Arrival Lobby (`X ∈ [-13, +13], Z ∈ [-12, +14]`) and
 *   its legacy `+4.8m` representative upper gallery intact without moving them.
 * - Connects the L1 Main Lobby seamlessly into the monumental 8-level Central
 *   Grand Atrium (`Z ∈ [+14, +62]`) through the open Grand Concourse Portal at `Z = +14`.
 * - Keeps all dimensions explicitly provisional (`isProvisional: true, ownerApproved: false`).
 * - Pure TypeScript (zero Babylon.js imports) so geometry, alignment, and collision
 *   invariants are deterministically unit-tested in Node.
 */

import type { FloorId, ZoneId } from '../../../../shared/domain/worldMasterplan.ts';
import { MALL_LOBBY_SPEC } from '../environment/config.ts';
import { REPRESENTATIVE_UPPER_FLOOR_DEF } from '../environment/floors/FloorConfig.ts';
import {
  getFloorById,
  REZVOK_MEGAMALL_MASTERPLAN,
  type MegaMallMasterplan,
} from '../masterplan/index.ts';
import type { SolidAabbCollider } from '../gameplay/collision.ts';

export type FloorArchitecturalTheme =
  | 'underground-parking-services'
  | 'grand-arrival-atrium-plaza'
  | 'lower-retail-gallery'
  | 'community-retail-gallery'
  | 'dining-terrace-gallery'
  | 'skybridge-community-gallery'
  | 'upper-exhibition-gallery'
  | 'highbay-entertainment-entry'
  | 'crown-skylight-atrium';

export interface FloorIdentityProfile {
  readonly floorId: FloorId;
  readonly displayName: string;
  readonly elevationY: number;
  readonly floorToFloorHeight: number;
  readonly clearCeilingHeight: number;
  readonly slabThickness: number;
  readonly theme: FloorArchitecturalTheme;
  readonly architecturalFeature: string;
  readonly hasAtriumVoid: boolean;
  readonly hasSkyBridge: boolean;
  readonly hasSkylightRoof: boolean;
  readonly accentColorHex: string;
}

export interface WalkableDeckRect {
  readonly id: string;
  readonly floorId: FloorId;
  readonly zoneId: ZoneId;
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly elevationY: number;
}

export interface StairFlightSpec {
  readonly id: string;
  readonly fromFloorId: FloorId;
  readonly toFloorId: FloorId;
  readonly leg: 'lower-eastbound' | 'upper-westbound';
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  /** Elevation at `startX` (meters). */
  readonly startX: number;
  readonly startY: number;
  /** Elevation at `endX` (meters). */
  readonly endX: number;
  readonly endY: number;
  readonly stepCount: number;
}

export interface StairLandingSpec {
  readonly id: string;
  readonly floorId: FloorId;
  readonly kind: 'floor-landing' | 'mid-landing';
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly elevationY: number;
}

export interface OperationalEscalatorSpec {
  readonly id: string;
  readonly direction: 'up' | 'down';
  readonly fromFloorId: FloorId;
  readonly toFloorId: FloorId;
  readonly centerX: number;
  readonly widthX: number;
  /** Z coordinate where the inclined step belt begins at the lower level. */
  readonly lowEndZ: number;
  /** Z coordinate where the inclined step belt ends at the upper level. */
  readonly highEndZ: number;
  readonly lowElevationY: number;
  readonly highElevationY: number;
  /** Horizontal landing plate depth at both ends (meters). */
  readonly landingDepthZ: number;
  /** Conveyor travel speed along horizontal Z (meters/sec). */
  readonly horizontalSpeedMps: number;
  readonly stepCount: number;
}

export interface OperationalElevatorShaftSpec {
  readonly id: string;
  readonly label: string;
  readonly servedFloorIds: readonly FloorId[];
  readonly centerX: number;
  readonly centerZ: number;
  readonly cabinWidthX: number;
  readonly cabinDepthZ: number;
  readonly cabinHeightY: number;
  /** Which side the sliding door opens toward (`+x` = east into atrium, `-x` = west into atrium). */
  readonly doorFacing: '+x' | '-x';
  readonly doorOpeningWidthZ: number;
  readonly doorOpeningHeightY: number;
  /** Exterior call button point outside the landing door on every served floor. */
  readonly callPanelX: number;
  readonly callPanelZ: number;
  readonly initialFloorId: FloorId;
  readonly travelSpeedMps: number;
  readonly doorTransitionSec: number;
  readonly doorHoldOpenSec: number;
}

export interface MegaMallArchitectureSpec {
  readonly isProvisional: true;
  readonly ownerApproved: false;
  readonly legacyGalleryPreservationNote: string;
  readonly playableEnvelope: Readonly<{
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
    readonly minY: number;
    readonly maxY: number;
  }>;
  readonly atriumOuterBounds: Readonly<{
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  }>;
  readonly atriumVoidBounds: Readonly<{
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  }>;
  readonly grandConcoursePortal: Readonly<{
    readonly z: number;
    readonly halfWidthX: number;
    readonly heightY: number;
  }>;
  readonly wingBounds: Readonly<{
    readonly westMinX: number;
    readonly westMaxX: number;
    readonly eastMinX: number;
    readonly eastMaxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  }>;
  readonly northConcourseBounds: Readonly<{
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  }>;
  readonly skyBridgeBounds: Readonly<{
    readonly floorId: 'L5';
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  }>;
  readonly staircaseBounds: Readonly<{
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
    readonly doorwayZMin: number;
    readonly doorwayZMax: number;
  }>;
  readonly skylightRoofY: number;
  readonly floors: readonly FloorIdentityProfile[];
  readonly walkableDecks: readonly WalkableDeckRect[];
  readonly stairFlights: readonly StairFlightSpec[];
  readonly stairLandings: readonly StairLandingSpec[];
  readonly escalators: readonly OperationalEscalatorSpec[];
  readonly elevatorShafts: readonly OperationalElevatorShaftSpec[];
  readonly staticColliders: readonly SolidAabbCollider[];
}

const FLOOR_THEME_MAP: Record<
  FloorId,
  {
    readonly theme: FloorArchitecturalTheme;
    readonly feature: string;
    readonly accentColorHex: string;
  }
> = {
  B1: {
    theme: 'underground-parking-services',
    feature: 'Underground Parking Bays, Structural Transfer Columns & Lift Concourse',
    accentColorHex: '#5c7a99',
  },
  L1: {
    theme: 'grand-arrival-atrium-plaza',
    feature: 'Preserved Arrival Lobby, Grand Concourse Portal & Sunlit Atrium Plaza',
    accentColorHex: '#2c7a5b',
  },
  L2: {
    theme: 'lower-retail-gallery',
    feature: 'Main Retail Gallery Ring & Champagne-Bronze Atrium Balconies',
    accentColorHex: '#b88f4d',
  },
  L3: {
    theme: 'community-retail-gallery',
    feature: 'Timber-Baffled Retail Galleries & North Community Seating Court',
    accentColorHex: '#a16b3f',
  },
  L4: {
    theme: 'dining-terrace-gallery',
    feature: 'Mid-Level Dining Terrace Pergola & Open Atrium Overlook',
    accentColorHex: '#c46f3b',
  },
  L5: {
    theme: 'skybridge-community-gallery',
    feature: 'Cross-Atrium Feature Sky-Bridge & Community Services Gallery',
    accentColorHex: '#3f7c85',
  },
  L6: {
    theme: 'upper-exhibition-gallery',
    feature: 'Upper Exhibition Promenade & Pale Limestone Atrium Ring',
    accentColorHex: '#636fa4',
  },
  L7: {
    theme: 'highbay-entertainment-entry',
    feature: 'High-Bay Coffered Entertainment Concourse & Dining Overlook',
    accentColorHex: '#8d5b8c',
  },
  L8: {
    theme: 'crown-skylight-atrium',
    feature: 'Crown Entertainment Ring Beneath Monumental Vaulted Skylight Roof',
    accentColorHex: '#c9a35d',
  },
};

const FLOOR_SEQUENCE: readonly FloorId[] = ['B1', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8'];

function addBoxCollider(
  out: SolidAabbCollider[],
  id: string,
  category: SolidAabbCollider['category'],
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  minZ: number,
  maxZ: number,
  blocksCamera = true,
): void {
  if (maxX <= minX || maxY <= minY || maxZ <= minZ) {
    return;
  }
  out.push({ id, category, minX, maxX, minY, maxY, minZ, maxZ, blocksCamera });
}

export function buildMegaMallArchitectureSpec(
  masterplan: MegaMallMasterplan = REZVOK_MEGAMALL_MASTERPLAN,
): MegaMallArchitectureSpec {
  const atriumOuterBounds = {
    minX: -18,
    maxX: 18,
    minZ: 14,
    maxZ: 62,
  } as const;

  const atriumVoidBounds = {
    minX: -10.8,
    maxX: 10.8,
    minZ: 20.8,
    maxZ: 51.2,
  } as const;

  const grandConcoursePortal = {
    z: MALL_LOBBY_SPEC.northWallZ, // +14.0
    halfWidthX: 5.1,
    heightY: 4.6,
  } as const;

  const wingBounds = {
    westMinX: -50,
    westMaxX: -18,
    eastMinX: 18,
    eastMaxX: 50,
    minZ: 14,
    maxZ: 62,
  } as const;

  const northConcourseBounds = {
    minX: -34,
    maxX: 34,
    minZ: 62,
    maxZ: 76,
  } as const;

  const skyBridgeBounds = {
    floorId: 'L5' as const,
    minX: -11.2,
    maxX: 11.2,
    minZ: 39.2,
    maxZ: 44.2,
  } as const;

  // Enclosed architectural dog-leg staircase tower off the East Atrium Gallery
  const staircaseBounds = {
    minX: 18.0,
    maxX: 25.4,
    minZ: 42.0,
    maxZ: 48.8,
    doorwayZMin: 42.2,
    doorwayZMax: 48.6,
  } as const;

  const l8Meta = getFloorById(masterplan.floors, 'L8');
  const b1Meta = getFloorById(masterplan.floors, 'B1');
  const skylightRoofY = l8Meta
    ? Number((l8Meta.elevationY + l8Meta.floorToFloorHeight).toFixed(2))
    : 44.6;

  // 1. Per-floor identity profiles directly from canonical masterplan datums
  const floors: FloorIdentityProfile[] = FLOOR_SEQUENCE.map((floorId) => {
    const meta = getFloorById(masterplan.floors, floorId);
    if (!meta) {
      throw new Error(`Missing canonical floor metadata for ${floorId}`);
    }
    const profile = FLOOR_THEME_MAP[floorId];
    return {
      floorId,
      displayName: meta.label,
      elevationY: meta.elevationY,
      floorToFloorHeight: meta.floorToFloorHeight,
      clearCeilingHeight: meta.clearCeilingHeight,
      slabThickness: meta.slabThickness,
      theme: profile.theme,
      architecturalFeature: profile.feature,
      hasAtriumVoid: floorId !== 'B1' && floorId !== 'L1',
      hasSkyBridge: floorId === 'L5',
      hasSkylightRoof: floorId === 'L8',
      accentColorHex: profile.accentColorHex,
    };
  });

  // 2. Operational Elevator Shafts (2 panoramic glass cores serving all 9 floors B1–L8)
  const elevatorShafts: OperationalElevatorShaftSpec[] = [
    {
      id: 'elev-atrium-sw',
      label: 'Atrium South-West Panoramic Lift',
      servedFloorIds: FLOOR_SEQUENCE,
      centerX: -15.8,
      centerZ: 17.4,
      cabinWidthX: 2.8,
      cabinDepthZ: 3.2,
      cabinHeightY: 2.8,
      doorFacing: '+x',
      doorOpeningWidthZ: 2.2,
      doorOpeningHeightY: 2.4,
      callPanelX: -13.9,
      callPanelZ: 17.4,
      initialFloorId: 'L1',
      travelSpeedMps: 4.8,
      doorTransitionSec: 0.75,
      doorHoldOpenSec: 6.0,
    },
    {
      id: 'elev-atrium-ne',
      label: 'Atrium North-East Panoramic Lift',
      servedFloorIds: FLOOR_SEQUENCE,
      centerX: 15.8,
      centerZ: 55.6,
      cabinWidthX: 2.8,
      cabinDepthZ: 3.2,
      cabinHeightY: 2.8,
      doorFacing: '-x',
      doorOpeningWidthZ: 2.2,
      doorOpeningHeightY: 2.4,
      callPanelX: 13.9,
      callPanelZ: 55.6,
      initialFloorId: 'L1',
      travelSpeedMps: 4.8,
      doorTransitionSec: 0.75,
      doorHoldOpenSec: 6.0,
    },
  ];

  // 3. Operational Paired UP (West Atrium Edge) & DOWN (East Atrium Edge) Escalators (B1–L8)
  const escalators: OperationalEscalatorSpec[] = [];
  for (let i = 0; i < floors.length - 1; i += 1) {
    const lowFloor = floors[i];
    const highFloor = floors[i + 1];
    if (!lowFloor || !highFloor) continue;

    escalators.push(
      {
        id: `esc-${lowFloor.floorId.toLowerCase()}-to-${highFloor.floorId.toLowerCase()}-up`,
        direction: 'up',
        fromFloorId: lowFloor.floorId,
        toFloorId: highFloor.floorId,
        centerX: -9.5,
        widthX: 1.9,
        lowEndZ: 22.8,
        highEndZ: 34.0,
        lowElevationY: lowFloor.elevationY,
        highElevationY: highFloor.elevationY,
        landingDepthZ: 2.0,
        horizontalSpeedMps: 1.85,
        stepCount: 22,
      },
      {
        id: `esc-${highFloor.floorId.toLowerCase()}-to-${lowFloor.floorId.toLowerCase()}-down`,
        direction: 'down',
        fromFloorId: highFloor.floorId,
        toFloorId: lowFloor.floorId,
        centerX: 9.5,
        widthX: 1.9,
        lowEndZ: 22.8,
        highEndZ: 34.0,
        lowElevationY: lowFloor.elevationY,
        highElevationY: highFloor.elevationY,
        landingDepthZ: 2.0,
        horizontalSpeedMps: 1.85,
        stepCount: 22,
      },
    );
  }

  // 4. Real Walkable Dog-Leg Architectural Staircase (East Tower connecting B1 ↔ L1 .. L8)
  const stairFlights: StairFlightSpec[] = [];
  const stairLandings: StairLandingSpec[] = [];

  for (let i = 0; i < floors.length; i += 1) {
    const floor = floors[i];
    if (!floor) continue;

    // Main floor landing inside the stairwell opening cleanly into the East Atrium Gallery
    stairLandings.push({
      id: `stair-landing-${floor.floorId.toLowerCase()}`,
      floorId: floor.floorId,
      kind: 'floor-landing',
      minX: staircaseBounds.minX,
      maxX: 19.6,
      minZ: staircaseBounds.minZ,
      maxZ: staircaseBounds.maxZ,
      elevationY: floor.elevationY,
    });

    const nextFloor = floors[i + 1];
    if (!nextFloor) continue;

    const midY = Number(((floor.elevationY + nextFloor.elevationY) / 2).toFixed(3));

    // Intermediate mid-landing on the east side of the stairwell
    stairLandings.push({
      id: `stair-mid-landing-${floor.floorId.toLowerCase()}-${nextFloor.floorId.toLowerCase()}`,
      floorId: floor.floorId,
      kind: 'mid-landing',
      minX: 23.8,
      maxX: staircaseBounds.maxX,
      minZ: staircaseBounds.minZ,
      maxZ: staircaseBounds.maxZ,
      elevationY: midY,
    });

    // Lower flight (South lane: climbs East from X = 19.6 -> 23.8)
    stairFlights.push({
      id: `stair-flight-${floor.floorId.toLowerCase()}-${nextFloor.floorId.toLowerCase()}-lower`,
      fromFloorId: floor.floorId,
      toFloorId: nextFloor.floorId,
      leg: 'lower-eastbound',
      minX: 19.6,
      maxX: 23.8,
      minZ: 42.1,
      maxZ: 45.25,
      startX: 19.6,
      startY: floor.elevationY,
      endX: 23.8,
      endY: midY,
      stepCount: 14,
    });

    // Upper flight (North lane: climbs West from X = 23.8 -> 19.6)
    stairFlights.push({
      id: `stair-flight-${floor.floorId.toLowerCase()}-${nextFloor.floorId.toLowerCase()}-upper`,
      fromFloorId: floor.floorId,
      toFloorId: nextFloor.floorId,
      leg: 'upper-westbound',
      minX: 19.6,
      maxX: 23.8,
      minZ: 45.55,
      maxZ: 48.7,
      startX: 23.8,
      startY: midY,
      endX: 19.6,
      endY: nextFloor.elevationY,
      stepCount: 14,
    });
  }

  // 5. Walkable Floor Decks & Solid Architectural Colliders for All 9 Levels (B1–L8)
  const walkableDecks: WalkableDeckRect[] = [];
  const staticColliders: SolidAabbCollider[] = [];

  // Exterior Forecourt + Preserved Phase 2.2/2.3 Arrival Lobby walkable ground deck (L1, Y = 0)
  walkableDecks.push(
    {
      id: 'deck-exterior-forecourt',
      floorId: 'L1',
      zoneId: 'grand-arrival',
      minX: -38,
      maxX: 38,
      minZ: -40,
      maxZ: MALL_LOBBY_SPEC.entranceZ + 0.5,
      elevationY: 0,
    },
    {
      id: 'deck-preserved-l1-lobby',
      floorId: 'L1',
      zoneId: 'grand-arrival',
      minX: -13,
      maxX: 13,
      minZ: MALL_LOBBY_SPEC.entranceZ - 0.5,
      maxZ: MALL_LOBBY_SPEC.northWallZ + 0.5,
      elevationY: 0,
    },
  );

  // Grand Concourse Portal framing colliders at Z = +14 (replaces the Phase 2.2 solid north wall
  // with an open 10.2m wide x 4.6m tall architectural archway connecting Lobby -> Grand Atrium!)
  addBoxCollider(
    staticColliders,
    'concourse-portal-west-pier',
    'lobby-wall',
    -13.8,
    -grandConcoursePortal.halfWidthX,
    0,
    MALL_LOBBY_SPEC.ceilingHeight + 0.6,
    grandConcoursePortal.z - 0.22,
    grandConcoursePortal.z + 0.65,
    true,
  );
  addBoxCollider(
    staticColliders,
    'concourse-portal-east-pier',
    'lobby-wall',
    grandConcoursePortal.halfWidthX,
    13.8,
    0,
    MALL_LOBBY_SPEC.ceilingHeight + 0.6,
    grandConcoursePortal.z - 0.22,
    grandConcoursePortal.z + 0.65,
    true,
  );
  addBoxCollider(
    staticColliders,
    'concourse-portal-header-transom',
    'lobby-wall',
    -grandConcoursePortal.halfWidthX,
    grandConcoursePortal.halfWidthX,
    grandConcoursePortal.heightY,
    MALL_LOBBY_SPEC.ceilingHeight + 0.6,
    grandConcoursePortal.z - 0.22,
    grandConcoursePortal.z + 0.65,
    true,
  );

  // Build walkable decks, perimeter walls, atrium guardrails, storefront boundaries & centerpiece
  // colliders for every canonical floor B1 through L8
  for (const floor of floors) {
    const fId = floor.floorId;
    const fKey = fId.toLowerCase();
    const y = floor.elevationY;
    const topY = y + floor.floorToFloorHeight;
    const railTopY = y + 1.18;

    // A. Walkable Floor Slabs
    if (!floor.hasAtriumVoid) {
      // B1 & L1 have solid central concourses (L1 has subtle escalator floor cutouts only above B1 flights)
      if (fId === 'B1') {
        walkableDecks.push({
          id: `deck-${fKey}-atrium-hall`,
          floorId: fId,
          zoneId: 'services-district',
          minX: atriumOuterBounds.minX,
          maxX: atriumOuterBounds.maxX,
          minZ: atriumOuterBounds.minZ,
          maxZ: atriumOuterBounds.maxZ,
          elevationY: y,
        });
      } else {
        // L1 Central Grand Atrium Plaza split around the B1->L1 & L1->B1 escalator floor cutouts
        walkableDecks.push(
          {
            id: 'deck-l1-atrium-south',
            floorId: 'L1',
            zoneId: 'central-grand-atrium',
            minX: atriumOuterBounds.minX,
            maxX: atriumOuterBounds.maxX,
            minZ: atriumOuterBounds.minZ,
            maxZ: 22.9,
            elevationY: y,
          },
          {
            id: 'deck-l1-atrium-center',
            floorId: 'L1',
            zoneId: 'central-grand-atrium',
            minX: -8.4,
            maxX: 8.4,
            minZ: 22.8,
            maxZ: 34.1,
            elevationY: y,
          },
          {
            id: 'deck-l1-atrium-west-strip',
            floorId: 'L1',
            zoneId: 'central-grand-atrium',
            minX: atriumOuterBounds.minX,
            maxX: -10.6,
            minZ: 22.8,
            maxZ: 34.1,
            elevationY: y,
          },
          {
            id: 'deck-l1-atrium-east-strip',
            floorId: 'L1',
            zoneId: 'central-grand-atrium',
            minX: 10.6,
            maxX: atriumOuterBounds.maxX,
            minZ: 22.8,
            maxZ: 34.1,
            elevationY: y,
          },
          {
            id: 'deck-l1-atrium-north',
            floorId: 'L1',
            zoneId: 'central-grand-atrium',
            minX: atriumOuterBounds.minX,
            maxX: atriumOuterBounds.maxX,
            minZ: 33.9,
            maxZ: atriumOuterBounds.maxZ,
            elevationY: y,
          },
        );
      }
    } else {
      // L2–L8 Open Central Grand Atrium Void surrounded by 4 wide walkable balcony galleries
      walkableDecks.push(
        {
          id: `deck-${fKey}-atrium-south-bridge`,
          floorId: fId,
          zoneId: 'central-grand-atrium',
          minX: atriumOuterBounds.minX,
          maxX: atriumOuterBounds.maxX,
          minZ: atriumOuterBounds.minZ,
          maxZ: atriumVoidBounds.minZ,
          elevationY: y,
        },
        {
          id: `deck-${fKey}-atrium-north-balcony`,
          floorId: fId,
          zoneId: 'central-grand-atrium',
          minX: atriumOuterBounds.minX,
          maxX: atriumOuterBounds.maxX,
          minZ: atriumVoidBounds.maxZ,
          maxZ: atriumOuterBounds.maxZ,
          elevationY: y,
        },
        {
          id: `deck-${fKey}-atrium-west-gallery`,
          floorId: fId,
          zoneId: 'central-grand-atrium',
          minX: atriumOuterBounds.minX,
          maxX: atriumVoidBounds.minX,
          minZ: atriumVoidBounds.minZ,
          maxZ: atriumVoidBounds.maxZ,
          elevationY: y,
        },
        {
          id: `deck-${fKey}-atrium-east-gallery`,
          floorId: fId,
          zoneId: 'central-grand-atrium',
          minX: atriumVoidBounds.maxX,
          maxX: atriumOuterBounds.maxX,
          minZ: atriumVoidBounds.minZ,
          maxZ: atriumVoidBounds.maxZ,
          elevationY: y,
        },
        // Flush top-landing bridge aprons connecting UP/DOWN escalators smoothly to West & East Galleries
        {
          id: `deck-${fKey}-escalator-apron-west`,
          floorId: fId,
          zoneId: 'central-grand-atrium',
          minX: atriumVoidBounds.minX - 0.25,
          maxX: -8.45,
          minZ: 34.0,
          maxZ: 36.4,
          elevationY: y,
        },
        {
          id: `deck-${fKey}-escalator-apron-east`,
          floorId: fId,
          zoneId: 'central-grand-atrium',
          minX: 8.45,
          maxX: atriumVoidBounds.maxX + 0.25,
          minZ: 34.0,
          maxZ: 36.4,
          elevationY: y,
        },
      );

      // L5 Signature Cross-Atrium Sky-Bridge
      if (floor.hasSkyBridge) {
        walkableDecks.push({
          id: 'deck-l5-cross-atrium-skybridge',
          floorId: 'L5',
          zoneId: 'central-grand-atrium',
          minX: skyBridgeBounds.minX,
          maxX: skyBridgeBounds.maxX,
          minZ: skyBridgeBounds.minZ,
          maxZ: skyBridgeBounds.maxZ,
          elevationY: y,
        });
      }
    }

    // West Retail Wing A, East Retail Wing B, and North Concourse on every floor B1–L8
    // East wing splits cleanly around the enclosed East Staircase Core (`X ∈ [18, 25.4], Z ∈ [42, 48.8]`)
    walkableDecks.push(
      {
        id: `deck-${fKey}-west-wing`,
        floorId: fId,
        zoneId: fId === 'B1' ? 'services-district' : 'retail-wing-a',
        minX: wingBounds.westMinX,
        maxX: wingBounds.westMaxX,
        minZ: wingBounds.minZ,
        maxZ: wingBounds.maxZ,
        elevationY: y,
      },
      {
        id: `deck-${fKey}-east-wing-south`,
        floorId: fId,
        zoneId: fId === 'B1' ? 'services-district' : 'retail-wing-b',
        minX: wingBounds.eastMinX,
        maxX: wingBounds.eastMaxX,
        minZ: wingBounds.minZ,
        maxZ: staircaseBounds.minZ,
        elevationY: y,
      },
      {
        id: `deck-${fKey}-east-wing-outer`,
        floorId: fId,
        zoneId: fId === 'B1' ? 'services-district' : 'retail-wing-b',
        minX: staircaseBounds.maxX,
        maxX: wingBounds.eastMaxX,
        minZ: staircaseBounds.minZ,
        maxZ: staircaseBounds.maxZ,
        elevationY: y,
      },
      {
        id: `deck-${fKey}-east-wing-north`,
        floorId: fId,
        zoneId: fId === 'B1' ? 'services-district' : 'retail-wing-b',
        minX: wingBounds.eastMinX,
        maxX: wingBounds.eastMaxX,
        minZ: staircaseBounds.maxZ,
        maxZ: wingBounds.maxZ,
        elevationY: y,
      },
      {
        id: `deck-${fKey}-north-concourse`,
        floorId: fId,
        zoneId:
          fId === 'L4' || fId === 'L6'
            ? 'dining-district'
            : fId === 'L3' || fId === 'L5'
              ? 'community-district'
              : fId === 'L7' || fId === 'L8'
                ? 'entertainment-district'
                : 'services-district',
        minX: northConcourseBounds.minX,
        maxX: northConcourseBounds.maxX,
        minZ: northConcourseBounds.minZ,
        maxZ: northConcourseBounds.maxZ,
        elevationY: y,
      },
    );

    // B. Atrium Safety Balustrades (Solid Guardrails preventing falling into atrium void on L2–L8)
    // Leaves exact openings at escalator entry/exit landings (`X ∈ [-10.5,-8.5]` and `[+8.5,+10.5]`
    // on South Bridge `Z = 20.8`, and `Z ∈ [33.8,36.2]` on West/East galleries) and L5 skybridge!
    if (floor.hasAtriumVoid) {
      // South bridge overlook rail (split around West UP & East DOWN escalator entry openings)
      const hasUpFromHere = fId !== 'L8';
      const hasDownToHere = fId !== 'L8';
      if (hasUpFromHere || hasDownToHere) {
        addBoxCollider(
          staticColliders,
          `rail-${fKey}-south-center`,
          'lobby-wall',
          -8.45,
          8.45,
          y,
          railTopY,
          atriumVoidBounds.minZ - 0.14,
          atriumVoidBounds.minZ + 0.14,
          false,
        );
      } else {
        // L8 has no escalators ascending higher, so south atrium rail is continuous!
        addBoxCollider(
          staticColliders,
          `rail-${fKey}-south-full`,
          'lobby-wall',
          atriumVoidBounds.minX,
          atriumVoidBounds.maxX,
          y,
          railTopY,
          atriumVoidBounds.minZ - 0.14,
          atriumVoidBounds.minZ + 0.14,
          false,
        );
      }

      // North atrium balcony continuous overlook rail
      addBoxCollider(
        staticColliders,
        `rail-${fKey}-north-full`,
        'lobby-wall',
        atriumVoidBounds.minX,
        atriumVoidBounds.maxX,
        y,
        railTopY,
        atriumVoidBounds.maxZ - 0.14,
        atriumVoidBounds.maxZ + 0.14,
        false,
      );

      // West atrium gallery rail (leaves open exit cutout Z ∈ [33.8, 36.4] for UP escalator landing,
      // and on L5 also leaves open cutout Z ∈ [39.2, 44.2] for Cross-Atrium Sky-Bridge)
      addBoxCollider(
        staticColliders,
        `rail-${fKey}-west-south`,
        'lobby-wall',
        atriumVoidBounds.minX - 0.14,
        atriumVoidBounds.minX + 0.14,
        y,
        railTopY,
        atriumVoidBounds.minZ,
        33.75,
        false,
      );
      if (floor.hasSkyBridge) {
        addBoxCollider(
          staticColliders,
          `rail-${fKey}-west-mid`,
          'lobby-wall',
          atriumVoidBounds.minX - 0.14,
          atriumVoidBounds.minX + 0.14,
          y,
          railTopY,
          36.35,
          skyBridgeBounds.minZ,
          false,
        );
        addBoxCollider(
          staticColliders,
          `rail-${fKey}-west-north`,
          'lobby-wall',
          atriumVoidBounds.minX - 0.14,
          atriumVoidBounds.minX + 0.14,
          y,
          railTopY,
          skyBridgeBounds.maxZ,
          atriumVoidBounds.maxZ,
          false,
        );
      } else {
        addBoxCollider(
          staticColliders,
          `rail-${fKey}-west-north`,
          'lobby-wall',
          atriumVoidBounds.minX - 0.14,
          atriumVoidBounds.minX + 0.14,
          y,
          railTopY,
          36.35,
          atriumVoidBounds.maxZ,
          false,
        );
      }

      // East atrium gallery rail (leaves open entry cutout Z ∈ [33.8, 36.4] for DOWN escalator,
      // and on L5 also leaves open cutout Z ∈ [39.2, 44.2] for Cross-Atrium Sky-Bridge)
      addBoxCollider(
        staticColliders,
        `rail-${fKey}-east-south`,
        'lobby-wall',
        atriumVoidBounds.maxX - 0.14,
        atriumVoidBounds.maxX + 0.14,
        y,
        railTopY,
        atriumVoidBounds.minZ,
        33.75,
        false,
      );
      if (floor.hasSkyBridge) {
        addBoxCollider(
          staticColliders,
          `rail-${fKey}-east-mid`,
          'lobby-wall',
          atriumVoidBounds.maxX - 0.14,
          atriumVoidBounds.maxX + 0.14,
          y,
          railTopY,
          36.35,
          skyBridgeBounds.minZ,
          false,
        );
        addBoxCollider(
          staticColliders,
          `rail-${fKey}-east-north`,
          'lobby-wall',
          atriumVoidBounds.maxX - 0.14,
          atriumVoidBounds.maxX + 0.14,
          y,
          railTopY,
          skyBridgeBounds.maxZ,
          atriumVoidBounds.maxZ,
          false,
        );
        // L5 Sky-Bridge north & south glass railings
        addBoxCollider(
          staticColliders,
          'rail-l5-skybridge-south',
          'lobby-wall',
          atriumVoidBounds.minX,
          atriumVoidBounds.maxX,
          y,
          railTopY,
          skyBridgeBounds.minZ - 0.14,
          skyBridgeBounds.minZ + 0.14,
          false,
        );
        addBoxCollider(
          staticColliders,
          'rail-l5-skybridge-north',
          'lobby-wall',
          atriumVoidBounds.minX,
          atriumVoidBounds.maxX,
          y,
          railTopY,
          skyBridgeBounds.maxZ - 0.14,
          skyBridgeBounds.maxZ + 0.14,
          false,
        );
      } else {
        addBoxCollider(
          staticColliders,
          `rail-${fKey}-east-north`,
          'lobby-wall',
          atriumVoidBounds.maxX - 0.14,
          atriumVoidBounds.maxX + 0.14,
          y,
          railTopY,
          36.35,
          atriumVoidBounds.maxZ,
          false,
        );
      }
    }

    // L1 escalator pit guardrails flanking the B1<->L1 floor cutouts so players never fall into B1 pit
    if (fId === 'L1') {
      addBoxCollider(
        staticColliders,
        'rail-l1-west-b1-pit-inner',
        'lobby-wall',
        -8.5,
        -8.25,
        y,
        railTopY,
        22.7,
        34.0,
        false,
      );
      addBoxCollider(
        staticColliders,
        'rail-l1-west-b1-pit-outer',
        'lobby-wall',
        -10.75,
        -10.5,
        y,
        railTopY,
        22.7,
        34.0,
        false,
      );
      addBoxCollider(
        staticColliders,
        'rail-l1-east-b1-pit-inner',
        'lobby-wall',
        8.25,
        8.5,
        y,
        railTopY,
        22.7,
        34.0,
        false,
      );
      addBoxCollider(
        staticColliders,
        'rail-l1-east-b1-pit-outer',
        'lobby-wall',
        10.5,
        10.75,
        y,
        railTopY,
        22.7,
        34.0,
        false,
      );
      // L1 Central Atrium architectural planter pavilion at (0, 41.5)
      addBoxCollider(
        staticColliders,
        'l1-atrium-centerpiece-planter',
        'planter',
        -2.6,
        2.6,
        y,
        y + 1.4,
        39.0,
        44.0,
        false,
      );
    }

    // C. Floor Outer Architectural Perimeter Enclosures (South, West, East, North)
    // South wall of multi-floor interior at Z = +14 (open only on L1 at Grand Concourse Portal X ∈ [-5.1, +5.1])
    if (fId === 'L1') {
      addBoxCollider(
        staticColliders,
        'wall-l1-south-west-wing',
        'lobby-wall',
        wingBounds.westMinX - 0.6,
        -13.0,
        y,
        topY,
        wingBounds.minZ - 0.4,
        wingBounds.minZ + 0.35,
        true,
      );
      addBoxCollider(
        staticColliders,
        'wall-l1-south-east-wing',
        'lobby-wall',
        13.0,
        wingBounds.eastMaxX + 0.6,
        y,
        topY,
        wingBounds.minZ - 0.4,
        wingBounds.minZ + 0.35,
        true,
      );
    } else {
      addBoxCollider(
        staticColliders,
        `wall-${fKey}-south-full`,
        'lobby-wall',
        wingBounds.westMinX - 0.6,
        wingBounds.eastMaxX + 0.6,
        y,
        topY,
        wingBounds.minZ - 0.4,
        wingBounds.minZ + 0.35,
        true,
      );
    }

    // West & East outer end-walls of Retail Wings A & B
    addBoxCollider(
      staticColliders,
      `wall-${fKey}-west-end`,
      'lobby-wall',
      wingBounds.westMinX - 0.6,
      wingBounds.westMinX + 0.25,
      y,
      topY,
      wingBounds.minZ,
      wingBounds.maxZ,
      true,
    );
    addBoxCollider(
      staticColliders,
      `wall-${fKey}-east-end`,
      'lobby-wall',
      wingBounds.eastMaxX - 0.25,
      wingBounds.eastMaxX + 0.6,
      y,
      topY,
      wingBounds.minZ,
      wingBounds.maxZ,
      true,
    );

    // North perimeter walls flanking North Concourse (X ∈ [-50,-34] and [+34,+50] at Z = 62)
    addBoxCollider(
      staticColliders,
      `wall-${fKey}-north-wing-west`,
      'lobby-wall',
      wingBounds.westMinX - 0.4,
      northConcourseBounds.minX,
      y,
      topY,
      wingBounds.maxZ - 0.2,
      wingBounds.maxZ + 0.6,
      true,
    );
    addBoxCollider(
      staticColliders,
      `wall-${fKey}-north-wing-east`,
      'lobby-wall',
      northConcourseBounds.maxX,
      wingBounds.eastMaxX + 0.4,
      y,
      topY,
      wingBounds.maxZ - 0.2,
      wingBounds.maxZ + 0.6,
      true,
    );

    // North Concourse outer perimeter walls (West X=-34, East X=+34, North Z=+76 — BOH restricted boundary)
    addBoxCollider(
      staticColliders,
      `wall-${fKey}-north-court-west`,
      'lobby-wall',
      northConcourseBounds.minX - 0.5,
      northConcourseBounds.minX + 0.25,
      y,
      topY,
      northConcourseBounds.minZ,
      northConcourseBounds.maxZ,
      true,
    );
    addBoxCollider(
      staticColliders,
      `wall-${fKey}-north-court-east`,
      'lobby-wall',
      northConcourseBounds.maxX - 0.25,
      northConcourseBounds.maxX + 0.5,
      y,
      topY,
      northConcourseBounds.minZ,
      northConcourseBounds.maxZ,
      true,
    );
    addBoxCollider(
      staticColliders,
      `wall-${fKey}-north-boh-boundary`,
      'lobby-wall',
      northConcourseBounds.minX - 0.4,
      northConcourseBounds.maxX + 0.4,
      y,
      topY,
      northConcourseBounds.maxZ - 0.25,
      northConcourseBounds.maxZ + 0.6,
      true,
    );

    // D. Enclosed Staircase Core Perimeter Walls (open ONLY on West atrium side X = 18.0)
    addBoxCollider(
      staticColliders,
      `stair-wall-${fKey}-south`,
      'lobby-wall',
      staircaseBounds.minX,
      staircaseBounds.maxX + 0.25,
      y,
      topY,
      staircaseBounds.minZ - 0.22,
      staircaseBounds.minZ + 0.12,
      true,
    );
    addBoxCollider(
      staticColliders,
      `stair-wall-${fKey}-north`,
      'lobby-wall',
      staircaseBounds.minX,
      staircaseBounds.maxX + 0.25,
      y,
      topY,
      staircaseBounds.maxZ - 0.12,
      staircaseBounds.maxZ + 0.22,
      true,
    );
    addBoxCollider(
      staticColliders,
      `stair-wall-${fKey}-east`,
      'lobby-wall',
      staircaseBounds.maxX - 0.12,
      staircaseBounds.maxX + 0.25,
      y,
      topY,
      staircaseBounds.minZ,
      staircaseBounds.maxZ,
      true,
    );
    // Thin center handrail spine separating lower & upper flights inside the stairwell
    addBoxCollider(
      staticColliders,
      `stair-divider-${fKey}`,
      'lobby-wall',
      19.65,
      23.75,
      y,
      topY,
      45.28,
      45.52,
      false,
    );

    // E. Architectural Structural Columns (matching 3D instanced columns on each floor)
    const columnCoords: readonly [number, number][] = [
      [-17.4, 24],
      [-17.4, 36],
      [-17.4, 48],
      [17.4, 24],
      [17.4, 36],
      [17.4, 51.5],
      [-32, 26],
      [-32, 48],
      [32, 26],
      [32, 48],
    ];
    for (let cIdx = 0; cIdx < columnCoords.length; cIdx += 1) {
      const coord = columnCoords[cIdx];
      if (!coord) continue;
      addBoxCollider(
        staticColliders,
        `col-${fKey}-${cIdx}`,
        'pillar',
        coord[0] - 0.45,
        coord[0] + 0.45,
        y,
        topY,
        coord[1] - 0.45,
        coord[1] + 0.45,
        true,
      );
    }
  }

  return {
    isProvisional: true,
    ownerApproved: false,
    legacyGalleryPreservationNote: `Preserved Phase 2.2/2.3 Arrival Lobby (Z ∈ [-12, +14]) and legacy +${REPRESENTATIVE_UPPER_FLOOR_DEF.elevationY}m Arrival Mezzanine remain intact and non-overlapping with canonical Phase R4 B1–L8 floors (Z ≥ +14, L2 = +6.2m).`,
    playableEnvelope: {
      minX: wingBounds.westMinX + 0.3,
      maxX: wingBounds.eastMaxX - 0.3,
      minZ: -39.4,
      maxZ: northConcourseBounds.maxZ - 0.3,
      minY: (b1Meta?.elevationY ?? -5.2) - 4.0,
      maxY: skylightRoofY + 4.0,
    },
    atriumOuterBounds,
    atriumVoidBounds,
    grandConcoursePortal,
    wingBounds,
    northConcourseBounds,
    skyBridgeBounds,
    staircaseBounds,
    skylightRoofY,
    floors,
    walkableDecks,
    stairFlights,
    stairLandings,
    escalators,
    elevatorShafts,
    staticColliders,
  };
}

export const REZVOK_MEGAMALL_ARCHITECTURE: MegaMallArchitectureSpec = buildMegaMallArchitectureSpec();
