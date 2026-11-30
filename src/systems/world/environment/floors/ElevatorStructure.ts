import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import type { MallSectionResult } from '../MallEntrance.ts';
import type { MallMaterialPalette } from '../materials.ts';
import {
  PROVISIONAL_ELEVATOR_CONFIG,
  type ElevatorCoreConfig,
} from './FloorConfig.ts';

/**
 * Builds the static twin-shaft architectural elevator installation vertically
 * aligned between the Ground Lobby (y = 0) and Representative Upper Floor (y = 4.8m).
 *
 * Strictly static in Phase 2.3 (no cab motion, floor selection, door animation,
 * or player transport), structured cleanly so future phases can animate doors
 * and cabs inside the existing shaft geometry without rebuilding the core.
 */
export function buildElevatorStructure(
  scene: Scene,
  materials: MallMaterialPalette,
  parent: TransformNode,
  config: ElevatorCoreConfig = PROVISIONAL_ELEVATOR_CONFIG,
): MallSectionResult {
  const root = new TransformNode(`rezvok-${config.id}`, scene);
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

  const totalWidth =
    config.shaftCount * config.shaftWidth + (config.shaftCount + 1) * config.dividerWidth;
  const halfTotalWidth = totalWidth / 2;
  const shaftCenterZ = config.frontZ + config.shaftDepth / 2;
  const shaftH = config.totalShaftHeight;

  // 1. Continuous full-height structural shaft rear enclosure & side walls (y = 0..9.6m)
  const rearWall = CreateBox(
    `${config.id}-rear-wall`,
    { width: totalWidth, height: shaftH, depth: 0.24 },
    scene,
  );
  rearWall.position = new Vector3(
    config.centerX,
    shaftH / 2,
    config.frontZ + config.shaftDepth - 0.12,
  );
  rearWall.material = materials.travertineWall;
  register(rearWall, true, true);

  for (const side of [-1, 1] as const) {
    const sideWall = CreateBox(
      `${config.id}-side-wall-${side < 0 ? 'west' : 'east'}`,
      { width: 0.26, height: shaftH, depth: config.shaftDepth },
      scene,
    );
    sideWall.position = new Vector3(
      config.centerX + side * (halfTotalWidth - 0.13),
      shaftH / 2,
      shaftCenterZ,
    );
    sideWall.material = materials.travertineWall;
    register(sideWall, true, true);
  }

  // Crown header capping the elevator shaft at ceiling level
  const crownCap = CreateBox(
    `${config.id}-shaft-crown`,
    { width: totalWidth + 0.16, height: 0.32, depth: config.shaftDepth + 0.14 },
    scene,
  );
  crownCap.position = new Vector3(config.centerX, shaftH - 0.16, shaftCenterZ - 0.04);
  crownCap.material = materials.darkBronze;
  register(crownCap, true, true);

  // Full-height dark bronze structural vertical mullions on front face (outer edges + center pier)
  const mullionPositionsX: number[] = [];
  for (let i = 0; i <= config.shaftCount; i += 1) {
    const x =
      config.centerX -
      halfTotalWidth +
      config.dividerWidth / 2 +
      i * (config.shaftWidth + config.dividerWidth);
    mullionPositionsX.push(x);

    const mullion = CreateBox(
      `${config.id}-front-mullion-${i}`,
      { width: config.dividerWidth, height: shaftH, depth: 0.28 },
      scene,
    );
    mullion.position = new Vector3(x, shaftH / 2, config.frontZ);
    mullion.material = materials.darkBronze;
    register(mullion, true, true);
  }

  // 2. Floor-aligned elevator door bays, transoms, panoramic shaft glass, and elevator lobbies
  for (let levelIdx = 0; levelIdx < config.servedElevationsY.length; levelIdx += 1) {
    const floorY = config.servedElevationsY[levelIdx] ?? 0;
    const nextFloorY =
      config.servedElevationsY[levelIdx + 1] ?? config.totalShaftHeight;
    const levelHeight = nextFloorY - floorY;

    // Grounded elevator lobby floor threshold mat directly in front of the twin doors
    const lobbyInlay = CreateBox(
      `${config.id}-lobby-apron-L${levelIdx}`,
      { width: totalWidth + 0.5, height: 0.018, depth: config.lobbyApronDepth },
      scene,
    );
    lobbyInlay.position = new Vector3(
      config.centerX,
      floorY + 0.012,
      config.frontZ - config.lobbyApronDepth / 2 - 0.08,
    );
    lobbyInlay.material = materials.lobbyInlayStone;
    register(lobbyInlay, false, true);

    const lobbyTrim = CreateBox(
      `${config.id}-lobby-trim-L${levelIdx}`,
      { width: totalWidth + 0.54, height: 0.02, depth: 0.07 },
      scene,
    );
    lobbyTrim.position = new Vector3(
      config.centerX,
      floorY + 0.013,
      config.frontZ - config.lobbyApronDepth - 0.08,
    );
    lobbyTrim.material = materials.darkBronze;
    register(lobbyTrim, false, true);

    // Overhead transom lintel spanning above the twin elevator doors on this floor
    const transomY = floorY + config.doorHeight + 0.24;
    const transomBeam = CreateBox(
      `${config.id}-transom-L${levelIdx}`,
      { width: totalWidth + 0.06, height: 0.44, depth: 0.3 },
      scene,
    );
    transomBeam.position = new Vector3(config.centerX, transomY, config.frontZ - 0.02);
    transomBeam.material = materials.darkBronze;
    register(transomBeam, true, true);

    // Subtle warm linear lobby illumination strip under the elevator header transom
    const headerLight = CreateBox(
      `${config.id}-header-light-L${levelIdx}`,
      { width: totalWidth - 0.6, height: 0.04, depth: 0.08 },
      scene,
    );
    headerLight.position = new Vector3(
      config.centerX,
      floorY + config.doorHeight + 0.03,
      config.frontZ - 0.16,
    );
    headerLight.material = materials.warmLightStrip;
    register(headerLight, false, false);

    // Static brushed-steel hall-call indicator plate on the center pier
    const centerPierX = mullionPositionsX[1] ?? config.centerX;
    const callPlate = CreateBox(
      `${config.id}-call-panel-L${levelIdx}`,
      { width: 0.14, height: 0.34, depth: 0.04 },
      scene,
    );
    callPlate.position = new Vector3(centerPierX, floorY + 1.18, config.frontZ - 0.15);
    callPlate.material = materials.brushedSteel;
    register(callPlate, false, false);

    const callBeacon = CreateBox(
      `${config.id}-call-beacon-L${levelIdx}`,
      { width: 0.04, height: 0.08, depth: 0.02 },
      scene,
    );
    callBeacon.position = new Vector3(centerPierX, floorY + 1.2, config.frontZ - 0.175);
    callBeacon.material = materials.warmLightStrip;
    register(callBeacon, false, false);

    // Individual twin elevator shaft bays at this floor level
    for (let shaftIdx = 0; shaftIdx < config.shaftCount; shaftIdx += 1) {
      const bayCenterX =
        config.centerX -
        halfTotalWidth +
        config.dividerWidth +
        config.shaftWidth / 2 +
        shaftIdx * (config.shaftWidth + config.dividerWidth);

      // Recessed door jamb surround flanking the biparting stainless door leaves
      const jambSideWidth = (config.shaftWidth - config.doorWidth) / 2;
      for (const side of [-1, 1] as const) {
        const jamb = CreateBox(
          `${config.id}-door-jamb-L${levelIdx}-S${shaftIdx}-${side < 0 ? 'w' : 'e'}`,
          { width: jambSideWidth, height: config.doorHeight, depth: 0.22 },
          scene,
        );
        jamb.position = new Vector3(
          bayCenterX + side * (config.doorWidth / 2 + jambSideWidth / 2),
          floorY + config.doorHeight / 2,
          config.frontZ + 0.02,
        );
        jamb.material = materials.travertineWall;
        register(jamb, false, true);
      }

      // Static biparting brushed-steel elevator door leaves with crisp vertical center seam
      const leafWidth = config.doorWidth / 2 - 0.015;
      for (const side of [-1, 1] as const) {
        const doorLeaf = CreateBox(
          `${config.id}-door-leaf-L${levelIdx}-S${shaftIdx}-${side < 0 ? 'w' : 'e'}`,
          { width: leafWidth, height: config.doorHeight - 0.04, depth: 0.06 },
          scene,
        );
        doorLeaf.position = new Vector3(
          bayCenterX + side * (leafWidth / 2 + 0.012),
          floorY + config.doorHeight / 2,
          config.frontZ + 0.08,
        );
        doorLeaf.material = materials.brushedSteel;
        register(doorLeaf, false, true);
      }

      // Static illuminated digital-style indicator bezel centered above each elevator doorway
      const indicatorBezel = CreateBox(
        `${config.id}-indicator-L${levelIdx}-S${shaftIdx}`,
        { width: 0.42, height: 0.14, depth: 0.05 },
        scene,
      );
      indicatorBezel.position = new Vector3(bayCenterX, transomY, config.frontZ - 0.17);
      indicatorBezel.material = materials.monitorScreen;
      register(indicatorBezel, false, false);

      // Panoramic frosted-glass vertical shaft window above transom (visually connects both levels)
      const upperGlassBottom = transomY + 0.22;
      const upperGlassTop = floorY + levelHeight - (levelIdx === 0 ? 0.42 : 0.32);
      const upperGlassH = upperGlassTop - upperGlassBottom;
      if (upperGlassH > 0.25) {
        const shaftWindow = CreateBox(
          `${config.id}-shaft-glass-L${levelIdx}-S${shaftIdx}`,
          { width: config.shaftWidth - 0.06, height: upperGlassH, depth: 0.05 },
          scene,
        );
        shaftWindow.position = new Vector3(
          bayCenterX,
          upperGlassBottom + upperGlassH / 2,
          config.frontZ + 0.04,
        );
        shaftWindow.material = materials.frostedGlass;
        register(shaftWindow, false, false);
      }
    }
  }

  return { root, meshes, shadowCasters };
}
