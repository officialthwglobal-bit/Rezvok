import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Camera, Footprints, RotateCw, X } from 'lucide-react';
import type { CameraMode, WorldInputManager } from '../gameplay/index.ts';

interface TouchControlsOverlayProps {
  readonly inputManager: WorldInputManager | null;
  readonly cameraMode: CameraMode;
  readonly onCycleCameraMode: () => void;
  readonly canInteractElevator?: boolean;
  readonly onInteractElevator?: () => void;
  readonly disabled: boolean;
}

const JOYSTICK_RADIUS_PX = 46;
const JOYSTICK_DEADZONE = 0.12;

/**
 * First-class Android & mobile touch control overlay (Phase R3).
 *
 * Implements:
 *  - Left virtual movement joystick with isolated PointerEvent pointerId capture
 *  - Right transparent camera look pad with independent pointerId tracking
 *    so simultaneous walking + camera rotation works cleanly
 *  - Tactile Jump, Run toggle, and Camera Mode cycle buttons (>= 48px touch targets)
 *  - `touch-action: none` and `pointercancel` cleanup so browser scrolling never interferes
 *  - Non-blocking dismissible landscape orientation recommendation on narrow portrait viewports
 */
export function TouchControlsOverlay({
  inputManager,
  cameraMode,
  onCycleCameraMode,
  canInteractElevator = false,
  onInteractElevator,
  disabled,
}: TouchControlsOverlayProps) {
  const joystickBaseRef = useRef<HTMLDivElement | null>(null);
  const joystickPointerIdRef = useRef<number | null>(null);
  const lookPointerIdRef = useRef<number | null>(null);
  const lookLastPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [thumbOffset, setThumbOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joystickActive, setJoystickActive] = useState(false);
  const [runActive, setRunActive] = useState(false);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [landscapeHintDismissed, setLandscapeHintDismissed] = useState(false);

  // Detect narrow portrait orientation for optional landscape recommendation
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const updateOrientation = () => {
      setIsPortraitMobile(window.innerWidth < 640 && window.innerHeight > window.innerWidth);
    };
    updateOrientation();
    window.addEventListener('resize', updateOrientation);
    return () => window.removeEventListener('resize', updateOrientation);
  }, []);

  // Reset virtual inputs if disabled (e.g., Pause Menu opened) or unmounted
  useEffect(() => {
    if (disabled) {
      joystickPointerIdRef.current = null;
      lookPointerIdRef.current = null;
      setJoystickActive(false);
      setThumbOffset({ x: 0, y: 0 });
      inputManager?.setVirtualMove(0, 0);
    }
  }, [disabled, inputManager]);

  useEffect(() => {
    return () => {
      inputManager?.setVirtualMove(0, 0);
      inputManager?.setTouchRun(false);
    };
  }, [inputManager]);

  if (disabled) {
    return null;
  }

  const updateJoystickFromClientPoint = (clientX: number, clientY: number) => {
    const base = joystickBaseRef.current;
    if (!base) {
      return;
    }
    const rect = base.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    let dx = clientX - centerX;
    let dy = clientY - centerY;
    const dist = Math.hypot(dx, dy);

    if (dist > JOYSTICK_RADIUS_PX) {
      const clamp = JOYSTICK_RADIUS_PX / dist;
      dx *= clamp;
      dy *= clamp;
    }

    setThumbOffset({ x: dx, y: dy });

    const normX = dx / JOYSTICK_RADIUS_PX;
    const normZ = -dy / JOYSTICK_RADIUS_PX; // Pushing stick UP moves forward (+Z)
    const mag = Math.hypot(normX, normZ);

    if (mag < JOYSTICK_DEADZONE) {
      inputManager?.setVirtualMove(0, 0);
    } else {
      inputManager?.setVirtualMove(normX, normZ);
    }
  };

  const resetJoystick = () => {
    joystickPointerIdRef.current = null;
    setJoystickActive(false);
    setThumbOffset({ x: 0, y: 0 });
    inputManager?.setVirtualMove(0, 0);
  };

  const handleJoystickPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (joystickPointerIdRef.current !== null) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    joystickPointerIdRef.current = event.pointerId;
    setJoystickActive(true);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Synthetic pointer events in automated browsers may not support setPointerCapture
    }
    updateJoystickFromClientPoint(event.clientX, event.clientY);
  };

  const handleJoystickPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (joystickPointerIdRef.current !== event.pointerId) {
      return;
    }
    event.preventDefault();
    updateJoystickFromClientPoint(event.clientX, event.clientY);
  };

  const handleJoystickPointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    if (joystickPointerIdRef.current !== event.pointerId) {
      return;
    }
    event.preventDefault();
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore synthetic capture release error
    }
    resetJoystick();
  };

  // Independent Right-Side Touch Camera Look Pad
  const handleLookPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerIdRef.current !== null) {
      return;
    }
    event.preventDefault();
    lookPointerIdRef.current = event.pointerId;
    lookLastPosRef.current = { x: event.clientX, y: event.clientY };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Ignore synthetic pointer capture error
    }
  };

  const handleLookPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerIdRef.current !== event.pointerId) {
      return;
    }
    event.preventDefault();
    const dx = event.clientX - lookLastPosRef.current.x;
    const dy = event.clientY - lookLastPosRef.current.y;
    lookLastPosRef.current = { x: event.clientX, y: event.clientY };
    inputManager?.addTouchLookDelta(dx, dy);
  };

  const handleLookPointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerIdRef.current !== event.pointerId) {
      return;
    }
    event.preventDefault();
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore synthetic capture release error
    }
    lookPointerIdRef.current = null;
  };

  const handleToggleRun = () => {
    const next = !runActive;
    setRunActive(next);
    inputManager?.setTouchRun(next);
  };

  const handleJump = () => {
    inputManager?.triggerTouchJump();
  };

  const modeShortLabel =
    cameraMode === 'third-person' ? '3RD' : cameraMode === 'first-person' ? '1ST' : 'FREE';

  return (
    <div
      data-testid="touch-controls-overlay"
      className="pointer-events-none absolute inset-0 z-10 select-none"
      style={{ touchAction: 'none' }}
    >
      {/* Optional Non-Blocking Landscape Recommendation on Narrow Portrait Screens */}
      {isPortraitMobile && !landscapeHintDismissed ? (
        <div
          data-testid="portrait-landscape-hint"
          className="pointer-events-auto absolute top-16 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 border border-[#d3b277]/45 bg-[#0d121c]/92 px-3 py-1.5 text-[11px] font-medium text-[#e9eef6]"
        >
          <RotateCw className="h-3.5 w-3.5 shrink-0 text-[#d3b277]" aria-hidden="true" />
          <span className="whitespace-nowrap">Rotate to landscape for wider view</span>
          <button
            type="button"
            aria-label="Dismiss landscape hint"
            onClick={() => setLandscapeHintDismissed(true)}
            className="ml-1 inline-flex h-6 w-6 items-center justify-center text-[#9aa6bc] hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* Right-Half Touch Camera Look Surface (sits below HUD and action buttons) */}
      <div
        data-testid="touch-look-pad"
        aria-label="Drag to rotate camera"
        onPointerDown={handleLookPointerDown}
        onPointerMove={handleLookPointerMove}
        onPointerUp={handleLookPointerEnd}
        onPointerCancel={handleLookPointerEnd}
        className="pointer-events-auto absolute top-16 right-0 bottom-0 left-[44%]"
        style={{ touchAction: 'none' }}
      />

      {/* Bottom-Left Virtual Movement Joystick */}
      <div
        className="pointer-events-auto absolute bottom-5 left-5 z-20"
        style={{
          bottom: 'max(1.25rem, env(safe-area-inset-bottom))',
          left: 'max(1.25rem, env(safe-area-inset-left))',
          touchAction: 'none',
        }}
      >
        <div
          ref={joystickBaseRef}
          data-testid="touch-joystick"
          role="application"
          aria-label="Virtual movement joystick"
          onPointerDown={handleJoystickPointerDown}
          onPointerMove={handleJoystickPointerMove}
          onPointerUp={handleJoystickPointerEnd}
          onPointerCancel={handleJoystickPointerEnd}
          className={`relative flex h-28 w-28 items-center justify-center rounded-full border-2 transition-colors ${
            joystickActive
              ? 'border-[#38a173] bg-[#0d121c]/80'
              : 'border-white/25 bg-[#0d121c]/65'
          }`}
          style={{ touchAction: 'none' }}
        >
          {/* Directional guide ticks */}
          <span className="pointer-events-none absolute top-2 text-[9px] font-bold text-white/40">
            N
          </span>
          <span className="pointer-events-none absolute bottom-2 text-[9px] font-bold text-white/30">
            S
          </span>

          {/* Movable joystick thumb knob */}
          <div
            data-testid="touch-joystick-thumb"
            className={`pointer-events-none h-11 w-11 rounded-full border-2 ${
              joystickActive
                ? 'border-[#7ee2b4] bg-[#256c4f]'
                : 'border-white/50 bg-[#243045]'
            }`}
            style={{
              transform: `translate3d(${thumbOffset.x}px, ${thumbOffset.y}px, 0)`,
            }}
          />
        </div>
      </div>

      {/* Bottom-Right Tactile Action Cluster: Run Toggle, Camera Switch, Call Lift, Jump */}
      <div
        className="pointer-events-auto absolute right-5 bottom-5 z-20 flex flex-col items-end gap-2.5"
        style={{
          bottom: 'max(1.25rem, env(safe-area-inset-bottom))',
          right: 'max(1.25rem, env(safe-area-inset-right))',
          touchAction: 'none',
        }}
      >
        {canInteractElevator && onInteractElevator ? (
          <button
            type="button"
            data-testid="touch-interact-btn"
            aria-label="Call Elevator"
            onClick={onInteractElevator}
            className="inline-flex h-12 items-center justify-center border-2 border-[#7ee2b4] bg-[#256c4f] px-4 text-xs font-bold tracking-wider text-white active:bg-[#2f8663]"
          >
            CALL LIFT
          </button>
        ) : null}

        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="touch-cam-btn"
            aria-label="Switch camera mode"
            onClick={onCycleCameraMode}
            className="inline-flex h-12 min-w-12 items-center justify-center gap-1 border border-white/25 bg-[#0d121c]/85 px-3 text-xs font-semibold text-[#e7ecf4] active:bg-[#1e293d]"
          >
            <Camera className="h-4 w-4 text-[#d3b277]" aria-hidden="true" />
            <span>{modeShortLabel}</span>
          </button>

          <button
            type="button"
            data-testid="touch-run-btn"
            aria-label="Toggle run speed"
            aria-pressed={runActive}
            onClick={handleToggleRun}
            className={`inline-flex h-12 min-w-12 items-center justify-center gap-1 border px-3 text-xs font-semibold transition-colors ${
              runActive
                ? 'border-[#6ed5a7] bg-[#256c4f] text-white'
                : 'border-white/25 bg-[#0d121c]/85 text-[#d6dfec]'
            }`}
          >
            <Footprints className="h-4 w-4" aria-hidden="true" />
            <span>{runActive ? 'RUN ON' : 'RUN'}</span>
          </button>
        </div>

        <button
          type="button"
          data-testid="touch-jump-btn"
          aria-label="Jump"
          onPointerDown={(event) => {
            event.preventDefault();
            event.stopPropagation();
            handleJump();
          }}
          onClick={(event) => {
            // Supports keyboard activation & synthetic click fallback without double-firing jump
            if (event.detail === 0) {
              handleJump();
            }
          }}
          className="inline-flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-[#d3b277]/80 bg-[#152030]/90 text-xs font-bold tracking-wider text-white active:bg-[#256c4f]"
        >
          <ArrowUp className="h-5 w-5" aria-hidden="true" />
          <span className="text-[10px]">JUMP</span>
        </button>
      </div>
    </div>
  );
}
