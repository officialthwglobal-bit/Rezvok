import { useEffect, useState } from 'react';
import { ArrowLeft, Maximize2, Minimize2, RotateCcw } from 'lucide-react';
import { LANGUAGE_OPTIONS, type LauncherCopy } from '../i18n.ts';
import type {
  GraphicsQuality,
  LauncherSettings,
  MotionPreference,
  RenderDistancePreset,
  RenderScalePreset,
  UiScalePreset,
} from '../types.ts';

interface SettingsPanelProps {
  readonly copy: LauncherCopy;
  readonly settings: LauncherSettings;
  readonly onUpdateSettings: (patch: Partial<LauncherSettings>) => void;
  readonly onResetSettings: () => void;
  readonly onBack: () => void;
}

type SettingsTab = 'graphics' | 'audio' | 'controls' | 'interface';

const QUALITY_OPTIONS: ReadonlyArray<{
  readonly value: GraphicsQuality;
  readonly label: string;
  readonly detail: string;
}> = [
  { value: 'low', label: 'Low', detail: '1.0x DPR cap · Hardware shadows off' },
  { value: 'medium', label: 'Medium', detail: '1.5x desktop / 1.25x mobile DPR cap' },
  { value: 'high', label: 'High', detail: '2.0x desktop / 1.5x mobile · Static shadows' },
];

const DISTANCE_OPTIONS: ReadonlyArray<{
  readonly value: RenderDistancePreset;
  readonly label: string;
}> = [
  { value: 'near', label: 'Near (60m)' },
  { value: 'standard', label: 'Standard (96m)' },
  { value: 'far', label: 'Far (145m)' },
];

const SCALE_OPTIONS: ReadonlyArray<{ readonly value: RenderScalePreset; readonly label: string }> = [
  { value: 0.75, label: '75%' },
  { value: 1, label: '100%' },
  { value: 1.25, label: '125%' },
];

const UI_SCALE_OPTIONS: ReadonlyArray<{ readonly value: UiScalePreset; readonly label: string }> = [
  { value: 'compact', label: 'Compact' },
  { value: 'default', label: 'Default' },
  { value: 'large', label: 'Large' },
];

const MOTION_OPTIONS: ReadonlyArray<{ readonly value: MotionPreference; readonly label: string }> = [
  { value: 'system', label: 'Follow System' },
  { value: 'reduce', label: 'Reduced Motion' },
];

