/**
 * Multi-Floor Player Physics, Staircase Traversal, Operational Escalator Riding,
 * and Elevator Cabin Carriage Solver for Rezvok Mega Mall (Phase R4).
 *
 * Extends Phase R3's deterministic circle-vs-AABB solver cleanly without breaking
 * any accepted Phase R3 lobby/exterior unit tests.
 */

import {
  createInitialPlayerState,
  MALL_WORLD_COLLIDERS,
  PLAYER_PHYSICS_CONSTANTS,
  shortestAngleDelta,
  type SolidAabbCollider,
} from '../gameplay/collision.ts';
import type { GameplayInputFrame, PlayerPhysicsState } from '../gameplay/types.ts';
import type { OperationalElevatorController } from './elevatorStateMachine.ts';
import {
  REZVOK_MEGAMALL_ARCHITECTURE,
  type MegaMallArchitectureSpec,
  type OperationalEscalatorSpec,
} from './megaMallLayoutSpec.ts';

export interface MultiFloorStepResult {
  readonly state: PlayerPhysicsState;
  readonly activeEscalatorId: string | null;
  readonly activeEscalatorDirection: 'up' | 'down' | null;
  readonly insideElevatorShaftId: string | null;
  readonly onStaircase: boolean;
}

/**
 * Builds the complete Phase R4 static collider catalog by preserving all Phase R3
 * exterior & lobby colliders EXCEPT the closed Phase 2.2 north wall (which is replaced
 * by the open Grand Concourse Portal archway at Z = +14) and exterior wing solid boxes
 * (converted into hollow multi-floor outer perimeter walls).
 */
export function buildPhaseR4StaticColliders(
  archSpec: MegaMallArchitectureSpec = REZVOK_MEGAMALL_ARCHITECTURE,
): readonly SolidAabbCollider[] {
  const excludedR3Ids = new Set<string>([
    'lobby-north-wall',
    'exterior-west-wing-shell',
    'exterior-east-wing-shell',
  ]);

  const preservedR3 = MALL_WORLD_COLLIDERS.filter((c) => !excludedR3Ids.has(c.id));

  // Add south exterior wing facade barriers at Z = -12 (only blocks walking from exterior plaza
  // straight into the facade wall at Z = -12 while leaving the entire Z >= +14 interior open!)
  const facadeBarriers: SolidAabbCollider[] = [
    {
      id: 'ext-west-facade-wall-only',
      category: 'exterior-building',
      minX: -78,
      maxX: -12.9,
      minY: 0,
      maxY: 36,
      minZ: -12.7,
      maxZ: -11.1,
      blocksCamera: true,
    },
    {
      id: 'ext-east-facade-wall-only',
      category: 'exterior-building',
      minX: 12.9,
      maxX: 78,
      minY: 0,
      maxY: 36,
      minZ: -12.7,
      maxZ: -11.1,
      blocksCamera: true,
    },
  ];

  return [...preservedR3, ...facadeBarriers, ...archSpec.staticColliders];
}

export const PHASE_R4_STATIC_COLLIDERS: readonly SolidAabbCollider[] =
  buildPhaseR4StaticColliders();

interface SupportSample {
  readonly y: number;
  readonly kind: 'deck' | 'stair' | 'escalator' | 'elevator';
  readonly escalator?: OperationalEscalatorSpec;
  readonly elevatorShaftId?: string;
}

/**
 * Samples the highest valid walkable support surface (floor deck, staircase flight/landing,
 * operational escalator belt, or active elevator cabin floor) beneath `(x, y, z)` within
 * natural step-up tolerance (`+0.68m`).
 */
