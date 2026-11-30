import test from 'node:test';
import assert from 'node:assert/strict';
import { MALL_LOBBY_SPEC } from '../src/systems/world/environment/config.ts';
import {
  computeEscalatorSlopeDegrees,
  PROVISIONAL_ELEVATOR_CONFIG,
  PROVISIONAL_ESCALATOR_CONFIG,
  PROVISIONAL_FLOOR_SYSTEM_CONFIG,
  REPRESENTATIVE_UPPER_FLOOR_DEF,
  verifyElevatorVerticalAlignment,
} from '../src/systems/world/environment/floors/FloorConfig.ts';

test('Phase 2.3 vertical configurations are explicitly marked provisional and non-operational', () => {
  assert.equal(PROVISIONAL_FLOOR_SYSTEM_CONFIG.metadata.isProvisional, true);
  assert.equal(PROVISIONAL_FLOOR_SYSTEM_CONFIG.metadata.ownerApproved, false);
  assert.equal(PROVISIONAL_ESCALATOR_CONFIG.metadata.isProvisional, true);
  assert.equal(PROVISIONAL_ESCALATOR_CONFIG.metadata.ownerApproved, false);
  assert.equal(PROVISIONAL_ESCALATOR_CONFIG.isOperational, false);
  assert.equal(PROVISIONAL_ELEVATOR_CONFIG.metadata.isProvisional, true);
  assert.equal(PROVISIONAL_ELEVATOR_CONFIG.metadata.ownerApproved, false);
  assert.equal(PROVISIONAL_ELEVATOR_CONFIG.isOperational, false);
});

test('REPRESENTATIVE_UPPER_FLOOR_DEF maintains spacious clearances and connects coherently to the Phase 2.2 lobby', () => {
  const groundHeadroom =
    REPRESENTATIVE_UPPER_FLOOR_DEF.elevationY - REPRESENTATIVE_UPPER_FLOOR_DEF.slabThickness;
  assert.ok(groundHeadroom >= 4.0, `Expected >= 4.0m ground headroom, got ${groundHeadroom}m`);
  assert.ok(
    REPRESENTATIVE_UPPER_FLOOR_DEF.clearCeilingHeight >= 4.2,
    `Expected >= 4.2m upper ceiling clearance, got ${REPRESENTATIVE_UPPER_FLOOR_DEF.clearCeilingHeight}m`,
  );

  // Atrium opening must remain wider than the reception counter & backdrop monolith
  const receptionHalfW = MALL_LOBBY_SPEC.reception.width / 2;
  assert.ok(PROVISIONAL_FLOOR_SYSTEM_CONFIG.atriumVoidHalfWidth > receptionHalfW + 2.0);

  // North bridge must stay clear of reception backdrop monolith
  assert.ok(
    PROVISIONAL_FLOOR_SYSTEM_CONFIG.northBridgeStartZ > MALL_LOBBY_SPEC.reception.backdropZ + 3.0,
  );

  // Every corridor must have generous pedestrian circulation width
  assert.equal(REPRESENTATIVE_UPPER_FLOOR_DEF.corridors.length, 3);
  for (const corridor of REPRESENTATIVE_UPPER_FLOOR_DEF.corridors) {
    assert.ok(corridor.clearWalkwayWidth >= 3.2, `${corridor.id} walkway too narrow`);
  }

  // Support columns must clear the Phase 2.2 directory totems
  for (const col of REPRESENTATIVE_UPPER_FLOOR_DEF.supportColumns) {
    for (const totem of MALL_LOBBY_SPEC.directoryTotemPositions) {
      const dist = Math.hypot(col.x - totem.x, col.z - totem.z);
      assert.ok(dist >= 0.7, `Support column ${col.id} too close to directory totem (${dist.toFixed(2)}m)`);
    }
  }
});

test('PROVISIONAL_ESCALATOR_CONFIG connects Ground Lobby to Representative Upper Floor with realistic commercial slope', () => {
  assert.equal(PROVISIONAL_ESCALATOR_CONFIG.fromElevationY, 0);
  assert.equal(
    PROVISIONAL_ESCALATOR_CONFIG.toElevationY,
    REPRESENTATIVE_UPPER_FLOOR_DEF.elevationY,
  );
  assert.equal(PROVISIONAL_ESCALATOR_CONFIG.units.length, 2);

  const slopeDeg = computeEscalatorSlopeDegrees(PROVISIONAL_ESCALATOR_CONFIG);
  assert.ok(slopeDeg >= 27 && slopeDeg <= 36, `Escalator slope ${slopeDeg.toFixed(1)}° outside commercial range`);

  // Upper landing must reach into the East Upper Corridor slab (x >= atriumVoidHalfWidth)
  const upperLandingFarX =
    PROVISIONAL_ESCALATOR_CONFIG.inclineEndX + PROVISIONAL_ESCALATOR_CONFIG.landingLength;
  assert.ok(upperLandingFarX > PROVISIONAL_FLOOR_SYSTEM_CONFIG.atriumVoidHalfWidth);

  // Paired units must clear the reception backdrop (z = 5.25) and north bridge (z = 9.8)
  for (const unit of PROVISIONAL_ESCALATOR_CONFIG.units) {
    assert.ok(unit.centerZ - PROVISIONAL_ESCALATOR_CONFIG.unitWidth / 2 > MALL_LOBBY_SPEC.reception.backdropZ + 0.8);
    assert.ok(unit.centerZ + PROVISIONAL_ESCALATOR_CONFIG.unitWidth / 2 < PROVISIONAL_FLOOR_SYSTEM_CONFIG.northBridgeStartZ - 0.3);
  }
});

test('PROVISIONAL_ELEVATOR_CONFIG aligns vertically across both levels and clears existing lobby structures', () => {
  assert.equal(
    verifyElevatorVerticalAlignment(PROVISIONAL_ELEVATOR_CONFIG, [
      PROVISIONAL_FLOOR_SYSTEM_CONFIG.groundElevationY,
      REPRESENTATIVE_UPPER_FLOOR_DEF.elevationY,
    ]),
    true,
  );

  // Shaft reaches full double-height ceiling and backs against the north wall
  assert.equal(PROVISIONAL_ELEVATOR_CONFIG.totalShaftHeight, MALL_LOBBY_SPEC.ceilingHeight);
  const shaftRearZ = PROVISIONAL_ELEVATOR_CONFIG.frontZ + PROVISIONAL_ELEVATOR_CONFIG.shaftDepth;
  assert.ok(shaftRearZ <= MALL_LOBBY_SPEC.northWallZ + 0.1);

  // Twin shaft width fits cleanly west of central frosted concourse portal (x <= -5.5) and east of west wall (x >= -12.6)
  const totalWidth =
    PROVISIONAL_ELEVATOR_CONFIG.shaftCount * PROVISIONAL_ELEVATOR_CONFIG.shaftWidth +
    (PROVISIONAL_ELEVATOR_CONFIG.shaftCount + 1) * PROVISIONAL_ELEVATOR_CONFIG.dividerWidth;
  const minX = PROVISIONAL_ELEVATOR_CONFIG.centerX - totalWidth / 2;
  const maxX = PROVISIONAL_ELEVATOR_CONFIG.centerX + totalWidth / 2;
  assert.ok(minX > -12.4, `Elevator west edge ${minX.toFixed(2)} overlaps west wall`);
  assert.ok(maxX <= -5.4, `Elevator east edge ${maxX.toFixed(2)} overlaps central concourse portal`);
});
