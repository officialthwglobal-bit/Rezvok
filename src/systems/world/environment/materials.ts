import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Scene } from '@babylonjs/core/scene';

export interface MallMaterialPalette {
  readonly exteriorGround: PBRMaterial;
  readonly forecourtGranite: PBRMaterial;
  readonly lobbyTerrazzo: PBRMaterial;
  readonly lobbyInlayStone: PBRMaterial;
  readonly travertineWall: PBRMaterial;
  readonly warmPlaster: PBRMaterial;
  readonly warmOak: PBRMaterial;
  readonly flutedWalnut: PBRMaterial;
  readonly darkBronze: PBRMaterial;
  readonly brushedSteel: PBRMaterial;
  readonly marbleCounter: PBRMaterial;
  readonly facadeGlass: PBRMaterial;
  readonly frostedGlass: PBRMaterial;
  readonly skylightGlow: PBRMaterial;
  readonly warmLightStrip: PBRMaterial;
  readonly loungeRug: PBRMaterial;
  readonly sofaFabric: PBRMaterial;
  readonly planterSoil: PBRMaterial;
  readonly foliageDark: PBRMaterial;
  readonly foliageLight: PBRMaterial;
  readonly monitorScreen: PBRMaterial;
  readonly contactShadow: PBRMaterial;
  readonly allMaterials: readonly PBRMaterial[];
  dispose: () => void;
}

/**
 * Generates a lightweight, tileable architectural terrazzo slab texture with
 * fine mortar joints and subtle stone aggregate variation (no external URLs).
 */
function createTerrazzoFloorTexture(scene: Scene): DynamicTexture {
  const size = 512;
  const texture = new DynamicTexture('rezvok-terrazzo-tex', { width: size, height: size }, scene, true);
  const ctx = texture.getContext();

  // Warm honed limestone base
  ctx.fillStyle = '#ddd7cc';
  ctx.fillRect(0, 0, size, size);

  // Subtle tonal tile variation across a 2x2 architectural slab grid
  const half = size / 2;
  const tileTones = ['#dfd9ce', '#d8d2c6', '#dad4c8', '#e1dcd2'];
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 2; col += 1) {
      ctx.fillStyle = tileTones[row * 2 + col] ?? '#ddd7cc';
      ctx.fillRect(col * half + 2, row * half + 2, half - 4, half - 4);
    }
  }

  // Deterministic subtle terrazzo mineral speckles
  let seed = 1337;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const chipColors = ['#c7bfb1', '#ece7de', '#b9b1a3', '#a69d8e'];
  for (let i = 0; i < 420; i += 1) {
    const x = nextRand() * size;
    const y = nextRand() * size;
    const radius = 1 + nextRand() * 2.2;
    ctx.fillStyle = chipColors[i % chipColors.length] ?? '#c7bfb1';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine architectural grout lines
  ctx.strokeStyle = '#b7afa1';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, size - 3, size - 3);
  ctx.beginPath();
  ctx.moveTo(half, 0);
  ctx.lineTo(half, size);
  ctx.moveTo(0, half);
  ctx.lineTo(size, half);
  ctx.stroke();

  texture.uScale = 10;
  texture.vScale = 10;
  texture.anisotropicFilteringLevel = 4;
  texture.update();
  return texture;
}

/**
 * Generates a subtle exterior granite paver texture for the arrival forecourt.
 */
function createForecourtGraniteTexture(scene: Scene): DynamicTexture {
  const size = 256;
  const texture = new DynamicTexture('rezvok-forecourt-tex', { width: size, height: size }, scene, true);
  const ctx = texture.getContext();

  ctx.fillStyle = '#8b9096';
  ctx.fillRect(0, 0, size, size);

  const cellW = size / 2;
  const cellH = size / 4;
  const shades = ['#8c9198', '#838890', '#92979d', '#878c93'];
  for (let r = 0; r < 4; r += 1) {
    const offset = (r % 2) * (cellW / 2);
    for (let c = -1; c < 3; c += 1) {
      ctx.fillStyle = shades[(r * 3 + c + 4) % shades.length] ?? '#8b9096';
      ctx.fillRect(c * cellW + offset + 1, r * cellH + 1, cellW - 2, cellH - 2);
    }
  }

  texture.uScale = 8;
  texture.vScale = 4;
  texture.anisotropicFilteringLevel = 4;
  texture.update();
  return texture;
}

/**
 * Creates a reusable PBR material palette calibrated for balanced architectural
 * appearance without requiring heavy external HDR environment downloads.
 */
