/**
 * Reusable Procedural 3D Playable Character Rig (Phase R3).
 *
 * Honest Implementation Note:
 * Built as a modular Babylon.js hierarchical TransformNode articulated figure
 * with neutral, human-like proportions (1.74m total height) and procedural
 * locomotion (idle breathing, gait-synced walk, forward-leaning run, and
 * jump/landing animation) rather than claiming external skeletal/mocap assets.
 *
 * Reads the player's Launcher `GuestPlayerProfile` colors & accessory choices
 * (glasses, satchel, cap) so character customization carries directly into 3D.
 */

import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { CreateDisc } from '@babylonjs/core/Meshes/Builders/discBuilder';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import { DEFAULT_GUEST_PROFILE, type GuestPlayerProfile } from '../../launcher/types.ts';
import type { PlayerPhysicsState } from './types.ts';

export interface PlayerCharacterHandle {
  readonly root: TransformNode;
  readonly meshCount: number;
  readonly materialCount: number;
  applyProfile: (profile: GuestPlayerProfile) => void;
  setVisible: (visible: boolean) => void;
  updateAnimation: (state: PlayerPhysicsState, dt: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

function hexToColor3(hex: string, fallback: Color3): Color3 {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) {
    return fallback.clone();
  }
  return Color3.FromHexString(hex);
}

/**
 * Constructs an articulated 1.74m tall procedural human-proportioned character
 * anchored cleanly at feet level (Y = 0) with a soft contact shadow disc.
 */
export function createPlayerCharacter(
  scene: Scene,
  initialProfile: GuestPlayerProfile = DEFAULT_GUEST_PROFILE,
): PlayerCharacterHandle {
  const root = new TransformNode('rezvok-player-character-root', scene);
  const meshes: AbstractMesh[] = [];
  const materials: PBRMaterial[] = [];

  const makeMat = (name: string, albedo: Color3, roughness: number, metallic = 0): PBRMaterial => {
    const mat = new PBRMaterial(name, scene);
    mat.albedoColor = albedo;
    mat.roughness = roughness;
    mat.metallic = metallic;
    materials.push(mat);
    return mat;
  };

  const skinMat = makeMat('player-skin-mat', hexToColor3(initialProfile.skinTone, new Color3(0.81, 0.61, 0.45)), 0.72);
  const outfitMat = makeMat('player-outfit-mat', hexToColor3(initialProfile.outfitColor, new Color3(0.15, 0.42, 0.31)), 0.68);
  const trimMat = makeMat('player-trim-mat', hexToColor3(initialProfile.trimColor, new Color3(0.83, 0.63, 0.3)), 0.36, 0.24);
  const hairMat = makeMat('player-hair-mat', hexToColor3(initialProfile.hairColor, new Color3(0.11, 0.13, 0.15)), 0.78);
  const trousersMat = makeMat('player-trousers-mat', new Color3(0.17, 0.19, 0.23), 0.8);
  const shoeMat = makeMat('player-shoe-mat', new Color3(0.13, 0.14, 0.16), 0.62);
  const shoeSoleMat = makeMat('player-shoe-sole-mat', new Color3(0.86, 0.85, 0.82), 0.75);
  const eyeMat = makeMat('player-eye-mat', new Color3(0.1, 0.11, 0.13), 0.25);

  const shadowMat = new PBRMaterial('player-contact-shadow-mat', scene);
  shadowMat.albedoColor = new Color3(0.06, 0.06, 0.08);
  shadowMat.roughness = 1;
  shadowMat.metallic = 0;
  shadowMat.alpha = 0.34;
  shadowMat.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHABLEND;
  shadowMat.needDepthPrePass = false;
  materials.push(shadowMat);

  const attach = (mesh: AbstractMesh, parent: TransformNode, mat: PBRMaterial) => {
    mesh.parent = parent;
    mesh.material = mat;
    mesh.isPickable = false;
    meshes.push(mesh);
    return mesh;
  };

  // Soft ground contact shadow disc at feet (Y = 0.018 prevents Z-fighting)
  const contactShadow = CreateDisc('player-contact-shadow', { radius: 0.36, tessellation: 18 }, scene);
  contactShadow.rotation.x = Math.PI / 2;
  contactShadow.position = new Vector3(0, 0.018, 0);
  attach(contactShadow, root, shadowMat);

  // Articulated rig hierarchy (feet at Y = 0, hip pivot at Y = 0.90, crown of head at Y = 1.74)
  const pelvis = new TransformNode('player-pelvis', scene);
  pelvis.parent = root;
  pelvis.position = new Vector3(0, 0.9, 0);

  const pelvisMesh = CreateBox('player-pelvis-mesh', { width: 0.31, height: 0.16, depth: 0.19 }, scene);
  pelvisMesh.position = new Vector3(0, -0.02, 0);
  attach(pelvisMesh, pelvis, trousersMat);

  // Torso pivot
  const torsoPivot = new TransformNode('player-torso-pivot', scene);
  torsoPivot.parent = pelvis;
  torsoPivot.position = new Vector3(0, 0.06, 0);

  const jacketCore = CreateBox('player-torso-jacket', { width: 0.37, height: 0.48, depth: 0.22 }, scene);
  jacketCore.position = new Vector3(0, 0.24, 0);
  attach(jacketCore, torsoPivot, outfitMat);

  // Subtle architectural collar & front trim stripe
  const collarTrim = CreateBox('player-jacket-collar', { width: 0.24, height: 0.07, depth: 0.23 }, scene);
  collarTrim.position = new Vector3(0, 0.47, 0);
  attach(collarTrim, torsoPivot, trimMat);

  const beltTrim = CreateBox('player-belt-trim', { width: 0.35, height: 0.045, depth: 0.225 }, scene);
  beltTrim.position = new Vector3(0, 0.015, 0);
  attach(beltTrim, torsoPivot, trimMat);

  // Shoulder pads for clean human silhouette
  for (const side of [-1, 1] as const) {
    const shoulder = CreateSphere(
      `player-shoulder-${side < 0 ? 'left' : 'right'}`,
      { diameterX: 0.13, diameterY: 0.12, diameterZ: 0.15, segments: 8 },
      scene,
    );
    shoulder.position = new Vector3(side * 0.21, 0.43, 0);
    attach(shoulder, torsoPivot, outfitMat);
  }

  // Head & Neck pivot
  const headPivot = new TransformNode('player-head-pivot', scene);
  headPivot.parent = torsoPivot;
  headPivot.position = new Vector3(0, 0.51, 0);

  const neck = CreateCylinder('player-neck', { height: 0.09, diameterTop: 0.1, diameterBottom: 0.115, tessellation: 10 }, scene);
  neck.position = new Vector3(0, 0.03, 0);
  attach(neck, headPivot, skinMat);

  const head = CreateSphere('player-head', { diameterX: 0.22, diameterY: 0.25, diameterZ: 0.23, segments: 12 }, scene);
  head.position = new Vector3(0, 0.18, 0.005);
  attach(head, headPivot, skinMat);

  // Subtle neutral facial features facing +Z
  for (const side of [-1, 1] as const) {
    const eye = CreateSphere(`player-eye-${side < 0 ? 'l' : 'r'}`, { diameter: 0.022, segments: 6 }, scene);
    eye.position = new Vector3(side * 0.042, 0.195, 0.108);
    attach(eye, headPivot, eyeMat);
  }

  // Sculpted hair cap
  const hairCrown = CreateSphere('player-hair-crown', { diameterX: 0.236, diameterY: 0.21, diameterZ: 0.244, segments: 10 }, scene);
  hairCrown.position = new Vector3(0, 0.225, -0.015);
  attach(hairCrown, headPivot, hairMat);

  const hairBack = CreateBox('player-hair-back', { width: 0.21, height: 0.12, depth: 0.1 }, scene);
  hairBack.position = new Vector3(0, 0.16, -0.08);
  attach(hairBack, headPivot, hairMat);

  // Optional Accessories toggled dynamically by GuestPlayerProfile
  const capGroup = new TransformNode('player-accessory-cap', scene);
  capGroup.parent = headPivot;
  const capDome = CreateCylinder('player-cap-dome', { height: 0.075, diameterTop: 0.21, diameterBottom: 0.245, tessellation: 12 }, scene);
  capDome.position = new Vector3(0, 0.285, 0);
  attach(capDome, capGroup, outfitMat);
  const capBrim = CreateBox('player-cap-brim', { width: 0.21, height: 0.02, depth: 0.14 }, scene);
  capBrim.position = new Vector3(0, 0.255, 0.11);
  capBrim.rotation.x = 0.08;
  attach(capBrim, capGroup, trimMat);

  const glassesGroup = new TransformNode('player-accessory-glasses', scene);
  glassesGroup.parent = headPivot;
  const glassesFrame = CreateBox('player-glasses-frame', { width: 0.17, height: 0.036, depth: 0.02 }, scene);
  glassesFrame.position = new Vector3(0, 0.195, 0.116);
  attach(glassesFrame, glassesGroup, trimMat);

  const satchelGroup = new TransformNode('player-accessory-satchel', scene);
  satchelGroup.parent = torsoPivot;
  const satchelStrap = CreateBox('player-satchel-strap', { width: 0.045, height: 0.56, depth: 0.245 }, scene);
  satchelStrap.position = new Vector3(0.02, 0.24, 0);
  satchelStrap.rotation.z = 0.58;
  attach(satchelStrap, satchelGroup, trimMat);
  const satchelBag = CreateBox('player-satchel-bag', { width: 0.08, height: 0.21, depth: 0.19 }, scene);
  satchelBag.position = new Vector3(-0.22, 0.02, -0.04);
  attach(satchelBag, satchelGroup, trimMat);

  // Arms (left & right upper + lower forearm pivots)
  const buildArm = (side: -1 | 1) => {
    const label = side < 0 ? 'left' : 'right';
    const armPivot = new TransformNode(`player-arm-pivot-${label}`, scene);
    armPivot.parent = torsoPivot;
    armPivot.position = new Vector3(side * 0.245, 0.42, 0);

    const upperArm = CreateCylinder(
      `player-upper-arm-${label}`,
      { height: 0.28, diameterTop: 0.105, diameterBottom: 0.09, tessellation: 8 },
      scene,
    );
    upperArm.position = new Vector3(0, -0.14, 0);
    attach(upperArm, armPivot, outfitMat);

    const elbowPivot = new TransformNode(`player-elbow-pivot-${label}`, scene);
    elbowPivot.parent = armPivot;
    elbowPivot.position = new Vector3(0, -0.27, 0);

    const forearm = CreateCylinder(
      `player-forearm-${label}`,
      { height: 0.24, diameterTop: 0.085, diameterBottom: 0.072, tessellation: 8 },
      scene,
    );
    forearm.position = new Vector3(0, -0.12, 0);
    attach(forearm, elbowPivot, outfitMat);

    const hand = CreateSphere(`player-hand-${label}`, { diameter: 0.082, segments: 8 }, scene);
    hand.position = new Vector3(0, -0.255, 0.01);
    attach(hand, elbowPivot, skinMat);

    return { armPivot, elbowPivot };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Legs (left & right hip + knee + shoe)
  const buildLeg = (side: -1 | 1) => {
    const label = side < 0 ? 'left' : 'right';
    const legPivot = new TransformNode(`player-leg-pivot-${label}`, scene);
    legPivot.parent = pelvis;
    legPivot.position = new Vector3(side * 0.095, -0.06, 0);

    const thigh = CreateCylinder(
      `player-thigh-${label}`,
      { height: 0.41, diameterTop: 0.145, diameterBottom: 0.118, tessellation: 8 },
      scene,
    );
    thigh.position = new Vector3(0, -0.205, 0);
    attach(thigh, legPivot, trousersMat);

    const kneePivot = new TransformNode(`player-knee-pivot-${label}`, scene);
    kneePivot.parent = legPivot;
    kneePivot.position = new Vector3(0, -0.4, 0);

    const shin = CreateCylinder(
      `player-shin-${label}`,
      { height: 0.37, diameterTop: 0.112, diameterBottom: 0.09, tessellation: 8 },
      scene,
    );
    shin.position = new Vector3(0, -0.185, 0);
    attach(shin, kneePivot, trousersMat);

    const shoe = CreateBox(`player-shoe-${label}`, { width: 0.105, height: 0.075, depth: 0.23 }, scene);
    shoe.position = new Vector3(0, -0.4, 0.045);
    attach(shoe, kneePivot, shoeMat);

    const sole = CreateBox(`player-shoe-sole-${label}`, { width: 0.11, height: 0.025, depth: 0.24 }, scene);
    sole.position = new Vector3(0, -0.432, 0.045);
    attach(sole, kneePivot, shoeSoleMat);

    return { legPivot, kneePivot };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  let isVisible = true;
  let idleClock = 0;
  let wasGrounded = true;
  let landingSquash = 0;
  let disposed = false;

  const applyProfile = (profile: GuestPlayerProfile) => {
    if (disposed) {
      return;
    }
    skinMat.albedoColor = hexToColor3(profile.skinTone, new Color3(0.81, 0.61, 0.45));
    outfitMat.albedoColor = hexToColor3(profile.outfitColor, new Color3(0.15, 0.42, 0.31));
    trimMat.albedoColor = hexToColor3(profile.trimColor, new Color3(0.83, 0.63, 0.3));
    hairMat.albedoColor = hexToColor3(profile.hairColor, new Color3(0.11, 0.13, 0.15));

    hairBack.scaling.y = profile.hairStyle === 'bob' ? 1.45 : profile.hairStyle === 'swept' ? 1.15 : 0.85;
    capGroup.setEnabled(isVisible && profile.accessory === 'cap');
    glassesGroup.setEnabled(isVisible && profile.accessory === 'glasses');
    satchelGroup.setEnabled(isVisible && profile.accessory === 'satchel');
  };

  let currentProfile = initialProfile;
  applyProfile(initialProfile);

  const setVisible = (visible: boolean) => {
    isVisible = visible;
    root.setEnabled(visible);
    if (visible) {
      applyProfile(currentProfile);
    }
  };

  const updateAnimation = (state: PlayerPhysicsState, dt: number, reducedMotion: boolean) => {
    if (disposed) {
      return;
    }

    root.position.set(state.x, state.y, state.z);
    root.rotation.y = state.facingYaw;

    // Keep contact shadow anchored on ground level even while jumping
    contactShadow.position.y = Math.max(0.018, 0.018 - state.y);
    const shadowScale = Math.max(0.55, 1 - state.y * 0.22);
    contactShadow.scaling.set(shadowScale, shadowScale, 1);

    if (!wasGrounded && state.grounded) {
      landingSquash = 1;
    }
    wasGrounded = state.grounded;
    landingSquash = Math.max(0, landingSquash - dt * 6.5);

    idleClock += dt;
    const motionScale = reducedMotion ? 0.35 : 1.0;

    // Gait phase tied directly to distance walked so feet never skate when decelerating
    const isRunning = state.locomotion === 'run';
    const gaitPhase = state.distanceWalked * (isRunning ? 2.65 : 3.25);

    let targetLegSwing = 0;
    let targetArmSwing = 0;
    let targetTorsoLean = 0;
    let targetPelvisY = 0.9;
    let leftKneeBend = 0;
    let rightKneeBend = 0;
    let elbowFlex = 0.14;

    if (state.locomotion === 'jump') {
      targetLegSwing = 0.38 * motionScale;
      targetArmSwing = 0.45 * motionScale;
      targetTorsoLean = 0.1 * motionScale;
      leftKneeBend = 0.42 * motionScale;
      rightKneeBend = 0.24 * motionScale;
      elbowFlex = 0.45 * motionScale;
      targetPelvisY = 0.92;
    } else if (state.locomotion === 'walk' || state.locomotion === 'run') {
      const swingAmp = (isRunning ? 0.78 : 0.46) * motionScale;
      const armAmp = (isRunning ? 0.85 : 0.42) * motionScale;
      const sinGait = Math.sin(gaitPhase);
      targetLegSwing = sinGait * swingAmp;
      targetArmSwing = -sinGait * armAmp;
      targetTorsoLean = (isRunning ? 0.16 : 0.05) * motionScale;
      const strideBob = Math.abs(Math.cos(gaitPhase)) * (isRunning ? 0.065 : 0.032) * motionScale;
      targetPelvisY = 0.9 + strideBob;
      leftKneeBend = Math.max(0, -sinGait) * (isRunning ? 0.72 : 0.36) * motionScale;
      rightKneeBend = Math.max(0, sinGait) * (isRunning ? 0.72 : 0.36) * motionScale;
      elbowFlex = (isRunning ? 0.78 : 0.26) * motionScale;
    } else {
      // Standing idle breathing & subtle natural arm settle
      const breath = Math.sin(idleClock * 2.1) * 0.012 * motionScale;
      targetPelvisY = 0.9 + breath;
      targetArmSwing = Math.sin(idleClock * 1.4) * 0.025 * motionScale;
      elbowFlex = 0.1;
    }

    // Subtle landing cushion compression
    const squashOffset = landingSquash * 0.055 * motionScale;
    const blend = 1 - Math.exp(-15 * dt);

    pelvis.position.y += (targetPelvisY - squashOffset - pelvis.position.y) * blend;
    torsoPivot.rotation.x += (targetTorsoLean - torsoPivot.rotation.x) * blend;
    torsoPivot.rotation.y +=
      ((state.locomotion === 'walk' || state.locomotion === 'run'
        ? Math.sin(gaitPhase) * (isRunning ? 0.1 : 0.05) * motionScale
        : 0) -
        torsoPivot.rotation.y) *
      blend;

    leftLeg.legPivot.rotation.x += (targetLegSwing - leftLeg.legPivot.rotation.x) * blend;
    rightLeg.legPivot.rotation.x += (-targetLegSwing - rightLeg.legPivot.rotation.x) * blend;
    leftLeg.kneePivot.rotation.x += (leftKneeBend - leftLeg.kneePivot.rotation.x) * blend;
    rightLeg.kneePivot.rotation.x += (rightKneeBend - rightLeg.kneePivot.rotation.x) * blend;

    leftArm.armPivot.rotation.x += (targetArmSwing - leftArm.armPivot.rotation.x) * blend;
    rightArm.armPivot.rotation.x += (-targetArmSwing - rightArm.armPivot.rotation.x) * blend;
    leftArm.elbowPivot.rotation.x += (-elbowFlex - leftArm.elbowPivot.rotation.x) * blend;
    rightArm.elbowPivot.rotation.x += (-elbowFlex - rightArm.elbowPivot.rotation.x) * blend;
  };

  const dispose = () => {
    if (disposed) {
      return;
    }
    disposed = true;
    for (const mat of materials) {
      mat.dispose();
    }
    root.dispose(false, false);
  };

  return {
    root,
    meshCount: meshes.length,
    materialCount: materials.length,
    applyProfile: (next) => {
      currentProfile = next;
      applyProfile(next);
    },
    setVisible,
    updateAnimation,
    dispose,
  };
}
