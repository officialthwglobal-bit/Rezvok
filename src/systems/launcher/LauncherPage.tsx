import { useCallback, useEffect, useState } from 'react';
import {
  Compass,
  Menu,
  Play,
  SlidersHorizontal,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useRouter } from '@/router/RouterProvider.tsx';
import { AccountPanel } from './components/AccountPanel.tsx';
import { MultiplayerPanel } from './components/MultiplayerPanel.tsx';
import { ProfilePanel } from './components/ProfilePanel.tsx';
import { SettingsPanel } from './components/SettingsPanel.tsx';
import { SingleplayerPanel } from './components/SingleplayerPanel.tsx';
import { WorldLoadingOverlay } from './components/WorldLoadingOverlay.tsx';
import { LAUNCHER_COPY } from './i18n.ts';
import { useLauncherStore } from './store.ts';
import { PRIMARY_SINGLEPLAYER_WORLD, type LauncherSection } from './types.ts';

const LAUNCHER_HERO_BACKDROP = '/src/assets/images/rezvok_mall_atrium_1796047395460.jpg';

/**
 * Public root Game Launcher for Rezvok Shopping Mall (Phase R1).
 * Modern Minecraft-inspired architectural launcher layout that stays lightweight
 * and lazy-loads the Babylon.js world only when the player enters Singleplayer.
 */
