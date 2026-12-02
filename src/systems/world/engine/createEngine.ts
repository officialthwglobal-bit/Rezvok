import { Engine } from '@babylonjs/core/Engines/engine';
import type { Scene } from '@babylonjs/core/scene';
import {
  computeHardwareScalingLevel,
  WorldEngineInitError,
  worldEngineTracker,
} from './config.ts';

import type { GraphicsQuality, RenderScalePreset } from '../../launcher/types.ts';

export interface EngineScalingProfile {
  readonly graphicsQuality?: GraphicsQuality;
  readonly renderScale?: RenderScalePreset;
}

export interface WorldEngineOptions {
  readonly onContextLost?: () => void;
  readonly onContextRestored?: () => void;
  readonly scalingProfile?: EngineScalingProfile;
}

export interface WorldEngineHandle {
  readonly id: number;
  readonly engine: Engine;
  readonly isDisposed: () => boolean;
  startRenderLoop: (scene: Scene) => void;
  stopRenderLoop: () => void;
  updateScalingProfile: (profile: EngineScalingProfile) => void;
  resize: () => void;
  dispose: () => void;
}

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  return (
    'ontouchstart' in window ||
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0)
  );
}

export function detectSoftwareWebGL(canvas: HTMLCanvasElement): boolean {
  try {
    const gl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ??
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false });
    if (!gl) return false;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = dbg
      ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) ?? '')
      : String(gl.getParameter(gl.RENDERER) ?? '');
    return /swiftshader|llvmpipe|software|basic render driver/i.test(renderer);
  } catch {
    return false;
  }
}

export function isWebGLAvailable(canvas: HTMLCanvasElement): boolean {
  try {
    const gl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ??
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false });
    return gl !== null;
  } catch {
    return false;
  }
}

/**
 * Initializes a single Babylon.js Engine bound to the given canvas with
 * conservative DPR scaling, visibility-aware rendering, resize observation,
 * and idempotent resource disposal.
 */
export function createWorldEngine(
  canvas: HTMLCanvasElement,
  options: WorldEngineOptions = {},
): WorldEngineHandle {
  if (!isWebGLAvailable(canvas)) {
    throw new WorldEngineInitError(
      'WEBGL_UNAVAILABLE',
      'WebGL is unavailable in this browser or device environment.',
    );
  }

  let engine: Engine;
  try {
    engine = new Engine(
      canvas,
      true,
      {
        preserveDrawingBuffer: false,
        stencil: true,
        antialias: true,
        powerPreference: 'high-performance',
        failIfMajorPerformanceCaveat: false,
      },
      false,
    );
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Unknown initialization error.';
    throw new WorldEngineInitError(
      'ENGINE_INIT_FAILED',
      `Failed to initialize Babylon.js WebGL engine: ${detail}`,
    );
  }

  const isSoftwareRenderer = detectSoftwareWebGL(canvas);
  const instanceId = worldEngineTracker.register();
  let disposed = false;
  let activeScene: Scene | null = null;
  let renderLoopRunning = false;
  let softwareTimerId: ReturnType<typeof setTimeout> | null = null;
  let currentScalingProfile: EngineScalingProfile = options.scalingProfile ?? {};

  const applyConservativeScaling = () => {
    if (disposed) {
      return;
    }
    const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : canvas.clientWidth;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio : 1;
    let scalingLevel = computeHardwareScalingLevel({
      devicePixelRatio: dpr,
      viewportWidth,
      isTouchDevice: detectTouchDevice(),
      graphicsQuality: currentScalingProfile.graphicsQuality,
      renderScale: currentScalingProfile.renderScale,
    });
    if (isSoftwareRenderer) {
      scalingLevel = Math.max(scalingLevel, 2.25);
    }
    engine.setHardwareScalingLevel(scalingLevel);
  };

  const resize = () => {
    if (disposed) {
      return;
    }
    applyConservativeScaling();
    engine.resize();
  };

  const updateScalingProfile = (profile: EngineScalingProfile) => {
    currentScalingProfile = profile;
    resize();
  };

  const stopRenderLoop = () => {
    if (disposed || !renderLoopRunning) {
      return;
    }
    if (softwareTimerId !== null) {
      clearTimeout(softwareTimerId);
      softwareTimerId = null;
    }
    engine.stopRenderLoop();
    renderLoopRunning = false;
  };

  const startRenderLoop = (scene: Scene) => {
    if (disposed) {
      return;
    }
    activeScene = scene;
    if (typeof document !== 'undefined' && document.hidden) {
      return;
    }
    if (renderLoopRunning) {
      stopRenderLoop();
    }
    renderLoopRunning = true;

    if (isSoftwareRenderer) {
      // Cooperative software-WebGL pacing: yields a short slice between CPU-rendered frames
      // so DOM input, React HUD updates, and compositor paint never starve on SwiftShader.
      const tickSoftwareFrame = () => {
        if (disposed || !renderLoopRunning || !activeScene || activeScene.isDisposed) {
          return;
        }
        engine.beginFrame();
        activeScene.render();
        engine.endFrame();
        softwareTimerId = setTimeout(tickSoftwareFrame, 110);
      };
      softwareTimerId = setTimeout(tickSoftwareFrame, 0);
      return;
    }

    engine.runRenderLoop(() => {
      if (disposed || !activeScene || activeScene.isDisposed) {
        return;
      }
      activeScene.render();
    });
  };

  const handleVisibilityChange = () => {
    if (disposed || !activeScene) {
      return;
    }
    if (document.hidden) {
      stopRenderLoop();
    } else {
      startRenderLoop(activeScene);
    }
  };

  const handleContextLost = (event: Event) => {
    event.preventDefault();
    stopRenderLoop();
    options.onContextLost?.();
  };

  const handleContextRestored = () => {
    options.onContextRestored?.();
    if (!disposed && activeScene) {
      resize();
      startRenderLoop(activeScene);
    }
  };

  applyConservativeScaling();

  if (typeof window !== 'undefined') {
    window.addEventListener('resize', resize);
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }
  canvas.addEventListener('webglcontextlost', handleContextLost, false);
  canvas.addEventListener('webglcontextrestored', handleContextRestored, false);

  let resizeObserver: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      resize();
    });
    resizeObserver.observe(canvas);
  }

  const dispose = () => {
    if (disposed) {
      return;
    }
    stopRenderLoop();
    disposed = true;
    activeScene = null;

    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', resize);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }
    canvas.removeEventListener('webglcontextlost', handleContextLost, false);
    canvas.removeEventListener('webglcontextrestored', handleContextRestored, false);

    resizeObserver?.disconnect();
    resizeObserver = null;

    engine.dispose();
    worldEngineTracker.release(instanceId);
  };

  return {
    id: instanceId,
    engine,
    isDisposed: () => disposed,
    startRenderLoop,
    stopRenderLoop,
    updateScalingProfile,
    resize,
    dispose,
  };
}
