/**
 * Rezvok Mega Mall Exterior Architecture & Playable Arrival Forecourt (Phase R3).
 *
 * Architectural Direction:
 * Original contemporary Malaysian mega-mall destination (inspired in scale and
 * sunlit tropical-modernist atmosphere by large Malaysian retail landmarks —
 * zero copied floor plans, branding, or external assets).
 *
 * Non-destructive Integration:
 * Wraps cleanly around the preserved Phase 2.2/2.3 Main Entrance & Lobby
 * (`X ∈ [-13, +13], Z ∈ [-12, +14], Y ∈ [0, 9.6]`) without moving or modifying
 * any accepted Phase 2.2/2.3 meshes. Uses Babylon.js mesh instancing for
 * repeated facade sun-shading fins, granite bollards, and plaza lamp posts.
 */

import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder';
import { CreatePlane } from '@babylonjs/core/Meshes/Builders/planeBuilder';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import '@babylonjs/core/Meshes/instancedMesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import { MALL_LOBBY_SPEC } from '../config.ts';
import type { MallMaterialPalette } from '../materials.ts';
import { MEGA_MALL_EXTERIOR_SPEC } from './exteriorConfig.ts';

export interface MegaMallExteriorHandle {
  readonly root: TransformNode;
  readonly meshCount: number;
  readonly materialCount: number;
  readonly instancedCounts: Readonly<{
    readonly wingSunFins: number;
    readonly plazaBollards: number;
    readonly plazaLampPosts: number;
    readonly total: number;
  }>;
  dispose: () => void;
}

function createCrownSignTexture(scene: Scene): DynamicTexture {
  const width = 1024;
  const height = 256;
  const tex = new DynamicTexture('rezvok-crown-exterior-sign-tex', { width, height }, scene, true);
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D | null;

  if (ctx && typeof ctx.fillRect === 'function') {
    ctx.fillStyle = '#11151d';
    ctx.fillRect(0, 0, width, height);

    // Subtle brass architectural border frame
    ctx.strokeStyle = '#c8a66a';
    ctx.lineWidth = 6;
    ctx.strokeRect(16, 16, width - 32, height - 32);

    ctx.fillStyle = '#f8f5ee';
    ctx.font = '700 108px "Space Grotesk", "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('R E Z V O K', width / 2, height * 0.44);

    ctx.fillStyle = '#d3b277';
    ctx.font = '600 28px "Inter", sans-serif';
    ctx.fillText('MEGA SHOPPING MALL  ·  MAIN ENTRANCE', width / 2, height * 0.77);

    tex.anisotropicFilteringLevel = 4;
    tex.update();
  }
  return tex;
}

