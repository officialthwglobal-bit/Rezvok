import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getFloorById,
  REZVOK_MEGAMALL_MASTERPLAN,
} from '../src/systems/world/masterplan/index.ts';
import {
  ANDROID_ASSET_BUDGET,
  AssetCacheManager,
  computeLodTier,
  createStreamingPolicy,
  createUnconfiguredGlbLoader,
  DESKTOP_ASSET_BUDGET,
  evaluateChunkVisibility,
  InstancingRegistry,
  ResourceDisposalTracker,
  validateAssetAgainstBudget,
  validateAssetUrl,
  ZoneStreamController,
  type LodTier,
  type WorldChunkAdapter,
} from '../src/systems/world/streaming/index.ts';

test('Streaming policy scales load radius, floor window, and chunk budgets by quality, distance, and mobile profile', () => {
  const desktopHighFar = createStreamingPolicy('high', 'far', false);
  const mobileLowNear = createStreamingPolicy('low', 'near', true);

  assert.ok(desktopHighFar.loadRadiusMeters > mobileLowNear.loadRadiusMeters);
  assert.ok(desktopHighFar.maxConcurrentMountedChunks > mobileLowNear.maxConcurrentMountedChunks);
  assert.ok(desktopHighFar.verticalFloorWindow >= mobileLowNear.verticalFloorWindow);

  assert.equal(computeLodTier(10, desktopHighFar), 'lod0-near');
  assert.equal(computeLodTier(55, desktopHighFar), 'lod1-mid');
  assert.equal(computeLodTier(110, desktopHighFar), 'lod2-far');
  assert.equal(computeLodTier(240, desktopHighFar), 'culled');
});

test('Occlusion-aware visibility preserves open Grand Atrium sightlines while culling closed distant wings', () => {
  const policy = createStreamingPolicy('medium', 'standard', false);
  const l1 = getFloorById(REZVOK_MEGAMALL_MASTERPLAN.floors, 'L1');
  const l6 = getFloorById(REZVOK_MEGAMALL_MASTERPLAN.floors, 'L6');
  assert.ok(l1 && l6);

  const l6AtriumChunk = REZVOK_MEGAMALL_MASTERPLAN.chunks.find(
    (c) => c.floorId === 'L6' && c.zoneId === 'central-grand-atrium',
  );
  const l6WingAChunk = REZVOK_MEGAMALL_MASTERPLAN.chunks.find(
    (c) => c.floorId === 'L6' && c.zoneId === 'retail-wing-a',
  );
  assert.ok(l6AtriumChunk && l6WingAChunk);

  const observerL1 = { x: 0, y: 1.7, z: 10 };
  const atriumEval = evaluateChunkVisibility(observerL1, l1, l6AtriumChunk, l6, policy);
  const wingEval = evaluateChunkVisibility(observerL1, l1, l6WingAChunk, l6, policy);

  assert.equal(atriumEval.visible, true);
  assert.equal(atriumEval.reason, 'atrium-sightline');
  assert.equal(atriumEval.lodTier, 'lod2-far');

  assert.equal(wingEval.visible, false);
  assert.equal(wingEval.reason, 'vertical-occluded');
  assert.equal(wingEval.lodTier, 'culled');
});

