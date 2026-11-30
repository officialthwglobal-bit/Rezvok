import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera';
import type { Engine } from '@babylonjs/core/Engines/engine';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Scene } from '@babylonjs/core/scene';
import {
  buildMallLobbyEnvironment,
  MALL_INITIAL_CAMERA,
} from '../environment/index.ts';
import type { WorldRuntimeSettings } from './config.ts';

export interface WorldSceneMetadata {
  readonly sceneId: string;
  readonly meshCount: number;
  readonly materialCount: number;
}

export interface WorldSceneHandle {
  readonly scene: Scene;
  readonly camera: ArcRotateCamera;
  readonly metadata: WorldSceneMetadata;
  readonly isDisposed: () => boolean;
  applyRuntimeSettings: (settings: WorldRuntimeSettings) => void;
  resetCamera: () => void;
  dispose: () => void;
}

/**
 * Creates the Rezvok Shopping Mall Entrance, Main Lobby, and Upper Gallery
 * scene with an architectural inspection ArcRotateCamera, live runtime settings
 * support (render distance, sensitivity, quality), and deterministic disposal.
 */
export function createMallLobbyScene(
  engine: Engine,
  canvas: HTMLCanvasElement,
  initialSettings?: WorldRuntimeSettings,
): WorldSceneHandle {
  const scene = new Scene(engine);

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

  const environment = buildMallLobbyEnvironment(scene, {
    fogStart: initialSettings?.fogStart,
    fogEnd: initialSettings?.fogEnd,
    enableShadows: initialSettings?.enableHardwareShadows,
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
    environment.applyEnvironmentSettings({
      fogStart: settings.fogStart,
      fogEnd: settings.fogEnd,
      enableShadows: settings.enableHardwareShadows,
    });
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
    environment.dispose();
    scene.dispose();
  };

  return {
    scene,
    camera,
    metadata: {
      sceneId: environment.sceneId,
      meshCount: environment.meshCount,
      materialCount: environment.materialCount,
    },
    isDisposed: () => disposed,
    applyRuntimeSettings,
    resetCamera,
    dispose,
  };
}

