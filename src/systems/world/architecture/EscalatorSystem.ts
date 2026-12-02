/**
 * Operational Multi-Floor Escalator System (Phase R4).
 *
 * Builds paired UP (West Atrium Edge) and DOWN (East Atrium Edge) escalators
 * connecting every floor pair from B1 through L8 (16 real flights), using
 * Babylon.js `InstancedMesh` for all animated moving steps and smoothly looping
 * tread positions every frame along each escalator's exact incline.
 */

import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import '@babylonjs/core/Meshes/instancedMesh';
import type { InstancedMesh } from '@babylonjs/core/Meshes/instancedMesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import type { MegaMallMaterialPalette } from './buildMegaMallMaterials.ts';
import type {
  MegaMallArchitectureSpec,
  OperationalEscalatorSpec,
} from './megaMallLayoutSpec.ts';

interface AnimatedEscalatorUnit {
  readonly spec: OperationalEscalatorSpec;
  readonly steps: readonly InstancedMesh[];
  phase: number;
}

export interface OperationalEscalatorHandle {
  readonly root: TransformNode;
  readonly meshCount: number;
  readonly instancedStepCount: number;
  update: (dt: number, reducedMotion: boolean, observerY?: number) => void;
  dispose: () => void;
}

export function buildOperationalEscalators(
  scene: Scene,
  materials: MegaMallMaterialPalette,
  archSpec: MegaMallArchitectureSpec,
  parent: TransformNode,
): OperationalEscalatorHandle {
  const root = new TransformNode('rezvok-operational-escalators-root', scene);
  root.parent = parent;

  const meshes: AbstractMesh[] = [];
  const animatedUnits: AnimatedEscalatorUnit[] = [];
  let instancedStepCount = 0;

  const register = (mesh: AbstractMesh): AbstractMesh => {
    mesh.parent = root;
    mesh.isPickable = false;
    mesh.receiveShadows = false;
    meshes.push(mesh);
    return mesh;
  };

  // Single shared template mesh for all animated escalator steps across B1–L8
  const stepTemplate = CreateBox(
    'r4-esc-step-template',
    { width: 1.56, height: 0.14, depth: 0.48 },
    scene,
  );
  stepTemplate.material = materials.escalatorStepMetal;
  stepTemplate.isVisible = false;
  stepTemplate.parent = root;

  for (const spec of archSpec.escalators) {
    const runZ = spec.highEndZ - spec.lowEndZ;
    const riseY = spec.highElevationY - spec.lowElevationY;
    const slopeLen = Math.hypot(runZ, riseY);
    const slopeAngle = Math.atan2(riseY, runZ);
    const midZ = (spec.lowEndZ + spec.highEndZ) / 2;
    const midY = (spec.lowElevationY + spec.highElevationY) / 2;
    const halfW = spec.widthX / 2;

    // 1. Inclined Structural Steel Truss Spine
    const truss = CreateBox(
      `${spec.id}-truss`,
      { width: spec.widthX + 0.12, height: 0.55, depth: slopeLen + 0.6 },
      scene,
    );
    truss.position = new Vector3(spec.centerX, midY - 0.34, midZ);
    truss.rotation.x = -slopeAngle;
    truss.material = materials.escalatorTrussDark;
    register(truss);

    // 2. Bottom & Top Stainless Steel Landing Plates
    const lowLanding = CreateBox(
      `${spec.id}-landing-low`,
      { width: spec.widthX + 0.12, height: 0.18, depth: spec.landingDepthZ },
      scene,
    );
    lowLanding.position = new Vector3(
      spec.centerX,
      spec.lowElevationY - 0.09,
      spec.lowEndZ - spec.landingDepthZ / 2,
    );
    lowLanding.material = materials.base.brushedSteel;
    register(lowLanding);

    const highLanding = CreateBox(
      `${spec.id}-landing-high`,
      { width: spec.widthX + 0.12, height: 0.18, depth: spec.landingDepthZ },
      scene,
    );
    highLanding.position = new Vector3(
      spec.centerX,
      spec.highElevationY - 0.09,
      spec.highEndZ + spec.landingDepthZ / 2,
    );
    highLanding.material = materials.base.brushedSteel;
    register(highLanding);

    // 3. Glass Side Balustrades & Dark Rubber Handrails along the incline
    for (const side of [-1, 1] as const) {
      const sideX = spec.centerX + side * (halfW - 0.04);

      const glassPanel = CreateBox(
        `${spec.id}-glass-${side < 0 ? 'w' : 'e'}`,
        { width: 0.06, height: 0.96, depth: slopeLen + 0.4 },
        scene,
      );
      glassPanel.position = new Vector3(sideX, midY + 0.46, midZ);
      glassPanel.rotation.x = -slopeAngle;
      glassPanel.material = materials.balustradeGlass;
      register(glassPanel);

      const handrail = CreateBox(
        `${spec.id}-handrail-${side < 0 ? 'w' : 'e'}`,
        { width: 0.12, height: 0.08, depth: slopeLen + 0.6 },
        scene,
      );
      handrail.position = new Vector3(sideX, midY + 0.96, midZ);
      handrail.rotation.x = -slopeAngle;
      handrail.material = materials.escalatorTrussDark;
      register(handrail);
    }

    // 4. Directional Illuminated Entry Indicator Strip (Green = UP, Amber = DOWN)
    const entryIndicator = CreateBox(
      `${spec.id}-dir-indicator`,
      { width: spec.widthX - 0.35, height: 0.04, depth: 0.24 },
      scene,
    );
    entryIndicator.position = new Vector3(
      spec.centerX,
      spec.direction === 'up' ? spec.lowElevationY + 0.025 : spec.highElevationY + 0.025,
      spec.direction === 'up' ? spec.lowEndZ - 0.4 : spec.highEndZ + 0.4,
    );
    entryIndicator.material =
      spec.direction === 'up' ? materials.escalatorUpIndicator : materials.escalatorDownIndicator;
    register(entryIndicator);

    // 5. Instanced Animated Moving Steps looping cleanly along the incline
    const steps: InstancedMesh[] = [];
    for (let i = 0; i < spec.stepCount; i += 1) {
      const inst = stepTemplate.createInstance(`${spec.id}-step-${i}`);
      inst.parent = root;
      inst.isPickable = false;
      const frac = i / spec.stepCount;
      inst.position = new Vector3(
        spec.centerX,
        spec.lowElevationY + frac * riseY - 0.07,
        spec.lowEndZ + frac * runZ,
      );
      meshes.push(inst);
      steps.push(inst);
      instancedStepCount += 1;
    }

    animatedUnits.push({
      spec,
      steps,
      phase: 0,
    });
  }

  const update = (rawDt: number, reducedMotion: boolean, observerY?: number) => {
    if (reducedMotion) {
      return;
    }
    const dt = Math.max(0, Math.min(rawDt, 0.05));
    for (const unit of animatedUnits) {
      if (
        typeof observerY === 'number' &&
        Math.abs((unit.spec.lowElevationY + unit.spec.highElevationY) * 0.5 - observerY) > 14
      ) {
        continue;
      }
      const runZ = unit.spec.highEndZ - unit.spec.lowEndZ;
      const riseY = unit.spec.highElevationY - unit.spec.lowElevationY;
      const cycleSpeed = unit.spec.horizontalSpeedMps / runZ;
      const dirSign = unit.spec.direction === 'up' ? 1 : -1;
      unit.phase = (unit.phase + dirSign * cycleSpeed * dt + 1) % 1;

      const count = unit.steps.length;
      for (let i = 0; i < count; i += 1) {
        const step = unit.steps[i];
        if (!step) continue;
        const t = (i / count + unit.phase) % 1;
        step.position.y = unit.spec.lowElevationY + t * riseY - 0.07;
        step.position.z = unit.spec.lowEndZ + t * runZ;
      }
    }
  };

  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    if (!root.isDisposed()) {
      root.dispose(false, false);
    }
  };

  return {
    root,
    meshCount: meshes.length,
    instancedStepCount,
    update,
    dispose,
  };
}