export function createMallMaterialPalette(scene: Scene): MallMaterialPalette {
  const createdMaterials: PBRMaterial[] = [];
  const createdTextures: DynamicTexture[] = [];

  const makePbr = (
    name: string,
    config: {
      albedo: Color3;
      roughness: number;
      metallic?: number;
      emissive?: Color3;
      alpha?: number;
      backFaceCulling?: boolean;
    },
  ): PBRMaterial => {
    const mat = new PBRMaterial(name, scene);
    mat.albedoColor = config.albedo;
    mat.roughness = config.roughness;
    // Cap metallic <= 0.32 without HDR IBL so surfaces maintain rich highlights instead of reflecting black
    mat.metallic = config.metallic ?? 0.0;
    if (config.emissive) {
      mat.emissiveColor = config.emissive;
    }
    if (typeof config.alpha === 'number' && config.alpha < 1) {
      mat.alpha = config.alpha;
      mat.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHABLEND;
      mat.needDepthPrePass = false;
    }
    mat.backFaceCulling = config.backFaceCulling ?? true;
    createdMaterials.push(mat);
    return mat;
  };

  const terrazzoTex = createTerrazzoFloorTexture(scene);
  const forecourtTex = createForecourtGraniteTexture(scene);
  createdTextures.push(terrazzoTex, forecourtTex);

  const exteriorGround = makePbr('rezvok-exterior-ground-mat', {
    albedo: new Color3(0.42, 0.45, 0.49),
    roughness: 0.92,
  });

  const forecourtGranite = makePbr('rezvok-forecourt-granite-mat', {
    albedo: new Color3(1, 1, 1),
    roughness: 0.72,
  });
  forecourtGranite.albedoTexture = forecourtTex;

  const lobbyTerrazzo = makePbr('rezvok-lobby-terrazzo-mat', {
    albedo: new Color3(1, 1, 1),
    roughness: 0.34,
  });
  lobbyTerrazzo.albedoTexture = terrazzoTex;

  const lobbyInlayStone = makePbr('rezvok-lobby-inlay-mat', {
    albedo: new Color3(0.71, 0.67, 0.61),
    roughness: 0.3,
  });

  const travertineWall = makePbr('rezvok-travertine-wall-mat', {
    albedo: new Color3(0.84, 0.8, 0.74),
    roughness: 0.74,
  });

  const warmPlaster = makePbr('rezvok-warm-plaster-mat', {
    albedo: new Color3(0.91, 0.89, 0.85),
    roughness: 0.82,
  });

  const warmOak = makePbr('rezvok-warm-oak-mat', {
    albedo: new Color3(0.62, 0.45, 0.29),
    roughness: 0.58,
  });

  const flutedWalnut = makePbr('rezvok-fluted-walnut-mat', {
    albedo: new Color3(0.36, 0.24, 0.16),
    roughness: 0.54,
  });

  const darkBronze = makePbr('rezvok-dark-bronze-mat', {
    albedo: new Color3(0.24, 0.2, 0.16),
    roughness: 0.38,
    metallic: 0.28,
  });

  const brushedSteel = makePbr('rezvok-brushed-steel-mat', {
    albedo: new Color3(0.7, 0.72, 0.75),
    roughness: 0.34,
    metallic: 0.3,
  });

  const marbleCounter = makePbr('rezvok-marble-counter-mat', {
    albedo: new Color3(0.94, 0.92, 0.89),
    roughness: 0.22,
  });

  const facadeGlass = makePbr('rezvok-facade-glass-mat', {
    albedo: new Color3(0.74, 0.85, 0.92),
    roughness: 0.1,
    metallic: 0.12,
    alpha: 0.22,
    backFaceCulling: true,
  });

  const frostedGlass = makePbr('rezvok-frosted-glass-mat', {
    albedo: new Color3(0.8, 0.85, 0.89),
    roughness: 0.42,
    metallic: 0.05,
    alpha: 0.72,
    backFaceCulling: true,
  });

  const skylightGlow = makePbr('rezvok-skylight-glow-mat', {
    albedo: new Color3(0.93, 0.96, 1.0),
    roughness: 0.2,
    emissive: new Color3(0.82, 0.88, 0.96),
  });

  const warmLightStrip = makePbr('rezvok-warm-light-strip-mat', {
    albedo: new Color3(1.0, 0.93, 0.8),
    roughness: 0.2,
    emissive: new Color3(1.0, 0.88, 0.68),
  });

  const loungeRug = makePbr('rezvok-lounge-rug-mat', {
    albedo: new Color3(0.55, 0.54, 0.51),
    roughness: 0.94,
  });

  const sofaFabric = makePbr('rezvok-sofa-fabric-mat', {
    albedo: new Color3(0.32, 0.36, 0.41),
    roughness: 0.88,
  });

  const planterSoil = makePbr('rezvok-planter-soil-mat', {
    albedo: new Color3(0.24, 0.2, 0.17),
    roughness: 0.96,
  });

  const foliageDark = makePbr('rezvok-foliage-dark-mat', {
    albedo: new Color3(0.21, 0.36, 0.22),
    roughness: 0.78,
  });

  const foliageLight = makePbr('rezvok-foliage-light-mat', {
    albedo: new Color3(0.31, 0.47, 0.29),
    roughness: 0.74,
  });

  const monitorScreen = makePbr('rezvok-monitor-screen-mat', {
    albedo: new Color3(0.1, 0.14, 0.2),
    roughness: 0.25,
    emissive: new Color3(0.12, 0.2, 0.32),
  });

  const contactShadow = makePbr('rezvok-contact-shadow-mat', {
    albedo: new Color3(0.12, 0.11, 0.1),
    roughness: 1.0,
    alpha: 0.22,
    backFaceCulling: true,
  });

  const dispose = () => {
    for (const tex of createdTextures) {
      tex.dispose();
    }
    for (const mat of createdMaterials) {
      mat.dispose();
    }
  };

  return {
    exteriorGround,
    forecourtGranite,
    lobbyTerrazzo,
    lobbyInlayStone,
    travertineWall,
    warmPlaster,
    warmOak,
    flutedWalnut,
    darkBronze,
    brushedSteel,
    marbleCounter,
    facadeGlass,
    frostedGlass,
    skylightGlow,
    warmLightStrip,
    loungeRug,
    sofaFabric,
    planterSoil,
    foliageDark,
    foliageLight,
    monitorScreen,
    contactShadow,
    allMaterials: createdMaterials,
    dispose,
  };
}