function createWayfindingPylonTexture(scene: Scene, sideLabel: string): DynamicTexture {
  const width = 512;
  const height = 1024;
  const tex = new DynamicTexture(`rezvok-pylon-tex-${sideLabel}`, { width, height }, scene, true);
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D | null;

  if (ctx && typeof ctx.fillRect === 'function') {
    ctx.fillStyle = '#141922';
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = '#b9975f';
    ctx.lineWidth = 8;
    ctx.strokeRect(20, 20, width - 40, height - 40);

    ctx.fillStyle = '#d4b073';
    ctx.fillRect(48, 86, width - 96, 4);

    ctx.fillStyle = '#f5f2ea';
    ctx.font = '700 54px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('REZVOK', width / 2, 168);

    ctx.fillStyle = '#b7c2d4';
    ctx.font = '600 24px "Inter", sans-serif';
    ctx.fillText('SHOPPING MALL', width / 2, 212);

    ctx.fillStyle = '#d4b073';
    ctx.fillRect(48, 250, width - 96, 3);

    ctx.textAlign = 'left';
    const rows: readonly [string, string][] = [
      ['L1', 'GRAND ARRIVAL & LOBBY'],
      ['L1', 'RECEPTION & CONCIERGE'],
      ['B1–L8', 'MEGA MALL MASTERPLAN'],
      ['PLAZA', 'PEDESTRIAN FORECOURT'],
    ];

    let y = 350;
    for (const [badge, label] of rows) {
      ctx.fillStyle = '#256c4f';
      ctx.fillRect(52, y - 30, 108, 44);
      ctx.fillStyle = '#f4f6fa';
      ctx.font = '700 22px "Inter", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(badge, 106, y);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#e8ecf2';
      ctx.font = '600 22px "Inter", sans-serif';
      ctx.fillText(label, 178, y);

      ctx.fillStyle = '#283244';
      ctx.fillRect(52, y + 36, width - 104, 2);
      y += 126;
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#9aa6bc';
    ctx.font = '500 20px "Inter", sans-serif';
    ctx.fillText('WELCOME TO REZVOK.COM', width / 2, 920);

    tex.anisotropicFilteringLevel = 4;
    tex.update();
  }
  return tex;
}

/**
 * Builds the Rezvok Mega Mall Exterior & Expanded Pedestrian Forecourt around
 * the preserved Phase 2.2/2.3 arrival lobby shell.
 */
export function buildMegaMallExterior(
  scene: Scene,
  materials: MallMaterialPalette,
  parent: TransformNode,
): MegaMallExteriorHandle {
  const root = new TransformNode('rezvok-megamall-exterior-root', scene);
  root.parent = parent;

  const meshes: AbstractMesh[] = [];
  const ownedMaterials: PBRMaterial[] = [];
  const ownedTextures: DynamicTexture[] = [];

  const register = (mesh: AbstractMesh, receiveShadows = true) => {
    mesh.parent = root;
    mesh.receiveShadows = receiveShadows;
    mesh.isPickable = false;
    meshes.push(mesh);
    return mesh;
  };

  const makeOwnedPbr = (
    name: string,
    albedo: Color3,
    roughness: number,
    metallic = 0,
    emissive?: Color3,
  ): PBRMaterial => {
    const mat = new PBRMaterial(name, scene);
    mat.albedoColor = albedo;
    mat.roughness = roughness;
    mat.metallic = metallic;
    if (emissive) {
      mat.emissiveColor = emissive;
    }
    ownedMaterials.push(mat);
    return mat;
  };

  // Dedicated exterior architectural material accents (all cleanly disposed with this module)
  const exteriorCurtainGlassMat = makeOwnedPbr(
    'ext-curtain-glass-mat',
    new Color3(0.24, 0.36, 0.48),
    0.16,
    0.26,
    new Color3(0.08, 0.13, 0.19),
  );
  const interiorWarmGlowGlassMat = makeOwnedPbr(
    'ext-warm-gallery-glass-mat',
    new Color3(0.76, 0.72, 0.64),
    0.24,
    0.14,
    new Color3(0.24, 0.2, 0.14),
  );
  const architecturalStoneMat = makeOwnedPbr(
    'ext-limestone-cladding-mat',
    new Color3(0.86, 0.83, 0.77),
    0.72,
    0.02,
  );
  const charcoalPanelMat = makeOwnedPbr(
    'ext-charcoal-spandrel-mat',
    new Color3(0.16, 0.19, 0.24),
    0.48,
    0.22,
  );
  const champagneBrassMat = makeOwnedPbr(
    'ext-champagne-brass-mat',
    new Color3(0.76, 0.62, 0.4),
    0.34,
    0.28,
  );
  const asphaltRoadMat = makeOwnedPbr(
    'ext-boulevard-asphalt-mat',
    new Color3(0.22, 0.24, 0.27),
    0.9,
  );
  const roadStripeMat = makeOwnedPbr(
    'ext-road-stripe-mat',
    new Color3(0.84, 0.82, 0.75),
    0.8,
  );
  const lawnMat = makeOwnedPbr(
    'ext-tropical-lawn-mat',
    new Color3(0.25, 0.39, 0.23),
    0.92,
  );
  const lampGlowMat = makeOwnedPbr(
    'ext-lamp-glow-mat',
    new Color3(1.0, 0.94, 0.82),
    0.18,
    0,
    new Color3(0.98, 0.86, 0.64),
  );

  // Crown & wayfinding signage textures
  const crownTex = createCrownSignTexture(scene);
  const pylonTex = createWayfindingPylonTexture(scene, 'main');
  ownedTextures.push(crownTex, pylonTex);

  const crownSignMat = makeOwnedPbr('ext-crown-sign-mat', new Color3(1, 1, 1), 0.35, 0, new Color3(0.75, 0.75, 0.75));
  crownSignMat.albedoTexture = crownTex;
  crownSignMat.emissiveTexture = crownTex;

  const pylonFaceMat = makeOwnedPbr('ext-pylon-face-mat', new Color3(1, 1, 1), 0.36, 0, new Color3(0.45, 0.45, 0.45));
  pylonFaceMat.albedoTexture = pylonTex;
  pylonFaceMat.emissiveTexture = pylonTex;

  const {
    facadeTotalWidthX,
    wingMassingDepthZ,
    wingHeightY,
    atriumCrownTopY,
    atriumCrownWidthX,
    facadePlaneZ,
    playablePlaza,
  } = MEGA_MALL_EXTERIOR_SPEC;

  const lobbyHalfW = MALL_LOBBY_SPEC.lobbyWidth / 2; // 13.0m
  const lobbyCeilY = MALL_LOBBY_SPEC.ceilingHeight; // 9.6m

  // =========================================================================
  // 1. EXPANDED GROUND HORIZON, BOULEVARD & PLAYABLE ARRIVAL FORECOURT PLAZA
  // =========================================================================
  const outerHorizon = CreateGround(
    'ext-megamall-horizon-ground',
    { width: 340, height: 280, subdivisions: 2 },
    scene,
  );
  outerHorizon.position = new Vector3(0, -0.14, -22);
  outerHorizon.material = materials.exteriorGround;
  register(outerHorizon, false);

  // Expanded playable pedestrian forecourt slab (Z = -40..-12, X = -38..+38)
  // Top face sits at Y = -0.025 (just beneath preserved Phase 2.2 forecourt at Y = -0.01 to avoid Z-fighting)
  const extendedPlaza = CreateBox(
    'ext-arrival-forecourt-deck',
    { width: 78, height: 0.12, depth: 30 },
    scene,
  );
  extendedPlaza.position = new Vector3(0, -0.085, -27.2);
  extendedPlaza.material = materials.forecourtGranite;
  register(extendedPlaza, true);

  // Central travertine promenade runner leading players directly from spawn to entrance
  const arrivalPromenade = CreateBox(
    'ext-arrival-promenade-runner',
    { width: 11.4, height: 0.02, depth: 27.6 },
    scene,
  );
  arrivalPromenade.position = new Vector3(0, -0.002, -26.2);
  arrivalPromenade.material = materials.lobbyInlayStone;
  register(arrivalPromenade, true);

  // Brass inlay guide lines framing the grand arrival axis
  for (const side of [-1, 1] as const) {
    const axisStrip = CreateBox(
      `ext-promenade-brass-strip-${side < 0 ? 'west' : 'east'}`,
      { width: 0.14, height: 0.024, depth: 27.2 },
      scene,
    );
    axisStrip.position = new Vector3(side * 5.75, 0.0, -26.2);
    axisStrip.material = champagneBrassMat;
    register(axisStrip, false);
  }

  // Drop-off porte-cochere roadway & boulevard beyond the south bollards (Z = -41..-56)
  const arrivalBoulevard = CreateBox(
    'ext-arrival-boulevard-road',
    { width: 170, height: 0.08, depth: 15 },
    scene,
  );
  arrivalBoulevard.position = new Vector3(0, -0.1, -48.5);
  arrivalBoulevard.material = asphaltRoadMat;
  register(arrivalBoulevard, false);

  // Subtle dashed lane divider markings along the drop-off boulevard
  for (let x = -64; x <= 64; x += 12) {
    const dash = CreateBox(`ext-road-dash-${x}`, { width: 4.5, height: 0.015, depth: 0.24 }, scene);
    dash.position = new Vector3(x, -0.052, -48.5);
    dash.material = roadStripeMat;
    register(dash, false);
  }

  // Landscaped tropical lawn verge south of the drop-off boulevard
  const southLawn = CreateBox('ext-south-tropical-verge', { width: 170, height: 0.14, depth: 12 }, scene);
  southLawn.position = new Vector3(0, -0.06, -61.8);
  southLawn.material = lawnMat;
  register(southLawn, false);

  // Low granite perimeter curbs cleanly framing the west/east/south edges of the playable plaza
  const southCurb = CreateBox('ext-plaza-curb-south', { width: 78, height: 0.18, depth: 0.55 }, scene);
  southCurb.position = new Vector3(0, 0.01, playablePlaza.minZ - 0.45);
  southCurb.material = architecturalStoneMat;
  register(southCurb, true);

  for (const side of [-1, 1] as const) {
    const sideCurb = CreateBox(
      `ext-plaza-curb-${side < 0 ? 'west' : 'east'}`,
      { width: 0.55, height: 0.22, depth: 29.4 },
      scene,
    );
    sideCurb.position = new Vector3(side * (playablePlaza.maxX + 0.45), 0.03, -26.5);
    sideCurb.material = architecturalStoneMat;
    register(sideCurb, true);
  }

  // =========================================================================
  // 2. MONUMENTAL CENTRAL GRAND ATRIUM CROWN (RISES ABOVE PRESERVED LOBBY)
  // =========================================================================
  const crownBaseY = lobbyCeilY + 0.68; // Sits cleanly above Phase 2.2 crown trim (Y = 10.28m)
  const crownHeight = atriumCrownTopY - crownBaseY; // ~24.9m soaring glazed atrium lantern

  // Recessed glazed central atrium curtain wall rising directly above the entrance
  const crownGlazing = CreateBox(
    'ext-atrium-crown-glazing',
    { width: atriumCrownWidthX - 4.4, height: crownHeight - 2.4, depth: 1.4 },
    scene,
  );
  crownGlazing.position = new Vector3(0, crownBaseY + (crownHeight - 2.4) / 2, facadePlaneZ + 0.45);
  crownGlazing.material = exteriorCurtainGlassMat;
  register(crownGlazing, false);

  // Warm interior architectural glow backing strips suggesting multi-floor sunlit atrium floors behind the glass
  const crownFloorBandsY = [12.8, 17.6, 22.4, 27.2, 31.4];
  for (let i = 0; i < crownFloorBandsY.length; i += 1) {
    const bandY = crownFloorBandsY[i] ?? 14;
    const spandrel = CreateBox(
      `ext-atrium-spandrel-beam-${i}`,
      { width: atriumCrownWidthX - 3.6, height: 0.72, depth: 1.85 },
      scene,
    );
    spandrel.position = new Vector3(0, bandY, facadePlaneZ + 0.1);
    spandrel.material = charcoalPanelMat;
    register(spandrel, false);

    // Subtle warm multi-floor interior cove glow strip above each spandrel
    const coveGlow = CreateBox(
      `ext-atrium-level-glow-${i}`,
      { width: atriumCrownWidthX - 5.2, height: 0.22, depth: 0.24 },
      scene,
    );
    coveGlow.position = new Vector3(0, bandY + 0.46, facadePlaneZ - 0.72);
    coveGlow.material = materials.warmLightStrip;
    register(coveGlow, false);
  }

  // Vertical bronze architectural mullions spanning the central atrium glass crown
  for (const x of [-11.5, -5.8, 0, 5.8, 11.5]) {
    const mullion = CreateBox(
      `ext-atrium-crown-mullion-${x}`,
      { width: 0.34, height: crownHeight - 1.6, depth: 1.6 },
      scene,
    );
    mullion.position = new Vector3(x, crownBaseY + (crownHeight - 1.6) / 2, facadePlaneZ + 0.05);
    mullion.material = materials.darkBronze;
    register(mullion, false);
  }

  // Sculpted travertine stone vertical portal mega-piers framing the central atrium crown
  for (const side of [-1, 1] as const) {
    const towerPier = CreateBox(
      `ext-atrium-portal-pier-${side < 0 ? 'west' : 'east'}`,
      { width: 3.4, height: atriumCrownTopY, depth: 4.4 },
      scene,
    );
    towerPier.position = new Vector3(side * (atriumCrownWidthX / 2 - 1.2), atriumCrownTopY / 2, facadePlaneZ + 1.2);
    towerPier.material = architecturalStoneMat;
    register(towerPier, false);

    // Vertical illuminated warm architectural accent channel on each central mega-pier
    const pierGlow = CreateBox(
      `ext-atrium-pier-light-${side < 0 ? 'west' : 'east'}`,
      { width: 0.22, height: atriumCrownTopY - 3.6, depth: 0.22 },
      scene,
    );
    pierGlow.position = new Vector3(
      side * (atriumCrownWidthX / 2 - 2.35),
      atriumCrownTopY / 2 + 0.5,
      facadePlaneZ - 1.02,
    );
    pierGlow.material = materials.warmLightStrip;
    register(pierGlow, false);
  }

  // Monumental cantilevered tropical-modernist atrium roof overhang & warm oak soffit
  const atriumOverhang = CreateBox(
    'ext-atrium-roof-cantilever',
    { width: atriumCrownWidthX + 9.5, height: 1.45, depth: 11.5 },
    scene,
  );
  atriumOverhang.position = new Vector3(0, atriumCrownTopY + 0.65, facadePlaneZ - 1.6);
  atriumOverhang.material = charcoalPanelMat;
  register(atriumOverhang, false);

  const atriumSoffit = CreateBox(
    'ext-atrium-roof-soffit-oak',
    { width: atriumCrownWidthX + 7.4, height: 0.14, depth: 9.8 },
    scene,
  );
  atriumSoffit.position = new Vector3(0, atriumCrownTopY - 0.12, facadePlaneZ - 1.6);
  atriumSoffit.material = materials.warmOak;
  register(atriumSoffit, false);

  const atriumRoofBrassTrim = CreateBox(
    'ext-atrium-roof-brass-fascia',
    { width: atriumCrownWidthX + 9.7, height: 0.28, depth: 0.24 },
    scene,
  );
  atriumRoofBrassTrim.position = new Vector3(0, atriumCrownTopY + 0.1, facadePlaneZ - 7.36);
  atriumRoofBrassTrim.material = champagneBrassMat;
  register(atriumRoofBrassTrim, false);

  // Hollow exterior roof parapet rim above the lobby ceiling (keeps interior Grand Atrium Z > +14 open and sunlit!)
  const atriumUpperRoofBlock = CreateBox(
    'ext-atrium-upper-massing',
    { width: atriumCrownWidthX - 1.2, height: 1.4, depth: 26.0 },
    scene,
  );
  atriumUpperRoofBlock.position = new Vector3(
    0,
    atriumCrownTopY - 0.5,
    facadePlaneZ + 13.0,
  );
  atriumUpperRoofBlock.material = architecturalStoneMat;
  register(atriumUpperRoofBlock, false);

  // Soaring high-altitude REZVOK architectural crown signage monolith facing the arrival boulevard
  const crownSignHousing = CreateBox(
    'ext-crown-sign-housing',
    { width: 22.4, height: 5.2, depth: 0.85 },
    scene,
  );
  crownSignHousing.position = new Vector3(0, atriumCrownTopY - 3.6, facadePlaneZ - 1.15);
  crownSignHousing.material = charcoalPanelMat;
  register(crownSignHousing, false);

  const crownSignPlane = CreatePlane(
    'ext-crown-sign-face',
    { width: 21.6, height: 4.6 },
    scene,
  );
  crownSignPlane.position = new Vector3(0, atriumCrownTopY - 3.6, facadePlaneZ - 1.6);
  crownSignPlane.material = crownSignMat;
  register(crownSignPlane, false);

  // =========================================================================
  // 3. SWEEPING WEST & EAST MULTI-STOREY RETAIL WINGS (INTEGRATED MEGA MALL)
  // =========================================================================
  const wingWidthX = (facadeTotalWidthX - atriumCrownWidthX) / 2 + 2.0; // ~63m per wing!
  const wingInnerEdgeX = atriumCrownWidthX / 2 - 1.4; // Connects seamlessly into central mega-piers

  // Shared template for instanced vertical bronze sun-shading architectural louvers
  const finTemplate = CreateBox(
    'ext-wing-sun-fin-template',
    { width: 0.22, height: wingHeightY - 8.2, depth: 0.85 },
    scene,
  );
  finTemplate.material = champagneBrassMat;
  finTemplate.isVisible = false;
  finTemplate.parent = root;

  let wingSunFinsCount = 0;

  for (const side of [-1, 1] as const) {
    const sideName = side < 0 ? 'west' : 'east';
    const wingCenterX = side * (wingInnerEdgeX + wingWidthX / 2);

    // Hollow exterior south facade stone backing slab (does NOT fill interior Retail Wings Z >= +14)
    const wingCore = CreateBox(
      `ext-wing-massing-${sideName}`,
      { width: wingWidthX, height: wingHeightY, depth: 1.4 },
      scene,
    );
    wingCore.position = new Vector3(wingCenterX, wingHeightY / 2, facadePlaneZ + 1.15);
    wingCore.material = architecturalStoneMat;
    register(wingCore, false);

    // Outer exterior flanking side wall enclosing the mega-mall silhouette cleanly outside playable wings
    const wingSideWall = CreateBox(
      `ext-wing-outer-flank-${sideName}`,
      { width: 1.4, height: wingHeightY, depth: wingMassingDepthZ },
      scene,
    );
    wingSideWall.position = new Vector3(
      side * (wingInnerEdgeX + wingWidthX - 0.7),
      wingHeightY / 2,
      facadePlaneZ + wingMassingDepthZ / 2 + 0.6,
    );
    wingSideWall.material = architecturalStoneMat;
    register(wingSideWall, false);

    // Ground-level double-height dark bronze retail plinth arcade (Y = 0..6.4m)
    const groundArcadeGlazing = CreateBox(
      `ext-wing-ground-showcase-${sideName}`,
      { width: wingWidthX - 4.0, height: 5.6, depth: 0.45 },
      scene,
    );
    groundArcadeGlazing.position = new Vector3(wingCenterX, 3.0, facadePlaneZ + 0.48);
    groundArcadeGlazing.material = interiorWarmGlowGlassMat;
    register(groundArcadeGlazing, false);

    // Cantilevered pedestrian walkway colonnade overhang running along both wings
    const wingCanopy = CreateBox(
      `ext-wing-walkway-canopy-${sideName}`,
      { width: wingWidthX - 1.2, height: 0.48, depth: 3.4 },
      scene,
    );
    wingCanopy.position = new Vector3(wingCenterX, 6.2, facadePlaneZ - 1.15);
    wingCanopy.material = charcoalPanelMat;
    register(wingCanopy, false);

    const wingCanopyLight = CreateBox(
      `ext-wing-canopy-light-${sideName}`,
      { width: wingWidthX - 4.4, height: 0.08, depth: 0.22 },
      scene,
    );
    wingCanopyLight.position = new Vector3(wingCenterX, 5.93, facadePlaneZ - 1.9);
    wingCanopyLight.material = materials.warmLightStrip;
    register(wingCanopyLight, false);

    // Upper multi-storey showcase ribbon glazing (expresses L2–L7 scale without fabricating empty floor slabs)
    const upperBandElevations = [10.4, 15.6, 20.8];
    for (let lvl = 0; lvl < upperBandElevations.length; lvl += 1) {
      const y = upperBandElevations[lvl] ?? 10.4;
      const ribbonGlass = CreateBox(
        `ext-wing-ribbon-glass-${sideName}-${lvl}`,
        { width: wingWidthX - 5.2, height: 3.3, depth: 0.35 },
        scene,
      );
      ribbonGlass.position = new Vector3(wingCenterX, y, facadePlaneZ + 0.46);
      ribbonGlass.material = exteriorCurtainGlassMat;
      register(ribbonGlass, false);

      const spandrelBand = CreateBox(
        `ext-wing-spandrel-${sideName}-${lvl}`,
        { width: wingWidthX + 0.4, height: 1.5, depth: 1.35 },
        scene,
      );
      spandrelBand.position = new Vector3(wingCenterX, y + 2.45, facadePlaneZ + 0.15);
      spandrelBand.material = charcoalPanelMat;
      register(spandrelBand, false);
    }

    // Stepped cantilevered roof parapet & warm nighttime architectural accent cove along each wing
    const wingParapet = CreateBox(
      `ext-wing-parapet-crown-${sideName}`,
      { width: wingWidthX + 1.8, height: 1.35, depth: 5.2 },
      scene,
    );
    wingParapet.position = new Vector3(wingCenterX, wingHeightY + 0.5, facadePlaneZ - 0.6);
    wingParapet.material = charcoalPanelMat;
    register(wingParapet, false);

    const wingCrownGlow = CreateBox(
      `ext-wing-crown-glow-${sideName}`,
      { width: wingWidthX - 2.0, height: 0.22, depth: 0.2 },
      scene,
    );
    wingCrownGlow.position = new Vector3(wingCenterX, wingHeightY - 0.25, facadePlaneZ - 3.15);
    wingCrownGlow.material = materials.warmLightStrip;
    register(wingCrownGlow, false);

    // Outer sculptural stone wing-end corner tower pier
    const outerCornerX = side * (wingInnerEdgeX + wingWidthX - 2.2);
    const outerTower = CreateBox(
      `ext-wing-corner-tower-${sideName}`,
      { width: 5.4, height: wingHeightY + 2.8, depth: 7.4 },
      scene,
    );
    outerTower.position = new Vector3(outerCornerX, (wingHeightY + 2.8) / 2, facadePlaneZ + 1.6);
    outerTower.material = architecturalStoneMat;
    register(outerTower, false);

    // Instanced vertical tropical sun-shading architectural louvers across the wing facade
    const finCount = MEGA_MALL_EXTERIOR_SPEC.instancingCounts.wingSunFinsPerSide;
    const finStart = wingInnerEdgeX + 3.8;
    const finEnd = wingInnerEdgeX + wingWidthX - 6.8;
    const finStep = (finEnd - finStart) / Math.max(1, finCount - 1);
    for (let f = 0; f < finCount; f += 1) {
      const inst = finTemplate.createInstance(`ext-sun-fin-${sideName}-${f}`);
      inst.position = new Vector3(
        side * (finStart + f * finStep),
        7.6 + (wingHeightY - 8.2) / 2,
        facadePlaneZ - 0.35,
      );
      inst.parent = root;
      inst.isPickable = false;
      meshes.push(inst);
      wingSunFinsCount += 1;
    }

    // Bridge-wall filler closing any seam between Phase 2.2 lobby wing pier (X = ±13) and central mega-pier (X = ±15.8)
    const seamConnector = CreateBox(
      `ext-lobby-wing-connector-${sideName}`,
      { width: 3.4, height: lobbyCeilY + 1.0, depth: 2.2 },
      scene,
    );
    seamConnector.position = new Vector3(side * (lobbyHalfW + 1.5), (lobbyCeilY + 1.0) / 2, facadePlaneZ + 0.4);
    seamConnector.material = architecturalStoneMat;
    register(seamConnector, false);
  }

  // =========================================================================
  // 4. TROPICAL LANDSCAPING PLANTERS, PLAZA BENCHES & WAYFINDING PYLONS
  // =========================================================================
  for (const p of MEGA_MALL_EXTERIOR_SPEC.planters) {
    const vessel = CreateBox(
      `${p.id}-vessel`,
      { width: p.widthX, height: p.height, depth: p.depthZ },
      scene,
    );
    vessel.position = new Vector3(p.centerX, p.height / 2, p.centerZ);
    vessel.material = architecturalStoneMat;
    register(vessel, true);

    const rim = CreateBox(
      `${p.id}-rim`,
      { width: p.widthX + 0.14, height: 0.08, depth: p.depthZ + 0.14 },
      scene,
    );
    rim.position = new Vector3(p.centerX, p.height + 0.04, p.centerZ);
    rim.material = materials.darkBronze;
    register(rim, true);

    const soil = CreateBox(
      `${p.id}-soil`,
      { width: p.widthX - 0.28, height: 0.08, depth: p.depthZ - 0.28 },
      scene,
    );
    soil.position = new Vector3(p.centerX, p.height - 0.04, p.centerZ);
    soil.material = materials.planterSoil;
    register(soil, false);

    // Subtle warm uplight base bar along planter edge
    const planterGlow = CreateBox(
      `${p.id}-uplight`,
      { width: p.widthX - 0.4, height: 0.05, depth: 0.06 },
      scene,
    );
    planterGlow.position = new Vector3(p.centerX, 0.1, p.centerZ - p.depthZ / 2 - 0.02);
    planterGlow.material = materials.warmLightStrip;
    register(planterGlow, false);

    if (p.hasTree) {
      // Sculpted Malaysian tropical rain-tree / ornamental palm cluster (2–3 layered canopies)
      const trunkH = 3.4;
      const trunk = CreateCylinder(
        `${p.id}-trunk`,
        { height: trunkH, diameterTop: 0.2, diameterBottom: 0.34, tessellation: 8 },
        scene,
      );
      trunk.position = new Vector3(p.centerX, p.height + trunkH / 2 - 0.05, p.centerZ);
      trunk.material = materials.flutedWalnut;
      register(trunk, false);

      const canopyOffsets = [
        { dx: 0, dy: trunkH + 0.35, dz: 0, w: 3.1, h: 1.1, dark: true },
        { dx: -0.75, dy: trunkH - 0.1, dz: 0.45, w: 2.1, h: 0.85, dark: false },
        { dx: 0.8, dy: trunkH + 0.05, dz: -0.35, w: 2.0, h: 0.85, dark: false },
      ];
      for (let c = 0; c < canopyOffsets.length; c += 1) {
        const co = canopyOffsets[c];
        if (!co) continue;
        const crown = CreateSphere(
          `${p.id}-canopy-${c}`,
          { diameterX: co.w, diameterY: co.h, diameterZ: co.w * 0.92, segments: 7 },
          scene,
        );
        crown.position = new Vector3(p.centerX + co.dx, p.height + co.dy, p.centerZ + co.dz);
        crown.material = co.dark ? materials.foliageDark : materials.foliageLight;
        register(crown, false);
      }
    }
  }

  // Plaza architectural timber & granite seating benches
  for (const b of MEGA_MALL_EXTERIOR_SPEC.benches) {
    const base = CreateBox(
      `${b.id}-base`,
      { width: b.widthX * 0.78, height: 0.36, depth: b.depthZ * 0.84 },
      scene,
    );
    base.position = new Vector3(b.centerX, 0.18, b.centerZ);
    base.material = architecturalStoneMat;
    register(base, true);

    const seat = CreateBox(
      `${b.id}-seat`,
      { width: b.widthX, height: 0.09, depth: b.depthZ },
      scene,
    );
    seat.position = new Vector3(b.centerX, 0.41, b.centerZ);
    seat.material = materials.warmOak;
    register(seat, true);
  }

  // Exterior architectural wayfinding pylons
  for (const pylon of MEGA_MALL_EXTERIOR_SPEC.wayfindingPylons) {
    const body = CreateBox(
      `${pylon.id}-body`,
      { width: pylon.widthX, height: pylon.height, depth: pylon.depthZ },
      scene,
    );
    body.position = new Vector3(pylon.centerX, pylon.height / 2, pylon.centerZ);
    body.material = charcoalPanelMat;
    register(body, true);

    const frontFace = CreatePlane(
      `${pylon.id}-front`,
      { width: pylon.widthX - 0.16, height: pylon.height - 0.36 },
      scene,
    );
    frontFace.position = new Vector3(pylon.centerX, pylon.height / 2, pylon.centerZ - pylon.depthZ / 2 - 0.015);
    frontFace.material = pylonFaceMat;
    register(frontFace, false);
  }

  // =========================================================================
  // 5. INSTANCED PERIMETER GRANITE BOLLARDS & ARCHITECTURAL PLAZA LAMP POSTS
  // =========================================================================
  const bollardTemplate = CreateCylinder(
    'ext-plaza-bollard-template',
    { height: 0.88, diameterTop: 0.24, diameterBottom: 0.28, tessellation: 10 },
    scene,
  );
  bollardTemplate.material = charcoalPanelMat;
  bollardTemplate.isVisible = false;
  bollardTemplate.parent = root;

  const bollardCount = MEGA_MALL_EXTERIOR_SPEC.instancingCounts.plazaBollards;
  const bollardSpanStart = -34.5;
  const bollardSpanEnd = 34.5;
  const bollardStep = (bollardSpanEnd - bollardSpanStart) / Math.max(1, bollardCount - 1);
  let plazaBollardsCount = 0;

  for (let i = 0; i < bollardCount; i += 1) {
    const inst = bollardTemplate.createInstance(`ext-bollard-${i}`);
    inst.position = new Vector3(
      bollardSpanStart + i * bollardStep,
      0.44,
      playablePlaza.minZ - 0.35,
    );
    inst.parent = root;
    inst.isPickable = false;
    meshes.push(inst);
    plazaBollardsCount += 1;
  }

  // Architectural exterior lamp posts along the forecourt & promenade
  const lampPoleTemplate = CreateCylinder(
    'ext-lamp-pole-template',
    { height: 5.4, diameterTop: 0.12, diameterBottom: 0.18, tessellation: 8 },
    scene,
  );
  lampPoleTemplate.material = charcoalPanelMat;
  lampPoleTemplate.isVisible = false;
  lampPoleTemplate.parent = root;

  const lampHeadTemplate = CreateBox(
    'ext-lamp-head-template',
    { width: 0.42, height: 0.65, depth: 0.42 },
    scene,
  );
  lampHeadTemplate.material = lampGlowMat;
  lampHeadTemplate.isVisible = false;
  lampHeadTemplate.parent = root;

  const lampPositions: readonly { readonly x: number; readonly z: number }[] = [
    { x: -6.4, z: -18.5 },
    { x: 6.4, z: -18.5 },
    { x: -6.4, z: -28.5 },
    { x: 6.4, z: -28.5 },
    { x: -6.4, z: -37.5 },
    { x: 6.4, z: -37.5 },
    { x: -22.5, z: -25.5 },
    { x: 22.5, z: -25.5 },
    { x: -34.0, z: -25.5 },
    { x: 34.0, z: -25.5 },
  ];

  let plazaLampPostsCount = 0;
  for (let i = 0; i < lampPositions.length; i += 1) {
    const lp = lampPositions[i];
    if (!lp) continue;

    const poleInst = lampPoleTemplate.createInstance(`ext-lamp-pole-${i}`);
    poleInst.position = new Vector3(lp.x, 2.7, lp.z);
    poleInst.parent = root;
    poleInst.isPickable = false;
    meshes.push(poleInst);

    const headInst = lampHeadTemplate.createInstance(`ext-lamp-head-${i}`);
    headInst.position = new Vector3(lp.x, 5.55, lp.z);
    headInst.parent = root;
    headInst.isPickable = false;
    meshes.push(headInst);
    plazaLampPostsCount += 1;
  }

  let disposed = false;
  const dispose = () => {
    if (disposed) {
      return;
    }
    disposed = true;
    for (const tex of ownedTextures) {
      tex.dispose();
    }
    for (const mat of ownedMaterials) {
      mat.dispose();
    }
    root.dispose(false, false);
  };

  return {
    root,
    meshCount: meshes.length,
    materialCount: ownedMaterials.length,
    instancedCounts: {
      wingSunFins: wingSunFinsCount,
      plazaBollards: plazaBollardsCount,
      plazaLampPosts: plazaLampPostsCount * 2, // pole + luminaire head instances
      total: wingSunFinsCount + plazaBollardsCount + plazaLampPostsCount * 2,
    },
    dispose,
  };
}
