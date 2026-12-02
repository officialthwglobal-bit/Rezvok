import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import type { Light } from '@babylonjs/core/Lights/light';
import { PointLight } from '@babylonjs/core/Lights/pointLight';
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator';
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent';
import { ImageProcessingConfiguration } from '@babylonjs/core/Materials/imageProcessingConfiguration';
import { RenderTargetTexture } from '@babylonjs/core/Materials/Textures/renderTargetTexture';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Scene } from '@babylonjs/core/scene';
import { MALL_LOBBY_SPEC } from './config.ts';
import { buildMallVerticalArchitecture } from './floors/index.ts';
import { buildLobbyReception } from './LobbyReception.ts';
import { buildMainLobby } from './MainLobby.ts';
import { buildMallEntrance } from './MallEntrance.ts';
import { buildMallSignage } from './MallSignage.ts';
import { createMallMaterialPalette, type MallMaterialPalette } from './materials.ts';

export interface MallEnvironmentOptions {
  readonly fogStart?: number;
  readonly fogEnd?: number;
  readonly enableShadows?: boolean;
  /** Optional scene-owned shared material palette; if supplied, caller owns disposal. */
  readonly sharedMaterials?: MallMaterialPalette;
  /** Optional scene-owned global daylight lights; if supplied, caller owns disposal. */
  readonly sharedGlobalLights?: {
    readonly hemiLight: HemisphericLight;
    readonly sunKeyLight: DirectionalLight;
  };
}

export interface MallEnvironmentHandle {
  readonly sceneId: string;
  readonly root: TransformNode;
  readonly lights: readonly Light[];
  readonly materials: MallMaterialPalette;
  readonly meshCount: number;
  readonly materialCount: number;
  applyEnvironmentSettings: (options: MallEnvironmentOptions) => void;
  dispose: () => void;
}

/**
 * Detects CPU software WebGL renderers (such as headless SwiftShader or llvmpipe)
 * so heavy optional shadow passes can be tuned responsibly while preserving full
 * architectural geometry, materials, and lighting fidelity.
 */
function isSoftwareWebGL(scene: Scene): boolean {
  try {
    const engine = scene.getEngine() as { getGlInfo?: () => { renderer?: string } };
    const rendererInfo = engine.getGlInfo?.().renderer ?? '';
    return /swiftshader|llvmpipe|software/i.test(rendererInfo);
  } catch {
    return false;
  }
}

/**
 * Assembles the Rezvok Mall Entrance, Main Lobby (Phase 2.2), and vertical
 * architecture (Phase 2.3: representative upper-floor prototype, corridors,
 * static paired escalators, and static twin elevator core) inside an existing
 * Babylon.js Scene, keeping lighting, materials, geometry, and deterministic
 * disposal cleanly decoupled from the engine lifecycle.
 */
