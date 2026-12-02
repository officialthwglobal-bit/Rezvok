/**
 * Zone-Based World Streaming Controller (Phase R2).
 *
 * Orchestrates modular chunk loading, hysteresis-buffered unloading, LOD tier
 * assignment, occlusion visibility updates, and deterministic disposal across
 * the 9-floor Rezvok Mega Mall masterplan without ever loading the full mall
 * monolithically.
 *
 * Honesty rule: Chunks without a registered renderer adapter remain explicitly
 * `'planned-unimplemented'` — never pretended to be downloaded or rendered.
 */

import {
  computeFloorDistance,
  type WorldChunkDescriptor,
  type WorldCoordinatePoint,
} from '../../../../shared/domain/worldMasterplan.ts';
import {
  getFloorById,
  getZonesContainingPoint,
  resolveFloorAtElevation,
  type MegaMallMasterplan,
} from '../masterplan/index.ts';
import { evaluateChunkVisibility } from './LodAndOcclusionPolicy.ts';
import type {
  ChunkLifecycleState,
  ChunkRuntimeStatus,
  LodTier,
  MountedChunkHandle,
  StreamingPolicyConfig,
  WorldChunkAdapter,
  ZoneStreamSnapshot,
} from './types.ts';

interface InternalChunkState {
  readonly descriptor: WorldChunkDescriptor;
  state: ChunkLifecycleState;
  lodTier: LodTier;
  visible: boolean;
  distanceMeters: number;
  handle: MountedChunkHandle | null;
  errorMessage: string | null;
  mountGeneration: number;
  abortController: AbortController | null;
}

export class ZoneStreamController {
  private readonly masterplan: MegaMallMasterplan;
  private policy: StreamingPolicyConfig;
  private readonly adapters = new Map<string, WorldChunkAdapter>();
  private readonly chunkStates = new Map<string, InternalChunkState>();
  private lastObserver: WorldCoordinatePoint = { x: 0, y: 1.7, z: -4 };
  private disposed = false;

  constructor(masterplan: MegaMallMasterplan, initialPolicy: StreamingPolicyConfig) {
    this.masterplan = masterplan;
    this.policy = initialPolicy;

    for (const descriptor of masterplan.chunks) {
      this.chunkStates.set(descriptor.chunkId, {
        descriptor,
        state: 'planned-unimplemented',
        lodTier: 'culled',
        visible: false,
        distanceMeters: Number.POSITIVE_INFINITY,
        handle: null,
        errorMessage: null,
        mountGeneration: 0,
        abortController: null,
      });
    }
  }

  /**
   * Registers a genuine 3D chunk renderer adapter for a specific masterplan chunk ID.
   */
  public registerAdapter(adapter: WorldChunkAdapter): void {
    if (this.disposed) {
      return;
    }
    const entry = this.chunkStates.get(adapter.chunkId);
    if (!entry) {
      throw new Error(`Cannot register adapter for unknown chunk "${adapter.chunkId}".`);
    }
    this.adapters.set(adapter.chunkId, adapter);
    if (entry.state === 'planned-unimplemented') {
      entry.state = 'unloaded';
    }
  }

  /**
   * Synchronously mounts a registered synchronous core chunk (such as the
   * procedural Phase 2.2/2.3 arrival lobby shell) on frame 0 without async delay.
   */
  public mountCoreChunkSync(chunkId: string): MountedChunkHandle {
    const entry = this.chunkStates.get(chunkId);
    const adapter = this.adapters.get(chunkId);
    if (!entry || !adapter) {
      throw new Error(`No registered adapter found for core chunk "${chunkId}".`);
    }
    if (entry.handle) {
      return entry.handle;
    }

    if (entry.state === 'loading') {
      this.cancelPendingMount(entry);
    }

    entry.mountGeneration += 1;
    const result = adapter.mount(entry.descriptor);
    if (result instanceof Promise) {
      throw new Error(`Core chunk "${chunkId}" returned a Promise; use updateObserver() for async chunks.`);
    }

    entry.handle = result;
    entry.state = 'mounted';
    entry.visible = true;
    entry.lodTier = 'lod0-near';
    entry.distanceMeters = 0;
    entry.errorMessage = null;
    result.setVisible?.(true);
    result.setLod?.('lod0-near');
    return result;
  }

  /**
   * Updates the active streaming & LOD policy (e.g. when the user changes Render Distance
   * or Graphics Quality in Settings) and re-evaluates mounted chunks immediately.
   */
  public async updatePolicy(nextPolicy: StreamingPolicyConfig): Promise<ZoneStreamSnapshot> {
    this.policy = nextPolicy;
    return this.updateObserver(this.lastObserver);
  }

