/**
 * Pure Operational Multi-Floor Elevator Controller & State Machine (Phase R4).
 *
 * Manages reusable passenger elevator shafts serving B1–L8 with:
 *  - Deterministic state machine (`idle`, `doors-opening`, `doors-open`, `doors-closing`, `moving`)
 *  - Exact floor-datum alignment (`B1 = -5.2m` through `L8 = +37.8m`)
 *  - Dynamic door-gated shaft colliders (blocks shaft entry whenever cabin is absent or doors closed)
 *  - Safe cabin floor carriage keeping the player anchored smoothly during travel
 *  - Proximity interaction prompts for exterior Call Buttons and interior Floor Panels
 *
 * Pure TypeScript (zero Babylon.js imports) for fast Node unit testing.
 */

import type { FloorId, WorldCoordinatePoint } from '../../../../shared/domain/worldMasterplan.ts';
import type { SolidAabbCollider } from '../gameplay/collision.ts';
import {
  REZVOK_MEGAMALL_ARCHITECTURE,
  type MegaMallArchitectureSpec,
  type OperationalElevatorShaftSpec,
} from './megaMallLayoutSpec.ts';

export type ElevatorDoorPhase =
  | 'idle'
  | 'doors-opening'
  | 'doors-open'
  | 'doors-closing'
  | 'moving';

export interface ElevatorShaftRuntimeState {
  readonly spec: OperationalElevatorShaftSpec;
  currentY: number;
  currentFloorId: FloorId;
  targetFloorId: FloorId;
  targetY: number;
  phase: ElevatorDoorPhase;
  /** `0` = fully closed, `1` = fully open. */
  doorOpenFactor: number;
  holdTimerSec: number;
  readonly queuedFloors: FloorId[];
  /** Vertical displacement applied on the most recent `step()` tick (meters). */
  lastDeltaY: number;
}

export interface ElevatorInteractionState {
  readonly kind: 'none' | 'call-outside' | 'inside-cabin';
  readonly shaftId: string | null;
  readonly shaftLabel: string | null;
  readonly currentFloorId: FloorId | null;
  readonly targetFloorId: FloorId | null;
  readonly phase: ElevatorDoorPhase | null;
  readonly doorOpenFactor: number;
  readonly playerFloorId: FloorId | null;
}

export class OperationalElevatorController {
  private readonly spec: MegaMallArchitectureSpec;
  private readonly floorElevations = new Map<FloorId, number>();
  private readonly shafts = new Map<string, ElevatorShaftRuntimeState>();

  constructor(spec: MegaMallArchitectureSpec = REZVOK_MEGAMALL_ARCHITECTURE) {
    this.spec = spec;
    for (const f of spec.floors) {
      this.floorElevations.set(f.floorId, f.elevationY);
    }
    for (const shaftSpec of spec.elevatorShafts) {
      const startY = this.floorElevations.get(shaftSpec.initialFloorId) ?? 0;
      this.shafts.set(shaftSpec.id, {
        spec: shaftSpec,
        currentY: startY,
        currentFloorId: shaftSpec.initialFloorId,
        targetFloorId: shaftSpec.initialFloorId,
        targetY: startY,
        phase: 'idle',
        doorOpenFactor: 0,
        holdTimerSec: 0,
        queuedFloors: [],
        lastDeltaY: 0,
      });
    }
  }

  public getFloorElevation(floorId: FloorId): number {
    return this.floorElevations.get(floorId) ?? 0;
  }

  public getShaftStates(): readonly ElevatorShaftRuntimeState[] {
    return Array.from(this.shafts.values());
  }

  public getShaftState(shaftId: string): ElevatorShaftRuntimeState | undefined {
    return this.shafts.get(shaftId);
  }

