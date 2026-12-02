/**
 * Modular Babylon.js 3D Floor & Zone Chunk Mesh Builder (Phase R4).
 *
 * Builds genuine, lightweight, architecturally distinct 3D geometry for each of
 * the 37 new public multi-floor chunks across `B1` and `L1–L8` (complementing
 * the preserved Phase 2.2/2.3 `chunk-l1-grand-arrival` lobby chunk = 38 public
 * rendered chunks total; 9 restricted BOH chunks stay honestly unimplemented).
 *
 * Uses Babylon.js `InstancedMesh` for repeated columns, balustrade posts,
 * storefront mullions, and ceiling baffles, plus shared PBR materials from
 * `MegaMallMaterialPalette` for zero material duplication and clean disposal.
 */

import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { CreatePlane } from '@babylonjs/core/Meshes/Builders/planeBuilder';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import '@babylonjs/core/Meshes/instancedMesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import type {
  FloorId,
  WorldChunkDescriptor,
} from '../../../../shared/domain/worldMasterplan.ts';
import type { MegaMallMaterialPalette } from './buildMegaMallMaterials.ts';
import type {
  FloorIdentityProfile,
  MegaMallArchitectureSpec,
} from './megaMallLayoutSpec.ts';

export interface FloorChunkBuildResult {
  readonly root: TransformNode;
  readonly meshCount: number;
  readonly instancedCount: number;
  readonly instanceKey: string;
  readonly textureCount: number;
  dispose: () => void;
}

function createFloorBadgeTexture(
  scene: Scene,
  floor: FloorIdentityProfile,
): DynamicTexture {
  const tex = new DynamicTexture(
    `r4-floor-badge-tex-${floor.floorId.toLowerCase()}`,
    { width: 512, height: 128 },
    scene,
    true,
  );
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D | null;
  if (ctx && typeof ctx.fillRect === 'function') {
    ctx.fillStyle = '#121824';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = floor.accentColorHex;
    ctx.fillRect(0, 0, 122, 128);
    ctx.strokeStyle = '#d3b277';
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, 504, 120);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 54px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(floor.floorId, 61, 66);

    ctx.fillStyle = '#f2ede4';
    ctx.font = '600 26px "Inter", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(floor.displayName.toUpperCase().slice(0, 22), 142, 66);
    tex.update();
  }
  return tex;
}

/**
 * Constructs the 3D Babylon.js architectural geometry for one specific
 * `(floorId, zoneId)` public chunk descriptor.
 */
