import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import type { MallSectionResult } from '../MallEntrance.ts';
import type { MallMaterialPalette } from '../materials.ts';
import type { CorridorSegmentDefinition } from './FloorConfig.ts';

export interface CorridorBuildOptions {
  readonly floorId: string;
  readonly elevationY: number;
  readonly slabThickness: number;
  readonly clearCeilingHeight: number;
}

/**
 * Builds a reusable mall corridor architectural segment:
 * - Walkable terrazzo floor slab with bronze directional inlay strip
 * - Recessed warm linear soffit lighting along the ground-facing underside
 * - Architectural perimeter pilaster bay framing marking open future storefront
 *   setback envelopes without implementing actual storefronts or products
 */
export function buildMallCorridor(
  scene: Scene,
  materials: MallMaterialPalette,
  parent: TransformNode,
  segment: CorridorSegmentDefinition,
  options: CorridorBuildOptions,
): MallSectionResult {
  const root = new TransformNode(`${options.floorId}-${segment.id}`, scene);
  root.parent = parent;

  const meshes: AbstractMesh[] = [];
  const shadowCasters: AbstractMesh[] = [];

  const register = (mesh: AbstractMesh, castShadow = false, receiveShadows = true) => {
    mesh.parent = root;
    mesh.receiveShadows = receiveShadows;
    meshes.push(mesh);
    if (castShadow) {
      shadowCasters.push(mesh);
    }
    return mesh;
  };

  const { elevationY, slabThickness, clearCeilingHeight } = options;
  const slabCenterY = elevationY - slabThickness / 2;

  // 1. Structural corridor floor slab (top face flush at elevationY)
  const deckSlab = CreateBox(
    `${segment.id}-deck-slab`,
    { width: segment.widthX, height: slabThickness, depth: segment.depthZ },
    scene,
  );
  deckSlab.position = new Vector3(segment.centerX, slabCenterY, segment.centerZ);
  deckSlab.material = materials.lobbyTerrazzo;
  register(deckSlab, true, true);

  // Clean plastered soffit finish on underside of slab facing the lobby below
  const soffitFace = CreateBox(
    `${segment.id}-soffit-underside`,
    { width: segment.widthX - 0.12, height: 0.04, depth: segment.depthZ - 0.12 },
    scene,
  );
  soffitFace.position = new Vector3(segment.centerX, elevationY - slabThickness - 0.01, segment.centerZ);
  soffitFace.material = materials.warmPlaster;
  register(soffitFace, false, false);

  // 2. Corridor directional floor inlay runner (offset +0.012m to avoid Z-fighting)
  const isNorthSouth = segment.orientation === 'north-south';
  const runnerWidthX = isNorthSouth ? Math.min(2.2, segment.clearWalkwayWidth * 0.48) : segment.widthX - 1.2;
  const runnerDepthZ = isNorthSouth ? segment.depthZ - 1.4 : Math.min(1.8, segment.clearWalkwayWidth * 0.48);

  // Offset walkway centerline slightly toward the atrium when an outer storefront setback exists
  let walkwayOffsetX = 0;
  if (isNorthSouth && segment.outerPerimeterSide === 'west') {
    walkwayOffsetX = segment.futureStorefrontSetback * 0.35;
  } else if (isNorthSouth && segment.outerPerimeterSide === 'east') {
    walkwayOffsetX = -segment.futureStorefrontSetback * 0.35;
  }

  const floorRunner = CreateBox(
    `${segment.id}-walkway-inlay`,
    { width: runnerWidthX, height: 0.018, depth: runnerDepthZ },
    scene,
  );
  floorRunner.position = new Vector3(
    segment.centerX + walkwayOffsetX,
    elevationY + 0.009,
    segment.centerZ,
  );
  floorRunner.material = materials.lobbyInlayStone;
  register(floorRunner, false, true);

  // Subtle bronze border accents along the corridor runner
  if (isNorthSouth) {
    for (const side of [-1, 1] as const) {
      const strip = CreateBox(
        `${segment.id}-runner-trim-${side < 0 ? 'w' : 'e'}`,
        { width: 0.06, height: 0.02, depth: runnerDepthZ + 0.04 },
        scene,
      );
      strip.position = new Vector3(
        segment.centerX + walkwayOffsetX + side * (runnerWidthX / 2 + 0.04),
        elevationY + 0.01,
        segment.centerZ,
      );
      strip.material = materials.darkBronze;
      register(strip, false, true);
    }

    // Recessed warm linear architectural cove light along the ground-facing underside
    const underCove = CreateBox(
      `${segment.id}-under-cove-light`,
      { width: 0.16, height: 0.035, depth: segment.depthZ - 2.2 },
      scene,
    );
    underCove.position = new Vector3(
      segment.centerX + walkwayOffsetX,
      elevationY - slabThickness - 0.03,
      segment.centerZ,
    );
    underCove.material = materials.warmLightStrip;
    register(underCove, false, false);
  } else {
    // East-west bridge under-slab linear warm accent lighting
    const bridgeCove = CreateBox(
      `${segment.id}-bridge-under-cove`,
      { width: segment.widthX - 1.2, height: 0.035, depth: 0.16 },
      scene,
    );
    bridgeCove.position = new Vector3(
      segment.centerX,
      elevationY - slabThickness - 0.03,
      segment.centerZ,
    );
    bridgeCove.material = materials.warmLightStrip;
    register(bridgeCove, false, false);
  }

  // 3. Future storefront setback architectural framing along outer West/East perimeter walls
  // Clearly reserves commercial retail depth without creating any stores or displays
  if (isNorthSouth && (segment.outerPerimeterSide === 'west' || segment.outerPerimeterSide === 'east')) {
    const dir = segment.outerPerimeterSide === 'west' ? -1 : 1;
    const perimeterEdgeX = segment.centerX + dir * (segment.widthX / 2 - 0.18);

    // Clean travertine corridor baseboard skirting along outer perimeter
    const skirting = CreateBox(
      `${segment.id}-perimeter-skirting`,
      { width: 0.14, height: 0.24, depth: segment.depthZ - 0.4 },
      scene,
    );
    skirting.position = new Vector3(perimeterEdgeX, elevationY + 0.12, segment.centerZ);
    skirting.material = materials.darkBronze;
    register(skirting, false, true);

    // Overhead architectural bulkhead beam defining the future storefront zone envelope
    const fasciaHeader = CreateBox(
      `${segment.id}-future-zone-header`,
      { width: 0.42, height: 0.36, depth: segment.depthZ - 0.8 },
      scene,
    );
    fasciaHeader.position = new Vector3(
      perimeterEdgeX - dir * (segment.futureStorefrontSetback * 0.72),
      elevationY + Math.min(3.55, clearCeilingHeight - 0.75),
      segment.centerZ,
    );
    fasciaHeader.material = materials.travertineWall;
    register(fasciaHeader, false, true);

    const headerBronzeReveal = CreateBox(
      `${segment.id}-future-zone-reveal`,
      { width: 0.46, height: 0.07, depth: segment.depthZ - 0.8 },
      scene,
    );
    headerBronzeReveal.position = new Vector3(
      perimeterEdgeX - dir * (segment.futureStorefrontSetback * 0.72),
      elevationY + Math.min(3.35, clearCeilingHeight - 0.95),
      segment.centerZ,
    );
    headerBronzeReveal.material = materials.darkBronze;
    register(headerBronzeReveal, false, true);
  }

  return { root, meshes, shadowCasters };
}
