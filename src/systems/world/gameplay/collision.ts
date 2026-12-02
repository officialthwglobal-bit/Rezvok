/**
 * Deterministic Collision, Gravity, Player Movement Physics & Camera Wall-Collision
 * Solver for Rezvok Shopping Mall (Phase R3).
 *
 * Architecture Note (Honest Documentation):
 * Uses a lightweight, deterministic circle-vs-AABB + height-clamp + ray-vs-AABB
 * solver synchronized 1:1 with `MALL_LOBBY_SPEC`, `FloorConfig`, and
 * `MEGA_MALL_EXTERIOR_SPEC` instead of adding a multi-megabyte external physics
 * WASM bundle. Supports smooth wall sliding, stable gravity & jump, world bounds
 * enforcement, safe spawn/respawn, and third-person camera anti-clipping pull-in.
 */

import { MALL_LOBBY_SPEC } from '../environment/config.ts';
import {
  PROVISIONAL_ELEVATOR_CONFIG,
  PROVISIONAL_ESCALATOR_CONFIG,
  REPRESENTATIVE_UPPER_FLOOR_DEF,
} from '../environment/floors/FloorConfig.ts';
import { MEGA_MALL_EXTERIOR_SPEC } from '../environment/exterior/exteriorConfig.ts';
import type { GameplayInputFrame, PlayerPhysicsState } from './types.ts';

export type ColliderCategory =
  | 'exterior-building'
  | 'entrance-facade'
  | 'lobby-wall'
  | 'pillar'
  | 'furniture'
  | 'planter'
  | 'vertical-static'
  | 'world-boundary';

export interface SolidAabbCollider {
  readonly id: string;
  readonly category: ColliderCategory;
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly minZ: number;
  readonly maxZ: number;
  /** Whether third-person camera rays pull inward when intersecting this solid. */
  readonly blocksCamera: boolean;
}

export const PLAYER_PHYSICS_CONSTANTS = {
  radius: 0.36,
  height: 1.74,
  walkSpeed: 4.3,
  runSpeed: 7.4,
  groundAccel: 26,
  groundDecel: 22,
  airAccel: 10,
  gravity: -21.5,
  jumpVelocity: 7.1,
  maxFallSpeed: -24,
  coyoteTimeSec: 0.09,
  jumpBufferSec: 0.1,
  maxStepDt: 0.05,
  fallRespawnThresholdY: -2.5,
} as const;

export const PLAYABLE_WORLD_BOUNDS = {
  minX: MEGA_MALL_EXTERIOR_SPEC.playablePlaza.minX + 0.6,
  maxX: MEGA_MALL_EXTERIOR_SPEC.playablePlaza.maxX - 0.6,
  minZ: MEGA_MALL_EXTERIOR_SPEC.playablePlaza.minZ + 0.6,
  maxZ: MALL_LOBBY_SPEC.northWallZ - 0.2,
} as const;

export const FREE_CAMERA_BOUNDS = {
  minX: -84,
  maxX: 84,
  minY: -4.4,
  maxY: 44.2,
  minZ: -64,
  maxZ: 75.2,
} as const;

function boxFromCenter(
  id: string,
  category: ColliderCategory,
  cx: number,
  cz: number,
  widthX: number,
  depthZ: number,
  minY: number,
  maxY: number,
  blocksCamera = true,
): SolidAabbCollider {
  return {
    id,
    category,
    minX: cx - widthX / 2,
    maxX: cx + widthX / 2,
    minY,
    maxY,
    minZ: cz - depthZ / 2,
    maxZ: cz + depthZ / 2,
    blocksCamera,
  };
}

/**
 * Builds the canonical solid AABB collider catalog synchronized directly with
 * the visible Phase 2.2/2.3 lobby & Phase R3 Mega Mall exterior architecture.
 */
