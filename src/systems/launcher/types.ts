/**
 * Strict domain contracts for the Rezvok Shopping Mall Game Launcher (Phase R1).
 * Kept free of DOM and Babylon.js imports so invariants can be unit-tested in Node.
 */

export type LauncherSection =
  | 'home'
  | 'singleplayer'
  | 'multiplayer'
  | 'profile'
  | 'settings'
  | 'account';

export type GraphicsQuality = 'low' | 'medium' | 'high';
export type RenderDistancePreset = 'near' | 'standard' | 'far';
export type RenderScalePreset = 0.75 | 1 | 1.25;
export type LauncherLanguage = 'en' | 'ms' | 'zh';
export type UiScalePreset = 'compact' | 'default' | 'large';
export type MotionPreference = 'system' | 'reduce';

export interface LauncherSettings {
  readonly graphicsQuality: GraphicsQuality;
  readonly renderDistance: RenderDistancePreset;
  readonly renderScale: RenderScalePreset;
  readonly mouseSensitivity: number;
  readonly touchSensitivity: number;
  readonly language: LauncherLanguage;
  readonly uiScale: UiScalePreset;
  readonly motionPreference: MotionPreference;
}

export type CharacterPresetId =
  | 'atrium-explorer'
  | 'tech-minimalist'
  | 'weekend-casual'
  | 'studio-architect';

export type HairStyleId = 'cropped' | 'parted' | 'bob' | 'swept';
export type AccessoryId = 'none' | 'glasses' | 'satchel' | 'cap';
export type PreviewAngle = 0 | 1 | 2 | 3;

export interface GuestPlayerProfile {
  readonly displayName: string;
  readonly presetId: CharacterPresetId;
  readonly skinTone: string;
  readonly outfitColor: string;
  readonly trimColor: string;
  readonly hairColor: string;
  readonly hairStyle: HairStyleId;
  readonly accessory: AccessoryId;
}

export interface CharacterPresetDefinition {
  readonly id: CharacterPresetId;
  readonly label: string;
  readonly description: string;
  readonly skinTone: string;
  readonly outfitColor: string;
  readonly trimColor: string;
  readonly hairColor: string;
  readonly hairStyle: HairStyleId;
  readonly accessory: AccessoryId;
}

export interface ColorSwatchOption {
  readonly id: string;
  readonly label: string;
  readonly hex: string;
}

export interface SingleplayerWorldDefinition {
  readonly id: 'rezvok-mega-mall';
  readonly name: string;
  readonly route: '/world';
  readonly accessMode: 'Guest Exploration';
  readonly engineLabel: string;
  readonly activeEnvironmentSummary: string;
  readonly architecturalScopeNotice: string;
  readonly previewImage: string;
}

export const DEFAULT_LAUNCHER_SETTINGS: LauncherSettings = {
  graphicsQuality: 'high',
  renderDistance: 'standard',
  renderScale: 1,
  mouseSensitivity: 1,
  touchSensitivity: 1,
  language: 'en',
  uiScale: 'default',
  motionPreference: 'system',
};

export const SKIN_TONE_OPTIONS: readonly ColorSwatchOption[] = [
  { id: 'porcelain', label: 'Porcelain', hex: '#f2d3bc' },
  { id: 'warm-ivory', label: 'Warm Ivory', hex: '#e2b895' },
  { id: 'sand', label: 'Sand', hex: '#cf9b72' },
  { id: 'amber', label: 'Amber', hex: '#b0784e' },
  { id: 'chestnut', label: 'Chestnut', hex: '#835133' },
  { id: 'espresso', label: 'Espresso', hex: '#543321' },
];

export const OUTFIT_COLOR_OPTIONS: readonly ColorSwatchOption[] = [
  { id: 'obsidian', label: 'Obsidian Slate', hex: '#262f3f' },
  { id: 'emerald', label: 'Atrium Emerald', hex: '#256c4f' },
  { id: 'bronze', label: 'Warm Bronze', hex: '#8f6237' },
  { id: 'cobalt', label: 'Cobalt Navy', hex: '#284a7c' },
  { id: 'stone', label: 'Travertine Stone', hex: '#8a8275' },
  { id: 'burgundy', label: 'Deep Claret', hex: '#6f2c3e' },
];

