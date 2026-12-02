import test from 'node:test';
import assert from 'node:assert/strict';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Scene } from '@babylonjs/core/scene';
import { CHARACTER_PRESETS, DEFAULT_GUEST_PROFILE } from '../src/systems/launcher/types.ts';
import {
  buildMegaMallExterior,
  createMallMaterialPalette,
  MALL_LOBBY_SPEC,
  MEGA_MALL_EXTERIOR_SPEC,
} from '../src/systems/world/environment/index.ts';
import {
  buildFloorNavigationDirectory,
  createInitialPlayerState,
  createPlayerCharacter,
  MALL_WORLD_COLLIDERS,
  PLAYABLE_WORLD_BOUNDS,
  PLAYER_PHYSICS_CONSTANTS,
  REZVOK_MALL_POIS,
  resolveCameraCollision,
  resolvePlayerLocation,
  stepPlayerPhysics,
  type GameplayInputFrame,
} from '../src/systems/world/gameplay/index.ts';

function idleInput(overrides: Partial<GameplayInputFrame> = {}): GameplayInputFrame {
  return {
    moveX: 0,
    moveZ: 0,
    verticalMove: 0,
    run: false,
    jumpPressed: false,
    jumpHeld: false,
    lookDeltaYaw: 0,
    lookDeltaPitch: 0,
    ...overrides,
  };
}

test('Phase R3: provisional exterior dimensions remain explicitly provisional and unapproved', () => {
  assert.equal(MEGA_MALL_EXTERIOR_SPEC.isProvisional, true);
  assert.equal(MEGA_MALL_EXTERIOR_SPEC.ownerApproved, false);
  assert.ok(MEGA_MALL_EXTERIOR_SPEC.facadeTotalWidthX >= 120);
  assert.ok(MEGA_MALL_EXTERIOR_SPEC.atriumCrownTopY > MEGA_MALL_EXTERIOR_SPEC.wingHeightY);
});

test('Phase R3: player spawns cleanly outside the mall entrance and walks through the open portal into the Main Lobby and back outside', () => {
  const player = createInitialPlayerState();
  assert.equal(player.x, 0);
  assert.equal(player.y, 0);
  assert.equal(player.z, MEGA_MALL_EXTERIOR_SPEC.playerSpawn.position.z);
  assert.equal(player.grounded, true);

  const spawnLoc = resolvePlayerLocation(player);
  assert.equal(spawnLoc.isInsideMall, false);
  assert.equal(spawnLoc.floorId, 'L1');
  assert.equal(spawnLoc.areaName, 'Grand Arrival Forecourt');

  // Walk straight forward (+Z) at run speed for 4.5 seconds (approx 20+ meters from z=-24 -> into lobby)
  const dt = 1 / 60;
  for (let i = 0; i < 270; i += 1) {
    stepPlayerPhysics(player, idleInput({ moveZ: 1, run: true }), 0, dt, MALL_WORLD_COLLIDERS);
  }

  // Player must cross z = -12 entrance portal smoothly into the Main Lobby without snagging
  assert.ok(player.z > -8, `Expected player inside lobby (z > -8), got z=${player.z.toFixed(2)}`);
  assert.equal(player.y, 0);
  assert.equal(player.grounded, true);

  const insideLoc = resolvePlayerLocation(player);
  assert.equal(insideLoc.isInsideMall, true);
  assert.equal(insideLoc.floorId, 'L1');

  // Walk backward (-Z) back out through the portal into the exterior forecourt
  for (let i = 0; i < 260; i += 1) {
    stepPlayerPhysics(player, idleInput({ moveZ: -1, run: true }), 0, dt, MALL_WORLD_COLLIDERS);
  }

  assert.ok(player.z < -14, `Expected player back outside (z < -14), got z=${player.z.toFixed(2)}`);
  assert.equal(resolvePlayerLocation(player).isInsideMall, false);
});