test('ZoneStreamController mounts registered chunks with hysteresis, keeps unimplemented chunks honest, and disposes cleanly', async () => {
  const tracker = new ResourceDisposalTracker();
  const policy = createStreamingPolicy('medium', 'near', false);
  const controller = new ZoneStreamController(REZVOK_MEGAMALL_MASTERPLAN, policy);

  const wingAChunkId = 'chunk-l1-retail-wing-a';
  const lodHistory: LodTier[] = [];
  let mountCount = 0;
  let disposeCount = 0;

  const adapter: WorldChunkAdapter = {
    chunkId: wingAChunkId,
    mount() {
      mountCount += 1;
      tracker.register(wingAChunkId, 'mesh', 'wing-a-shell', {
        dispose: () => {
          disposeCount += 1;
        },
      }, 4096);
      return {
        chunkId: wingAChunkId,
        metrics: { meshCount: 1, materialCount: 1, instancedCount: 0, textureCount: 0 },
        setLod(tier) {
          lodHistory.push(tier);
        },
        dispose() {
          tracker.disposeOwner(wingAChunkId);
        },
      };
    },
  };

  controller.registerAdapter(adapter);

  // Move near Wing A (west side X = -28, L1) -> mounts
  const nearSnap = await controller.updateObserver({ x: -28, y: 1.7, z: 10 });
  assert.ok(nearSnap.mountedChunkIds.includes(wingAChunkId));
  assert.equal(mountCount, 1);
  assert.equal(tracker.getSnapshot().activeCount, 1);
  // All other chunks without adapters remain honestly planned-unimplemented
  assert.equal(nearSnap.plannedChunkCount, REZVOK_MEGAMALL_MASTERPLAN.chunks.length - 1);

  // Move slightly outside loadRadiusMeters but inside hysteresis buffer (Wing A maxX = -18)
  const hysteresisX = -18 + policy.loadRadiusMeters + Math.floor(policy.unloadHysteresisMeters / 2);
  const hysteresisSnap = await controller.updateObserver({ x: hysteresisX, y: 1.7, z: 10 });
  assert.ok(hysteresisSnap.mountedChunkIds.includes(wingAChunkId));
  assert.equal(disposeCount, 0);

  // Move far past hysteresis buffer -> unmounts and releases GPU resources deterministically
  const farX = -18 + policy.loadRadiusMeters + policy.unloadHysteresisMeters + 30;
  const farSnap = await controller.updateObserver({ x: farX, y: 1.7, z: 10 });
  assert.equal(farSnap.mountedChunkIds.includes(wingAChunkId), false);
  assert.equal(disposeCount, 1);
  assert.equal(tracker.getSnapshot().activeCount, 0);
  assert.ok(lodHistory.length >= 1);

  controller.disposeAll();
});

test('Repeated zone streaming soak cycles leave zero leaked resources in ResourceDisposalTracker and InstancingRegistry', async () => {
  const tracker = new ResourceDisposalTracker();
  const instancing = new InstancingRegistry();
  const policy = createStreamingPolicy('medium', 'near', false);
  const controller = new ZoneStreamController(REZVOK_MEGAMALL_MASTERPLAN, policy);

  const chunkId = 'chunk-l1-retail-wing-b';
  controller.registerAdapter({
    chunkId,
    mount() {
      instancing.recordInstances('arch-structural-column-9m', 12);
      tracker.register(chunkId, 'mesh', 'wing-b-slab', { dispose: () => {} }, 8192);
      tracker.register(chunkId, 'material', 'wing-b-stone', { dispose: () => {} }, 4096);
      return {
        chunkId,
        metrics: { meshCount: 1, materialCount: 1, instancedCount: 12, textureCount: 0 },
        dispose() {
          instancing.releaseInstances('arch-structural-column-9m', 12);
          tracker.disposeOwner(chunkId);
        },
      };
    },
  });

  // Simulate 5 repeated approach/leave cycles
  for (let i = 0; i < 5; i += 1) {
    await controller.updateObserver({ x: 35, y: 1.7, z: 20 });
    assert.equal(tracker.getSnapshot().activeCount, 2);
    assert.equal(instancing.getTotalInstances(), 12);

    await controller.updateObserver({ x: -160, y: 1.7, z: 20 });
    assert.equal(tracker.getSnapshot().activeCount, 0);
    assert.equal(instancing.getTotalInstances(), 0);
  }

  controller.disposeAll();
  assert.equal(tracker.getSnapshot().activeCount, 0);
  assert.equal(tracker.getSnapshot().disposedCount, 10);
});