export const TRIM_COLOR_OPTIONS: readonly ColorSwatchOption[] = [
  { id: 'gold', label: 'Brushed Brass', hex: '#d4a14c' },
  { id: 'silver', label: 'Brushed Steel', hex: '#b8c2d1' },
  { id: 'jade', label: 'Emerald Edge', hex: '#38a169' },
  { id: 'ivory', label: 'Warm Ivory', hex: '#e8e2d5' },
  { id: 'copper', label: 'Matte Copper', hex: '#c77447' },
];

export const HAIR_COLOR_OPTIONS: readonly ColorSwatchOption[] = [
  { id: 'jet', label: 'Jet Black', hex: '#1d2026' },
  { id: 'espresso', label: 'Dark Brown', hex: '#3d2b22' },
  { id: 'chestnut', label: 'Chestnut', hex: '#6c4732' },
  { id: 'ash', label: 'Ash Blonde', hex: '#b59d78' },
  { id: 'silver', label: 'Silver Slate', hex: '#9aa3b2' },
];

export const DEFAULT_CHARACTER_PRESET: CharacterPresetDefinition = {
  id: 'atrium-explorer',
  label: 'Atrium Explorer',
  description: 'Clean dark-emerald field jacket with brushed brass trim.',
  skinTone: '#cf9b72',
  outfitColor: '#256c4f',
  trimColor: '#d4a14c',
  hairColor: '#1d2026',
  hairStyle: 'cropped',
  accessory: 'satchel',
};

export const CHARACTER_PRESETS: readonly [
  CharacterPresetDefinition,
  CharacterPresetDefinition,
  CharacterPresetDefinition,
  CharacterPresetDefinition,
] = [
  DEFAULT_CHARACTER_PRESET,
  {
    id: 'tech-minimalist',
    label: 'Tech Minimalist',
    description: 'Obsidian architectural coat with brushed steel detailing.',
    skinTone: '#e2b895',
    outfitColor: '#262f3f',
    trimColor: '#b8c2d1',
    hairColor: '#3d2b22',
    hairStyle: 'parted',
    accessory: 'glasses',
  },
  {
    id: 'weekend-casual',
    label: 'Weekend Casual',
    description: 'Relaxed cobalt outerwear paired with an everyday cap.',
    skinTone: '#b0784e',
    outfitColor: '#284a7c',
    trimColor: '#e8e2d5',
    hairColor: '#1d2026',
    hairStyle: 'swept',
    accessory: 'cap',
  },
  {
    id: 'studio-architect',
    label: 'Studio Architect',
    description: 'Travertine stone coat with warm copper accents.',
    skinTone: '#f2d3bc',
    outfitColor: '#8a8275',
    trimColor: '#c77447',
    hairColor: '#6c4732',
    hairStyle: 'bob',
    accessory: 'none',
  },
];

export const DEFAULT_GUEST_PROFILE: GuestPlayerProfile = {
  displayName: 'Guest Visitor',
  presetId: DEFAULT_CHARACTER_PRESET.id,
  skinTone: DEFAULT_CHARACTER_PRESET.skinTone,
  outfitColor: DEFAULT_CHARACTER_PRESET.outfitColor,
  trimColor: DEFAULT_CHARACTER_PRESET.trimColor,
  hairColor: DEFAULT_CHARACTER_PRESET.hairColor,
  hairStyle: DEFAULT_CHARACTER_PRESET.hairStyle,
  accessory: DEFAULT_CHARACTER_PRESET.accessory,
};

export const PRIMARY_SINGLEPLAYER_WORLD: SingleplayerWorldDefinition = {
  id: 'rezvok-mega-mall',
  name: 'Rezvok Mega Mall',
  route: '/world',
  accessMode: 'Guest Exploration',
  engineLabel: 'Babylon.js Core (@babylonjs/core)',
  activeEnvironmentSummary:
    'Mall Entrance, Main Lobby, Representative Upper Gallery Prototype, Connected Corridors, Static Escalators & Elevators',
  architecturalScopeNotice:
    'Active 3D prototype environment. Full eight-floor architecture, stores, and live checkout are scheduled for subsequent phases.',
  previewImage: '/src/assets/images/rezvok_mall_atrium_1796047395460.jpg',
};

/**
 * First release exposes strictly one genuine singleplayer world backed by
 * the existing accepted Babylon.js scene. No fake saves or placeholder worlds.
 */
export const SINGLEPLAYER_WORLD_CATALOG: readonly [SingleplayerWorldDefinition] = [
  PRIMARY_SINGLEPLAYER_WORLD,
];
