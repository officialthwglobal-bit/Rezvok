import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreatePlane } from '@babylonjs/core/Meshes/Builders/planeBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import { MALL_LOBBY_SPEC, MALL_SIGNAGE_COPY } from './config.ts';
import type { MallMaterialPalette } from './materials.ts';

export interface MallSignageResult {
  readonly root: TransformNode;
  readonly meshes: readonly AbstractMesh[];
  readonly shadowCasters: readonly AbstractMesh[];
  readonly materials: readonly PBRMaterial[];
  dispose: () => void;
}

function createSignMaterial(
  name: string,
  texture: DynamicTexture,
  scene: Scene,
  emissiveIntensity: number,
): PBRMaterial {
  const mat = new PBRMaterial(name, scene);
  mat.albedoTexture = texture;
  mat.albedoColor = new Color3(1, 1, 1);
  mat.emissiveTexture = texture;
  mat.emissiveColor = new Color3(emissiveIntensity, emissiveIntensity, emissiveIntensity);
  mat.roughness = 0.45;
  mat.metallic = 0.0;
  mat.backFaceCulling = true;
  return mat;
}

/**
 * Generates crisp text-based architectural wordmark signage texture (no invented logos).
 */
function createWordmarkSignTexture(
  name: string,
  title: string,
  subtitle: string,
  scene: Scene,
  theme: 'dark-bronze' | 'warm-stone',
): DynamicTexture {
  const width = 1024;
  const height = 256;
  const texture = new DynamicTexture(name, { width, height }, scene, true);
  const ctx = texture.getContext() as unknown as CanvasRenderingContext2D;

  const isDark = theme === 'dark-bronze';
  ctx.fillStyle = isDark ? '#1a1917' : '#26211c';
  ctx.fillRect(0, 0, width, height);

  // Subtle architectural border line
  ctx.strokeStyle = isDark ? '#b89b6a' : '#c6aa78';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, width - 36, height - 36);

  // Clean wide-tracked wordmark
  ctx.fillStyle = '#f5f1ea';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 94px "Inter", "Helvetica Neue", Arial, sans-serif';
  ctx.fillText(title.split('').join('  '), width / 2, height * 0.44);

  // Architectural subtitle line
  ctx.fillStyle = '#d4bc92';
  ctx.font = '500 26px "Inter", "Helvetica Neue", Arial, sans-serif';
  ctx.fillText(subtitle, width / 2, height * 0.77);

  texture.anisotropicFilteringLevel = 4;
  texture.update();
  return texture;
}

/**
 * Generates a high-contrast architectural lobby directory panel texture.
 */
function createDirectoryPanelTexture(scene: Scene): DynamicTexture {
  const width = 512;
  const height = 1024;
  const texture = new DynamicTexture('rezvok-directory-panel-tex', { width, height }, scene, true);
  const ctx = texture.getContext() as unknown as CanvasRenderingContext2D;

  // Architectural deep charcoal matte surface
  ctx.fillStyle = '#181b20';
  ctx.fillRect(0, 0, width, height);

  // Header accent band
  ctx.fillStyle = '#242932';
  ctx.fillRect(24, 24, width - 48, 184);

  // Thin warm bronze top accent bar
  ctx.fillStyle = '#c4a674';
  ctx.fillRect(24, 24, width - 48, 8);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f4f1eb';
  ctx.font = '600 34px "Inter", "Helvetica Neue", Arial, sans-serif';
  ctx.fillText(MALL_SIGNAGE_COPY.directoryHeader, 48, 96);

  ctx.fillStyle = '#c4a674';
  ctx.font = '500 22px "Inter", "Helvetica Neue", Arial, sans-serif';
  ctx.fillText(MALL_SIGNAGE_COPY.directorySubheader, 48, 152);

  // Wayfinding rows
  let cursorY = 278;
  for (const entry of MALL_SIGNAGE_COPY.directoryEntries) {
    ctx.fillStyle = '#20252d';
    ctx.fillRect(28, cursorY - 40, width - 56, 114);

    ctx.fillStyle = '#ece9e2';
    ctx.font = '600 21px "Inter", "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(entry.label, 48, cursorY - 4);

    const isOpen = entry.status === 'OPEN';
    ctx.fillStyle = isOpen ? '#86c5a3' : '#c4a674';
    ctx.font = '600 18px "Inter", "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(entry.status, 48, cursorY + 34);

    cursorY += 136;
  }

  // Footer note
  ctx.strokeStyle = '#333944';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(28, 860);
  ctx.lineTo(width - 28, 860);
  ctx.stroke();

  ctx.fillStyle = '#9aa3b2';
  ctx.font = '500 20px "Inter", "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('REZVOK.COM · ARCHITECTURAL LOBBY', 48, 920);

  texture.anisotropicFilteringLevel = 4;
  texture.update();
  return texture;
}

/**
 * Builds all architectural signage for Phase 2.2:
 * 1. Exterior entrance fascia wordmark sign above the cantilevered canopy
 * 2. Reception backdrop monolith sign inside the Main Lobby
 * 3. Two freestanding brushed-bronze Lobby Directory Totems
 */
