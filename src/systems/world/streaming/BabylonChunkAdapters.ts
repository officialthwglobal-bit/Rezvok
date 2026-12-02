/**
 * Babylon.js v9.38.0 Chunk Adapter bridging the preserved Phase 2.2/2.3
 * Entrance, Main Lobby & Upper Gallery prototype into the Phase R2
 * ZoneStreamController and ResourceDisposalTracker.
 */

import type { Scene } from '@babylonjs/core/scene';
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
): WorldChunkAdapter & {
  mount: () => Phase23LobbyMountedHandle;
} {
  return {
    chunkId,
    mount(): Phase23LobbyMountedHandle {
      const environment = buildMallLobbyEnvironment(scene, initialOptions);
      const escalatorInstances =
        PROVISIONAL_ESCALATOR_CONFIG.stepCount * PROVISIONAL_ESCALATOR_CONFIG.units.length;

      instancingRegistry.recordInstances('arch-escalator-step-tread', escalatorInstances);

      let disposed = false;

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
        instancingRegistry.releaseInstances('arch-escalator-step-tread', escalatorInstances);
        disposalTracker.disposeOwner(chunkId);
      };

      return {
        chunkId,
        environment,
        metrics: {
          meshCount: environment.meshCount,
          materialCount: environment.materialCount,
          instancedCount: escalatorInstances,
          textureCount: 4, // Procedural DynamicTextures in MallSignage
        },
        applyEnvironmentSettings: (next) => environment.applyEnvironmentSettings(next),
        setLod,
        setVisible,
        dispose,
      };
    },
  };
}
