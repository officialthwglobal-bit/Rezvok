import { Compass, MapPin, X } from 'lucide-react';
import {
  buildMegaMallFloorDirectory,
  REZVOK_MEGAMALL_R4_POIS,
  type PointOfInterestStatus,
  type WorldGameplayHudSnapshot,
} from '../gameplay/index.ts';

interface MallNavigationPanelProps {
  readonly snapshot: WorldGameplayHudSnapshot;
  readonly onClose: () => void;
}

const FLOOR_DIRECTORY = buildMegaMallFloorDirectory();

function statusBadge(status: PointOfInterestStatus): { label: string; className: string } {
  switch (status) {
    case 'accessible':
      return {
        label: 'Walkable Now',
        className: 'border-[#3aa876]/50 bg-[#16362a] text-[#8be4b8]',
      };
    case 'static-non-operational':
      return {
        label: 'Static (Non-Operational)',
        className: 'border-[#d3b277]/45 bg-[#2e2517] text-[#e5c78f]',
      };
    case 'planned-phase-r4':
      return {
        label: 'Planned',
        className: 'border-white/15 bg-[#1a2232] text-[#9eb0c9]',
      };
  }
}

export function MallNavigationPanel({ snapshot, onClose }: MallNavigationPanelProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Rezvok Mall Directory and Wayfinding"
      data-testid="mall-navigation-panel"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden border border-white/15 bg-[#0f141f] text-[#f4f6fa] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#131926] px-5 py-4">
          <div className="flex items-center gap-3">
            <Compass className="h-5 w-5 text-[#d3b277]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Rezvok Mall Directory &amp; Floor Wayfinding
              </h2>
              <p className="text-xs text-[#9fb0c9]">
                Current Location: {snapshot.location.floorId} · {snapshot.location.areaName} (
                {snapshot.location.isInsideMall ? 'Inside Mall' : 'Exterior Forecourt'})
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close Mall Directory"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center border border-white/15 bg-[#192233] text-[#d8e0ed] hover:bg-[#233048] hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Content */}
        <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 md:grid-cols-2">
          {/* Points of Interest with Real-Time Distance */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold tracking-wider text-[#d3b277] uppercase">
              Wayfinding Points of Interest
            </h3>
            <div className="space-y-2">
              {REZVOK_MEGAMALL_R4_POIS.map((poi) => {
                const dist = Math.hypot(
                  poi.position.x - snapshot.position.x,
                  poi.position.y - snapshot.position.y,
                  poi.position.z - snapshot.position.z,
                );
                const badge = statusBadge(poi.status);
                return (
                  <div
                    key={poi.id}
                    className="border border-white/10 bg-[#141b29] p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#d3b277]" aria-hidden="true" />
                        <p className="text-xs font-semibold text-white">{poi.name}</p>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] text-[#c5d1e3]">
                        {Math.round(dist)}m
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#94a3bc]">
                      {poi.description}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] text-[#8d9cb4]">
                        {poi.floorId}
                      </span>
                      <span
                        className={`border px-2 py-0.5 text-[10px] font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Multi-Floor Directory (B1–L8 Walkable Now) */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold tracking-wider text-[#d3b277] uppercase">
              Mega Mall Levels (B1 – L8)
            </h3>
            <div className="space-y-1.5">
              {FLOOR_DIRECTORY.map((floor) => {
                const isCurrent = floor.floorId === snapshot.location.floorId;
                return (
                  <div
                    key={floor.floorId}
                    className={`flex items-center justify-between gap-3 border px-3 py-2.5 ${
                      isCurrent
                        ? 'border-[#3aa876]/60 bg-[#162d25]'
                        : 'border-white/10 bg-[#141b29]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`inline-flex h-7 w-9 shrink-0 items-center justify-center font-mono text-xs font-bold ${
                          isCurrent ? 'bg-[#256c4f] text-white' : 'bg-[#1d2638] text-[#b4c2d8]'
                        }`}
                      >
                        {floor.floorId}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-white">
                          {floor.displayName}
                        </p>
                        <p className="truncate text-[11px] text-[#8be4b8]">
                          Walkable Now · {floor.accessRoutes}
                        </p>
                      </div>
                    </div>

                    <span className="shrink-0 font-mono text-[11px] text-[#8d9cb4]">
                      {floor.elevationY >= 0
                        ? `+${floor.elevationY.toFixed(1)}m`
                        : `${floor.elevationY.toFixed(1)}m`}
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="border border-white/10 bg-[#121824] p-3 text-[11px] leading-relaxed text-[#8d9cb4]">
              Provisional masterplan elevation datums (pending owner approval). Public areas across
              all 9 levels (B1–L8) are walkable via operational Elevators, Escalators, and the East
              Staircase. Back-of-House logistics corridors remain restricted, and merchant store
              interiors &amp; shopping commerce are planned for Phase R5+.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