export function buildMallWorldColliders(): readonly SolidAabbCollider[] {
  const colliders: SolidAabbCollider[] = [];
  const { entranceZ, northWallZ, lobbyWidth, ceilingHeight, reception, loungeOffsetsX, loungeCenterZ, directoryTotemPositions } =
    MALL_LOBBY_SPEC;
  const halfLobbyW = lobbyWidth / 2; // 13.0
  const portalHalfW = MEGA_MALL_EXTERIOR_SPEC.entrancePortalHalfWidthX; // 2.95 (exact sliding door clearance)
  const wingHalfSpan = MEGA_MALL_EXTERIOR_SPEC.facadeTotalWidthX / 2; // 78.0
  const wingDepth = MEGA_MALL_EXTERIOR_SPEC.wingMassingDepthZ;
  const wingH = MEGA_MALL_EXTERIOR_SPEC.wingHeightY;

  // 1. Exterior Mega Mall West & East Wing Enclosures (blocks walking through exterior walls)
  colliders.push(
    {
      id: 'exterior-west-wing-shell',
      category: 'exterior-building',
      minX: -wingHalfSpan,
      maxX: -halfLobbyW + 0.1,
      minY: 0,
      maxY: wingH,
      minZ: entranceZ - 0.7,
      maxZ: entranceZ + wingDepth,
      blocksCamera: true,
    },
    {
      id: 'exterior-east-wing-shell',
      category: 'exterior-building',
      minX: halfLobbyW - 0.1,
      maxX: wingHalfSpan,
      minY: 0,
      maxY: wingH,
      minZ: entranceZ - 0.7,
      maxZ: entranceZ + wingDepth,
      blocksCamera: true,
    },
  );

  // 2. Main Entrance Curtain Wall + Partially Open Sliding Door Panels
  // Leaves an exact 5.9m open central walk-through doorway [-2.95, +2.95] at Z = -12
  colliders.push(
    {
      id: 'entrance-facade-west-glazing',
      category: 'entrance-facade',
      minX: -halfLobbyW - 0.3,
      maxX: -portalHalfW,
      minY: 0,
      maxY: ceilingHeight + 0.6,
      minZ: entranceZ - 0.55,
      maxZ: entranceZ + 0.45,
      blocksCamera: true,
    },
    {
      id: 'entrance-facade-east-glazing',
      category: 'entrance-facade',
      minX: portalHalfW,
      maxX: halfLobbyW + 0.3,
      minY: 0,
      maxY: ceilingHeight + 0.6,
      minZ: entranceZ - 0.55,
      maxZ: entranceZ + 0.45,
      blocksCamera: true,
    },
    // Upper transom wall directly above the open entrance portal (only blocks high camera/jumps, open below 4.5m)
    {
      id: 'entrance-portal-upper-transom',
      category: 'entrance-facade',
      minX: -portalHalfW,
      maxX: portalHalfW,
      minY: MALL_LOBBY_SPEC.entranceOpeningHeight,
      maxY: ceilingHeight + 0.6,
      minZ: entranceZ - 0.55,
      maxZ: entranceZ + 0.45,
      blocksCamera: true,
    },
  );

  // Twin exterior arrival canopy piers (X = ±7.45, Z = -15.95)
  const canopyWidth = MALL_LOBBY_SPEC.entranceOpeningWidth + 6.4;
  const canopyPierX = canopyWidth / 2 - 0.55;
  const canopyPierZ = entranceZ - MALL_LOBBY_SPEC.canopyProjection + 0.25;
  for (const side of [-1, 1] as const) {
    colliders.push(
      boxFromCenter(
        `entrance-canopy-pier-${side < 0 ? 'west' : 'east'}`,
        'pillar',
        side * canopyPierX,
        canopyPierZ,
        0.64,
        0.64,
        0,
        MALL_LOBBY_SPEC.canopyClearanceY + 0.45,
        true,
      ),
    );
  }

  // 3. Preserved Main Lobby Interior Perimeter Walls (West, East, North)
  colliders.push(
    {
      id: 'lobby-west-wall',
      category: 'lobby-wall',
      minX: -halfLobbyW - 0.8,
      maxX: -halfLobbyW + 0.55,
      minY: 0,
      maxY: ceilingHeight + 0.6,
      minZ: entranceZ - 0.2,
      maxZ: northWallZ + 0.8,
      blocksCamera: true,
    },
    {
      id: 'lobby-east-wall',
      category: 'lobby-wall',
      minX: halfLobbyW - 0.55,
      maxX: halfLobbyW + 0.8,
      minY: 0,
      maxY: ceilingHeight + 0.6,
      minZ: entranceZ - 0.2,
      maxZ: northWallZ + 0.8,
      blocksCamera: true,
    },
    {
      id: 'lobby-north-wall',
      category: 'lobby-wall',
      minX: -halfLobbyW - 0.8,
      maxX: halfLobbyW + 0.8,
      minY: 0,
      maxY: ceilingHeight + 0.6,
      minZ: northWallZ - 0.22,
      maxZ: northWallZ + 1.1,
      blocksCamera: true,
    },
  );

  // 4. Reception Counter & Backdrop Monolith
  colliders.push(
    boxFromCenter(
      'lobby-reception-counter',
      'furniture',
      reception.centerX,
      reception.centerZ,
      reception.width + 0.16,
      reception.depth + 0.16,
      0,
      reception.counterHeight + 0.35,
      false,
    ),
    boxFromCenter(
      'lobby-reception-backdrop',
      'furniture',
      reception.centerX,
      reception.backdropZ,
      5.45,
      0.58,
      0,
      3.95,
      true,
    ),
  );

  // 5. Twin Lobby Lounge Seating Islands (sofas + central coffee table)
  for (const side of [-1, 1] as const) {
    const sideName = side < 0 ? 'west' : 'east';
    const cx = side < 0 ? loungeOffsetsX[0] : loungeOffsetsX[1];
    // South & North sofas
    colliders.push(
      boxFromCenter(`lobby-sofa-${sideName}-south`, 'furniture', cx, loungeCenterZ - 1.95, 3.16, 1.04, 0, 0.9, false),
      boxFromCenter(`lobby-sofa-${sideName}-north`, 'furniture', cx, loungeCenterZ + 1.95, 3.16, 1.04, 0, 0.9, false),
      boxFromCenter(`lobby-table-${sideName}`, 'furniture', cx, loungeCenterZ, 1.76, 1.02, 0, 0.5, false),
    );
  }

  // 6. Four Indoor Monolithic Stone Planters & Two Directory Totems
  const indoorPlanters = [
    { id: 'sw', x: -6.1, z: -9.8 },
    { id: 'se', x: 6.1, z: -9.8 },
    { id: 'nw', x: -9.8, z: 7.4 },
    { id: 'ne', x: 9.8, z: 7.4 },
  ];
  for (const p of indoorPlanters) {
    colliders.push(boxFromCenter(`lobby-planter-${p.id}`, 'planter', p.x, p.z, 1.48, 1.48, 0, 2.2, false));
  }
  for (let i = 0; i < directoryTotemPositions.length; i += 1) {
    const t = directoryTotemPositions[i];
    if (!t) continue;
    colliders.push(boxFromCenter(`lobby-directory-totem-${i}`, 'furniture', t.x, t.z, 1.24, 0.62, 0, 2.35, false));
  }

  // 7. Phase 2.3 Upper-Gallery Structural Support Columns
  for (const col of REPRESENTATIVE_UPPER_FLOOR_DEF.supportColumns) {
    colliders.push(boxFromCenter(`gallery-column-${col.id}`, 'pillar', col.x, col.z, 0.72, 0.72, 0, 4.9, true));
  }

  // 8. Static Escalator Bank Footprint & Static Twin Elevator Core
  const escMinZ = Math.min(...PROVISIONAL_ESCALATOR_CONFIG.units.map((u) => u.centerZ)) -
    PROVISIONAL_ESCALATOR_CONFIG.unitWidth / 2 - 0.2;
  const escMaxZ = Math.max(...PROVISIONAL_ESCALATOR_CONFIG.units.map((u) => u.centerZ)) +
    PROVISIONAL_ESCALATOR_CONFIG.unitWidth / 2 + 0.2;
  colliders.push({
    id: 'static-escalator-bank',
    category: 'vertical-static',
    minX: PROVISIONAL_ESCALATOR_CONFIG.inclineStartX - PROVISIONAL_ESCALATOR_CONFIG.landingLength - 0.15,
    maxX: PROVISIONAL_ESCALATOR_CONFIG.inclineEndX + PROVISIONAL_ESCALATOR_CONFIG.landingLength + 0.15,
    minY: 0,
    maxY: 4.8,
    minZ: escMinZ,
    maxZ: escMaxZ,
    blocksCamera: true,
  });

  const elevTotalW =
    PROVISIONAL_ELEVATOR_CONFIG.shaftCount * PROVISIONAL_ELEVATOR_CONFIG.shaftWidth +
    (PROVISIONAL_ELEVATOR_CONFIG.shaftCount + 1) * PROVISIONAL_ELEVATOR_CONFIG.dividerWidth;
  colliders.push({
    id: 'static-elevator-core',
    category: 'vertical-static',
    minX: PROVISIONAL_ELEVATOR_CONFIG.centerX - elevTotalW / 2 - 0.1,
    maxX: PROVISIONAL_ELEVATOR_CONFIG.centerX + elevTotalW / 2 + 0.1,
    minY: 0,
    maxY: ceilingHeight,
    minZ: PROVISIONAL_ELEVATOR_CONFIG.frontZ - 0.1,
    maxZ: PROVISIONAL_ELEVATOR_CONFIG.frontZ + PROVISIONAL_ELEVATOR_CONFIG.shaftDepth + 0.1,
    blocksCamera: true,
  });

  // 9. Exterior Arrival Plaza Planters, Benches, and Wayfinding Pylons
  for (const planter of MEGA_MALL_EXTERIOR_SPEC.planters) {
    colliders.push(
      boxFromCenter(
        planter.id,
        'planter',
        planter.centerX,
        planter.centerZ,
        planter.widthX + 0.1,
        planter.depthZ + 0.1,
        0,
        planter.height + 0.4,
        false,
      ),
    );
  }
  for (const bench of MEGA_MALL_EXTERIOR_SPEC.benches) {
    colliders.push(
      boxFromCenter(
        bench.id,
        'furniture',
        bench.centerX,
        bench.centerZ,
        bench.widthX + 0.08,
        bench.depthZ + 0.08,
        0,
        0.55,
        false,
      ),
    );
  }
  for (const pylon of MEGA_MALL_EXTERIOR_SPEC.wayfindingPylons) {
    colliders.push(
      boxFromCenter(
        pylon.id,
        'pillar',
        pylon.centerX,
        pylon.centerZ,
        pylon.widthX + 0.12,
        pylon.depthZ + 0.12,
        0,
        pylon.height,
        true,
      ),
    );
  }

  return colliders;
}