test('Phase R3: solid collision blocks facade glazing, exterior wings, reception desk, lobby walls, and static vertical circulation', () => {
  const dt = 1 / 60;

  // 1. Entrance flanking glass wall (X = 5.5 outside at Z = -14 walking +Z must NOT penetrate Z = -12)
  const atGlass = createInitialPlayerState();
  atGlass.x = 5.5;
  atGlass.z = -14.0;
  for (let i = 0; i < 120; i += 1) {
    stepPlayerPhysics(atGlass, idleInput({ moveZ: 1, run: true }), 0, dt, MALL_WORLD_COLLIDERS);
  }
  assert.ok(
    atGlass.z <= -12.2,
    `Player penetrated entrance glass glazing: z=${atGlass.z.toFixed(2)}`,
  );

  // 2. Reception desk inside lobby (X = 0, Z = -2 walking +Z must stop before reception desk front face)
  const atReception = createInitialPlayerState();
  atReception.x = 0;
  atReception.z = -2.0;
  for (let i = 0; i < 150; i += 1) {
    stepPlayerPhysics(atReception, idleInput({ moveZ: 1, run: true }), 0, dt, MALL_WORLD_COLLIDERS);
  }
  const receptionFrontZ = MALL_LOBBY_SPEC.reception.centerZ - MALL_LOBBY_SPEC.reception.depth / 2;
  assert.ok(
    atReception.z <= receptionFrontZ - PLAYER_PHYSICS_CONSTANTS.radius + 0.05,
    `Player walked through reception counter (frontZ=${receptionFrontZ.toFixed(2)}): z=${atReception.z.toFixed(2)}`,
  );

  // 3. West exterior retail wing facade (X = -22, Z = -16 walking +Z must stop cleanly before wing wall)
  const atWing = createInitialPlayerState();
  atWing.x = -22;
  atWing.z = -16;
  for (let i = 0; i < 120; i += 1) {
    stepPlayerPhysics(atWing, idleInput({ moveZ: 1, run: true }), 0, dt, MALL_WORLD_COLLIDERS);
  }
  assert.ok(atWing.z < -12.0, `Player walked through exterior west wing wall: z=${atWing.z.toFixed(2)}`);

  // 4. Static elevator core at north lobby wall (X = 0, Z = 7.5 walking +Z must stop before elevator shaft Z ≈ 10.6)
  const atElevator = createInitialPlayerState();
  atElevator.x = 0;
  atElevator.z = 7.5;
  for (let i = 0; i < 140; i += 1) {
    stepPlayerPhysics(atElevator, idleInput({ moveZ: 1, run: true }), 0, dt, MALL_WORLD_COLLIDERS);
  }
  assert.ok(
    atElevator.z < 10.7,
    `Player penetrated static elevator core: z=${atElevator.z.toFixed(2)}`,
  );

  // 5. Playable plaza outer south boundary keeps player within safe world envelope
  const atSouthEdge = createInitialPlayerState();
  atSouthEdge.z = -38.5;
  for (let i = 0; i < 120; i += 1) {
    stepPlayerPhysics(atSouthEdge, idleInput({ moveZ: -1, run: true }), 0, dt, MALL_WORLD_COLLIDERS);
  }
  assert.ok(
    atSouthEdge.z >= PLAYABLE_WORLD_BOUNDS.minZ - 0.01,
    `Player escaped playable south boundary: z=${atSouthEdge.z.toFixed(2)}`,
  );
});

test('Phase R3: jump impulse, gravity arc, landing settle, and anti-fall respawn work deterministically', () => {
  const player = createInitialPlayerState();
  const dt = 1 / 60;

  // Trigger jump
  stepPlayerPhysics(
    player,
    idleInput({ jumpPressed: true, jumpHeld: true }),
    0,
    dt,
    MALL_WORLD_COLLIDERS,
  );
  assert.equal(player.grounded, false);
  assert.equal(player.locomotion, 'jump');
  assert.ok(player.vy > 0);

  let maxHeight = player.y;
  for (let i = 0; i < 90; i += 1) {
    stepPlayerPhysics(player, idleInput({ jumpHeld: i < 20 }), 0, dt, MALL_WORLD_COLLIDERS);
    maxHeight = Math.max(maxHeight, player.y);
  }

  assert.ok(maxHeight > 0.7 && maxHeight < 2.2, `Unexpected jump apex: ${maxHeight.toFixed(2)}m`);
  assert.equal(player.grounded, true);
  assert.equal(player.y, 0);
  assert.equal(player.locomotion, 'idle');

  // Anti-fall recovery
  player.y = -3.0;
  player.vy = -5.0;
  stepPlayerPhysics(player, idleInput(), 0, dt, MALL_WORLD_COLLIDERS);
  assert.equal(player.y, 0);
  assert.equal(player.z, MEGA_MALL_EXTERIOR_SPEC.playerSpawn.position.z);
  assert.equal(player.grounded, true);
});

