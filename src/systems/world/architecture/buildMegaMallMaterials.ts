/**
 * Shared Architectural PBR Material Palette for Rezvok Mega Mall Multi-Floor
 * Architecture & Operational Vertical Circulation (Phase R4).
 *
 * Created once per Babylon Scene and reused across all 38 streamed public
 * floor chunks, elevators, escalators, and staircases to avoid shader/material
 * duplication and keep WebGL draw overhead low on both desktop and Android.
 */

import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Scene } from '@babylonjs/core/scene';
import type { FloorId } from '../../../../shared/domain/worldMasterplan.ts';
import type { MallMaterialPalette } from '../environment/materials.ts';

export interface MegaMallMaterialPalette {
  readonly base: MallMaterialPalette;
  readonly parkingConcrete: PBRMaterial;
  readonly parkingStripeYellow: PBRMaterial;
  readonly parkingWalkwayGreen: PBRMaterial;
  readonly upperTerrazzoLight: PBRMaterial;
  readonly upperTerrazzoWarm: PBRMaterial;
  readonly galleryCeilingPlaster: PBRMaterial;
  readonly balustradeGlass: PBRMaterial;
  readonly skylightSteelTruss: PBRMaterial;
  readonly skylightDaylightGlass: PBRMaterial;
  readonly storefrontShellGlass: PBRMaterial;
  readonly storefrontNeutralBack: PBRMaterial;
  readonly champagneBronze: PBRMaterial;
  readonly elevatorShaftGlass: PBRMaterial;
  readonly elevatorCabinDoor: PBRMaterial;
  readonly elevatorCabinInterior: PBRMaterial;
  readonly elevatorCallGlow: PBRMaterial;
  readonly escalatorTrussDark: PBRMaterial;
  readonly escalatorStepMetal: PBRMaterial;
  readonly escalatorUpIndicator: PBRMaterial;
  readonly escalatorDownIndicator: PBRMaterial;
  readonly stairTreadStone: PBRMaterial;
  readonly stairWallPlaster: PBRMaterial;
  readonly coolCoveLight: PBRMaterial;
  readonly floorAccents: Readonly<Record<FloorId, PBRMaterial>>;
  readonly ownedMaterialCount: number;
  dispose: () => void;
}

