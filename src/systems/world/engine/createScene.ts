import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera';
import type { Engine } from '@babylonjs/core/Engines/engine';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Scene } from '@babylonjs/core/scene';
import { MALL_INITIAL_CAMERA } from '../environment/index.ts';
import {
  REZVOK_MEGAMALL_MASTERPLAN,
  type MegaMallMasterplan,
} from '../masterplan/index.ts';
import {
  ANDROID_ASSET_BUDGET,
  AssetCacheManager,
  createStreamingPolicy,
  DESKTOP_ASSET_BUDGET,
  InstancingRegistry,
  ResourceDisposalTracker,
  ZoneStreamController,
  type ResourceDisposalSnapshot,
  type ZoneStreamSnapshot,
} from '../streaming/index.ts';
import {
  createPhase23LobbyChunkAdapter,
  type Phase23LobbyMountedHandle,
} from '../streaming/BabylonChunkAdapters.ts';
import type { WorldRuntimeSettings } from './config.ts';

export interface WorldSceneMetadata {
  readonly sceneId: string;
  readonly meshCount: number;
  readonly materialCount: number;
  readonly masterplanFloorCount: number;
  readonly masterplanZoneCount: number;
  readonly masterplanChunkCount: number;
}

export interface WorldSceneHandle {
  readonly scene: Scene;
  readonly camera: ArcRotateCamera;
  readonly metadata: WorldSceneMetadata;
  readonly masterplan: MegaMallMasterplan;
  readonly isDisposed: () => boolean;
  getStreamSnapshot: () => ZoneStreamSnapshot;
  getDisposalSnapshot: () => ResourceDisposalSnapshot;
  applyRuntimeSettings: (settings: WorldRuntimeSettings) => void;
  resetCamera: () => void;
  dispose: () => void;
}

function detectMobileViewport(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  return window.innerWidth < 768 || /android|iphone|ipad|mobile/i.test(navigator.userAgent);
}

/**
 * Creates the Rezvok Shopping Mall World scene integrated with the Phase R2
 * Mega Mall Masterplan (`B1` + `L1–L8`), `ZoneStreamController`,
 * `ResourceDisposalTracker`, `InstancingRegistry`, and `AssetCacheManager`,
 * mounting the preserved Phase 2.2/2.3 Entrance, Main Lobby & Upper Gallery
 * prototype cleanly as the active L1 arrival core chunk.
 */
