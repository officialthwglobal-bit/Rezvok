import test from 'node:test';
import assert from 'node:assert/strict';
import { matchRoute } from '../src/router/routes.ts';
import { LAUNCHER_COPY, LANGUAGE_OPTIONS } from '../src/systems/launcher/i18n.ts';
import {
  clampSensitivity,
  LAUNCHER_STORAGE_KEYS,
  loadPersistedProfile,
  loadPersistedSettings,
  sanitizeDisplayName,
  sanitizeGuestProfile,
  sanitizeLauncherSettings,
  savePersistedProfile,
  savePersistedSettings,
  type KeyValueStorageLike,
} from '../src/systems/launcher/storage.ts';
import {
  CHARACTER_PRESETS,
  DEFAULT_GUEST_PROFILE,
  DEFAULT_LAUNCHER_SETTINGS,
  SINGLEPLAYER_WORLD_CATALOG,
} from '../src/systems/launcher/types.ts';
import {
  computeHardwareScalingLevel,
  resolveWorldRuntimeSettings,
} from '../src/systems/world/engine/config.ts';

function createMemoryStorage(): KeyValueStorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

test('SINGLEPLAYER_WORLD_CATALOG exposes strictly one genuine Rezvok Mega Mall world', () => {
  assert.equal(SINGLEPLAYER_WORLD_CATALOG.length, 1);
  const [world] = SINGLEPLAYER_WORLD_CATALOG;
  assert.equal(world.id, 'rezvok-mega-mall');
  assert.equal(world.name, 'Rezvok Mega Mall');
  assert.equal(world.route, '/world');
  assert.equal(world.accessMode, 'Guest Exploration');
});

test('settings sanitization clamps sensitivity and recovers cleanly from invalid input', () => {
  assert.equal(clampSensitivity(0.1, 1), 0.5);
  assert.equal(clampSensitivity(4.8, 1), 2);
  assert.equal(clampSensitivity(Number.NaN, 1), 1);

  const sanitized = sanitizeLauncherSettings({
    graphicsQuality: 'ultra-fake',
    renderDistance: 'far',
    renderScale: 0.75,
    mouseSensitivity: 1.64,
    touchSensitivity: 9,
    language: 'ms',
    uiScale: 'large',
    motionPreference: 'reduce',
  });

  assert.equal(sanitized.graphicsQuality, DEFAULT_LAUNCHER_SETTINGS.graphicsQuality);
  assert.equal(sanitized.renderDistance, 'far');
  assert.equal(sanitized.renderScale, 0.75);
  assert.equal(sanitized.mouseSensitivity, 1.6);
  assert.equal(sanitized.touchSensitivity, 2);
  assert.equal(sanitized.language, 'ms');
  assert.equal(sanitized.uiScale, 'large');
  assert.equal(sanitized.motionPreference, 'reduce');
});

test('settings persist and restore via storage and recover from corrupted JSON', () => {
  const storage = createMemoryStorage();
  const custom = {
    ...DEFAULT_LAUNCHER_SETTINGS,
    graphicsQuality: 'low' as const,
    renderDistance: 'near' as const,
    renderScale: 0.75 as const,
    mouseSensitivity: 1.5,
    language: 'zh' as const,
    uiScale: 'compact' as const,
  };

  assert.equal(savePersistedSettings(custom, storage), true);
  assert.deepEqual(loadPersistedSettings(storage), custom);

  storage.setItem(LAUNCHER_STORAGE_KEYS.settings, '{corrupted-json');
  assert.deepEqual(loadPersistedSettings(storage), DEFAULT_LAUNCHER_SETTINGS);
});

test('guest player profile sanitizes, persists, and restores appearance cleanly', () => {
  const storage = createMemoryStorage();
  assert.equal(sanitizeDisplayName('   '), DEFAULT_GUEST_PROFILE.displayName);
  assert.equal(sanitizeDisplayName('  Aisha\nExplorer  '), 'Aisha Explorer');

  const secondPreset = CHARACTER_PRESETS[1];
  const customProfile = sanitizeGuestProfile({
    displayName: 'Mall Explorer',
    presetId: secondPreset.id,
    skinTone: secondPreset.skinTone,
    outfitColor: secondPreset.outfitColor,
    trimColor: secondPreset.trimColor,
    hairColor: secondPreset.hairColor,
    hairStyle: secondPreset.hairStyle,
    accessory: secondPreset.accessory,
  });

  assert.equal(savePersistedProfile(customProfile, storage), true);
  assert.deepEqual(loadPersistedProfile(storage), customProfile);

  storage.setItem(LAUNCHER_STORAGE_KEYS.profile, 'not-json');
  assert.deepEqual(loadPersistedProfile(storage), DEFAULT_GUEST_PROFILE);
});

test('LAUNCHER_COPY provides complete non-empty localized labels for every language', () => {
  assert.equal(LANGUAGE_OPTIONS.length, 3);
  for (const option of LANGUAGE_OPTIONS) {
    const copy = LAUNCHER_COPY[option.code];
    assert.ok(copy, `Missing copy dictionary for ${option.code}`);
    for (const [key, value] of Object.entries(copy)) {
      assert.equal(typeof value, 'string', `${option.code}.${key} must be string`);
      assert.ok(value.trim().length > 0, `${option.code}.${key} must be non-empty`);
    }
  }
});

test('resolveWorldRuntimeSettings and computeHardwareScalingLevel reflect live user settings', () => {
  const lowNear = resolveWorldRuntimeSettings({
    ...DEFAULT_LAUNCHER_SETTINGS,
    graphicsQuality: 'low',
    renderDistance: 'near',
    renderScale: 0.75,
    mouseSensitivity: 2.0,
    touchSensitivity: 0.5,
  });
  const highFar = resolveWorldRuntimeSettings({
    ...DEFAULT_LAUNCHER_SETTINGS,
    graphicsQuality: 'high',
    renderDistance: 'far',
    renderScale: 1.25,
    mouseSensitivity: 0.5,
    touchSensitivity: 2.0,
  });

  assert.equal(lowNear.enableHardwareShadows, false);
  assert.equal(highFar.enableHardwareShadows, true);
  assert.ok(lowNear.cameraMaxZ < highFar.cameraMaxZ);
  assert.ok(lowNear.fogEnd < highFar.fogEnd);
  assert.ok(lowNear.angularSensibility < highFar.angularSensibility);
  assert.ok(lowNear.pinchPrecision > highFar.pinchPrecision);

  const lowScaling = computeHardwareScalingLevel({
    devicePixelRatio: 2,
    viewportWidth: 1440,
    isTouchDevice: false,
    graphicsQuality: 'low',
    renderScale: 0.75,
  });
  const highScaling = computeHardwareScalingLevel({
    devicePixelRatio: 2,
    viewportWidth: 1440,
    isTouchDevice: false,
    graphicsQuality: 'high',
    renderScale: 1,
  });

  // Higher hardwareScalingLevel = lower internal render resolution
  assert.ok(lowScaling > highScaling);
});

test('legacy /overview route remains preserved alongside canonical routes', () => {
  assert.equal(matchRoute('/overview')?.path, '/overview');
  assert.equal(matchRoute('/')?.path, '/');
  assert.equal(matchRoute('/world')?.path, '/world');
  assert.equal(matchRoute('/business')?.path, '/business');
  assert.equal(matchRoute('/admin')?.path, '/admin');
});
