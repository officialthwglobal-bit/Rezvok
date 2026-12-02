import test from 'node:test';
import assert from 'node:assert/strict';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Scene } from '@babylonjs/core/scene';
import {
  buildMegaMallArchitectureSpec,
  buildOperationalElevators,
  buildOperationalEscalators,
  buildWalkableStaircases,
  createMegaMallMaterialPalette,
  isPublicStreamableFloorChunk,
  OperationalElevatorController,
  PHASE_R4_RENDERED_FLOOR_IDS,
  PHASE_R4_STATIC_COLLIDERS,
  REZVOK_MEGAMALL_ARCHITECTURE,
  sampleMultiFloorSupport,
  stepMultiFloorPlayerPhysics,
} from '../src/systems/world/architecture/index.ts';
import { createMallMaterialPalette } from '../src/systems/world/environment/index.ts';
import { REPRESENTATIVE_UPPER_FLOOR_DEF } from '../src/systems/world/environment/floors/FloorConfig.ts';
import {
  buildMegaMallFloorDirectory,
  createInitialPlayerState,
  resolveCameraCollision,
  resolveMegaMallLocation,
  REZVOK_MEGAMALL_R4_POIS,
  type GameplayInputFrame,
} from '../src/systems/world/gameplay/index.ts';
import {
  resolveFloorAtElevation,
  REZVOK_MEGAMALL_MASTERPLAN,
} from '../src/systems/world/masterplan/index.ts';
import { createMegaMallFloorChunkAdapter } from '../src/systems/world/streaming/BabylonChunkAdapters.ts';
import {
  createStreamingPolicy,
  InstancingRegistry,
  ResourceDisposalTracker,
  ZoneStreamController,
} from '../src/systems/world/streaming/index.ts';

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

function installCanvasStub(): () => void {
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

  return () => {
    if (originalDocument === undefined) {
      Reflect.deleteProperty(globalThis, 'document');
    } else {
      Object.defineProperty(globalThis, 'document', {
        value: originalDocument,
        configurable: true,
        writable: true,
      });
    }
  };
}