export function sampleMultiFloorSupport(
  x: number,
  y: number,
  z: number,
  archSpec: MegaMallArchitectureSpec,
  elevatorController?: OperationalElevatorController,
): SupportSample | null {
  const maxStepUpY = y + 0.68;
  let best: SupportSample | null = null;

  const consider = (candidate: SupportSample) => {
    if (candidate.y > maxStepUpY) {
      return;
    }
    if (!best || candidate.y > best.y) {
      best = candidate;
    }
  };

  // 1. Operational Elevator Cabin Floor (checked first when player stands inside cabin)
  if (elevatorController) {
    for (const shaft of elevatorController.getShaftStates()) {
      const halfW = shaft.spec.cabinWidthX / 2 + 0.1;
      const halfD = shaft.spec.cabinDepthZ / 2 + 0.1;
      if (
        x >= shaft.spec.centerX - halfW &&
        x <= shaft.spec.centerX + halfW &&
        z >= shaft.spec.centerZ - halfD &&
        z <= shaft.spec.centerZ + halfD &&
        Math.abs(y - shaft.currentY) <= 1.2
      ) {
        consider({
          y: shaft.currentY,
          kind: 'elevator',
          elevatorShaftId: shaft.spec.id,
        });
      }
    }
  }

  // 2. Operational Escalator Belts & Entry/Exit Landings
  for (const esc of archSpec.escalators) {
    const halfW = esc.widthX / 2 + 0.05;
    if (x < esc.centerX - halfW || x > esc.centerX + halfW) {
      continue;
    }
    const zMin = esc.lowEndZ - esc.landingDepthZ;
    const zMax = esc.highEndZ + esc.landingDepthZ;
    if (z < zMin || z > zMax) {
      continue;
    }

    let surfaceY: number;
    if (z <= esc.lowEndZ) {
      surfaceY = esc.lowElevationY;
    } else if (z >= esc.highEndZ) {
      surfaceY = esc.highElevationY;
    } else {
      const t = (z - esc.lowEndZ) / (esc.highEndZ - esc.lowEndZ);
      surfaceY = esc.lowElevationY + t * (esc.highElevationY - esc.lowElevationY);
    }

    // Only engage the escalator layer near the player's vertical altitude (avoid jumping up 5.2m)
    if (surfaceY <= maxStepUpY && surfaceY >= y - 1.35) {
      consider({
        y: surfaceY,
        kind: 'escalator',
        escalator: esc,
      });
    }
  }

  // 3. Walkable Staircase Landings & Inclined Step Flights
  for (const landing of archSpec.stairLandings) {
    if (
      x >= landing.minX - 0.1 &&
      x <= landing.maxX + 0.1 &&
      z >= landing.minZ - 0.1 &&
      z <= landing.maxZ + 0.1 &&
      landing.elevationY <= maxStepUpY &&
      landing.elevationY >= y - 1.4
    ) {
      consider({ y: landing.elevationY, kind: 'stair' });
    }
  }

  for (const flight of archSpec.stairFlights) {
    if (
      x >= flight.minX - 0.12 &&
      x <= flight.maxX + 0.12 &&
      z >= flight.minZ - 0.08 &&
      z <= flight.maxZ + 0.08
    ) {
      const denom = flight.endX - flight.startX;
      const t = denom !== 0 ? Math.max(0, Math.min(1, (x - flight.startX) / denom)) : 0;
      const stairY = flight.startY + t * (flight.endY - flight.startY);
      if (stairY <= maxStepUpY && stairY >= y - 1.4) {
        consider({ y: stairY, kind: 'stair' });
      }
    }
  }

  // 4. Horizontal Floor Decks across B1–L8
  for (const deck of archSpec.walkableDecks) {
    if (
      x >= deck.minX &&
      x <= deck.maxX &&
      z >= deck.minZ &&
      z <= deck.maxZ &&
      deck.elevationY <= maxStepUpY
    ) {
      consider({ y: deck.elevationY, kind: 'deck' });
    }
  }

  return best;
}

function resolveMultiFloorHorizontalCollisions(
  x: number,
  y: number,
  z: number,
  radius: number,
  colliders: readonly SolidAabbCollider[],
  archSpec: MegaMallArchitectureSpec,
): { readonly x: number; readonly z: number; readonly hitId: string | null } {
  let nextX = x;
  let nextZ = z;
  let hitId: string | null = null;
  const playerTop = y + PLAYER_PHYSICS_CONSTANTS.height;
  const env = archSpec.playableEnvelope;

  for (let pass = 0; pass < 2; pass += 1) {
    for (const box of colliders) {
      if (playerTop <= box.minY + 0.05 || y >= box.maxY - 0.05) {
        continue;
      }

      const closestX = Math.max(box.minX, Math.min(nextX, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(nextZ, box.maxZ));
      const dx = nextX - closestX;
      const dz = nextZ - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        hitId = box.id;
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          nextX += (dx / dist) * overlap;
          nextZ += (dz / dist) * overlap;
        } else {
          const penLeft = Math.abs(nextX - box.minX);
          const penRight = Math.abs(box.maxX - nextX);
          const penBack = Math.abs(nextZ - box.minZ);
          const penFront = Math.abs(box.maxZ - nextZ);
          const minPen = Math.min(penLeft, penRight, penBack, penFront);
          if (minPen === penLeft) nextX = box.minX - radius;
          else if (minPen === penRight) nextX = box.maxX + radius;
          else if (minPen === penBack) nextZ = box.minZ - radius;
          else nextZ = box.maxZ + radius;
        }
      }
    }

    // Clamp to outer multi-floor envelope
    if (nextX < env.minX) {
      nextX = env.minX;
      hitId = 'world-boundary-west';
    } else if (nextX > env.maxX) {
      nextX = env.maxX;
      hitId = 'world-boundary-east';
    }
    if (nextZ < env.minZ) {
      nextZ = env.minZ;
      hitId = 'world-boundary-south';
    } else if (nextZ > env.maxZ) {
      nextZ = env.maxZ;
      hitId = 'world-boundary-north';
    }
  }

  return { x: nextX, z: nextZ, hitId };
}