  /**
   * Evaluates observer coordinates in the shared Mega Mall coordinate system,
   * mounting in-range registered chunks, updating LOD/visibility, and unloading
   * out-of-range chunks beyond the hysteresis margin.
   */
  public async updateObserver(observerPosition: WorldCoordinatePoint): Promise<ZoneStreamSnapshot> {
    if (this.disposed) {
      return this.getSnapshot();
    }

    this.lastObserver = observerPosition;
    const observerFloor = resolveFloorAtElevation(this.masterplan.floors, observerPosition.y);
    const unloadThreshold = this.policy.loadRadiusMeters + this.policy.unloadHysteresisMeters;

    const mountCandidates: InternalChunkState[] = [];

    for (const entry of this.chunkStates.values()) {
      const chunkFloor = getFloorById(this.masterplan.floors, entry.descriptor.floorId);
      if (!chunkFloor) {
        continue;
      }

      const evaluation = evaluateChunkVisibility(
        observerPosition,
        observerFloor,
        entry.descriptor,
        chunkFloor,
        this.policy,
      );

      entry.distanceMeters = evaluation.distanceMeters;
      entry.lodTier = evaluation.lodTier;

      const hasAdapter = this.adapters.has(entry.descriptor.chunkId);
      if (!hasAdapter) {
        entry.state = 'planned-unimplemented';
        entry.visible = false;
        continue;
      }

      const isPersistentNearby =
        entry.descriptor.residenceClass === 'persistent-core' &&
        computeFloorDistance(chunkFloor.id, observerFloor.id) <= 1;

      const shouldMount =
        isPersistentNearby ||
        (evaluation.visible && evaluation.distanceMeters <= this.policy.loadRadiusMeters);

      const shouldUnload =
        !isPersistentNearby &&
        (!evaluation.visible || evaluation.distanceMeters > unloadThreshold);

      if (entry.state === 'mounted') {
        if (shouldUnload) {
          this.unmountEntry(entry);
        } else {
          entry.visible = evaluation.visible;
          entry.handle?.setVisible?.(evaluation.visible);
          entry.handle?.setLod?.(evaluation.lodTier);
        }
      } else if (entry.state === 'loading') {
        if (shouldUnload) {
          this.cancelPendingMount(entry);
        }
      } else if ((entry.state === 'unloaded' || entry.state === 'error') && shouldMount) {
        mountCandidates.push(entry);
      }
    }

    // Prioritize active-floor chunks first, then persistent-core, then closest distance
    mountCandidates.sort((a, b) => {
      const aActiveFloor = a.descriptor.floorId === observerFloor.id ? 0 : 1;
      const bActiveFloor = b.descriptor.floorId === observerFloor.id ? 0 : 1;
      if (aActiveFloor !== bActiveFloor) {
        return aActiveFloor - bActiveFloor;
      }
      if (a.descriptor.loadPriority !== b.descriptor.loadPriority) {
        return a.descriptor.loadPriority - b.descriptor.loadPriority;
      }
      return a.distanceMeters - b.distanceMeters;
    });

    for (const candidate of mountCandidates) {
      if (this.disposed) {
        break;
      }
      if (candidate.state !== 'unloaded' && candidate.state !== 'error') {
        continue;
      }
      if (this.getMountedCount() >= this.policy.maxConcurrentMountedChunks) {
        // If this candidate belongs to the observer's current floor, evict the furthest non-active-floor chunk
        if (candidate.descriptor.floorId === observerFloor.id) {
          let victim: InternalChunkState | null = null;
          for (const mounted of this.chunkStates.values()) {
            if (
              mounted.state === 'mounted' &&
              mounted.descriptor.floorId !== observerFloor.id &&
              mounted.descriptor.residenceClass !== 'persistent-core'
            ) {
              if (!victim || mounted.distanceMeters > victim.distanceMeters) {
                victim = mounted;
              }
            }
          }
          if (victim) {
            this.unmountEntry(victim);
          } else {
            break;
          }
        } else {
          break;
        }
      }
      await this.mountEntry(candidate);
    }

    return this.getSnapshot();
  }

  /**
   * Synchronously aborts any in-flight mounts, unmounts every mounted chunk,
   * and releases all owned handles.
   */
  public disposeAll(): number {
    if (this.disposed) {
      return 0;
    }
    this.disposed = true;
    let unmountedCount = 0;
    for (const entry of this.chunkStates.values()) {
      entry.mountGeneration += 1;
      if (entry.abortController) {
        entry.abortController.abort();
        entry.abortController = null;
      }
      if (entry.handle) {
        this.unmountEntry(entry);
        unmountedCount += 1;
      } else if (entry.state === 'loading') {
        entry.visible = false;
        entry.errorMessage = null;
        entry.state = 'unloaded';
      }
    }
    this.adapters.clear();
    return unmountedCount;
  }

