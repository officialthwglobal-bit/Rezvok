import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import { MALL_LOBBY_SPEC } from './config.ts';
import type { MallMaterialPalette } from './materials.ts';

export interface MallSectionResult {
  readonly root: TransformNode;
  readonly meshes: readonly AbstractMesh[];
  readonly shadowCasters: readonly AbstractMesh[];
}

/**
 * Builds the Rezvok Shopping Mall architectural entrance:
 * - Grounded exterior horizon apron and stepped granite arrival forecourt
 * - Exterior-to-interior bronze threshold transition
 * - Monumental cantilevered entrance canopy with warm soffit lighting & steel piers
 * - Full-height glass curtain wall facade with dark bronze mullions
 * - Solid travertine structural wing piers anchoring the entrance frame
 * - Wide open glass sliding-door portal showing the sunlit lobby interior
 */
export function buildMallEntrance(
  scene: Scene,
  materials: MallMaterialPalette,
  parent: TransformNode,
): MallSectionResult {
  const root = new TransformNode('rezvok-mall-entrance', scene);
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
    ceilingHeight,
    entranceZ,
    forecourtDepth,
    entranceOpeningWidth,
    entranceOpeningHeight,
    canopyClearanceY,
    canopyProjection,
  } = MALL_LOBBY_SPEC;

  // 1. Subtle architectural exterior ground horizon plane (prevents floating void look)
  const horizonGround = CreateGround(
    'entrance-horizon-ground',
    { width: 150, height: 150, subdivisions: 2 },
    scene,
  );
  horizonGround.position = new Vector3(0, -0.09, -4);
  horizonGround.material = materials.exteriorGround;
  register(horizonGround, false, false);

  // 2. Stepped exterior granite arrival forecourt apron
  const forecourt = CreateBox(
    'entrance-forecourt-plaza',
    { width: lobbyWidth + 6, height: 0.08, depth: forecourtDepth },
    scene,
  );
  forecourt.position = new Vector3(0, -0.05, entranceZ - forecourtDepth / 2);
  forecourt.material = materials.forecourtGranite;
  register(forecourt, false, true);

  // Flush bronze threshold plate transitioning exterior forecourt -> interior terrazzo
  const thresholdPlate = CreateBox(
    'entrance-threshold-plate',
    { width: entranceOpeningWidth + 1.2, height: 0.025, depth: 0.9 },
    scene,
  );
  thresholdPlate.position = new Vector3(0, 0.005, entranceZ);
  thresholdPlate.material = materials.darkBronze;
  register(thresholdPlate, false, true);

  // Side curb edging on forecourt
  for (const side of [-1, 1] as const) {
    const curb = CreateBox(
      `entrance-forecourt-curb-${side < 0 ? 'west' : 'east'}`,
      { width: 0.45, height: 0.16, depth: forecourtDepth },
      scene,
    );
    curb.position = new Vector3(side * (lobbyWidth / 2 + 2.75), 0.02, entranceZ - forecourtDepth / 2);
    curb.material = materials.travertineWall;
    register(curb, true, true);
  }

  // 3. Solid travertine structural wing piers anchoring both outer edges of the entrance facade
  const wingWidth = 2.6;
  const wingCenterX = lobbyWidth / 2 - wingWidth / 2;
  for (const side of [-1, 1] as const) {
    const wingPier = CreateBox(
      `entrance-wing-pier-${side < 0 ? 'west' : 'east'}`,
      { width: wingWidth, height: ceilingHeight + 0.6, depth: 1.3 },
      scene,
    );
    wingPier.position = new Vector3(side * wingCenterX, (ceilingHeight + 0.6) / 2, entranceZ);
    wingPier.material = materials.travertineWall;
    register(wingPier, true, true);

    // Architectural bronze vertical reveal strip on wing pier
    const reveal = CreateBox(
      `entrance-wing-reveal-${side < 0 ? 'west' : 'east'}`,
      { width: 0.14, height: ceilingHeight + 0.4, depth: 0.08 },
      scene,
    );
    reveal.position = new Vector3(side * (wingCenterX - 0.5), (ceilingHeight + 0.4) / 2, entranceZ - 0.66);
    reveal.material = materials.darkBronze;
    register(reveal, false, false);
  }

  // 4. Grand architectural upper parapet / crown frieze spanning full facade width (hosts exterior REZVOK sign)
  const parapetHeight = 2.75;
  const parapet = CreateBox(
    'entrance-crown-parapet',
    { width: lobbyWidth + 0.4, height: parapetHeight, depth: 1.35 },
    scene,
  );
  parapet.position = new Vector3(0, ceilingHeight - parapetHeight / 2 + 0.55, entranceZ);
  parapet.material = materials.travertineWall;
  register(parapet, true, true);

  // Dark bronze architectural fascia band along top parapet edge and lower frieze reveal
  const crownTrim = CreateBox(
    'entrance-crown-trim',
    { width: lobbyWidth + 0.6, height: 0.26, depth: 1.5 },
    scene,
  );
  crownTrim.position = new Vector3(0, ceilingHeight + 0.5, entranceZ - 0.04);
  crownTrim.material = materials.darkBronze;
  register(crownTrim, true, true);

  const friezeBottomTrim = CreateBox(
    'entrance-frieze-bottom-trim',
    { width: lobbyWidth - 4.4, height: 0.16, depth: 1.42 },
    scene,
  );
  friezeBottomTrim.position = new Vector3(0, ceilingHeight - parapetHeight + 0.55, entranceZ - 0.02);
  friezeBottomTrim.material = materials.darkBronze;
  register(friezeBottomTrim, true, true);

  // 5. Monumental cantilevered arrival canopy projecting outward over the threshold
  const canopyWidth = entranceOpeningWidth + 6.4;
  const canopyThickness = 0.42;
  const canopyCenterZ = entranceZ - canopyProjection / 2 - 0.25;
  const canopyBody = CreateBox(
    'entrance-canopy-body',
    { width: canopyWidth, height: canopyThickness, depth: canopyProjection },
    scene,
  );
  canopyBody.position = new Vector3(0, canopyClearanceY + canopyThickness / 2, canopyCenterZ);
  canopyBody.material = materials.darkBronze;
  register(canopyBody, true, true);

  // Warm oak soffit inlay recessed into canopy underside
  const canopySoffit = CreateBox(
    'entrance-canopy-soffit',
    { width: canopyWidth - 0.9, height: 0.06, depth: canopyProjection - 0.7 },
    scene,
  );
  canopySoffit.position = new Vector3(0, canopyClearanceY + 0.01, canopyCenterZ);
  canopySoffit.material = materials.warmOak;
  register(canopySoffit, false, false);

  // Warm recessed linear light strips along canopy soffit
  for (const offsetZ of [-1.0, 0.85]) {
    const strip = CreateBox(
      `entrance-canopy-light-strip-${offsetZ < 0 ? 'front' : 'back'}`,
      { width: canopyWidth - 2.2, height: 0.04, depth: 0.14 },
      scene,
    );
    strip.position = new Vector3(0, canopyClearanceY - 0.01, canopyCenterZ + offsetZ);
    strip.material = materials.warmLightStrip;
    register(strip, false, false);
  }

  // Twin slender structural bronze piers anchoring the outer corners of the canopy
  const canopyPierX = canopyWidth / 2 - 0.55;
  const canopyPierZ = entranceZ - canopyProjection + 0.25;
  for (const side of [-1, 1] as const) {
    const pier = CreateBox(
      `entrance-canopy-pier-${side < 0 ? 'west' : 'east'}`,
      { width: 0.36, height: canopyClearanceY, depth: 0.36 },
      scene,
    );
    pier.position = new Vector3(side * canopyPierX, canopyClearanceY / 2, canopyPierZ);
    pier.material = materials.darkBronze;
    register(pier, true, true);

    const plinth = CreateBox(
      `entrance-canopy-plinth-${side < 0 ? 'west' : 'east'}`,
      { width: 0.56, height: 0.24, depth: 0.56 },
      scene,
    );
    plinth.position = new Vector3(side * canopyPierX, 0.12, canopyPierZ);
    plinth.material = materials.travertineWall;
    register(plinth, true, true);
  }

  // 6. Structural glass curtain wall flanking the central portal + upper transom glazing
  const glazedSpanHalf = lobbyWidth / 2 - wingWidth; // 10.4m from center
  const portalHalf = entranceOpeningWidth / 2; // 4.8m from center
  const sideGlassWidth = glazedSpanHalf - portalHalf; // 5.6m each side
  const transomTopY = ceilingHeight - parapetHeight + 0.55; // 7.4m

  // Horizontal transom beam across the entire glass facade at portal top height
  const mainTransom = CreateBox(
    'entrance-main-transom',
    { width: glazedSpanHalf * 2, height: 0.26, depth: 0.34 },
    scene,
  );
  mainTransom.position = new Vector3(0, entranceOpeningHeight + 0.13, entranceZ);
  mainTransom.material = materials.darkBronze;
  register(mainTransom, true, true);

  // Upper horizontal mullion bar
  const upperTransom = CreateBox(
    'entrance-upper-transom',
    { width: glazedSpanHalf * 2, height: 0.14, depth: 0.24 },
    scene,
  );
  upperTransom.position = new Vector3(0, (entranceOpeningHeight + transomTopY) / 2 + 0.2, entranceZ);
  upperTransom.material = materials.darkBronze;
  register(upperTransom, false, true);

  // Portal jamb columns framing the main 8.8m open entrance doorway
  for (const side of [-1, 1] as const) {
    const portalJamb = CreateBox(
      `entrance-portal-jamb-${side < 0 ? 'west' : 'east'}`,
      { width: 0.36, height: transomTopY, depth: 0.5 },
      scene,
    );
    portalJamb.position = new Vector3(side * portalHalf, transomTopY / 2, entranceZ);
    portalJamb.material = materials.darkBronze;
    register(portalJamb, true, true);

    // Base sill beneath side curtain glass
    const baseSill = CreateBox(
      `entrance-side-sill-${side < 0 ? 'west' : 'east'}`,
      { width: sideGlassWidth, height: 0.28, depth: 0.36 },
      scene,
    );
    baseSill.position = new Vector3(side * (portalHalf + sideGlassWidth / 2), 0.14, entranceZ);
    baseSill.material = materials.darkBronze;
    register(baseSill, false, true);

    // Side full-height curtain glass sheet (single clean plane/thin box per side)
    const sideGlass = CreateBox(
      `entrance-side-glass-${side < 0 ? 'west' : 'east'}`,
      { width: sideGlassWidth - 0.12, height: transomTopY - 0.32, depth: 0.04 },
      scene,
    );
    sideGlass.position = new Vector3(
      side * (portalHalf + sideGlassWidth / 2),
      0.28 + (transomTopY - 0.32) / 2,
      entranceZ,
    );
    sideGlass.material = materials.facadeGlass;
    register(sideGlass, false, false);

    // Intermediate vertical mullions subdividing the 6m side glass into 3 crisp bays
    for (const bayRatio of [1 / 3, 2 / 3]) {
      const mullionX = side * (portalHalf + sideGlassWidth * bayRatio);
      const mullion = CreateBox(
        `entrance-mullion-${side < 0 ? 'w' : 'e'}-${Math.round(bayRatio * 10)}`,
        { width: 0.11, height: transomTopY, depth: 0.22 },
        scene,
      );
      mullion.position = new Vector3(mullionX, transomTopY / 2, entranceZ);
      mullion.material = materials.darkBronze;
      register(mullion, false, true);
    }
  }

  // Upper transom glazing directly above the central open portal
  const centerUpperGlassHeight = transomTopY - (entranceOpeningHeight + 0.26);
  const centerUpperGlass = CreateBox(
    'entrance-center-transom-glass',
    { width: entranceOpeningWidth - 0.2, height: centerUpperGlassHeight, depth: 0.04 },
    scene,
  );
  centerUpperGlass.position = new Vector3(
    0,
    entranceOpeningHeight + 0.26 + centerUpperGlassHeight / 2,
    entranceZ,
  );
  centerUpperGlass.material = materials.facadeGlass;
  register(centerUpperGlass, false, false);

  // Vertical mullions dividing upper transom glass above portal
  for (const offsetX of [-2.2, 0, 2.2]) {
    const upperMullion = CreateBox(
      `entrance-center-upper-mullion-${offsetX}`,
      { width: 0.11, height: centerUpperGlassHeight, depth: 0.22 },
      scene,
    );
    upperMullion.position = new Vector3(
      offsetX,
      entranceOpeningHeight + 0.26 + centerUpperGlassHeight / 2,
      entranceZ,
    );
    upperMullion.material = materials.darkBronze;
    register(upperMullion, false, true);
  }

  // 7. Partially open architectural glass sliding-door panels inside the portal (leaving a wide 5.2m central walk-through opening)
  const doorPanelWidth = 1.65;
  const doorPanelHeight = entranceOpeningHeight - 0.14;
  for (const side of [-1, 1] as const) {
    const doorCenterX = side * (portalHalf - doorPanelWidth / 2 - 0.18);
    const doorGlass = CreateBox(
      `entrance-sliding-door-glass-${side < 0 ? 'west' : 'east'}`,
      { width: doorPanelWidth, height: doorPanelHeight - 0.18, depth: 0.04 },
      scene,
    );
    doorGlass.position = new Vector3(doorCenterX, doorPanelHeight / 2 + 0.05, entranceZ + 0.12);
    doorGlass.material = materials.facadeGlass;
    register(doorGlass, false, false);

    // Bottom kick-rail & top rail of sliding door
    const bottomRail = CreateBox(
      `entrance-door-bottom-rail-${side < 0 ? 'west' : 'east'}`,
      { width: doorPanelWidth + 0.04, height: 0.16, depth: 0.08 },
      scene,
    );
    bottomRail.position = new Vector3(doorCenterX, 0.09, entranceZ + 0.12);
    bottomRail.material = materials.brushedSteel;
    register(bottomRail, false, true);

    const innerStile = CreateBox(
      `entrance-door-stile-${side < 0 ? 'west' : 'east'}`,
      { width: 0.07, height: doorPanelHeight, depth: 0.08 },
      scene,
    );
    innerStile.position = new Vector3(
      doorCenterX - side * (doorPanelWidth / 2),
      doorPanelHeight / 2,
      entranceZ + 0.12,
    );
    innerStile.material = materials.brushedSteel;
    register(innerStile, false, true);

    // Architectural stainless pull handle on each glass door
    const handle = CreateBox(
      `entrance-door-handle-${side < 0 ? 'west' : 'east'}`,
      { width: 0.04, height: 1.15, depth: 0.12 },
      scene,
    );
    handle.position = new Vector3(
      doorCenterX - side * (doorPanelWidth / 2 - 0.18),
      1.35,
      entranceZ + 0.12,
    );
    handle.material = materials.brushedSteel;
    register(handle, false, false);
  }

  return { root, meshes, shadowCasters };
}
