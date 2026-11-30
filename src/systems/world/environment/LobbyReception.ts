import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import { MALL_LOBBY_SPEC } from './config.ts';
import type { MallSectionResult } from './MallEntrance.ts';
import type { MallMaterialPalette } from './materials.ts';

/**
 * Builds the physical 3D Reception / Information Counter and its architectural
 * backdrop monolith and suspended linear pendant fixture in the Main Lobby.
 */
export function buildLobbyReception(
  scene: Scene,
  materials: MallMaterialPalette,
  parent: TransformNode,
): MallSectionResult {
  const root = new TransformNode('rezvok-lobby-reception', scene);
  root.parent = parent;

  const meshes: AbstractMesh[] = [];
  const shadowCasters: AbstractMesh[] = [];

  const register = (mesh: AbstractMesh, castShadow = false, receiveShadows = true) => {
    mesh.parent = root;
    mesh.receiveShadows = receiveShadows;
    meshes.push(mesh);
    if (castShadow) {
      shadowCasters.push(mesh);
    }
    return mesh;
  };

  const { centerX, centerZ, width, depth, counterHeight, backdropZ } = MALL_LOBBY_SPEC.reception;
  const { ceilingHeight } = MALL_LOBBY_SPEC;

  // 1. Subtle floor contact shadow + recessed bronze toe-kick plinth + warm under-counter glow strip
  const counterShadow = CreateBox(
    'reception-contact-shadow',
    { width: width + 0.35, height: 0.008, depth: depth + 0.35 },
    scene,
  );
  counterShadow.position = new Vector3(centerX, 0.02, centerZ);
  counterShadow.material = materials.contactShadow;
  register(counterShadow, false, false);

  const toeKick = CreateBox(
    'reception-toe-kick',
    { width: width - 0.34, height: 0.14, depth: depth - 0.24 },
    scene,
  );
  toeKick.position = new Vector3(centerX, 0.07, centerZ);
  toeKick.material = materials.darkBronze;
  register(toeKick, false, true);

  const underGlow = CreateBox(
    'reception-under-glow',
    { width: width - 0.2, height: 0.04, depth: 0.06 },
    scene,
  );
  underGlow.position = new Vector3(centerX, 0.12, centerZ - depth / 2 + 0.06);
  underGlow.material = materials.warmLightStrip;
  register(underGlow, false, false);

  // 2. Main sculpted marble/limestone counter body
  const mainBodyHeight = counterHeight - 0.18;
  const mainBody = CreateBox(
    'reception-main-body',
    { width: width - 1.1, height: mainBodyHeight, depth: depth - 0.14 },
    scene,
  );
  mainBody.position = new Vector3(centerX - 0.45, 0.14 + mainBodyHeight / 2, centerZ);
  mainBody.material = materials.marbleCounter;
  register(mainBody, true, true);

  // Accessible lower concierge wing on the east side of the reception desk
  const lowWingHeight = 0.64;
  const lowWing = CreateBox(
    'reception-accessible-wing',
    { width: 1.25, height: lowWingHeight, depth: depth - 0.22 },
    scene,
  );
  lowWing.position = new Vector3(centerX + width / 2 - 0.62, 0.14 + lowWingHeight / 2, centerZ + 0.04);
  lowWing.material = materials.marbleCounter;
  register(lowWing, true, true);

  const lowWingTop = CreateBox(
    'reception-accessible-ledge',
    { width: 1.32, height: 0.06, depth: depth - 0.14 },
    scene,
  );
  lowWingTop.position = new Vector3(centerX + width / 2 - 0.62, 0.14 + lowWingHeight + 0.03, centerZ + 0.04);
  lowWingTop.material = materials.warmOak;
  register(lowWingTop, true, true);

  // Cantilevered warm oak transaction counter top capping the main reception desk
  const transactionLedge = CreateBox(
    'reception-transaction-ledge',
    { width: width - 0.96, height: 0.08, depth: depth + 0.08 },
    scene,
  );
  transactionLedge.position = new Vector3(centerX - 0.45, counterHeight + 0.02, centerZ - 0.02);
  transactionLedge.material = materials.warmOak;
  register(transactionLedge, true, true);

  // Architectural bronze vertical accent ribs framing the front marble apron
  const frontFaceZ = centerZ - (depth - 0.14) / 2 - 0.025;
  const ribSpanStart = centerX - (width - 1.1) / 2 - 0.45 + 0.28;
  const ribCount = 9;
  const ribSpacing = (width - 1.66) / (ribCount - 1);
  for (let i = 0; i < ribCount; i += 1) {
    const rib = CreateBox(
      `reception-front-rib-${i}`,
      { width: 0.055, height: mainBodyHeight - 0.16, depth: 0.05 },
      scene,
    );
    rib.position = new Vector3(ribSpanStart + i * ribSpacing, 0.14 + mainBodyHeight / 2, frontFaceZ);
    rib.material = materials.darkBronze;
    register(rib, false, true);
  }

  // Horizontal bronze reveal channel beneath the cantilevered transaction ledge
  const topReveal = CreateBox(
    'reception-top-reveal',
    { width: width - 1.04, height: 0.05, depth: depth - 0.08 },
    scene,
  );
  topReveal.position = new Vector3(centerX - 0.45, counterHeight - 0.03, centerZ);
  topReveal.material = materials.darkBronze;
  register(topReveal, false, true);

  // 3. Minimal static concierge counter terminals (architectural desk fixtures, no NPCs)
  for (const offsetX of [-1.45, 0.55]) {
    const standBase = CreateBox(
      `reception-terminal-base-${offsetX}`,
      { width: 0.24, height: 0.03, depth: 0.2 },
      scene,
    );
    standBase.position = new Vector3(centerX + offsetX, counterHeight + 0.075, centerZ + 0.22);
    standBase.material = materials.darkBronze;
    register(standBase, false, true);

    const standNeck = CreateBox(
      `reception-terminal-neck-${offsetX}`,
      { width: 0.06, height: 0.22, depth: 0.06 },
      scene,
    );
    standNeck.position = new Vector3(centerX + offsetX, counterHeight + 0.18, centerZ + 0.24);
    standNeck.material = materials.darkBronze;
    register(standNeck, false, true);

    const monitorHousing = CreateBox(
      `reception-terminal-monitor-${offsetX}`,
      { width: 0.56, height: 0.34, depth: 0.04 },
      scene,
    );
    monitorHousing.position = new Vector3(centerX + offsetX, counterHeight + 0.34, centerZ + 0.2);
    monitorHousing.rotation.x = -0.18;
    monitorHousing.material = materials.darkBronze;
    register(monitorHousing, true, true);

    const screenFace = CreateBox(
      `reception-terminal-screen-${offsetX}`,
      { width: 0.5, height: 0.28, depth: 0.02 },
      scene,
    );
    screenFace.position = new Vector3(centerX + offsetX, counterHeight + 0.34, centerZ + 0.225);
    screenFace.rotation.x = -0.18;
    screenFace.material = materials.monitorScreen;
    register(screenFace, false, false);
  }

  // 4. Architectural Reception Backdrop Monolith (behind the counter at z = backdropZ)
  const monolithWidth = 4.8;
  const monolithHeight = 3.7;
  const monolithDepth = 0.42;

  const monolithCore = CreateBox(
    'reception-backdrop-monolith',
    { width: monolithWidth, height: monolithHeight, depth: monolithDepth },
    scene,
  );
  monolithCore.position = new Vector3(centerX, monolithHeight / 2, backdropZ);
  monolithCore.material = materials.flutedWalnut;
  register(monolithCore, true, true);

  // Travertine outer frame wrapping the walnut backdrop monolith
  for (const side of [-1, 1] as const) {
    const framePier = CreateBox(
      `reception-backdrop-pier-${side < 0 ? 'west' : 'east'}`,
      { width: 0.32, height: monolithHeight + 0.18, depth: monolithDepth + 0.14 },
      scene,
    );
    framePier.position = new Vector3(
      centerX + side * (monolithWidth / 2 + 0.14),
      (monolithHeight + 0.18) / 2,
      backdropZ,
    );
    framePier.material = materials.travertineWall;
    register(framePier, true, true);
  }

  const backdropCap = CreateBox(
    'reception-backdrop-cap',
    { width: monolithWidth + 0.62, height: 0.24, depth: monolithDepth + 0.18 },
    scene,
  );
  backdropCap.position = new Vector3(centerX, monolithHeight + 0.12, backdropZ);
  backdropCap.material = materials.travertineWall;
  register(backdropCap, true, true);

  // Subtle backlit warm vertical light bars flanking the walnut monolith face
  for (const side of [-1, 1] as const) {
    const sideGlow = CreateBox(
      `reception-backdrop-glow-${side < 0 ? 'west' : 'east'}`,
      { width: 0.05, height: monolithHeight - 0.35, depth: 0.05 },
      scene,
    );
    sideGlow.position = new Vector3(
      centerX + side * (monolithWidth / 2 - 0.12),
      monolithHeight / 2,
      backdropZ - monolithDepth / 2 - 0.01,
    );
    sideGlow.material = materials.warmLightStrip;
    register(sideGlow, false, false);
  }

  // 5. Suspended Architectural Linear Pendant Fixture directly above the reception counter
  const pendantY = 4.65;
  const pendantLength = width + 0.5;
  const pendantBody = CreateBox(
    'reception-pendant-frame',
    { width: pendantLength, height: 0.16, depth: 0.52 },
    scene,
  );
  pendantBody.position = new Vector3(centerX, pendantY, centerZ);
  pendantBody.material = materials.darkBronze;
  register(pendantBody, false, true);

  const pendantDiffuser = CreateBox(
    'reception-pendant-diffuser',
    { width: pendantLength - 0.24, height: 0.05, depth: 0.34 },
    scene,
  );
  pendantDiffuser.position = new Vector3(centerX, pendantY - 0.08, centerZ);
  pendantDiffuser.material = materials.warmLightStrip;
  register(pendantDiffuser, false, false);

  // Slender steel suspension rods anchoring the pendant cleanly to the atrium beams
  const rodHeight = ceilingHeight + 0.1 - pendantY;
  for (const offsetX of [-pendantLength / 2 + 0.6, pendantLength / 2 - 0.6]) {
    const rod = CreateCylinder(
      `reception-pendant-rod-${offsetX < 0 ? 'west' : 'east'}`,
      { height: rodHeight, diameter: 0.035, tessellation: 8 },
      scene,
    );
    rod.position = new Vector3(centerX + offsetX, pendantY + rodHeight / 2, centerZ);
    rod.material = materials.brushedSteel;
    register(rod, false, false);
  }

  return { root, meshes, shadowCasters };
}
