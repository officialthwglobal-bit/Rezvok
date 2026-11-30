import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeArcCameraPosition,
  MALL_INITIAL_CAMERA,
  MALL_LOBBY_SPEC,
  MALL_SIGNAGE_COPY,
} from '../src/systems/world/environment/config.ts';

test('MALL_LOBBY_SPEC defines spacious, non-overlapping entrance and main lobby dimensions', () => {
  assert.equal(MALL_LOBBY_SPEC.sceneId, 'mall-entrance-lobby');
  assert.ok(MALL_LOBBY_SPEC.lobbyWidth >= 20, 'Lobby width should feel commercially spacious');
  assert.ok(MALL_LOBBY_SPEC.lobbyDepth >= 20, 'Lobby depth should support future expansion');
  assert.ok(MALL_LOBBY_SPEC.ceilingHeight >= 8, 'Main lobby ceiling should be double-height');

  // Entrance plane and north wall must match lobbyDepth exactly
  assert.equal(
    MALL_LOBBY_SPEC.northWallZ - MALL_LOBBY_SPEC.entranceZ,
    MALL_LOBBY_SPEC.lobbyDepth,
  );

  // Reception counter must sit cleanly inside the lobby footprint with circulation margin
  const { centerZ, depth, backdropZ } = MALL_LOBBY_SPEC.reception;
  assert.ok(centerZ - depth / 2 > MALL_LOBBY_SPEC.entranceZ + 4);
  assert.ok(backdropZ > centerZ + depth / 2);
  assert.ok(backdropZ < MALL_LOBBY_SPEC.northWallZ - 4);

  // Flanking lounges must leave unobstructed central circulation axis
  const [westLoungeX, eastLoungeX] = MALL_LOBBY_SPEC.loungeOffsetsX;
  assert.ok(westLoungeX < -MALL_LOBBY_SPEC.centralCirculationWidth / 2);
  assert.ok(eastLoungeX > MALL_LOBBY_SPEC.centralCirculationWidth / 2);
});

test('MALL_INITIAL_CAMERA frames the mall entrance and lobby cleanly beneath the arrival canopy', () => {
  const pos = computeArcCameraPosition(MALL_INITIAL_CAMERA);

  // Camera starts outside the south entrance facade looking north (+Z) into the lobby
  assert.ok(
    pos.z < MALL_LOBBY_SPEC.entranceZ - MALL_LOBBY_SPEC.canopyProjection,
    'Initial camera should start outside the exterior canopy to frame the entrance',
  );
  assert.ok(
    MALL_INITIAL_CAMERA.target.z > MALL_LOBBY_SPEC.entranceZ,
    'Initial camera target should look inside the main lobby',
  );

  // Sightline ray height at the canopy outer edge must pass beneath the canopy soffit
  const canopyFrontZ = MALL_LOBBY_SPEC.entranceZ - MALL_LOBBY_SPEC.canopyProjection;
  const t = (canopyFrontZ - pos.z) / (MALL_INITIAL_CAMERA.target.z - pos.z);
  const sightlineYAtCanopy = pos.y + t * (MALL_INITIAL_CAMERA.target.y - pos.y);
  assert.ok(
    sightlineYAtCanopy < MALL_LOBBY_SPEC.canopyClearanceY - 0.5,
    `Sightline at canopy (${sightlineYAtCanopy.toFixed(2)}m) must clear below canopy (${MALL_LOBBY_SPEC.canopyClearanceY}m)`,
  );

  // Exterior REZVOK sign must sit inside the vertical FOV frustum at the entrance facade plane
  const distToEntranceZ = MALL_LOBBY_SPEC.entranceZ - pos.z;
  const halfVisibleHeightAtFacade = distToEntranceZ * Math.tan(MALL_INITIAL_CAMERA.fov / 2);
  const tEntrance = distToEntranceZ / (MALL_INITIAL_CAMERA.target.z - pos.z);
  const viewCenterYAtFacade = pos.y + tEntrance * (MALL_INITIAL_CAMERA.target.y - pos.y);
  assert.ok(
    MALL_LOBBY_SPEC.exteriorSignY + 0.8 < viewCenterYAtFacade + halfVisibleHeightAtFacade,
    'Exterior REZVOK fascia sign should remain within the initial vertical camera frustum',
  );

  // Clamping invariants for architectural orbit/zoom inspection
  assert.ok(MALL_INITIAL_CAMERA.lowerAlphaLimit < MALL_INITIAL_CAMERA.alpha);
  assert.ok(MALL_INITIAL_CAMERA.upperAlphaLimit > MALL_INITIAL_CAMERA.alpha);
  assert.ok(MALL_INITIAL_CAMERA.lowerRadiusLimit < MALL_INITIAL_CAMERA.radius);
  assert.ok(MALL_INITIAL_CAMERA.upperRadiusLimit > MALL_INITIAL_CAMERA.radius);
  assert.ok(MALL_INITIAL_CAMERA.lowerBetaLimit < MALL_INITIAL_CAMERA.beta);
  assert.ok(MALL_INITIAL_CAMERA.upperBetaLimit > MALL_INITIAL_CAMERA.beta);
  assert.ok(MALL_INITIAL_CAMERA.upperBetaLimit < Math.PI / 2);
});

test('MALL_SIGNAGE_COPY uses official Rezvok wordmark and honest Phase 2.2 directory labels', () => {
  assert.equal(MALL_SIGNAGE_COPY.exteriorPrimary, 'REZVOK');
  assert.equal(MALL_SIGNAGE_COPY.receptionTitle, 'REZVOK');
  assert.ok(MALL_SIGNAGE_COPY.directoryEntries.length >= 3);

  // Ensure no fabricated pricing or excluded multi-floor/merchant claims appear in directory copy
  const serialized = JSON.stringify(MALL_SIGNAGE_COPY);
  assert.equal(/\$\d|€\d|£\d/.test(serialized), false);
  assert.equal(/THW|Geromega/i.test(serialized), false);
});
