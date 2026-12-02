/**
 * Operational Babylon.js Panoramic Multi-Floor Elevator Renderer (Phase R4).
 *
 * Renders all elevator shafts from B1 (-5.2m) to L8 Roof (+44.6m) synchronized
 * 1:1 with `OperationalElevatorController`:
 *  - Continuous glazed architectural shafts with dark bronze frame mullions
 *  - Real moving elevator cabins with interior lighting & floor display plaque
 *  - Animated bi-parting sliding cabin doors & synchronized landing doorway leaves
 *  - Illuminated exterior call columns on every served floor B1–L8
 */

import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreatePlane } from '@babylonjs/core/Meshes/Builders/planeBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import type { FloorId } from '../../../../shared/domain/worldMasterplan.ts';
import type { MegaMallMaterialPalette } from './buildMegaMallMaterials.ts';
import type { OperationalElevatorController } from './elevatorStateMachine.ts';
import type { MegaMallArchitectureSpec } from './megaMallLayoutSpec.ts';

interface ShaftVisualBinding {
  readonly shaftId: string;
  readonly cabinRoot: TransformNode;
  readonly cabinDoorLeft: AbstractMesh;
  readonly cabinDoorRight: AbstractMesh;
  readonly landingDoorPairs: ReadonlyMap<
    FloorId,
    { readonly left: AbstractMesh; readonly right: AbstractMesh; readonly baseZ: number }
  >;
  readonly indicatorTex: DynamicTexture;
  readonly indicatorMat: PBRMaterial;
  lastRenderedLabel: string;
  readonly doorSlideMaxZ: number;
  readonly centerZ: number;
}

export interface OperationalElevatorVisualHandle {
  readonly root: TransformNode;
  readonly meshCount: number;
  syncFromController: () => void;
  dispose: () => void;
}

function drawElevatorIndicator(tex: DynamicTexture, floorId: FloorId, arrow: string): void {
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D | null;
  if (!ctx || typeof ctx.fillRect !== 'function') {
    return;
  }
  ctx.fillStyle = '#0d131d';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#d3b277';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 240, 112);

  ctx.fillStyle = '#6fe2ad';
  ctx.font = '700 64px "Space Grotesk", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${arrow} ${floorId}`, 128, 66);
  tex.update();
}