test('Asset URL security allowlist, mobile/desktop budget validator, and LRU AssetCacheManager enforce safety and disposal', async () => {
  assert.equal(validateAssetUrl('https://assets.rezvok.com/chunks/l1.glb', 'glb-model').valid, true);
  assert.equal(validateAssetUrl('/assets/textures/marble.webp', 'texture-webp').valid, true);
  assert.equal(validateAssetUrl('javascript:alert(1)', 'glb-model').valid, false);
  assert.equal(validateAssetUrl('https://untrusted.example.com/model.glb', 'glb-model').valid, false);
  assert.equal(validateAssetUrl('http://assets.rezvok.com/model.glb', 'glb-model').valid, false);
  assert.equal(validateAssetUrl('https://assets.rezvok.com/model.exe', 'glb-model').valid, false);

  const heavyAsset = {
    assetKey: 'flagship-shell',
    url: 'https://assets.rezvok.com/shells/flagship.glb',
    kind: 'glb-model' as const,
    fileBytes: 8 * 1024 * 1024,
    triangleCount: 42_000,
    materialCount: 8,
    maxTextureDimensionPx: 2048,
  };
  assert.equal(validateAssetAgainstBudget(heavyAsset, DESKTOP_ASSET_BUDGET).valid, true);
  const mobileCheck = validateAssetAgainstBudget(heavyAsset, ANDROID_ASSET_BUDGET);
  assert.equal(mobileCheck.valid, false);
  assert.ok(mobileCheck.violations.length >= 3);

  // LRU cache eviction disposes unreferenced resources while protecting referenced ones
  let disposedA = 0;
  let disposedB = 0;
  const cache = new AssetCacheManager(100);
  cache.set('tex-a', 'texture-webp', 60, { dispose: () => { disposedA += 1; } }, 0);
  cache.set('tex-b', 'texture-webp', 60, { dispose: () => { disposedB += 1; } }, 1);
  assert.equal(disposedA, 1);
  assert.equal(disposedB, 0);
  assert.equal(cache.has('tex-a'), false);
  assert.equal(cache.has('tex-b'), true);
  assert.equal(cache.getSnapshot().evictionCount, 1);

  cache.disposeAll();
  assert.equal(disposedB, 1);
  assert.equal(cache.getSnapshot().entryCount, 0);

  // Unconfigured GLB loader refuses honestly without fabricating downloads
  const loader = createUnconfiguredGlbLoader();
  assert.equal(loader.isExternalCdnConfigured, false);
  await assert.rejects(() => loader.loadGlb(heavyAsset), /not yet configured/i);
});

test('Mobile verticalFloorWindow=1 keeps adjacent B1 chunks visible from L1 (no B1↔L1 index gap)', () => {
  const mobilePolicy = createStreamingPolicy('low', 'standard', true);
  assert.equal(mobilePolicy.verticalFloorWindow, 1);

  const l1 = getFloorById(REZVOK_MEGAMALL_MASTERPLAN.floors, 'L1');
  const b1 = getFloorById(REZVOK_MEGAMALL_MASTERPLAN.floors, 'B1');
  const l2 = getFloorById(REZVOK_MEGAMALL_MASTERPLAN.floors, 'L2');
  assert.ok(l1 && b1 && l2);

  const b1ServicesChunk = REZVOK_MEGAMALL_MASTERPLAN.chunks.find(
    (c) => c.floorId === 'B1' && c.zoneId === 'services-district',
  );
  const l1ArrivalChunk = REZVOK_MEGAMALL_MASTERPLAN.chunks.find(
    (c) => c.floorId === 'L1' && c.zoneId === 'grand-arrival',
  );
  assert.ok(b1ServicesChunk && l1ArrivalChunk);

  // Observer standing on L1 directly above B1 Services -> visible because B1↔L1 distance is 1
  const observerL1 = { x: 0, y: 1.7, z: 0 };
  const servicesEval = evaluateChunkVisibility(observerL1, l1, b1ServicesChunk, b1, mobilePolicy);
  assert.equal(servicesEval.visible, true);
  assert.equal(servicesEval.reason, 'in-range');

  // Observer standing on B1 directly below persistent-core L1 Grand Arrival -> stays active-core (distance 1)
  const observerB1 = { x: 0, y: b1.elevationY + 1.7, z: 0 };
  const arrivalFromB1Eval = evaluateChunkVisibility(observerB1, b1, l1ArrivalChunk, l1, mobilePolicy);
  assert.equal(arrivalFromB1Eval.visible, true);
  assert.equal(arrivalFromB1Eval.reason, 'active-core');

  // Observer on L2 is 2 floors above B1 -> vertical-occluded when verticalFloorWindow=1
  const observerL2 = { x: 0, y: l2.elevationY + 1.7, z: 0 };
  const b1FromL2Eval = evaluateChunkVisibility(observerL2, l2, b1ServicesChunk, b1, mobilePolicy);
  assert.equal(b1FromL2Eval.visible, false);
  assert.equal(b1FromL2Eval.reason, 'vertical-occluded');
});

