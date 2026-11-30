import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import type { MallSectionResult } from '../MallEntrance.ts';
import type { MallMaterialPalette } from '../materials.ts';
import type { AtriumRailingSpan, MallFloorDefinition } from './FloorConfig.ts';
import { buildMallCorridor } from './MallCorridor.ts';

export interface MallFloorBuildResult extends MallSectionResult {
  readonly floorId: string;
  readonly elevationY: number;
  readonly extensionAnchors: readonly TransformNode[];
}

/**
 * Reusable mall floor architectural module.
 * Constructs a floor's connected corridor decks, atrium edge fascia trim,
 * clear glass atrium balustrades with oak handrails and brushed-steel posts,
 * structural floor-to-ceiling support columns, and future extension anchor nodes.
 */
export function buildMallFloor(
  scene: Scene,
  materials: MallMaterialPalette,
  parent: TransformNode,
  floorDef: MallFloorDefinition,
): MallFloorBuildResult {
  const root = new TransformNode(`rezvok-floor-${floorDef.id}`, scene);
  root.parent = parent;

  const meshes: AbstractMesh[] = [];
  const shadowCasters: AbstractMesh[] = [];
  const extensionAnchors: TransformNode[] = [];

  const register = (mesh: AbstractMesh, castShadow = false, receiveShadows = true) => {
    mesh.parent = root;
    mesh.receiveShadows = receiveShadows;
    meshes.push(mesh);
    if (castShadow) {
      shadowCasters.push(mesh);
    }
    return mesh;
  };

  // 1. Connected corridor decks for this floor
  for (const corridorDef of floorDef.corridors) {
    const corridor = buildMallCorridor(scene, materials, root, corridorDef, {
      floorId: floorDef.id,
      elevationY: floorDef.elevationY,
      slabThickness: floorDef.slabThickness,
      clearCeilingHeight: floorDef.clearCeilingHeight,
    });
    meshes.push(...corridor.meshes);
    shadowCasters.push(...corridor.shadowCasters);
  }

  // 2. Atrium-facing floor edge fascia treatment & glass balustrades
  const buildRailingSpan = (span: AtriumRailingSpan) => {
    const length = Math.abs(span.end - span.start);
    if (length <= 0.1) {
      return;
    }
    const mid = (span.start + span.end) / 2;
    const isAlongX = span.axis === 'x';
    const baseY = floorDef.elevationY;
    const railH = floorDef.railingHeight;
    const slabH = floorDef.slabThickness;

    // Architectural travertine fascia cladding wrapping the exposed slab edge
    const fascia = CreateBox(
      `${floorDef.id}-fascia-${span.id}`,
      {
        width: isAlongX ? length + 0.08 : 0.14,
        height: slabH + 0.06,
        depth: isAlongX ? 0.14 : length + 0.08,
      },
      scene,
    );
    fascia.position = new Vector3(
      isAlongX ? mid : span.fixedCoord,
      baseY - slabH / 2,
      isAlongX ? span.fixedCoord : mid,
    );
    fascia.material = materials.travertineWall;
    register(fascia, true, true);

    // Dark bronze shadow-line trim capping top & bottom of slab fascia
    const fasciaTopTrim = CreateBox(
      `${floorDef.id}-fascia-trim-${span.id}`,
      {
        width: isAlongX ? length + 0.1 : 0.18,
        height: 0.07,
        depth: isAlongX ? 0.18 : length + 0.1,
      },
      scene,
    );
    fasciaTopTrim.position = new Vector3(
      isAlongX ? mid : span.fixedCoord,
      baseY + 0.025,
      isAlongX ? span.fixedCoord : mid,
    );
    fasciaTopTrim.material = materials.darkBronze;
    register(fasciaTopTrim, false, true);

    // Subtle warm linear architectural accent strip along bottom edge of fascia
    const fasciaGlow = CreateBox(
      `${floorDef.id}-fascia-glow-${span.id}`,
      {
        width: isAlongX ? Math.max(0.2, length - 0.3) : 0.05,
        height: 0.04,
        depth: isAlongX ? 0.05 : Math.max(0.2, length - 0.3),
      },
      scene,
    );
    fasciaGlow.position = new Vector3(
      isAlongX ? mid : span.fixedCoord,
      baseY - slabH + 0.02,
      isAlongX ? span.fixedCoord : mid,
    );
    fasciaGlow.material = materials.warmLightStrip;
    register(fasciaGlow, false, false);

    // Clear architectural tempered glass guardrail panel
    const glassHeight = railH - 0.16;
    const glassPanel = CreateBox(
      `${floorDef.id}-railing-glass-${span.id}`,
      {
        width: isAlongX ? length - 0.04 : 0.035,
        height: glassHeight,
        depth: isAlongX ? 0.035 : length - 0.04,
      },
      scene,
    );
    glassPanel.position = new Vector3(
      isAlongX ? mid : span.fixedCoord,
      baseY + 0.06 + glassHeight / 2,
      isAlongX ? span.fixedCoord : mid,
    );
    glassPanel.material = materials.facadeGlass;
    register(glassPanel, false, false);

    // Warm oak architectural handrail capping the glass balustrade
    const handrail = CreateBox(
      `${floorDef.id}-railing-handrail-${span.id}`,
      {
        width: isAlongX ? length + 0.04 : 0.09,
        height: 0.075,
        depth: isAlongX ? 0.09 : length + 0.04,
      },
      scene,
    );
    handrail.position = new Vector3(
      isAlongX ? mid : span.fixedCoord,
      baseY + railH,
      isAlongX ? span.fixedCoord : mid,
    );
    handrail.material = materials.warmOak;
    register(handrail, false, true);

    // Brushed steel balustrade stanchion posts at regular architectural intervals (~2.8m)
    const postSegments = Math.max(2, Math.round(length / 2.8));
    for (let i = 0; i <= postSegments; i += 1) {
      const coord = span.start + (i / postSegments) * (span.end - span.start);
      const post = CreateBox(
        `${floorDef.id}-railing-post-${span.id}-${i}`,
        { width: 0.06, height: railH - 0.03, depth: 0.06 },
        scene,
      );
      post.position = new Vector3(
        isAlongX ? coord : span.fixedCoord,
        baseY + (railH - 0.03) / 2,
        isAlongX ? span.fixedCoord : coord,
      );
      post.material = materials.brushedSteel;
      register(post, false, true);
    }
  };

  for (const span of floorDef.railingSpans) {
    buildRailingSpan(span);
  }

  // 3. Structural atrium support columns grounding the upper floor slab to the lobby floor
  // and continuing cleanly upward to the ceiling structure (zero floating slabs)
  const fullColumnHeight = floorDef.elevationY + floorDef.clearCeilingHeight;
  for (const col of floorDef.supportColumns) {
    // Ground-to-slab primary structural pier
    const lowerPierHeight = floorDef.elevationY - floorDef.slabThickness;
    const lowerPier = CreateBox(
      `${floorDef.id}-support-col-lower-${col.id}`,
      { width: 0.52, height: lowerPierHeight, depth: 0.52 },
      scene,
    );
    lowerPier.position = new Vector3(col.x, lowerPierHeight / 2, col.z);
    lowerPier.material = materials.travertineWall;
    register(lowerPier, true, true);

    const lowerPlinth = CreateBox(
      `${floorDef.id}-support-plinth-${col.id}`,
      { width: 0.64, height: 0.28, depth: 0.64 },
      scene,
    );
    lowerPlinth.position = new Vector3(col.x, 0.14, col.z);
    lowerPlinth.material = materials.darkBronze;
    register(lowerPlinth, false, true);

    // Upper-gallery continuation pier connecting floor slab to ceiling soffit
    const upperPierHeight = fullColumnHeight - floorDef.elevationY;
    const upperPier = CreateBox(
      `${floorDef.id}-support-col-upper-${col.id}`,
      { width: 0.44, height: upperPierHeight, depth: 0.44 },
      scene,
    );
    upperPier.position = new Vector3(col.x, floorDef.elevationY + upperPierHeight / 2, col.z);
    upperPier.material = materials.travertineWall;
    register(upperPier, true, true);

    // Subtle bronze capital collar at upper floor junction
    const collar = CreateBox(
      `${floorDef.id}-support-collar-${col.id}`,
      { width: 0.58, height: 0.14, depth: 0.58 },
      scene,
    );
    collar.position = new Vector3(col.x, floorDef.elevationY + 0.07, col.z);
    collar.material = materials.darkBronze;
    register(collar, false, true);
  }

  // 4. Registered future architectural extension anchor nodes (corridors, vertical circulation, future stores)
  for (const anchorDef of floorDef.extensionAnchors) {
    const anchorNode = new TransformNode(`${floorDef.id}-${anchorDef.id}`, scene);
    anchorNode.position = new Vector3(anchorDef.x, anchorDef.y, anchorDef.z);
    anchorNode.parent = root;
    extensionAnchors.push(anchorNode);
  }

  return {
    root,
    meshes,
    shadowCasters,
    floorId: floorDef.id,
    elevationY: floorDef.elevationY,
    extensionAnchors,
  };
}