export function buildOperationalElevators(
  scene: Scene,
  materials: MegaMallMaterialPalette,
  controller: OperationalElevatorController,
  archSpec: MegaMallArchitectureSpec,
  parent: TransformNode,
): OperationalElevatorVisualHandle {
  const root = new TransformNode('rezvok-operational-elevators-root', scene);
  root.parent = parent;

  const meshes: AbstractMesh[] = [];
  const ownedTextures: DynamicTexture[] = [];
  const ownedMaterials: PBRMaterial[] = [];
  const bindings: ShaftVisualBinding[] = [];

  const register = (mesh: AbstractMesh, nodeParent: TransformNode = root): AbstractMesh => {
    mesh.parent = nodeParent;
    mesh.isPickable = false;
    mesh.receiveShadows = false;
    meshes.push(mesh);
    return mesh;
  };

  const b1Y = archSpec.floors[0]?.elevationY ?? -5.2;
  const shaftTopY = archSpec.skylightRoofY - 0.2;
  const shaftTotalH = shaftTopY - b1Y;
  const shaftMidY = (b1Y + shaftTopY) / 2;

  for (const shaftState of controller.getShaftStates()) {
    const s = shaftState.spec;
    const halfW = s.cabinWidthX / 2;
    const halfD = s.cabinDepthZ / 2;
    const doorPlaneX = s.doorFacing === '+x' ? s.centerX + halfW : s.centerX - halfW;
    const backPlaneX = s.doorFacing === '+x' ? s.centerX - halfW : s.centerX + halfW;
    const doorLeafW = s.doorOpeningWidthZ / 2;
    const doorSlideMaxZ = doorLeafW * 0.92;
    const outSign = s.doorFacing === '+x' ? 1 : -1;

    // 1. Continuous Structural Glass & Bronze Elevator Shaft from B1 to L8 Roof
    for (const corner of [
      [-halfW, -halfD],
      [halfW, -halfD],
      [-halfW, halfD],
      [halfW, halfD],
    ] as const) {
      const post = CreateBox(
        `${s.id}-shaft-post-${corner[0]}-${corner[1]}`,
        { width: 0.2, height: shaftTotalH, depth: 0.2 },
        scene,
      );
      post.position = new Vector3(s.centerX + corner[0], shaftMidY, s.centerZ + corner[1]);
      post.material = materials.base.darkBronze;
      register(post);
    }

    // Glazed side walls & rear panoramic window
    for (const zSide of [-1, 1] as const) {
      const sideGlass = CreateBox(
        `${s.id}-shaft-glass-${zSide < 0 ? 'south' : 'north'}`,
        { width: s.cabinWidthX, height: shaftTotalH, depth: 0.08 },
        scene,
      );
      sideGlass.position = new Vector3(s.centerX, shaftMidY, s.centerZ + zSide * halfD);
      sideGlass.material = materials.elevatorShaftGlass;
      register(sideGlass);
    }

    const rearGlass = CreateBox(
      `${s.id}-shaft-glass-rear`,
      { width: 0.08, height: shaftTotalH, depth: s.cabinDepthZ },
      scene,
    );
    rearGlass.position = new Vector3(backPlaneX, shaftMidY, s.centerZ);
    rearGlass.material = materials.elevatorShaftGlass;
    register(rearGlass);

    // 2. Per-Floor Landing Frames, Animated Sliding Shaft Doors & Illuminated Call Columns
    const landingDoorPairs = new Map<
      FloorId,
      { readonly left: AbstractMesh; readonly right: AbstractMesh; readonly baseZ: number }
    >();

    for (const floor of archSpec.floors) {
      const fy = floor.elevationY;
      const fKey = floor.floorId.toLowerCase();

      // Solid header surround above 2.4m doorway up to ceiling
      const transomH = Math.max(0.4, floor.floorToFloorHeight - s.doorOpeningHeightY);
      const transom = CreateBox(
        `${s.id}-landing-transom-${fKey}`,
        { width: 0.22, height: transomH, depth: s.cabinDepthZ + 0.16 },
        scene,
      );
      transom.position = new Vector3(doorPlaneX, fy + s.doorOpeningHeightY + transomH / 2, s.centerZ);
      transom.material = materials.base.darkBronze;
      register(transom);

      // Side jamb surrounds flanking the 1.7m doorway
      const jambDepth = (s.cabinDepthZ - s.doorOpeningWidthZ) / 2;
      for (const side of [-1, 1] as const) {
        const jamb = CreateBox(
          `${s.id}-landing-jamb-${fKey}-${side < 0 ? 's' : 'n'}`,
          { width: 0.22, height: s.doorOpeningHeightY, depth: jambDepth },
          scene,
        );
        jamb.position = new Vector3(
          doorPlaneX,
          fy + s.doorOpeningHeightY / 2,
          s.centerZ + side * (s.doorOpeningWidthZ / 2 + jambDepth / 2),
        );
        jamb.material = materials.base.travertineWall;
        register(jamb);
      }

      // Bi-parting animated shaft landing doors
      const leftDoor = CreateBox(
        `${s.id}-landing-door-${fKey}-left`,
        { width: 0.08, height: s.doorOpeningHeightY - 0.04, depth: doorLeafW - 0.02 },
        scene,
      );
      leftDoor.position = new Vector3(
        doorPlaneX + outSign * 0.04,
        fy + s.doorOpeningHeightY / 2,
        s.centerZ - doorLeafW / 2,
      );
      leftDoor.material = materials.elevatorCabinDoor;
      register(leftDoor);

      const rightDoor = CreateBox(
        `${s.id}-landing-door-${fKey}-right`,
        { width: 0.08, height: s.doorOpeningHeightY - 0.04, depth: doorLeafW - 0.02 },
        scene,
      );
      rightDoor.position = new Vector3(
        doorPlaneX + outSign * 0.04,
        fy + s.doorOpeningHeightY / 2,
        s.centerZ + doorLeafW / 2,
      );
      rightDoor.material = materials.elevatorCabinDoor;
      register(rightDoor);

      landingDoorPairs.set(floor.floorId, {
        left: leftDoor,
        right: rightDoor,
        baseZ: s.centerZ,
      });

      // Illuminated Exterior Call Button Panel right beside the landing door
      const callHousing = CreateBox(
        `${s.id}-call-panel-${fKey}`,
        { width: 0.08, height: 0.36, depth: 0.18 },
        scene,
      );
      callHousing.position = new Vector3(
        doorPlaneX + outSign * 0.14,
        fy + 1.25,
        s.centerZ + s.doorOpeningWidthZ / 2 + 0.32,
      );
      callHousing.material = materials.base.darkBronze;
      register(callHousing);

      const callButtonGlow = CreateBox(
        `${s.id}-call-glow-${fKey}`,
        { width: 0.04, height: 0.14, depth: 0.08 },
        scene,
      );
      callButtonGlow.position = new Vector3(
        doorPlaneX + outSign * 0.19,
        fy + 1.25,
        s.centerZ + s.doorOpeningWidthZ / 2 + 0.32,
      );
      callButtonGlow.material = materials.elevatorCallGlow;
      register(callButtonGlow);
    }

    // 3. Moving Elevator Cabin Assembly (travels smoothly B1–L8 with player inside)
    const cabinRoot = new TransformNode(`${s.id}-cabin-root`, scene);
    cabinRoot.parent = root;
    cabinRoot.position = new Vector3(s.centerX, shaftState.currentY, s.centerZ);

    // Cabin stone floor platform (top flush at local Y = 0.0)
    const cabinFloor = CreateBox(
      `${s.id}-cabin-floor`,
      { width: s.cabinWidthX - 0.12, height: 0.18, depth: s.cabinDepthZ - 0.12 },
      scene,
    );
    cabinFloor.position = new Vector3(0, -0.09, 0);
    cabinFloor.material = materials.base.marbleCounter;
    register(cabinFloor, cabinRoot);

    // Cabin luminous ceiling canopy
    const cabinCeiling = CreateBox(
      `${s.id}-cabin-ceiling`,
      { width: s.cabinWidthX - 0.12, height: 0.16, depth: s.cabinDepthZ - 0.12 },
      scene,
    );
    cabinCeiling.position = new Vector3(0, s.cabinHeightY, 0);
    cabinCeiling.material = materials.base.warmLightStrip;
    register(cabinCeiling, cabinRoot);

    // Cabin interior side & rear walls (warm panelled wainscot + upper panoramic glass)
    for (const zSide of [-1, 1] as const) {
      const sideLower = CreateBox(
        `${s.id}-cabin-side-lower-${zSide < 0 ? 's' : 'n'}`,
        { width: s.cabinWidthX - 0.18, height: 1.25, depth: 0.08 },
        scene,
      );
      sideLower.position = new Vector3(0, 0.625, zSide * (halfD - 0.1));
      sideLower.material = materials.elevatorCabinInterior;
      register(sideLower, cabinRoot);

      // Brushed brass handrail inside cabin
      const rail = CreateBox(
        `${s.id}-cabin-handrail-${zSide < 0 ? 's' : 'n'}`,
        { width: s.cabinWidthX - 0.5, height: 0.06, depth: 0.08 },
        scene,
      );
      rail.position = new Vector3(0, 0.98, zSide * (halfD - 0.18));
      rail.material = materials.champagneBronze;
      register(rail, cabinRoot);
    }

    const rearLower = CreateBox(
      `${s.id}-cabin-rear-lower`,
      { width: 0.08, height: 1.15, depth: s.cabinDepthZ - 0.22 },
      scene,
    );
    rearLower.position = new Vector3(-outSign * (halfW - 0.1), 0.575, 0);
    rearLower.material = materials.elevatorCabinInterior;
    register(rearLower, cabinRoot);

    // Dynamic Floor Indicator Plaque mounted inside cabin above doorway
    const indicatorTex = new DynamicTexture(
      `${s.id}-floor-indicator-tex`,
      { width: 256, height: 128 },
      scene,
      true,
    );
    drawElevatorIndicator(indicatorTex, shaftState.currentFloorId, '•');
    ownedTextures.push(indicatorTex);

    const indicatorMat = new PBRMaterial(`${s.id}-floor-indicator-mat`, scene);
    indicatorMat.albedoTexture = indicatorTex;
    indicatorMat.emissiveTexture = indicatorTex;
    indicatorMat.emissiveColor = new Color3(0.85, 0.85, 0.85);
    indicatorMat.roughness = 0.3;
    indicatorMat.metallic = 0;
    ownedMaterials.push(indicatorMat);

    const indicatorPlane = CreatePlane(
      `${s.id}-cabin-indicator-plane`,
      { width: 0.84, height: 0.36 },
      scene,
    );
    indicatorPlane.position = new Vector3(outSign * (halfW - 0.16), s.doorOpeningHeightY + 0.18, 0);
    indicatorPlane.rotation.y = outSign > 0 ? Math.PI / 2 : -Math.PI / 2;
    indicatorPlane.material = indicatorMat;
    register(indicatorPlane, cabinRoot);

    // Bi-parting animated cabin doors (local to cabinRoot)
    const cabinDoorLeft = CreateBox(
      `${s.id}-cabin-door-left`,
      { width: 0.06, height: s.doorOpeningHeightY - 0.04, depth: doorLeafW - 0.02 },
      scene,
    );
    cabinDoorLeft.position = new Vector3(
      outSign * (halfW - 0.08),
      s.doorOpeningHeightY / 2,
      -doorLeafW / 2,
    );
    cabinDoorLeft.material = materials.champagneBronze;
    register(cabinDoorLeft, cabinRoot);

    const cabinDoorRight = CreateBox(
      `${s.id}-cabin-door-right`,
      { width: 0.06, height: s.doorOpeningHeightY - 0.04, depth: doorLeafW - 0.02 },
      scene,
    );
    cabinDoorRight.position = new Vector3(
      outSign * (halfW - 0.08),
      s.doorOpeningHeightY / 2,
      doorLeafW / 2,
    );
    cabinDoorRight.material = materials.champagneBronze;
    register(cabinDoorRight, cabinRoot);

    bindings.push({
      shaftId: s.id,
      cabinRoot,
      cabinDoorLeft,
      cabinDoorRight,
      landingDoorPairs,
      indicatorTex,
      indicatorMat,
      lastRenderedLabel: `• ${shaftState.currentFloorId}`,
      doorSlideMaxZ,
      centerZ: s.centerZ,
    });
  }

  const syncFromController = () => {
    for (const binding of bindings) {
      const state = controller.getShaftState(binding.shaftId);
      if (!state) continue;

      binding.cabinRoot.position.y = state.currentY;

      const doorLeafHalf = state.spec.doorOpeningWidthZ / 4;
      const offset = state.doorOpenFactor * binding.doorSlideMaxZ;

      binding.cabinDoorLeft.position.z = -doorLeafHalf - offset;
      binding.cabinDoorRight.position.z = doorLeafHalf + offset;

      // Open ONLY the landing doors on the cabin's aligned current floor; all other floors stay sealed
      for (const [fId, pair] of binding.landingDoorPairs.entries()) {
        const floorY = controller.getFloorElevation(fId);
        const alignedHere =
          Math.abs(state.currentY - floorY) < 0.08 && state.phase !== 'moving';
        const landingOffset = alignedHere ? offset : 0;
        pair.left.position.z = pair.baseZ - doorLeafHalf - landingOffset;
        pair.right.position.z = pair.baseZ + doorLeafHalf + landingOffset;
      }

      // Update indicator texture only when floor or travel arrow changes
      const arrow =
        state.phase === 'moving'
          ? state.targetY > state.currentY
            ? '▲'
            : '▼'
          : '•';
      const label = `${arrow} ${state.currentFloorId}`;
      if (label !== binding.lastRenderedLabel) {
        binding.lastRenderedLabel = label;
        drawElevatorIndicator(binding.indicatorTex, state.currentFloorId, arrow);
      }
    }
  };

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

  syncFromController();

  return {
    root,
    meshCount: meshes.length,
    syncFromController,
    dispose,
  };
}