  /**
   * Calls an elevator cabin to the requested floor, or opens its doors immediately
   * if it is already stopped at that floor.
   */
  public callToFloor(shaftId: string, floorId: FloorId): boolean {
    const shaft = this.shafts.get(shaftId);
    if (!shaft || !shaft.spec.servedFloorIds.includes(floorId)) {
      return false;
    }

    const destY = this.getFloorElevation(floorId);
    const atRequestedFloor = Math.abs(shaft.currentY - destY) < 0.04;

    if (atRequestedFloor && shaft.phase !== 'moving') {
      shaft.currentY = destY;
      shaft.currentFloorId = floorId;
      shaft.targetFloorId = floorId;
      shaft.targetY = destY;
      if (shaft.phase === 'doors-open') {
        shaft.holdTimerSec = shaft.spec.doorHoldOpenSec;
      } else {
        shaft.phase = 'doors-opening';
      }
      return true;
    }

    if (shaft.phase === 'idle') {
      shaft.targetFloorId = floorId;
      shaft.targetY = destY;
      shaft.phase = 'moving';
      return true;
    }

    if (shaft.phase === 'doors-open' || shaft.phase === 'doors-opening') {
      shaft.targetFloorId = floorId;
      shaft.targetY = destY;
      shaft.queuedFloors.length = 0;
      shaft.phase = 'doors-closing';
      return true;
    }

    if (shaft.phase === 'doors-closing') {
      shaft.targetFloorId = floorId;
      shaft.targetY = destY;
      return true;
    }

    // Already moving — queue destination cleanly without duplicates
    if (shaft.targetFloorId !== floorId && !shaft.queuedFloors.includes(floorId)) {
      shaft.queuedFloors.push(floorId);
    }
    return true;
  }

  /**
   * Selects a destination floor from inside the cabin panel.
   */
  public selectDestination(shaftId: string, floorId: FloorId): boolean {
    return this.callToFloor(shaftId, floorId);
  }

  /**
   * Advances all elevator shafts by `dt` seconds and resolves closest current floor.
   */
  public step(rawDt: number): void {
    const dt = Math.max(0, Math.min(rawDt, 0.05));

    for (const shaft of this.shafts.values()) {
      const prevY = shaft.currentY;
      shaft.lastDeltaY = 0;

      switch (shaft.phase) {
        case 'idle': {
          shaft.doorOpenFactor = 0;
          const nextQueued = shaft.queuedFloors.shift();
          if (nextQueued) {
            shaft.targetFloorId = nextQueued;
            shaft.targetY = this.getFloorElevation(nextQueued);
            if (Math.abs(shaft.targetY - shaft.currentY) < 0.02) {
              shaft.phase = 'doors-opening';
            } else {
              shaft.phase = 'moving';
            }
          }
          break;
        }
        case 'doors-opening': {
          const stepOpen = dt / Math.max(0.1, shaft.spec.doorTransitionSec);
          shaft.doorOpenFactor = Math.min(1, shaft.doorOpenFactor + stepOpen);
          if (shaft.doorOpenFactor >= 1) {
            shaft.doorOpenFactor = 1;
            shaft.phase = 'doors-open';
            shaft.holdTimerSec = shaft.spec.doorHoldOpenSec;
          }
          break;
        }
        case 'doors-open': {
          shaft.doorOpenFactor = 1;
          shaft.holdTimerSec -= dt;
          if (shaft.holdTimerSec <= 0) {
            shaft.phase = 'doors-closing';
          }
          break;
        }
        case 'doors-closing': {
          const stepClose = dt / Math.max(0.1, shaft.spec.doorTransitionSec);
          shaft.doorOpenFactor = Math.max(0, shaft.doorOpenFactor - stepClose);
          if (shaft.doorOpenFactor <= 0) {
            shaft.doorOpenFactor = 0;
            if (Math.abs(shaft.targetY - shaft.currentY) > 0.02) {
              shaft.phase = 'moving';
            } else {
              const nextQueued = shaft.queuedFloors.shift();
              if (nextQueued) {
                shaft.targetFloorId = nextQueued;
                shaft.targetY = this.getFloorElevation(nextQueued);
                shaft.phase =
                  Math.abs(shaft.targetY - shaft.currentY) > 0.02 ? 'moving' : 'doors-opening';
              } else {
                shaft.phase = 'idle';
              }
            }
          }
          break;
        }
        case 'moving': {
          shaft.doorOpenFactor = 0;
          const diff = shaft.targetY - shaft.currentY;
          const maxStep = shaft.spec.travelSpeedMps * dt;
          if (Math.abs(diff) <= maxStep) {
            shaft.currentY = shaft.targetY;
            shaft.currentFloorId = shaft.targetFloorId;
            shaft.phase = 'doors-opening';
          } else {
            shaft.currentY += Math.sign(diff) * maxStep;
            shaft.currentFloorId = this.findNearestFloorId(shaft.currentY);
          }
          break;
        }
      }

      shaft.lastDeltaY = shaft.currentY - prevY;
    }
  }

