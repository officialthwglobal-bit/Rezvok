/**
 * Deterministic Resource & GPU Lifecycle Disposal Tracker (Phase R2).
 *
 * Tracks owned meshes, instanced meshes, materials, textures, transform nodes,
 * shadow generators, and GLB asset containers per chunk or system owner so
 * unloading a zone or exiting `/world` deterministically releases every resource
 * with verifiable zero-leak accounting.
 */

import type {
  DisposableHandle,
  DisposableResourceKind,
  ResourceDisposalSnapshot,
  TrackedResourceEntry,
} from './types.ts';

interface InternalTrackedRecord {
  readonly id: string;
  readonly ownerId: string;
  readonly kind: DisposableResourceKind;
  readonly label: string;
  readonly estimatedBytes: number;
  readonly resource: DisposableHandle;
  disposed: boolean;
}

function emptyKindCounts(): Record<DisposableResourceKind, number> {
  return {
    mesh: 0,
    'instanced-mesh': 0,
    material: 0,
    texture: 0,
    'transform-node': 0,
    light: 0,
    'shadow-generator': 0,
    'asset-container': 0,
  };
}

export class ResourceDisposalTracker {
  private readonly records = new Map<string, InternalTrackedRecord>();
  private nextSequence = 1;

  /**
   * Registers a disposable resource under a specific chunk/owner ID.
   */
  public register(
    ownerId: string,
    kind: DisposableResourceKind,
    label: string,
    resource: DisposableHandle,
    estimatedBytes = 0,
  ): string {
    const id = `${ownerId}:${kind}:${this.nextSequence++}`;
    this.records.set(id, {
      id,
      ownerId,
      kind,
      label,
      estimatedBytes: Math.max(0, Math.round(estimatedBytes)),
      resource,
      disposed: false,
    });
    return id;
  }

  /**
   * Disposes a single tracked resource idempotently.
   */
  public disposeResource(resourceId: string): boolean {
    const record = this.records.get(resourceId);
    if (!record || record.disposed) {
      return false;
    }
    record.disposed = true;
    record.resource.dispose();
    return true;
  }

  /**
   * Deterministically disposes every active resource owned by `ownerId` in reverse
   * registration order (children / shadow generators / containers cleanly before roots).
   */
  public disposeOwner(ownerId: string): number {
    const owned: InternalTrackedRecord[] = [];
    for (const record of this.records.values()) {
      if (record.ownerId === ownerId && !record.disposed) {
        owned.push(record);
      }
    }

    let disposedNow = 0;
    for (let i = owned.length - 1; i >= 0; i -= 1) {
      const record = owned[i];
      if (!record || record.disposed) {
        continue;
      }
      record.disposed = true;
      record.resource.dispose();
      disposedNow += 1;
    }
    return disposedNow;
  }

  /**
   * Disposes all active resources across all owners.
   */
  public disposeAll(): number {
    const active = Array.from(this.records.values()).filter((r) => !r.disposed);
    let disposedNow = 0;
    for (let i = active.length - 1; i >= 0; i -= 1) {
      const record = active[i];
      if (!record || record.disposed) {
        continue;
      }
      record.disposed = true;
      record.resource.dispose();
      disposedNow += 1;
    }
    return disposedNow;
  }

  public getOwnerEntries(ownerId: string): readonly TrackedResourceEntry[] {
    const result: TrackedResourceEntry[] = [];
    for (const record of this.records.values()) {
      if (record.ownerId === ownerId) {
        result.push({
          id: record.id,
          ownerId: record.ownerId,
          kind: record.kind,
          label: record.label,
          estimatedBytes: record.estimatedBytes,
          disposed: record.disposed,
        });
      }
    }
    return result;
  }

  public getSnapshot(): ResourceDisposalSnapshot {
    const activeByKind = emptyKindCounts();
    let activeCount = 0;
    let disposedCount = 0;
    let estimatedActiveBytes = 0;

    for (const record of this.records.values()) {
      if (record.disposed) {
        disposedCount += 1;
      } else {
        activeCount += 1;
        activeByKind[record.kind] += 1;
        estimatedActiveBytes += record.estimatedBytes;
      }
    }

    return {
      activeCount,
      disposedCount,
      activeByKind,
      estimatedActiveBytes,
    };
  }
}
