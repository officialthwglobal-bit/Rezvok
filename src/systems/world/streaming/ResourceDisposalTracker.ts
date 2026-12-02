/**
 * Deterministic Resource & GPU Lifecycle Disposal Tracker (Phase R2 / R2.1).
 *
 * Tracks owned meshes, instanced meshes, materials, textures, transform nodes,
 * lights, shadow generators, and GLB asset containers per chunk or system owner:
 * - Isolates per-resource disposal exceptions so one throwing resource never
 *   aborts teardown of remaining resources.
 * - Records structured disposal failures for diagnostics.
 * - Prunes disposed entries safely from the active Map to prevent unbounded
 *   memory growth across long streaming sessions while preserving idempotency
 *   and cumulative disposal counters.
 */

import type {
  DisposableHandle,
  DisposableResourceKind,
  DisposalFailureRecord,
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
  private readonly activeRecords = new Map<string, InternalTrackedRecord>();
  private readonly failures: DisposalFailureRecord[] = [];
  private nextSequence = 1;
  private totalDisposedCount = 0;

  /**
   * Registers an active disposable resource under a specific chunk/owner ID.
   */
  public register(
    ownerId: string,
    kind: DisposableResourceKind,
    label: string,
    resource: DisposableHandle,
    estimatedBytes = 0,
  ): string {
    const id = `${ownerId}:${kind}:${this.nextSequence++}`;
    this.activeRecords.set(id, {
      id,
      ownerId,
      kind,
      label,
      estimatedBytes: Math.max(0, Math.round(estimatedBytes)),
      resource,
    });
    return id;
  }

  /**
   * Disposes a single tracked resource idempotently, isolating any exception
   * and removing the record from active tracking safely.
   */
  public disposeResource(resourceId: string): boolean {
    const record = this.activeRecords.get(resourceId);
    if (!record) {
      return false;
    }
    this.disposeInternalRecord(record);
    return true;
  }

  /**
   * Deterministically disposes every active resource owned by `ownerId` in reverse
   * registration order. One throwing `.dispose()` never blocks remaining resources.
   */
  public disposeOwner(ownerId: string): number {
    const owned: InternalTrackedRecord[] = [];
    for (const record of this.activeRecords.values()) {
      if (record.ownerId === ownerId) {
        owned.push(record);
      }
    }

    let disposedNow = 0;
    for (let i = owned.length - 1; i >= 0; i -= 1) {
      const record = owned[i];
      if (!record || !this.activeRecords.has(record.id)) {
        continue;
      }
      this.disposeInternalRecord(record);
      disposedNow += 1;
    }
    return disposedNow;
  }

  /**
   * Disposes all active resources across all owners in reverse registration order.
   */
  public disposeAll(): number {
    const active = Array.from(this.activeRecords.values());
    let disposedNow = 0;
    for (let i = active.length - 1; i >= 0; i -= 1) {
      const record = active[i];
      if (!record || !this.activeRecords.has(record.id)) {
        continue;
      }
      this.disposeInternalRecord(record);
      disposedNow += 1;
    }
    return disposedNow;
  }

  public getOwnerEntries(ownerId: string): readonly TrackedResourceEntry[] {
    const result: TrackedResourceEntry[] = [];
    for (const record of this.activeRecords.values()) {
      if (record.ownerId === ownerId) {
        result.push({
          id: record.id,
          ownerId: record.ownerId,
          kind: record.kind,
          label: record.label,
          estimatedBytes: record.estimatedBytes,
          disposed: false,
        });
      }
    }
    return result;
  }

  public getFailures(): readonly DisposalFailureRecord[] {
    return [...this.failures];
  }

  public clearFailures(): void {
    this.failures.length = 0;
  }

  public getSnapshot(): ResourceDisposalSnapshot {
    const activeByKind = emptyKindCounts();
    let estimatedActiveBytes = 0;

    for (const record of this.activeRecords.values()) {
      activeByKind[record.kind] += 1;
      estimatedActiveBytes += record.estimatedBytes;
    }

    return {
      activeCount: this.activeRecords.size,
      disposedCount: this.totalDisposedCount,
      failureCount: this.failures.length,
      activeByKind,
      estimatedActiveBytes,
    };
  }

  private disposeInternalRecord(record: InternalTrackedRecord): void {
    // Remove first so re-entrant or duplicate calls remain strictly idempotent
    this.activeRecords.delete(record.id);
    this.totalDisposedCount += 1;
    try {
      record.resource.dispose();
    } catch (error) {
      this.failures.push({
        resourceId: record.id,
        ownerId: record.ownerId,
        kind: record.kind,
        label: record.label,
        errorMessage:
          error instanceof Error ? error.message : 'Unknown resource disposal failure.',
      });
    }
  }
}
