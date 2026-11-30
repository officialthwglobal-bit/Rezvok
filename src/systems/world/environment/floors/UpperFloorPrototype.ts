import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import type { MallMaterialPalette } from '../materials.ts';
import { REPRESENTATIVE_UPPER_FLOOR_DEF } from './FloorConfig.ts';
import { buildMallFloor, type MallFloorBuildResult } from './MallFloor.ts';

/**
 * Instantiates the single representative upper-floor architectural prototype
 * connected directly to the Phase 2.2 Main Lobby using the reusable MallFloor system.
 *
 * Provisional prototype only — future authorized phases can add or reconfigure
 * floor definitions without rewriting Phase 2.2 entrance or lobby architecture.
 */
export function buildUpperFloorPrototype(
  scene: Scene,
  materials: MallMaterialPalette,
  parent: TransformNode,
): MallFloorBuildResult {
  return buildMallFloor(scene, materials, parent, REPRESENTATIVE_UPPER_FLOOR_DEF);
}
