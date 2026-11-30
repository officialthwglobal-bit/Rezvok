import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeHardwareScalingLevel,
  createEngineLifecycleTracker,
  WORLD_ENGINE_LIMITS,
  WorldEngineInitError,
} from '../src/systems/world/engine/config.ts';

test('computeHardwareScalingLevel caps DPR conservatively on desktop and mobile viewports', () => {
  // Desktop 1x -> 1.0
  assert.equal(
    computeHardwareScalingLevel({
      devicePixelRatio: 1,
      viewportWidth: 1440,
      isTouchDevice: false,
    }),
    1,
  );

  // Desktop 3x -> capped at 2.0 (scalingLevel = 0.5)
  assert.equal(
    computeHardwareScalingLevel({
      devicePixelRatio: 3,
      viewportWidth: 1440,
      isTouchDevice: false,
    }),
    1 / WORLD_ENGINE_LIMITS.maxDesktopDpr,
  );

  // Mobile narrow viewport 3x -> capped at 1.5
  assert.equal(
    computeHardwareScalingLevel({
      devicePixelRatio: 3,
      viewportWidth: 390,
      isTouchDevice: false,
    }),
    1 / WORLD_ENGINE_LIMITS.maxMobileDpr,
  );

  // Touch device even on wider tablet -> capped at 1.5
  assert.equal(
    computeHardwareScalingLevel({
      devicePixelRatio: 2.5,
      viewportWidth: 1024,
      isTouchDevice: true,
    }),
    1 / WORLD_ENGINE_LIMITS.maxMobileDpr,
  );
});

test('computeHardwareScalingLevel handles invalid or non-positive DPR safely', () => {
  assert.equal(
    computeHardwareScalingLevel({
      devicePixelRatio: 0,
      viewportWidth: 1440,
      isTouchDevice: false,
    }),
    1,
  );
  assert.equal(
    computeHardwareScalingLevel({
      devicePixelRatio: Number.NaN,
      viewportWidth: 390,
      isTouchDevice: true,
    }),
    1,
  );
});

test('createEngineLifecycleTracker enforces idempotent release across StrictMode remount cycles', () => {
  const tracker = createEngineLifecycleTracker();
  assert.deepEqual(tracker.getSnapshot(), {
    activeInstances: 0,
    totalCreated: 0,
    totalDisposed: 0,
  });

  // Simulated React StrictMode mount -> unmount -> remount
  const firstId = tracker.register();
  assert.equal(tracker.getSnapshot().activeInstances, 1);

  assert.equal(tracker.release(firstId), true);
  // Double-release must be an idempotent no-op
  assert.equal(tracker.release(firstId), false);
  assert.equal(tracker.getSnapshot().activeInstances, 0);

  const secondId = tracker.register();
  assert.notEqual(firstId, secondId);
  assert.deepEqual(tracker.getSnapshot(), {
    activeInstances: 1,
    totalCreated: 2,
    totalDisposed: 1,
  });

  tracker.release(secondId);
  assert.deepEqual(tracker.getSnapshot(), {
    activeInstances: 0,
    totalCreated: 2,
    totalDisposed: 2,
  });
});

test('WorldEngineInitError exposes structured failure code and message', () => {
  const err = new WorldEngineInitError('WEBGL_UNAVAILABLE', 'No WebGL context');
  assert.equal(err instanceof Error, true);
  assert.equal(err.code, 'WEBGL_UNAVAILABLE');
  assert.equal(err.message, 'No WebGL context');
});
