import { useEffect, useRef, useState } from 'react';
import { ErrorState } from '@/design-system/index.ts';
import { useLauncherStore } from '@/systems/launcher/store.ts';
import type { WorldGameplayHudSnapshot } from '../gameplay/index.ts';
import {
  resolveWorldRuntimeSettings,
  WorldEngineInitError,
  worldEngineTracker,
} from './config.ts';
import { createWorldEngine, type WorldEngineHandle } from './createEngine.ts';
import { createMallLobbyScene, type WorldSceneHandle } from './createScene.ts';

type EngineViewState =
  | { readonly status: 'initializing' }
  | { readonly status: 'ready' }
  | { readonly status: 'error'; readonly code: string; readonly message: string };

export interface WorldCanvasProps {
  readonly paused: boolean;
  readonly onHudUpdate: (snapshot: WorldGameplayHudSnapshot) => void;
  readonly onRequestPauseToggle: () => void;
  readonly onSceneReady: (handle: WorldSceneHandle | null) => void;
}

/**
 * Isolated full-viewport React canvas host for Rezvok World's playable
 * Babylon.js engine (Phase R3).
 *
 * StrictMode-safe: always disposes previous scene & engine instances on cleanup,
 * applies live Graphics/Controls settings and GuestPlayerProfile appearance
 * without tearing down the engine, and never triggers 60Hz React re-renders.
 */