export const MALL_WORLD_COLLIDERS: readonly SolidAabbCollider[] = buildMallWorldColliders();

/**
 * Creates a fresh grounded PlayerPhysicsState at the validated main entrance
 * arrival forecourt spawn point.
 */
export function createInitialPlayerState(): PlayerPhysicsState {
  const { position, yawRad } = MEGA_MALL_EXTERIOR_SPEC.playerSpawn;
  return {
    x: position.x,
    y: position.y,
    z: position.z,
    vx: 0,
    vy: 0,
    vz: 0,
    facingYaw: yawRad,
    grounded: true,
    locomotion: 'idle',
    horizontalSpeed: 0,
    coyoteTimer: PLAYER_PHYSICS_CONSTANTS.coyoteTimeSec,
    jumpBufferTimer: 0,
    distanceWalked: 0,
    lastCollisionId: null,
  };
}

/**
 * Shortest signed angular delta in [-PI, +PI].
 */
export function shortestAngleDelta(fromRad: number, toRad: number): number {
  let diff = (toRad - fromRad) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/**
 * Resolves circle-vs-AABB overlap on XZ against all solid colliders whose
 * vertical span overlaps the player's capsule `[y, y + height]`.
 */
export function resolveHorizontalCollisions(
  x: number,
  y: number,
  z: number,
  radius: number,
  colliders: readonly SolidAabbCollider[],
): { readonly x: number; readonly z: number; readonly hitId: string | null } {
  let nextX = x;
  let nextZ = z;
  let hitId: string | null = null;
  const playerTop = y + PLAYER_PHYSICS_CONSTANTS.height;

  // Two passes stabilize corner contacts cleanly without jitter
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
          // Center penetrated inside AABB — push out along shallowest axis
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

    // Enforce playable world perimeter bounds
    if (nextX < PLAYABLE_WORLD_BOUNDS.minX) {
      nextX = PLAYABLE_WORLD_BOUNDS.minX;
      hitId = 'world-boundary-west';
    } else if (nextX > PLAYABLE_WORLD_BOUNDS.maxX) {
      nextX = PLAYABLE_WORLD_BOUNDS.maxX;
      hitId = 'world-boundary-east';
    }
    if (nextZ < PLAYABLE_WORLD_BOUNDS.minZ) {
      nextZ = PLAYABLE_WORLD_BOUNDS.minZ;
      hitId = 'world-boundary-south';
    } else if (nextZ > PLAYABLE_WORLD_BOUNDS.maxZ) {
      nextZ = PLAYABLE_WORLD_BOUNDS.maxZ;
      hitId = 'world-boundary-north';
    }
  }

  return { x: nextX, z: nextZ, hitId };
}

