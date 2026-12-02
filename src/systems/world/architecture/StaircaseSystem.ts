/**
 * Real Walkable Multi-Floor Architectural Staircase Core (Phase R4).
 *
 * Builds the continuous enclosed dog-leg staircase tower off the East Atrium
 * Gallery connecting all 9 levels (`B1 ↔ L1 ↔ L2 ↔ L3 ↔ L4 ↔ L5 ↔ L6 ↔ L7 ↔ L8`)
 * with instanced treads/risers, intermediate mid-landings, handrails, open
 * atrium-facing floor portals, and warm wall-wash lighting.
 */

import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import '@babylonjs/core/Meshes/instancedMesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import type { MegaMallMaterialPalette } from './buildMegaMallMaterials.ts';
import type { MegaMallArchitectureSpec } from './megaMallLayoutSpec.ts';

export interface WalkableStaircaseHandle {
  readonly root: TransformNode;
  readonly meshCount: number;
  readonly instancedStepCount: number;
  dispose: () => void;
}

export function buildWalkableStaircases(
  scene: Scene,
  materials: MegaMallMaterialPalette,
  archSpec: MegaMallArchitectureSpec,
  parent: TransformNode,
): WalkableStaircaseHandle {
  const root = new TransformNode('rezvok-walkable-staircase-core-root', scene);
  root.parent = parent;

  const meshes: AbstractMesh[] = [];
  let instancedStepCount = 0;

  const register = (mesh: AbstractMesh): AbstractMesh => {
    mesh.parent = root;
    mesh.isPickable = false;
    mesh.receiveShadows = false;
    meshes.push(mesh);
    return mesh;
  };

  const bounds = archSpec.staircaseBounds;
  const b1Y = archSpec.floors[0]?.elevationY ?? -5.2;
  const topY = archSpec.skylightRoofY;
  const totalH = topY - b1Y;
  const midY = (b1Y + topY) / 2;
  const stairW = bounds.maxX - bounds.minX;
  const stairD = bounds.maxZ - bounds.minZ;
  const stairCenterX = (bounds.minX + bounds.maxX) / 2;
  const stairCenterZ = (bounds.minZ + bounds.maxZ) / 2;

  // 1. Continuous Stair Tower Enclosure Walls (South, North, East — West opens onto East Atrium)
  const southWall = CreateBox(
    'r4-stair-enclosure-south',
    { width: stairW + 0.3, height: totalH, depth: 0.24 },
    scene,
  );
  southWall.position = new Vector3(stairCenterX, midY, bounds.minZ - 0.08);
  southWall.material = materials.stairWallPlaster;
  register(southWall);

  const northWall = CreateBox(
    'r4-stair-enclosure-north',
    { width: stairW + 0.3, height: totalH, depth: 0.24 },
    scene,
  );
  northWall.position = new Vector3(stairCenterX, midY, bounds.maxZ + 0.08);
  northWall.material = materials.stairWallPlaster;
  register(northWall);

  const eastWall = CreateBox(
    'r4-stair-enclosure-east',
    { width: 0.24, height: totalH, depth: stairD + 0.3 },
    scene,
  );
  eastWall.position = new Vector3(bounds.maxX + 0.08, midY, stairCenterZ);
  eastWall.material = materials.stairWallPlaster;
  register(eastWall);

  // Center architectural divider spine separating lower & upper flights
  const dividerSpine = CreateBox(
    'r4-stair-divider-spine',
    { width: 4.1, height: totalH, depth: 0.2 },
    scene,
  );
  dividerSpine.position = new Vector3(21.7, midY, 45.4);
  dividerSpine.material = materials.base.warmOak;
  register(dividerSpine);

  // Top stairwell roof cap
  const roofCap = CreateBox(
    'r4-stair-roof-cap',
    { width: stairW + 0.4, height: 0.35, depth: stairD + 0.4 },
    scene,
  );
  roofCap.position = new Vector3(stairCenterX, topY, stairCenterZ);
  roofCap.material = materials.galleryCeilingPlaster;
  register(roofCap);

  // 2. Floor Landings & Intermediate Mid-Landings
  for (const landing of archSpec.stairLandings) {
    const w = landing.maxX - landing.minX;
    const d = landing.maxZ - landing.minZ;
    const slab = CreateBox(
      landing.id,
      { width: w, height: 0.24, depth: d },
      scene,
    );
    slab.position = new Vector3(
      (landing.minX + landing.maxX) / 2,
      landing.elevationY - 0.12,
      (landing.minZ + landing.maxZ) / 2,
    );
    slab.material = materials.stairTreadStone;
    register(slab);

    // Subtle warm strip light on east wall at every mid-landing & doorway frame on floor landings
    if (landing.kind === 'mid-landing') {
      const cove = CreateBox(
        `${landing.id}-light`,
        { width: 0.08, height: 0.12, depth: d - 1.2 },
        scene,
      );
      cove.position = new Vector3(bounds.maxX - 0.08, landing.elevationY + 2.2, stairCenterZ);
      cove.material = materials.base.warmLightStrip;
      register(cove);
    } else {
      // Architectural bronze portal lintel marking the stairwell entry off the East Atrium Gallery
      const lintel = CreateBox(
        `${landing.id}-portal-lintel`,
        { width: 0.34, height: 0.32, depth: d + 0.2 },
        scene,
      );
      lintel.position = new Vector3(bounds.minX, landing.elevationY + 2.75, stairCenterZ);
      lintel.material = materials.base.darkBronze;
      register(lintel);
    }
  }

  // 3. Instanced Individual Stair Treads/Steps + Continuous Handrails across all 16 flights
  const stepTemplate = CreateBox(
    'r4-stair-tread-template',
    { width: 0.34, height: 0.22, depth: 3.1 },
    scene,
  );
  stepTemplate.material = materials.stairTreadStone;
  stepTemplate.isVisible = false;
  stepTemplate.parent = root;

  for (const flight of archSpec.stairFlights) {
    const laneCenterZ = (flight.minZ + flight.maxZ) / 2;
    const runX = flight.endX - flight.startX;
    const riseY = flight.endY - flight.startY;
    const slopeLen = Math.hypot(runX, riseY);
    const slopeAngle = Math.atan2(riseY, Math.abs(runX));

    // Structural concrete waist slab beneath the steps
    const waist = CreateBox(
      `${flight.id}-waist`,
      { width: slopeLen + 0.3, height: 0.26, depth: 3.12 },
      scene,
    );
    waist.position = new Vector3(
      (flight.startX + flight.endX) / 2,
      (flight.startY + flight.endY) / 2 - 0.22,
      laneCenterZ,
    );
    waist.rotation.z = runX > 0 ? slopeAngle : -slopeAngle;
    waist.material = materials.base.warmPlaster;
    register(waist);

    // Bronze handrails along both sides of the flight
    for (const zOffset of [-1.42, 1.42] as const) {
      const rail = CreateBox(
        `${flight.id}-handrail-${zOffset < 0 ? 's' : 'n'}`,
        { width: slopeLen + 0.2, height: 0.06, depth: 0.06 },
        scene,
      );
      rail.position = new Vector3(
        (flight.startX + flight.endX) / 2,
        (flight.startY + flight.endY) / 2 + 0.92,
        laneCenterZ + zOffset,
      );
      rail.rotation.z = runX > 0 ? slopeAngle : -slopeAngle;
      rail.material = materials.champagneBronze;
      register(rail);
    }

    // Instanced steps matching the exact rise & run of the flight
    for (let s = 0; s < flight.stepCount; s += 1) {
      const frac = (s + 0.5) / flight.stepCount;
      const inst = stepTemplate.createInstance(`${flight.id}-step-${s}`);
      inst.parent = root;
      inst.isPickable = false;
      inst.position = new Vector3(
        flight.startX + runX * frac,
        flight.startY + riseY * frac - 0.08,
        laneCenterZ,
      );
      meshes.push(inst);
      instancedStepCount += 1;
    }
  }

  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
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
    instancedStepCount,
    dispose,
  };
}
