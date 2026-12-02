import type { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import type { Engine } from '@babylonjs/core/Engines/engine';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Observer } from '@babylonjs/core/Misc/observable';
import { Scene } from '@babylonjs/core/scene';
import { DEFAULT_GUEST_PROFILE, type GuestPlayerProfile } from '../../launcher/types.ts';
import {
  buildMegaMallExterior,
  type MegaMallExteriorHandle,
} from '../environment/index.ts';
import {
  createInitialPlayerState,
  createPlayerCharacter,
  MALL_WORLD_COLLIDERS,
  resolvePlayerLocation,
  stepPlayerPhysics,
  WorldCameraRigController,
  WorldInputManager,
  type CameraMode,
  type PlayerPhysicsState,
  type WorldGameplayHudSnapshot,
} from '../gameplay/index.ts';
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
  readonly exteriorInstancedMeshes: number;
}

export interface CreateWorldSceneOptions {
  readonly initialSettings?: WorldRuntimeSettings;
  readonly initialProfile?: GuestPlayerProfile;
  readonly reducedMotion?: boolean;
  readonly onHudUpdate?: (snapshot: WorldGameplayHudSnapshot) => void;
  readonly onTelemetryFrame?: (snapshot: WorldGameplayHudSnapshot) => void;
  readonly onRequestPauseToggle?: () => void;
}

