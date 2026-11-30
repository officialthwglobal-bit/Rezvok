import {
  CHARACTER_PRESETS,
  DEFAULT_GUEST_PROFILE,
  DEFAULT_LAUNCHER_SETTINGS,
  HAIR_COLOR_OPTIONS,
  OUTFIT_COLOR_OPTIONS,
  SKIN_TONE_OPTIONS,
  TRIM_COLOR_OPTIONS,
  type AccessoryId,
  type CharacterPresetId,
  type GraphicsQuality,
  type GuestPlayerProfile,
  type HairStyleId,
  type LauncherLanguage,
  type LauncherSettings,
  type MotionPreference,
  type RenderDistancePreset,
  type RenderScalePreset,
  type UiScalePreset,
} from './types.ts';

export const LAUNCHER_STORAGE_KEYS = {
  settings: 'rezvok.launcher.settings.v1',
  profile: 'rezvok.launcher.guestProfile.v1',
} as const;

export interface KeyValueStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const VALID_GRAPHICS_QUALITIES = new Set<GraphicsQuality>(['low', 'medium', 'high']);
const VALID_RENDER_DISTANCES = new Set<RenderDistancePreset>(['near', 'standard', 'far']);
const VALID_RENDER_SCALES = new Set<RenderScalePreset>([0.75, 1, 1.25]);
const VALID_LANGUAGES = new Set<LauncherLanguage>(['en', 'ms', 'zh']);
const VALID_UI_SCALES = new Set<UiScalePreset>(['compact', 'default', 'large']);
const VALID_MOTIONS = new Set<MotionPreference>(['system', 'reduce']);
const VALID_PRESETS = new Set<CharacterPresetId>(CHARACTER_PRESETS.map((p) => p.id));
const VALID_HAIR_STYLES = new Set<HairStyleId>(['cropped', 'parted', 'bob', 'swept']);
const VALID_ACCESSORIES = new Set<AccessoryId>(['none', 'glasses', 'satchel', 'cap']);
const VALID_SKIN_TONES = new Set<string>(SKIN_TONE_OPTIONS.map((o) => o.hex));
const VALID_OUTFIT_COLORS = new Set<string>(OUTFIT_COLOR_OPTIONS.map((o) => o.hex));
const VALID_TRIM_COLORS = new Set<string>(TRIM_COLOR_OPTIONS.map((o) => o.hex));
const VALID_HAIR_COLORS = new Set<string>(HAIR_COLOR_OPTIONS.map((o) => o.hex));

export function clampSensitivity(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  const clamped = Math.min(2, Math.max(0.5, value));
  return Math.round(clamped * 10) / 10;
}

export function sanitizeDisplayName(value: unknown): string {
  if (typeof value !== 'string') {
    return DEFAULT_GUEST_PROFILE.displayName;
  }
  const cleaned = value.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 24);
  return cleaned.length > 0 ? cleaned : DEFAULT_GUEST_PROFILE.displayName;
}

export function sanitizeLauncherSettings(raw: unknown): LauncherSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_LAUNCHER_SETTINGS };
  }
  const record = raw as Record<string, unknown>;

  return {
    graphicsQuality: VALID_GRAPHICS_QUALITIES.has(record.graphicsQuality as GraphicsQuality)
      ? (record.graphicsQuality as GraphicsQuality)
      : DEFAULT_LAUNCHER_SETTINGS.graphicsQuality,
    renderDistance: VALID_RENDER_DISTANCES.has(record.renderDistance as RenderDistancePreset)
      ? (record.renderDistance as RenderDistancePreset)
      : DEFAULT_LAUNCHER_SETTINGS.renderDistance,
    renderScale: VALID_RENDER_SCALES.has(record.renderScale as RenderScalePreset)
      ? (record.renderScale as RenderScalePreset)
      : DEFAULT_LAUNCHER_SETTINGS.renderScale,
    mouseSensitivity: clampSensitivity(
      record.mouseSensitivity,
      DEFAULT_LAUNCHER_SETTINGS.mouseSensitivity,
    ),
    touchSensitivity: clampSensitivity(
      record.touchSensitivity,
      DEFAULT_LAUNCHER_SETTINGS.touchSensitivity,
    ),
    language: VALID_LANGUAGES.has(record.language as LauncherLanguage)
      ? (record.language as LauncherLanguage)
      : DEFAULT_LAUNCHER_SETTINGS.language,
    uiScale: VALID_UI_SCALES.has(record.uiScale as UiScalePreset)
      ? (record.uiScale as UiScalePreset)
      : DEFAULT_LAUNCHER_SETTINGS.uiScale,
    motionPreference: VALID_MOTIONS.has(record.motionPreference as MotionPreference)
      ? (record.motionPreference as MotionPreference)
      : DEFAULT_LAUNCHER_SETTINGS.motionPreference,
  };
}

