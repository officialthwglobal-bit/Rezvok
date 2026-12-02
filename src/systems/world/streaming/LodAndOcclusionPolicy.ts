/**
 * LOD Management, Occlusion-Aware Zone Visibility, and Instanced Repeated
 * Architecture Registry for Rezvok Mega Mall (Phase R2).
 *
 * Pure TypeScript so LOD transitions, vertical occlusion culling, and
 * instancing budgets are deterministically unit-tested in Node.
 */

import type { GraphicsQuality, RenderDistancePreset } from '../../launcher/types.ts';
import {
  computeFloorDistance,
  distancePointToBounds,
  type FloorId,
  type MasterplanFloorMetadata,
  type WorldChunkDescriptor,
  type WorldCoordinatePoint,
} from '../../../../shared/domain/worldMasterplan.ts';
import type { LodTier, StreamingPolicyConfig } from './types.ts';

/**
 * Resolves a device-aware streaming & LOD policy from the user's Launcher
 * settings (`GraphicsQuality` + `RenderDistance`) and mobile/desktop profile.
 */
export function createStreamingPolicy(
  graphicsQuality: GraphicsQuality,
  renderDistance: RenderDistancePreset,
  isMobileProfile = false,
): StreamingPolicyConfig {
  const distanceScale =
    renderDistance === 'near' ? 0.72 : renderDistance === 'far' ? 1.3 : 1.0;
  const qualityScale =
    graphicsQuality === 'low' ? 0.78 : graphicsQuality === 'high' ? 1.15 : 1.0;
  const deviceFactor = isMobileProfile ? 0.8 : 1.0;

  const loadRadiusMeters = Math.round(62 * distanceScale * deviceFactor);
  const unloadHysteresisMeters = Math.max(12, Math.round(16 * deviceFactor));

  const maxConcurrentMountedChunks = isMobileProfile
    ? graphicsQuality === 'low'
      ? 9
      : 11
    : graphicsQuality === 'low'
      ? 10
      : graphicsQuality === 'high'
        ? 14
        : 12;

  const verticalFloorWindow =
    graphicsQuality === 'low' || isMobileProfile
      ? 1
      : renderDistance === 'far'
        ? 3
        : 2;

  return {
    graphicsQuality,
    renderDistance,
    loadRadiusMeters,
    unloadHysteresisMeters,
    verticalFloorWindow,
    maxConcurrentMountedChunks,
    lodNearMaxMeters: Math.round(30 * qualityScale * deviceFactor),
    lodMidMaxMeters: Math.round(68 * distanceScale * qualityScale * deviceFactor),
    lodFarMaxMeters: Math.round(125 * distanceScale * deviceFactor),
  };
}

/**
 * Computes the deterministic LOD tier for a chunk at `distanceMeters` from the observer.
 */
export function computeLodTier(
  distanceMeters: number,
  policy: StreamingPolicyConfig,
): LodTier {
  if (distanceMeters <= policy.lodNearMaxMeters) {
    return 'lod0-near';
  }
  if (distanceMeters <= policy.lodMidMaxMeters) {
    return 'lod1-mid';
  }
  if (distanceMeters <= policy.lodFarMaxMeters) {
    return 'lod2-far';
  }
  return 'culled';
}

export interface OcclusionEvaluation {
  readonly visible: boolean;
  readonly lodTier: LodTier;
  readonly distanceMeters: number;
  readonly reason: 'active-core' | 'atrium-sightline' | 'in-range' | 'vertical-occluded' | 'distance-culled';
}

/**
 * Evaluates occlusion-aware visibility and LOD for a chunk relative to the
 * observer's current position and floor.
 *
 * Key architectural rule:
 * - `central-grand-atrium` remains visible across vertical floor spans at distance-scaled
 *   LOD (`lod1-mid` / `lod2-far`) so open multi-floor atrium sightlines do not pop.
 * - Closed commercial wings and back-of-house chunks outside `verticalFloorWindow` are
 *   occluded immediately to protect desktop & Android draw-call budgets.
 */