export interface WorldSceneHandle {
  readonly scene: Scene;
  readonly camera: FreeCamera;
  readonly metadata: WorldSceneMetadata;
  readonly masterplan: MegaMallMasterplan;
  readonly inputManager: WorldInputManager;
  readonly isDisposed: () => boolean;
  getStreamSnapshot: () => ZoneStreamSnapshot;
  getDisposalSnapshot: () => ResourceDisposalSnapshot;
  getGameplaySnapshot: () => WorldGameplayHudSnapshot;
  setCameraMode: (mode: CameraMode) => void;
  cycleCameraMode: () => CameraMode;
  setCameraDistance: (distanceMeters: number) => void;
  setCameraHeight: (heightMeters: number) => void;
  setPaused: (paused: boolean) => void;
  setReducedMotion: (reduced: boolean) => void;
  applyPlayerProfile: (profile: GuestPlayerProfile) => void;
  applyRuntimeSettings: (settings: WorldRuntimeSettings) => void;
  respawnPlayer: () => void;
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
 * Creates the playable Rezvok Mega Mall scene (Phase R3) wrapping the preserved
 * Phase 2.2/2.3 Entrance, Main Lobby & Upper Gallery prototype chunk with:
 *  - Integrated Malaysian Mega Mall exterior architecture & expanded forecourt
 *  - Reusable procedural 3D character controller with collision & gravity
 *  - Live 3-mode camera rig (Third-Person, First-Person, Free Camera)
 *  - Unified PC keyboard/mouse & Android touchscreen input management
 *  - Phase R2/R2.1 masterplan, ZoneStreamController & deterministic disposal
 */
export function createMallLobbyScene(
  engine: Engine,
  canvas: HTMLCanvasElement,
  options: CreateWorldSceneOptions = {},
): WorldSceneHandle {
  const {
    initialSettings,
    initialProfile = DEFAULT_GUEST_PROFILE,
    onHudUpdate,
    onTelemetryFrame,
    onRequestPauseToggle,
  } = options;

  const scene = new Scene(engine);
  const masterplan = REZVOK_MEGAMALL_MASTERPLAN;
  const isMobile = detectMobileViewport();

  // 1. Phase R2/R2.1 Streaming, Instancing, Asset Cache, and Deterministic Disposal Foundation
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

  // Mount preserved Phase 2.2/2.3 arrival lobby chunk synchronously on frame 0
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

  const mountedLobby = streamController.mountCoreChunkSync(
    prototypeChunkId,
  ) as Phase23LobbyMountedHandle;

  // 2. Mount Phase R3 Mega Mall Exterior Architecture around preserved Phase 2.2/2.3 lobby
  const exteriorHost = new TransformNode('rezvok-phase-r3-exterior-host', scene);
  const exteriorHandle: MegaMallExteriorHandle = buildMegaMallExterior(
    scene,
    mountedLobby.environment.materials,
    exteriorHost,
  );
  disposalTracker.register(
    'phase-r3-exterior',
    'transform-node',
    'phase-r3-megamall-exterior',
    {
      dispose: () => {
        exteriorHandle.dispose();
        if (!exteriorHost.isDisposed()) {
          exteriorHost.dispose(false, false);
        }
      },
    },
    exteriorHandle.meshCount * 2048 + exteriorHandle.materialCount * 4096,
  );
  instancingRegistry.recordInstances(
    'ext-wing-sun-fin',
    exteriorHandle.instancedCounts.wingSunFins,
  );
  instancingRegistry.recordInstances(
    'ext-plaza-bollard',
    exteriorHandle.instancedCounts.plazaBollards,
  );
  instancingRegistry.recordInstances(
    'ext-plaza-lamp-post',
    exteriorHandle.instancedCounts.plazaLampPosts,
  );

  // 3. Playable Character Rig, Physics State & Multi-Mode Camera Rig
  let playerState: PlayerPhysicsState = createInitialPlayerState();
  const playerCharacter = createPlayerCharacter(scene, initialProfile);
  disposalTracker.register(
    'phase-r3-gameplay',
    'transform-node',
    'phase-r3-player-character',
    {
      dispose: () => playerCharacter.dispose(),
    },
    playerCharacter.meshCount * 1024 + playerCharacter.materialCount * 2048,
  );

  const cameraRig = new WorldCameraRigController(scene, MALL_WORLD_COLLIDERS);
  cameraRig.setMaxZ(initialSettings?.cameraMaxZ ?? 220);
  cameraRig.snapToPlayer(playerState);
  playerCharacter.updateAnimation(playerState, 0.016, Boolean(options.reducedMotion));

  let disposed = false;
  let paused = false;
  let reducedMotion = Boolean(options.reducedMotion);

  const buildGameplaySnapshot = (): WorldGameplayHudSnapshot => {
    const camSettings = cameraRig.getSettings();
    return {
      cameraMode: camSettings.mode,
      thirdPersonDistance: camSettings.thirdPersonDistance,
      thirdPersonHeight: camSettings.thirdPersonHeight,
      locomotion: playerState.locomotion,
      grounded: playerState.grounded,
      pointerLocked: inputManager.isPointerLocked(),
      position: {
        x: Number(playerState.x.toFixed(2)),
        y: Number(playerState.y.toFixed(2)),
        z: Number(playerState.z.toFixed(2)),
      },
      location: resolvePlayerLocation({
        x: playerState.x,
        y: playerState.y,
        z: playerState.z,
      }),
    };
  };

  let lastHudEmitMs = 0;
  let lastHudSignature = '';

  const emitHudAndTelemetry = (forceHud = false) => {
    if (disposed) {
      return;
    }
    const snapshot = buildGameplaySnapshot();
    onTelemetryFrame?.(snapshot);

    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const signature = `${snapshot.cameraMode}|${snapshot.locomotion}|${snapshot.grounded}|${snapshot.pointerLocked}|${snapshot.location.areaName}|${snapshot.location.isInsideMall}|${snapshot.location.nearestPoiName}|${snapshot.thirdPersonDistance.toFixed(1)}|${snapshot.thirdPersonHeight.toFixed(2)}`;
    if (forceHud || signature !== lastHudSignature || now - lastHudEmitMs >= 160) {
      lastHudSignature = signature;
      lastHudEmitMs = now;
      onHudUpdate?.(snapshot);
    }
  };

  const applyCameraModeInternal = (nextMode: CameraMode) => {
    if (disposed) {
      return;
    }
    cameraRig.setMode(nextMode, playerState);
    // Cleanly hide character mesh in First-Person so it never obstructs eye-level camera
    playerCharacter.setVisible(nextMode !== 'first-person');
    emitHudAndTelemetry(true);
  };

  const inputManager = new WorldInputManager(canvas, {
    onCycleCameraMode: () => {
      if (paused || disposed) {
        return;
      }
      const next = cameraRig.cycleMode(playerState);
      playerCharacter.setVisible(next !== 'first-person');
      emitHudAndTelemetry(true);
    },
    onEscapeAction: () => {
      if (!disposed) {
        onRequestPauseToggle?.();
      }
    },
    onZoomDelta: (deltaMeters) => {
      if (!paused && !disposed) {
        cameraRig.adjustThirdPersonDistance(deltaMeters);
        emitHudAndTelemetry(true);
      }
    },
    onPointerLockChange: () => {
      emitHudAndTelemetry(true);
    },
  });
  inputManager.setSensitivity(
    initialSettings?.mouseSensitivity ?? 1,
    initialSettings?.touchSensitivity ?? 1,
  );

  // Align streaming observer to initial player position
  let lastObserverX = playerState.x;
  let lastObserverZ = playerState.z;
  let observerSyncAccum = 0;
  void streamController.updateObserver({
    x: playerState.x,
    y: playerState.y + 1.6,
    z: playerState.z,
  });

  // 4. Real-Time Simulation Loop inside Babylon.js onBeforeRenderObservable
  const renderObserver: Observer<Scene> = scene.onBeforeRenderObservable.add(() => {
    if (disposed) {
      return;
    }
    const rawDt = Math.min(Math.max(engine.getDeltaTime() / 1000, 0.001), 0.05);
    const input = inputManager.sampleFrame();

    if (!paused) {
      const mode = cameraRig.getMode();

      if (mode !== 'free') {
        // Step character physics, gravity, jump, wall sliding, and bounds
        stepPlayerPhysics(
          playerState,
          input,
          cameraRig.getPlayerControlYaw(),
          rawDt,
          MALL_WORLD_COLLIDERS,
        );
      } else {
        // Free Camera mode keeps character stationary & grounded without disturbing player position
        stepPlayerPhysics(
          playerState,
          {
            moveX: 0,
            moveZ: 0,
            verticalMove: 0,
            run: false,
            jumpPressed: false,
            jumpHeld: false,
            lookDeltaYaw: 0,
            lookDeltaPitch: 0,
          },
          cameraRig.getPlayerControlYaw(),
          rawDt,
          MALL_WORLD_COLLIDERS,
        );
      }

      cameraRig.update(playerState, input, rawDt, reducedMotion);
      playerCharacter.updateAnimation(playerState, rawDt, reducedMotion);

      // Update streaming observer cleanly when player travels > 1.2m
      observerSyncAccum += rawDt;
      const movedSq =
        (playerState.x - lastObserverX) * (playerState.x - lastObserverX) +
        (playerState.z - lastObserverZ) * (playerState.z - lastObserverZ);
      if (movedSq > 1.44 || observerSyncAccum >= 0.5) {
        lastObserverX = playerState.x;
        lastObserverZ = playerState.z;
        observerSyncAccum = 0;
        void streamController.updateObserver({
          x: playerState.x,
          y: playerState.y + 1.6,
          z: playerState.z,
        });
      }

      emitHudAndTelemetry(false);
    }
  });

  const respawnPlayer = () => {
    if (disposed) {
      return;
    }
    playerState = createInitialPlayerState();
    cameraRig.setMode('third-person', playerState);
    cameraRig.snapToPlayer(playerState);
    playerCharacter.setVisible(true);
    playerCharacter.updateAnimation(playerState, 0.016, reducedMotion);
    emitHudAndTelemetry(true);
  };

  const resetCamera = () => {
    if (disposed) {
      return;
    }
    cameraRig.setMode('third-person', playerState);
    cameraRig.snapToPlayer(playerState);
    playerCharacter.setVisible(true);
    emitHudAndTelemetry(true);
  };

  const applyRuntimeSettings = (settings: WorldRuntimeSettings) => {
    if (disposed || scene.isDisposed) {
      return;
    }
    cameraRig.setMaxZ(settings.cameraMaxZ);
    inputManager.setSensitivity(settings.mouseSensitivity, settings.touchSensitivity);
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

  const setPaused = (nextPaused: boolean) => {
    if (disposed) {
      return;
    }
    paused = nextPaused;
    inputManager.setGameplayInputEnabled(!nextPaused);
    emitHudAndTelemetry(true);
  };

  const dispose = () => {
    if (disposed) {
      return;
    }
    disposed = true;
    scene.onBeforeRenderObservable.remove(renderObserver);
    inputManager.dispose();
    cameraRig.dispose();
    streamController.disposeAll();
    disposalTracker.disposeAll();
    assetCache.disposeAll();
    instancingRegistry.clear();
    scene.dispose();
  };

  // Emit initial frame snapshot immediately
  emitHudAndTelemetry(true);

  return {
    scene,
    camera: cameraRig.camera,
    masterplan,
    inputManager,
    metadata: {
      sceneId: mountedLobby.environment.sceneId,
      meshCount:
        mountedLobby.environment.meshCount +
        exteriorHandle.meshCount +
        playerCharacter.meshCount,
      materialCount:
        mountedLobby.environment.materialCount +
        exteriorHandle.materialCount +
        playerCharacter.materialCount,
      masterplanFloorCount: masterplan.floors.length,
      masterplanZoneCount: masterplan.zones.length,
      masterplanChunkCount: masterplan.chunks.length,
      exteriorInstancedMeshes: exteriorHandle.instancedCounts.total,
    },
    isDisposed: () => disposed,
    getStreamSnapshot: () => streamController.getSnapshot(),
    getDisposalSnapshot: () => disposalTracker.getSnapshot(),
    getGameplaySnapshot: buildGameplaySnapshot,
    setCameraMode: applyCameraModeInternal,
    cycleCameraMode: () => {
      if (disposed) {
        return cameraRig.getMode();
      }
      const next = cameraRig.cycleMode(playerState);
      playerCharacter.setVisible(next !== 'first-person');
      emitHudAndTelemetry(true);
      return next;
    },
    setCameraDistance: (distanceMeters: number) => {
      if (disposed) return;
      cameraRig.setThirdPersonDistance(distanceMeters);
      emitHudAndTelemetry(true);
    },
    setCameraHeight: (heightMeters: number) => {
      if (disposed) return;
      cameraRig.setThirdPersonHeight(heightMeters);
      emitHudAndTelemetry(true);
    },
    setPaused,
    setReducedMotion: (reduced: boolean) => {
      reducedMotion = reduced;
    },
    applyPlayerProfile: (profile: GuestPlayerProfile) => {
      if (!disposed) {
        playerCharacter.applyProfile(profile);
      }
    },
    applyRuntimeSettings,
    respawnPlayer,
    resetCamera,
    dispose,
  };
}