export function buildMallLobbyEnvironment(
  scene: Scene,
  options: MallEnvironmentOptions = {},
): MallEnvironmentHandle {
  // Architectural daylight sky & matching horizon distance fog
  const skyColor = new Color3(0.73, 0.79, 0.86);
  scene.clearColor = new Color4(skyColor.r, skyColor.g, skyColor.b, 1.0);
  scene.fogMode = Scene.FOGMODE_LINEAR;
  scene.fogColor = skyColor;
  scene.fogStart = options.fogStart ?? 44;
  scene.fogEnd = options.fogEnd ?? 96;

  // Filmic ACES tone mapping for realistic architectural exposure without post-processing cost
  scene.imageProcessingConfiguration.toneMappingEnabled = true;
  scene.imageProcessingConfiguration.toneMappingType =
    ImageProcessingConfiguration.TONEMAPPING_ACES;
  scene.imageProcessingConfiguration.exposure = 1.12;
  scene.imageProcessingConfiguration.contrast = 1.08;

  const root = new TransformNode('rezvok-mall-environment-root', scene);
  const ownsMaterials = !options.sharedMaterials;
  const materials = options.sharedMaterials ?? createMallMaterialPalette(scene);

  // 1. Balanced architectural lighting rig (cool zenith skylight fill + warm sunlit key + localized interior accents)
  const ownsGlobalLights = !options.sharedGlobalLights;
  const hemiLight =
    options.sharedGlobalLights?.hemiLight ??
    (() => {
      const light = new HemisphericLight('mall-ambient-skylight', new Vector3(0.15, 1, -0.2), scene);
      light.intensity = 0.85;
      light.diffuse = new Color3(0.92, 0.95, 1.0);
      light.groundColor = new Color3(0.46, 0.42, 0.37);
      return light;
    })();

  const sunKeyLight =
    options.sharedGlobalLights?.sunKeyLight ??
    (() => {
      const light = new DirectionalLight(
        'mall-sun-key-light',
        new Vector3(0.32, -0.82, 0.48).normalize(),
        scene,
      );
      light.position = new Vector3(-16, 26, -24);
      light.intensity = 1.55;
      light.diffuse = new Color3(1.0, 0.96, 0.9);
      light.specular = new Color3(1.0, 0.97, 0.92);
      return light;
    })();

  // Warm localized architectural point lights (kept to 3 unshadowed lights for PBR shader efficiency)
  const entranceLight = new PointLight(
    'mall-entrance-warm-light',
    new Vector3(0, 4.6, -12.6),
    scene,
  );
  entranceLight.intensity = 16;
  entranceLight.range = 16;
  entranceLight.diffuse = new Color3(1.0, 0.91, 0.78);

  const receptionLight = new PointLight(
    'mall-reception-pendant-light',
    new Vector3(
      MALL_LOBBY_SPEC.reception.centerX,
      4.0,
      MALL_LOBBY_SPEC.reception.centerZ - 0.3,
    ),
    scene,
  );
  receptionLight.intensity = 22;
  receptionLight.range = 20;
  receptionLight.diffuse = new Color3(1.0, 0.93, 0.82);

  // Positioned in the upper central atrium to illuminate upper corridors, escalators, and elevator lobbies
  const northAtriumLight = new PointLight(
    'mall-atrium-zenith-fill',
    new Vector3(0, 7.9, 4.5),
    scene,
  );
  northAtriumLight.intensity = 22;
  northAtriumLight.range = 28;
  northAtriumLight.diffuse = new Color3(0.95, 0.97, 1.0);

  const ownedLights: readonly Light[] = ownsGlobalLights
    ? [hemiLight, sunKeyLight, entranceLight, receptionLight, northAtriumLight]
    : [entranceLight, receptionLight, northAtriumLight];

  // 2. Build modular architectural subsystems (Phase 2.2 + Phase 2.3)
  const entrance = buildMallEntrance(scene, materials, root);
  const lobby = buildMainLobby(scene, materials, root);
  const reception = buildLobbyReception(scene, materials, root);
  const signage = buildMallSignage(scene, materials, root);
  const verticalArchitecture = buildMallVerticalArchitecture(scene, materials, root);

  // 3. Single one-shot static shadow map on hardware GPUs (zero per-frame shadow rendering cost!)
  let shadowGenerator: ShadowGenerator | null = null;
  if (!isSoftwareWebGL(scene)) {
    shadowGenerator = new ShadowGenerator(1024, sunKeyLight);
    shadowGenerator.usePoissonSampling = true;
    shadowGenerator.bias = 0.0008;
    shadowGenerator.normalBias = 0.02;
    shadowGenerator.darkness = 0.38;

    const allCasters = [
      ...entrance.shadowCasters,
      ...lobby.shadowCasters,
      ...reception.shadowCasters,
      ...signage.shadowCasters,
      ...verticalArchitecture.shadowCasters,
    ];
    for (const caster of allCasters) {
      shadowGenerator.addShadowCaster(caster, false);
    }

    const shadowMap = shadowGenerator.getShadowMap();
    if (shadowMap) {
      // Static architecture: render shadows once to eliminate per-frame GPU cost
      shadowMap.refreshRate = RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
    }
    if (options.enableShadows === false) {
      sunKeyLight.shadowEnabled = false;
    }
  }

  const meshCount =
    entrance.meshes.length +
    lobby.meshes.length +
    reception.meshes.length +
    signage.meshes.length +
    verticalArchitecture.meshes.length;
  const materialCount = materials.allMaterials.length + signage.materials.length;

  let disposed = false;

  const applyEnvironmentSettings = (next: MallEnvironmentOptions) => {
    if (disposed || scene.isDisposed) {
      return;
    }
    if (typeof next.fogStart === 'number') {
      scene.fogStart = next.fogStart;
    }
    if (typeof next.fogEnd === 'number') {
      scene.fogEnd = next.fogEnd;
    }
    if (typeof next.enableShadows === 'boolean' && shadowGenerator) {
      sunKeyLight.shadowEnabled = next.enableShadows;
    }
  };

  const dispose = () => {
    if (disposed) {
      return;
    }
    disposed = true;
    shadowGenerator?.dispose();
    shadowGenerator = null;
    for (const light of ownedLights) {
      if (!light.isDisposed()) {
        light.dispose();
      }
    }
    signage.dispose();
    if (ownsMaterials) {
      materials.dispose();
    }
    root.dispose(false, false);
  };

  return {
    sceneId: MALL_LOBBY_SPEC.sceneId,
    root,
    lights: ownedLights,
    materials,
    meshCount,
    materialCount,
    applyEnvironmentSettings,
    dispose,
  };
}
