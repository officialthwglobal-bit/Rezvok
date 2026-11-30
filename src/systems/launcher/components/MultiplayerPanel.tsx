import { ArrowLeft, Users } from 'lucide-react';
import type { LauncherCopy } from '../i18n.ts';

interface MultiplayerPanelProps {
  readonly copy: LauncherCopy;
  readonly onBack: () => void;
  readonly onOpenSingleplayer: () => void;
}

/**
 * Honest Multiplayer status view. Displays zero fake player counts,
 * server lists, online indicators, or simulated instances.
 */
export function MultiplayerPanel({
  copy,
  onBack,
  onOpenSingleplayer,
}: MultiplayerPanelProps) {
  return (
    <section aria-labelledby="multiplayer-heading" className="flex h-full flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5">
        <div>
          <h1
            id="multiplayer-heading"
            className="font-display text-2xl font-semibold tracking-tight text-[#f4f6fa] sm:text-3xl"
          >
            {copy.multiplayerTitle}
          </h1>
          <p className="mt-1.5 text-sm text-[#9aa6bc]">
            Server-authoritative Mega Mall instances · Future release
          </p>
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

      <div className="max-w-2xl border border-white/10 bg-[#121722] p-6 sm:p-8">
        <div className="flex items-center gap-3 text-[#d4a14c]">
          <Users className="h-5 w-5" aria-hidden="true" />
          <h2 className="font-display text-xl font-semibold text-[#f4f6fa]">
            {copy.multiplayerComingSoon}
          </h2>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#c6d1e3]">{copy.multiplayerSummary}</p>
        <p className="mt-3 text-sm leading-relaxed text-[#9aa6bc]">
          {copy.multiplayerInstancesNote}
        </p>

        <dl className="mt-6 grid gap-4 border-t border-white/10 pt-5 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-[#8390a8]">Current Status</dt>
            <dd className="mt-1 font-medium text-[#e7ecf4]">Unavailable (Not yet provisioned)</dd>
          </div>
          <div>
            <dt className="text-xs text-[#8390a8]">Planned Topology</dt>
            <dd className="mt-1 font-medium text-[#e7ecf4]">
              Multiple instances of Rezvok Mega Mall
            </dd>
          </div>
        </dl>

        <div className="mt-7">
          <button
            type="button"
            onClick={onOpenSingleplayer}
            className="inline-flex min-h-11 items-center justify-center border-b-[3px] border-[#1d6b44] bg-[#2a8f5b] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#31a368]"
          >
            {copy.playSingleplayer}
          </button>
        </div>
      </div>
    </section>
  );
}