/**
 * Advances the player character physics by one clamped timestep `dt`, relative
 * to the active camera look yaw (`cameraYawRad`, where `0` looks toward `+Z`).
 */
export function stepPlayerPhysics(
  state: PlayerPhysicsState,
  input: GameplayInputFrame,
  cameraYawRad: number,
  rawDt: number,
  colliders: readonly SolidAabbCollider[] = MALL_WORLD_COLLIDERS,
): PlayerPhysicsState {
  const dt = Math.max(0, Math.min(rawDt, PLAYER_PHYSICS_CONSTANTS.maxStepDt));
  if (dt === 0) {
    return state;
  }

  // Normalize diagonal input so diagonals never move faster than cardinal axes
  let inX = input.moveX;
  let inZ = input.moveZ;
  const mag = Math.hypot(inX, inZ);
  if (mag > 1) {
    inX /= mag;
    inZ /= mag;
  }

  // Forward vector in Babylon left-handed space: yaw = 0 faces +Z, yaw = +PI/2 faces +X
  const sinYaw = Math.sin(cameraYawRad);
  const cosYaw = Math.cos(cameraYawRad);
  const desiredDirX = inZ * sinYaw + inX * cosYaw;
  const desiredDirZ = inZ * cosYaw - inX * sinYaw;

  const targetSpeed = mag > 0.05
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

  // Coyote time & buffered edge-triggered jump
  if (state.grounded) {
    state.coyoteTimer = PLAYER_PHYSICS_CONSTANTS.coyoteTimeSec;
  } else {
    state.coyoteTimer = Math.max(0, state.coyoteTimer - dt);
  }

  if (input.jumpPressed) {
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

  // Variable jump height cut when jump key is released early while ascending
  if (!input.jumpHeld && state.vy > 2.4) {
    state.vy *= 0.85;
  }

  // Gravity integration
  state.vy = Math.max(
    PLAYER_PHYSICS_CONSTANTS.maxFallSpeed,
    state.vy + PLAYER_PHYSICS_CONSTANTS.gravity * dt,
  );

  // Horizontal integration & collision sliding
  const prevX = state.x;
  const prevZ = state.z;
  const proposedX = state.x + state.vx * dt;
  const proposedZ = state.z + state.vz * dt;
  const resolved = resolveHorizontalCollisions(
    proposedX,
    state.y,
    proposedZ,
    PLAYER_PHYSICS_CONSTANTS.radius,
    colliders,
  );

  state.x = resolved.x;
  state.z = resolved.z;
  state.lastCollisionId = resolved.hitId;

  // Dampen velocity along blocked axes so sliding stays smooth
  const actualDx = state.x - prevX;
  const actualDz = state.z - prevZ;
  if (Math.abs(proposedX - state.x) > 0.001) {
    state.vx = actualDx / dt;
  }
  if (Math.abs(proposedZ - state.z) > 0.001) {
    state.vz = actualDz / dt;
  }

  // Vertical integration & ground plane detection (y = 0 across forecourt & L1 lobby)
  state.y += state.vy * dt;
  if (state.y <= 0) {
    state.y = 0;
    state.vy = 0;
    state.grounded = true;
  } else {
    state.grounded = false;
  }

  // Anti-fall-through failsafe -> respawn safely at main entrance forecourt
  if (state.y < PLAYER_PHYSICS_CONSTANTS.fallRespawnThresholdY || !Number.isFinite(state.y)) {
    const safe = createInitialPlayerState();
    Object.assign(state, safe);
    return state;
  }

  // Distance-synced gait accumulation & smooth facing rotation toward movement direction
  const stepDist = Math.hypot(actualDx, actualDz);
  state.horizontalSpeed = stepDist / dt;
  if (state.grounded && stepDist > 0.0005) {
    state.distanceWalked += stepDist;
  }

  if (mag > 0.08 && Math.hypot(desiredDirX, desiredDirZ) > 0.05) {
    const targetYaw = Math.atan2(desiredDirX, desiredDirZ);
    const turnBlend = 1 - Math.exp(-13 * dt);
    state.facingYaw += shortestAngleDelta(state.facingYaw, targetYaw) * turnBlend;
  }

  if (!state.grounded) {
    state.locomotion = 'jump';
  } else if (state.horizontalSpeed > PLAYER_PHYSICS_CONSTANTS.walkSpeed + 0.9) {
    state.locomotion = 'run';
  } else if (state.horizontalSpeed > 0.25) {
    state.locomotion = 'walk';
  } else {
    state.locomotion = 'idle';
  }

  return state;
}

/**
 * Ray-vs-AABB slab intersection returning entry distance fraction `t ∈ [0, 1]` or `null`.
 */
function intersectSegmentAabb(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  box: SolidAabbCollider,
): number | null {
  let tMin = 0;
  let tMax = 1;

  const axes: readonly [number, number, number, number][] = [
    [ox, dx, box.minX, box.maxX],
    [oy, dy, box.minY, box.maxY],
    [oz, dz, box.minZ, box.maxZ],
  ];

  for (const [origin, dir, minB, maxB] of axes) {
    if (Math.abs(dir) < 1e-8) {
      if (origin < minB || origin > maxB) {
        return null;
      }
    } else {
      let t1 = (minB - origin) / dir;
      let t2 = (maxB - origin) / dir;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) {
        return null;
      }
    }
  }

  return tMin >= 0 && tMin <= 1 ? tMin : null;
}