export function evaluateChunkVisibility(
  observerPosition: WorldCoordinatePoint,
  observerFloor: MasterplanFloorMetadata,
  chunk: WorldChunkDescriptor,
  chunkFloor: MasterplanFloorMetadata,
  policy: StreamingPolicyConfig,
): OcclusionEvaluation {
  const distanceMeters = Number(
    distancePointToBounds(observerPosition, chunk.bounds).toFixed(2),
  );
  const floorDelta = computeFloorDistance(chunkFloor.id, observerFloor.id);
  const baseLod = computeLodTier(distanceMeters, policy);

  if (chunk.residenceClass === 'persistent-core' && floorDelta <= 1) {
    return {
      visible: true,
      lodTier: baseLod === 'culled' ? 'lod2-far' : baseLod,
      distanceMeters,
      reason: 'active-core',
    };
  }

  // Open multi-floor Grand Atrium remains visible at reduced LOD across floors
  if (chunk.zoneId === 'central-grand-atrium') {
    if (baseLod === 'culled' && floorDelta > policy.verticalFloorWindow + 2) {
      return {
        visible: false,
        lodTier: 'culled',
        distanceMeters,
        reason: 'distance-culled',
      };
    }
    const atriumLod: LodTier =
      floorDelta === 0
        ? baseLod === 'culled'
          ? 'lod1-mid'
          : baseLod
        : floorDelta <= 2
          ? 'lod1-mid'
          : 'lod2-far';
    return {
      visible: true,
      lodTier: atriumLod,
      distanceMeters,
      reason: 'atrium-sightline',
    };
  }

  // Closed wings, dining, entertainment, and BOH cull cleanly beyond vertical slab window
  if (floorDelta > policy.verticalFloorWindow) {
    return {
      visible: false,
      lodTier: 'culled',
      distanceMeters,
      reason: 'vertical-occluded',
    };
  }

  if (baseLod === 'culled') {
    return {
      visible: false,
      lodTier: 'culled',
      distanceMeters,
      reason: 'distance-culled',
    };
  }

  return {
    visible: true,
    lodTier: baseLod,
    distanceMeters,
    reason: 'in-range',
  };
}

export interface InstancedModuleSpec {
  readonly moduleKey: string;
  readonly description: string;
  readonly targetFloors: readonly FloorId[] | 'all';
  readonly maxInstancesPerChunk: number;
  readonly usesThinInstances: boolean;
}

/**
 * Canonical catalog of repeated architectural components mandated to use
 * Babylon.js InstancedMesh / ThinInstance batching across Phases R2–R5.
 */
export const INSTANCED_ARCHITECTURE_STANDARDS: readonly InstancedModuleSpec[] = [
  {
    moduleKey: 'arch-structural-column-9m',
    description: '9m grid clad structural mall columns',
    targetFloors: 'all',
    maxInstancesPerChunk: 64,
    usesThinInstances: true,
  },
  {
    moduleKey: 'arch-atrium-balustrade-panel',
    description: 'Laminated glass atrium guardrail & brushed-brass top rail segments',
    targetFloors: ['L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8'],
    maxInstancesPerChunk: 96,
    usesThinInstances: true,
  },
  {
    moduleKey: 'arch-escalator-step-tread',
    description: 'Metallic escalator step treads (already instanced in Phase 2.3 EscalatorStructure)',
    targetFloors: 'all',
    maxInstancesPerChunk: 120,
    usesThinInstances: false,
  },
  {
    moduleKey: 'arch-escalator-step-riser',
    description: 'Dark-bronze vertical escalator step risers (already instanced in Phase 2.3 EscalatorStructure)',
    targetFloors: 'all',
    maxInstancesPerChunk: 120,
    usesThinInstances: false,
  },
  {
    moduleKey: 'arch-ceiling-baffle-module',
    description: 'Acoustic timber/aluminum concourse ceiling louver modules',
    targetFloors: 'all',
    maxInstancesPerChunk: 140,
    usesThinInstances: true,
  },
  {
    moduleKey: 'arch-storefront-mullion-bay',
    description: 'Standard 9m modular retail storefront framing mullions',
    targetFloors: ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7'],
    maxInstancesPerChunk: 80,
    usesThinInstances: true,
  },
] as const;

export class InstancingRegistry {
  private readonly instanceCounts = new Map<string, number>();

  public recordInstances(moduleKey: string, count: number): void {
    const safeCount = Math.max(0, Math.floor(count));
    this.instanceCounts.set(moduleKey, (this.instanceCounts.get(moduleKey) ?? 0) + safeCount);
  }

  public releaseInstances(moduleKey: string, count: number): void {
    const next = Math.max(0, (this.instanceCounts.get(moduleKey) ?? 0) - Math.max(0, Math.floor(count)));
    if (next === 0) {
      this.instanceCounts.delete(moduleKey);
    } else {
      this.instanceCounts.set(moduleKey, next);
    }
  }

  public getTotalInstances(): number {
    let total = 0;
    for (const count of this.instanceCounts.values()) {
      total += count;
    }
    return total;
  }

  public getSnapshot(): Readonly<Record<string, number>> {
    return Object.fromEntries(this.instanceCounts.entries());
  }

  public clear(): void {
    this.instanceCounts.clear();
  }
}
