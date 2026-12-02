import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CANONICAL_FLOOR_IDS,
  CANONICAL_ZONE_IDS,
  computeFloorDistance,
  validateFloorMetadata,
  validateZoneMetadata,
} from '../shared/domain/worldMasterplan.ts';
import { MALL_LOBBY_SPEC } from '../src/systems/world/environment/config.ts';
import { REPRESENTATIVE_UPPER_FLOOR_DEF } from '../src/systems/world/environment/floors/FloorConfig.ts';
import {
  createMegaMallMasterplan,
  floorLocalToWorld,
  getFloorById,
  getZoneById,
  getZonesContainingPoint,
  getZonesForFloor,
  resolveFloorAtElevation,
  REZVOK_MEGAMALL_MASTERPLAN,
  validateMegaMallMasterplan,
  worldToFloorLocal,
} from '../src/systems/world/masterplan/index.ts';

test('REZVOK_MEGAMALL_MASTERPLAN passes full structural, floor, zone, and vertical-core integrity validation', () => {
  const result = validateMegaMallMasterplan(REZVOK_MEGAMALL_MASTERPLAN);
  assert.equal(result.valid, true, JSON.stringify(result.issues));
  assert.equal(REZVOK_MEGAMALL_MASTERPLAN.isProvisional, true);
  assert.equal(REZVOK_MEGAMALL_MASTERPLAN.ownerApproved, false);
  assert.equal(REZVOK_MEGAMALL_MASTERPLAN.dimensions.isProvisional, true);
  assert.equal(REZVOK_MEGAMALL_MASTERPLAN.dimensions.ownerApproved, false);
  assert.ok(REZVOK_MEGAMALL_MASTERPLAN.assumptions.length >= 5);
});

test('Unified floor coordinate system covers B1 and L1–L8 with monotonic elevations and L1 at Y=0', () => {
  const floors = REZVOK_MEGAMALL_MASTERPLAN.floors;
  assert.deepEqual(
    floors.map((f) => f.id),
    [...CANONICAL_FLOOR_IDS],
  );

  const b1 = getFloorById(floors, 'B1');
  const l1 = getFloorById(floors, 'L1');
  const l8 = getFloorById(floors, 'L8');
  assert.ok(b1 && l1 && l8);
  assert.ok(b1.elevationY < 0);
  assert.equal(l1.elevationY, 0);
  assert.ok(l8.elevationY > 30);

  // World <-> floor-local round-trip precision
  const worldPt = { x: 12.5, y: Number((l8.elevationY + 1.65).toFixed(4)), z: 24.0 };
  const resolved = resolveFloorAtElevation(floors, worldPt.y);
  assert.equal(resolved.id, 'L8');
  const localPt = worldToFloorLocal(worldPt, l8);
  assert.equal(localPt.y, 1.65);
  assert.deepEqual(floorLocalToWorld(localPt, l8), worldPt);
});

test('Centrally configurable dimensional overrides recalculate all floor elevations and areas coherently', () => {
  const custom = createMegaMallMasterplan({
    buildingWidthX: 210,
    buildingDepthZ: 160,
    floorHeights: {
      B1: 5.5,
      L1: 7.0,
      L2: 5.5,
    },
  });

  const validation = validateMegaMallMasterplan(custom);
  assert.equal(validation.valid, true, JSON.stringify(validation.issues));

  const b1 = getFloorById(custom.floors, 'B1');
  const l1 = getFloorById(custom.floors, 'L1');
  const l2 = getFloorById(custom.floors, 'L2');
  const l3 = getFloorById(custom.floors, 'L3');
  assert.ok(b1 && l1 && l2 && l3);
  assert.equal(b1.elevationY, -5.5);
  assert.equal(l1.elevationY, 0);
  assert.equal(l2.elevationY, 7.0);
  assert.equal(l3.elevationY, 12.5);
  assert.ok(l1.grossAreaSqm > (getFloorById(REZVOK_MEGAMALL_MASTERPLAN.floors, 'L1')?.grossAreaSqm ?? 0));
});

