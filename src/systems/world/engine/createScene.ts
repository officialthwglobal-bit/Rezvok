import type { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import type { Engine } from '@babylonjs/core/Engines/engine';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { PointLight } from '@babylonjs/core/Lights/pointLight';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Observer } from '@babylonjs/core/Misc/observable';
import { Scene } from '@babylonjs/core/scene';
import type { FloorId } from '../../../../shared/domain/worldMasterplan.ts';
import { DEFAULT_GUEST_PROFILE, type GuestPlayerProfile } from '../../launcher/types.ts';
import {
  buildOperationalElevators,
  buildOperationalEscalators,
  buildWalkableStaircases,
  createMegaMallMaterialPalette,
  isPublicStreamableFloorChunk,
  OperationalElevatorController,
  PHASE_R4_STATIC_COLLIDERS,
  REZVOK_MEGAMALL_ARCHITECTURE,
  stepMultiFloorPlayerPhysics,
  type ElevatorInteractionState,
} from '../architecture/index.ts';
import {
  buildMegaMallExterior,
  createMallMaterialPalette,
  type MegaMallExteriorHandle,
} from '../environment/index.ts';
import {
  createInitialPlayerState,
  createPlayerCharacter,
  resolveMegaMallLocation,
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
  createMegaMallFloorChunkAdapter,
  createPhase23LobbyChunkAdapter,
  type Phase23LobbyMountedHandle,
} from '../streaming/BabylonChunkAdapters.ts';
import type { WorldRuntimeSettings } from './config.ts';
import { detectSoftwareWebGL } from './createEngine.ts';