export function createMegaMallMaterialPalette(
  scene: Scene,
  base: MallMaterialPalette,
): MegaMallMaterialPalette {
  const owned: PBRMaterial[] = [];

  const make = (
    name: string,
    albedo: Color3,
    roughness: number,
    metallic = 0,
    options?: { emissive?: Color3; alpha?: number; backFaceCulling?: boolean },
  ): PBRMaterial => {
    const mat = new PBRMaterial(name, scene);
    mat.albedoColor = albedo;
    mat.roughness = roughness;
    mat.metallic = metallic;
    if (options?.emissive) {
      mat.emissiveColor = options.emissive;
    }
    if (typeof options?.alpha === 'number' && options.alpha < 1) {
      mat.alpha = options.alpha;
      mat.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHABLEND;
      mat.needDepthPrePass = false;
    }
    mat.backFaceCulling = options?.backFaceCulling ?? true;
    mat.maxSimultaneousLights = 3;
    owned.push(mat);
    return mat;
  };

  const parkingConcrete = make('r4-b1-parking-concrete', new Color3(0.46, 0.48, 0.51), 0.88, 0, {
    emissive: new Color3(0.08, 0.09, 0.1),
  });
  const parkingStripeYellow = make('r4-b1-stripe-yellow', new Color3(0.86, 0.72, 0.25), 0.72, 0, {
    emissive: new Color3(0.14, 0.11, 0.03),
  });
  const parkingWalkwayGreen = make('r4-b1-walkway-green', new Color3(0.22, 0.52, 0.39), 0.74, 0, {
    emissive: new Color3(0.04, 0.1, 0.07),
  });

  const upperTerrazzoLight = make('r4-upper-terrazzo-light', new Color3(0.87, 0.85, 0.8), 0.36, 0, {
    emissive: new Color3(0.16, 0.15, 0.14),
  });
  const upperTerrazzoWarm = make('r4-upper-terrazzo-warm', new Color3(0.83, 0.79, 0.72), 0.38, 0, {
    emissive: new Color3(0.15, 0.14, 0.12),
  });
  const galleryCeilingPlaster = make('r4-gallery-ceiling', new Color3(0.92, 0.9, 0.86), 0.82, 0, {
    emissive: new Color3(0.2, 0.19, 0.18),
  });

  const balustradeGlass = make('r4-balustrade-glass', new Color3(0.72, 0.84, 0.9), 0.14, 0.12, {
    alpha: 0.34,
    backFaceCulling: true,
  });

  const skylightSteelTruss = make('r4-skylight-steel', new Color3(0.28, 0.32, 0.38), 0.42, 0.28, {
    emissive: new Color3(0.08, 0.09, 0.11),
  });
  const skylightDaylightGlass = make('r4-skylight-glass', new Color3(0.92, 0.96, 1.0), 0.18, 0.05, {
    emissive: new Color3(0.84, 0.9, 0.98),
    alpha: 0.76,
    backFaceCulling: true,
  });

  const storefrontShellGlass = make('r4-storefront-glass', new Color3(0.66, 0.76, 0.84), 0.16, 0.22, {
    emissive: new Color3(0.18, 0.21, 0.25),
  });
  const storefrontNeutralBack = make('r4-storefront-shell-back', new Color3(0.78, 0.76, 0.72), 0.76, 0, {
    emissive: new Color3(0.16, 0.15, 0.13),
  });

  const champagneBronze = make('r4-champagne-bronze', new Color3(0.74, 0.6, 0.39), 0.34, 0.28, {
    emissive: new Color3(0.12, 0.1, 0.06),
  });

  const elevatorShaftGlass = make('r4-elev-shaft-glass', new Color3(0.68, 0.8, 0.88), 0.14, 0.16, {
    alpha: 0.28,
    backFaceCulling: true,
  });
  const elevatorCabinDoor = make('r4-elev-cabin-door', new Color3(0.72, 0.74, 0.78), 0.28, 0.28, {
    emissive: new Color3(0.16, 0.17, 0.19),
  });
  const elevatorCabinInterior = make('r4-elev-cabin-interior', new Color3(0.88, 0.84, 0.78), 0.48, 0.04, {
    emissive: new Color3(0.44, 0.41, 0.36),
  });
  const elevatorCallGlow = make('r4-elev-call-glow', new Color3(0.38, 0.92, 0.68), 0.2, 0, {
    emissive: new Color3(0.28, 0.85, 0.58),
  });

  const escalatorTrussDark = make('r4-esc-truss-dark', new Color3(0.22, 0.26, 0.32), 0.44, 0.26, {
    emissive: new Color3(0.05, 0.06, 0.08),
  });
  const escalatorStepMetal = make('r4-esc-step-metal', new Color3(0.5, 0.53, 0.58), 0.4, 0.3, {
    emissive: new Color3(0.09, 0.1, 0.11),
  });
  const escalatorUpIndicator = make('r4-esc-up-glow', new Color3(0.28, 0.9, 0.62), 0.2, 0, {
    emissive: new Color3(0.24, 0.82, 0.55),
  });
  const escalatorDownIndicator = make('r4-esc-down-glow', new Color3(0.95, 0.72, 0.3), 0.2, 0, {
    emissive: new Color3(0.88, 0.64, 0.24),
  });

  const stairTreadStone = make('r4-stair-tread', new Color3(0.74, 0.72, 0.68), 0.64, 0, {
    emissive: new Color3(0.15, 0.14, 0.13),
  });
  const stairWallPlaster = make('r4-stair-wall', new Color3(0.88, 0.86, 0.82), 0.76, 0, {
    emissive: new Color3(0.18, 0.17, 0.16),
  });
  const coolCoveLight = make('r4-cool-cove-light', new Color3(0.86, 0.92, 1.0), 0.2, 0, {
    emissive: new Color3(0.74, 0.84, 0.96),
  });

  // Subtle distinct architectural band accents per floor so players immediately recognize levels B1–L8
  const floorAccents: Record<FloorId, PBRMaterial> = {
    B1: make('r4-accent-b1', new Color3(0.32, 0.45, 0.58), 0.6),
    L1: make('r4-accent-l1', new Color3(0.18, 0.48, 0.36), 0.45),
    L2: make('r4-accent-l2', new Color3(0.72, 0.56, 0.3), 0.4),
    L3: make('r4-accent-l3', new Color3(0.62, 0.42, 0.24), 0.52),
    L4: make('r4-accent-l4', new Color3(0.74, 0.42, 0.24), 0.48),
    L5: make('r4-accent-l5', new Color3(0.24, 0.49, 0.53), 0.46),
    L6: make('r4-accent-l6', new Color3(0.39, 0.44, 0.64), 0.46),
    L7: make('r4-accent-l7', new Color3(0.55, 0.36, 0.54), 0.44),
    L8: make('r4-accent-l8', new Color3(0.78, 0.63, 0.36), 0.36),
  };

  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    for (const mat of owned) {
      mat.dispose();
    }
  };

  return {
    base,
    parkingConcrete,
    parkingStripeYellow,
    parkingWalkwayGreen,
    upperTerrazzoLight,
    upperTerrazzoWarm,
    galleryCeilingPlaster,
    balustradeGlass,
    skylightSteelTruss,
    skylightDaylightGlass,
    storefrontShellGlass,
    storefrontNeutralBack,
    champagneBronze,
    elevatorShaftGlass,
    elevatorCabinDoor,
    elevatorCabinInterior,
    elevatorCallGlow,
    escalatorTrussDark,
    escalatorStepMetal,
    escalatorUpIndicator,
    escalatorDownIndicator,
    stairTreadStone,
    stairWallPlaster,
    coolCoveLight,
    floorAccents,
    ownedMaterialCount: owned.length,
    dispose,
  };
}