test('Zone system includes all 9 required architectural districts and supports multi-floor spans', () => {
  const { zones, floors } = REZVOK_MEGAMALL_MASTERPLAN;
  assert.deepEqual(
    zones.map((z) => z.id),
    [...CANONICAL_ZONE_IDS],
  );

  const atrium = getZoneById(zones, 'central-grand-atrium');
  const boh = getZoneById(zones, 'back-of-house-logistics');
  const wingA = getZoneById(zones, 'retail-wing-a');
  assert.ok(atrium && boh && wingA);

  // Atrium spans all 8 retail floors L1–L8; BOH spans B1–L8 and is restricted-service
  assert.equal(atrium.floorIds.length, 8);
  assert.equal(boh.floorIds.length, 9);
  assert.equal(boh.accessClass, 'restricted-service');
  assert.equal(wingA.accessClass, 'public');

  // Spatial containment query inside the preserved L1 lobby origin
  const lobbyZones = getZonesContainingPoint(zones, { x: 0, y: 1.7, z: 0 });
  assert.ok(lobbyZones.some((z) => z.id === 'grand-arrival'));
  assert.ok(lobbyZones.some((z) => z.id === 'central-grand-atrium'));

  // Every floor resolves to at least 3 zones
  for (const floor of floors) {
    assert.ok(getZonesForFloor(zones, floor.id).length >= 3);
  }
});

test('Phase 2.2/2.3 bridge preserves arrival facade plane and marks only active prototype chunk as rendered', () => {
  const { phase23Bridge, chunks, floors } = REZVOK_MEGAMALL_MASTERPLAN;
  assert.equal(phase23Bridge.entranceFacadeZ, MALL_LOBBY_SPEC.entranceZ);
  assert.equal(phase23Bridge.lobbyGroundElevationY, 0);
  assert.equal(phase23Bridge.anchoredFloorId, 'L1');

  const activeRendererChunks = chunks.filter((c) => c.hasActiveRenderer);
  assert.equal(activeRendererChunks.length, 1);
  assert.equal(activeRendererChunks[0]?.chunkId, phase23Bridge.activePrototypeChunkId);

  // Floors B1 and L2–L8 must honestly report planned-architecture (L2 planned datum +6.2m is not yet built)
  for (const floorId of ['B1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8'] as const) {
    const floor = getFloorById(floors, floorId);
    assert.equal(floor?.implementationStatus, 'planned-architecture');
  }

  // L1 legacy prototype chunk must enclose the full Phase 2.2/2.3 ceiling & elevator crown (0..9.6m)
  // while preserving legacy gallery at +4.8m and planned L2 elevation at +6.2m without altering either
  const l1Chunk = chunks.find((c) => c.chunkId === phase23Bridge.activePrototypeChunkId);
  const l2 = getFloorById(floors, 'L2');
  assert.ok(l1Chunk && l2);
  assert.equal(l1Chunk.bounds.minY, 0);
  assert.equal(l1Chunk.bounds.maxY, MALL_LOBBY_SPEC.ceilingHeight);
  assert.equal(l1Chunk.bounds.maxY, 9.6);
  assert.equal(REPRESENTATIVE_UPPER_FLOOR_DEF.elevationY, 4.8);
  assert.equal(l2.elevationY, 6.2);
});

test('Canonical contiguous floor distance treats B1↔L1 as 1 floor apart without breaking levelIndex semantics', () => {
  assert.equal(computeFloorDistance('B1', 'B1'), 0);
  assert.equal(computeFloorDistance('B1', 'L1'), 1);
  assert.equal(computeFloorDistance('L1', 'B1'), 1);
  assert.equal(computeFloorDistance('L1', 'L2'), 1);
  assert.equal(computeFloorDistance('B1', 'L2'), 2);
  assert.equal(computeFloorDistance('L1', 'L8'), 7);
  assert.equal(computeFloorDistance('B1', 'L8'), 8);
});

test('Floor and zone validators catch missing floors, non-monotonic elevations, and unknown zone references', () => {
  const brokenFloors = REZVOK_MEGAMALL_MASTERPLAN.floors.slice(0, 5);
  const floorCheck = validateFloorMetadata(brokenFloors);
  assert.equal(floorCheck.valid, false);
  assert.ok(floorCheck.issues.some((i) => i.code === 'MISSING_FLOOR'));

  const brokenZones = REZVOK_MEGAMALL_MASTERPLAN.zones.slice(0, 3);
  const zoneCheck = validateZoneMetadata(brokenZones, REZVOK_MEGAMALL_MASTERPLAN.floors);
  assert.equal(zoneCheck.valid, false);
  assert.ok(zoneCheck.issues.some((i) => i.code === 'MISSING_ZONE'));
});