test('Hardened validateAssetUrl rejects encoded traversal, backslashes, query/fragment bypasses, and disallowed relative prefixes', () => {
  // Valid approved relative and HTTPS URLs remain accepted
  assert.equal(validateAssetUrl('/assets/models/mall-column.glb', 'glb-model').valid, true);
  assert.equal(validateAssetUrl('/models/atrium/bench.glb', 'glb-model').valid, true);
  assert.equal(validateAssetUrl('/textures/floor/marble.ktx2', 'texture-ktx2').valid, true);
  assert.equal(validateAssetUrl('https://assets.rezvok.com/v1/shell.glb', 'glb-model').valid, true);
  assert.equal(validateAssetUrl('https://rezvok.com/textures/stone.webp', 'texture-webp').valid, true);
  // Unlisted subdomains remain rejected by the origin allowlist
  assert.equal(validateAssetUrl('https://cdn.rezvok.com/textures/stone.webp', 'texture-webp').valid, false);

  // Encoded traversal, plain traversal, backslashes, and encoded separators must fail
  const rejectedRelativeCases = [
    '/assets/%2e%2e/secret.glb',
    '/assets/%2E%2E/secret.glb',
    '/assets/../secret.glb',
    '/assets/models/..%2fsecret.glb',
    '/assets/models/%2f/column.glb',
    '/assets\\models\\column.glb',
    '/assets/%5c/column.glb',
    '/assets/models/column.glb?v=1',
    '/assets/models/column.glb#section',
    '/assets/models/shell.exe?.glb',
    '/assets/models/shell.exe#.glb',
    '/private/models/column.glb',
    '//evil.example.com/assets/column.glb',
    '/assets/models/column.txt',
    'data:model/gltf-binary;base64,AAAA',
    'https://assets.rezvok.com/%2e%2e/secret.glb',
    'https://assets.rezvok.com/models/column.glb?token=1',
    'https://assets.rezvok.com/models/column.glb#frag',
    'https://evil.rezvok.com.attacker.test/models/column.glb',
  ];

  for (const url of rejectedRelativeCases) {
    const result = validateAssetUrl(url, 'glb-model');
    assert.equal(result.valid, false, `Expected URL to be rejected: ${url}`);
  }
});

test('ResourceDisposalTracker isolates throwing disposals, records failures, prunes disposed records, and supports reuse', () => {
  const tracker = new ResourceDisposalTracker();
  const disposedLabels: string[] = [];

  const firstId = tracker.register('chunk-test', 'mesh', 'mesh-a', {
    dispose: () => {
      disposedLabels.push('mesh-a');
    },
  }, 1024);

  tracker.register('chunk-test', 'material', 'mat-throwing', {
    dispose: () => {
      disposedLabels.push('mat-throwing');
      throw new Error('Simulated WebGL buffer disposal error');
    },
  }, 2048);

  tracker.register('chunk-test', 'light', 'light-b', {
    dispose: () => {
      disposedLabels.push('light-b');
    },
  }, 512);

  // disposeOwner must execute in reverse order and continue even when mat-throwing throws
  const disposedCount = tracker.disposeOwner('chunk-test');
  assert.equal(disposedCount, 3);
  assert.deepEqual(disposedLabels, ['light-b', 'mat-throwing', 'mesh-a']);

  const snapAfter = tracker.getSnapshot();
  assert.equal(snapAfter.activeCount, 0);
  assert.equal(snapAfter.disposedCount, 3);
  assert.equal(snapAfter.failureCount, 1);
  assert.equal(snapAfter.estimatedActiveBytes, 0);
  assert.equal(tracker.getOwnerEntries('chunk-test').length, 0);

  const failures = tracker.getFailures();
  assert.equal(failures.length, 1);
  assert.equal(failures[0]?.label, 'mat-throwing');
  assert.match(failures[0]?.errorMessage ?? '', /Simulated WebGL buffer disposal error/);

  // Idempotent repeat disposal does nothing and does not throw
  assert.equal(tracker.disposeResource(firstId), false);
  assert.equal(tracker.disposeOwner('chunk-test'), 0);

  // Tracker remains reusable after disposal failures
  tracker.clearFailures();
  assert.equal(tracker.getSnapshot().failureCount, 0);
  let reusedDisposed = 0;
  tracker.register('chunk-test', 'mesh', 'mesh-reused', {
    dispose: () => {
      reusedDisposed += 1;
    },
  }, 512);
  assert.equal(tracker.getSnapshot().activeCount, 1);
  tracker.disposeAll();
  assert.equal(reusedDisposed, 1);
  assert.equal(tracker.getSnapshot().activeCount, 0);
  assert.equal(tracker.getSnapshot().disposedCount, 4);
});

