/**
 * Centrally configurable provisional architectural dimension defaults for the
 * Rezvok Mega Mall (Phase R2).
 *
 * All dimensions are engineering defaults (`isProvisional: true`, `ownerApproved: false`)
 * aligned to the accepted Phase 2.2/2.3 world origin (`1 unit = 1 meter`, `L1 = 0.0m`,
 * arrival facade at `Z = -12m`). Adjusting this single specification recalculates
 * every floor elevation, zone bounding box, area estimate, and chunk coordinate.
 */

import type {
  DimensionalAssumption,
  FloorId,
  WorldDimensionSpec,
} from '../../../../shared/domain/worldMasterplan.ts';
import { MALL_LOBBY_SPEC } from '../environment/config.ts';

export const DEFAULT_MEGAMALL_DIMENSIONS: WorldDimensionSpec = {
  isProvisional: true,
  ownerApproved: false,
  unit: 'meters',
  coordinateConvention: 'left-handed-y-up-babylon',
  buildingWidthX: 180,
  buildingDepthZ: 140,
  arrivalFacadeZ: MALL_LOBBY_SPEC.entranceZ, // -12m (preserved Phase 2.2 entrance plane)
  arrivalPlazaDepthZ: 28,
  grandAtriumWidthX: 36,
  grandAtriumDepthZ: 68,
  primaryConcourseWidth: 9.6,
  standardSlabThickness: 0.45,
  basementSlabThickness: 0.6,
  floorHeights: {
    B1: 5.2,
    L1: 6.2,
    L2: 5.2,
    L3: 5.2,
    L4: 5.2,
    L5: 5.2,
    L6: 5.2,
    L7: 5.6,
    L8: 6.8,
  },
  backOfHouseDepthZ: 16,
  structuralGridModule: 9.0,
};

export interface WorldDimensionOverrides {
  readonly buildingWidthX?: number;
  readonly buildingDepthZ?: number;
  readonly arrivalPlazaDepthZ?: number;
  readonly grandAtriumWidthX?: number;
  readonly grandAtriumDepthZ?: number;
  readonly primaryConcourseWidth?: number;
  readonly standardSlabThickness?: number;
  readonly basementSlabThickness?: number;
  readonly backOfHouseDepthZ?: number;
  readonly structuralGridModule?: number;
  readonly floorHeights?: Partial<Readonly<Record<FloorId, number>>>;
}

/**
 * Resolves a validated, immutable WorldDimensionSpec by merging optional
 * overrides onto the canonical provisional defaults.
 */
export function resolveMegaMallDimensions(
  overrides: WorldDimensionOverrides = {},
): WorldDimensionSpec {
  return {
    ...DEFAULT_MEGAMALL_DIMENSIONS,
    ...overrides,
    isProvisional: true,
    ownerApproved: false,
    unit: 'meters',
    coordinateConvention: 'left-handed-y-up-babylon',
    arrivalFacadeZ: DEFAULT_MEGAMALL_DIMENSIONS.arrivalFacadeZ,
    floorHeights: {
      ...DEFAULT_MEGAMALL_DIMENSIONS.floorHeights,
      ...(overrides.floorHeights ?? {}),
    },
  };
}

/**
 * Documented architectural rationale for every major provisional engineering default.
 */
export const DIMENSION_ASSUMPTION_LOG: readonly DimensionalAssumption[] = [
  {
    id: 'dim-origin-datum',
    parameter: 'L1 Finished Floor Datum (Y = 0.0m) & Arrival Plane (Z = -12.0m)',
    provisionalValue: 'Y = 0.0m, Z = -12.0m',
    rationale:
      'Preserves exact continuity with the accepted Phase 2.2 Entrance & Main Lobby geometry so existing arrival sightlines remain anchored without rework.',
  },
  {
    id: 'dim-building-footprint',
    parameter: 'Integrated Building Footprint (Width X × Depth Z)',
    provisionalValue: '180m × 140m (25,200 m² gross per typical plate)',
    rationale:
      'Provides comfortable regional mega-mall scale inspired by contemporary Malaysian shopping complexes, accommodating a central 36m atrium flanked by two symmetrical 72m commercial wings plus a 16m north logistics spine.',
  },
  {
    id: 'dim-grand-atrium',
    parameter: 'Central Grand Atrium Envelope',
    provisionalValue: '36m (W) × 68m (D) across L1–L8',
    rationale:
      'Creates a dramatic sunlit multi-floor visual landmark that anchors wayfinding across all 8 retail levels while keeping cross-atrium draw distances manageable for LOD streaming.',
  },
  {
    id: 'dim-floor-heights',
    parameter: 'Floor-to-Floor Heights (B1 = 5.2m, L1 = 6.2m, L2–L6 = 5.2m, L7 = 5.6m, L8 = 6.8m)',
    provisionalValue: '5.2m – 6.8m',
    rationale:
      'B1 (5.2m) accommodates parking clearance, transfer beams, and service ducts; L1 (6.2m) elevates flagship ground arrival volume; L2–L6 (5.2m) provide generous commercial ceiling clearance (~4.75m clear); L7 (5.6m) supports dining/entertainment transitions; L8 (6.8m) supports high-bay entertainment venues and skylight trusses. Supersedes Phase 2.3 4.8m prototype height only when Phase R4 replaces the prototype shell.',
  },
  {
    id: 'dim-slab-thickness',
    parameter: 'Structural Slab Thickness',
    provisionalValue: '0.60m (B1 transfer) / 0.45m (L1–L8 retail)',
    rationale:
      'Prevents vertical camera/mesh z-fighting between stacked floors and reserves realistic ceiling plenum depth for future lighting, signage mounts, and MEP.',
  },
  {
    id: 'dim-structural-grid',
    parameter: 'Structural Column Bay Module',
    provisionalValue: '9.0m × 9.0m grid',
    rationale:
      'Aligns cleanly with modular retail storefront bays (9m small, 18m medium/large, 27m+ flagship/anchor) and enables aggressive InstancedMesh column and railing reuse.',
  },
] as const;
