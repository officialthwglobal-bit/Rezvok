import { useCallback, useEffect, useState } from 'react';
import { useRouter } from '@/router/RouterProvider.tsx';
import { useLauncherStore } from '@/systems/launcher/store.ts';
import { MallNavigationPanel } from './components/MallNavigationPanel.tsx';
import { MasterplanBlueprintPanel } from './components/MasterplanBlueprintPanel.tsx';
import { TouchControlsOverlay } from './components/TouchControlsOverlay.tsx';
import { WorldHudOverlay } from './components/WorldHudOverlay.tsx';
import { WorldPauseMenu } from './components/WorldPauseMenu.tsx';
import type { WorldSceneHandle } from './engine/createScene.ts';
import { WorldCanvas } from './engine/WorldCanvas.tsx';
import type { FloorId } from '../../../shared/domain/worldMasterplan.ts';
import {
  createInitialPlayerState,
  DEFAULT_CAMERA_RIG_SETTINGS,
  resolveMegaMallLocation,
  type CameraMode,
  type WorldGameplayHudSnapshot,
} from './gameplay/index.ts';

function detectInitialTouchControls(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  const hasCoarsePointer =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const hasTouchPoints = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
  return hasCoarsePointer || hasTouchPoints || window.innerWidth < 768;
}

function createDefaultHudSnapshot(): WorldGameplayHudSnapshot {
  const spawn = createInitialPlayerState();
  return {
    cameraMode: DEFAULT_CAMERA_RIG_SETTINGS.mode,
    thirdPersonDistance: DEFAULT_CAMERA_RIG_SETTINGS.thirdPersonDistance,
    thirdPersonHeight: DEFAULT_CAMERA_RIG_SETTINGS.thirdPersonHeight,
    locomotion: spawn.locomotion,
    grounded: spawn.grounded,
    pointerLocked: false,
    position: { x: spawn.x, y: spawn.y, z: spawn.z },
    location: resolveMegaMallLocation({ x: spawn.x, y: spawn.y, z: spawn.z }),
  };
}

/**
 * Full-Viewport Playable Rezvok World Game Shell (Phase R3).
 *
 * Replaces website-style headers/footers with a clean 100dvh game viewport,
 * minimal HUD, Android touch controls overlay, Mall Directory wayfinding,
 * Masterplan Blueprint inspector, and Pause Menu.
 */