test('Phase R3: third-person camera collision pulls camera forward when blocked by lobby walls', () => {
  // Unobstructed exterior view behind spawn
  const clear = resolveCameraCollision(
    { x: 0, y: 1.9, z: -24 },
    { x: 0, y: 2.6, z: -28.8 },
    MALL_WORLD_COLLIDERS,
  );
  assert.equal(clear.obstructed, false);

  // Player standing near west lobby wall (X = -11.5, Z = 0) with camera wanting to clip behind X = -13 wall
  const blocked = resolveCameraCollision(
    { x: -11.5, y: 1.9, z: 0 },
    { x: -16.0, y: 2.3, z: 0 },
    MALL_WORLD_COLLIDERS,
  );
  assert.equal(blocked.obstructed, true);
  assert.ok(
    blocked.x > -13.0,
    `Expected camera pulled inside lobby wall (x > -13), got x=${blocked.x.toFixed(2)}`,
  );
});

test('Phase R3: navigation directory and POI registry accurately reflect B1-L8 masterplan and honest non-operational elements', () => {
  const floors = buildFloorNavigationDirectory();
  assert.equal(floors.length, 9);
  assert.equal(floors[0]?.floorId, 'L8');
  assert.equal(floors[floors.length - 1]?.floorId, 'B1');

  const l1 = floors.find((f) => f.floorId === 'L1');
  assert.equal(l1?.status, 'playable-entrance-lobby');
  const l2 = floors.find((f) => f.floorId === 'L2');
  assert.equal(l2?.status, 'planned-phase-r4');

  const escalators = REZVOK_MALL_POIS.find((p) => p.id === 'poi-static-escalators');
  const elevators = REZVOK_MALL_POIS.find((p) => p.id === 'poi-static-elevators');
  assert.equal(escalators?.status, 'static-non-operational');
  assert.equal(elevators?.status, 'static-non-operational');
});

test('Phase R3: Mega Mall exterior & procedural 3D character construct, animate, toggle visibility, and dispose cleanly on NullEngine', () => {
  const originalDocument = (globalThis as { document?: unknown }).document;
  const stubCtx = new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (prop === 'createLinearGradient' || prop === 'createRadialGradient') {
          return () => ({ addColorStop: () => {} });
        }
        return () => {};
      },
      set: () => true,
    },
  );
  Object.defineProperty(globalThis, 'document', {
    value: {
      addEventListener: () => {},
      removeEventListener: () => {},
      createElement: (tag: string) =>
        tag === 'canvas' ? { width: 1024, height: 256, getContext: () => stubCtx } : {},
    },
    configurable: true,
    writable: true,
  });

  const engine = new NullEngine();
  const scene = new Scene(engine);

  try {
    const palette = createMallMaterialPalette(scene);
    const root = new TransformNode('test-exterior-parent', scene);

    const exterior = buildMegaMallExterior(scene, palette, root);
    assert.ok(exterior.meshCount >= 100);
    assert.equal(
      exterior.instancedCounts.wingSunFins,
      MEGA_MALL_EXTERIOR_SPEC.instancingCounts.wingSunFinsPerSide * 2,
    );
    assert.equal(
      exterior.instancedCounts.plazaBollards,
      MEGA_MALL_EXTERIOR_SPEC.instancingCounts.plazaBollards,
    );
    assert.equal(
      exterior.instancedCounts.plazaLampPosts,
      MEGA_MALL_EXTERIOR_SPEC.instancingCounts.plazaLampPosts * 2,
    );

    const character = createPlayerCharacter(scene, DEFAULT_GUEST_PROFILE);
    assert.ok(character.meshCount >= 20);
    assert.ok(character.materialCount >= 8);

    const preset = CHARACTER_PRESETS[2];
    if (preset) {
      character.applyProfile({
        ...DEFAULT_GUEST_PROFILE,
        outfitColor: preset.outfitColor,
        accessory: 'cap',
      });
    }

    // First-person visibility toggle & locomotion animation states
    const state = createInitialPlayerState();
    character.updateAnimation(state, 0.016, false);
    state.locomotion = 'run';
    state.distanceWalked = 4.2;
    character.updateAnimation(state, 0.016, false);
    character.setVisible(false);
    assert.equal(character.root.isEnabled(), false);
    character.setVisible(true);
    assert.equal(character.root.isEnabled(), true);

    // Clean deterministic disposal
    character.dispose();
    exterior.dispose();
    palette.dispose();
    root.dispose();
  } finally {
    scene.dispose();
    engine.dispose();
    if (originalDocument === undefined) {
      Reflect.deleteProperty(globalThis, 'document');
    } else {
      Object.defineProperty(globalThis, 'document', {
        value: originalDocument,
        configurable: true,
        writable: true,
      });
    }
  }
});
