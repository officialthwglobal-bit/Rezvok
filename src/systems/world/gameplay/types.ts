/**
 * Playable World Gameplay Contracts (Phase R3).
 *
 * Shared pure TypeScript types for camera modes, player physics state,
 * unified PC/Android input state, spatial navigation, and HUD telemetry.
 */

import type { FloorId, WorldCoordinatePoint, ZoneId } from '../../../../shared/domain/worldMasterplan.ts';

export type CameraMode = 'third-person' | 'first-person' | 'free';

export type CharacterLocomotionAnim = 'idle' | 'walk' | 'run' | 'jump';

export interface CameraRigSettings {
  readonly mode: CameraMode;
  /** Third-person follow distance behind the character (meters). */
  readonly thirdPersonDistance: number;
  /** Third-person pivot/camera height offset above ground (meters). */
  readonly thirdPersonHeight: number;
}

export const DEFAULT_CAMERA_RIG_SETTINGS: CameraRigSettings = {
  mode: 'third-person',
  thirdPersonDistance: 4.8,
  thirdPersonHeight: 1.9,
};

export const CAMERA_LIMITS = {
  minThirdPersonDistance: 2.6,
  maxThirdPersonDistance: 7.5,
  minThirdPersonHeight: 1.35,
  maxThirdPersonHeight: 2.8,
  firstPersonEyeHeight: 1.6,
  minPitchRad: -1.15,
  maxPitchRad: 1.2,
  freeCamBaseSpeed: 9.5,
  freeCamFastMultiplier: 2.0,
} as const;

export interface PlayerPhysicsState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Character facing yaw in radians (0 = +Z toward mall interior, PI = -Z toward boulevard). */
  facingYaw: number;
  grounded: boolean;
  locomotion: CharacterLocomotionAnim;
  horizontalSpeed: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  distanceWalked: number;
  lastCollisionId: string | null;
}

export interface GameplayInputFrame {
  /** Normalized strafe input [-1 left .. +1 right]. */
  readonly moveX: number;
  /** Normalized forward input [-1 backward .. +1 forward]. */
  readonly moveZ: number;
  /** Vertical movement input for Free Camera [-1 down .. +1 up]. */
  readonly verticalMove: number;
  /** True while Shift or Android Run toggle is active. */
  readonly run: boolean;
  /** Edge-triggered single-frame jump intent. */
  readonly jumpPressed: boolean;
  /** True while jump key/button is currently held (for variable jump release). */
  readonly jumpHeld: boolean;
  /** Accumulated yaw look delta in radians for this simulation step. */
  readonly lookDeltaYaw: number;
  /** Accumulated pitch look delta in radians for this simulation step. */
  readonly lookDeltaPitch: number;
}

export type PointOfInterestStatus =
  | 'accessible'
  | 'static-non-operational'
  | 'planned-phase-r4';

export interface MallPointOfInterest {
  readonly id: string;
  readonly name: string;
  readonly floorId: FloorId;
  readonly zoneId: ZoneId;
  readonly category: 'entrance' | 'concierge' | 'lounge' | 'vertical-circulation' | 'future-wing';
  readonly position: WorldCoordinatePoint;
  readonly status: PointOfInterestStatus;
  readonly description: string;
}

export interface PlayerLocationReadout {
  readonly floorId: FloorId;
  readonly floorLabel: string;
  readonly areaName: string;
  readonly zoneName: string;
  readonly isInsideMall: boolean;
  readonly nearestPoiName: string;
  readonly nearestPoiDistanceMeters: number;
  readonly nearestPoiStatus: PointOfInterestStatus;
}

export interface HudElevatorInteraction {
  readonly kind: 'none' | 'call-outside' | 'inside-cabin';
  readonly shaftId: string | null;
  readonly shaftLabel: string | null;
  readonly currentFloorId: FloorId | null;
  readonly targetFloorId: FloorId | null;
  readonly phase: 'idle' | 'doors-opening' | 'doors-open' | 'doors-closing' | 'moving' | null;
  readonly doorOpenFactor: number;
  readonly playerFloorId: FloorId | null;
}

export interface WorldGameplayHudSnapshot {
  readonly cameraMode: CameraMode;
  readonly thirdPersonDistance: number;
  readonly thirdPersonHeight: number;
  readonly locomotion: CharacterLocomotionAnim;
  readonly grounded: boolean;
  readonly pointerLocked: boolean;
  readonly position: WorldCoordinatePoint;
  readonly location: PlayerLocationReadout;
  readonly elevator?: HudElevatorInteraction;
  readonly activeEscalatorDirection?: 'up' | 'down' | null;
  readonly onStaircase?: boolean;
  readonly mountedChunkCount?: number;
  readonly registeredChunkAdapterCount?: number;
}