export function LauncherPage() {
  const { navigate } = useRouter();
  const activeSection = useLauncherStore((state) => state.activeSection);
  const selectedWorldId = useLauncherStore((state) => state.selectedWorldId);
  const launchPhase = useLauncherStore((state) => state.launchPhase);
  const launchError = useLauncherStore((state) => state.launchError);
  const settings = useLauncherStore((state) => state.settings);
  const profile = useLauncherStore((state) => state.profile);
  const profileSavedNotice = useLauncherStore((state) => state.profileSavedNotice);

  const setActiveSection = useLauncherStore((state) => state.setActiveSection);
  const selectWorld = useLauncherStore((state) => state.selectWorld);
  const setLaunchState = useLauncherStore((state) => state.setLaunchState);
  const updateSettings = useLauncherStore((state) => state.updateSettings);
  const resetSettings = useLauncherStore((state) => state.resetSettings);
  const updateProfile = useLauncherStore((state) => state.updateProfile);
  const applyPreset = useLauncherStore((state) => state.applyPreset);
  const saveProfile = useLauncherStore((state) => state.saveProfile);
  const resetProfile = useLauncherStore((state) => state.resetProfile);

  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const copy = LAUNCHER_COPY[settings.language];
  const mainWorld = PRIMARY_SINGLEPLAYER_WORLD;

  const handleEnterWorld = useCallback(async () => {
    if (useLauncherStore.getState().launchPhase === 'loading-module') {
      return;
    }

    setLaunchState('loading-module', null);
    try {
      // Genuine measurable work: load the code-split Babylon.js World route bundle
      await import('@/systems/world/WorldEntryPage.tsx');
      setLaunchState('entering-world', null);
      navigate('/world');
      setLaunchState('idle', null);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to load the Rezvok World 3D module. Please retry.';
      setLaunchState('error', message);
    }
  }, [navigate, setLaunchState]);

  // Support ?autostart=1 directly into Rezvok World for deterministic test entry
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      void handleEnterWorld();
    }
  }, [handleEnterWorld]);

  // Escape navigates cleanly back to the Launcher home view from any sub-panel
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') {
        return;
      }
      if (mobileNavOpen) {
        setMobileNavOpen(false);
        return;
      }
      if (launchPhase === 'error') {
        setLaunchState('idle', null);
        return;
      }
      if (activeSection !== 'home') {
        setActiveSection('home');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeSection, launchPhase, mobileNavOpen, setActiveSection, setLaunchState]);

  const handleSelectSection = (section: LauncherSection) => {
    setActiveSection(section);
    setMobileNavOpen(false);
  };

  const navItems: ReadonlyArray<{
    readonly id: Exclude<LauncherSection, 'home'>;
    readonly label: string;
    readonly icon: typeof Compass;
    readonly meta?: string;
  }> = [
    { id: 'singleplayer', label: copy.navSingleplayer, icon: Compass, meta: '1 World' },
    { id: 'multiplayer', label: copy.navMultiplayer, icon: Users, meta: 'Soon' },
    { id: 'profile', label: copy.navProfile, icon: User },
    { id: 'settings', label: copy.navSettings, icon: SlidersHorizontal },
    { id: 'account', label: copy.navAccount, icon: UserCheck },
  ];

  return (
    <div
      data-testid="rezvok-game-launcher"
      data-launcher-section={activeSection}
      data-ui-scale={settings.uiScale}
      data-reduced-motion={settings.motionPreference}
      className="relative flex min-h-screen w-full flex-col overflow-x-clip bg-[#0b0e14] text-[#f4f6fa] lg:h-screen lg:flex-row lg:overflow-hidden"
    >
      {/* Mobile Top Header */}
      <header className="flex items-center justify-between border-b border-white/10 bg-[#0f131c] px-4 py-3 lg:hidden">
        <button
          type="button"
          onClick={() => handleSelectSection('home')}
          className="text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3cb878]"
        >
          <span className="block font-display text-lg font-bold tracking-[0.16em] text-white uppercase">
            REZVOK
          </span>
        </button>

        <button
          type="button"
          aria-label={mobileNavOpen ? 'Close launcher menu' : 'Open launcher menu'}
          aria-expanded={mobileNavOpen}
          onClick={() => setMobileNavOpen((open) => !open)}
          className="inline-flex h-11 w-11 items-center justify-center border border-white/15 bg-[#161c28] text-white"
        >
          {mobileNavOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </header>

      {/* Mobile Collapsible Drawer */}
      {mobileNavOpen ? (
        <nav
          aria-label="Mobile launcher menu"
          className="border-b border-white/10 bg-[#101520] px-4 py-3 lg:hidden"
        >
          <div className="flex flex-col gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => handleSelectSection(item.id)}
                  className={`flex min-h-11 w-full items-center justify-between border px-4 py-2.5 text-left text-sm font-medium transition-colors ${
                    active
                      ? 'border-[#2f9e66] bg-[#162326] text-white'
                      : 'border-white/10 bg-[#141a26] text-[#c7d1e3] hover:border-white/25 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                  {item.meta ? (
                    <span className="text-xs text-[#8a97ae]">{item.meta}</span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </nav>
      ) : null}

      {/* Desktop Left Architectural Launcher Rail */}
      <aside className="hidden w-72 shrink-0 flex-col justify-between border-r border-white/10 bg-[#0f131c] lg:flex">
        <div>
          {/* Official REZVOK Brand Plaque */}
          <div className="border-b border-white/10 px-6 py-7">
            <button
              type="button"
              onClick={() => handleSelectSection('home')}
              className="group block text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3cb878]"
            >
              <span className="block font-display text-2xl font-bold tracking-[0.18em] text-white uppercase">
                REZVOK
              </span>
              <span className="mt-1 block text-xs tracking-[0.12em] text-[#8d9ab2] uppercase">
                {copy.brandSubtitle}
              </span>
            </button>
          </div>

          {/* Primary Launcher Navigation */}
          <nav aria-label="Game launcher navigation" className="p-4">
            <div className="flex flex-col gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => handleSelectSection(item.id)}
                    className={`flex min-h-12 w-full items-center justify-between border px-4 py-3 text-left text-sm font-medium transition-colors ${
                      active
                        ? 'border-[#2f9e66] bg-[#162326] text-white'
                        : 'border-white/10 bg-[#141a26] text-[#c7d1e3] hover:border-white/25 hover:bg-[#1a2232] hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-3 whitespace-nowrap">
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    {item.meta ? (
                      <span className="text-xs text-[#8a97ae] whitespace-nowrap">{item.meta}</span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </nav>
        </div>

        {/* Quiet Local Guest Identity Footer (Zero fake online dots or admin controls) */}
        <div className="border-t border-white/10 px-6 py-5">
          <p className="text-xs font-medium text-[#e7ecf4]">{profile.displayName}</p>
          <p className="mt-1 text-xs text-[#8390a8]">{copy.guestModeLabel}</p>
        </div>
      </aside>

      {/* Main Focal Stage */}
      <main id="main-content" className="relative flex flex-1 flex-col overflow-x-hidden lg:overflow-y-auto">
        {/* Atmospheric Architectural Atrium Backdrop */}
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 lg:absolute">
          <img
            src={LAUNCHER_HERO_BACKDROP}
            alt=""
            width={1376}
            height={768}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0b0e14] via-[#0b0e14]/82 to-[#0b0e14]/35" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b0e14] via-transparent to-[#0b0e14]/60" />
        </div>

        {/* Active Stage Content */}
        <div className="relative z-10 flex flex-1 flex-col justify-between p-5 sm:p-7 lg:px-10 lg:py-8">
          {activeSection === 'home' ? (
            <div className="flex flex-1 flex-col justify-between gap-10">
              {/* Top Quiet Context Line */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9aa6bc]">
                <span>rezvok.com · Interactive 3D Mega Mall</span>
                <span>{profile.displayName} · Guest</span>
              </div>

              {/* Center-Left Focal Lockup */}
              <div className="max-w-xl py-4 sm:py-8">
                <p className="text-xs font-medium tracking-[0.16em] text-[#d4a14c] uppercase">
                  REZVOK WORLD LAUNCHER
                </p>

                <h1 className="mt-3 font-display text-[clamp(2.35rem,4.5vw,3.85rem)] font-bold leading-[1.06] tracking-tight text-white [text-wrap:balance]">
                  {copy.homeHeadline}
                </h1>

                <p className="mt-5 text-base leading-relaxed text-[#c6d1e3]">
                  {copy.homeDescription}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    data-start="true"
                    onClick={() => handleSelectSection('singleplayer')}
                    className="inline-flex min-h-12 items-center justify-center gap-2.5 border-b-[3px] border-[#1d6b44] bg-[#2a8f5b] px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#31a368] active:translate-y-[1px]"
                  >
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    <span>{copy.playSingleplayer}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectSection('profile')}
                    className="inline-flex min-h-12 items-center justify-center border border-white/20 bg-[#141a26]/90 px-5 py-3 text-sm font-medium text-[#e7ecf4] transition-colors hover:border-white/35 hover:bg-[#1b2333]"
                  >
                    {copy.navProfile}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectSection('settings')}
                    className="inline-flex min-h-12 items-center justify-center border border-white/15 bg-[#121722]/85 px-5 py-3 text-sm font-medium text-[#c6d1e3] transition-colors hover:border-white/30 hover:text-white"
                  >
                    {copy.navSettings}
                  </button>
                </div>

                {/* Mobile quick access to Multiplayer & Account directly on Home */}
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#9aa6bc] lg:hidden">
                  <button
                    type="button"
                    onClick={() => handleSelectSection('multiplayer')}
                    className="min-h-10 py-1 underline decoration-white/25 underline-offset-4 hover:text-white"
                  >
                    {copy.navMultiplayer} (Coming Soon)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectSection('account')}
                    className="min-h-10 py-1 underline decoration-white/25 underline-offset-4 hover:text-white"
                  >
                    {copy.navAccount}
                  </button>
                </div>
              </div>

              {/* Bottom Honest World Availability Bar */}
              <div className="flex flex-col gap-3 border-t border-white/10 pt-5 text-xs text-[#9aa6bc] sm:flex-row sm:items-center sm:justify-between">
                <p>{copy.homeGuestHint}</p>
                <p className="text-[#c6d1e3]">
                  World: {mainWorld.name} · {mainWorld.engineLabel}
                </p>
              </div>
            </div>
          ) : null}

          {activeSection === 'singleplayer' ? (
            <SingleplayerPanel
              copy={copy}
              selectedWorldId={selectedWorldId}
              onSelectWorld={selectWorld}
              onEnterWorld={() => void handleEnterWorld()}
              onBack={() => handleSelectSection('home')}
              isLaunching={launchPhase === 'loading-module' || launchPhase === 'entering-world'}
            />
          ) : null}

          {activeSection === 'multiplayer' ? (
            <MultiplayerPanel
              copy={copy}
              onBack={() => handleSelectSection('home')}
              onOpenSingleplayer={() => handleSelectSection('singleplayer')}
            />
          ) : null}

          {activeSection === 'profile' ? (
            <ProfilePanel
              copy={copy}
              profile={profile}
              savedNotice={profileSavedNotice}
              onApplyPreset={applyPreset}
              onUpdateProfile={updateProfile}
              onSaveProfile={() => {
                saveProfile();
              }}
              onResetProfile={resetProfile}
              onBack={() => handleSelectSection('home')}
            />
          ) : null}

          {activeSection === 'settings' ? (
            <SettingsPanel
              copy={copy}
              settings={settings}
              onUpdateSettings={updateSettings}
              onResetSettings={resetSettings}
              onBack={() => handleSelectSection('home')}
            />
          ) : null}

          {activeSection === 'account' ? (
            <AccountPanel
              copy={copy}
              guestDisplayName={profile.displayName}
              onContinueAsGuest={() => handleSelectSection('singleplayer')}
              onBack={() => handleSelectSection('home')}
            />
          ) : null}
        </div>
      </main>

      <WorldLoadingOverlay
        copy={copy}
        phase={launchPhase}
        error={launchError}
        onCancel={() => setLaunchState('idle', null)}
        onRetry={() => void handleEnterWorld()}
      />
    </div>
  );
}