/**
 * Advances multi-floor player physics across B1–L8 including:
 *  - Elevator cabin vertical carriage synchronization
 *  - Operational UP & DOWN escalator smooth riding
 *  - Real walkable dog-leg staircase climbing/descending
 *  - Multi-level deck ground detection, gravity, jump & safety guardrails
 */
export function stepMultiFloorPlayerPhysics(
  state: PlayerPhysicsState,
  input: GameplayInputFrame,
  cameraYawRad: number,
  rawDt: number,
  staticColliders: readonly SolidAabbCollider[],
  archSpec: MegaMallArchitectureSpec = REZVOK_MEGAMALL_ARCHITECTURE,
  elevatorController?: OperationalElevatorController,
): MultiFloorStepResult {
  const dt = Math.max(0, Math.min(rawDt, PLAYER_PHYSICS_CONSTANTS.maxStepDt));
  if (dt === 0) {
    return {
      state,
      activeEscalatorId: null,
      activeEscalatorDirection: null,
      insideElevatorShaftId: null,
      onStaircase: false,
    };
  }

  // 1. If player is standing inside a moving elevator cabin, carry player vertically with the cabin
  const carryingCabin = elevatorController?.findCabinContainingPoint(state) ?? null;
  if (carryingCabin && carryingCabin.phase === 'moving') {
    state.y = carryingCabin.currentY;
    state.vy = 0;
    state.grounded = true;
  }

  // 2. Combine static + dynamic elevator door-gated colliders
  const dynamicElevColliders = elevatorController ? elevatorController.buildDynamicColliders() : [];
  const allColliders =
    dynamicElevColliders.length > 0 ? [...staticColliders, ...dynamicElevColliders] : staticColliders;

  // 3. Normalize horizontal movement input
  let inX = input.moveX;
  let inZ = input.moveZ;
  const mag = Math.hypot(inX, inZ);
  if (mag > 1) {
    inX /= mag;
    inZ /= mag;
  }

  const sinYaw = Math.sin(cameraYawRad);
  const cosYaw = Math.cos(cameraYawRad);
  const desiredDirX = inZ * sinYaw + inX * cosYaw;
  const desiredDirZ = inZ * cosYaw - inX * sinYaw;

  const targetSpeed =
    mag > 0.05
      ? (input.run ? PLAYER_PHYSICS_CONSTANTS.runSpeed : PLAYER_PHYSICS_CONSTANTS.walkSpeed) *
        Math.min(1, mag)
      : 0;

  const targetVx = desiredDirX * targetSpeed;
  const targetVz = desiredDirZ * targetSpeed;

  const accelRate = state.grounded
    ? targetSpeed > 0.01
      ? PLAYER_PHYSICS_CONSTANTS.groundAccel
      : PLAYER_PHYSICS_CONSTANTS.groundDecel
    : PLAYER_PHYSICS_CONSTANTS.airAccel;

  const blend = 1 - Math.exp(-accelRate * dt);
  state.vx += (targetVx - state.vx) * blend;
  state.vz += (targetVz - state.vz) * blend;

  if (Math.hypot(state.vx, state.vz) < 0.03 && targetSpeed === 0) {
    state.vx = 0;
    state.vz = 0;
  }

  // 4. Detect if player is currently riding an operational escalator belt
  const preSupport = sampleMultiFloorSupport(state.x, state.y, state.z, archSpec, elevatorController);
  let escalatorVz = 0;
  let activeEscalatorId: string | null = null;
  let activeEscalatorDirection: 'up' | 'down' | null = null;

  if (
    preSupport?.kind === 'escalator' &&
    preSupport.escalator &&
    state.grounded &&
    state.z >= preSupport.escalator.lowEndZ - 0.55 &&
    state.z <= preSupport.escalator.highEndZ + 0.55
  ) {
    const esc = preSupport.escalator;
    activeEscalatorId = esc.id;
    activeEscalatorDirection = esc.direction;
    // UP escalator carries player toward +Z (highEndZ); DOWN escalator carries player toward -Z (lowEndZ)
    escalatorVz = esc.direction === 'up' ? esc.horizontalSpeedMps : -esc.horizontalSpeedMps;
  }

  // 5. Coyote time & buffered jump (disabled while riding a moving elevator so player stays seated safely)
  if (state.grounded) {
    state.coyoteTimer = PLAYER_PHYSICS_CONSTANTS.coyoteTimeSec;
  } else {
    state.coyoteTimer = Math.max(0, state.coyoteTimer - dt);
  }

  if (input.jumpPressed && !(carryingCabin && carryingCabin.phase === 'moving')) {
    state.jumpBufferTimer = PLAYER_PHYSICS_CONSTANTS.jumpBufferSec;
  } else {
    state.jumpBufferTimer = Math.max(0, state.jumpBufferTimer - dt);
  }

  if (state.jumpBufferTimer > 0 && state.coyoteTimer > 0) {
    state.vy = PLAYER_PHYSICS_CONSTANTS.jumpVelocity;
    state.grounded = false;
    state.coyoteTimer = 0;
    state.jumpBufferTimer = 0;
  }

  if (!input.jumpHeld && state.vy > 2.4) {
    state.vy *= 0.85;
  }

  state.vy = Math.max(
    PLAYER_PHYSICS_CONSTANTS.maxFallSpeed,
    state.vy + PLAYER_PHYSICS_CONSTANTS.gravity * dt,
  );

  // 6. Horizontal integration + collision sliding
  const prevX = state.x;
  const prevZ = state.z;
  const proposedX = state.x + state.vx * dt;
  const proposedZ = state.z + (state.vz + escalatorVz) * dt;
  const resolved = resolveMultiFloorHorizontalCollisions(
    proposedX,
    state.y,
    proposedZ,
    PLAYER_PHYSICS_CONSTANTS.radius,
    allColliders,
    archSpec,
  );

  state.x = resolved.x;
  state.z = resolved.z;
  state.lastCollisionId = resolved.hitId;

  const actualDx = state.x - prevX;
  const actualDz = state.z - prevZ;
  if (Math.abs(proposedX - state.x) > 0.001) {
    state.vx = actualDx / dt;
  }
  if (Math.abs(proposedZ - state.z) > 0.001 && escalatorVz === 0) {
    state.vz = actualDz / dt;
  }

  // 7. Multi-floor vertical integration & ground/stair/escalator/elevator snapping
  const postSupport = sampleMultiFloorSupport(state.x, state.y, state.z, archSpec, elevatorController);
  const wasGrounded = state.grounded;
  const nextY = state.y + state.vy * dt;

  if (postSupport) {
    const snapDownMargin = wasGrounded && state.vy <= 0 ? 0.58 : 0.04;
    if (nextY <= postSupport.y + snapDownMargin && state.vy <= 0.1) {
      state.y = postSupport.y;
      state.vy = 0;
      state.grounded = true;
    } else {
      state.y = nextY;
      state.grounded = false;
    }
  } else {
    state.y = nextY;
    state.grounded = false;
  }

  // Re-lock to moving elevator cabin floor if inside cabin
  const postCabin = elevatorController?.findCabinContainingPoint(state) ?? null;
  if (postCabin && state.y < postCabin.currentY + 0.15) {
    state.y = postCabin.currentY;
    state.vy = 0;
    state.grounded = true;
  }

  // 8. Multi-level anti-fall failsafe (only triggers well below B1 = -5.2m)
  if (state.y < archSpec.playableEnvelope.minY || !Number.isFinite(state.y)) {
    const safe = createInitialPlayerState();
    Object.assign(state, safe);
    return {
      state,
      activeEscalatorId: null,
      activeEscalatorDirection: null,
      insideElevatorShaftId: null,
      onStaircase: false,
    };
  }

  // 9. Gait accumulation, facing yaw, and locomotion state
  const stepDist = Math.hypot(actualDx, actualDz);
  state.horizontalSpeed = stepDist / dt;
  if (state.grounded && stepDist > 0.0005 && activeEscalatorId === null) {
    state.distanceWalked += stepDist;
  }

  if (mag > 0.08 && Math.hypot(desiredDirX, desiredDirZ) > 0.05) {
    const targetYaw = Math.atan2(desiredDirX, desiredDirZ);
    const turnBlend = 1 - Math.exp(-13 * dt);
    state.facingYaw += shortestAngleDelta(state.facingYaw, targetYaw) * turnBlend;
  }

  if (!state.grounded) {
    state.locomotion = 'jump';
  } else if (activeEscalatorId !== null && mag <= 0.08) {
    state.locomotion = 'idle';
  } else if (state.horizontalSpeed > PLAYER_PHYSICS_CONSTANTS.walkSpeed + 0.9) {
    state.locomotion = 'run';
  } else if (state.horizontalSpeed > 0.25) {
    state.locomotion = 'walk';
  } else {
    state.locomotion = 'idle';
  }

  return {
    state,
    activeEscalatorId,
    activeEscalatorDirection,
    insideElevatorShaftId: postCabin?.spec.id ?? null,
    onStaircase: postSupport?.kind === 'stair',
  };
}
