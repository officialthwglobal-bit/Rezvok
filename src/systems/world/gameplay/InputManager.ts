/**
 * Unified PC Keyboard/Mouse & Android Touch Input Manager (Phase R3).
 *
 * Guarantees:
 * - Zero input conflicts with text inputs, modals, or other Rezvok portals.
 * - Clean focus-loss (`window blur`, `document visibilitychange`) key release.
 * - Supports both Pointer Lock and smooth click-drag look fallback (critical
 *   for iframes, tablets, and automated browser verification).
 * - Multi-touch safe virtual joystick + touch-look delta channel for Android.
 */

import type { GameplayInputFrame } from './types.ts';

export interface InputManagerCallbacks {
  readonly onCycleCameraMode?: () => void;
  readonly onInteractAction?: () => void;
  readonly onEscapeAction?: () => void;
  readonly onZoomDelta?: (deltaMeters: number) => void;
  readonly onPointerLockChange?: (locked: boolean) => void;
}

export class WorldInputManager {
  private readonly canvas: HTMLCanvasElement;
  private readonly callbacks: InputManagerCallbacks;

  private readonly keysDown = new Set<string>();
  private jumpQueued = false;
  private jumpHeld = false;

  // Mouse look state (Pointer Lock + Drag fallback)
  private isMouseDragging = false;
  private lastDragX = 0;
  private lastDragY = 0;
  private pointerLocked = false;
  private pendingLookYaw = 0;
  private pendingLookPitch = 0;

  // Android / Touch virtual input channel
  private touchMoveX = 0;
  private touchMoveZ = 0;
  private touchRunActive = false;

