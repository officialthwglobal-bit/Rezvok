import { useEffect, useState } from 'react';
import { ArrowLeft, Layers, Maximize2, Minimize2, SlidersHorizontal } from 'lucide-react';
import { useRouter } from '@/router/RouterProvider.tsx';
import { LAUNCHER_COPY } from '@/systems/launcher/i18n.ts';
import { useLauncherStore } from '@/systems/launcher/store.ts';
import { MasterplanBlueprintPanel } from './components/MasterplanBlueprintPanel.tsx';
import { WorldCanvas } from './engine/WorldCanvas.tsx';

export function WorldEntryPage() {
  const { navigate } = useRouter();
  const settings = useLauncherStore((state) => state.settings);
  const profile = useLauncherStore((state) => state.profile);
  const setActiveSection = useLauncherStore((state) => state.setActiveSection);
  const copy = LAUNCHER_COPY[settings.language];

  const [fullscreenSupported, setFullscreenSupported] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [blueprintOpen, setBlueprintOpen] = useState(false);

  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }
    setFullscreenSupported(Boolean(document.fullscreenEnabled));
    const sync = () => setIsFullscreen(Boolean(document.fullscreenElement));
    sync();
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);

  const handleReturnToLauncher = (targetSection: 'home' | 'settings' = 'home') => {
    setActiveSection(targetSection);
    navigate('/');
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') {
        return;
      }
      if (blueprintOpen) {
        setBlueprintOpen(false);
        return;
      }
      if (!document.fullscreenElement) {
        setActiveSection('singleplayer');
        navigate('/');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [blueprintOpen, navigate, setActiveSection]);

  const toggleFullscreen = async () => {
    if (typeof document === 'undefined' || !document.fullscreenEnabled) {
      return;
    }
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Ignore browser-restricted fullscreen rejection gracefully
    }
  };

  return (
    <div
      data-testid="rezvok-world-page"
      data-ui-scale={settings.uiScale}
      data-reduced-motion={settings.motionPreference}
      className="flex min-h-screen flex-col bg-[#0b0e14] text-[#f4f6fa]"
    >
      {/* Compact World HUD Top Bar */}
      <header className="border-b border-white/10 bg-[#0f131c] px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => handleReturnToLauncher('home')}
              className="inline-flex min-h-11 shrink-0 items-center gap-2 border border-white/15 bg-[#161d2b] px-3.5 py-2 text-xs font-medium whitespace-nowrap text-[#e7ecf4] transition-colors hover:border-white/30 hover:bg-[#1f283a]"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{copy.returnToLauncher}</span>
            </button>

            <div className="min-w-0">
              <p className="font-display text-sm font-semibold tracking-[0.08em] text-white uppercase">
                Rezvok Mega Mall
              </p>
              <p className="truncate text-xs text-[#9aa6bc]">
                Singleplayer · {profile.displayName} (Guest)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setBlueprintOpen(true)}
              className="inline-flex min-h-11 items-center gap-2 border border-white/15 bg-[#161d2b] px-3.5 py-2 text-xs font-medium text-[#e7ecf4] transition-colors hover:border-white/30 hover:bg-[#1f283a]"
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mall Blueprint</span>
            </button>

            <button
              type="button"
              onClick={() => handleReturnToLauncher('settings')}
              className="inline-flex min-h-11 items-center gap-2 border border-white/15 bg-[#161d2b] px-3.5 py-2 text-xs font-medium text-[#e7ecf4] transition-colors hover:border-white/30 hover:bg-[#1f283a]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.navSettings}</span>
            </button>

            {fullscreenSupported ? (
              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                className="inline-flex min-h-11 items-center gap-2 border border-white/15 bg-[#161d2b] px-3.5 py-2 text-xs font-medium text-[#e7ecf4] transition-colors hover:border-white/30 hover:bg-[#1f283a]"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">
                  {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                </span>
              </button>
            ) : null}
          </div>
        </div>
      </header>

      {/* Live Babylon.js 3D Viewport */}
      <main id="main-content" className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 p-4 sm:p-6">
        <WorldCanvas />

        {/* Honest Environment Scope Footnote */}
        <div className="flex flex-col gap-2 border border-white/10 bg-[#101520] px-4 py-3 text-xs leading-relaxed text-[#9aa6bc] sm:flex-row sm:items-center sm:justify-between">
          <p>
            Masterplan foundation active (B1 + L1–L8 spatial registry &amp; streaming controller).
            Active 3D prototype chunk: Entrance, Main Lobby, provisional Upper Gallery, connected
            corridors, static escalators, and static elevator core. Full exterior &amp; eight-floor
            architecture scheduled for Phases R3–R4.
          </p>
          <p className="shrink-0 font-mono text-[#c6d1e3]">
            {settings.graphicsQuality.toUpperCase()} · {Math.round(settings.renderScale * 100)}% ·{' '}
            {settings.renderDistance.toUpperCase()}
          </p>
        </div>
      </main>

      {blueprintOpen ? (
        <MasterplanBlueprintPanel onClose={() => setBlueprintOpen(false)} />
      ) : null}
    </div>
  );
}

export default WorldEntryPage;
