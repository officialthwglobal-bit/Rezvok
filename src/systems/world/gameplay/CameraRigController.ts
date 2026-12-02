/**
 * Multi-Mode Babylon.js Camera Rig Controller (Phase R3).
 *
 * Implements three real, runtime-switchable camera modes over a single
 * Babylon.js FreeCamera (built-in inputs disabled so our unified PC + Android
 * input controller drives every mode cleanly):
 *  1. THIRD-PERSON: Smooth exponential follow, adjustable distance & height,
 *     mouse/touch orbit, and ray-vs-AABB wall collision pull-in.
 *  2. FIRST-PERSON: Eye-height positioning (1.60m), hides character mesh cleanly
 *     to prevent obstruction, smooth look & subtle gait head-bob.
 *  3. FREE CAMERA: Independent architectural inspection flight that never alters
 *     player position or physics.
 */

import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Scene } from '@babylonjs/core/scene';
import {
  FREE_CAMERA_BOUNDS,
  MALL_WORLD_COLLIDERS,
  resolveCameraCollision,
  type SolidAabbCollider,
} from './collision.ts';
import {
  CAMERA_LIMITS,
  DEFAULT_CAMERA_RIG_SETTINGS,
  type CameraMode,
  type CameraRigSettings,
  type GameplayInputFrame,
  type PlayerPhysicsState,
} from './types.ts';

export class WorldCameraRigController {
  public readonly camera: FreeCamera;
  private mode: CameraMode = DEFAULT_CAMERA_RIG_SETTINGS.mode;
  private thirdPersonDistance: number = DEFAULT_CAMERA_RIG_SETTINGS.thirdPersonDistance;
  private thirdPersonHeight: number = DEFAULT_CAMERA_RIG_SETTINGS.thirdPersonHeight;

  // Player orbit yaw/pitch (yaw = 0 faces +Z toward the Rezvok Main Entrance)
  private playerYaw = 0;
  private playerPitch = -0.02;

  // Independent Free Camera state (never interferes with character physics)
  private freePosition = new Vector3(0, 5.2, -31.5);
  private freeYaw = 0;
  private freePitch = 0.1;

  // Smoothed third-person follow coordinates
  private smoothCamPos = new Vector3(0, 2.5, -28.8);
  private smoothLookTarget = new Vector3(0, 1.5, -24.0);
  private readonly colliders: readonly SolidAabbCollider[];

  constructor(scene: Scene, colliders: readonly SolidAabbCollider[] = MALL_WORLD_COLLIDERS) {
    this.colliders = colliders;
    this.camera = new FreeCamera('rezvok-playable-camera', this.smoothCamPos.clone(), scene);
    // Detach default FreeCamera inputs so our unified PC + Touch InputManager owns all input
    this.camera.inputs.clear();
    this.camera.minZ = 0.12;
    this.camera.maxZ = 240;
    this.camera.fov = 0.86;
    this.camera.setTarget(this.smoothLookTarget);
  }

  public getSettings(): CameraRigSettings {
    return {
      mode: this.mode,
      thirdPersonDistance: this.thirdPersonDistance,
      thirdPersonHeight: this.thirdPersonHeight,
    };
  }

  public getMode(): CameraMode {
    return this.mode;
  }

  /**
   * Active yaw governing player movement direction (0 = +Z).
   */
  public getPlayerControlYaw(): number {
    return this.playerYaw;
  }

  public getCameraYaw(): number {
    return this.mode === 'free' ? this.freeYaw : this.playerYaw;
  }

  public getCameraPitch(): number {
    return this.mode === 'free' ? this.freePitch : this.playerPitch;
  }

  public setMode(nextMode: CameraMode, playerState: PlayerPhysicsState): void {
    if (this.mode === nextMode) {
      return;
    }

    if (nextMode === 'free') {
      // Seed free camera from current camera vantage for a seamless architectural transition
      this.freePosition.copyFrom(this.camera.position);
      this.freePosition.y = Math.max(FREE_CAMERA_BOUNDS.minY, this.freePosition.y + 0.6);
      this.freeYaw = this.playerYaw;
      this.freePitch = this.playerPitch;
    } else if (nextMode === 'third-person') {
      this.playerPitch = Math.max(-0.35, Math.min(0.65, this.playerPitch));
      this.snapToPlayer(playerState);
    } else if (nextMode === 'first-person') {
      this.playerPitch = Math.max(-0.85, Math.min(0.85, this.playerPitch));
    }

    this.mode = nextMode;
  }

