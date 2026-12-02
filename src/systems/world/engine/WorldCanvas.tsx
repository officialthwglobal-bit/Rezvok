import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Button, ErrorState } from '@/design-system/index.ts';
import { useLauncherStore } from '@/systems/launcher/store.ts';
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

/**
 * Isolated React canvas host for Rezvok World's Babylon.js engine.
 * StrictMode-safe: always disposes previous scene & engine instances on cleanup,
 * applies live Graphics/Controls settings without tearing down the engine,
 * and never triggers React re-renders inside the Babylon render loop.
 */
export function WorldCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineHandleRef = useRef<WorldEngineHandle | null>(null);
  const sceneHandleRef = useRef<WorldSceneHandle | null>(null);
  const settings = useLauncherStore((state) => state.settings);
  const initialSettingsRef = useRef(settings);
  const [viewState, setViewState] = useState<EngineViewState>({ status: 'initializing' });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    let engineHandle: WorldEngineHandle | null = null;
    let sceneHandle: WorldSceneHandle | null = null;

    const runtime = resolveWorldRuntimeSettings(initialSettingsRef.current);

    const syncTelemetry = () => {
      if (!sceneHandle || sceneHandle.isDisposed()) {
        return;
      }
      const latestRuntime = resolveWorldRuntimeSettings(useLauncherStore.getState().settings);
      const streamSnapshot = sceneHandle.getStreamSnapshot();
      const disposalSnapshot = sceneHandle.getDisposalSnapshot();
      canvas.dataset.sceneId = sceneHandle.metadata.sceneId;
      canvas.dataset.meshCount = String(sceneHandle.metadata.meshCount);
      canvas.dataset.materialCount = String(sceneHandle.metadata.materialCount);
      canvas.dataset.masterplanFloors = String(sceneHandle.metadata.masterplanFloorCount);
      canvas.dataset.masterplanZones = String(sceneHandle.metadata.masterplanZoneCount);
      canvas.dataset.masterplanChunks = String(sceneHandle.metadata.masterplanChunkCount);
      canvas.dataset.activeFloor = streamSnapshot.activeFloorId;
      canvas.dataset.mountedChunks = streamSnapshot.mountedChunkIds.join(',');
      canvas.dataset.trackedResources = String(disposalSnapshot.activeCount);
      canvas.dataset.cameraAlpha = sceneHandle.camera.alpha.toFixed(3);
      canvas.dataset.cameraBeta = sceneHandle.camera.beta.toFixed(3);
      canvas.dataset.cameraRadius = sceneHandle.camera.radius.toFixed(2);
      canvas.dataset.activeEngines = String(worldEngineTracker.getSnapshot().activeInstances);
      canvas.dataset.graphicsQuality = latestRuntime.graphicsQuality;
      canvas.dataset.renderDistance = latestRuntime.renderDistance;
      canvas.dataset.renderScale = String(latestRuntime.renderScale);
      canvas.dataset.mouseSensitivity = latestRuntime.mouseSensitivity.toFixed(1);
      canvas.dataset.cameraMaxZ = String(sceneHandle.camera.maxZ);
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

      sceneHandle = createMallLobbyScene(engineHandle.engine, canvas, runtime);
      sceneHandleRef.current = sceneHandle;
      engineHandle.startRenderLoop(sceneHandle.scene);
      engineHandle.resize();

      const cameraObserver = sceneHandle.camera.onViewMatrixChangedObservable.add(syncTelemetry);
      syncTelemetry();
      setViewState({ status: 'ready' });

      return () => {
        if (sceneHandle && !sceneHandle.isDisposed() && cameraObserver) {
          sceneHandle.camera.onViewMatrixChangedObservable.remove(cameraObserver);
        }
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

  // Apply updated Graphics / Controls settings dynamically without engine teardown
  useEffect(() => {
    const runtime = resolveWorldRuntimeSettings(settings);
    engineHandleRef.current?.updateScalingProfile({
      graphicsQuality: runtime.graphicsQuality,
      renderScale: runtime.renderScale,
    });
    sceneHandleRef.current?.applyRuntimeSettings(runtime);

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

  if (viewState.status === 'error') {
    return (
      <ErrorState
        code={viewState.code}
        title="3D Viewport Unavailable"
        description={`${viewState.message} Rezvok World requires WebGL support to render the 3D mall environment.`}
      />
    );
  }

  return (
    <div
      data-testid="world-viewport-container"
      data-engine-state={viewState.status}
      className="overflow-hidden border border-white/10 bg-[#0d111a]"
    >
      <div className="relative h-[420px] w-full sm:h-[520px] lg:h-[calc(100vh-12rem)] lg:min-h-[540px]">
        <canvas
          ref={canvasRef}
          data-testid="rezvok-world-canvas"
          aria-label="Rezvok Shopping Mall Entrance and Main Lobby 3D viewport"
          className="block h-full w-full touch-none outline-none"
        />

        {viewState.status === 'initializing' ? (
          <div
            role="status"
            aria-live="polite"
            className="absolute inset-0 flex items-center justify-center bg-[#0c1018]"
          >
            <p className="text-sm font-medium text-[#9aa6bc]">
              Initializing Rezvok Mall Entrance &amp; Main Lobby…
            </p>
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#121722] px-4 py-3 sm:px-5">
        <p className="text-xs text-[#9aa6bc]">
          Drag to orbit · Scroll / W &amp; S to zoom · A &amp; D to turn · R to reset camera
        </p>

        <Button
          variant="inverse"
          size="sm"
          onClick={() => sceneHandleRef.current?.resetCamera()}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset Camera</span>
        </Button>
      </div>
    </div>
  );
}

