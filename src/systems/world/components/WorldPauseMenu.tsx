import { useState } from 'react';
import {
  ArrowLeft,
  Compass,
  Gamepad2,
  Layers,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  X,
} from 'lucide-react';
import { useLauncherStore } from '@/systems/launcher/store.ts';
import type { GraphicsQuality, RenderDistancePreset, RenderScalePreset } from '@/systems/launcher/types.ts';
import {
  CAMERA_LIMITS,
  type CameraMode,
  type WorldGameplayHudSnapshot,
} from '../gameplay/index.ts';

interface WorldPauseMenuProps {
  readonly snapshot: WorldGameplayHudSnapshot;
  readonly touchControlsEnabled: boolean;
  readonly onToggleTouchControls: (enabled: boolean) => void;
  readonly onResume: () => void;
  readonly onSelectCameraMode: (mode: CameraMode) => void;
  readonly onChangeCameraDistance: (distance: number) => void;
  readonly onChangeCameraHeight: (height: number) => void;
  readonly onRespawn: () => void;
  readonly onOpenDirectory: () => void;
  readonly onOpenBlueprint: () => void;
  readonly onReturnToLauncher: () => void;
}

type PauseTab = 'overview' | 'controls' | 'settings';

const QUALITY_OPTIONS: readonly GraphicsQuality[] = ['low', 'medium', 'high'];
const DISTANCE_OPTIONS: readonly RenderDistancePreset[] = ['near', 'standard', 'far'];
const SCALE_OPTIONS: readonly RenderScalePreset[] = [0.75, 1, 1.25];