  private mouseSensitivity = 1;
  private touchSensitivity = 1;
  private gameplayInputEnabled = true;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement, callbacks: InputManagerCallbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);

    this.canvas.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mousemove', this.handleMouseMove);
    window.addEventListener('mouseup', this.handleMouseUp);
    this.canvas.addEventListener('wheel', this.handleWheel, { passive: false });
  }

  public setSensitivity(mouseSensitivity: number, touchSensitivity: number): void {
    this.mouseSensitivity = Math.max(0.25, Math.min(3, mouseSensitivity));
    this.touchSensitivity = Math.max(0.25, Math.min(3, touchSensitivity));
  }

  public setGameplayInputEnabled(enabled: boolean): void {
    this.gameplayInputEnabled = enabled;
    if (!enabled) {
      this.clearAllInputs();
      this.releasePointerLock();
    }
  }

  public isPointerLocked(): boolean {
    return this.pointerLocked;
  }

  public requestPointerLock(): void {
    if (this.disposed || !this.gameplayInputEnabled) {
      return;
    }
    try {
      if (document.pointerLockElement !== this.canvas && typeof this.canvas.requestPointerLock === 'function') {
        const result = this.canvas.requestPointerLock() as unknown;
        if (result && typeof (result as Promise<void>).catch === 'function') {
          (result as Promise<void>).catch(() => {
            // Pointer lock may be declined in embedded iframes; click-drag look stays active
          });
        }
      }
    } catch {
      // Ignore browser pointer lock restriction gracefully
    }
  }

  public releasePointerLock(): void {
    try {
      if (document.pointerLockElement === this.canvas && typeof document.exitPointerLock === 'function') {
        document.exitPointerLock();
      }
    } catch {
      // Ignore exitPointerLock errors
    }
  }

  // --- Android / Touch Controls Bridge ---
  public setVirtualMove(x: number, z: number): void {
    this.touchMoveX = Math.max(-1, Math.min(1, x));
    this.touchMoveZ = Math.max(-1, Math.min(1, z));
  }

  public setTouchRun(active: boolean): void {
    this.touchRunActive = active;
  }

  public triggerTouchJump(): void {
    if (!this.gameplayInputEnabled) {
      return;
    }
    this.jumpQueued = true;
  }

  public addTouchLookDelta(deltaPixelsX: number, deltaPixelsY: number): void {
    if (!this.gameplayInputEnabled) {
      return;
    }
    const scale = 0.0052 * this.touchSensitivity;
    this.pendingLookYaw += deltaPixelsX * scale;
    this.pendingLookPitch += deltaPixelsY * scale;
  }

  public clearAllInputs(): void {
    this.keysDown.clear();
    this.jumpQueued = false;
    this.jumpHeld = false;
    this.isMouseDragging = false;
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.pendingLookYaw = 0;
    this.pendingLookPitch = 0;
  }

  /**
   * Consumes single-frame edges (jumpPressed, look deltas) and returns an
   * immutable GameplayInputFrame for the current physics/camera step.
   */
  public sampleFrame(): GameplayInputFrame {
    if (!this.gameplayInputEnabled) {
      this.pendingLookYaw = 0;
      this.pendingLookPitch = 0;
      this.jumpQueued = false;
      return {
        moveX: 0,
        moveZ: 0,
        verticalMove: 0,
        run: false,
        jumpPressed: false,
        jumpHeld: false,
        lookDeltaYaw: 0,
        lookDeltaPitch: 0,
      };
    }

    let kbX = 0;
    let kbZ = 0;
    if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) kbZ += 1;
    if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) kbZ -= 1;
    if (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight')) kbX += 1;
    if (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft')) kbX -= 1;

    let verticalMove = 0;
    if (this.keysDown.has('KeyE') || this.keysDown.has('Space')) verticalMove += 1;
    if (this.keysDown.has('KeyQ') || this.keysDown.has('ControlLeft')) verticalMove -= 1;

    const moveX = Math.max(-1, Math.min(1, kbX + this.touchMoveX));
    const moveZ = Math.max(-1, Math.min(1, kbZ + this.touchMoveZ));
    const run =
      this.keysDown.has('ShiftLeft') ||
      this.keysDown.has('ShiftRight') ||
      this.touchRunActive;

    const frame: GameplayInputFrame = {
      moveX,
      moveZ,
      verticalMove,
      run,
      jumpPressed: this.jumpQueued,
      jumpHeld: this.jumpHeld,
      lookDeltaYaw: this.pendingLookYaw,
      lookDeltaPitch: this.pendingLookPitch,
    };

    this.jumpQueued = false;
    this.pendingLookYaw = 0;
    this.pendingLookPitch = 0;
    return frame;
  }

  public dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.clearAllInputs();
    this.releasePointerLock();

    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);

    this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mousemove', this.handleMouseMove);
    window.removeEventListener('mouseup', this.handleMouseUp);
    this.canvas.removeEventListener('wheel', this.handleWheel);
  }

  private isEditableTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) {
      return false;
    }
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  private readonly handleKeyDown = (event: KeyboardEvent) => {
    if (this.disposed || this.isEditableTarget(event.target)) {
      return;
    }

    if (event.code === 'Escape') {
      if (this.pointerLocked) {
        this.releasePointerLock();
      } else {
        this.callbacks.onEscapeAction?.();
      }
      return;
    }

    if (!this.gameplayInputEnabled) {
      return;
    }

    if (event.code === 'KeyV' && !event.repeat) {
      this.callbacks.onCycleCameraMode?.();
      return;
    }

    if (event.code === 'KeyE' && !event.repeat) {
      this.callbacks.onInteractAction?.();
    }

    if (
      event.code === 'Space' ||
      event.code === 'ArrowUp' ||
      event.code === 'ArrowDown' ||
      event.code === 'ArrowLeft' ||
      event.code === 'ArrowRight'
    ) {
      event.preventDefault();
    }

    if (event.code === 'Space' && !event.repeat) {
      this.jumpQueued = true;
      this.jumpHeld = true;
    }

    this.keysDown.add(event.code);
  };

  private readonly handleKeyUp = (event: KeyboardEvent) => {
    this.keysDown.delete(event.code);
    if (event.code === 'Space') {
      this.jumpHeld = false;
    }
  };

  private readonly handleMouseDown = (event: MouseEvent) => {
    if (!this.gameplayInputEnabled || event.button !== 0) {
      return;
    }
    this.isMouseDragging = true;
    this.lastDragX = event.clientX;
    this.lastDragY = event.clientY;
  };

  private readonly handleMouseMove = (event: MouseEvent) => {
    if (!this.gameplayInputEnabled) {
      return;
    }
    const sensitivity = 0.0028 * this.mouseSensitivity;
    if (this.pointerLocked) {
      this.pendingLookYaw += event.movementX * sensitivity;
      this.pendingLookPitch += event.movementY * sensitivity;
    } else if (this.isMouseDragging) {
      const dx = event.clientX - this.lastDragX;
      const dy = event.clientY - this.lastDragY;
      this.lastDragX = event.clientX;
      this.lastDragY = event.clientY;
      this.pendingLookYaw += dx * sensitivity * 1.35;
      this.pendingLookPitch += dy * sensitivity * 1.35;
    }
  };

  private readonly handleMouseUp = () => {
    this.isMouseDragging = false;
  };

  private readonly handleWheel = (event: WheelEvent) => {
    if (!this.gameplayInputEnabled) {
      return;
    }
    event.preventDefault();
    const delta = Math.sign(event.deltaY) * 0.45;
    this.callbacks.onZoomDelta?.(delta);
  };

  private readonly handleWindowBlur = () => {
    this.clearAllInputs();
  };

  private readonly handleVisibilityChange = () => {
    if (document.hidden) {
      this.clearAllInputs();
    }
  };

  private readonly handlePointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.canvas;
    this.callbacks.onPointerLockChange?.(this.pointerLocked);
  };
}
