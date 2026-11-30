/**
 * Pure architectural specifications, camera framing defaults, and signage copy
 * for the Rezvok Shopping Mall Entrance & Main Lobby (Phase 2.2).
 *
 * Kept free of Babylon.js imports so layout invariants and camera bounds can
 * be verified deterministically in Node unit tests.
 */

export interface Vector3Tuple {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface MallCameraPreset {
  readonly alpha: number;
  readonly beta: number;
  readonly radius: number;
  readonly target: Vector3Tuple;
  readonly fov: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly lowerAlphaLimit: number;
  readonly upperAlphaLimit: number;
  readonly lowerBetaLimit: number;
  readonly upperBetaLimit: number;
  readonly lowerRadiusLimit: number;
  readonly upperRadiusLimit: number;
}

export const MALL_LOBBY_SPEC = {
  sceneId: 'mall-entrance-lobby',
  /** Total interior lobby width along X (meters). */
  lobbyWidth: 26,
  /** Total interior lobby depth along Z from entrance plane to north concourse wall (meters). */
  lobbyDepth: 26,
  /** Double-height architectural ceiling clearance (meters). */
  ceilingHeight: 9.6,
  /** Z coordinate of the main glass entrance facade plane. */
  entranceZ: -12,
  /** Z coordinate of the north concourse closure wall (future Phase 2.3+ boundary). */
  northWallZ: 14,
  /** Exterior arrival forecourt depth in front of the entrance facade (meters). */
  forecourtDepth: 12,
  /** Clear width of the central open entrance portal (meters). */
  entranceOpeningWidth: 9.6,
  /** Clear height of the open entrance portal under the transom beam (meters). */
  entranceOpeningHeight: 4.5,
  /** Underside height of the cantilevered exterior arrival canopy (meters). */
  canopyClearanceY: 5.35,
  /** Projection depth of the exterior canopy toward -Z (meters). */
  canopyProjection: 4.2,
  /** Center Y elevation of the exterior REZVOK entrance fascia sign (meters). */
  exteriorSignY: 7.75,
  /** Central skylight atrium opening width along X (meters). */
  skylightWidth: 9.4,
  /** Reception counter placement centered on the arrival axis. */
  reception: {
    centerX: 0,
    centerZ: 2.2,
    width: 5.6,
    depth: 1.6,
    counterHeight: 1.08,
    backdropZ: 5.0,
  },
  /** Minimum unobstructed central circulation walkway width (meters). */
  centralCirculationWidth: 9.2,
  /** Lounge island centers flanking the central promenade. */
  loungeOffsetsX: [-8.6, 8.6] as readonly [number, number],
  loungeCenterZ: 1.4,
  /** Freestanding directory totem positions flanking the entrance axis. */
  directoryTotemPositions: [
    { x: -5.6, z: -6.4 },
    { x: 5.6, z: -6.4 },
  ] as readonly { readonly x: number; readonly z: number }[],
} as const;

/**
 * Initial architectural inspection camera framing the full exterior entrance
 * facade, REZVOK crown signage, cantilevered canopy, arrival forecourt, and
 * sunlit Main Lobby interior (reception counter, directory totems, lounges).
 */
export const MALL_INITIAL_CAMERA: MallCameraPreset = {
  alpha: -Math.PI / 2 - 0.16,
  beta: 1.5,
  radius: 26.8,
  target: { x: 0, y: 3.1, z: -2.8 },
  fov: 0.86,
  minZ: 0.15,
  maxZ: 160,
  lowerAlphaLimit: -Math.PI / 2 - 0.68,
  upperAlphaLimit: -Math.PI / 2 + 0.68,
  lowerBetaLimit: 0.4,
  upperBetaLimit: Math.PI / 2 - 0.04,
  lowerRadiusLimit: 4.2,
  upperRadiusLimit: 34,
};

/**
 * Honest architectural wayfinding copy without invented logos, final floor numbering,
 * fabricated merchant names, or fake prices.
 */
export const MALL_SIGNAGE_COPY = {
  exteriorPrimary: 'REZVOK',
  exteriorSubtitle: 'SHOPPING MALL · MAIN ENTRANCE',
  receptionTitle: 'REZVOK',
  receptionSubtitle: 'MAIN LOBBY · INFORMATION & CONCIERGE',
  directoryHeader: 'REZVOK DIRECTORY',
  directorySubheader: 'MAIN LOBBY · ATRIUM',
  directoryEntries: [
    { label: '01  MAIN ENTRANCE & ARRIVAL PLAZA', status: 'OPEN' },
    { label: '02  CENTRAL RECEPTION & CONCIERGE', status: 'OPEN' },
    { label: '03  UPPER GALLERY PROTOTYPE', status: 'ARCHITECTURE' },
    { label: '04  ESCALATORS & ELEVATOR CORE', status: 'STATIC' },
  ] as readonly { readonly label: string; readonly status: string }[],
} as const;

/**
 * Computes the world-space Cartesian position of an ArcRotateCamera preset
 * so unit tests can validate sightline clearance without a WebGL context.
 */
export function computeArcCameraPosition(preset: MallCameraPreset): Vector3Tuple {
  const sinBeta = Math.sin(preset.beta);
  return {
    x: preset.target.x + preset.radius * Math.cos(preset.alpha) * sinBeta,
    y: preset.target.y + preset.radius * Math.cos(preset.beta),
    z: preset.target.z + preset.radius * Math.sin(preset.alpha) * sinBeta,
  };
}