export function createMallLobbyScene(
  engine: Engine,
  canvas: HTMLCanvasElement,
  initialSettings?: WorldRuntimeSettings,
): WorldSceneHandle {
  const scene = new Scene(engine);
  const masterplan = REZVOK_MEGAMALL_MASTERPLAN;
  const isMobile = detectMobileViewport();

  const initialTarget = new Vector3(
    MALL_INITIAL_CAMERA.target.x,
    MALL_INITIAL_CAMERA.target.y,
    MALL_INITIAL_CAMERA.target.z,
  );

  const camera = new ArcRotateCamera(
    'rezvok-lobby-inspection-camera',
    MALL_INITIAL_CAMERA.alpha,
    MALL_INITIAL_CAMERA.beta,
    MALL_INITIAL_CAMERA.radius,
    initialTarget.clone(),
    scene,
  );
  camera.fov = MALL_INITIAL_CAMERA.fov;
  camera.minZ = MALL_INITIAL_CAMERA.minZ;
  camera.maxZ = initialSettings?.cameraMaxZ ?? MALL_INITIAL_CAMERA.maxZ;
  camera.lowerAlphaLimit = MALL_INITIAL_CAMERA.lowerAlphaLimit;
  camera.upperAlphaLimit = MALL_INITIAL_CAMERA.upperAlphaLimit;
  camera.lowerBetaLimit = MALL_INITIAL_CAMERA.lowerBetaLimit;
  camera.upperBetaLimit = MALL_INITIAL_CAMERA.upperBetaLimit;
  camera.lowerRadiusLimit = MALL_INITIAL_CAMERA.lowerRadiusLimit;
  camera.upperRadiusLimit = MALL_INITIAL_CAMERA.upperRadiusLimit;
  camera.wheelDeltaPercentage = initialSettings?.wheelDeltaPercentage ?? 0.025;
  camera.angularSensibilityX = initialSettings?.angularSensibility ?? 1000;
  camera.angularSensibilityY = initialSettings?.angularSensibility ?? 1000;
  camera.pinchPrecision = initialSettings?.pinchPrecision ?? 24;
  camera.inertia = 0.72;
  camera.panningSensibility = 0;
  camera.attachControl(canvas, true);

  // Phase R2 Streaming, Instancing, Asset Cache, and Deterministic Disposal Foundation
  const disposalTracker = new ResourceDisposalTracker();
  const instancingRegistry = new InstancingRegistry();
  const assetCache = new AssetCacheManager(
    isMobile
      ? ANDROID_ASSET_BUDGET.maxTotalTextureCacheBytes
      : DESKTOP_ASSET_BUDGET.maxTotalTextureCacheBytes,
  );

  const initialPolicy = createStreamingPolicy(
    initialSettings?.graphicsQuality ?? 'high',
    initialSettings?.renderDistance ?? 'standard',
    isMobile,
  );
  const streamController = new ZoneStreamController(masterplan, initialPolicy);

  const prototypeChunkId = masterplan.phase23Bridge.activePrototypeChunkId;
  const lobbyAdapter = createPhase23LobbyChunkAdapter(
    scene,
    prototypeChunkId,
    disposalTracker,
    instancingRegistry,
    {
      fogStart: initialSettings?.fogStart,
      fogEnd: initialSettings?.fogEnd,
      enableShadows: initialSettings?.enableHardwareShadows,
    },
  );
  streamController.registerAdapter(lobbyAdapter);

  // Mount the active Phase 2.2/2.3 arrival lobby chunk synchronously on frame 0
  const mountedLobby = streamController.mountCoreChunkSync(
    prototypeChunkId,
  ) as Phase23LobbyMountedHandle;

  // Align streaming observer state to the initial inspection target
  void streamController.updateObserver({
    x: initialTarget.x,
    y: initialTarget.y,
    z: initialTarget.z,
  });

  let disposed = false;
  let currentMouseSensitivity = initialSettings?.mouseSensitivity ?? 1;

  const resetCamera = () => {
    if (disposed) {
      return;
    }
    camera.inertialAlphaOffset = 0;
    camera.inertialBetaOffset = 0;
    camera.inertialRadiusOffset = 0;
    camera.alpha = MALL_INITIAL_CAMERA.alpha;
    camera.beta = MALL_INITIAL_CAMERA.beta;
    camera.radius = MALL_INITIAL_CAMERA.radius;
    camera.setTarget(initialTarget.clone());
  };

  const applyRuntimeSettings = (settings: WorldRuntimeSettings) => {
    if (disposed || scene.isDisposed) {
      return;
    }
    currentMouseSensitivity = settings.mouseSensitivity;
    camera.maxZ = settings.cameraMaxZ;
    camera.angularSensibilityX = settings.angularSensibility;
    camera.angularSensibilityY = settings.angularSensibility;
    camera.wheelDeltaPercentage = settings.wheelDeltaPercentage;
    camera.pinchPrecision = settings.pinchPrecision;
    mountedLobby.applyEnvironmentSettings({
      fogStart: settings.fogStart,
      fogEnd: settings.fogEnd,
      enableShadows: settings.enableHardwareShadows,
    });
    const nextPolicy = createStreamingPolicy(
      settings.graphicsQuality,
      settings.renderDistance,
      detectMobileViewport(),
    );
    void streamController.updatePolicy(nextPolicy);
  };

  // Gentle keyboard inspection controls (WASD / Arrows orbit & zoom, R reset)
  const handleKeyDown = (event: KeyboardEvent) => {
    if (disposed) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }

    const yawStep = 0.045 * currentMouseSensitivity;
    const zoomStep = 1.25 * currentMouseSensitivity;

    switch (event.key.toLowerCase()) {
      case 'a':
      case 'arrowleft':
        camera.inertialAlphaOffset += yawStep;
        break;
      case 'd':
      case 'arrowright':
        camera.inertialAlphaOffset -= yawStep;
        break;
      case 'w':
      case 'arrowup':
        camera.inertialRadiusOffset += zoomStep;
        break;
      case 's':
      case 'arrowdown':
        camera.inertialRadiusOffset -= zoomStep;
        break;
      case 'r':
        resetCamera();
        break;
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', handleKeyDown);
  }

  const dispose = () => {
    if (disposed) {
      return;
    }
    disposed = true;
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', handleKeyDown);
    }
    camera.detachControl();
    streamController.disposeAll();
    disposalTracker.disposeAll();
    assetCache.disposeAll();
    instancingRegistry.clear();
    scene.dispose();
  };

  return {
    scene,
    camera,
    masterplan,
    metadata: {
      sceneId: mountedLobby.environment.sceneId,
      meshCount: mountedLobby.environment.meshCount,
      materialCount: mountedLobby.environment.materialCount,
      masterplanFloorCount: masterplan.floors.length,
      masterplanZoneCount: masterplan.zones.length,
      masterplanChunkCount: masterplan.chunks.length,
    },
    isDisposed: () => disposed,
    getStreamSnapshot: () => streamController.getSnapshot(),
    getDisposalSnapshot: () => disposalTracker.getSnapshot(),
    applyRuntimeSettings,
    resetCamera,
    dispose,
  };
}
