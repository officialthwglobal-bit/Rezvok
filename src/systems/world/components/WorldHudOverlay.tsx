import { Compass, Eye, MapPin, Menu, User, Video } from 'lucide-react';
import type { CameraMode, WorldGameplayHudSnapshot } from '../gameplay/index.ts';

interface WorldHudOverlayProps {
  readonly snapshot: WorldGameplayHudSnapshot;
  readonly isTouchMode: boolean;
  readonly isPaused: boolean;
  readonly onSelectCameraMode: (mode: CameraMode) => void;
  readonly onOpenDirectory: () => void;
  readonly onOpenPauseMenu: () => void;
}

const CAMERA_MODES: readonly {
  readonly id: CameraMode;
  readonly label: string;
  readonly shortLabel: string;
  readonly icon: typeof User;
}[] = [
  { id: 'third-person', label: 'Third-Person Camera', shortLabel: '3rd', icon: User },
  { id: 'first-person', label: 'First-Person Camera', shortLabel: '1st', icon: Eye },
  { id: 'free', label: 'Free Inspection Camera', shortLabel: 'Free', icon: Video },
];

/**
 * Minimal, non-intrusive Game Shell HUD overlaid cleanly over the live Babylon.js
 * viewport. Uses solid/translucent high-contrast plates (zero backdrop-blur) and
 * keeps the 3D world dominating the viewport.
 */
export function WorldHudOverlay({
  snapshot,
  isTouchMode,
  isPaused,
  onSelectCameraMode,
  onOpenDirectory,
  onOpenPauseMenu,
}: WorldHudOverlayProps) {
  return (
    <div
      data-testid="world-hud-overlay"
      className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-3 sm:p-4"
      style={{
        paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
        paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
        paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
      }}
    >
      {/* Top Row: Compact Location Readout (left) + Camera & Menu Controls (right) */}
      <div className="flex items-start justify-between gap-2">
        {/* Compact Spatial Location Plate */}
        <div
          data-testid="hud-location-badge"
          className="pointer-events-auto flex items-center gap-2.5 border border-white/15 bg-[#0d121c]/90 px-3 py-2 text-[#f4f6fa]"
        >
          <span className="inline-flex h-7 min-w-7 items-center justify-center bg-[#256c4f] px-1.5 font-mono text-xs font-bold text-white">
            {snapshot.location.floorId}
          </span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-xs font-semibold tracking-wide text-white sm:text-sm">
              {snapshot.location.areaName}
            </p>
            <p className="flex items-center gap-1.5 truncate text-[11px] text-[#9fb0c9]">
              <MapPin className="h-3 w-3 shrink-0 text-[#d3b277]" aria-hidden="true" />
              <span className="truncate">
                {snapshot.location.isInsideMall ? 'Interior' : 'Exterior'} ·{' '}
                {snapshot.location.nearestPoiName} ({snapshot.location.nearestPoiDistanceMeters}m)
              </span>
            </p>
          </div>
        </div>

        {/* Right Controls: Live Camera Mode Switcher + Mall Directory + Pause */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <div
            role="group"
            aria-label="Camera mode"
            className="hidden items-center border border-white/15 bg-[#0d121c]/90 p-0.5 sm:flex"
          >
            {CAMERA_MODES.map((item) => {
              const Icon = item.icon;
              const active = snapshot.cameraMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`hud-camera-${item.id}`}
                  aria-label={item.label}
                  aria-pressed={active}
                  onClick={() => onSelectCameraMode(item.id)}
                  className={`inline-flex min-h-9 items-center gap-1.5 px-2.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#256c4f] text-white'
                      : 'text-[#b7c4d8] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{item.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            data-testid="hud-directory-btn"
            aria-label="Open Mall Directory"
            onClick={onOpenDirectory}
            className="inline-flex min-h-10 items-center gap-1.5 border border-white/15 bg-[#0d121c]/90 px-3 text-xs font-medium text-[#e7ecf4] transition-colors hover:border-white/30 hover:bg-[#1a2233]"
          >
            <Compass className="h-3.5 w-3.5 shrink-0 text-[#d3b277]" aria-hidden="true" />
            <span className="hidden md:inline">Directory</span>
          </button>

          <button
            type="button"
            data-testid="hud-pause-btn"
            aria-label="Open Pause Menu"
            onClick={onOpenPauseMenu}
            className="inline-flex min-h-10 items-center gap-1.5 border border-white/15 bg-[#0d121c]/90 px-3 text-xs font-medium text-[#e7ecf4] transition-colors hover:border-white/30 hover:bg-[#1a2233]"
          >
            <Menu className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Menu</span>
          </button>
        </div>
      </div>

      {/* Subtle First-Person Center Reticle */}
      {snapshot.cameraMode === 'first-person' && !isPaused ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed top-1/2 left-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 border border-black/60 bg-white/90"
        />
      ) : null}

      {/* Minimal Desktop Control Strip (hidden when touch controls or pause modal active) */}
      {!isTouchMode && !isPaused ? (
        <div className="hidden justify-center sm:flex">
          <div className="border border-white/12 bg-[#0d121c]/82 px-3.5 py-1.5 text-[11px] font-medium text-[#b5c2d6]">
            {snapshot.cameraMode === 'free' ? (
              <span>
                Free Camera · WASD Fly · E / Q Up &amp; Down · Shift Fast · Drag Look · V Switch
                Camera · Esc Menu
              </span>
            ) : (
              <span>
                WASD Move · Shift Run · Space Jump · Drag Look · Scroll Zoom · V Camera · Esc Menu
              </span>
            )}
          </div>
        </div>
      ) : (
        <div />
      )}
    </div>
  );
}