export function buildMallSignage(
  scene: Scene,
  materials: MallMaterialPalette,
  parent: TransformNode,
): MallSignageResult {
  const root = new TransformNode('rezvok-mall-signage', scene);
  root.parent = parent;

  const meshes: AbstractMesh[] = [];
  const shadowCasters: AbstractMesh[] = [];
  const createdTextures: DynamicTexture[] = [];
  const createdMaterials: PBRMaterial[] = [];

  const register = (mesh: AbstractMesh, castShadow = false, receiveShadows = true) => {
    mesh.parent = root;
    mesh.receiveShadows = receiveShadows;
    meshes.push(mesh);
    if (castShadow) {
      shadowCasters.push(mesh);
    }
    return mesh;
  };

  const { entranceZ, exteriorSignY, reception, directoryTotemPositions } = MALL_LOBBY_SPEC;

  // 1. Exterior Entrance Fascia Sign (mounted prominently on the upper travertine frieze above canopy)
  const exteriorTex = createWordmarkSignTexture(
    'rezvok-exterior-sign-tex',
    MALL_SIGNAGE_COPY.exteriorPrimary,
    MALL_SIGNAGE_COPY.exteriorSubtitle,
    scene,
    'dark-bronze',
  );
  const exteriorMat = createSignMaterial('rezvok-exterior-sign-mat', exteriorTex, scene, 0.62);
  createdTextures.push(exteriorTex);
  createdMaterials.push(exteriorMat);

  const exteriorSignBacking = CreateBox(
    'signage-exterior-fascia-backing',
    { width: 9.4, height: 1.72, depth: 0.28 },
    scene,
  );
  exteriorSignBacking.position = new Vector3(0, exteriorSignY, entranceZ - 0.72);
  exteriorSignBacking.material = materials.darkBronze;
  register(exteriorSignBacking, true, true);

  const exteriorSignFace = CreatePlane(
    'signage-exterior-fascia-face',
    { width: 9.05, height: 1.54 },
    scene,
  );
  exteriorSignFace.position = new Vector3(0, exteriorSignY, entranceZ - 0.875);
  exteriorSignFace.material = exteriorMat;
  register(exteriorSignFace, false, false);

  // 2. Reception Backdrop Monolith Sign (centered on the walnut feature wall behind the counter)
  const receptionTex = createWordmarkSignTexture(
    'rezvok-reception-sign-tex',
    MALL_SIGNAGE_COPY.receptionTitle,
    MALL_SIGNAGE_COPY.receptionSubtitle,
    scene,
    'warm-stone',
  );
  const receptionMat = createSignMaterial('rezvok-reception-sign-mat', receptionTex, scene, 0.5);
  createdTextures.push(receptionTex);
  createdMaterials.push(receptionMat);

  const receptionSignBacking = CreateBox(
    'signage-reception-backing',
    { width: 3.9, height: 0.96, depth: 0.08 },
    scene,
  );
  receptionSignBacking.position = new Vector3(
    reception.centerX,
    2.65,
    reception.backdropZ - 0.25,
  );
  receptionSignBacking.material = materials.darkBronze;
  register(receptionSignBacking, false, true);

  const receptionSignFace = CreatePlane(
    'signage-reception-face',
    { width: 3.74, height: 0.86 },
    scene,
  );
  receptionSignFace.position = new Vector3(
    reception.centerX,
    2.65,
    reception.backdropZ - 0.305,
  );
  receptionSignFace.material = receptionMat;
  register(receptionSignFace, false, false);

  // 3. Twin Freestanding Architectural Lobby Directory Totems
  const directoryTex = createDirectoryPanelTexture(scene);
  const directoryMat = createSignMaterial('rezvok-directory-panel-mat', directoryTex, scene, 0.42);
  createdTextures.push(directoryTex);
  createdMaterials.push(directoryMat);

  for (let i = 0; i < directoryTotemPositions.length; i += 1) {
    const pos = directoryTotemPositions[i];
    if (!pos) continue;
    const label = pos.x < 0 ? 'west' : 'east';

    // Weighted travertine floor base plinth
    const basePlinth = CreateBox(
      `signage-totem-base-${label}`,
      { width: 1.28, height: 0.16, depth: 0.54 },
      scene,
    );
    basePlinth.position = new Vector3(pos.x, 0.08, pos.z);
    basePlinth.material = materials.travertineWall;
    register(basePlinth, true, true);

    // Brushed bronze monolith housing
    const bodyHeight = 2.48;
    const housing = CreateBox(
      `signage-totem-housing-${label}`,
      { width: 1.08, height: bodyHeight, depth: 0.24 },
      scene,
    );
    housing.position = new Vector3(pos.x, 0.16 + bodyHeight / 2, pos.z);
    housing.material = materials.darkBronze;
    register(housing, true, true);

    // Front directory graphic panel (facing south toward arriving visitors)
    const frontFace = CreatePlane(
      `signage-totem-front-${label}`,
      { width: 0.94, height: 1.98 },
      scene,
    );
    frontFace.position = new Vector3(pos.x, 1.48, pos.z - 0.128);
    frontFace.material = directoryMat;
    register(frontFace, false, false);

    // Rear directory graphic panel (facing north toward visitors leaving the lobby)
    const backFace = CreatePlane(
      `signage-totem-back-${label}`,
      { width: 0.94, height: 1.98 },
      scene,
    );
    backFace.position = new Vector3(pos.x, 1.48, pos.z + 0.128);
    backFace.rotation.y = Math.PI;
    backFace.material = directoryMat;
    register(backFace, false, false);

    // Subtle top architectural accent bar
    const topLight = CreateBox(
      `signage-totem-top-light-${label}`,
      { width: 0.92, height: 0.04, depth: 0.18 },
      scene,
    );
    topLight.position = new Vector3(pos.x, 0.16 + bodyHeight + 0.02, pos.z);
    topLight.material = materials.warmLightStrip;
    register(topLight, false, false);
  }

  const dispose = () => {
    for (const tex of createdTextures) {
      tex.dispose();
    }
    for (const mat of createdMaterials) {
      mat.dispose();
    }
  };

  return {
    root,
    meshes,
    shadowCasters,
    materials: createdMaterials,
    dispose,
  };
}
