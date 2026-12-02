/**
 * Babylon.js v9.38.0 Chunk Adapter bridging the preserved Phase 2.2/2.3
 * Entrance, Main Lobby & Upper Gallery prototype into the Phase R2
 * ZoneStreamController and ResourceDisposalTracker.
 */

import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import type { WorldChunkDescriptor } from '../../../../shared/domain/worldMasterplan.ts';
import {
  buildFloorZoneChunkMesh,
  type MegaMallArchitectureSpec,
  type MegaMallMaterialPalette,
} from '../architecture/index.ts';
import {
  buildMallLobbyEnvironment,
  type MallEnvironmentHandle,
  type MallEnvironmentOptions,
} from '../environment/buildMallLobbyEnvironment.ts';
import { PROVISIONAL_ESCALATOR_CONFIG } from '../environment/floors/FloorConfig.ts';
import type { InstancingRegistry } from './LodAndOcclusionPolicy.ts';
import type { ResourceDisposalTracker } from './ResourceDisposalTracker.ts';
import type { LodTier, MountedChunkHandle, WorldChunkAdapter } from './types.ts';

export interface Phase23LobbyMountedHandle extends MountedChunkHandle {
  readonly environment: MallEnvironmentHandle;
  applyEnvironmentSettings: (options: MallEnvironmentOptions) => void;
}

/**
 * Wraps the preserved Phase 2.2/2.3 procedural mall lobby environment inside a
 * standard Phase R2 `WorldChunkAdapter` (`chunk-l1-grand-arrival`) with real
 * GPU disposal tracking and live LOD/visibility hooks.
 */
export function createPhase23LobbyChunkAdapter(
  scene: Scene,
  chunkId: string,
  disposalTracker: ResourceDisposalTracker,
  instancingRegistry: InstancingRegistry,
  initialOptions: MallEnvironmentOptions = {},
  onMount?: (handle: Phase23LobbyMountedHandle) => void,
): WorldChunkAdapter & {
  mount: () => Phase23LobbyMountedHandle;
} {
  return {
    chunkId,
    mount(): Phase23LobbyMountedHandle {
      const environment = buildMallLobbyEnvironment(scene, initialOptions);
      const treadInstances =
        PROVISIONAL_ESCALATOR_CONFIG.stepCount * PROVISIONAL_ESCALATOR_CONFIG.units.length;
      const riserInstances =
        PROVISIONAL_ESCALATOR_CONFIG.stepCount * PROVISIONAL_ESCALATOR_CONFIG.units.length;
      const totalEscalatorInstances = treadInstances + riserInstances;

      instancingRegistry.recordInstances('arch-escalator-step-tread', treadInstances);
      instancingRegistry.recordInstances('arch-escalator-step-riser', riserInstances);

      let disposed = false;

      // Register each owned lobby light individually before the environment root so
      // reverse-order disposal tears down the ShadowGenerator first and guarantees
      // zero orphaned lights when unloading this chunk inside an active Babylon Scene.
      for (const light of environment.lights) {
        disposalTracker.register(
          chunkId,
          'light',
          light.name,
          {
            dispose: () => {
              if (!light.isDisposed()) {
                light.dispose();
              }
            },
          },
          256,
        );
      }

      // Register the environment root bundle in the deterministic disposal tracker
      disposalTracker.register(
        chunkId,
        'transform-node',
        'rezvok-phase23-lobby-environment',
        {
          dispose: () => {
            environment.dispose();
          },
        },
        // Honest conservative estimate for procedural geometry & dynamic signage textures
        environment.meshCount * 2048 + environment.materialCount * 4096,
      );

      const setVisible = (visible: boolean) => {
        if (disposed || scene.isDisposed) {
          return;
        }
        environment.root.setEnabled(visible);
      };

      const setLod = (tier: LodTier) => {
        if (disposed || scene.isDisposed) {
          return;
        }
        // Preserve full architectural visibility for active arrival chunk; only disable if explicitly culled
        environment.root.setEnabled(tier !== 'culled');
      };

      const dispose = () => {
        if (disposed) {
          return;
        }
        disposed = true;
        instancingRegistry.releaseInstances('arch-escalator-step-tread', treadInstances);
        instancingRegistry.releaseInstances('arch-escalator-step-riser', riserInstances);
        disposalTracker.disposeOwner(chunkId);
      };

      const handle: Phase23LobbyMountedHandle = {
        chunkId,
        environment,
        metrics: {
          meshCount: environment.meshCount,
          materialCount: environment.materialCount,
          instancedCount: totalEscalatorInstances,
          instanceBreakdown: {
            treads: treadInstances,
            risers: riserInstances,
            total: totalEscalatorInstances,
          },
          textureCount: 4, // Procedural DynamicTextures in MallSignage
        },
        applyEnvironmentSettings: (next) => environment.applyEnvironmentSettings(next),
        setLod,
        setVisible,
        dispose,
      };
      onMount?.(handle);
      return handle;
    },
  };
}

/**
 * Creates a real Babylon.js streaming `WorldChunkAdapter` for any public
 * multi-floor `(floorId, zoneId)` chunk across `B1`–`L8` (Phase R4), fully
 * tracked by `ResourceDisposalTracker` and `InstancingRegistry`.
 */
export function createMegaMallFloorChunkAdapter(
  scene: Scene,
  descriptor: WorldChunkDescriptor,
  materials: MegaMallMaterialPalette,
  archSpec: MegaMallArchitectureSpec,
  parent: TransformNode,
  disposalTracker: ResourceDisposalTracker,
  instancingRegistry: InstancingRegistry,
): WorldChunkAdapter {
  const { chunkId } = descriptor;

  return {
    chunkId,
    mount(): MountedChunkHandle {
      const built = buildFloorZoneChunkMesh(scene, descriptor, materials, archSpec, parent);

      if (built.instancedCount > 0) {
        instancingRegistry.recordInstances(built.instanceKey, built.instancedCount);
      }

      let disposed = false;

      disposalTracker.register(
        chunkId,
        'transform-node',
        `rezvok-r4-chunk-${chunkId}`,
        {
          dispose: () => {
            built.dispose();
          },
        },
        built.meshCount * 1536 + built.textureCount * 8192,
      );

      const setVisible = (visible: boolean) => {
        if (disposed || scene.isDisposed || built.root.isDisposed()) {
          return;
        }
        built.root.setEnabled(visible);
      };

      const setLod = (tier: LodTier) => {
        if (disposed || scene.isDisposed || built.root.isDisposed()) {
          return;
        }
        built.root.setEnabled(tier !== 'culled');
      };

      const dispose = () => {
        if (disposed) {
          return;
        }
        disposed = true;
        if (built.instancedCount > 0) {
          instancingRegistry.releaseInstances(built.instanceKey, built.instancedCount);
        }
        disposalTracker.disposeOwner(chunkId);
      };

      return {
        chunkId,
        metrics: {
          meshCount: built.meshCount,
          materialCount: 0, // Reuses shared scene-level MegaMallMaterialPalette
          instancedCount: built.instancedCount,
          textureCount: built.textureCount,
        },
        setLod,
        setVisible,
        dispose,
      };
    },
  };
}

