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
