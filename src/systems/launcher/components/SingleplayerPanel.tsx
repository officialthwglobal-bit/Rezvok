import { ArrowLeft, Play } from 'lucide-react';
import type { LauncherCopy } from '../i18n.ts';
import {
  PRIMARY_SINGLEPLAYER_WORLD,
  SINGLEPLAYER_WORLD_CATALOG,
  type SingleplayerWorldDefinition,
} from '../types.ts';

interface SingleplayerPanelProps {
  readonly copy: LauncherCopy;
  readonly selectedWorldId: SingleplayerWorldDefinition['id'];
  readonly onSelectWorld: (worldId: SingleplayerWorldDefinition['id']) => void;
  readonly onEnterWorld: () => void;
  readonly onBack: () => void;
  readonly isLaunching: boolean;
}

export function SingleplayerPanel({
  copy,
  selectedWorldId,
  onSelectWorld,
  onEnterWorld,
  onBack,
  isLaunching,
}: SingleplayerPanelProps) {
  const activeWorld =
    SINGLEPLAYER_WORLD_CATALOG.find((item) => item.id === selectedWorldId) ??
    PRIMARY_SINGLEPLAYER_WORLD;

  return (
    <section
      aria-labelledby="singleplayer-heading"
      className="flex h-full flex-col justify-between gap-6"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5">
          <div>
            <h1
              id="singleplayer-heading"
              className="font-display text-2xl font-semibold tracking-tight text-[#f4f6fa] sm:text-3xl"
            >
              {copy.singleplayerTitle}
            </h1>
            <p className="mt-1.5 text-sm text-[#9aa6bc]">{copy.singleplayerSubtitle}</p>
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

        {/* Single Genuine World Selection List */}
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            {SINGLEPLAYER_WORLD_CATALOG.map((world) => {
              const isSelected = world.id === selectedWorldId;
              return (
                <button
                  key={world.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectWorld(world.id)}
                  className={`group block w-full overflow-hidden border text-left transition-colors ${
                    isSelected
                      ? 'border-[#2f9e66] bg-[#141c28]'
                      : 'border-white/10 bg-[#121722] hover:border-white/25'
                  }`}
                >
                  <div className="relative aspect-video w-full overflow-hidden bg-[#0c1018]">
                    <img
                      src={world.previewImage}
                      alt="Architectural view of Rezvok Mega Mall grand atrium"
                      width={1376}
                      height={768}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#0d111a] via-[#0d111a]/25 to-transparent"
                    />
                    <div className="absolute right-4 bottom-4 left-4 flex items-end justify-between gap-4">
                      <div>
                        <p className="text-xs font-medium text-[#c5d0e3]">
                          Singleplayer · {world.accessMode}
                        </p>
                        <h2 className="mt-1 font-display text-xl font-semibold text-white sm:text-2xl">
                          {world.name}
                        </h2>
                      </div>
                      <span className="text-xs font-medium text-[#8ee2b3]">
                        {isSelected ? 'Selected' : 'Select'}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Honest Real World Metadata */}
          <div className="flex flex-col justify-between border border-white/10 bg-[#121722] p-6 lg:col-span-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#f4f6fa]">
                {activeWorld.name}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#9aa6bc]">
                {activeWorld.architecturalScopeNotice}
              </p>

              <dl className="mt-6 space-y-4 border-t border-white/10 pt-5 text-sm">
                <div>
                  <dt className="text-xs text-[#8390a8]">{copy.worldAccessLabel}</dt>
                  <dd className="mt-1 font-medium text-[#e7ecf4]">
                    {activeWorld.accessMode} (No sign-in required)
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#8390a8]">{copy.worldEngineLabel}</dt>
                  <dd className="mt-1 font-medium text-[#e7ecf4]">{activeWorld.engineLabel}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#8390a8]">{copy.worldEnvironmentLabel}</dt>
                  <dd className="mt-1 leading-relaxed text-[#d3dce9]">
                    {activeWorld.activeEnvironmentSummary}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 border-t border-white/10 pt-5">
              <button
                type="button"
                data-testid="enter-world-button"
                disabled={isLaunching}
                onClick={onEnterWorld}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2.5 border-b-[3px] border-[#1d6b44] bg-[#2a8f5b] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#31a368] active:translate-y-[1px] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>{copy.enterWorld}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
