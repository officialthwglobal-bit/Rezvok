import { create } from 'zustand';
import {
  loadPersistedProfile,
  loadPersistedSettings,
  sanitizeGuestProfile,
  sanitizeLauncherSettings,
  savePersistedProfile,
  savePersistedSettings,
} from './storage.ts';
import {
  CHARACTER_PRESETS,
  DEFAULT_GUEST_PROFILE,
  DEFAULT_LAUNCHER_SETTINGS,
  type CharacterPresetId,
  type GuestPlayerProfile,
  type LauncherSection,
  type LauncherSettings,
} from './types.ts';

export type WorldLaunchPhase = 'idle' | 'loading-module' | 'entering-world' | 'error';

export interface LauncherStoreState {
  readonly activeSection: LauncherSection;
  readonly selectedWorldId: 'rezvok-mega-mall';
  readonly launchPhase: WorldLaunchPhase;
  readonly launchError: string | null;
  readonly settings: LauncherSettings;
  readonly profile: GuestPlayerProfile;
  readonly profileSavedNotice: boolean;
  setActiveSection: (section: LauncherSection) => void;
  selectWorld: (worldId: 'rezvok-mega-mall') => void;
  setLaunchState: (phase: WorldLaunchPhase, error?: string | null) => void;
  updateSettings: (patch: Partial<LauncherSettings>) => void;
  resetSettings: () => void;
  updateProfile: (patch: Partial<GuestPlayerProfile>) => void;
  applyPreset: (presetId: CharacterPresetId) => void;
  saveProfile: () => boolean;
  resetProfile: () => void;
  clearProfileSavedNotice: () => void;
}

export const useLauncherStore = create<LauncherStoreState>((set, get) => ({
  activeSection: 'home',
  selectedWorldId: 'rezvok-mega-mall',
  launchPhase: 'idle',
  launchError: null,
  settings: loadPersistedSettings(),
  profile: loadPersistedProfile(),
  profileSavedNotice: false,

  setActiveSection: (section) =>
    set({
      activeSection: section,
      profileSavedNotice: false,
    }),

  selectWorld: (worldId) =>
    set({
      selectedWorldId: worldId,
    }),

  setLaunchState: (phase, error = null) =>
    set({
      launchPhase: phase,
      launchError: error,
    }),

  updateSettings: (patch) => {
    const next = sanitizeLauncherSettings({
      ...get().settings,
      ...patch,
    });
    savePersistedSettings(next);
    set({ settings: next });
  },

  resetSettings: () => {
    const defaults = { ...DEFAULT_LAUNCHER_SETTINGS };
    savePersistedSettings(defaults);
    set({ settings: defaults });
  },

  updateProfile: (patch) => {
    const next = sanitizeGuestProfile({
      ...get().profile,
      ...patch,
    });
    set({
      profile: next,
      profileSavedNotice: false,
    });
  },

  applyPreset: (presetId) => {
    const preset = CHARACTER_PRESETS.find((item) => item.id === presetId);
    if (!preset) {
      return;
    }
    const current = get().profile;
    const next: GuestPlayerProfile = {
      ...current,
      presetId: preset.id,
      skinTone: preset.skinTone,
      outfitColor: preset.outfitColor,
      trimColor: preset.trimColor,
      hairColor: preset.hairColor,
      hairStyle: preset.hairStyle,
      accessory: preset.accessory,
    };
    set({
      profile: next,
      profileSavedNotice: false,
    });
  },

  saveProfile: () => {
    const current = sanitizeGuestProfile(get().profile);
    const persisted = savePersistedProfile(current);
    set({
      profile: current,
      profileSavedNotice: persisted,
    });
    return persisted;
  },

  resetProfile: () => {
    const defaults = { ...DEFAULT_GUEST_PROFILE };
    savePersistedProfile(defaults);
    set({
      profile: defaults,
      profileSavedNotice: true,
    });
  },

  clearProfileSavedNotice: () => set({ profileSavedNotice: false }),
}));
