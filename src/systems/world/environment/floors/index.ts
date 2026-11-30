import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import type { MallMaterialPalette } from '../materials.ts';
import { buildElevatorStructure } from './ElevatorStructure.ts';
import { buildEscalatorStructure } from './EscalatorStructure.ts';
import { buildUpperFloorPrototype } from './UpperFloorPrototype.ts';

export { buildElevatorStructure } from './ElevatorStructure.ts';
export { buildEscalatorStructure } from './EscalatorStructure.ts';
export {
  computeEscalatorSlopeDegrees,
  PROVISIONAL_ELEVATOR_CONFIG,
  PROVISIONAL_ESCALATOR_CONFIG,
  PROVISIONAL_FLOOR_SYSTEM_CONFIG,
  REPRESENTATIVE_UPPER_FLOOR_DEF,
  verifyElevatorVerticalAlignment,
  type AtriumRailingSpan,
  type CorridorSegmentDefinition,
  type ElevatorCoreConfig,
  type EscalatorBankConfig,
  type EscalatorUnitConfig,
  type FloorExtensionAnchor,
  type FloorSupportColumn,
  type MallFloorDefinition,
  type ProvisionalNotice,
} from './FloorConfig.ts';
export { buildMallCorridor, type CorridorBuildOptions } from './MallCorridor.ts';
export { buildMallFloor, type MallFloorBuildResult } from './MallFloor.ts';
export { buildUpperFloorPrototype } from './UpperFloorPrototype.ts';

export interface MallVerticalArchitectureResult {
  readonly root: TransformNode;
  readonly meshes: readonly AbstractMesh[];
  readonly shadowCasters: readonly AbstractMesh[];
  readonly prototypeUpperFloorCount: number;
  readonly extensionAnchorCount: number;
}

/**
 * Assembles the Phase 2.3 multi-level vertical architecture inside the existing
 * Rezvok Main Lobby atrium:
 * - Representative upper-floor prototype with connected corridors and glass railings
 * - Paired static architectural escalators linking Ground Lobby to Upper Corridor
 * - Twin-shaft static architectural elevator core aligned across both levels
 */
export function buildMallVerticalArchitecture(
  scene: Scene,
  materials: MallMaterialPalette,
  parent: TransformNode,
): MallVerticalArchitectureResult {
  const root = new TransformNode('rezvok-mall-vertical-architecture', scene);
  root.parent = parent;

  const upperFloor = buildUpperFloorPrototype(scene, materials, root);
  const escalators = buildEscalatorStructure(scene, materials, root);
  const elevators = buildElevatorStructure(scene, materials, root);

  return {
    root,
    meshes: [...upperFloor.meshes, ...escalators.meshes, ...elevators.meshes],
    shadowCasters: [
      ...upperFloor.shadowCasters,
      ...escalators.shadowCasters,
      ...elevators.shadowCasters,
    ],
    prototypeUpperFloorCount: 1,
    extensionAnchorCount: upperFloor.extensionAnchors.length,
  };
}