  /**
   * Returns true if `(x, y, z)` lies safely inside the cabin footprint and height span.
   */
  public isPointInsideCabin(shaft: ElevatorShaftRuntimeState, pt: WorldCoordinatePoint): boolean {
    const halfW = shaft.spec.cabinWidthX / 2 - 0.14;
    const halfD = shaft.spec.cabinDepthZ / 2 - 0.14;
    return (
      pt.x >= shaft.spec.centerX - halfW &&
      pt.x <= shaft.spec.centerX + halfW &&
      pt.z >= shaft.spec.centerZ - halfD &&
      pt.z <= shaft.spec.centerZ + halfD &&
      pt.y >= shaft.currentY - 0.45 &&
      pt.y <= shaft.currentY + shaft.spec.cabinHeightY
    );
  }

  /**
   * Returns the cabin currently carrying the player (if any), for vertical carriage synchronization.
   */
  public findCabinContainingPoint(pt: WorldCoordinatePoint): ElevatorShaftRuntimeState | null {
    for (const shaft of this.shafts.values()) {
      if (this.isPointInsideCabin(shaft, pt)) {
        return shaft;
      }
    }
    return null;
  }

  /**
   * Evaluates whether the player is inside a cabin or standing near an exterior call panel.
   */
  public evaluateInteraction(
    playerPos: WorldCoordinatePoint,
    playerFloorId: FloorId,
  ): ElevatorInteractionState {
    // 1. Inside cabin takes priority
    for (const shaft of this.shafts.values()) {
      if (this.isPointInsideCabin(shaft, playerPos)) {
        return {
          kind: 'inside-cabin',
          shaftId: shaft.spec.id,
          shaftLabel: shaft.spec.label,
          currentFloorId: shaft.currentFloorId,
          targetFloorId: shaft.targetFloorId,
          phase: shaft.phase,
          doorOpenFactor: shaft.doorOpenFactor,
          playerFloorId,
        };
      }
    }

    // 2. Standing near an exterior call button on any served floor
    let bestShaft: ElevatorShaftRuntimeState | null = null;
    let bestDist = 3.2;
    for (const shaft of this.shafts.values()) {
      const dist = Math.hypot(
        playerPos.x - shaft.spec.callPanelX,
        playerPos.z - shaft.spec.callPanelZ,
      );
      if (dist <= bestDist) {
        bestDist = dist;
        bestShaft = shaft;
      }
    }

    if (bestShaft) {
      return {
        kind: 'call-outside',
        shaftId: bestShaft.spec.id,
        shaftLabel: bestShaft.spec.label,
        currentFloorId: bestShaft.currentFloorId,
        targetFloorId: bestShaft.targetFloorId,
        phase: bestShaft.phase,
        doorOpenFactor: bestShaft.doorOpenFactor,
        playerFloorId,
      };
    }

    return {
      kind: 'none',
      shaftId: null,
      shaftLabel: null,
      currentFloorId: null,
      targetFloorId: null,
      phase: null,
      doorOpenFactor: 0,
      playerFloorId: null,
    };
  }

