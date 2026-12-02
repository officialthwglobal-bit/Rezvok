/**
 * Pure configuration and lifecycle tracking utilities for the Rezvok World
 * Babylon.js engine foundation.
 *
 * Kept free of Babylon.js imports so unit tests can execute cleanly in Node.
 */

import type {
  GraphicsQuality,
  LauncherSettings,
  RenderDistancePreset,
  RenderScalePreset,
} from '../../launcher/types.ts';

export interface ScalingInput {
  readonly devicePixelRatio: number;
  readonly viewportWidth: number;
  readonly isTouchDevice: boolean;
  readonly graphicsQuality?: GraphicsQuality;
  readonly renderScale?: RenderScalePreset;
}

export interface WorldRuntimeSettings {
  readonly graphicsQuality: GraphicsQuality;
  readonly renderDistance: RenderDistancePreset;
  readonly renderScale: RenderScalePreset;
  readonly mouseSensitivity: number;
  readonly touchSensitivity: number;
  readonly cameraMaxZ: number;
  readonly fogStart: number;
  readonly fogEnd: number;
  readonly enableHardwareShadows: boolean;
  readonly angularSensibility: number;
  readonly wheelDeltaPercentage: number;
  readonly pinchPrecision: number;
}

export const WORLD_ENGINE_LIMITS = {
  maxDesktopDpr: 2.0,
  maxMobileDpr: 1.5,
  mobileBreakpointPx: 768,
  minDpr: 1.0,
  minScaledDpr: 0.65,
} as const;

const RENDER_DISTANCE_PARAMS: Readonly<
  Record<RenderDistancePreset, { readonly maxZ: number; readonly fogStart: number; readonly fogEnd: number }>
> = {
  near: { maxZ: 140, fogStart: 64, fogEnd: 132 },
  standard: { maxZ: 220, fogStart: 108, fogEnd: 210 },
  far: { maxZ: 290, fogStart: 148, fogEnd: 275 },
};

export function resolveWorldRuntimeSettings(settings: LauncherSettings): WorldRuntimeSettings {
  const distance = RENDER_DISTANCE_PARAMS[settings.renderDistance];
  const mouseSens = Math.min(2, Math.max(0.5, settings.mouseSensitivity));
  const touchSens = Math.min(2, Math.max(0.5, settings.touchSensitivity));

  return {
    graphicsQuality: settings.graphicsQuality,
    renderDistance: settings.renderDistance,
    renderScale: settings.renderScale,
    mouseSensitivity: mouseSens,
    touchSensitivity: touchSens,
    cameraMaxZ: distance.maxZ,
    fogStart: distance.fogStart,
    fogEnd: distance.fogEnd,
    enableHardwareShadows: settings.graphicsQuality === 'high',
    angularSensibility: Math.round(1000 / mouseSens),
    wheelDeltaPercentage: Number((0.025 * mouseSens).toFixed(4)),
    pinchPrecision: Math.round(24 / touchSens),
  };
}

/**
 * Computes Babylon.js hardwareScalingLevel (= 1 / effectiveDpr) while capping
 * rendering resolution conservatively on mobile/touch viewports and honoring
 * user-selected graphics quality and render scale settings.
 */
export function computeHardwareScalingLevel(input: ScalingInput): number {
  const rawDpr =
    Number.isFinite(input.devicePixelRatio) && input.devicePixelRatio > 0
      ? input.devicePixelRatio
      : WORLD_ENGINE_LIMITS.minDpr;

  const isMobileProfile =
    input.isTouchDevice || input.viewportWidth < WORLD_ENGINE_LIMITS.mobileBreakpointPx;
  const baseCap = isMobileProfile
    ? WORLD_ENGINE_LIMITS.maxMobileDpr
    : WORLD_ENGINE_LIMITS.maxDesktopDpr;

  let qualityCap: number = baseCap;
  if (input.graphicsQuality === 'low') {
    qualityCap = 1.0;
  } else if (input.graphicsQuality === 'medium') {
    qualityCap = isMobileProfile ? 1.25 : 1.5;
  }

  const baseDpr = Math.min(Math.max(rawDpr, WORLD_ENGINE_LIMITS.minDpr), qualityCap);
  const scaleMultiplier =
    typeof input.renderScale === 'number' && Number.isFinite(input.renderScale)
      ? Math.min(1.25, Math.max(0.75, input.renderScale))
      : 1;

  const effectiveDpr = Math.min(
    Math.max(baseDpr * scaleMultiplier, WORLD_ENGINE_LIMITS.minScaledDpr),
    baseCap,
  );
  return 1 / effectiveDpr;
}

export class WorldEngineInitError extends Error {
  readonly code: 'WEBGL_UNAVAILABLE' | 'ENGINE_INIT_FAILED';

  constructor(code: 'WEBGL_UNAVAILABLE' | 'ENGINE_INIT_FAILED', message: string) {
    super(message);
    this.name = 'WorldEngineInitError';
    this.code = code;
  }
}

export interface EngineRegistrySnapshot {
  readonly activeInstances: number;
  readonly totalCreated: number;
  readonly totalDisposed: number;
}

/**
 * Tracks active Babylon.js engine handles to guarantee single-instance ownership
 * per mounted canvas and deterministic disposal across React StrictMode remounts.
 */
export function createEngineLifecycleTracker() {
  const activeIds = new Set<number>();
  let nextId = 1;
  let totalCreated = 0;
  let totalDisposed = 0;

  return {
    register(): number {
      const id = nextId++;
      activeIds.add(id);
      totalCreated += 1;
      return id;
    },
    release(id: number): boolean {
      if (!activeIds.has(id)) {
        return false;
      }
      activeIds.delete(id);
      totalDisposed += 1;
      return true;
    },
    getSnapshot(): EngineRegistrySnapshot {
      return {
        activeInstances: activeIds.size,
        totalCreated,
        totalDisposed,
      };
    },
  };
}

export const worldEngineTracker = createEngineLifecycleTracker();