export function buildFloorZoneChunkMesh(
  scene: Scene,
  descriptor: WorldChunkDescriptor,
  materials: MegaMallMaterialPalette,
  archSpec: MegaMallArchitectureSpec,
  parent: TransformNode,
): FloorChunkBuildResult {
  const floor = archSpec.floors.find((f) => f.floorId === descriptor.floorId);
  if (!floor) {
    throw new Error(`Unknown floorId "${descriptor.floorId}" for chunk "${descriptor.chunkId}".`);
  }

  const root = new TransformNode(`rezvok-chunk-${descriptor.chunkId}`, scene);
  root.parent = parent;

  const meshes: AbstractMesh[] = [];
  const ownedTextures: DynamicTexture[] = [];
  const ownedMaterials: PBRMaterial[] = [];
  let instancedCount = 0;

  const register = (mesh: AbstractMesh): AbstractMesh => {
    mesh.parent = root;
    mesh.isPickable = false;
    mesh.receiveShadows = false;
    meshes.push(mesh);
    return mesh;
  };

  const makeBox = (
    name: string,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: PBRMaterial,
  ): AbstractMesh => {
    const box = CreateBox(`${descriptor.chunkId}-${name}`, { width: w, height: h, depth: d }, scene);
    box.position = new Vector3(x, y, z);
    box.material = mat;
    return register(box);
  };

  const y = floor.elevationY;
  const h = floor.floorToFloorHeight;
  const ceilY = y + floor.clearCeilingHeight;
  const slabH = 0.28;
  const accentMat = materials.floorAccents[floor.floorId];
  const floorDeckMat =
    floor.floorId === 'B1'
      ? materials.parkingConcrete
      : floor.floorId === 'L1'
        ? materials.base.lobbyTerrazzo
        : floor.floorId === 'L2' || floor.floorId === 'L4' || floor.floorId === 'L8'
          ? materials.upperTerrazzoWarm
          : materials.upperTerrazzoLight;

  const atrium = archSpec.atriumOuterBounds;
  const voidB = archSpec.atriumVoidBounds;
  const wing = archSpec.wingBounds;
  const north = archSpec.northConcourseBounds;
  const stair = archSpec.staircaseBounds;

  // Shared instancing helper for structural columns inside this chunk
  const addInstancedColumns = (coords: readonly [number, number][], colHeight: number, colSize = 0.78) => {
    if (coords.length === 0) return;
    const tpl = CreateBox(
      `${descriptor.chunkId}-col-tpl`,
      { width: colSize, height: colHeight, depth: colSize },
      scene,
    );
    tpl.material = floor.floorId === 'B1' ? materials.parkingConcrete : materials.base.travertineWall;
    tpl.isVisible = false;
    tpl.parent = root;

    for (let i = 0; i < coords.length; i += 1) {
      const c = coords[i];
      if (!c) continue;
      const inst = tpl.createInstance(`${descriptor.chunkId}-col-${i}`);
      inst.parent = root;
      inst.isPickable = false;
      inst.position = new Vector3(c[0], y + colHeight / 2, c[1]);
      meshes.push(inst);
      instancedCount += 1;
    }
  };

  // Helper for rendering clean glass balustrade spans with bronze handrails
  const addBalustrade = (
    name: string,
    axis: 'x' | 'z',
    start: number,
    end: number,
    fixed: number,
  ) => {
    const len = Math.abs(end - start);
    if (len < 0.2) return;
    const mid = (start + end) / 2;
    const isX = axis === 'x';
    makeBox(
      `${name}-glass`,
      isX ? len : 0.06,
      1.04,
      isX ? 0.06 : len,
      isX ? mid : fixed,
      y + 0.56,
      isX ? fixed : mid,
      materials.balustradeGlass,
    );
    makeBox(
      `${name}-rail`,
      isX ? len + 0.08 : 0.12,
      0.08,
      isX ? 0.12 : len + 0.08,
      isX ? mid : fixed,
      y + 1.1,
      isX ? fixed : mid,
      materials.champagneBronze,
    );
    // Floor fascia accent strip on the atrium slab edge
    makeBox(
      `${name}-fascia`,
      isX ? len + 0.1 : 0.18,
      0.34,
      isX ? 0.18 : len + 0.1,
      isX ? mid : fixed,
      y - 0.16,
      isX ? fixed : mid,
      accentMat,
    );
  };

  // Helper for rendering clean Retail Wing A or B architecture (corridor + neutral storefront shell bays)
  const buildRetailWingGeometry = (side: 'west' | 'east') => {
    const isWest = side === 'west';
    const minX = isWest ? wing.westMinX : wing.eastMinX;
    const maxX = isWest ? wing.westMaxX : wing.eastMaxX;
    const midX = (minX + maxX) / 2;
    const spanX = maxX - minX;
    const midZ = (wing.minZ + wing.maxZ) / 2;
    const spanZ = wing.maxZ - wing.minZ;

    // Floor slab(s) — East wing splits cleanly around enclosed Staircase Core (`X ∈ [18, 25.4], Z ∈ [42, 48.8]`)
    if (isWest) {
      makeBox('wing-floor', spanX, slabH, spanZ, midX, y - slabH / 2, midZ, floorDeckMat);
    } else {
      const southD = stair.minZ - wing.minZ;
      makeBox('wing-floor-s', spanX, slabH, southD, midX, y - slabH / 2, wing.minZ + southD / 2, floorDeckMat);
      const outerW = maxX - stair.maxX;
      makeBox(
        'wing-floor-outer',
        outerW,
        slabH,
        stair.maxZ - stair.minZ,
        stair.maxX + outerW / 2,
        y - slabH / 2,
        (stair.minZ + stair.maxZ) / 2,
        floorDeckMat,
      );
      const northD = wing.maxZ - stair.maxZ;
      makeBox('wing-floor-n', spanX, slabH, northD, midX, y - slabH / 2, stair.maxZ + northD / 2, floorDeckMat);
    }

    // Ceiling soffit & linear warm architectural lighting cove
    makeBox('wing-ceiling', spanX, 0.24, spanZ, midX, ceilY + 0.12, midZ, materials.galleryCeilingPlaster);
    makeBox(
      'wing-cove-light',
      spanX - 3.6,
      0.08,
      0.45,
      midX,
      ceilY - 0.04,
      midZ,
      floor.floorId === 'B1' ? materials.coolCoveLight : materials.base.warmLightStrip,
    );

    // Outer wing end wall + south/north storefront perimeter walls
    const endX = isWest ? minX : maxX;
    makeBox('wing-end-wall', 0.34, h, spanZ, endX, y + h / 2, midZ, materials.base.warmPlaster);
    makeBox('wing-south-wall', spanX, h, 0.34, midX, y + h / 2, wing.minZ, materials.base.travertineWall);

    // North wall for outer portion of wing (`|X| ∈ [34, 50]` at `Z = 62`)
    const outerNorthW = 16;
    const outerNorthX = isWest ? -42 : 42;
    makeBox('wing-north-outer-wall', outerNorthW, h, 0.34, outerNorthX, y + h / 2, wing.maxZ, materials.base.travertineWall);

    // Recessed architectural Storefront Shell Bays along South wall (and outer North wall) — NO fake tenant brands!
    if (floor.floorId !== 'B1') {
      const mullionTpl = CreateBox(
        `${descriptor.chunkId}-mullion-tpl`,
        { width: 0.16, height: 3.5, depth: 0.26 },
        scene,
      );
      mullionTpl.material = materials.base.darkBronze;
      mullionTpl.isVisible = false;
      mullionTpl.parent = root;

      const bayCentersX = isWest ? [-44, -35, -26] : [26, 35, 44];
      for (let b = 0; b < bayCentersX.length; b += 1) {
        const bx = bayCentersX[b] ?? 0;
        // South architectural storefront shell glass + neutral interior backing
        makeBox(`storefront-s-back-${b}`, 7.4, 3.4, 0.12, bx, y + 1.75, wing.minZ + 0.26, materials.storefrontNeutralBack);
        makeBox(`storefront-s-glass-${b}`, 7.4, 3.4, 0.06, bx, y + 1.75, wing.minZ + 0.56, materials.storefrontShellGlass);
        makeBox(`storefront-s-header-${b}`, 8.2, 0.36, 0.45, bx, y + 3.65, wing.minZ + 0.4, accentMat);

        for (const dx of [-3.7, 0, 3.7]) {
          const inst = mullionTpl.createInstance(`${descriptor.chunkId}-mul-${b}-${dx}`);
          inst.parent = root;
          inst.isPickable = false;
          inst.position = new Vector3(bx + dx, y + 1.75, wing.minZ + 0.56);
          meshes.push(inst);
          instancedCount += 1;
        }
      }

      // Per-floor ceiling identity baffles (e.g. warm oak slats on L3/L4, dark bronze ribs on L7/L8)
      if (floor.floorId === 'L3' || floor.floorId === 'L4' || floor.floorId === 'L7' || floor.floorId === 'L8') {
        const baffleTpl = CreateBox(
          `${descriptor.chunkId}-baffle-tpl`,
          { width: 0.24, height: 0.28, depth: spanZ - 8 },
          scene,
        );
        baffleTpl.material =
          floor.floorId === 'L7' || floor.floorId === 'L8'
            ? materials.base.darkBronze
            : materials.base.warmOak;
        baffleTpl.isVisible = false;
        baffleTpl.parent = root;

        for (let bx = minX + 4; bx <= maxX - 4; bx += 4.5) {
          const inst = baffleTpl.createInstance(`${descriptor.chunkId}-baf-${Math.round(bx)}`);
          inst.parent = root;
          inst.isPickable = false;
          inst.position = new Vector3(bx, ceilY - 0.16, midZ);
          meshes.push(inst);
          instancedCount += 1;
        }
      }
    } else {
      // B1 Parking Bay architectural lane markings & structural wheel curbs (no fake vehicles)
      for (const bz of [20, 28, 36, 46, 54]) {
        makeBox(`b1-lane-${bz}`, spanX - 6, 0.02, 0.16, midX, y + 0.015, bz, materials.parkingStripeYellow);
      }
    }

    // Structural wing columns (aligned with collision spec at X = ±32)
    addInstancedColumns(
      isWest
        ? [
            [-32, 26],
            [-32, 48],
          ]
        : [
            [32, 26],
            [32, 48],
          ],
      floor.clearCeilingHeight,
    );
  };

  // Helper for rendering a half or full North Concourse Court (`Z ∈ [62, 76]`)
  const buildNorthConcourseHalf = (side: 'west' | 'east' | 'full') => {
    const minX = side === 'east' ? 0 : north.minX;
    const maxX = side === 'west' ? 0 : north.maxX;
    const midX = (minX + maxX) / 2;
    const spanX = maxX - minX;
    const midZ = (north.minZ + north.maxZ) / 2;
    const spanZ = north.maxZ - north.minZ;

    makeBox(`north-floor-${side}`, spanX, slabH, spanZ, midX, y - slabH / 2, midZ, floorDeckMat);
    makeBox(`north-ceil-${side}`, spanX, 0.24, spanZ, midX, ceilY + 0.12, midZ, materials.galleryCeilingPlaster);
    makeBox(`north-boh-wall-${side}`, spanX, h, 0.36, midX, y + h / 2, north.maxZ, materials.base.travertineWall);
    makeBox(
      `north-cove-${side}`,
      spanX - 2.4,
      0.08,
      0.32,
      midX,
      ceilY - 0.06,
      midZ,
      floor.floorId === 'B1' ? materials.coolCoveLight : materials.base.warmLightStrip,
    );

    if (side === 'west' || side === 'full') {
      makeBox('north-wall-w', 0.34, h, spanZ, north.minX, y + h / 2, midZ, materials.base.warmPlaster);
    }
    if (side === 'east' || side === 'full') {
      makeBox('north-wall-e', 0.34, h, spanZ, north.maxX, y + h / 2, midZ, materials.base.warmPlaster);
    }

    // Distinct per-floor architectural feature in the North Concourse
    if (floor.floorId === 'L4') {
      // L4 Dining Terrace warm timber overhead pergola beams
      const beamTpl = CreateBox(`${descriptor.chunkId}-pergola-tpl`, { width: 0.28, height: 0.34, depth: spanZ - 2 }, scene);
      beamTpl.material = materials.base.warmOak;
      beamTpl.isVisible = false;
      beamTpl.parent = root;
      for (let px = minX + 4; px <= maxX - 4; px += 4.5) {
        const inst = beamTpl.createInstance(`${descriptor.chunkId}-perg-${Math.round(px)}`);
        inst.parent = root;
        inst.isPickable = false;
        inst.position = new Vector3(px, ceilY - 0.25, midZ);
        meshes.push(inst);
        instancedCount += 1;
      }
    } else if (floor.floorId === 'L3') {
      // L3 Community Court architectural timber seating platforms along north backdrop
      makeBox('l3-community-bench-w', 10, 0.46, 1.4, -14, y + 0.23, north.maxZ - 2.4, materials.base.warmOak);
      makeBox('l3-community-bench-e', 10, 0.46, 1.4, 14, y + 0.23, north.maxZ - 2.4, materials.base.warmOak);
    } else if (floor.floorId === 'L6') {
      // L6 Upper Exhibition Gallery pale recessed feature frames along north wall
      makeBox(`l6-exhibit-frame-${side}`, spanX - 6, 3.0, 0.22, midX, y + 2.0, north.maxZ - 0.25, accentMat);
    } else if (floor.floorId === 'L7' || floor.floorId === 'L8') {
      // L7/L8 High-Bay Entertainment Concourse bronze architectural portal arches
      makeBox(`ent-arch-header-${side}`, spanX - 2, 0.65, 0.6, midX, ceilY - 0.5, north.minZ + 0.6, materials.base.darkBronze);
    }
  };

  // Helper for rendering the Central Grand Atrium zone (`X ∈ [-18, +18], Z ∈ [14, 62]`)
  const buildCentralAtriumGeometry = () => {
    const spanX = atrium.maxX - atrium.minX; // 36m
    const spanZ = atrium.maxZ - atrium.minZ; // 48m
    const midZ = (atrium.minZ + atrium.maxZ) / 2;

    if (floor.floorId === 'B1') {
      // B1 Underground Arrival & Transfer Hall (full continuous concrete floor slab)
      makeBox('b1-atrium-slab', spanX, slabH, spanZ, 0, y - slabH / 2, midZ, materials.parkingConcrete);
      makeBox('b1-atrium-ceil', spanX, 0.28, spanZ, 0, ceilY + 0.14, midZ, materials.parkingConcrete);
      makeBox('b1-south-wall', spanX, h, 0.38, 0, y + h / 2, atrium.minZ, materials.parkingConcrete);

      // Green pedestrian safety walkway leading directly between the SW Elevator, Escalators & NE Elevator
      makeBox('b1-pedestrian-path-s', 28, 0.02, 3.2, 0, y + 0.015, 17.6, materials.parkingWalkwayGreen);
      makeBox('b1-pedestrian-path-n', 28, 0.02, 3.2, 0, y + 0.015, 55.6, materials.parkingWalkwayGreen);
      makeBox('b1-pedestrian-stripe-c', 0.2, 0.02, 34, 0, y + 0.015, 38, materials.parkingStripeYellow);

      // Cool overhead linear garage luminaire strips
      for (const lz of [18, 30, 42, 54]) {
        makeBox(`b1-led-${lz}`, 22, 0.08, 0.28, 0, ceilY - 0.05, lz, materials.coolCoveLight);
      }
    } else if (floor.floorId === 'L1') {
      // L1 Central Grand Atrium Plaza (split around B1<->L1 escalator pit cutouts)
      makeBox('l1-slab-south', spanX, slabH, 8.9, 0, y - slabH / 2, 18.45, materials.base.lobbyTerrazzo);
      makeBox('l1-slab-center', 16.8, slabH, 11.3, 0, y - slabH / 2, 28.45, materials.base.lobbyTerrazzo);
      makeBox('l1-slab-w-strip', 7.4, slabH, 11.3, -14.3, y - slabH / 2, 28.45, materials.base.lobbyTerrazzo);
      makeBox('l1-slab-e-strip', 7.4, slabH, 11.3, 14.3, y - slabH / 2, 28.45, materials.base.lobbyTerrazzo);
      makeBox('l1-slab-north', spanX, slabH, 28.1, 0, y - slabH / 2, 47.95, materials.base.lobbyTerrazzo);

      // Architectural Grand Concourse Portal Archway framing the Z = +14 transition from preserved L1 Lobby
      makeBox('l1-portal-pier-w', 7.9, h + 3.8, 0.55, -9.05, (h + 3.8) / 2, 14.22, materials.base.travertineWall);
      makeBox('l1-portal-pier-e', 7.9, h + 3.8, 0.55, 9.05, (h + 3.8) / 2, 14.22, materials.base.travertineWall);
      makeBox('l1-portal-transom', 10.4, 5.2, 0.55, 0, 7.2, 14.22, materials.base.travertineWall);
      makeBox('l1-portal-arch-bronze', 10.6, 0.34, 0.72, 0, 4.65, 14.22, materials.champagneBronze);

      // Protective glass balustrades around the B1<->L1 escalator floor openings on L1
      addBalustrade('l1-pit-w-in', 'z', 22.8, 34.0, -8.38);
      addBalustrade('l1-pit-w-out', 'z', 22.8, 34.0, -10.62);
      addBalustrade('l1-pit-e-in', 'z', 22.8, 34.0, 8.38);
      addBalustrade('l1-pit-e-out', 'z', 22.8, 34.0, 10.62);

      // Sculptural L1 Grand Atrium Centerpiece Planter & Architectural Seating Pavilion at (0, 41.5)
      makeBox('l1-center-plinth', 5.0, 0.65, 4.8, 0, 0.325, 41.5, materials.base.travertineWall);
      makeBox('l1-center-rim', 5.15, 0.08, 4.95, 0, 0.68, 41.5, materials.champagneBronze);
      makeBox('l1-center-soil', 4.4, 0.08, 4.2, 0, 0.62, 41.5, materials.base.planterSoil);
      const trunk = CreateCylinder(
        `${descriptor.chunkId}-center-tree-trunk`,
        { height: 4.8, diameterTop: 0.24, diameterBottom: 0.42, tessellation: 8 },
        scene,
      );
      trunk.position = new Vector3(0, 3.0, 41.5);
      trunk.material = materials.base.flutedWalnut;
      register(trunk);
      for (let k = 0; k < 3; k += 1) {
        const canopy = CreateSphere(
          `${descriptor.chunkId}-center-canopy-${k}`,
          { diameterX: 3.6 - k * 0.5, diameterY: 1.25, diameterZ: 3.4 - k * 0.4, segments: 7 },
          scene,
        );
        canopy.position = new Vector3((k - 1) * 0.85, 5.2 + k * 0.45, 41.5 + (k % 2 === 0 ? 0.3 : -0.35));
        canopy.material = k % 2 === 0 ? materials.base.foliageDark : materials.base.foliageLight;
        register(canopy);
      }

      // Perimeter balcony underside ceilings only over the outer atrium galleries (center stays open 8 storeys!)
      makeBox('l1-gallery-ceil-s', spanX, 0.24, 6.8, 0, ceilY + 0.12, 17.4, materials.galleryCeilingPlaster);
      makeBox('l1-gallery-ceil-n', spanX, 0.24, 10.8, 0, ceilY + 0.12, 56.6, materials.galleryCeilingPlaster);
      makeBox('l1-gallery-ceil-w', 7.2, 0.24, 30.4, -14.4, ceilY + 0.12, 36.0, materials.galleryCeilingPlaster);
      makeBox('l1-gallery-ceil-e', 7.2, 0.24, 30.4, 14.4, ceilY + 0.12, 36.0, materials.galleryCeilingPlaster);
    } else {
      // L2–L8 Open Central Grand Atrium Void surrounded by 4 wide walkable gallery balconies
      makeBox('atrium-south-bridge', spanX, slabH, 6.8, 0, y - slabH / 2, 17.4, floorDeckMat);
      makeBox('atrium-north-balcony', spanX, slabH, 10.8, 0, y - slabH / 2, 56.6, floorDeckMat);
      makeBox('atrium-west-gallery', 7.2, slabH, 30.4, -14.4, y - slabH / 2, 36.0, floorDeckMat);
      makeBox('atrium-east-gallery', 7.2, slabH, 30.4, 14.4, y - slabH / 2, 36.0, floorDeckMat);

      // Flush top escalator landing aprons bridging escalator exit smoothly to West & East Galleries
      makeBox('atrium-esc-apron-w', 2.6, slabH, 2.65, -9.75, y - slabH / 2, 35.08, floorDeckMat);
      makeBox('atrium-esc-apron-e', 2.6, slabH, 2.65, 9.75, y - slabH / 2, 35.08, floorDeckMat);

      // South exterior atrium curtain wall glazing at Z = +14 (lets daylight stream into all 8 floors!)
      makeBox('atrium-south-wall-w', 10.0, h, 0.28, -13.0, y + h / 2, atrium.minZ, materials.base.travertineWall);
      makeBox('atrium-south-wall-e', 10.0, h, 0.28, 13.0, y + h / 2, atrium.minZ, materials.base.travertineWall);
      makeBox('atrium-south-glass', 16.0, h - 0.5, 0.12, 0, y + h / 2, atrium.minZ, materials.balustradeGlass);
      makeBox('atrium-south-spandrel', 16.4, 0.45, 0.34, 0, y + 0.22, atrium.minZ, materials.base.darkBronze);

      // Gallery perimeter ceilings & warm atrium cove lights
      makeBox('gallery-ceil-s', spanX, 0.22, 6.8, 0, ceilY + 0.11, 17.4, materials.galleryCeilingPlaster);
      makeBox('gallery-ceil-n', spanX, 0.22, 10.8, 0, ceilY + 0.11, 56.6, materials.galleryCeilingPlaster);
      makeBox('gallery-ceil-w', 7.2, 0.22, 30.4, -14.4, ceilY + 0.11, 36.0, materials.galleryCeilingPlaster);
      makeBox('gallery-ceil-e', 7.2, 0.22, 30.4, 14.4, ceilY + 0.11, 36.0, materials.galleryCeilingPlaster);
      makeBox('atrium-cove-n', 21.6, 0.08, 0.16, 0, y - 0.04, voidB.maxZ, materials.base.warmLightStrip);
      makeBox('atrium-cove-s', 17.0, 0.08, 0.16, 0, y - 0.04, voidB.minZ, materials.base.warmLightStrip);

      // Clear glass balustrades around the atrium opening (matching exact collider openings)
      if (floor.floorId === 'L8') {
        addBalustrade('rail-s-full', 'x', voidB.minX, voidB.maxX, voidB.minZ);
      } else {
        addBalustrade('rail-s-center', 'x', -8.45, 8.45, voidB.minZ);
      }
      addBalustrade('rail-n-full', 'x', voidB.minX, voidB.maxX, voidB.maxZ);

      addBalustrade('rail-w-s', 'z', voidB.minZ, 33.75, voidB.minX);
      addBalustrade('rail-e-s', 'z', voidB.minZ, 33.75, voidB.maxX);

      if (floor.hasSkyBridge) {
        const sb = archSpec.skyBridgeBounds;
        addBalustrade('rail-w-m', 'z', 36.35, sb.minZ, voidB.minX);
        addBalustrade('rail-w-n', 'z', sb.maxZ, voidB.maxZ, voidB.minX);
        addBalustrade('rail-e-m', 'z', 36.35, sb.minZ, voidB.maxX);
        addBalustrade('rail-e-n', 'z', sb.maxZ, voidB.maxZ, voidB.maxX);

        // Signature L5 Cross-Atrium Sky-Bridge floating 21.8m above L1!
        makeBox(
          'l5-skybridge-deck',
          sb.maxX - sb.minX,
          0.36,
          sb.maxZ - sb.minZ,
          0,
          y - 0.18,
          (sb.minZ + sb.maxZ) / 2,
          materials.upperTerrazzoWarm,
        );
        makeBox(
          'l5-skybridge-glow',
          sb.maxX - sb.minX - 0.8,
          0.08,
          0.26,
          0,
          y - 0.38,
          (sb.minZ + sb.maxZ) / 2,
          materials.base.warmLightStrip,
        );
        addBalustrade('rail-sb-s', 'x', voidB.minX, voidB.maxX, sb.minZ);
        addBalustrade('rail-sb-n', 'x', voidB.minX, voidB.maxX, sb.maxZ);
      } else {
        addBalustrade('rail-w-n', 'z', 36.35, voidB.maxZ, voidB.minX);
        addBalustrade('rail-e-n', 'z', 36.35, voidB.maxZ, voidB.maxX);
      }

      // Crisp illuminated Floor Identification Plaque mounted on the North Atrium Balcony fascia
      const badgeTex = createFloorBadgeTexture(scene, floor);
      ownedTextures.push(badgeTex);
      const badgeMat = new PBRMaterial(`${descriptor.chunkId}-badge-mat`, scene);
      badgeMat.albedoTexture = badgeTex;
      badgeMat.emissiveTexture = badgeTex;
      badgeMat.emissiveColor = new Color3(0.62, 0.62, 0.62);
      badgeMat.roughness = 0.35;
      badgeMat.metallic = 0;
      ownedMaterials.push(badgeMat);

      const badgePlane = CreatePlane(`${descriptor.chunkId}-floor-badge`, { width: 5.2, height: 1.25 }, scene);
      badgePlane.position = new Vector3(0, y + 0.52, voidB.maxZ - 0.16);
      badgePlane.material = badgeMat;
      register(badgePlane);
    }

    // L8 Monumental Vaulted Steel-and-Glass Grand Atrium Skylight Roof Crown (`Y = +44.6m`)
    if (floor.hasSkylightRoof) {
      const roofY = archSpec.skylightRoofY;
      makeBox('l8-skylight-glazing-w', 12.2, 0.14, 34, -5.8, roofY + 0.7, 36, materials.skylightDaylightGlass);
      makeBox('l8-skylight-glazing-e', 12.2, 0.14, 34, 5.8, roofY + 0.7, 36, materials.skylightDaylightGlass);
      // Angled architectural steel skylight truss ribs spanning the 8-level Grand Atrium
      for (const rz of [20, 26, 32, 38, 44, 50]) {
        makeBox(`l8-skylight-rib-${rz}`, 24.0, 0.55, 0.42, 0, roofY + 0.2, rz, materials.skylightSteelTruss);
      }
      makeBox('l8-skylight-ridge-beam', 0.55, 0.75, 34.4, 0, roofY + 0.65, 36, materials.skylightSteelTruss);
      makeBox('l8-skylight-ring-glow-w', 0.24, 0.14, 32, -11.2, roofY - 0.15, 36, materials.base.warmLightStrip);
      makeBox('l8-skylight-ring-glow-e', 0.24, 0.14, 32, 11.2, roofY - 0.15, 36, materials.base.warmLightStrip);
    }

    // Atrium Perimeter Structural Columns (instanced, aligned 1:1 with collision boxes)
    addInstancedColumns(
      [
        [-17.4, 24],
        [-17.4, 36],
        [-17.4, 48],
        [17.4, 24],
        [17.4, 36],
        [17.4, 51.5],
      ],
      floor.clearCeilingHeight,
    );
  };

  // Dispatch exact non-overlapping spatial sub-region for this `(floorId, zoneId)` chunk
  const { floorId, zoneId } = descriptor;
  if (zoneId === 'central-grand-atrium' || (floorId === 'B1' && zoneId === 'grand-arrival')) {
    buildCentralAtriumGeometry();
  } else if (zoneId === 'retail-wing-a') {
    buildRetailWingGeometry('west');
  } else if (zoneId === 'retail-wing-b') {
    buildRetailWingGeometry('east');
  } else if (floorId === 'B1' && zoneId === 'services-district') {
    buildRetailWingGeometry('west');
    buildRetailWingGeometry('east');
    buildNorthConcourseHalf('full');
  } else if (floorId === 'L8' && zoneId === 'entertainment-district') {
    buildRetailWingGeometry('west');
    buildRetailWingGeometry('east');
    buildNorthConcourseHalf('full');
  } else if (floorId === 'L3' && zoneId === 'community-district') {
    buildNorthConcourseHalf('full');
  } else if (floorId === 'L4' && zoneId === 'dining-district') {
    buildNorthConcourseHalf('full');
  } else if (
    zoneId === 'community-district' ||
    (floorId === 'L1' && zoneId === 'services-district') ||
    (floorId === 'L2' && zoneId === 'grand-arrival') ||
    (floorId === 'L7' && zoneId === 'entertainment-district')
  ) {
    buildNorthConcourseHalf('west');
  } else {
    // Remaining north-east district chunks (L1/L6/L7 dining-district, L2/L5 services-district)
    buildNorthConcourseHalf('east');
  }

  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    for (const tex of ownedTextures) {
      tex.dispose();
    }
    for (const mat of ownedMaterials) {
      mat.dispose();
    }
    if (!root.isDisposed()) {
      root.dispose(false, false);
    }
  };

  for (const mesh of meshes) {
    mesh.freezeWorldMatrix();
    mesh.doNotSyncBoundingInfo = true;
  }

  return {
    root,
    meshCount: meshes.length,
    instancedCount,
    instanceKey: `r4-arch-chunk-${floorId.toLowerCase()}`,
    textureCount: ownedTextures.length,
    dispose,
  };
}

export function isPublicStreamableFloorChunk(
  descriptor: WorldChunkDescriptor,
  prototypeChunkId: string,
): boolean {
  if (descriptor.chunkId === prototypeChunkId) {
    return false;
  }
  return descriptor.zoneId !== 'back-of-house-logistics';
}

export const PHASE_R4_RENDERED_FLOOR_IDS: readonly FloorId[] = [
  'B1',
  'L1',
  'L2',
  'L3',
  'L4',
  'L5',
  'L6',
  'L7',
  'L8',
];
