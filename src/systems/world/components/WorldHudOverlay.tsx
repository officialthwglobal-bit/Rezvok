import { ArrowDown, ArrowUp, Compass, Eye, MapPin, Menu, User, Video } from 'lucide-react';
import type { FloorId } from '../../../../shared/domain/worldMasterplan.ts';
import type { CameraMode, WorldGameplayHudSnapshot } from '../gameplay/index.ts';

interface WorldHudOverlayProps {
  readonly snapshot: WorldGameplayHudSnapshot;
  readonly isTouchMode: boolean;
  readonly isPaused: boolean;
  readonly onSelectCameraMode: (mode: CameraMode) => void;
  readonly onCallElevator: (shaftId: string, floorId?: FloorId) => void;
  readonly onSelectElevatorFloor: (shaftId: string, floorId: FloorId) => void;
  readonly onOpenDirectory: () => void;
  readonly onOpenPauseMenu: () => void;
}

const ELEVATOR_FLOOR_BUTTONS: readonly FloorId[] = [
  'B1',
  'L1',
  'L2',
  'L3',
  'L4',
  'L5',
  'L6',
  'L7',
  'L8',
];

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
  onCallElevator,
  onSelectElevatorFloor,
  onOpenDirectory,
  onOpenPauseMenu,
}: WorldHudOverlayProps) {
  const elev = snapshot.elevator;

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
          <span
            data-testid="hud-floor-code"
            className="inline-flex h-7 min-w-7 items-center justify-center bg-[#256c4f] px-1.5 font-mono text-xs font-bold text-white"
          >
            {snapshot.location.floorId}
          </span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-xs font-semibold tracking-wide text-white sm:text-sm">
              {snapshot.location.areaName}
            </p>
            <p className="flex items-center gap-1.5 truncate text-[11px] text-[#9fb0c9]">
              <MapPin className="h-3 w-3 shrink-0 text-[#d3b277]" aria-hidden="true" />
              <span className="truncate">
                {snapshot.activeEscalatorDirection
                  ? `Riding Escalator ${snapshot.activeEscalatorDirection === 'up' ? 'Up' : 'Down'}`
                  : snapshot.onStaircase
                    ? 'East Atrium Staircase'
                    : `${snapshot.location.isInsideMall ? 'Interior' : 'Exterior'} · ${snapshot.location.nearestPoiName} (${snapshot.location.nearestPoiDistanceMeters}m)`}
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

      {/* Bottom Interactive Region: Contextual Elevator Controls + Minimal Desktop Hint */}
      <div className="flex flex-col items-center gap-2">
        {/* Exterior Elevator Call Prompt */}
        {!isPaused && elev?.kind === 'call-outside' && elev.shaftId ? (
          <div
            data-testid="hud-elevator-call-prompt"
            className="pointer-events-auto flex items-center gap-3 border border-[#d3b277]/60 bg-[#0d121c]/94 px-3.5 py-2 text-[#f4f6fa] shadow-lg"
          >
            <div className="leading-tight">
              <p className="text-xs font-semibold text-white">{elev.shaftLabel}</p>
              <p className="text-[11px] text-[#9fb0c9]">
                Cabin at <span className="font-mono font-bold text-[#7ee2b4]">{elev.currentFloorId}</span> ·{' '}
                {elev.phase === 'doors-open'
                  ? 'Doors Open — Walk In'
                  : elev.phase === 'moving'
                    ? `En route to ${elev.targetFloorId}`
                    : 'Press E or Tap Call'}
              </p>
            </div>
            <button
              type="button"
              data-testid="hud-call-elevator-btn"
              onClick={() => onCallElevator(elev.shaftId!, elev.playerFloorId ?? undefined)}
              className="inline-flex min-h-10 items-center gap-1.5 border border-[#6ed5a7]/70 bg-[#256c4f] px-3.5 text-xs font-bold tracking-wide text-white hover:bg-[#2d8360]"
            >
              <span>[E] Call Lift</span>
            </button>
          </div>
        ) : null}

        {/* Inside Elevator Cabin Floor Selector (B1–L8) */}
        {!isPaused && elev?.kind === 'inside-cabin' && elev.shaftId ? (
          <div
            data-testid="hud-elevator-cabin-panel"
            className="pointer-events-auto border border-[#d3b277]/65 bg-[#0d121c]/95 px-3.5 py-2.5 text-[#f4f6fa] shadow-xl"
          >
            <div className="mb-2 flex items-center justify-between gap-4">
              <span className="text-xs font-semibold text-white">{elev.shaftLabel}</span>
              <span
                data-testid="hud-elevator-status"
                className="font-mono text-[11px] font-bold text-[#7ee2b4]"
              >
                {elev.phase === 'moving'
                  ? `Moving ${elev.currentFloorId} → ${elev.targetFloorId}`
                  : elev.phase === 'doors-open'
                    ? `Floor ${elev.currentFloorId} · Doors Open`
                    : `Floor ${elev.currentFloorId} · Select Destination`}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {ELEVATOR_FLOOR_BUTTONS.map((fId) => {
                const isCurrent = elev.currentFloorId === fId;
                const isTarget = elev.targetFloorId === fId && elev.phase !== 'idle';
                return (
                  <button
                    key={fId}
                    type="button"
                    data-testid={`elevator-floor-btn-${fId}`}
                    aria-label={`Go to floor ${fId}`}
                    onClick={() => onSelectElevatorFloor(elev.shaftId!, fId)}
                    className={`inline-flex h-10 min-w-10 items-center justify-center border px-2 font-mono text-xs font-bold transition-colors ${
                      isCurrent
                        ? 'border-[#7ee2b4] bg-[#256c4f] text-white'
                        : isTarget
                          ? 'border-[#d3b277] bg-[#3b301c] text-[#f3d494]'
                          : 'border-white/15 bg-[#172030] text-[#d6dfec] hover:border-white/40 hover:bg-[#223047]'
                    }`}
                  >
                    {fId}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Subtle Escalator Active Riding Pill */}
        {!isPaused && snapshot.activeEscalatorDirection ? (
          <div
            data-testid="hud-escalator-indicator"
            className="flex items-center gap-1.5 border border-[#6ed5a7]/50 bg-[#0d121c]/90 px-3 py-1 text-[11px] font-semibold text-[#8be4b8]"
          >
            {snapshot.activeEscalatorDirection === 'up' ? (
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              Escalator {snapshot.activeEscalatorDirection === 'up' ? 'Ascending' : 'Descending'}
            </span>
          </div>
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
                  WASD Move · Shift Run · Space Jump · E Call Elevator · Drag Look · V Camera · Esc
                  Menu
                </span>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

