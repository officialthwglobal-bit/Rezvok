export {
  computeHardwareScalingLevel,
  createEngineLifecycleTracker,
  WORLD_ENGINE_LIMITS,
  WorldEngineInitError,
  worldEngineTracker,
  type EngineRegistrySnapshot,
  type ScalingInput,
} from './config.ts';
export {
  createWorldEngine,
  isWebGLAvailable,
  type WorldEngineHandle,
  type WorldEngineOptions,
} from './createEngine.ts';
export {
  createMallLobbyScene,
  type WorldSceneHandle,
  type WorldSceneMetadata,
} from './createScene.ts';
export { WorldCanvas } from './WorldCanvas.tsx';
