import type { LauncherCopy } from '../i18n.ts';
import type { WorldLaunchPhase } from '../store.ts';

interface WorldLoadingOverlayProps {
  readonly copy: LauncherCopy;
  readonly phase: WorldLaunchPhase;
  readonly error: string | null;
  readonly onCancel: () => void;
  readonly onRetry: () => void;
}

/**
 * Displays real module-loading and route-transition states while entering
 * Rezvok Mega Mall. Never fabricates fake progress percentages.
 */
export function WorldLoadingOverlay({
  copy,
  phase,
  error,
  onCancel,
  onRetry,
}: WorldLoadingOverlayProps) {
  if (phase === 'idle') {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="world-loading-title"
      data-testid="world-loading-overlay"
      data-launch-phase={phase}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090c12]/95 p-6"
    >
      <div className="w-full max-w-md border border-white/15 bg-[#121722] p-8">
        <p className="text-xs font-medium tracking-[0.14em] text-[#9aa6bc] uppercase">
          REZVOK · SINGLEPLAYER
        </p>
        <h2
          id="world-loading-title"
          className="mt-2 font-display text-2xl font-semibold text-[#f4f6fa]"
        >
          {copy.loadingModuleTitle}
        </h2>

        {phase === 'error' ? (
          <div className="mt-5">
            <p className="text-sm leading-relaxed text-[#f5a5b0]">
              {error ?? 'Unable to load the 3D world module. Check your connection and try again.'}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex min-h-11 items-center justify-center border-b-[3px] border-[#1d6b44] bg-[#2a8f5b] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#31a368]"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex min-h-11 items-center justify-center border border-white/15 bg-[#171e2c] px-5 py-2.5 text-sm font-medium text-[#e7ecf4] transition-colors hover:bg-[#1f2839]"
              >
                {copy.backToMenu}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-6">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="h-4 w-4 shrink-0 animate-spin border-2 border-white/25 border-t-[#3cb878]"
              />
              <p className="text-sm text-[#d3dce9]">
                {phase === 'loading-module'
                  ? copy.loadingModuleDetail
                  : copy.loadingEnteringDetail}
              </p>
            </div>

            <ol className="mt-6 space-y-2 border-t border-white/10 pt-5 text-xs text-[#9aa6bc]">
              <li className="flex items-center justify-between">
                <span>1. Load Babylon.js world bundle</span>
                <span className="font-mono text-[#e7ecf4]">
                  {phase === 'loading-module' ? 'In progress' : 'Loaded'}
                </span>
              </li>
              <li className="flex items-center justify-between">
                <span>2. Open Rezvok World viewport</span>
                <span className="font-mono text-[#e7ecf4]">
                  {phase === 'entering-world' ? 'Starting' : 'Waiting'}
                </span>
              </li>
            </ol>
          </div>
        )}
      </div>
    </div>
  );
}