/**
 * Resolves third-person camera wall collision by pulling the desired camera
 * position inward whenever the segment from `pivot` to `desired` hits a solid
 * architectural wall/facade/column, maintaining a clean wall buffer.
 */
export function resolveCameraCollision(
  pivot: { readonly x: number; readonly y: number; readonly z: number },
  desired: { readonly x: number; readonly y: number; readonly z: number },
  colliders: readonly SolidAabbCollider[] = MALL_WORLD_COLLIDERS,
  wallBufferMeters = 0.34,
): { readonly x: number; readonly y: number; readonly z: number; readonly obstructed: boolean } {
  const dx = desired.x - pivot.x;
  const dy = desired.y - pivot.y;
  const dz = desired.z - pivot.z;
  const segLen = Math.hypot(dx, dy, dz);
  if (segLen < 0.001) {
    return { x: desired.x, y: Math.max(0.45, desired.y), z: desired.z, obstructed: false };
  }

  let bestT = 1;
  let obstructed = false;

  for (const box of colliders) {
    if (!box.blocksCamera) {
      continue;
    }
    const hitT = intersectSegmentAabb(pivot.x, pivot.y, pivot.z, dx, dy, dz, box);
    if (hitT !== null && hitT < bestT) {
      bestT = hitT;
      obstructed = true;
    }
  }

  let finalT = bestT;
  if (obstructed) {
    const bufferT = wallBufferMeters / segLen;
    finalT = Math.max(0.18, bestT - bufferT);
  }

  // Keep third-person camera cleanly above the local floor deck (works on both L1..L8 and B1 underground)
  const outX = pivot.x + dx * finalT;
  const outZ = pivot.z + dz * finalT;
  const minCameraY = pivot.y < 0 ? pivot.y - 1.35 : 0.45;
  let outY = Math.max(minCameraY, pivot.y + dy * finalT);
  const insideLobby =
    outY >= 0 &&
    outZ > MALL_LOBBY_SPEC.entranceZ - 0.2 &&
    outZ < MALL_LOBBY_SPEC.northWallZ + 0.2 &&
    Math.abs(outX) < MALL_LOBBY_SPEC.lobbyWidth / 2;
  if (insideLobby && outY > MALL_LOBBY_SPEC.ceilingHeight - 0.55) {
    outY = MALL_LOBBY_SPEC.ceilingHeight - 0.55;
    obstructed = true;
  }

  return { x: outX, y: outY, z: outZ, obstructed };
}