  public cycleMode(playerState: PlayerPhysicsState): CameraMode {
    const order: readonly CameraMode[] = ['third-person', 'first-person', 'free'];
    const nextIdx = (order.indexOf(this.mode) + 1) % order.length;
    const nextMode = order[nextIdx] ?? 'third-person';
    this.setMode(nextMode, playerState);
    return nextMode;
  }

  public setThirdPersonDistance(distance: number): void {
    this.thirdPersonDistance = Math.max(
      CAMERA_LIMITS.minThirdPersonDistance,
      Math.min(CAMERA_LIMITS.maxThirdPersonDistance, Number(distance.toFixed(2))),
    );
  }

  public adjustThirdPersonDistance(delta: number): void {
    if (this.mode === 'third-person') {
      this.setThirdPersonDistance(this.thirdPersonDistance + delta);
    }
  }

  public setThirdPersonHeight(height: number): void {
    this.thirdPersonHeight = Math.max(
      CAMERA_LIMITS.minThirdPersonHeight,
      Math.min(CAMERA_LIMITS.maxThirdPersonHeight, Number(height.toFixed(2))),
    );
  }

  public setMaxZ(maxZ: number): void {
    this.camera.maxZ = Math.max(120, maxZ);
  }

  public snapToPlayer(playerState: PlayerPhysicsState): void {
    this.playerYaw = playerState.facingYaw;
    this.playerPitch = -0.02;
    const sinY = Math.sin(this.playerYaw);
    const cosY = Math.cos(this.playerYaw);
    const cosP = Math.cos(this.playerPitch);
    const sinP = Math.sin(this.playerPitch);

    const pivotX = playerState.x;
    const pivotY = playerState.y + this.thirdPersonHeight;
    const pivotZ = playerState.z;

    const desired = {
      x: pivotX - sinY * cosP * this.thirdPersonDistance,
      y: pivotY + sinP * this.thirdPersonDistance,
      z: pivotZ - cosY * cosP * this.thirdPersonDistance,
    };
    const resolved = resolveCameraCollision({ x: pivotX, y: pivotY, z: pivotZ }, desired, this.colliders);
    this.smoothCamPos.set(resolved.x, resolved.y, resolved.z);
    this.smoothLookTarget.set(pivotX + sinY * 2.2, playerState.y + 1.88, pivotZ + cosY * 2.2);
    this.camera.position.copyFrom(this.smoothCamPos);
    this.camera.setTarget(this.smoothLookTarget);
  }