  public getSnapshot(): ZoneStreamSnapshot {
    const activeFloor = resolveFloorAtElevation(this.masterplan.floors, this.lastObserver.y);
    const activeZones = getZonesContainingPoint(this.masterplan.zones, this.lastObserver);

    const mountedChunkIds: string[] = [];
    let plannedChunkCount = 0;
    const chunks: ChunkRuntimeStatus[] = [];

    for (const entry of this.chunkStates.values()) {
      if (entry.state === 'mounted') {
        mountedChunkIds.push(entry.descriptor.chunkId);
      }
      if (entry.state === 'planned-unimplemented') {
        plannedChunkCount += 1;
      }
      chunks.push({
        chunkId: entry.descriptor.chunkId,
        floorId: entry.descriptor.floorId,
        zoneId: entry.descriptor.zoneId,
        state: entry.state,
        lodTier: entry.lodTier,
        visible: entry.visible,
        distanceMeters: Number.isFinite(entry.distanceMeters) ? entry.distanceMeters : -1,
        hasActiveRenderer: this.adapters.has(entry.descriptor.chunkId),
        errorMessage: entry.errorMessage,
      });
    }

    return {
      observerPosition: this.lastObserver,
      activeFloorId: activeFloor.id,
      activeZoneIds: activeZones.map((z) => z.id),
      mountedChunkIds,
      plannedChunkCount,
      registeredAdapterCount: this.adapters.size,
      totalMasterplanChunks: this.masterplan.chunks.length,
      policy: this.policy,
      chunks,
    };
  }

  private getMountedCount(): number {
    let count = 0;
    for (const entry of this.chunkStates.values()) {
      if (entry.state === 'mounted' || entry.state === 'loading') {
        count += 1;
      }
    }
    return count;
  }

  private async mountEntry(entry: InternalChunkState): Promise<void> {
    const adapter = this.adapters.get(entry.descriptor.chunkId);
    if (!adapter || this.disposed) {
      return;
    }

    entry.mountGeneration += 1;
    const activeGeneration = entry.mountGeneration;
    const abortController = new AbortController();
    entry.abortController = abortController;
    entry.state = 'loading';
    entry.errorMessage = null;

    try {
      const handle = await adapter.mount(entry.descriptor, abortController.signal);
      if (entry.abortController === abortController) {
        entry.abortController = null;
      }

      const isStale =
        this.disposed ||
        entry.mountGeneration !== activeGeneration ||
        abortController.signal.aborted;

      if (isStale) {
        try {
          handle.dispose();
        } catch {
          // Isolate stale handle disposal failures so controller state remains clean
        }
        if (entry.mountGeneration === activeGeneration) {
          entry.handle = null;
          entry.visible = false;
          entry.state = this.adapters.has(entry.descriptor.chunkId)
            ? 'unloaded'
            : 'planned-unimplemented';
        }
        return;
      }

      entry.handle = handle;
      entry.state = 'mounted';
      entry.visible = true;
      handle.setVisible?.(true);
      handle.setLod?.(entry.lodTier);
    } catch (error) {
      if (entry.abortController === abortController) {
        entry.abortController = null;
      }

      const isCancelledOrStale =
        this.disposed ||
        entry.mountGeneration !== activeGeneration ||
        abortController.signal.aborted;

      if (isCancelledOrStale) {
        if (entry.mountGeneration === activeGeneration) {
          entry.handle = null;
          entry.visible = false;
          entry.errorMessage = null;
          entry.state = this.adapters.has(entry.descriptor.chunkId)
            ? 'unloaded'
            : 'planned-unimplemented';
        }
        return;
      }

      entry.handle = null;
      entry.state = 'error';
      entry.visible = false;
      entry.errorMessage =
        error instanceof Error ? error.message : 'Failed to mount world chunk.';
    }
  }

  private cancelPendingMount(entry: InternalChunkState): void {
    entry.mountGeneration += 1;
    if (entry.abortController) {
      entry.abortController.abort();
      entry.abortController = null;
    }
    entry.visible = false;
    entry.errorMessage = null;
    entry.state = this.adapters.has(entry.descriptor.chunkId)
      ? 'unloaded'
      : 'planned-unimplemented';
  }

  private unmountEntry(entry: InternalChunkState): void {
    entry.mountGeneration += 1;
    if (entry.abortController) {
      entry.abortController.abort();
      entry.abortController = null;
    }
    entry.state = 'unloading';
    if (entry.handle) {
      entry.handle.dispose();
      entry.handle = null;
    }
    entry.visible = false;
    entry.state = this.adapters.has(entry.descriptor.chunkId)
      ? 'unloaded'
      : 'planned-unimplemented';
  }
}