  /**
   * Builds dynamic solid AABB colliders for all elevator shafts:
   * - Back, left, and right shaft walls extend continuously from B1 to Roof
   * - Front door plane is sealed on EVERY floor except the cabin's current floor
   *   when `doorOpenFactor >= 0.72` (so player can NEVER walk into an open shaft
   *   or exit a moving cabin!)
   */
  public buildDynamicColliders(): SolidAabbCollider[] {
    const out: SolidAabbCollider[] = [];
    const shaftMinY = (this.floorElevations.get('B1') ?? -5.2) - 0.5;
    const shaftMaxY = this.spec.skylightRoofY + 1.0;

    for (const shaft of this.shafts.values()) {
      const s = shaft.spec;
      const halfW = s.cabinWidthX / 2;
      const halfD = s.cabinDepthZ / 2;
      const wallT = 0.22;
      const minX = s.centerX - halfW;
      const maxX = s.centerX + halfW;
      const minZ = s.centerZ - halfD;
      const maxZ = s.centerZ + halfD;

      // Side walls (North & South of shaft, full B1–L8 height)
      out.push(
        {
          id: `${s.id}-wall-south`,
          category: 'lobby-wall',
          minX: minX - wallT,
          maxX: maxX + wallT,
          minY: shaftMinY,
          maxY: shaftMaxY,
          minZ: minZ - wallT,
          maxZ: minZ + 0.08,
          blocksCamera: true,
        },
        {
          id: `${s.id}-wall-north`,
          category: 'lobby-wall',
          minX: minX - wallT,
          maxX: maxX + wallT,
          minY: shaftMinY,
          maxY: shaftMaxY,
          minZ: maxZ - 0.08,
          maxZ: maxZ + wallT,
          blocksCamera: true,
        },
      );

      // Rear shaft wall (opposite the door side)
      const backMinX = s.doorFacing === '+x' ? minX - wallT : maxX - 0.08;
      const backMaxX = s.doorFacing === '+x' ? minX + 0.08 : maxX + wallT;
      out.push({
        id: `${s.id}-wall-back`,
        category: 'lobby-wall',
        minX: backMinX,
        maxX: backMaxX,
        minY: shaftMinY,
        maxY: shaftMaxY,
        minZ: minZ - wallT,
        maxZ: maxZ + wallT,
        blocksCamera: true,
      });

      // Front shaft face: side jambs left/right of the doorway always solid
      const doorPlaneX = s.doorFacing === '+x' ? maxX : minX;
      const doorHalfW = s.doorOpeningWidthZ / 2;
      out.push(
        {
          id: `${s.id}-front-jamb-south`,
          category: 'lobby-wall',
          minX: doorPlaneX - 0.14,
          maxX: doorPlaneX + 0.14,
          minY: shaftMinY,
          maxY: shaftMaxY,
          minZ,
          maxZ: s.centerZ - doorHalfW,
          blocksCamera: true,
        },
        {
          id: `${s.id}-front-jamb-north`,
          category: 'lobby-wall',
          minX: doorPlaneX - 0.14,
          maxX: doorPlaneX + 0.14,
          minY: shaftMinY,
          maxY: shaftMaxY,
          minZ: s.centerZ + doorHalfW,
          maxZ,
          blocksCamera: true,
        },
      );

      // Doorway barrier per floor: solid UNLESS cabin is aligned to that floor AND doors are open!
      for (const floor of this.spec.floors) {
        const cabinAlignedHere =
          Math.abs(shaft.currentY - floor.elevationY) < 0.08 &&
          shaft.phase !== 'moving' &&
          shaft.doorOpenFactor >= 0.72;

        if (!cabinAlignedHere) {
          out.push({
            id: `${s.id}-door-lock-${floor.floorId.toLowerCase()}`,
            category: 'lobby-wall',
            minX: doorPlaneX - 0.16,
            maxX: doorPlaneX + 0.16,
            minY: floor.elevationY,
            maxY: floor.elevationY + floor.floorToFloorHeight,
            minZ: s.centerZ - doorHalfW - 0.04,
            maxZ: s.centerZ + doorHalfW + 0.04,
            blocksCamera: true,
          });
        } else {
          // Only block the header transom above the open 2.4m doorway
          out.push({
            id: `${s.id}-door-transom-${floor.floorId.toLowerCase()}`,
            category: 'lobby-wall',
            minX: doorPlaneX - 0.16,
            maxX: doorPlaneX + 0.16,
            minY: floor.elevationY + s.doorOpeningHeightY,
            maxY: floor.elevationY + floor.floorToFloorHeight,
            minZ: s.centerZ - doorHalfW,
            maxZ: s.centerZ + doorHalfW,
            blocksCamera: true,
          });
        }
      }
    }

    return out;
  }

  private findNearestFloorId(y: number): FloorId {
    let best: FloorId = 'L1';
    let bestDelta = Number.POSITIVE_INFINITY;
    for (const [fId, elev] of this.floorElevations.entries()) {
      const d = Math.abs(y - elev);
      if (d < bestDelta) {
        bestDelta = d;
        best = fId;
      }
    }
    return best;
  }
}