export interface WorldSceneMetadata {
  readonly sceneId: string;
  readonly meshCount: number;
  readonly materialCount: number;
  readonly masterplanFloorCount: number;
  readonly masterplanZoneCount: number;
  readonly masterplanChunkCount: number;
  readonly registeredChunkAdapterCount: number;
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
  interactNearestElevator: () => boolean;
  callElevator: (shaftId: string, floorId?: FloorId) => boolean;
  selectElevatorFloor: (shaftId: string, floorId: FloorId) => boolean;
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
 * Non-destructively opens the Phase 2.2 closed north bulkhead meshes inside the
 * mounted lobby root so the player can walk straight through the Grand Concourse
 * Portal (`Z = +14`) into the 8-level Central Grand Atrium without modifying any
 * accepted Phase 2.2/2.3 source modules.
 */
function openLobbyNorthConcoursePortal(lobbyHandle: Phase23LobbyMountedHandle): void {
  const portalBulkheadNames = new Set([
    'lobby-north-wall',
    'lobby-north-concourse-screen',
    'lobby-north-portal-fin--2.75',
    'lobby-north-portal-fin-0',
    'lobby-north-portal-fin-2.75',
  ]);
  for (const mesh of lobbyHandle.environment.root.getChildMeshes(false)) {
    if (portalBulkheadNames.has(mesh.name)) {
      mesh.setEnabled(false);
    }
  }
}

/**
 * Creates the playable 9-level Rezvok Mega Mall scene (Phase R4), integrating:
 *  - Preserved Phase 2.2/2.3 Entrance, Main Lobby & `+4.8m` Legacy Arrival Mezzanine
 *  - Hollow Phase R3 Mega Mall Exterior & Playable Forecourt
 *  - Complete Multi-Floor Architecture (`B1` + `L1–L8`) streamed through 38 modular
 *    chunk adapters (`ZoneStreamController` + `ResourceDisposalTracker` + `InstancingRegistry`)
 *  - Operational Multi-Floor Elevators (`B1–L8`), Animated Escalators (`B1–L8`), and
 *    Real Walkable Dog-Leg Staircases (`B1–L8`)
 *  - Multi-Floor Character Controller, Camera Rig & Unified PC + Android Touch Controls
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
  const archSpec = REZVOK_MEGAMALL_ARCHITECTURE;
  const isMobile = detectMobileViewport();

  // 1. Streaming, Instancing, Asset Cache & Deterministic Disposal Foundation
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

  // 1. Scene-level Global Daylight & Shared Base PBR Materials (survive across all 9 floors B1–L8 even when L1 lobby streams out)
  const sharedBaseMaterials = createMallMaterialPalette(scene);
  disposalTracker.register(
    'phase-r4-base-materials',
    'material',
    'phase-r4-shared-base-materials',
    { dispose: () => sharedBaseMaterials.dispose() },
    sharedBaseMaterials.allMaterials.length * 4096,
  );

  // Ordered first in scene.lights ([0] hemi, [1] sun, [2] playerFill) so maxSimultaneousLights=3 materials ALWAYS stay sunlit across B1–L8
  const globalHemiLight = new HemisphericLight(
    'mall-ambient-skylight',
    new Vector3(0.15, 1, -0.2),
    scene,
  );
  globalHemiLight.intensity = 0.92;
  globalHemiLight.diffuse = new Color3(0.94, 0.96, 1.0);
  globalHemiLight.groundColor = new Color3(0.48, 0.44, 0.39);

  const globalSunKeyLight = new DirectionalLight(
    'mall-sun-key-light',
    new Vector3(0.32, -0.82, 0.48).normalize(),
    scene,
  );
  globalSunKeyLight.position = new Vector3(-16, 26, -24);
  globalSunKeyLight.intensity = 1.55;
  globalSunKeyLight.diffuse = new Color3(1.0, 0.96, 0.9);
  globalSunKeyLight.specular = new Color3(1.0, 0.97, 0.92);

  // Single lightweight player-following architectural fill light illuminating B1 & upper levels cleanly
  const playerFillLight = new PointLight('rezvok-r4-player-fill-light', new Vector3(0, 3.2, -24), scene);
  playerFillLight.diffuse = new Color3(1.0, 0.96, 0.9);
  playerFillLight.specular = new Color3(0.45, 0.43, 0.4);
  playerFillLight.intensity = 14;
  playerFillLight.range = 32;

  disposalTracker.register(
    'phase-r4-lighting',
    'light',
    'rezvok-r4-global-lighting',
    {
      dispose: () => {
        for (const light of [playerFillLight, globalSunKeyLight, globalHemiLight]) {
          if (!light.isDisposed()) {
            light.dispose();
          }
        }
      },
    },
    768,
  );

  // Mount preserved Phase 2.2/2.3 arrival lobby chunk synchronously on frame 0
  const prototypeChunkId = masterplan.phase23Bridge.activePrototypeChunkId;
  const isSoftwareRenderer = detectSoftwareWebGL(canvas);
  const lobbyAdapter = createPhase23LobbyChunkAdapter(
    scene,
    prototypeChunkId,
    disposalTracker,
    instancingRegistry,
    {
      fogStart: initialSettings?.fogStart,
      fogEnd: initialSettings?.fogEnd,
      enableShadows: isSoftwareRenderer ? false : initialSettings?.enableHardwareShadows,
      sharedMaterials: sharedBaseMaterials,
      sharedGlobalLights: {
        hemiLight: globalHemiLight,
        sunKeyLight: globalSunKeyLight,
      },
    },
    openLobbyNorthConcoursePortal,
  );
  streamController.registerAdapter(lobbyAdapter);

  const mountedLobby = streamController.mountCoreChunkSync(
    prototypeChunkId,
  ) as Phase23LobbyMountedHandle;

  // 2. Shared Phase R4 Multi-Floor Architectural Material Palette
  const megaMallMaterials = createMegaMallMaterialPalette(scene, sharedBaseMaterials);
  disposalTracker.register(
    'phase-r4-materials',
    'material',
    'phase-r4-shared-materials',
    { dispose: () => megaMallMaterials.dispose() },
    megaMallMaterials.ownedMaterialCount * 4096,
  );

  // 3. Register all 37 new public multi-floor chunk adapters (B1–L8; 9 restricted BOH chunks stay honestly planned-unimplemented)
  const floorChunksHost = new TransformNode('rezvok-phase-r4-floor-chunks-host', scene);
  let registeredNewAdapters = 0;
  for (const descriptor of masterplan.chunks) {
    if (!isPublicStreamableFloorChunk(descriptor, prototypeChunkId)) {
      continue;
    }
    const adapter = createMegaMallFloorChunkAdapter(
      scene,
      descriptor,
      megaMallMaterials,
      archSpec,
      floorChunksHost,
      disposalTracker,
      instancingRegistry,
    );
    streamController.registerAdapter(adapter);
    registeredNewAdapters += 1;
  }

  // Mount L1 Central Grand Atrium synchronously on frame 0 so sightlines past the Lobby are instant
  streamController.mountCoreChunkSync('chunk-l1-central-grand-atrium');

  // 4. Mount Operational Multi-Floor Vertical Circulation (Elevators, Escalators, Staircases — B1 to L8)
  const verticalHost = new TransformNode('rezvok-phase-r4-vertical-host', scene);
  const elevatorController = new OperationalElevatorController(archSpec);
  const elevatorVisuals = buildOperationalElevators(
    scene,
    megaMallMaterials,
    elevatorController,
    archSpec,
    verticalHost,
  );
  const escalatorVisuals = buildOperationalEscalators(
    scene,
    megaMallMaterials,
    archSpec,
    verticalHost,
  );
  const staircaseVisuals = buildWalkableStaircases(
    scene,
    megaMallMaterials,
    archSpec,
    verticalHost,
  );

  instancingRegistry.recordInstances('r4-operational-escalator-step', escalatorVisuals.instancedStepCount);
  instancingRegistry.recordInstances('r4-walkable-stair-tread', staircaseVisuals.instancedStepCount);

  disposalTracker.register(
    'phase-r4-vertical-circulation',
    'transform-node',
    'phase-r4-vertical-cores',
    {
      dispose: () => {
        instancingRegistry.releaseInstances(
          'r4-operational-escalator-step',
          escalatorVisuals.instancedStepCount,
        );
        instancingRegistry.releaseInstances(
          'r4-walkable-stair-tread',
          staircaseVisuals.instancedStepCount,
        );
        elevatorVisuals.dispose();
        escalatorVisuals.dispose();
        staircaseVisuals.dispose();
        if (!verticalHost.isDisposed()) {
          verticalHost.dispose(false, false);
        }
        if (!floorChunksHost.isDisposed()) {
          floorChunksHost.dispose(false, false);
        }
      },
    },
    (elevatorVisuals.meshCount + escalatorVisuals.meshCount + staircaseVisuals.meshCount) * 1536,
  );

  // 5. Mount Phase R3/R4 Hollow Mega Mall Exterior Architecture around preserved lobby & interior
  const exteriorHost = new TransformNode('rezvok-phase-r3-exterior-host', scene);
  const exteriorHandle: MegaMallExteriorHandle = buildMegaMallExterior(
    scene,
    sharedBaseMaterials,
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
  instancingRegistry.recordInstances('ext-wing-sun-fin', exteriorHandle.instancedCounts.wingSunFins);
  instancingRegistry.recordInstances('ext-plaza-bollard', exteriorHandle.instancedCounts.plazaBollards);
  instancingRegistry.recordInstances('ext-plaza-lamp-post', exteriorHandle.instancedCounts.plazaLampPosts);

  // 6. Playable Character Rig, Multi-Floor Physics State & Camera Rig
  let playerState: PlayerPhysicsState = createInitialPlayerState();
  let activeEscalatorDirection: 'up' | 'down' | null = null;
  let onStaircase = false;
  let latestElevatorInteraction: ElevatorInteractionState = {
    kind: 'none',
    shaftId: null,
    shaftLabel: null,
    currentFloorId: null,
    targetFloorId: null,
    phase: null,
    doorOpenFactor: 0,
    playerFloorId: null,
  };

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

  const cameraRig = new WorldCameraRigController(scene, PHASE_R4_STATIC_COLLIDERS);
  cameraRig.setMaxZ(initialSettings?.cameraMaxZ ?? 240);
  cameraRig.snapToPlayer(playerState);
  playerCharacter.updateAnimation(playerState, 0.016, Boolean(options.reducedMotion));

  let disposed = false;
  let paused = false;
  let reducedMotion = Boolean(options.reducedMotion);

  const buildGameplaySnapshot = (): WorldGameplayHudSnapshot => {
    const camSettings = cameraRig.getSettings();
    const location = resolveMegaMallLocation({
      x: playerState.x,
      y: playerState.y,
      z: playerState.z,
    });
    latestElevatorInteraction = elevatorController.evaluateInteraction(
      { x: playerState.x, y: playerState.y, z: playerState.z },
      location.floorId,
    );
    const streamSnap = streamController.getSnapshot();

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
      location,
      elevator: latestElevatorInteraction,
      activeEscalatorDirection,
      onStaircase,
      mountedChunkCount: streamSnap.mountedChunkIds.length,
      registeredChunkAdapterCount: streamSnap.registeredAdapterCount,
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
    const elevSig = snapshot.elevator
      ? `${snapshot.elevator.kind}:${snapshot.elevator.shaftId}:${snapshot.elevator.currentFloorId}:${snapshot.elevator.targetFloorId}:${snapshot.elevator.phase}`
      : 'none';
    const signature = `${snapshot.cameraMode}|${snapshot.locomotion}|${snapshot.grounded}|${snapshot.pointerLocked}|${snapshot.location.floorId}|${snapshot.location.areaName}|${snapshot.location.isInsideMall}|${elevSig}|${snapshot.activeEscalatorDirection}|${snapshot.onStaircase}|${snapshot.mountedChunkCount}`;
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
    playerCharacter.setVisible(nextMode !== 'first-person');
    emitHudAndTelemetry(true);
  };

  const interactNearestElevator = (): boolean => {
    if (disposed || paused) {
      return false;
    }
    const loc = resolveMegaMallLocation({ x: playerState.x, y: playerState.y, z: playerState.z });
    const interaction = elevatorController.evaluateInteraction(
      { x: playerState.x, y: playerState.y, z: playerState.z },
      loc.floorId,
    );
    if (interaction.kind === 'call-outside' && interaction.shaftId) {
      const ok = elevatorController.callToFloor(interaction.shaftId, loc.floorId);
      emitHudAndTelemetry(true);
      return ok;
    }
    if (interaction.kind === 'inside-cabin' && interaction.shaftId && interaction.currentFloorId) {
      const ok = elevatorController.callToFloor(interaction.shaftId, interaction.currentFloorId);
      emitHudAndTelemetry(true);
      return ok;
    }
    return false;
  };

  const callElevator = (shaftId: string, floorId?: FloorId): boolean => {
    if (disposed) {
      return false;
    }
    const loc = resolveMegaMallLocation({ x: playerState.x, y: playerState.y, z: playerState.z });
    const ok = elevatorController.callToFloor(shaftId, floorId ?? loc.floorId);
    emitHudAndTelemetry(true);
    return ok;
  };

  const selectElevatorFloor = (shaftId: string, floorId: FloorId): boolean => {
    if (disposed) {
      return false;
    }
    const ok = elevatorController.selectDestination(shaftId, floorId);
    emitHudAndTelemetry(true);
    return ok;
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
    onInteractAction: () => {
      if (paused || disposed || cameraRig.getMode() === 'free') {
        return;
      }
      interactNearestElevator();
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
  let lastObserverY = playerState.y;
  let lastObserverZ = playerState.z;
  let observerSyncAccum = 0;
  void streamController.updateObserver({
    x: playerState.x,
    y: playerState.y + 1.6,
    z: playerState.z,
  });

  // 7. Real-Time Multi-Floor Simulation Loop inside Babylon.js onBeforeRenderObservable
  const renderObserver: Observer<Scene> = scene.onBeforeRenderObservable.add(() => {
    if (disposed) {
      return;
    }
    const rawDt = Math.min(Math.max(engine.getDeltaTime() / 1000, 0.001), 0.05);
    const input = inputManager.sampleFrame();

    if (!paused) {
      // Advance operational elevators & animated moving escalators
      elevatorController.step(rawDt);
      elevatorVisuals.syncFromController();
      escalatorVisuals.update(rawDt, reducedMotion, playerState.y);

      const mode = cameraRig.getMode();
      if (mode !== 'free') {
        const stepResult = stepMultiFloorPlayerPhysics(
          playerState,
          input,
          cameraRig.getPlayerControlYaw(),
          rawDt,
          PHASE_R4_STATIC_COLLIDERS,
          archSpec,
          elevatorController,
        );
        activeEscalatorDirection = stepResult.activeEscalatorDirection;
        onStaircase = stepResult.onStaircase;
      } else {
        const stepResult = stepMultiFloorPlayerPhysics(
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
          PHASE_R4_STATIC_COLLIDERS,
          archSpec,
          elevatorController,
        );
        activeEscalatorDirection = stepResult.activeEscalatorDirection;
        onStaircase = stepResult.onStaircase;
      }

      // Gently follow player with architectural fill light across all 9 floors (B1–L8)
      playerFillLight.position.set(playerState.x, playerState.y + 3.0, playerState.z);

      cameraRig.update(playerState, input, rawDt, reducedMotion);
      playerCharacter.updateAnimation(playerState, rawDt, reducedMotion);

      // Update streaming observer cleanly when player travels horizontally OR vertically across floors
      observerSyncAccum += rawDt;
      const movedSq =
        (playerState.x - lastObserverX) * (playerState.x - lastObserverX) +
        (playerState.z - lastObserverZ) * (playerState.z - lastObserverZ);
      const movedY = Math.abs(playerState.y - lastObserverY);
      if (movedSq > 1.44 || movedY > 1.2 || observerSyncAccum >= 0.4) {
        lastObserverX = playerState.x;
        lastObserverY = playerState.y;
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
    activeEscalatorDirection = null;
    onStaircase = false;
    cameraRig.setMode('third-person', playerState);
    cameraRig.snapToPlayer(playerState);
    playerCharacter.setVisible(true);
    playerCharacter.updateAnimation(playerState, 0.016, reducedMotion);
    void streamController.updateObserver({
      x: playerState.x,
      y: playerState.y + 1.6,
      z: playerState.z,
    });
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
        elevatorVisuals.meshCount +
        escalatorVisuals.meshCount +
        staircaseVisuals.meshCount +
        playerCharacter.meshCount,
      materialCount:
        mountedLobby.environment.materialCount +
        megaMallMaterials.ownedMaterialCount +
        exteriorHandle.materialCount +
        playerCharacter.materialCount,
      masterplanFloorCount: masterplan.floors.length,
      masterplanZoneCount: masterplan.zones.length,
      masterplanChunkCount: masterplan.chunks.length,
      registeredChunkAdapterCount: registeredNewAdapters + 1,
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
    interactNearestElevator,
    callElevator,
    selectElevatorFloor,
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
