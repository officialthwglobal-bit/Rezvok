import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import { MALL_LOBBY_SPEC } from './config.ts';
import type { MallSectionResult } from './MallEntrance.ts';
import type { MallMaterialPalette } from './materials.ts';

/**
 * Builds the Rezvok Shopping Mall Main Lobby architectural enclosure,
 * structural colonnade, coffered oak & skylight ceiling, north concourse
 * boundary wall, twin lounge seating areas, and architectural stone planters.
 */
export function buildMainLobby(
  scene: Scene,
  materials: MallMaterialPalette,
  parent: TransformNode,
): MallSectionResult {
  const root = new TransformNode('rezvok-main-lobby', scene);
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

  const {
    lobbyWidth,
    lobbyDepth,
    ceilingHeight,
    entranceZ,
    northWallZ,
    skylightWidth,
    loungeOffsetsX,
    loungeCenterZ,
  } = MALL_LOBBY_SPEC;

  const lobbyCenterZ = (entranceZ + northWallZ) / 2; // +1.0
  const halfWidth = lobbyWidth / 2; // 13.0

  // 1. Main Lobby Terrazzo Floor Slab (top face at y = 0)
  const floorSlab = CreateBox(
    'lobby-floor-terrazzo',
    { width: lobbyWidth, height: 0.16, depth: lobbyDepth },
    scene,
  );
  floorSlab.position = new Vector3(0, -0.08, lobbyCenterZ);
  floorSlab.material = materials.lobbyTerrazzo;
  register(floorSlab, false, true);

  // Subtle raised central architectural promenade stone inlay (y = +0.015 to avoid Z-fighting)
  const centralRunner = CreateBox(
    'lobby-floor-promenade-inlay',
    { width: 6.2, height: 0.02, depth: lobbyDepth - 2.6 },
    scene,
  );
  centralRunner.position = new Vector3(0, 0.008, lobbyCenterZ + 0.1);
  centralRunner.material = materials.lobbyInlayStone;
  register(centralRunner, false, true);

  // Fine bronze inlay border strips flanking the central promenade
  for (const side of [-1, 1] as const) {
    const borderStrip = CreateBox(
      `lobby-floor-bronze-strip-${side < 0 ? 'west' : 'east'}`,
      { width: 0.09, height: 0.024, depth: lobbyDepth - 2.4 },
      scene,
    );
    borderStrip.position = new Vector3(side * 3.16, 0.009, lobbyCenterZ + 0.1);
    borderStrip.material = materials.darkBronze;
    register(borderStrip, false, true);
  }

  // 2. Perimeter East & West Architectural Lobby Walls with Structural Colonnade
  const wallThickness = 0.7;
  const columnZPositions = [-6.8, -0.8, 5.2, 11.2];

  for (const side of [-1, 1] as const) {
    const sideName = side < 0 ? 'west' : 'east';
    const wallX = side * (halfWidth + wallThickness / 2 - 0.1);

    // Main outer structural wall
    const wall = CreateBox(
      `lobby-wall-${sideName}`,
      { width: wallThickness, height: ceilingHeight + 0.6, depth: lobbyDepth + 0.8 },
      scene,
    );
    wall.position = new Vector3(wallX, (ceilingHeight + 0.6) / 2, lobbyCenterZ);
    wall.material = materials.warmPlaster;
    register(wall, true, true);

    // Travertine lower architectural wainscot band (y = 0..3.6m)
    const wainscot = CreateBox(
      `lobby-wainscot-${sideName}`,
      { width: 0.18, height: 3.6, depth: lobbyDepth - 0.6 },
      scene,
    );
    wainscot.position = new Vector3(side * (halfWidth - 0.14), 1.8, lobbyCenterZ);
    wainscot.material = materials.travertineWall;
    register(wainscot, false, true);

    // Horizontal dark bronze reveal trim capping the wainscot
    const trimBand = CreateBox(
      `lobby-wainscot-trim-${sideName}`,
      { width: 0.24, height: 0.12, depth: lobbyDepth - 0.6 },
      scene,
    );
    trimBand.position = new Vector3(side * (halfWidth - 0.14), 3.64, lobbyCenterZ);
    trimBand.material = materials.darkBronze;
    register(trimBand, false, true);

    // Upper warm recessed oak acoustic wall paneling panels between columns
    for (let i = 0; i < columnZPositions.length - 1; i += 1) {
      const zStart = columnZPositions[i] ?? 0;
      const zEnd = columnZPositions[i + 1] ?? 0;
      const bayCenterZ = (zStart + zEnd) / 2;
      const bayWidth = zEnd - zStart - 1.3;

      const timberPanel = CreateBox(
        `lobby-wall-timber-bay-${sideName}-${i}`,
        { width: 0.12, height: 3.8, depth: bayWidth },
        scene,
      );
      timberPanel.position = new Vector3(side * (halfWidth - 0.12), 6.0, bayCenterZ);
      timberPanel.material = materials.warmOak;
      register(timberPanel, false, true);

      // Subtle architectural warm wall-wash light bar above each timber bay
      const coveLight = CreateBox(
        `lobby-wall-cove-light-${sideName}-${i}`,
        { width: 0.14, height: 0.08, depth: bayWidth - 0.4 },
        scene,
      );
      coveLight.position = new Vector3(side * (halfWidth - 0.18), 8.15, bayCenterZ);
      coveLight.material = materials.warmLightStrip;
      register(coveLight, false, false);
    }

    // Structural colonnade piers along side walls
    for (let i = 0; i < columnZPositions.length; i += 1) {
      const colZ = columnZPositions[i] ?? 0;
      const column = CreateBox(
        `lobby-column-${sideName}-${i}`,
        { width: 0.85, height: ceilingHeight, depth: 0.85 },
        scene,
      );
      column.position = new Vector3(side * (halfWidth - 0.55), ceilingHeight / 2, colZ);
      column.material = materials.travertineWall;
      register(column, true, true);

      const basePlinth = CreateBox(
        `lobby-column-plinth-${sideName}-${i}`,
        { width: 1.02, height: 0.34, depth: 1.02 },
        scene,
      );
      basePlinth.position = new Vector3(side * (halfWidth - 0.55), 0.17, colZ);
      basePlinth.material = materials.darkBronze;
      register(basePlinth, false, true);
    }
  }

  // 3. North Wall (z = +14) — Grand Architectural Concourse Feature Bulkhead
  // Honestly closes Phase 2.2 without building Phase 2.3+ corridors, floors, or stores.
  const northBacking = CreateBox(
    'lobby-north-wall',
    { width: lobbyWidth + 1.2, height: ceilingHeight + 0.6, depth: 0.8 },
    scene,
  );
  northBacking.position = new Vector3(0, (ceilingHeight + 0.6) / 2, northWallZ + 0.4);
  northBacking.material = materials.travertineWall;
  register(northBacking, true, true);

  // Architectural recessed concourse feature portal (closed frosted architectural glass screen)
  const portalArchWidth = 10.6;
  const portalArchHeight = 6.2;
  const frostedScreen = CreateBox(
    'lobby-north-concourse-screen',
    { width: portalArchWidth, height: portalArchHeight, depth: 0.12 },
    scene,
  );
  frostedScreen.position = new Vector3(0, portalArchHeight / 2, northWallZ - 0.04);
  frostedScreen.material = materials.frostedGlass;
  register(frostedScreen, false, true);

  // Dark bronze frame + vertical fins articulating the north concourse feature portal
  const northHeaderBeam = CreateBox(
    'lobby-north-portal-header',
    { width: portalArchWidth + 0.8, height: 0.42, depth: 0.55 },
    scene,
  );
  northHeaderBeam.position = new Vector3(0, portalArchHeight + 0.2, northWallZ - 0.12);
  northHeaderBeam.material = materials.darkBronze;
  register(northHeaderBeam, true, true);

  for (const offsetX of [-5.5, -2.75, 0, 2.75, 5.5]) {
    const fin = CreateBox(
      `lobby-north-portal-fin-${offsetX}`,
      { width: Math.abs(offsetX) > 5 ? 0.4 : 0.14, height: portalArchHeight, depth: 0.46 },
      scene,
    );
    fin.position = new Vector3(offsetX, portalArchHeight / 2, northWallZ - 0.12);
    fin.material = materials.darkBronze;
    register(fin, true, true);
  }

  // Flanking fluted walnut architectural feature walls beside the north concourse frame
  for (const side of [-1, 1] as const) {
    const flankWall = CreateBox(
      `lobby-north-flank-walnut-${side < 0 ? 'west' : 'east'}`,
      { width: 5.8, height: 6.4, depth: 0.26 },
      scene,
    );
    flankWall.position = new Vector3(side * 9.2, 3.2, northWallZ - 0.1);
    flankWall.material = materials.flutedWalnut;
    register(flankWall, false, true);
  }

  // 4. High Coffered Ceiling with Warm Oak Acoustic Baffles & Central Daylight Skylight Atrium
  const sideCeilingWidth = (lobbyWidth - skylightWidth) / 2; // 8.4m each side
  for (const side of [-1, 1] as const) {
    const soffit = CreateBox(
      `lobby-ceiling-soffit-${side < 0 ? 'west' : 'east'}`,
      { width: sideCeilingWidth + 0.4, height: 0.5, depth: lobbyDepth + 0.4 },
      scene,
    );
    soffit.position = new Vector3(
      side * (skylightWidth / 2 + sideCeilingWidth / 2),
      ceilingHeight + 0.1,
      lobbyCenterZ,
    );
    soffit.material = materials.warmPlaster;
    register(soffit, true, false);

    // Bronze edge trim along skylight opening
    const skylightTrim = CreateBox(
      `lobby-skylight-trim-${side < 0 ? 'west' : 'east'}`,
      { width: 0.24, height: 0.58, depth: lobbyDepth - 0.6 },
      scene,
    );
    skylightTrim.position = new Vector3(side * (skylightWidth / 2), ceilingHeight - 0.05, lobbyCenterZ);
    skylightTrim.material = materials.darkBronze;
    register(skylightTrim, true, false);

    // Warm oak acoustic ceiling baffles running laterally along each side soffit
    for (let z = -9.5; z <= 11.5; z += 3.0) {
      const baffle = CreateBox(
        `lobby-ceiling-baffle-${side < 0 ? 'w' : 'e'}-${Math.round(z)}`,
        { width: sideCeilingWidth - 1.2, height: 0.22, depth: 0.16 },
        scene,
      );
      baffle.position = new Vector3(
        side * (skylightWidth / 2 + sideCeilingWidth / 2),
        ceilingHeight - 0.25,
        z,
      );
      baffle.material = materials.warmOak;
      register(baffle, false, false);
    }

    // Recessed linear ceiling light strip parallel to the skylight
    const ceilingStrip = CreateBox(
      `lobby-ceiling-light-strip-${side < 0 ? 'west' : 'east'}`,
      { width: 0.22, height: 0.05, depth: lobbyDepth - 3.6 },
      scene,
    );
    ceilingStrip.position = new Vector3(
      side * (skylightWidth / 2 + sideCeilingWidth * 0.42),
      ceilingHeight - 0.16,
      lobbyCenterZ,
    );
    ceilingStrip.material = materials.warmLightStrip;
    register(ceilingStrip, false, false);
  }

  // Luminous central skylight canopy roof (slightly raised into a recessed atrium coffer)
  const skylightRoof = CreateBox(
    'lobby-skylight-roof-panel',
    { width: skylightWidth + 0.3, height: 0.14, depth: lobbyDepth - 0.4 },
    scene,
  );
  skylightRoof.position = new Vector3(0, ceilingHeight + 0.42, lobbyCenterZ);
  skylightRoof.material = materials.skylightGlow;
  register(skylightRoof, false, false);

  // Structural skylight cross-beams spanning the central atrium
  for (let z = -9.0; z <= 11.5; z += 4.1) {
    const crossBeam = CreateBox(
      `lobby-skylight-beam-${Math.round(z)}`,
      { width: skylightWidth, height: 0.34, depth: 0.24 },
      scene,
    );
    crossBeam.position = new Vector3(0, ceilingHeight + 0.12, z);
    crossBeam.material = materials.warmPlaster;
    register(crossBeam, true, false);
  }

  // 5. Twin Lobby Seating & Waiting Lounges (flanking the wide 8.8m central promenade)
  for (const side of [-1, 1] as const) {
    const sideName = side < 0 ? 'west' : 'east';
    const centerX = side < 0 ? loungeOffsetsX[0] : loungeOffsetsX[1];

    // Subtle woven inset area rug (y = +0.015 so zero Z-fighting with terrazzo floor)
    const rug = CreateBox(
      `lobby-lounge-rug-${sideName}`,
      { width: 4.8, height: 0.02, depth: 6.4 },
      scene,
    );
    rug.position = new Vector3(centerX, 0.012, loungeCenterZ);
    rug.material = materials.loungeRug;
    register(rug, false, true);

    // Pair of contemporary architectural sofas facing each other across the lounge
    for (const zDir of [-1, 1] as const) {
      const sofaZ = loungeCenterZ + zDir * 1.95;
      const sofaLabel = `${sideName}-${zDir < 0 ? 'south' : 'north'}`;

      // Timber plinth base
      const sofaBase = CreateBox(
        `lobby-sofa-base-${sofaLabel}`,
        { width: 3.1, height: 0.22, depth: 0.96 },
        scene,
      );
      sofaBase.position = new Vector3(centerX, 0.2, sofaZ);
      sofaBase.material = materials.warmOak;
      register(sofaBase, true, true);

      // Slender dark bronze legs
      for (const legX of [-1.35, 1.35]) {
        const leg = CreateBox(
          `lobby-sofa-leg-${sofaLabel}-${legX}`,
          { width: 0.08, height: 0.14, depth: 0.78 },
          scene,
        );
        leg.position = new Vector3(centerX + legX, 0.07, sofaZ);
        leg.material = materials.darkBronze;
        register(leg, false, true);
      }

      // Upholstered seat cushion
      const seat = CreateBox(
        `lobby-sofa-seat-${sofaLabel}`,
        { width: 2.98, height: 0.18, depth: 0.88 },
        scene,
      );
      seat.position = new Vector3(centerX, 0.4, sofaZ);
      seat.material = materials.sofaFabric;
      register(seat, true, true);

      // Tailored backrest oriented outward so seats face the central coffee table
      const backrest = CreateBox(
        `lobby-sofa-back-${sofaLabel}`,
        { width: 2.98, height: 0.42, depth: 0.2 },
        scene,
      );
      backrest.position = new Vector3(centerX, 0.64, sofaZ + zDir * 0.35);
      backrest.material = materials.sofaFabric;
      register(backrest, true, true);
    }

    // Low architectural travertine & bronze coffee table centered between the sofas
    const tableShadow = CreateBox(
      `lobby-table-shadow-${sideName}`,
      { width: 1.85, height: 0.008, depth: 1.12 },
      scene,
    );
    tableShadow.position = new Vector3(centerX, 0.025, loungeCenterZ);
    tableShadow.material = materials.contactShadow;
    register(tableShadow, false, false);

    const tableTop = CreateBox(
      `lobby-table-top-${sideName}`,
      { width: 1.7, height: 0.08, depth: 0.95 },
      scene,
    );
    tableTop.position = new Vector3(centerX, 0.42, loungeCenterZ);
    tableTop.material = materials.marbleCounter;
    register(tableTop, true, true);

    const tableBase = CreateBox(
      `lobby-table-base-${sideName}`,
      { width: 1.25, height: 0.36, depth: 0.56 },
      scene,
    );
    tableBase.position = new Vector3(centerX, 0.2, loungeCenterZ);
    tableBase.material = materials.darkBronze;
    register(tableBase, true, true);
  }

  // 6. Architectural Monolithic Stone Planters with Sculpted Multi-Stem Indoor Greenery
  const planterCoords = [
    { id: 'sw', x: -6.1, z: -9.8 },
    { id: 'se', x: 6.1, z: -9.8 },
    { id: 'nw', x: -9.8, z: 7.4 },
    { id: 'ne', x: 9.8, z: 7.4 },
  ];

  for (const p of planterCoords) {
    const planterShadow = CreateBox(
      `lobby-planter-shadow-${p.id}`,
      { width: 1.62, height: 0.008, depth: 1.62 },
      scene,
    );
    planterShadow.position = new Vector3(p.x, 0.011, p.z);
    planterShadow.material = materials.contactShadow;
    register(planterShadow, false, false);

    const plinth = CreateBox(
      `lobby-planter-plinth-${p.id}`,
      { width: 1.18, height: 0.1, depth: 1.18 },
      scene,
    );
    plinth.position = new Vector3(p.x, 0.05, p.z);
    plinth.material = materials.darkBronze;
    register(plinth, false, true);

    const vessel = CreateBox(
      `lobby-planter-vessel-${p.id}`,
      { width: 1.38, height: 0.64, depth: 1.38 },
      scene,
    );
    vessel.position = new Vector3(p.x, 0.42, p.z);
    vessel.material = materials.travertineWall;
    register(vessel, true, true);

    const rim = CreateBox(
      `lobby-planter-rim-${p.id}`,
      { width: 1.44, height: 0.05, depth: 1.44 },
      scene,
    );
    rim.position = new Vector3(p.x, 0.75, p.z);
    rim.material = materials.darkBronze;
    register(rim, false, true);

    const soil = CreateBox(
      `lobby-planter-soil-${p.id}`,
      { width: 1.22, height: 0.06, depth: 1.22 },
      scene,
    );
    soil.position = new Vector3(p.x, 0.71, p.z);
    soil.material = materials.planterSoil;
    register(soil, false, true);

    // Three slender multi-stem architectural indoor bamboo/olive trunks at natural slight leans
    const stems = [
      { dx: -0.18, dz: -0.1, h: 1.65, rx: 0.08, rz: 0.09, crownW: 0.68, crownH: 0.42 },
      { dx: 0.16, dz: 0.06, h: 1.38, rx: -0.09, rz: -0.08, crownW: 0.56, crownH: 0.36 },
      { dx: -0.02, dz: 0.18, h: 1.12, rx: -0.12, rz: 0.04, crownW: 0.52, crownH: 0.32 },
    ];

    for (let sIdx = 0; sIdx < stems.length; sIdx += 1) {
      const s = stems[sIdx];
      if (!s) continue;
      const stem = CreateCylinder(
        `lobby-planter-stem-${p.id}-${sIdx}`,
        { height: s.h, diameterTop: 0.045, diameterBottom: 0.075, tessellation: 8 },
        scene,
      );
      stem.position = new Vector3(p.x + s.dx, 0.74 + s.h / 2, p.z + s.dz);
      stem.rotation.x = s.rx;
      stem.rotation.z = s.rz;
      stem.material = materials.flutedWalnut;
      register(stem, true, true);

      // Flat-sculpted layered botanical crown pad (low-profile architectural foliage silhouette)
      const crown = CreateSphere(
        `lobby-planter-crown-${p.id}-${sIdx}`,
        { diameterX: s.crownW, diameterY: s.crownH, diameterZ: s.crownW, segments: 6 },
        scene,
      );
      crown.position = new Vector3(
        p.x + s.dx - s.rz * s.h * 0.45,
        0.78 + s.h,
        p.z + s.dz + s.rx * s.h * 0.45,
      );
      crown.material = sIdx % 2 === 0 ? materials.foliageDark : materials.foliageLight;
      register(crown, true, true);
    }
  }

  return { root, meshes, shadowCasters };
}
