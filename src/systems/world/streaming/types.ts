/**
 * World Streaming, LOD, Occlusion, Asset Cache, and Disposal Contracts (Phase R2).
 *
 * Kept Babylon-free so streaming state machines, hysteresis, LOD tiers, asset
 * security validation, and deterministic resource disposal can be unit-tested in Node.
 */

import type { GraphicsQuality, RenderDistancePreset } from '../../launcher/types.ts';
import type {
  FloorId,
  WorldChunkDescriptor,
  WorldCoordinatePoint,
  ZoneId,
} from '../../../../shared/domain/worldMasterplan.ts';

export type ChunkLifecycleState =
  | 'unloaded'
  | 'planned-unimplemented'
  | 'loading'
  | 'mounted'
  | 'unloading'
  | 'error';

export type LodTier = 'lod0-near' | 'lod1-mid' | 'lod2-far' | 'culled';

export type DisposableResourceKind =
  | 'mesh'
  | 'instanced-mesh'
  | 'material'
  | 'texture'
  | 'transform-node'
  | 'light'
  | 'shadow-generator'
  | 'asset-container';

export interface DisposableHandle {
  dispose: () => void;
}

export interface TrackedResourceEntry {
  readonly id: string;
  readonly ownerId: string;
  readonly kind: DisposableResourceKind;
  readonly label: string;
  readonly estimatedBytes: number;
  readonly disposed: boolean;
}

export interface DisposalFailureRecord {
  readonly resourceId: string;
  readonly ownerId: string;
  readonly kind: DisposableResourceKind;
  readonly label: string;
  readonly errorMessage: string;
}

export interface ResourceDisposalSnapshot {
  readonly activeCount: number;
  readonly disposedCount: number;
  readonly failureCount: number;
  readonly activeByKind: Readonly<Record<DisposableResourceKind, number>>;
  readonly estimatedActiveBytes: number;
}

export interface StreamingPolicyConfig {
  readonly graphicsQuality: GraphicsQuality;
  readonly renderDistance: RenderDistancePreset;
  /** Distance from chunk bounds within which a chunk becomes eligible to mount (meters). */
  readonly loadRadiusMeters: number;
  /** Extra buffer beyond loadRadiusMeters before unloading to prevent boundary thrashing (meters). */
  readonly unloadHysteresisMeters: number;
  /** Maximum number of vertical floors above/below the observer kept active for closed wing chunks. */
  readonly verticalFloorWindow: number;
  /** Maximum concurrently mounted zone chunks allowed for memory protection. */
  readonly maxConcurrentMountedChunks: number;
  /** Distance thresholds for LOD transitions (meters). */
  readonly lodNearMaxMeters: number;
  readonly lodMidMaxMeters: number;
  readonly lodFarMaxMeters: number;
}

export interface MountedChunkMetrics {
  readonly meshCount: number;
  readonly materialCount: number;
  readonly instancedCount: number;
  readonly instanceBreakdown?: Readonly<Record<string, number>>;
  readonly textureCount: number;
}

export interface MountedChunkHandle {
  readonly chunkId: string;
  readonly metrics: MountedChunkMetrics;
  setLod?: (tier: LodTier) => void;
  setVisible?: (visible: boolean) => void;
  dispose: () => void;
}

export interface WorldChunkAdapter {
  readonly chunkId: string;
  mount: (
    descriptor: WorldChunkDescriptor,
    signal?: AbortSignal,
  ) => Promise<MountedChunkHandle> | MountedChunkHandle;
}

export interface ChunkRuntimeStatus {
  readonly chunkId: string;
  readonly floorId: FloorId;
  readonly zoneId: ZoneId;
  readonly state: ChunkLifecycleState;
  readonly lodTier: LodTier;
  readonly visible: boolean;
  readonly distanceMeters: number;
  readonly hasActiveRenderer: boolean;
  readonly errorMessage: string | null;
}

export interface ZoneStreamSnapshot {
  readonly observerPosition: WorldCoordinatePoint;
  readonly activeFloorId: FloorId;
  readonly activeZoneIds: readonly ZoneId[];
  readonly mountedChunkIds: readonly string[];
  readonly plannedChunkCount: number;
  readonly registeredAdapterCount: number;
  readonly totalMasterplanChunks: number;
  readonly policy: StreamingPolicyConfig;
  readonly chunks: readonly ChunkRuntimeStatus[];
}