  /**
   * Advances camera orientation & position for the active mode.
   */
  public update(
    playerState: PlayerPhysicsState,
    input: GameplayInputFrame,
    rawDt: number,
    reducedMotion: boolean,
  ): void {
    const dt = Math.max(0.001, Math.min(rawDt, 0.05));

    if (this.mode === 'free') {
      this.freeYaw += input.lookDeltaYaw;
      this.freePitch = Math.max(
        CAMERA_LIMITS.minPitchRad,
        Math.min(CAMERA_LIMITS.maxPitchRad, this.freePitch + input.lookDeltaPitch),
      );

      const speed =
        CAMERA_LIMITS.freeCamBaseSpeed * (input.run ? CAMERA_LIMITS.freeCamFastMultiplier : 1);
      const sinY = Math.sin(this.freeYaw);
      const cosY = Math.cos(this.freeYaw);
      const cosP = Math.cos(this.freePitch);
      const sinP = Math.sin(this.freePitch);

      const fwdX = sinY * cosP;
      const fwdY = -sinP;
      const fwdZ = cosY * cosP;
      const rightX = cosY;
      const rightZ = -sinY;

      this.freePosition.x += (fwdX * input.moveZ + rightX * input.moveX) * speed * dt;
      this.freePosition.y += (fwdY * input.moveZ + input.verticalMove) * speed * dt;
      this.freePosition.z += (fwdZ * input.moveZ + rightZ * input.moveX) * speed * dt;

      // Clamp free camera cleanly within the exterior + mall envelope
      this.freePosition.x = Math.max(FREE_CAMERA_BOUNDS.minX, Math.min(FREE_CAMERA_BOUNDS.maxX, this.freePosition.x));
      this.freePosition.y = Math.max(FREE_CAMERA_BOUNDS.minY, Math.min(FREE_CAMERA_BOUNDS.maxY, this.freePosition.y));
      this.freePosition.z = Math.max(FREE_CAMERA_BOUNDS.minZ, Math.min(FREE_CAMERA_BOUNDS.maxZ, this.freePosition.z));

      this.camera.position.copyFrom(this.freePosition);
      this.camera.setTarget(
        new Vector3(
          this.freePosition.x + fwdX * 10,
          this.freePosition.y + fwdY * 10,
          this.freePosition.z + fwdZ * 10,
        ),
      );
      return;
    }

    // Shared look orientation for Third-Person & First-Person
    this.playerYaw += input.lookDeltaYaw;
    const minPitch = this.mode === 'first-person' ? -1.1 : -0.45;
    const maxPitch = this.mode === 'first-person' ? 1.1 : 0.85;
    this.playerPitch = Math.max(minPitch, Math.min(maxPitch, this.playerPitch + input.lookDeltaPitch));

    const sinY = Math.sin(this.playerYaw);
    const cosY = Math.cos(this.playerYaw);

    if (this.mode === 'first-person') {
      const bobAmp =
        !reducedMotion && playerState.grounded && playerState.horizontalSpeed > 0.4
          ? (playerState.locomotion === 'run' ? 0.055 : 0.028)
          : 0;
      const bobY = Math.sin(playerState.distanceWalked * 3.1) * bobAmp;
      const eyeX = playerState.x;
      const eyeY = playerState.y + CAMERA_LIMITS.firstPersonEyeHeight + bobY;
      const eyeZ = playerState.z;

      const cosP = Math.cos(this.playerPitch);
      const sinP = Math.sin(this.playerPitch);
      this.camera.position.set(eyeX, eyeY, eyeZ);
      this.camera.setTarget(
        new Vector3(eyeX + sinY * cosP * 10, eyeY - sinP * 10, eyeZ + cosY * cosP * 10),
      );
      return;
    }

    // Third-Person smooth exponential follow + ray-vs-AABB wall collision pull-in
    const cosP = Math.cos(this.playerPitch);
    const sinP = Math.sin(this.playerPitch);
    const pivot = {
      x: playerState.x,
      y: playerState.y + this.thirdPersonHeight,
      z: playerState.z,
    };
    const desired = {
      x: pivot.x - sinY * cosP * this.thirdPersonDistance,
      y: pivot.y + sinP * this.thirdPersonDistance,
      z: pivot.z - cosY * cosP * this.thirdPersonDistance,
    };

    const resolved = resolveCameraCollision(pivot, desired, this.colliders);
    const followBlend = 1 - Math.exp(-(resolved.obstructed ? 22 : 12) * dt);
    this.smoothCamPos.x += (resolved.x - this.smoothCamPos.x) * followBlend;
    this.smoothCamPos.y += (resolved.y - this.smoothCamPos.y) * followBlend;
    this.smoothCamPos.z += (resolved.z - this.smoothCamPos.z) * followBlend;

    const targetX = pivot.x + sinY * 2.2;
    const targetY = playerState.y + Math.min(this.thirdPersonHeight + 0.02, 1.88);
    const targetZ = pivot.z + cosY * 2.2;
    this.smoothLookTarget.x += (targetX - this.smoothLookTarget.x) * followBlend;
    this.smoothLookTarget.y += (targetY - this.smoothLookTarget.y) * followBlend;
    this.smoothLookTarget.z += (targetZ - this.smoothLookTarget.z) * followBlend;

    this.camera.position.copyFrom(this.smoothCamPos);
    this.camera.setTarget(this.smoothLookTarget);
  }

  public dispose(): void {
    this.camera.dispose();
  }
}