export function WorldCanvas({
  paused,
  onHudUpdate,
  onRequestPauseToggle,
  onSceneReady,
}: WorldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineHandleRef = useRef<WorldEngineHandle | null>(null);
  const sceneHandleRef = useRef<WorldSceneHandle | null>(null);

  const settings = useLauncherStore((state) => state.settings);
  const profile = useLauncherStore((state) => state.profile);

  const initialSettingsRef = useRef(settings);
  const initialProfileRef = useRef(profile);
  const onHudUpdateRef = useRef(onHudUpdate);
  const onRequestPauseToggleRef = useRef(onRequestPauseToggle);
  const onSceneReadyRef = useRef(onSceneReady);

  onHudUpdateRef.current = onHudUpdate;
  onRequestPauseToggleRef.current = onRequestPauseToggle;
  onSceneReadyRef.current = onSceneReady;

  const [viewState, setViewState] = useState<EngineViewState>({ status: 'initializing' });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    let engineHandle: WorldEngineHandle | null = null;
    let sceneHandle: WorldSceneHandle | null = null;

    const runtime = resolveWorldRuntimeSettings(initialSettingsRef.current);

    const writeTelemetry = (snapshot?: WorldGameplayHudSnapshot) => {
      if (!sceneHandle || sceneHandle.isDisposed()) {
        return;
      }
      const latestRuntime = resolveWorldRuntimeSettings(useLauncherStore.getState().settings);
      const streamSnapshot = sceneHandle.getStreamSnapshot();
      const disposalSnapshot = sceneHandle.getDisposalSnapshot();
      const gameplay = snapshot ?? sceneHandle.getGameplaySnapshot();

      canvas.dataset.sceneId = sceneHandle.metadata.sceneId;
      canvas.dataset.meshCount = String(sceneHandle.metadata.meshCount);
      canvas.dataset.materialCount = String(sceneHandle.metadata.materialCount);
      canvas.dataset.exteriorInstancedMeshes = String(
        sceneHandle.metadata.exteriorInstancedMeshes,
      );
      canvas.dataset.masterplanFloors = String(sceneHandle.metadata.masterplanFloorCount);
      canvas.dataset.masterplanZones = String(sceneHandle.metadata.masterplanZoneCount);
      canvas.dataset.masterplanChunks = String(sceneHandle.metadata.masterplanChunkCount);
      canvas.dataset.activeFloor = streamSnapshot.activeFloorId;
      canvas.dataset.mountedChunks = streamSnapshot.mountedChunkIds.join(',');
      canvas.dataset.trackedResources = String(disposalSnapshot.activeCount);
      canvas.dataset.activeEngines = String(worldEngineTracker.getSnapshot().activeInstances);
      canvas.dataset.graphicsQuality = latestRuntime.graphicsQuality;
      canvas.dataset.renderDistance = latestRuntime.renderDistance;
      canvas.dataset.renderScale = String(latestRuntime.renderScale);
      canvas.dataset.mouseSensitivity = latestRuntime.mouseSensitivity.toFixed(1);
      canvas.dataset.cameraMaxZ = String(sceneHandle.camera.maxZ);

      // Phase R3/R4 playable & multi-floor vertical circulation telemetry (updated directly on DOM without React re-renders)
      canvas.dataset.cameraMode = gameplay.cameraMode;
      canvas.dataset.playerX = gameplay.position.x.toFixed(2);
      canvas.dataset.playerY = gameplay.position.y.toFixed(2);
      canvas.dataset.playerZ = gameplay.position.z.toFixed(2);
      canvas.dataset.playerFloor = gameplay.location.floorId;
      canvas.dataset.playerLocomotion = gameplay.locomotion;
      canvas.dataset.playerGrounded = String(gameplay.grounded);
      canvas.dataset.playerInside = String(gameplay.location.isInsideMall);
      canvas.dataset.playerArea = gameplay.location.areaName;
      canvas.dataset.pointerLocked = String(gameplay.pointerLocked);
      canvas.dataset.elevatorKind = gameplay.elevator?.kind ?? 'none';
      canvas.dataset.elevatorShaft = gameplay.elevator?.shaftId ?? '';
      canvas.dataset.elevatorState = gameplay.elevator?.phase ?? 'idle';
      canvas.dataset.elevatorFloor = gameplay.elevator?.currentFloorId ?? '';
      canvas.dataset.onEscalator = gameplay.activeEscalatorDirection ?? 'none';
      canvas.dataset.onStaircase = String(Boolean(gameplay.onStaircase));
      canvas.dataset.mountedChunkCount = String(streamSnapshot.mountedChunkIds.length);
      canvas.dataset.registeredChunkAdapters = String(streamSnapshot.registeredAdapterCount);
      canvas.dataset.cameraPosX = sceneHandle.camera.position.x.toFixed(2);
      canvas.dataset.cameraPosY = sceneHandle.camera.position.y.toFixed(2);
      canvas.dataset.cameraPosZ = sceneHandle.camera.position.z.toFixed(2);
    };

    try {
      engineHandle = createWorldEngine(canvas, {
        scalingProfile: {
          graphicsQuality: runtime.graphicsQuality,
          renderScale: runtime.renderScale,
        },
        onContextLost: () => {
          setViewState({
            status: 'error',
            code: 'WEBGL_CONTEXT_LOST',
            message:
              'The browser WebGL graphics context was interrupted. Reload the page or return to Rezvok World to reinitialize.',
          });
        },
        onContextRestored: () => {
          setViewState({ status: 'ready' });
        },
      });
      engineHandleRef.current = engineHandle;

      sceneHandle = createMallLobbyScene(engineHandle.engine, canvas, {
        initialSettings: runtime,
        initialProfile: initialProfileRef.current,
        reducedMotion: initialSettingsRef.current.motionPreference === 'reduce',
        onHudUpdate: (snapshot) => {
          onHudUpdateRef.current(snapshot);
        },
        onTelemetryFrame: (snapshot) => {
          writeTelemetry(snapshot);
        },
        onRequestPauseToggle: () => {
          onRequestPauseToggleRef.current();
        },
      });
      sceneHandleRef.current = sceneHandle;
      onSceneReadyRef.current(sceneHandle);

      engineHandle.startRenderLoop(sceneHandle.scene);
      engineHandle.resize();

      writeTelemetry(sceneHandle.getGameplaySnapshot());
      setViewState({ status: 'ready' });

      return () => {
        onSceneReadyRef.current(null);
        sceneHandleRef.current = null;
        engineHandleRef.current = null;
        sceneHandle?.dispose();
        engineHandle?.dispose();
        canvas.dataset.activeEngines = String(worldEngineTracker.getSnapshot().activeInstances);
      };
    } catch (error) {
      sceneHandle?.dispose();
      engineHandle?.dispose();
      sceneHandleRef.current = null;
      engineHandleRef.current = null;
      onSceneReadyRef.current(null);

      if (error instanceof WorldEngineInitError) {
        setViewState({
          status: 'error',
          code: error.code,
          message: error.message,
        });
      } else {
        setViewState({
          status: 'error',
          code: 'ENGINE_INIT_FAILED',
          message: 'Unable to initialize the 3D engine in this browser environment.',
        });
      }

      return () => {
        sceneHandleRef.current = null;
        engineHandleRef.current = null;
      };
    }
  }, []);

  // Sync paused state into simulation & input controller
  useEffect(() => {
    sceneHandleRef.current?.setPaused(paused);
  }, [paused]);

  // Apply updated Graphics / Controls settings dynamically without engine teardown
  useEffect(() => {
    const runtime = resolveWorldRuntimeSettings(settings);
    engineHandleRef.current?.updateScalingProfile({
      graphicsQuality: runtime.graphicsQuality,
      renderScale: runtime.renderScale,
    });
    sceneHandleRef.current?.applyRuntimeSettings(runtime);
    sceneHandleRef.current?.setReducedMotion(settings.motionPreference === 'reduce');

    const canvas = canvasRef.current;
    if (canvas) {
      canvas.dataset.graphicsQuality = runtime.graphicsQuality;
      canvas.dataset.renderDistance = runtime.renderDistance;
      canvas.dataset.renderScale = String(runtime.renderScale);
      canvas.dataset.mouseSensitivity = runtime.mouseSensitivity.toFixed(1);
      if (sceneHandleRef.current && !sceneHandleRef.current.isDisposed()) {
        canvas.dataset.cameraMaxZ = String(sceneHandleRef.current.camera.maxZ);
      }
    }
  }, [settings]);

  // Apply Launcher GuestPlayerProfile appearance updates live into the 3D character
  useEffect(() => {
    sceneHandleRef.current?.applyPlayerProfile(profile);
  }, [profile]);

  if (viewState.status === 'error') {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#0b0e14] p-6">
        <div className="max-w-lg">
          <ErrorState
            code={viewState.code}
            title="3D Viewport Unavailable"
            description={`${viewState.message} Rezvok World requires WebGL support to render the 3D mall environment.`}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="world-viewport-container"
      data-engine-state={viewState.status}
      className="relative h-full w-full overflow-hidden bg-[#0b0e14]"
    >
      <canvas
        ref={canvasRef}
        data-testid="rezvok-world-canvas"
        aria-label="Rezvok Mega Mall playable 3D viewport"
        className="block h-full w-full touch-none outline-none"
      />

      {viewState.status === 'initializing' ? (
        <div
          role="status"
          aria-live="polite"
          className="absolute inset-0 z-30 flex items-center justify-center bg-[#0c1018]"
        >
          <p className="text-sm font-medium text-[#9aa6bc]">
            Entering Rezvok Mega Mall…
          </p>
        </div>
      ) : null}
    </div>
  );
}