export function WorldEntryPage() {
  const { navigate } = useRouter();
  const settings = useLauncherStore((state) => state.settings);
  const setActiveSection = useLauncherStore((state) => state.setActiveSection);

  const [sceneHandle, setSceneHandle] = useState<WorldSceneHandle | null>(null);
  const [hudSnapshot, setHudSnapshot] = useState<WorldGameplayHudSnapshot>(createDefaultHudSnapshot);
  const [pauseMenuOpen, setPauseMenuOpen] = useState(false);
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [blueprintOpen, setBlueprintOpen] = useState(false);
  const [touchControlsEnabled, setTouchControlsEnabled] = useState<boolean>(
    detectInitialTouchControls,
  );

  const isSimulationPaused = pauseMenuOpen || directoryOpen || blueprintOpen;

  // Sync top-level play/pause state onto document.body for clean accessibility & test inspection
  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }
    document.body.dataset.state = isSimulationPaused ? 'paused' : 'playing';
    return () => {
      delete document.body.dataset.state;
    };
  }, [isSimulationPaused]);

  const handleRequestPauseToggle = useCallback(() => {
    if (blueprintOpen) {
      setBlueprintOpen(false);
      return;
    }
    if (directoryOpen) {
      setDirectoryOpen(false);
      return;
    }
    setPauseMenuOpen((prev) => !prev);
  }, [blueprintOpen, directoryOpen]);

  const handleSelectCameraMode = useCallback(
    (mode: CameraMode) => {
      sceneHandle?.setCameraMode(mode);
    },
    [sceneHandle],
  );

  const handleCycleCameraMode = useCallback(() => {
    sceneHandle?.cycleCameraMode();
  }, [sceneHandle]);

  const handleCallElevator = useCallback(
    (shaftId: string, floorId?: FloorId) => {
      sceneHandle?.callElevator(shaftId, floorId);
    },
    [sceneHandle],
  );

  const handleSelectElevatorFloor = useCallback(
    (shaftId: string, floorId: FloorId) => {
      sceneHandle?.selectElevatorFloor(shaftId, floorId);
    },
    [sceneHandle],
  );

  const handleInteractNearestElevator = useCallback(() => {
    sceneHandle?.interactNearestElevator();
  }, [sceneHandle]);

  const handleReturnToLauncher = useCallback(() => {
    setActiveSection('singleplayer');
    navigate('/');
  }, [navigate, setActiveSection]);

  return (
    <div
      data-testid="rezvok-world-page"
      data-ui-scale={settings.uiScale}
      data-reduced-motion={settings.motionPreference}
      className="relative h-dvh w-screen overflow-hidden bg-[#0b0e14] text-[#f4f6fa] select-none"
    >
      {/* Full-Viewport Live Babylon.js Playable 3D World */}
      <main id="main-content" className="h-full w-full">
        <WorldCanvas
          paused={isSimulationPaused}
          onHudUpdate={setHudSnapshot}
          onRequestPauseToggle={handleRequestPauseToggle}
          onSceneReady={setSceneHandle}
        />
      </main>

      {/* Android & Mobile Touch Controls Layer */}
      {touchControlsEnabled ? (
        <TouchControlsOverlay
          inputManager={sceneHandle?.inputManager ?? null}
          cameraMode={hudSnapshot.cameraMode}
          onCycleCameraMode={handleCycleCameraMode}
          canInteractElevator={hudSnapshot.elevator?.kind === 'call-outside'}
          onInteractElevator={handleInteractNearestElevator}
          disabled={isSimulationPaused}
        />
      ) : null}

      {/* Minimal Non-Intrusive HUD */}
      <WorldHudOverlay
        snapshot={hudSnapshot}
        isTouchMode={touchControlsEnabled}
        isPaused={isSimulationPaused}
        onSelectCameraMode={handleSelectCameraMode}
        onCallElevator={handleCallElevator}
        onSelectElevatorFloor={handleSelectElevatorFloor}
        onOpenDirectory={() => {
          setPauseMenuOpen(false);
          setDirectoryOpen(true);
        }}
        onOpenPauseMenu={() => {
          setDirectoryOpen(false);
          setBlueprintOpen(false);
          setPauseMenuOpen(true);
        }}
      />

      {/* Game Pause Menu */}
      {pauseMenuOpen ? (
        <WorldPauseMenu
          snapshot={hudSnapshot}
          touchControlsEnabled={touchControlsEnabled}
          onToggleTouchControls={setTouchControlsEnabled}
          onResume={() => setPauseMenuOpen(false)}
          onSelectCameraMode={handleSelectCameraMode}
          onChangeCameraDistance={(d) => sceneHandle?.setCameraDistance(d)}
          onChangeCameraHeight={(h) => sceneHandle?.setCameraHeight(h)}
          onRespawn={() => sceneHandle?.respawnPlayer()}
          onOpenDirectory={() => {
            setPauseMenuOpen(false);
            setDirectoryOpen(true);
          }}
          onOpenBlueprint={() => {
            setPauseMenuOpen(false);
            setBlueprintOpen(true);
          }}
          onReturnToLauncher={handleReturnToLauncher}
        />
      ) : null}

      {/* Mall Directory & Wayfinding Modal */}
      {directoryOpen ? (
        <MallNavigationPanel
          snapshot={hudSnapshot}
          onClose={() => setDirectoryOpen(false)}
        />
      ) : null}

      {/* Preserved Phase R2 Architectural Masterplan Blueprint Inspector */}
      {blueprintOpen ? (
        <MasterplanBlueprintPanel onClose={() => setBlueprintOpen(false)} />
      ) : null}
    </div>
  );
}

export default WorldEntryPage;