export function sanitizeGuestProfile(raw: unknown): GuestPlayerProfile {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_GUEST_PROFILE };
  }
  const record = raw as Record<string, unknown>;

  return {
    displayName: sanitizeDisplayName(record.displayName),
    presetId: VALID_PRESETS.has(record.presetId as CharacterPresetId)
      ? (record.presetId as CharacterPresetId)
      : DEFAULT_GUEST_PROFILE.presetId,
    skinTone:
      typeof record.skinTone === 'string' && VALID_SKIN_TONES.has(record.skinTone)
        ? record.skinTone
        : DEFAULT_GUEST_PROFILE.skinTone,
    outfitColor:
      typeof record.outfitColor === 'string' && VALID_OUTFIT_COLORS.has(record.outfitColor)
        ? record.outfitColor
        : DEFAULT_GUEST_PROFILE.outfitColor,
    trimColor:
      typeof record.trimColor === 'string' && VALID_TRIM_COLORS.has(record.trimColor)
        ? record.trimColor
        : DEFAULT_GUEST_PROFILE.trimColor,
    hairColor:
      typeof record.hairColor === 'string' && VALID_HAIR_COLORS.has(record.hairColor)
        ? record.hairColor
        : DEFAULT_GUEST_PROFILE.hairColor,
    hairStyle: VALID_HAIR_STYLES.has(record.hairStyle as HairStyleId)
      ? (record.hairStyle as HairStyleId)
      : DEFAULT_GUEST_PROFILE.hairStyle,
    accessory: VALID_ACCESSORIES.has(record.accessory as AccessoryId)
      ? (record.accessory as AccessoryId)
      : DEFAULT_GUEST_PROFILE.accessory,
  };
}

function getBrowserStorage(): KeyValueStorageLike | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadPersistedSettings(
  storage: KeyValueStorageLike | null = getBrowserStorage(),
): LauncherSettings {
  if (!storage) {
    return { ...DEFAULT_LAUNCHER_SETTINGS };
  }
  try {
    const raw = storage.getItem(LAUNCHER_STORAGE_KEYS.settings);
    if (!raw) {
      return { ...DEFAULT_LAUNCHER_SETTINGS };
    }
    return sanitizeLauncherSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_LAUNCHER_SETTINGS };
  }
}

export function savePersistedSettings(
  settings: LauncherSettings,
  storage: KeyValueStorageLike | null = getBrowserStorage(),
): boolean {
  if (!storage) {
    return false;
  }
  try {
    const clean = sanitizeLauncherSettings(settings);
    storage.setItem(LAUNCHER_STORAGE_KEYS.settings, JSON.stringify(clean));
    return true;
  } catch {
    return false;
  }
}

export function loadPersistedProfile(
  storage: KeyValueStorageLike | null = getBrowserStorage(),
): GuestPlayerProfile {
  if (!storage) {
    return { ...DEFAULT_GUEST_PROFILE };
  }
  try {
    const raw = storage.getItem(LAUNCHER_STORAGE_KEYS.profile);
    if (!raw) {
      return { ...DEFAULT_GUEST_PROFILE };
    }
    return sanitizeGuestProfile(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_GUEST_PROFILE };
  }
}

export function savePersistedProfile(
  profile: GuestPlayerProfile,
  storage: KeyValueStorageLike | null = getBrowserStorage(),
): boolean {
  if (!storage) {
    return false;
  }
  try {
    const clean = sanitizeGuestProfile(profile);
    storage.setItem(LAUNCHER_STORAGE_KEYS.profile, JSON.stringify(clean));
    return true;
  } catch {
    return false;
  }
}