test('Phase R4: 9-level architecture matches canonical B1–L8 datums, stays provisional, and preserves +4.8m legacy gallery', () => {
  const arch = buildMegaMallArchitectureSpec(REZVOK_MEGAMALL_MASTERPLAN);

  assert.equal(arch.isProvisional, true);
  assert.equal(arch.ownerApproved, false);
  assert.equal(arch.floors.length, 9);
  assert.deepEqual(
    arch.floors.map((f) => f.floorId),
    ['B1', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8'],
  );

  // Exact canonical floor elevation alignment
  const expectedElevations: Record<string, number> = {
    B1: -5.2,
    L1: 0,
    L2: 6.2,
    L3: 11.4,
    L4: 16.6,
    L5: 21.8,
    L6: 27.0,
    L7: 32.2,
    L8: 37.8,
  };
  for (const floor of arch.floors) {
    assert.equal(floor.elevationY, expectedElevations[floor.floorId]);
    assert.equal(
      resolveFloorAtElevation(REZVOK_MEGAMALL_MASTERPLAN.floors, floor.elevationY).id,
      floor.floorId,
      `Expected exact datum ${floor.elevationY}m to resolve to ${floor.floorId}`,
    );
  }
  assert.equal(arch.skylightRoofY, 44.6);

  // Legacy +4.8m Phase 2.3 gallery remains distinct from canonical L2 +6.2m
  assert.equal(REPRESENTATIVE_UPPER_FLOOR_DEF.elevationY, 4.8);
  assert.notEqual(REPRESENTATIVE_UPPER_FLOOR_DEF.elevationY, expectedElevations.L2);
  assert.match(arch.legacyGalleryPreservationNote, /4\.8m/);
  assert.match(arch.legacyGalleryPreservationNote, /6\.2m/);

  // Architectural distinctiveness across levels
  assert.equal(arch.floors.find((f) => f.floorId === 'B1')?.hasAtriumVoid, false);
  assert.equal(arch.floors.find((f) => f.floorId === 'L1')?.hasAtriumVoid, false);
  assert.equal(arch.floors.find((f) => f.floorId === 'L2')?.hasAtriumVoid, true);
  assert.equal(arch.floors.find((f) => f.floorId === 'L5')?.hasSkyBridge, true);
  assert.equal(arch.floors.find((f) => f.floorId === 'L8')?.hasSkylightRoof, true);

  // Vertical circulation inventory
  assert.equal(arch.elevatorShafts.length, 2);
  assert.equal(arch.escalators.length, 16); // 8 level pairs × (UP + DOWN)
  assert.equal(arch.stairFlights.length, 16); // 8 level pairs × (lower + upper dog-leg)
  assert.equal(arch.stairLandings.length, 17); // 9 floor landings + 8 mid-landings
  assert.equal(PHASE_R4_RENDERED_FLOOR_IDS.length, 9);
});

test('Phase R4: player walks from Exterior Forecourt through Main Lobby and open Grand Concourse Portal into L1 Grand Atrium', () => {
  const dt = 1 / 60;
  const elevators = new OperationalElevatorController(REZVOK_MEGAMALL_ARCHITECTURE);
  const player = createInitialPlayerState();

  // Start at spawn (0, 0, -24), walk through entrance portal into L1 Arrival Lobby
  for (let i = 0; i < 180; i += 1) {
    stepMultiFloorPlayerPhysics(
      player,
      idleInput({ moveZ: 1, run: true }),
      0,
      dt,
      PHASE_R4_STATIC_COLLIDERS,
      REZVOK_MEGAMALL_ARCHITECTURE,
      elevators,
    );
  }
  assert.ok(player.z > -10, `Expected inside lobby, got z=${player.z.toFixed(2)}`);

  // Sidestep west into the unobstructed lobby aisle (X ≈ -4.4) past reception & static escalators
  for (let i = 0; i < 65; i += 1) {
    stepMultiFloorPlayerPhysics(
      player,
      idleInput({ moveX: -1, run: false }),
      0,
      dt,
      PHASE_R4_STATIC_COLLIDERS,
      REZVOK_MEGAMALL_ARCHITECTURE,
      elevators,
    );
    if (player.x <= -4.4) {
      break;
    }
  }
  assert.ok(
    player.x < -3.8 && player.x > -5.5,
    `Expected in unobstructed west lobby aisle, got x=${player.x.toFixed(2)}`,
  );

  // Run north (+Z) directly through the open Grand Concourse Portal at Z = +14 into L1 Central Grand Atrium
  for (let i = 0; i < 360; i += 1) {
    stepMultiFloorPlayerPhysics(
      player,
      idleInput({ moveZ: 1, run: true }),
      0,
      dt,
      PHASE_R4_STATIC_COLLIDERS,
      REZVOK_MEGAMALL_ARCHITECTURE,
      elevators,
    );
  }

  assert.ok(
    player.z > 18.0,
    `Expected player inside L1 Central Grand Atrium (z > 18), got z=${player.z.toFixed(2)}`,
  );
  assert.equal(player.y, 0);
  assert.equal(player.grounded, true);

  const loc = resolveMegaMallLocation(player);
  assert.equal(loc.floorId, 'L1');
  assert.equal(loc.isInsideMall, true);
  assert.match(loc.areaName, /Grand Atrium/i);
});

test('Phase R4: L2–L8 atrium glass balustrades block falling into the open atrium void while allowing L5 Sky-Bridge crossing', () => {
  const dt = 1 / 60;
  const elevators = new OperationalElevatorController(REZVOK_MEGAMALL_ARCHITECTURE);

  // Stand on L2 South Atrium Bridge (0, 6.2, 18.0) and run north toward the void (Z = 20.8)
  const onL2 = createInitialPlayerState();
  onL2.x = 0;
  onL2.y = 6.2;
  onL2.z = 18.0;

  for (let i = 0; i < 120; i += 1) {
    stepMultiFloorPlayerPhysics(
      onL2,
      idleInput({ moveZ: 1, run: true }),
      0,
      dt,
      PHASE_R4_STATIC_COLLIDERS,
      REZVOK_MEGAMALL_ARCHITECTURE,
      elevators,
    );
  }
  assert.ok(
    onL2.z <= 20.4,
    `L2 south atrium railing failed to hold player: z=${onL2.z.toFixed(2)}`,
  );
  assert.equal(onL2.y, 6.2);

  // Stand on L5 West Atrium Gallery (-13.0, 21.8, 41.7) and walk east across the L5 Cross-Atrium Sky-Bridge to East Gallery!
  const onL5 = createInitialPlayerState();
  onL5.x = -13.0;
  onL5.y = 21.8;
  onL5.z = 41.7;

  for (let i = 0; i < 300; i += 1) {
    stepMultiFloorPlayerPhysics(
      onL5,
      idleInput({ moveX: 1, run: true }),
      0,
      dt,
      PHASE_R4_STATIC_COLLIDERS,
      REZVOK_MEGAMALL_ARCHITECTURE,
      elevators,
    );
  }
  assert.ok(
    onL5.x > 12.0,
    `Expected player to cross L5 Sky-Bridge to East Gallery (x > 12), got x=${onL5.x.toFixed(2)}`,
  );
  assert.equal(onL5.y, 21.8);
  assert.equal(onL5.grounded, true);
});

test('Phase R4: Operational Elevator full round-trip (door lock -> call -> board -> B1 -> L2 -> L8 -> L1) carries player accurately', () => {
  const dt = 1 / 60;
  const elevators = new OperationalElevatorController(REZVOK_MEGAMALL_ARCHITECTURE);
  const swShaft = REZVOK_MEGAMALL_ARCHITECTURE.elevatorShafts[0];
  assert.ok(swShaft);

  // Place player outside SW elevator call panel on L1
  const player = createInitialPlayerState();
  player.x = swShaft.callPanelX; // -13.9
  player.y = 0;
  player.z = swShaft.callPanelZ; // 17.4

  // 1. Before calling, closed shaft door MUST block entry into cabin X = -15.8
  for (let i = 0; i < 60; i += 1) {
    elevators.step(dt);
    stepMultiFloorPlayerPhysics(
      player,
      idleInput({ moveX: -1, run: true }),
      0,
      dt,
      PHASE_R4_STATIC_COLLIDERS,
      REZVOK_MEGAMALL_ARCHITECTURE,
      elevators,
    );
  }
  assert.ok(
    player.x > -14.3,
    `Closed elevator door failed to block player entry: x=${player.x.toFixed(2)}`,
  );

  // Interaction detector reports exterior call button available
  const outsidePrompt = elevators.evaluateInteraction(player, 'L1');
  assert.equal(outsidePrompt.kind, 'call-outside');
  assert.equal(outsidePrompt.shaftId, 'elev-atrium-sw');

  // 2. Call elevator to L1 -> doors open
  assert.equal(elevators.callToFloor('elev-atrium-sw', 'L1'), true);
  for (let i = 0; i < 60; i += 1) {
    elevators.step(dt);
  }
  assert.equal(elevators.getShaftState('elev-atrium-sw')?.phase, 'doors-open');
  assert.equal(elevators.getShaftState('elev-atrium-sw')?.doorOpenFactor, 1);

  // 3. Walk inside cabin (-X direction into centerX = -15.8)
  for (let i = 0; i < 90; i += 1) {
    elevators.step(dt);
    stepMultiFloorPlayerPhysics(
      player,
      idleInput({ moveX: -1, run: false }),
      0,
      dt,
      PHASE_R4_STATIC_COLLIDERS,
      REZVOK_MEGAMALL_ARCHITECTURE,
      elevators,
    );
  }
  const insidePrompt = elevators.evaluateInteraction(player, 'L1');
  assert.equal(insidePrompt.kind, 'inside-cabin');
  assert.equal(insidePrompt.shaftId, 'elev-atrium-sw');

  // Helper to ride elevator to a floor and verify exact landing datum & doors open
  const rideTo = (dest: 'B1' | 'L2' | 'L8' | 'L1', expectedY: number, maxTicks = 900) => {
    assert.equal(elevators.selectDestination('elev-atrium-sw', dest), true);
    let reached = false;
    for (let i = 0; i < maxTicks; i += 1) {
      elevators.step(dt);
      stepMultiFloorPlayerPhysics(
        player,
        idleInput(),
        0,
        dt,
        PHASE_R4_STATIC_COLLIDERS,
        REZVOK_MEGAMALL_ARCHITECTURE,
        elevators,
      );
      const st = elevators.getShaftState('elev-atrium-sw');
      if (st && st.currentFloorId === dest && st.phase === 'doors-open') {
        reached = true;
        break;
      }
    }
    assert.equal(reached, true, `Elevator failed to reach ${dest} and open doors`);
    assert.ok(
      Math.abs(player.y - expectedY) < 0.01,
      `Expected player at ${dest} (Y=${expectedY}), got Y=${player.y.toFixed(3)}`,
    );
  };

  // 4. Ride L1 -> B1 (-5.2m), exit onto B1 floor, verify B1 camera collision doesn't clamp up to +0.45m!
  rideTo('B1', -5.2);
  for (let i = 0; i < 90; i += 1) {
    elevators.step(dt);
    stepMultiFloorPlayerPhysics(
      player,
      idleInput({ moveX: 1 }),
      0,
      dt,
      PHASE_R4_STATIC_COLLIDERS,
      REZVOK_MEGAMALL_ARCHITECTURE,
      elevators,
    );
  }
  assert.ok(player.x > -13.6, `Expected exited onto B1 floor, got x=${player.x.toFixed(2)}`);
  assert.equal(player.y, -5.2);
  assert.equal(resolveMegaMallLocation(player).floorId, 'B1');

  const b1Cam = resolveCameraCollision(
    { x: player.x, y: player.y + 1.5, z: player.z },
    { x: player.x, y: player.y + 2.0, z: player.z - 3.5 },
    PHASE_R4_STATIC_COLLIDERS,
  );
  assert.ok(
    b1Cam.y < 0,
    `B1 camera should remain underground (< 0m), got y=${b1Cam.y.toFixed(2)}`,
  );

  // Re-board cabin on B1 and ride B1 -> L2 (+6.2m) -> L8 (+37.8m) -> L1 (0.0m)
  elevators.callToFloor('elev-atrium-sw', 'B1');
  for (let i = 0; i < 60; i += 1) elevators.step(dt);
  for (let i = 0; i < 90; i += 1) {
    elevators.step(dt);
    stepMultiFloorPlayerPhysics(
      player,
      idleInput({ moveX: -1 }),
      0,
      dt,
      PHASE_R4_STATIC_COLLIDERS,
      REZVOK_MEGAMALL_ARCHITECTURE,
      elevators,
    );
  }
  assert.equal(elevators.evaluateInteraction(player, 'B1').kind, 'inside-cabin');

  rideTo('L2', 6.2);
  rideTo('L8', 37.8);
  rideTo('L1', 0.0);
});

test('Phase R4: Operational UP & DOWN escalators smoothly transport a standing player between floors without clipping', () => {
  const dt = 1 / 60;
  const elevators = new OperationalElevatorController(REZVOK_MEGAMALL_ARCHITECTURE);

  // Step onto L1 -> L2 UP escalator at (X = -9.5, Z = 22.8, Y = 0) with ZERO movement input
  const rider = createInitialPlayerState();
  rider.x = -9.5;
  rider.y = 0;
  rider.z = 22.8;

  let sawUpEscalator = false;
  for (let i = 0; i < 480; i += 1) {
    const res = stepMultiFloorPlayerPhysics(
      rider,
      idleInput(),
      0,
      dt,
      PHASE_R4_STATIC_COLLIDERS,
      REZVOK_MEGAMALL_ARCHITECTURE,
      elevators,
    );
    if (res.activeEscalatorDirection === 'up') {
      sawUpEscalator = true;
    }
  }

  assert.equal(sawUpEscalator, true, 'Expected active UP escalator state during transit');
  assert.ok(
    Math.abs(rider.y - 6.2) < 0.05,
    `Expected rider at L2 top landing (Y=6.2), got Y=${rider.y.toFixed(2)}`,
  );
  assert.ok(rider.z >= 34.0, `Expected rider past top landing Z >= 34, got Z=${rider.z.toFixed(2)}`);

  // Verify apron connects smoothly into L2 West Gallery (-12.5, 6.2, 35.0)
  const apronSupport = sampleMultiFloorSupport(
    -10.6,
    6.2,
    35.0,
    REZVOK_MEGAMALL_ARCHITECTURE,
    elevators,
  );
  assert.ok(apronSupport && Math.abs(apronSupport.y - 6.2) < 0.01);

  // Step onto L2 -> L1 DOWN escalator at (X = +9.5, Z = 34.0, Y = 6.2) with ZERO input
  rider.x = 9.5;
  rider.y = 6.2;
  rider.z = 34.0;

  let sawDownEscalator = false;
  for (let i = 0; i < 480; i += 1) {
    const res = stepMultiFloorPlayerPhysics(
      rider,
      idleInput(),
      0,
      dt,
      PHASE_R4_STATIC_COLLIDERS,
      REZVOK_MEGAMALL_ARCHITECTURE,
      elevators,
    );
    if (res.activeEscalatorDirection === 'down') {
      sawDownEscalator = true;
    }
  }

  assert.equal(sawDownEscalator, true, 'Expected active DOWN escalator state during descent');
  assert.ok(
    Math.abs(rider.y - 0) < 0.05,
    `Expected rider back on L1 (Y=0), got Y=${rider.y.toFixed(2)}`,
  );
  assert.ok(rider.z <= 22.8, `Expected rider at L1 lower landing, got Z=${rider.z.toFixed(2)}`);
});

test('Phase R4: Real walkable dog-leg staircase smoothly climbs from L2 (+6.2m) to L3 (+11.4m)', () => {
  const dt = 1 / 60;
  const elevators = new OperationalElevatorController(REZVOK_MEGAMALL_ARCHITECTURE);

  // Enter East Staircase Core from L2 East Atrium Gallery (X = 17.5, Z = 43.6, Y = 6.2)
  const walker = createInitialPlayerState();
  walker.x = 17.5;
  walker.y = 6.2;
  walker.z = 43.6;

  let steppedOnStairs = false;

  // 1. Walk East (+X) along lower flight (X: 17.5 -> 24.5) up to mid-landing (Y = 8.8m)
  for (let i = 0; i < 180; i += 1) {
    const res = stepMultiFloorPlayerPhysics(
      walker,
      idleInput({ moveX: 1, run: true }),
      0,
      dt,
      PHASE_R4_STATIC_COLLIDERS,
      REZVOK_MEGAMALL_ARCHITECTURE,
      elevators,
    );
    if (res.onStaircase) steppedOnStairs = true;
  }
  assert.equal(steppedOnStairs, true);
  assert.ok(
    Math.abs(walker.y - 8.8) < 0.15,
    `Expected mid-landing elevation ~8.8m, got Y=${walker.y.toFixed(2)}`,
  );

  // 2. Walk North (+Z) across mid-landing into upper westbound lane (Z ≈ 47.1)
  for (let i = 0; i < 80; i += 1) {
    stepMultiFloorPlayerPhysics(
      walker,
      idleInput({ moveZ: 1 }),
      0,
      dt,
      PHASE_R4_STATIC_COLLIDERS,
      REZVOK_MEGAMALL_ARCHITECTURE,
      elevators,
    );
  }
  assert.ok(walker.z > 46.2 && walker.z < 48.6, `Expected north stair lane, got Z=${walker.z.toFixed(2)}`);

  // 3. Walk West (-X) up the upper flight back out into L3 East Atrium Gallery (Y = 11.4m)
  for (let i = 0; i < 180; i += 1) {
    stepMultiFloorPlayerPhysics(
      walker,
      idleInput({ moveX: -1, run: true }),
      0,
      dt,
      PHASE_R4_STATIC_COLLIDERS,
      REZVOK_MEGAMALL_ARCHITECTURE,
      elevators,
    );
  }
  assert.ok(
    Math.abs(walker.y - 11.4) < 0.1,
    `Expected arrival on L3 (Y=11.4m), got Y=${walker.y.toFixed(2)}`,
  );
  assert.ok(walker.x < 18.2, `Expected exited stairwell into L3 East Gallery, got X=${walker.x.toFixed(2)}`);
  assert.equal(resolveMegaMallLocation(walker).floorId, 'L3');
});

test('Phase R4: Mega Mall Directory and R4 POI registry report all 9 walkable floors B1–L8 honestly', () => {
  const floors = buildMegaMallFloorDirectory();
  assert.equal(floors.length, 9);
  assert.equal(floors[0]?.floorId, 'L8');
  assert.equal(floors[floors.length - 1]?.floorId, 'B1');
  for (const f of floors) {
    assert.equal(f.status, 'walkable-now');
  }
  assert.ok(REZVOK_MEGAMALL_R4_POIS.some((p) => p.id === 'poi-r4-elevator-sw' && p.status === 'accessible'));
  assert.ok(REZVOK_MEGAMALL_R4_POIS.some((p) => p.id === 'poi-r4-escalator-spine' && p.status === 'accessible'));
  assert.ok(REZVOK_MEGAMALL_R4_POIS.some((p) => p.id === 'poi-r4-east-staircase' && p.status === 'accessible'));
  assert.ok(REZVOK_MEGAMALL_R4_POIS.some((p) => p.id === 'poi-r4-l5-skybridge' && p.floorId === 'L5'));
  assert.ok(REZVOK_MEGAMALL_R4_POIS.some((p) => p.id === 'poi-r4-l8-crown' && p.floorId === 'L8'));
});

test('Phase R4: ZoneStreamController + 37 new public floor chunks + Elevator/Escalator/Staircase 3D systems mount, stream across B1–L8, and dispose cleanly on NullEngine', async () => {
  const restoreDoc = installCanvasStub();
  const engine = new NullEngine();
  const scene = new Scene(engine);

  try {
    const worldRoot = new TransformNode('test-r4-world-root', scene);
    const basePalette = createMallMaterialPalette(scene);
    const materialPalette = createMegaMallMaterialPalette(scene, basePalette);
    const disposal = new ResourceDisposalTracker();
    const instancing = new InstancingRegistry();
    const policy = createStreamingPolicy('high', 'standard', false);
    const controller = new ZoneStreamController(REZVOK_MEGAMALL_MASTERPLAN, policy);
    const prototypeChunkId = REZVOK_MEGAMALL_MASTERPLAN.phase23Bridge.activePrototypeChunkId;

    // Register all 37 new public multi-floor chunks (excluding L1 grand-arrival & 9 restricted BOH chunks)
    let registeredPublic = 0;
    let restrictedBohCount = 0;
    for (const chunk of REZVOK_MEGAMALL_MASTERPLAN.chunks) {
      if (chunk.chunkId === prototypeChunkId) {
        continue;
      }
      if (chunk.zoneId === 'back-of-house-logistics') {
        restrictedBohCount += 1;
        assert.equal(isPublicStreamableFloorChunk(chunk, prototypeChunkId), false);
        continue;
      }
      assert.equal(isPublicStreamableFloorChunk(chunk, prototypeChunkId), true);
      controller.registerAdapter(
        createMegaMallFloorChunkAdapter(
          scene,
          chunk,
          materialPalette,
          REZVOK_MEGAMALL_ARCHITECTURE,
          worldRoot,
          disposal,
          instancing,
        ),
      );
      registeredPublic += 1;
    }

    assert.equal(registeredPublic, 37);
    assert.equal(restrictedBohCount, 9);

    // Mount vertical circulation 3D systems
    const elevCtrl = new OperationalElevatorController(REZVOK_MEGAMALL_ARCHITECTURE);
    const elevVis = buildOperationalElevators(
      scene,
      materialPalette,
      elevCtrl,
      REZVOK_MEGAMALL_ARCHITECTURE,
      worldRoot,
    );
    const escVis = buildOperationalEscalators(
      scene,
      materialPalette,
      REZVOK_MEGAMALL_ARCHITECTURE,
      worldRoot,
    );
    const stairVis = buildWalkableStaircases(
      scene,
      materialPalette,
      REZVOK_MEGAMALL_ARCHITECTURE,
      worldRoot,
    );

    elevVis.syncFromController();
    escVis.update(0.016, false);

    assert.ok(elevVis.meshCount >= 60);
    assert.ok(escVis.instancedStepCount > 300);
    assert.ok(stairVis.instancedStepCount > 200);

    // Stream observer across L1 -> B1 -> L5 -> L8 and verify active floor chunks mount cleanly with 0 failures
    const tourPoints = [
      { x: 0, y: 0, z: 30, floorId: 'L1' as const },
      { x: 0, y: -5.2, z: 30, floorId: 'B1' as const },
      { x: 0, y: 21.8, z: 41, floorId: 'L5' as const },
      { x: 0, y: 37.8, z: 18, floorId: 'L8' as const },
    ];

    for (const pt of tourPoints) {
      const snap = await controller.updateObserver({ x: pt.x, y: pt.y, z: pt.z });
      const activeFloorPrefix = `chunk-${pt.floorId.toLowerCase()}-`;
      assert.ok(
        snap.mountedChunkIds.some((id: string) => id.startsWith(activeFloorPrefix)),
        `Expected active floor ${pt.floorId} chunk mounted, got: ${snap.mountedChunkIds.join(', ')}`,
      );
      // Restricted BOH chunks must NEVER mount
      assert.equal(
        snap.mountedChunkIds.some((id: string) => id.includes('back-of-house')),
        false,
      );
    }

    // Full clean teardown with zero leaked resources or instances
    controller.disposeAll();
    elevVis.dispose();
    escVis.dispose();
    stairVis.dispose();
    materialPalette.dispose();
    basePalette.dispose();
    worldRoot.dispose();

    const finalStream = controller.getSnapshot();
    const finalDisposal = disposal.getSnapshot();
    assert.equal(finalStream.mountedChunkIds.length, 0);
    assert.equal(finalDisposal.activeCount, 0);
    assert.equal(finalDisposal.failureCount, 0);
    assert.equal(instancing.getTotalInstances(), 0);
  } finally {
    scene.dispose();
    engine.dispose();
    restoreDoc();
  }
});