export function SettingsPanel({
  copy,
  settings,
  onUpdateSettings,
  onResetSettings,
  onBack,
}: SettingsPanelProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('graphics');
  const [fullscreenSupported, setFullscreenSupported] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenError, setFullscreenError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }
    setFullscreenSupported(Boolean(document.fullscreenEnabled));
    const syncFullscreen = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    syncFullscreen();
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
    };
  }, []);

  const toggleFullscreen = async () => {
    if (typeof document === 'undefined' || !document.fullscreenEnabled) {
      return;
    }
    setFullscreenError(null);
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      setFullscreenError('Fullscreen is restricted by the current browser or embedded viewport.');
    }
  };

  const tabs: ReadonlyArray<{ readonly id: SettingsTab; readonly label: string }> = [
    { id: 'graphics', label: copy.tabGraphics },
    { id: 'audio', label: copy.tabAudio },
    { id: 'controls', label: copy.tabControls },
    { id: 'interface', label: copy.tabInterface },
  ];

  return (
    <section aria-labelledby="settings-heading" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5">
        <div>
          <h1
            id="settings-heading"
            className="font-display text-2xl font-semibold tracking-tight text-[#f4f6fa] sm:text-3xl"
          >
            {copy.settingsTitle}
          </h1>
          <p className="mt-1.5 text-sm text-[#9aa6bc]">{copy.settingsSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-11 items-center gap-2 border border-white/15 bg-[#151b26] px-4 py-2 text-sm font-medium text-[#e7ecf4] transition-colors hover:border-white/30 hover:bg-[#1e2636]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{copy.backToMenu}</span>
        </button>
      </div>

      {/* Category Tabs */}
      <div
        role="tablist"
        aria-label="Settings categories"
        className="flex flex-wrap gap-2 border-b border-white/10 pb-3"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-11 border px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                active
                  ? 'border-[#2f9e66] bg-[#162326] text-white'
                  : 'border-white/10 bg-[#121722] text-[#a5b1c6] hover:border-white/25 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="max-w-3xl border border-white/10 bg-[#121722] p-6">
        {activeTab === 'graphics' ? (
          <div className="space-y-6">
            {/* Quality Preset */}
            <div>
              <p className="text-sm font-medium text-[#f4f6fa]">Graphics Quality</p>
              <p className="mt-1 text-xs text-[#8d9ab2]">
                Adjusts Babylon.js resolution scaling ceiling and static hardware shadow rendering.
              </p>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                {QUALITY_OPTIONS.map((option) => {
                  const active = settings.graphicsQuality === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdateSettings({ graphicsQuality: option.value })}
                      className={`min-h-11 border p-3 text-left transition-colors ${
                        active
                          ? 'border-[#2f9e66] bg-[#162326]'
                          : 'border-white/10 bg-[#0d121b] hover:border-white/25'
                      }`}
                    >
                      <p className="text-sm font-medium text-[#f4f6fa]">{option.label}</p>
                      <p className="mt-1 text-xs text-[#8d9ab2]">{option.detail}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Render Distance */}
            <div className="border-t border-white/10 pt-5">
              <p className="text-sm font-medium text-[#f4f6fa]">Render Distance</p>
              <p className="mt-1 text-xs text-[#8d9ab2]">
                Updates camera far clip plane and architectural horizon fog distance in Rezvok World.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {DISTANCE_OPTIONS.map((option) => {
                  const active = settings.renderDistance === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdateSettings({ renderDistance: option.value })}
                      className={`min-h-11 border px-4 py-2 text-sm font-medium transition-colors ${
                        active
                          ? 'border-[#2f9e66] bg-[#162326] text-white'
                          : 'border-white/15 bg-[#0d121b] text-[#b4c0d4] hover:border-white/30'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Render Scale */}
            <div className="border-t border-white/10 pt-5">
              <p className="text-sm font-medium text-[#f4f6fa]">Render Scale</p>
              <p className="mt-1 text-xs text-[#8d9ab2]">
                Applies a multiplier to WebGL hardware scaling inside safe device pixel ratio bounds.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {SCALE_OPTIONS.map((option) => {
                  const active = settings.renderScale === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdateSettings({ renderScale: option.value })}
                      className={`min-h-11 border px-4 py-2 font-mono text-sm font-medium tabular-nums transition-colors ${
                        active
                          ? 'border-[#2f9e66] bg-[#162326] text-white'
                          : 'border-white/15 bg-[#0d121b] text-[#b4c0d4] hover:border-white/30'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Fullscreen */}
            <div className="border-t border-white/10 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-[#f4f6fa]">Fullscreen</p>
                  <p className="mt-1 text-xs text-[#8d9ab2]">
                    {fullscreenSupported
                      ? 'Toggle fullscreen display when permitted by your browser.'
                      : 'Fullscreen API is not supported in this browser environment.'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!fullscreenSupported}
                  onClick={() => void toggleFullscreen()}
                  className="inline-flex min-h-11 items-center gap-2 border border-white/15 bg-[#151b26] px-4 py-2 text-sm font-medium text-[#e7ecf4] transition-colors hover:border-white/30 hover:bg-[#1e2636] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isFullscreen ? (
                    <>
                      <Minimize2 className="h-4 w-4" aria-hidden="true" />
                      <span>Exit Fullscreen</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-4 w-4" aria-hidden="true" />
                      <span>Enter Fullscreen</span>
                    </>
                  )}
                </button>
              </div>
              {fullscreenError ? (
                <p className="mt-2 text-xs text-[#f5a5b0]">{fullscreenError}</p>
              ) : null}
            </div>
          </div>
        ) : null}

        {activeTab === 'audio' ? (
          <div className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-[#f4f6fa]">
              World Audio Output Not Yet Active
            </h2>
            <p className="text-sm leading-relaxed text-[#9aa6bc]">
              No ambient audio or sound effects engine is active in the current build. Master volume
              and channel sliders are intentionally omitted until genuine audio output is implemented
              in a future phase.
            </p>
          </div>
        ) : null}

        {activeTab === 'controls' ? (
          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="mouse-sensitivity" className="text-sm font-medium text-[#f4f6fa]">
                  Mouse &amp; Camera Orbit Sensitivity
                </label>
                <span className="font-mono text-sm tabular-nums text-[#8ee2b3]">
                  {settings.mouseSensitivity.toFixed(1)}x
                </span>
              </div>
              <input
                id="mouse-sensitivity"
                type="range"
                min={0.5}
                max={2}
                step={0.1}
                value={settings.mouseSensitivity}
                onChange={(event) =>
                  onUpdateSettings({ mouseSensitivity: Number(event.target.value) })
                }
                className="mt-3 w-full accent-[#2f9e66]"
              />
            </div>

            <div className="border-t border-white/10 pt-5">
              <div className="flex items-center justify-between">
                <label htmlFor="touch-sensitivity" className="text-sm font-medium text-[#f4f6fa]">
                  Touch &amp; Pinch Zoom Sensitivity
                </label>
                <span className="font-mono text-sm tabular-nums text-[#8ee2b3]">
                  {settings.touchSensitivity.toFixed(1)}x
                </span>
              </div>
              <input
                id="touch-sensitivity"
                type="range"
                min={0.5}
                max={2}
                step={0.1}
                value={settings.touchSensitivity}
                onChange={(event) =>
                  onUpdateSettings({ touchSensitivity: Number(event.target.value) })
                }
                className="mt-3 w-full accent-[#2f9e66]"
              />
            </div>

            <div className="grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-2">
              <div className="border border-white/10 bg-[#0d121b] p-4">
                <h3 className="text-xs font-semibold tracking-wider text-[#d3dce9] uppercase">
                  Active Desktop Controls
                </h3>
                <ul className="mt-3 space-y-1.5 text-xs text-[#9aa6bc]">
                  <li>Left-drag — Orbit camera around mall</li>
                  <li>Scroll wheel / W &amp; S — Zoom in &amp; out</li>
                  <li>A &amp; D / Arrow keys — Nudge camera orbit</li>
                  <li>R — Reset camera view</li>
                  <li>Esc — Return to previous menu / launcher</li>
                </ul>
              </div>

              <div className="border border-white/10 bg-[#0d121b] p-4">
                <h3 className="text-xs font-semibold tracking-wider text-[#d3dce9] uppercase">
                  Active Touch Controls
                </h3>
                <ul className="mt-3 space-y-1.5 text-xs text-[#9aa6bc]">
                  <li>One-finger drag — Orbit 3D viewport</li>
                  <li>Two-finger pinch — Zoom camera</li>
                  <li>Tap buttons — Reset Camera &amp; Back to Launcher</li>
                  <li>Character walking joystick — Scheduled for Phase R6</li>
                </ul>
              </div>
            </div>
          </div>
        ) : null}

        {activeTab === 'interface' ? (
          <div className="space-y-6">
            <div>
              <label htmlFor="launcher-language" className="block text-sm font-medium text-[#f4f6fa]">
                Language
              </label>
              <p className="mt-1 text-xs text-[#8d9ab2]">
                Updates Rezvok Game Launcher interface labels immediately and persists locally.
              </p>
              <select
                id="launcher-language"
                value={settings.language}
                onChange={(event) =>
                  onUpdateSettings({
                    language: event.target.value as LauncherSettings['language'],
                  })
                }
                className="mt-3 min-h-11 w-full max-w-xs border border-white/15 bg-[#0c1018] px-3.5 py-2 text-sm text-[#f4f6fa]"
              >
                {LANGUAGE_OPTIONS.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="border-t border-white/10 pt-5">
              <p className="text-sm font-medium text-[#f4f6fa]">Interface Scale</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {UI_SCALE_OPTIONS.map((option) => {
                  const active = settings.uiScale === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdateSettings({ uiScale: option.value })}
                      className={`min-h-11 border px-4 py-2 text-sm font-medium transition-colors ${
                        active
                          ? 'border-[#2f9e66] bg-[#162326] text-white'
                          : 'border-white/15 bg-[#0d121b] text-[#b4c0d4] hover:border-white/30'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-white/10 pt-5">
              <p className="text-sm font-medium text-[#f4f6fa]">Motion Preference</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {MOTION_OPTIONS.map((option) => {
                  const active = settings.motionPreference === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdateSettings({ motionPreference: option.value })}
                      className={`min-h-11 border px-4 py-2 text-sm font-medium transition-colors ${
                        active
                          ? 'border-[#2f9e66] bg-[#162326] text-white'
                          : 'border-white/15 bg-[#0d121b] text-[#b4c0d4] hover:border-white/30'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}

        {/* Settings Footer Actions */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
          <p className="text-xs text-[#8a97ae]">
            Changes apply immediately and are stored locally in this browser.
          </p>
          <button
            type="button"
            onClick={onResetSettings}
            className="inline-flex min-h-11 items-center gap-2 border border-white/15 bg-[#151b26] px-4 py-2 text-sm font-medium text-[#d5deec] transition-colors hover:border-white/30 hover:bg-[#1e2636]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copy.resetDefaults}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
