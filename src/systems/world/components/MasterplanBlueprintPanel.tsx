import { useState } from 'react';
import { Building2, Layers, X } from 'lucide-react';
import { REZVOK_MEGAMALL_MASTERPLAN } from '../masterplan/index.ts';

interface MasterplanBlueprintPanelProps {
  readonly onClose: () => void;
}

type BlueprintTab = 'floors' | 'zones';

/**
 * Architectural Masterplan Blueprint Modal (Phase R2).
 * Closed by default so the 3D World viewport remains clean and unobstructed.
 * Presents the real unified B1 + L1–L8 floor coordinate registry and 9 multi-floor
 * architectural districts with honest prototype vs. planned status labels.
 */
export function MasterplanBlueprintPanel({ onClose }: MasterplanBlueprintPanelProps) {
  const [activeTab, setActiveTab] = useState<BlueprintTab>('floors');
  const masterplan = REZVOK_MEGAMALL_MASTERPLAN;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="masterplan-blueprint-title"
      data-testid="masterplan-blueprint-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#06090f]/85 p-4"
    >
      <div className="flex max-h-[86vh] w-full max-w-4xl flex-col border border-white/15 bg-[#10151f] text-[#f4f6fa]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div>
            <p className="text-xs font-medium tracking-[0.14em] text-[#d4a14c] uppercase">
              PHASE R2 ARCHITECTURAL MASTERPLAN · PROVISIONAL DEFAULTS
            </p>
            <h2
              id="masterplan-blueprint-title"
              className="mt-1 font-display text-lg font-semibold text-white"
            >
              Rezvok Mega Mall — B1 + L1–L8 Spatial Blueprint
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close mall blueprint"
            className="inline-flex h-10 w-10 items-center justify-center border border-white/15 bg-[#161d2b] text-[#e7ecf4] transition-colors hover:border-white/30 hover:bg-[#1f283a]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Summary Strip & Tab Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0d111a] px-5 py-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-pressed={activeTab === 'floors'}
              onClick={() => setActiveTab('floors')}
              className={`inline-flex min-h-10 items-center gap-2 border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                activeTab === 'floors'
                  ? 'border-[#2f9e66] bg-[#162326] text-white'
                  : 'border-white/10 bg-[#141a26] text-[#9aa6bc] hover:text-white'
              }`}
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Floor Coordinate System ({masterplan.floors.length})</span>
            </button>
            <button
              type="button"
              aria-pressed={activeTab === 'zones'}
              onClick={() => setActiveTab('zones')}
              className={`inline-flex min-h-10 items-center gap-2 border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                activeTab === 'zones'
                  ? 'border-[#2f9e66] bg-[#162326] text-white'
                  : 'border-white/10 bg-[#141a26] text-[#9aa6bc] hover:text-white'
              }`}
            >
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Multi-Floor Districts ({masterplan.zones.length})</span>
            </button>
          </div>

          <p className="text-xs text-[#8d9ab2]">
            Footprint: {masterplan.dimensions.buildingWidthX}m × {masterplan.dimensions.buildingDepthZ}m ·{' '}
            {masterplan.chunks.length} streaming chunks (1 active prototype)
          </p>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {activeTab === 'floors' ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[#8d9ab2]">
                    <th className="py-2 pr-3 font-medium">Floor</th>
                    <th className="py-2 pr-3 font-medium">Elevation (Y)</th>
                    <th className="py-2 pr-3 font-medium">Height / Clear</th>
                    <th className="py-2 pr-3 font-medium">Usable Area</th>
                    <th className="py-2 pr-3 font-medium">Districts</th>
                    <th className="py-2 font-medium">3D Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {[...masterplan.floors].reverse().map((floor) => {
                    const isLegacyLobby = floor.id === 'L1';
                    const isPlannedL2 = floor.id === 'L2';
                    return (
                      <tr key={floor.id} className="align-top">
                        <td className="py-2.5 pr-3 font-mono font-semibold text-white">
                          {floor.id}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-[#c6d1e3]">
                          {floor.elevationY >= 0
                            ? `+${floor.elevationY.toFixed(1)}m`
                            : `${floor.elevationY.toFixed(1)}m`}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-[#9aa6bc]">
                          {floor.floorToFloorHeight.toFixed(1)}m / {floor.clearCeilingHeight.toFixed(2)}m
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-[#9aa6bc]">
                          {floor.usableAreaSqm.toLocaleString()} m²
                        </td>
                        <td className="py-2.5 pr-3 text-[#b4c0d4]">
                          {floor.zoneIds.length} zones · {floor.verticalCirculationIds.length} cores
                        </td>
                        <td className="py-2.5">
                          <span
                            className={`inline-block border px-2 py-0.5 text-[11px] font-medium ${
                              isLegacyLobby
                                ? 'border-[#2f9e66] bg-[#162326] text-[#8ee2b3]'
                                : 'border-white/15 bg-[#151b26] text-[#9aa6bc]'
                            }`}
                          >
                            {isLegacyLobby
                              ? 'Legacy Prototype Mounted'
                              : 'Planned (Phase R4)'}
                          </span>
                          {isLegacyLobby ? (
                            <p className="mt-1 text-[11px] text-[#8d9ab2]">
                              Includes Phase 2.2/2.3 lobby &amp; +4.8m gallery (Y = 0–9.6m)
                            </p>
                          ) : null}
                          {isPlannedL2 ? (
                            <p className="mt-1 text-[11px] text-[#8d9ab2]">
                              R2 datum +6.2m not yet built; legacy gallery stays at +4.8m inside L1 chunk
                            </p>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {masterplan.zones.map((zone) => (
                <div
                  key={zone.id}
                  className="border border-white/10 bg-[#141a26] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-[11px] text-[#8d9ab2]">{zone.code}</p>
                      <h3 className="mt-0.5 text-sm font-semibold text-white">{zone.name}</h3>
                    </div>
                    <span
                      className={`border px-2 py-0.5 text-[11px] font-medium ${
                        zone.accessClass === 'restricted-service'
                          ? 'border-[#d4a14c]/40 bg-[#231d14] text-[#e8c47a]'
                          : 'border-white/15 bg-[#0e131c] text-[#b4c0d4]'
                      }`}
                    >
                      {zone.accessClass === 'restricted-service' ? 'Restricted Service' : 'Public'}
                    </span>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-[#9aa6bc]">{zone.description}</p>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-[11px] text-[#8d9ab2]">
                    <span className="font-mono text-[#c6d1e3]">
                      Floors: {zone.floorIds.join(', ')}
                    </span>
                    <span>
                      {zone.implementationStatus === 'prototype-active'
                        ? 'Legacy Prototype Overlap'
                        : 'Planned Architecture'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Honest Provisional Footer */}
        <div className="border-t border-white/10 bg-[#0d111a] px-5 py-3 text-xs text-[#8d9ab2]">
          All dimensions, floor elevations, and area budgets are centrally configurable provisional
          engineering defaults pending project owner finalization. R2 planned L2 sits at +6.2m (not
          yet built); the preserved legacy Phase 2.2/2.3 lobby &amp; +4.8m gallery prototype renders
          inside chunk-l1-grand-arrival (Y = 0–9.6m). Full B1 + L1–L8 geometry is scheduled for
          Phases R3–R4.
        </div>
      </div>
    </div>
  );
}
