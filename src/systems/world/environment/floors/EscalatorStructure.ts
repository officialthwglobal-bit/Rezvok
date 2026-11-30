import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import '@babylonjs/core/Meshes/instancedMesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import type { MallSectionResult } from '../MallEntrance.ts';
import type { MallMaterialPalette } from '../materials.ts';
import {
  PROVISIONAL_ESCALATOR_CONFIG,
  type EscalatorBankConfig,
} from './FloorConfig.ts';

/**
 * Builds the static paired architectural escalator installation connecting the
 * Ground Lobby (y = 0) to the Representative Upper Floor (y = 4.8m).
 *
 * Uses Babylon.js mesh instancing for repeated metallic step treads to minimize
 * geometry duplication and draw overhead. Strictly static in Phase 2.3
 * (no moving steps, animation, or player transport).
 */
export function buildEscalatorStructure(
  scene: Scene,
  materials: MallMaterialPalette,
  parent: TransformNode,
  config: EscalatorBankConfig = PROVISIONAL_ESCALATOR_CONFIG,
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

  const registerInstance = (instance: AbstractMesh) => {
    instance.parent = root;
    meshes.push(instance);
    return instance;
  };

  const rise = config.toElevationY - config.fromElevationY;
  const run = config.inclineEndX - config.inclineStartX;
  const slopeRad = Math.atan2(rise, run);
  const inclineLength = Math.hypot(run, rise);
  const midInclineX = (config.inclineStartX + config.inclineEndX) / 2;
  const midInclineY = (config.fromElevationY + config.toElevationY) / 2;

  const stepRise = rise / config.stepCount;
  const stepRun = run / config.stepCount;
  const treadWidthZ = config.unitWidth - 0.16;

  // Shared step tread prototype mesh (instanced across all steps of both paired units)
  const stepTemplate = CreateBox(
    `${config.id}-step-template`,
    { width: stepRun + 0.04, height: Math.max(0.08, stepRise * 0.68), depth: treadWidthZ },
    scene,
  );
  stepTemplate.material = materials.brushedSteel;
  stepTemplate.receiveShadows = true;
  stepTemplate.isVisible = false;
  stepTemplate.parent = root;

  // Shared step riser accent prototype (dark bronze vertical step riser contrast)
  const riserTemplate = CreateBox(
    `${config.id}-riser-template`,
    { width: 0.03, height: stepRise, depth: treadWidthZ - 0.02 },
    scene,
  );
  riserTemplate.material = materials.darkBronze;
  riserTemplate.receiveShadows = true;
  riserTemplate.isVisible = false;
  riserTemplate.parent = root;

  const minZ = Math.min(...config.units.map((u) => u.centerZ));
  const maxZ = Math.max(...config.units.map((u) => u.centerZ));
  const bankCenterZ = (minZ + maxZ) / 2;
  const bankTotalWidthZ = maxZ - minZ + config.unitWidth + 0.24;

  // 1. Ground-level bottom landing steel comb-plate & grounded plinth
  const bottomLandingCenterX = config.inclineStartX - config.landingLength / 2;
  const bottomLanding = CreateBox(
    `${config.id}-bottom-landing`,
    { width: config.landingLength + 0.24, height: 0.08, depth: bankTotalWidthZ },
    scene,
  );
  bottomLanding.position = new Vector3(bottomLandingCenterX, config.fromElevationY + 0.04, bankCenterZ);
  bottomLanding.material = materials.brushedSteel;
  register(bottomLanding, false, true);

  // Subtle floor contact shadow beneath lower landing
  const bottomShadow = CreateBox(
    `${config.id}-bottom-shadow`,
    { width: config.landingLength + 0.6, height: 0.008, depth: bankTotalWidthZ + 0.35 },
    scene,
  );
  bottomShadow.position = new Vector3(bottomLandingCenterX, config.fromElevationY + 0.011, bankCenterZ);
  bottomShadow.material = materials.contactShadow;
  register(bottomShadow, false, false);

  // 2. Upper-level landing comb-plate flush with Representative Upper Floor (y = 4.8m)
  const upperLandingCenterX = config.inclineEndX + config.landingLength / 2;
  const upperLanding = CreateBox(
    `${config.id}-upper-landing`,
    { width: config.landingLength + 0.4, height: 0.42, depth: bankTotalWidthZ },
    scene,
  );
  upperLanding.position = new Vector3(
    upperLandingCenterX,
    config.toElevationY - 0.21,
    bankCenterZ,
  );
  upperLanding.material = materials.darkBronze;
  register(upperLanding, true, true);

  const upperCombPlate = CreateBox(
    `${config.id}-upper-comb-plate`,
    { width: config.landingLength + 0.16, height: 0.025, depth: bankTotalWidthZ - 0.16 },
    scene,
  );
  upperCombPlate.position = new Vector3(
    upperLandingCenterX,
    config.toElevationY + 0.012,
    bankCenterZ,
  );
  upperCombPlate.material = materials.brushedSteel;
  register(upperCombPlate, false, true);

  // Architectural support pier anchoring the upper escalator structural truss cleanly to the floor
  const supportPierX = config.inclineEndX - 0.45;
  const supportPierH = config.toElevationY - config.trussDepth - 0.15;
  const supportPier = CreateBox(
    `${config.id}-structural-support-pier`,
    { width: 0.48, height: supportPierH, depth: bankTotalWidthZ - 0.6 },
    scene,
  );
  supportPier.position = new Vector3(supportPierX, supportPierH / 2, bankCenterZ);
  supportPier.material = materials.travertineWall;
  register(supportPier, true, true);

  const supportPlinth = CreateBox(
    `${config.id}-structural-support-plinth`,
    { width: 0.62, height: 0.26, depth: bankTotalWidthZ - 0.44 },
    scene,
  );
  supportPlinth.position = new Vector3(supportPierX, 0.13, bankCenterZ);
  supportPlinth.material = materials.darkBronze;
  register(supportPlinth, false, true);

  // 3. Paired inclined structural box truss + warm under-truss architectural LED accent strip
  const trussOffsetNormal = config.trussDepth / 2 + 0.14;
  const trussCenterX = midInclineX + Math.sin(slopeRad) * trussOffsetNormal;
  const trussCenterY = midInclineY - Math.cos(slopeRad) * trussOffsetNormal;

  const mainTruss = CreateBox(
    `${config.id}-inclined-truss`,
    { width: inclineLength + 0.75, height: config.trussDepth, depth: bankTotalWidthZ - 0.06 },
    scene,
  );
  mainTruss.position = new Vector3(trussCenterX, trussCenterY, bankCenterZ);
  mainTruss.rotation.z = slopeRad;
  mainTruss.material = materials.darkBronze;
  register(mainTruss, true, true);

  // Brushed aluminum/steel side cladding panels on outer truss flanks
  for (const side of [-1, 1] as const) {
    const flankCladding = CreateBox(
      `${config.id}-truss-cladding-${side < 0 ? 'south' : 'north'}`,
      { width: inclineLength + 0.65, height: config.trussDepth - 0.1, depth: 0.05 },
      scene,
    );
    flankCladding.position = new Vector3(
      trussCenterX,
      trussCenterY,
      bankCenterZ + side * ((bankTotalWidthZ - 0.06) / 2 + 0.02),
    );
    flankCladding.rotation.z = slopeRad;
    flankCladding.material = materials.brushedSteel;
    register(flankCladding, false, true);
  }

  // Subtle warm linear architectural light strip along the underside of the escalator truss
  const underLightOffset = config.trussDepth + 0.16;
  const underTrussLight = CreateBox(
    `${config.id}-under-truss-light`,
    { width: inclineLength - 0.3, height: 0.04, depth: 0.16 },
    scene,
  );
  underTrussLight.position = new Vector3(
    midInclineX + Math.sin(slopeRad) * underLightOffset,
    midInclineY - Math.cos(slopeRad) * underLightOffset,
    bankCenterZ,
  );
  underTrussLight.rotation.z = slopeRad;
  underTrussLight.material = materials.warmLightStrip;
  register(underTrussLight, false, false);

  // 4. Instanced stepped metallic treads + risers for each paired escalator unit
  for (const unit of config.units) {
    for (let i = 0; i < config.stepCount; i += 1) {
      const stepX = config.inclineStartX + (i + 0.5) * stepRun;
      const stepY = config.fromElevationY + (i + 1) * stepRise - stepRise * 0.34;

      const stepInst = stepTemplate.createInstance(`${unit.id}-step-${i}`);
      stepInst.position = new Vector3(stepX, stepY, unit.centerZ);
      registerInstance(stepInst);

      const riserInst = riserTemplate.createInstance(`${unit.id}-riser-${i}`);
      riserInst.position = new Vector3(
        stepX - stepRun * 0.48,
        config.fromElevationY + (i + 0.5) * stepRise,
        unit.centerZ,
      );
      registerInstance(riserInst);
    }
  }

  // 5. Clear tempered glass balustrades & continuous dark-bronze handrails
  // Placed on outer South edge, center divider between the pair, and outer North edge
  const balustradeZPositions = [
    minZ - config.unitWidth / 2 - 0.04,
    bankCenterZ,
    maxZ + config.unitWidth / 2 + 0.04,
  ];

  const balH = config.balustradeHeight;
  for (let bIdx = 0; bIdx < balustradeZPositions.length; bIdx += 1) {
    const zPos = balustradeZPositions[bIdx] ?? bankCenterZ;
    const isCenterDivider = bIdx === 1;
    const glassThick = isCenterDivider ? 0.06 : 0.04;
    const railWidth = isCenterDivider ? 0.16 : 0.1;

    // Inclined glass balustrade panel
    const inclineGlass = CreateBox(
      `${config.id}-balustrade-glass-incline-${bIdx}`,
      { width: inclineLength + 0.15, height: balH - 0.1, depth: glassThick },
      scene,
    );
    inclineGlass.position = new Vector3(
      midInclineX - Math.sin(slopeRad) * (balH * 0.48),
      midInclineY + Math.cos(slopeRad) * (balH * 0.48) + 0.08,
      zPos,
    );
    inclineGlass.rotation.z = slopeRad;
    inclineGlass.material = materials.facadeGlass;
    register(inclineGlass, false, false);

    // Inclined handrail belt profile
    const inclineRail = CreateBox(
      `${config.id}-handrail-incline-${bIdx}`,
      { width: inclineLength + 0.28, height: 0.085, depth: railWidth },
      scene,
    );
    inclineRail.position = new Vector3(
      midInclineX - Math.sin(slopeRad) * balH,
      midInclineY + Math.cos(slopeRad) * balH + 0.06,
      zPos,
    );
    inclineRail.rotation.z = slopeRad;
    inclineRail.material = materials.darkBronze;
    register(inclineRail, false, true);

    // Bottom horizontal landing balustrade glass + handrail
    const bottomBalLength = config.landingLength * 0.85;
    const bottomBalX = config.inclineStartX - bottomBalLength / 2 - 0.08;
    const bottomGlass = CreateBox(
      `${config.id}-balustrade-glass-bottom-${bIdx}`,
      { width: bottomBalLength, height: balH - 0.1, depth: glassThick },
      scene,
    );
    bottomGlass.position = new Vector3(bottomBalX, config.fromElevationY + balH / 2 + 0.04, zPos);
    bottomGlass.material = materials.facadeGlass;
    register(bottomGlass, false, false);

    const bottomRail = CreateBox(
      `${config.id}-handrail-bottom-${bIdx}`,
      { width: bottomBalLength + 0.12, height: 0.085, depth: railWidth },
      scene,
    );
    bottomRail.position = new Vector3(bottomBalX, config.fromElevationY + balH + 0.04, zPos);
    bottomRail.material = materials.darkBronze;
    register(bottomRail, false, true);

    // Bottom handrail end-newel post
    const bottomNewel = CreateBox(
      `${config.id}-newel-bottom-${bIdx}`,
      { width: 0.14, height: balH, depth: railWidth },
      scene,
    );
    bottomNewel.position = new Vector3(
      config.inclineStartX - bottomBalLength - 0.12,
      config.fromElevationY + balH / 2 + 0.02,
      zPos,
    );
    bottomNewel.material = materials.brushedSteel;
    register(bottomNewel, false, true);

    // Upper horizontal landing balustrade glass + handrail meeting upper floor deck
    const upperBalLength = config.landingLength * 0.85;
    const upperBalX = config.inclineEndX + upperBalLength / 2 - 0.04;
    const upperGlass = CreateBox(
      `${config.id}-balustrade-glass-upper-${bIdx}`,
      { width: upperBalLength, height: balH - 0.1, depth: glassThick },
      scene,
    );
    upperGlass.position = new Vector3(upperBalX, config.toElevationY + balH / 2 + 0.02, zPos);
    upperGlass.material = materials.facadeGlass;
    register(upperGlass, false, false);

    const upperRail = CreateBox(
      `${config.id}-handrail-upper-${bIdx}`,
      { width: upperBalLength + 0.12, height: 0.085, depth: railWidth },
      scene,
    );
    upperRail.position = new Vector3(upperBalX, config.toElevationY + balH + 0.02, zPos);
    upperRail.material = materials.darkBronze;
    register(upperRail, false, true);

    const upperNewel = CreateBox(
      `${config.id}-newel-upper-${bIdx}`,
      { width: 0.14, height: balH, depth: railWidth },
      scene,
    );
    upperNewel.position = new Vector3(
      config.inclineEndX + upperBalLength + 0.04,
      config.toElevationY + balH / 2 + 0.02,
      zPos,
    );
    upperNewel.material = materials.brushedSteel;
    register(upperNewel, false, true);
  }

  return { root, meshes, shadowCasters };
}