test('ZoneStreamController cancels in-flight async mounts when observer leaves range and disposes stale handles', async () => {
  const policy = createStreamingPolicy('medium', 'near', false);
  const controller = new ZoneStreamController(REZVOK_MEGAMALL_MASTERPLAN, policy);
  const chunkId = 'chunk-l1-retail-wing-a';

  let receivedSignals: (AbortSignal | undefined)[] = [];
  const deferredMount: {
    resolve:
      | ((handle: {
          chunkId: string;
          metrics: {
            meshCount: number;
            materialCount: number;
            instancedCount: number;
            textureCount: number;
          };
          dispose: () => void;
        }) => void)
      | null;
  } = { resolve: null };
  let staleHandleDisposed = 0;
  let freshHandleDisposed = 0;
  let mountCallCount = 0;

  controller.registerAdapter({
    chunkId,
    mount(_descriptor, signal) {
      mountCallCount += 1;
      receivedSignals.push(signal);

      if (mountCallCount === 1) {
        return new Promise((resolve) => {
          deferredMount.resolve = resolve;
        });
      }

      return Promise.resolve({
        chunkId,
        metrics: { meshCount: 2, materialCount: 1, instancedCount: 0, textureCount: 0 },
        dispose: () => {
          freshHandleDisposed += 1;
        },
      });
    },
  });

  // 1. Observer enters Wing A range -> async mount starts and enters 'loading'
  const firstUpdatePromise = controller.updateObserver({ x: -28, y: 1.7, z: 10 });
  assert.equal(mountCallCount, 1);
  assert.equal(receivedSignals[0]?.aborted, false);
  assert.equal(
    controller.getSnapshot().chunks.find((c) => c.chunkId === chunkId)?.state,
    'loading',
  );

  // 2. Observer moves far out of range BEFORE first mount resolves -> aborts in-flight mount
  const farOutSnap = await controller.updateObserver({ x: 180, y: 1.7, z: 10 });
  assert.equal(receivedSignals[0]?.aborted, true);
  assert.equal(farOutSnap.mountedChunkIds.includes(chunkId), false);
  assert.equal(
    farOutSnap.chunks.find((c) => c.chunkId === chunkId)?.state,
    'unloaded',
  );

  // 3. Stale first mount resolves late -> must dispose immediately and NOT become mounted
  assert.ok(deferredMount.resolve);
  deferredMount.resolve({
    chunkId,
    metrics: { meshCount: 2, materialCount: 1, instancedCount: 0, textureCount: 0 },
    dispose: () => {
      staleHandleDisposed += 1;
    },
  });
  await firstUpdatePromise;

  assert.equal(staleHandleDisposed, 1);
  assert.equal(controller.getSnapshot().mountedChunkIds.includes(chunkId), false);
  assert.equal(
    controller.getSnapshot().chunks.find((c) => c.chunkId === chunkId)?.state,
    'unloaded',
  );

  // 4. Re-entering range mounts cleanly without duplicates
  const reenterSnap = await controller.updateObserver({ x: -28, y: 1.7, z: 10 });
  assert.equal(mountCallCount, 2);
  assert.deepEqual(reenterSnap.mountedChunkIds, [chunkId]);
  assert.equal(freshHandleDisposed, 0);

  controller.disposeAll();
  assert.equal(freshHandleDisposed, 1);
});