export function WorldPauseMenu({
  snapshot,
  touchControlsEnabled,
  onToggleTouchControls,
  onResume,
  onSelectCameraMode,
  onChangeCameraDistance,
  onChangeCameraHeight,
  onRespawn,
  onOpenDirectory,
  onOpenBlueprint,
  onReturnToLauncher,
}: WorldPauseMenuProps) {
  const [activeTab, setActiveTab] = useState<PauseTab>('overview');
  const settings = useLauncherStore((state) => state.settings);
  const updateSettings = useLauncherStore((state) => state.updateSettings);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Rezvok World Pause Menu"
      data-testid="world-pause-menu"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden border border-white/15 bg-[#0f141f] text-[#f4f6fa] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#131926] px-5 py-4">
          <div>
            <p className="font-mono text-[11px] tracking-[0.14em] text-[#d3b277] uppercase">
              Paused · Rezvok Mega Mall
            </p>
            <h2 className="font-display text-lg font-semibold text-white">
              {snapshot.location.floorId} · {snapshot.location.areaName}
            </h2>
          </div>

          <button
            type="button"
            aria-label="Close pause menu and resume"
            onClick={onResume}
            className="inline-flex h-10 w-10 items-center justify-center border border-white/15 bg-[#192233] text-[#d8e0ed] hover:bg-[#233048] hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-white/10 bg-[#101622] px-5">
          {(
            [
              { id: 'overview', label: 'Play & Camera', icon: Play },
              { id: 'controls', label: 'Control Guide', icon: Gamepad2 },
              { id: 'settings', label: 'Settings', icon: SlidersHorizontal },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`pause-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex min-h-11 items-center gap-2 border-b-2 px-4 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[#3aa876] text-white'
                    : 'border-transparent text-[#8f9db5] hover:text-[#dce4f0]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {activeTab === 'overview' ? (
            <>
              {/* Camera Mode Selector */}
              <section className="space-y-2.5">
                <p className="text-xs font-semibold tracking-wider text-[#9fb0c9] uppercase">
                  Camera Mode
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {(
                    [
                      {
                        id: 'third-person',
                        title: 'Third-Person',
                        desc: 'Smooth follow & orbit behind character',
                      },
                      {
                        id: 'first-person',
                        title: 'First-Person',
                        desc: 'Eye-level walkthrough view (1.60m)',
                      },
                      {
                        id: 'free',
                        title: 'Free Camera',
                        desc: 'Independent architectural inspection',
                      },
                    ] as const
                  ).map((mode) => {
                    const selected = snapshot.cameraMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        data-testid={`pause-camera-${mode.id}`}
                        aria-pressed={selected}
                        onClick={() => onSelectCameraMode(mode.id)}
                        className={`border p-3 text-left transition-colors ${
                          selected
                            ? 'border-[#3aa876] bg-[#183329] text-white'
                            : 'border-white/12 bg-[#141b29] text-[#cbd5e6] hover:border-white/25'
                        }`}
                      >
                        <p className="text-xs font-semibold">{mode.title}</p>
                        <p className="mt-1 text-[11px] leading-snug text-[#94a3bc]">{mode.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Adjustable Third-Person Camera Sliders */}
              <section className="grid grid-cols-1 gap-4 border border-white/10 bg-[#131a27] p-4 sm:grid-cols-2">
                <label className="block space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#d5deed]">Third-Person Distance</span>
                    <span className="font-mono text-[#d3b277]">
                      {snapshot.thirdPersonDistance.toFixed(1)}m
                    </span>
                  </div>
                  <input
                    type="range"
                    min={CAMERA_LIMITS.minThirdPersonDistance}
                    max={CAMERA_LIMITS.maxThirdPersonDistance}
                    step={0.1}
                    value={snapshot.thirdPersonDistance}
                    onChange={(event) => onChangeCameraDistance(Number(event.target.value))}
                    className="w-full accent-[#2f8b63]"
                  />
                </label>

                <label className="block space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#d5deed]">Third-Person Height</span>
                    <span className="font-mono text-[#d3b277]">
                      {snapshot.thirdPersonHeight.toFixed(2)}m
                    </span>
                  </div>
                  <input
                    type="range"
                    min={CAMERA_LIMITS.minThirdPersonHeight}
                    max={CAMERA_LIMITS.maxThirdPersonHeight}
                    step={0.05}
                    value={snapshot.thirdPersonHeight}
                    onChange={(event) => onChangeCameraHeight(Number(event.target.value))}
                    className="w-full accent-[#2f8b63]"
                  />
                </label>
              </section>

              {/* Quick World Utilities */}
              <section className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <button
                  type="button"
                  data-testid="pause-respawn-btn"
                  onClick={() => {
                    onRespawn();
                    onResume();
                  }}
                  className="inline-flex min-h-11 items-center justify-center gap-2 border border-white/15 bg-[#161f30] px-3 text-xs font-medium text-[#e7ecf4] hover:border-white/30 hover:bg-[#1f2c42]"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#d3b277]" aria-hidden="true" />
                  <span>Respawn Outside</span>
                </button>

                <button
                  type="button"
                  data-testid="pause-directory-btn"
                  onClick={onOpenDirectory}
                  className="inline-flex min-h-11 items-center justify-center gap-2 border border-white/15 bg-[#161f30] px-3 text-xs font-medium text-[#e7ecf4] hover:border-white/30 hover:bg-[#1f2c42]"
                >
                  <Compass className="h-3.5 w-3.5 text-[#d3b277]" aria-hidden="true" />
                  <span>Mall Directory</span>
                </button>

                <button
                  type="button"
                  data-testid="pause-blueprint-btn"
                  onClick={onOpenBlueprint}
                  className="inline-flex min-h-11 items-center justify-center gap-2 border border-white/15 bg-[#161f30] px-3 text-xs font-medium text-[#e7ecf4] hover:border-white/30 hover:bg-[#1f2c42]"
                >
                  <Layers className="h-3.5 w-3.5 text-[#d3b277]" aria-hidden="true" />
                  <span>Mall Blueprint</span>
                </button>
              </section>
            </>
          ) : null}

          {activeTab === 'controls' ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2.5 border border-white/10 bg-[#131a27] p-4">
                <p className="text-xs font-semibold tracking-wider text-[#d3b277] uppercase">
                  Desktop (PC)
                </p>
                <dl className="space-y-2 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#9fb0c9]">Walk / Strafe</dt>
                    <dd className="font-mono text-white">W A S D / Arrows</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#9fb0c9]">Run</dt>
                    <dd className="font-mono text-white">Hold Shift</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#9fb0c9]">Jump</dt>
                    <dd className="font-mono text-white">Space</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#9fb0c9]">Look Around</dt>
                    <dd className="font-mono text-white">Drag Mouse</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#9fb0c9]">Zoom (3rd-Person)</dt>
                    <dd className="font-mono text-white">Mouse Wheel</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#9fb0c9]">Cycle Camera</dt>
                    <dd className="font-mono text-white">V</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#9fb0c9]">Free Cam Up / Down</dt>
                    <dd className="font-mono text-white">E / Q</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#9fb0c9]">Pause Menu</dt>
                    <dd className="font-mono text-white">Esc</dd>
                  </div>
                </dl>
              </div>

              <div className="space-y-2.5 border border-white/10 bg-[#131a27] p-4">
                <p className="text-xs font-semibold tracking-wider text-[#d3b277] uppercase">
                  Android &amp; Touch
                </p>
                <dl className="space-y-2 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#9fb0c9]">Move</dt>
                    <dd className="font-mono text-white">Left Virtual Stick</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#9fb0c9]">Look / Orbit</dt>
                    <dd className="font-mono text-white">Right-Side Drag</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#9fb0c9]">Run Speed</dt>
                    <dd className="font-mono text-white">RUN Toggle Button</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#9fb0c9]">Jump</dt>
                    <dd className="font-mono text-white">JUMP Button</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#9fb0c9]">Camera Switch</dt>
                    <dd className="font-mono text-white">CAM Button</dd>
                  </div>
                </dl>
                <p className="pt-2 text-[11px] leading-relaxed text-[#8d9cb4]">
                  Multi-touch supported: move with the left joystick while steering the camera on
                  the right half of the screen.
                </p>
              </div>
            </div>
          ) : null}

          {activeTab === 'settings' ? (
            <div className="space-y-4">
              {/* Graphics Quality */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#d5deed]">Graphics Quality</p>
                <div className="grid grid-cols-3 gap-2">
                  {QUALITY_OPTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => updateSettings({ graphicsQuality: q })}
                      className={`min-h-10 border text-xs font-semibold uppercase ${
                        settings.graphicsQuality === q
                          ? 'border-[#3aa876] bg-[#183329] text-white'
                          : 'border-white/12 bg-[#141b29] text-[#a7b5cc]'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              {/* Render Distance & Render Scale */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#d5deed]">Render Distance</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {DISTANCE_OPTIONS.map((dist) => (
                      <button
                        key={dist}
                        type="button"
                        onClick={() => updateSettings({ renderDistance: dist })}
                        className={`min-h-10 border text-xs font-semibold uppercase ${
                          settings.renderDistance === dist
                            ? 'border-[#3aa876] bg-[#183329] text-white'
                            : 'border-white/12 bg-[#141b29] text-[#a7b5cc]'
                        }`}
                      >
                        {dist}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#d5deed]">Render Scale</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {SCALE_OPTIONS.map((scale) => (
                      <button
                        key={scale}
                        type="button"
                        onClick={() => updateSettings({ renderScale: scale })}
                        className={`min-h-10 border text-xs font-semibold ${
                          settings.renderScale === scale
                            ? 'border-[#3aa876] bg-[#183329] text-white'
                            : 'border-white/12 bg-[#141b29] text-[#a7b5cc]'
                        }`}
                      >
                        {Math.round(scale * 100)}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Sensitivity Sliders */}
              <div className="grid grid-cols-1 gap-4 border border-white/10 bg-[#131a27] p-4 sm:grid-cols-2">
                <label className="block space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#d5deed]">Mouse Look Sensitivity</span>
                    <span className="font-mono text-[#d3b277]">
                      {settings.mouseSensitivity.toFixed(1)}×
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2}
                    step={0.1}
                    value={settings.mouseSensitivity}
                    onChange={(event) =>
                      updateSettings({ mouseSensitivity: Number(event.target.value) })
                    }
                    className="w-full accent-[#2f8b63]"
                  />
                </label>

                <label className="block space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#d5deed]">Touch Look Sensitivity</span>
                    <span className="font-mono text-[#d3b277]">
                      {settings.touchSensitivity.toFixed(1)}×
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2}
                    step={0.1}
                    value={settings.touchSensitivity}
                    onChange={(event) =>
                      updateSettings({ touchSensitivity: Number(event.target.value) })
                    }
                    className="w-full accent-[#2f8b63]"
                  />
                </label>
              </div>

              {/* Touch Controls Explicit Toggle */}
              <div className="flex items-center justify-between gap-3 border border-white/10 bg-[#131a27] px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <Smartphone className="h-4 w-4 text-[#d3b277]" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-semibold text-white">On-Screen Touch Controls</p>
                    <p className="text-[11px] text-[#94a3bc]">
                      Virtual joystick, look pad, Run &amp; Jump buttons (auto-enabled on mobile)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="pause-toggle-touch-controls"
                  aria-pressed={touchControlsEnabled}
                  onClick={() => onToggleTouchControls(!touchControlsEnabled)}
                  className={`min-h-9 shrink-0 border px-3 text-xs font-semibold ${
                    touchControlsEnabled
                      ? 'border-[#3aa876] bg-[#256c4f] text-white'
                      : 'border-white/15 bg-[#1b2436] text-[#c3cee0]'
                  }`}
                >
                  {touchControlsEnabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            </div>
          ) : null}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#131926] px-5 py-3.5">
          <button
            type="button"
            data-testid="pause-return-launcher-btn"
            onClick={onReturnToLauncher}
            className="inline-flex min-h-11 items-center gap-2 border border-white/15 bg-[#192233] px-4 text-xs font-semibold text-[#e7ecf4] hover:border-white/30 hover:bg-[#233048]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Return to Launcher</span>
          </button>

          <button
            type="button"
            data-testid="pause-resume-btn"
            onClick={onResume}
            className="inline-flex min-h-11 items-center gap-2 bg-[#256c4f] px-6 text-xs font-semibold tracking-wide text-white hover:bg-[#2e8260]"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Resume World</span>
          </button>
        </div>
      </div>
    </div>
  );
}