test('Phase 2.3 lobby chunk adapter owns and disposes its 5 lights without touching external scene lights and accurately accounts for 96 escalator instances', async () => {
  // Dynamic imports so Babylon modules only load for this scene lifecycle verification test
  const { NullEngine } = await import('@babylonjs/core/Engines/nullEngine');
  const { PointLight } = await import('@babylonjs/core/Lights/pointLight');
  const { Vector3 } = await import('@babylonjs/core/Maths/math.vector');
  const { Scene } = await import('@babylonjs/core/scene');
  const { createPhase23LobbyChunkAdapter } = await import(
    '../src/systems/world/streaming/BabylonChunkAdapters.ts'
  );

  // Minimal 2D canvas stub for MallSignage DynamicTexture in headless Node
  const originalDocument = globalThis.document;
  const stubCtx = new Proxy(
    {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      globalAlpha: 1,
      measureText: () => ({ width: 10 }),
      createLinearGradient: () => ({ addColorStop: () => {} }),
      createRadialGradient: () => ({ addColorStop: () => {} }),
    } as Record<string, unknown>,
    {
      get(target, prop) {
        if (typeof prop === 'string' && prop in target) {
          return target[prop];
        }
        return () => {};
      },
      set(target, prop, value) {
        if (typeof prop === 'string') {
          target[prop] = value;
        }
        return true;
      },
    },
  );
  const stubDocument = {
    addEventListener: () => {},
    removeEventListener: () => {},
    createElement: (tag: string) => {
      if (tag === 'canvas') {
        return {
          width: 1024,
          height: 256,
          getContext: () => stubCtx,
        };
      }
      return {};
    },
  };
  Object.defineProperty(globalThis, 'document', {
    value: stubDocument,
    configurable: true,
    writable: true,
  });

  const engine = new NullEngine();
  const scene = new Scene(engine);

  try {
    // External light owned by another system/chunk must remain untouched when lobby chunk unloads
    const externalLight = new PointLight('external-neighbor-chunk-light', new Vector3(40, 6, 40), scene);
    assert.equal(scene.lights.length, 1);

    const tracker = new ResourceDisposalTracker();
    const instancing = new InstancingRegistry();
    const chunkId = REZVOK_MEGAMALL_MASTERPLAN.phase23Bridge.activePrototypeChunkId;

    const adapter = createPhase23LobbyChunkAdapter(scene, chunkId, tracker, instancing);
    const mounted = adapter.mount();

    // 5 lobby lights + 1 external light = 6 lights on the active Scene
    assert.equal(mounted.environment.lights.length, 5);
    assert.equal(scene.lights.length, 6);
    assert.equal(tracker.getSnapshot().activeByKind.light, 5);
    assert.equal(tracker.getSnapshot().activeCount, 6);

    // Accurate escalator instance accounting: 48 treads + 48 risers = 96 instances
    assert.equal(mounted.metrics.instancedCount, 96);
    assert.deepEqual(mounted.metrics.instanceBreakdown, {
      treads: 48,
      risers: 48,
      total: 96,
    });
    assert.equal(instancing.getTotalInstances(), 96);
    assert.equal(instancing.getSnapshot()['arch-escalator-step-tread'], 48);
    assert.equal(instancing.getSnapshot()['arch-escalator-step-riser'], 48);

    // Cross-check against actual InstancedMesh objects created in the Babylon Scene
    const actualInstancedMeshes = scene.meshes.filter((m) => m.getClassName() === 'InstancedMesh');
    assert.equal(actualInstancedMeshes.length, 96);

    // Unload ONLY the lobby chunk while keeping the Scene alive
    mounted.dispose();

    assert.equal(scene.isDisposed, false);
    for (const light of mounted.environment.lights) {
      assert.equal(light.isDisposed(), true, `Expected lobby light ${light.name} to be disposed`);
    }
    assert.equal(scene.lights.length, 1);
    assert.equal(scene.lights[0], externalLight);
    assert.equal(externalLight.isDisposed(), false);

    assert.equal(tracker.getSnapshot().activeCount, 0);
    assert.equal(tracker.getSnapshot().activeByKind.light, 0);
    assert.equal(tracker.getSnapshot().failureCount, 0);
    assert.equal(instancing.getTotalInstances(), 0);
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
