import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type NpcHairStyleId =
  | 'short'
  | 'side_part'
  | 'crop'
  | 'side_swept'
  | 'fringe'
  | 'neat_short'
  | 'textured_crop';

export type NpcTopKind = 'hoodie' | 'shirt' | 'sweater' | 'jacket' | 'tshirt';

export interface NpcAppearanceSpec {
  castId: string;
  label: string;
  hairStyle: NpcHairStyleId;
  hairHex: string;
  topKind: NpcTopKind;
  topHex: string;
  innerHex?: string;
  pantsHex: string;
  shoeHex: string;
  soleHex: string;
  skinHex: string;
  shortSleeve?: boolean;
}

/**
 * Exact 12 unique male R15 NPCs for KIBOVERSE — Harga Kebohongan (PDF Page 2).
 * Kibo and Lumi are NEVER listed here and NEVER modified by this module.
 */
export const HARGA_KEBOHONGAN_NPC_SPECS: Record<string, NpcAppearanceSpec> = {
  npc_hk_01: {
    castId: 'npc_hk_01',
    label: 'Pria Berbohong',
    hairStyle: 'short',
    hairHex: '#1E1D21',
    topKind: 'hoodie',
    topHex: '#7A8088',
    pantsHex: '#1E2026',
    shoeHex: '#F0F1F4',
    soleHex: '#C9CDD4',
    skinHex: '#ECC0A3',
  },
  npc_hk_02: {
    castId: 'npc_hk_02',
    label: 'Lawan Bicara',
    hairStyle: 'side_part',
    hairHex: '#3A281E',
    topKind: 'shirt',
    topHex: '#84B1D9',
    pantsHex: '#D8C7A6',
    shoeHex: '#5C3B24',
    soleHex: '#382315',
    skinHex: '#ECC0A3',
  },
  npc_hk_03: {
    castId: 'npc_hk_03',
    label: 'Antrean 1',
    hairStyle: 'crop',
    hairHex: '#2C221E',
    topKind: 'sweater',
    topHex: '#7D9B7E',
    pantsHex: '#5D4332',
    shoeHex: '#F0F1F4',
    soleHex: '#C9CDD4',
    skinHex: '#ECC0A3',
  },
  npc_hk_04: {
    castId: 'npc_hk_04',
    label: 'Antrean 2',
    hairStyle: 'side_swept',
    hairHex: '#221C1A',
    topKind: 'jacket',
    topHex: '#3D5E87',
    innerHex: '#ECEAE4',
    pantsHex: '#1F2126',
    shoeHex: '#22242A',
    soleHex: '#434852',
    skinHex: '#ECC0A3',
  },
  npc_hk_05: {
    castId: 'npc_hk_05',
    label: 'Antrean 3',
    hairStyle: 'fringe',
    hairHex: '#4A3423',
    topKind: 'tshirt',
    topHex: '#D6A538',
    pantsHex: '#666C75',
    shoeHex: '#F0F1F4',
    soleHex: '#C9CDD4',
    skinHex: '#ECC0A3',
    shortSleeve: true,
  },
  npc_hk_06: {
    castId: 'npc_hk_06',
    label: 'Antrean 4',
    hairStyle: 'neat_short',
    hairHex: '#1D1B1A',
    topKind: 'hoodie',
    topHex: '#243452',
    pantsHex: '#D6C6A7',
    shoeHex: '#8A9099',
    soleHex: '#EAECEF',
    skinHex: '#ECC0A3',
  },
  npc_hk_07: {
    castId: 'npc_hk_07',
    label: 'Antrean 5',
    hairStyle: 'side_part',
    hairHex: '#36261C',
    topKind: 'shirt',
    topHex: '#F0EFEA',
    pantsHex: '#5A402E',
    shoeHex: '#472E1E',
    soleHex: '#2B1B12',
    skinHex: '#ECC0A3',
  },
  npc_hk_08: {
    castId: 'npc_hk_08',
    label: 'Antrean 6',
    hairStyle: 'textured_crop',
    hairHex: '#2B201B',
    topKind: 'sweater',
    topHex: '#7B2B33',
    pantsHex: '#1E2024',
    shoeHex: '#F0F1F4',
    soleHex: '#C9CDD4',
    skinHex: '#ECC0A3',
  },
  npc_hk_09: {
    castId: 'npc_hk_09',
    label: 'Pejalan Kaki 1',
    hairStyle: 'short',
    hairHex: '#29211E',
    topKind: 'tshirt',
    topHex: '#E5D7BE',
    pantsHex: '#3E5D82',
    shoeHex: '#8B9098',
    soleHex: '#EAECEF',
    skinHex: '#ECC0A3',
    shortSleeve: true,
  },
  npc_hk_10: {
    castId: 'npc_hk_10',
    label: 'Pejalan Kaki 2',
    hairStyle: 'fringe',
    hairHex: '#211D1B',
    topKind: 'jacket',
    topHex: '#2E4F3A',
    innerHex: '#ECEAE4',
    pantsHex: '#60666E',
    shoeHex: '#1F2125',
    soleHex: '#3C4048',
    skinHex: '#ECC0A3',
  },
  npc_hk_11: {
    castId: 'npc_hk_11',
    label: 'Pengunjung Toko',
    hairStyle: 'neat_short',
    hairHex: '#3B281E',
    topKind: 'shirt',
    topHex: '#6D4C37',
    pantsHex: '#23304A',
    shoeHex: '#3A271B',
    soleHex: '#241811',
    skinHex: '#ECC0A3',
  },
  npc_hk_12: {
    castId: 'npc_hk_12',
    label: 'Pejalan Kaki 3',
    hairStyle: 'side_swept',
    hairHex: '#2E241F',
    topKind: 'sweater',
    topHex: '#7BAAD0',
    pantsHex: '#1E2024',
    shoeHex: '#F0F1F4',
    soleHex: '#C9CDD4',
    skinHex: '#ECC0A3',
  },
};

export function getNpcAppearanceSpec(castId: string): NpcAppearanceSpec | null {
  return HARGA_KEBOHONGAN_NPC_SPECS[castId] ?? null;
}

const garmentTexCache = new Map<string, THREE.CanvasTexture>();

function makeGarmentCanvas(w: number, h: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function adjustHex(hex: string, delta: number): string {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  hsl.l = Math.max(0.03, Math.min(0.96, hsl.l + delta));
  c.setHSL(hsl.h, hsl.s, hsl.l);
  return `#${c.getHexString()}`;
}

function getNpcTopTexture(spec: NpcAppearanceSpec): THREE.CanvasTexture | null {
  const key = `top_${spec.castId}`;
  const cached = garmentTexCache.get(key);
  if (cached) return cached;
  const c = makeGarmentCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = spec.topHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle fabric weave micro-texture
  const dark = adjustHex(spec.topHex, -0.06);
  const deeper = adjustHex(spec.topHex, -0.14);
  const light = adjustHex(spec.topHex, 0.08);
  ctx.fillStyle = dark;
  for (let y = 0; y < 256; y += 6) {
    ctx.globalAlpha = spec.topKind === 'sweater' ? 0.22 : 0.08;
    ctx.fillRect(0, y, 256, 2);
  }
  ctx.globalAlpha = 1;

  if (spec.topKind === 'hoodie') {
    // Bottom rib hem
    ctx.fillStyle = deeper;
    ctx.fillRect(0, 224, 256, 32);
    // Neckline V shadow & drawstrings
    ctx.fillStyle = deeper;
    ctx.fillRect(92, 0, 72, 22);
    ctx.fillStyle = light;
    ctx.fillRect(108, 18, 5, 44);
    ctx.fillRect(143, 18, 5, 44);
    // Kangaroo pocket outline
    ctx.strokeStyle = deeper;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(64, 152);
    ctx.lineTo(192, 152);
    ctx.lineTo(202, 214);
    ctx.lineTo(54, 214);
    ctx.closePath();
    ctx.stroke();
  } else if (spec.topKind === 'shirt') {
    // Crisp center placket & buttons
    ctx.fillStyle = adjustHex(spec.topHex, -0.04);
    ctx.fillRect(116, 0, 24, 256);
    ctx.strokeStyle = deeper;
    ctx.lineWidth = 2;
    ctx.strokeRect(116, 0, 24, 256);
    ctx.fillStyle = spec.topHex === '#F0EFEA' ? '#B9B6AE' : '#EFECE6';
    for (let y = 44; y < 228; y += 36) {
      ctx.beginPath();
      ctx.arc(128, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Collar flaps
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(80, 0);
    ctx.lineTo(124, 28);
    ctx.lineTo(106, 0);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(176, 0);
    ctx.lineTo(132, 28);
    ctx.lineTo(150, 0);
    ctx.closePath();
    ctx.fill();
    // Chest pocket
    ctx.strokeStyle = deeper;
    ctx.lineWidth = 3;
    ctx.strokeRect(156, 76, 44, 48);
  } else if (spec.topKind === 'jacket') {
    // Inner tee strip visible through open jacket front
    ctx.fillStyle = spec.innerHex ?? '#ECEAE4';
    ctx.fillRect(94, 0, 68, 256);
    // Jacket lapels & seam lines
    ctx.fillStyle = deeper;
    ctx.fillRect(88, 0, 6, 256);
    ctx.fillRect(162, 0, 6, 256);
    ctx.fillStyle = dark;
    ctx.fillRect(0, 226, 94, 30);
    ctx.fillRect(162, 226, 94, 30);
    // Chest flap pockets
    ctx.strokeStyle = light;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(24, 68, 48, 38);
    ctx.strokeRect(184, 68, 48, 38);
    // Metallic snap buttons
    ctx.fillStyle = '#C9CDD4';
    for (let y = 48; y < 210; y += 38) {
      ctx.beginPath();
      ctx.arc(80, y, 3.8, 0, Math.PI * 2);
      ctx.arc(176, y, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (spec.topKind === 'sweater') {
    // Knit collar & bottom hem rib
    ctx.fillStyle = deeper;
    ctx.fillRect(0, 0, 256, 18);
    ctx.fillRect(0, 222, 256, 34);
    ctx.strokeStyle = light;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.28;
    for (let x = 8; x < 256; x += 12) {
      ctx.beginPath();
      ctx.moveTo(x, 222);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else {
    // Clean crew-neck t-shirt collar
    ctx.fillStyle = deeper;
    ctx.beginPath();
    ctx.arc(128, 0, 42, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = spec.skinHex;
    ctx.beginPath();
    ctx.arc(128, 0, 32, 0, Math.PI);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  garmentTexCache.set(key, tex);
  return tex;
}

function getNpcPantsTexture(spec: NpcAppearanceSpec): THREE.CanvasTexture | null {
  const key = `pants_${spec.castId}`;
  const cached = garmentTexCache.get(key);
  if (cached) return cached;
  const c = makeGarmentCanvas(128, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = spec.pantsHex;
  ctx.fillRect(0, 0, 128, 256);
  const seam = adjustHex(spec.pantsHex, -0.09);
  ctx.strokeStyle = seam;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(64, 0);
  ctx.lineTo(64, 256);
  ctx.stroke();
  ctx.fillStyle = adjustHex(spec.pantsHex, -0.14);
  ctx.fillRect(0, 0, 128, 16);
  ctx.fillRect(0, 238, 128, 18);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  garmentTexCache.set(key, tex);
  return tex;
}

/**
 * Builds a solid multi-part stylized 3D male R15 hairstyle anchored flush inside `HairAnchor`.
 * Zero external GLB fetches, zero 404s, crisp silhouette readability from wide 9:16 shots.
 */
function buildSolidNpcHairGroup(spec: NpcAppearanceSpec): THREE.Group {
  const g = new THREE.Group();
  g.name = `npc_solid_hair_${spec.castId}`;
  g.userData.isNpcHair = true;
  g.userData.exportRole = 'hair';

  const baseMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(spec.hairHex),
    roughness: 0.78,
    metalness: 0.04,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(adjustHex(spec.hairHex, 0.06)),
    roughness: 0.72,
    metalness: 0.05,
  });

  // Reference Classic Rounded head dims (matches permanentCharacters: w=0.82, h=0.74, d=0.76)
  // HairAnchor is at head center (local 0,0,0) -> top of head ≈ +0.37, sides ±0.41, back -0.38, front +0.38
  const add = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0
  ) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    return m;
  };

  // Crown shell hugging top & upper back of Classic Rounded head
  add(new RoundedBoxGeometry(0.9, 0.44, 0.84, 3, 0.17), baseMat, 0, 0.24, -0.025);
  // Rear occipital mass
  add(new RoundedBoxGeometry(0.86, 0.56, 0.34, 3, 0.13), baseMat, 0, 0.06, -0.27);
  // Left & right side locks (short & neat above ears, keeping face clear!)
  add(new RoundedBoxGeometry(0.14, 0.38, 0.46, 2, 0.055), baseMat, -0.4, 0.1, -0.08);
  add(new RoundedBoxGeometry(0.14, 0.38, 0.46, 2, 0.055), baseMat, 0.4, 0.1, -0.08);
  // Sideburns
  add(new RoundedBoxGeometry(0.09, 0.18, 0.13, 2, 0.03), baseMat, -0.41, -0.04, 0.09);
  add(new RoundedBoxGeometry(0.09, 0.18, 0.13, 2, 0.03), baseMat, 0.41, -0.04, 0.09);

  switch (spec.hairStyle) {
    case 'side_part':
      // Clean parted top volume & side-draped bang
      add(new RoundedBoxGeometry(0.56, 0.22, 0.62, 3, 0.09), accentMat, 0.14, 0.41, 0.05, 0.05, 0, -0.14);
      add(new RoundedBoxGeometry(0.36, 0.17, 0.5, 2, 0.07), baseMat, -0.24, 0.36, 0.03, 0.04, 0, 0.18);
      add(new RoundedBoxGeometry(0.48, 0.12, 0.16, 2, 0.045), accentMat, 0.18, 0.28, 0.37, 0.18, -0.12, -0.16);
      break;
    case 'side_swept':
      // Dynamic diagonal swept front wave
      add(new RoundedBoxGeometry(0.76, 0.22, 0.52, 3, 0.09), accentMat, 0.06, 0.4, 0.1, -0.06, -0.18, -0.16);
      add(new RoundedBoxGeometry(0.46, 0.16, 0.22, 2, 0.06), accentMat, 0.2, 0.26, 0.36, 0.18, -0.24, -0.22);
      add(new RoundedBoxGeometry(0.34, 0.14, 0.2, 2, 0.055), baseMat, -0.18, 0.31, 0.34, 0.14, 0.14, -0.1);
      break;
    case 'fringe':
      // Layered forward fringe bangs above strong brows
      add(new RoundedBoxGeometry(0.84, 0.18, 0.56, 3, 0.08), accentMat, 0, 0.39, 0.08, 0.1, 0, 0);
      add(new RoundedBoxGeometry(0.28, 0.18, 0.16, 2, 0.055), accentMat, -0.24, 0.25, 0.36, 0.22, 0.08, 0.06);
      add(new RoundedBoxGeometry(0.26, 0.19, 0.16, 2, 0.055), baseMat, 0.02, 0.24, 0.38, 0.22, 0, -0.04);
      add(new RoundedBoxGeometry(0.28, 0.17, 0.16, 2, 0.055), accentMat, 0.26, 0.25, 0.36, 0.22, -0.08, -0.08);
      break;
    case 'crop':
      // Modern straight short crop with crisp front edge
      add(new RoundedBoxGeometry(0.86, 0.16, 0.72, 3, 0.07), accentMat, 0, 0.39, 0.02, 0.05, 0, 0);
      add(new RoundedBoxGeometry(0.82, 0.12, 0.14, 2, 0.04), baseMat, 0, 0.27, 0.36, 0.1, 0, 0);
      break;
    case 'textured_crop':
      // Choppy sculpted tufts across crown
      add(new RoundedBoxGeometry(0.86, 0.16, 0.7, 3, 0.07), baseMat, 0, 0.38, 0.01);
      add(new RoundedBoxGeometry(0.26, 0.16, 0.26, 2, 0.05), accentMat, -0.22, 0.45, 0.14, -0.18, 0.2, 0.14);
      add(new RoundedBoxGeometry(0.28, 0.17, 0.28, 2, 0.05), accentMat, 0.05, 0.46, 0.18, -0.22, -0.14, -0.1);
      add(new RoundedBoxGeometry(0.24, 0.15, 0.24, 2, 0.05), baseMat, 0.26, 0.44, 0.1, -0.14, -0.22, -0.18);
      add(new RoundedBoxGeometry(0.76, 0.12, 0.15, 2, 0.045), accentMat, 0, 0.27, 0.36, 0.16, 0, 0);
      break;
    case 'neat_short':
      // Tight tapered classic business/casual short cut
      add(new RoundedBoxGeometry(0.84, 0.18, 0.74, 3, 0.08), accentMat, 0, 0.38, 0.0, -0.04, 0, 0);
      add(new RoundedBoxGeometry(0.68, 0.12, 0.16, 2, 0.05), accentMat, 0, 0.32, 0.33, -0.12, 0, 0);
      break;
    case 'short':
    default:
      // Classic short everyday rounded male cut
      add(new RoundedBoxGeometry(0.88, 0.2, 0.74, 3, 0.09), accentMat, 0, 0.38, 0.02, 0.02, 0, 0);
      add(new RoundedBoxGeometry(0.72, 0.14, 0.18, 2, 0.055), baseMat, 0.02, 0.28, 0.35, 0.12, -0.06, -0.04);
      break;
  }

  return g;
}

/**
 * Applies solid 3D hair & exact garment/pants/shoe color styling ONLY to NPCs
 * listed in HARGA_KEBOHONGAN_NPC_SPECS. Kibo & Lumi are strictly bypassed.
 */
export function applyNpcAppearanceIfMatch(
  rigRoot: THREE.Object3D,
  castId: string
): void {
  const spec = getNpcAppearanceSpec(castId);
  if (!spec) return;

  // 1. Mount solid procedural 3D male hair inside HairAnchor
  const hairAnchor = rigRoot.getObjectByName('HairAnchor');
  if (hairAnchor) {
    for (let i = hairAnchor.children.length - 1; i >= 0; i--) {
      const ch = hairAnchor.children[i];
      if (ch.userData?.isNpcHair) {
        hairAnchor.remove(ch);
      }
    }
    hairAnchor.add(buildSolidNpcHairGroup(spec));
  }

  // 2. Recolor & re-texture mounted procedural streetwear clothing meshes cleanly
  const topTex = getNpcTopTexture(spec);
  const pantsTex = getNpcPantsTexture(spec);
  const solidTopColor = new THREE.Color(spec.topHex);
  const solidPantsColor = new THREE.Color(spec.pantsHex);
  const solidShoeColor = new THREE.Color(spec.shoeHex);
  const solidSoleColor = new THREE.Color(spec.soleHex);
  const skinColor = new THREE.Color(spec.skinHex);

  const applyMat = (
    m: THREE.Material,
    role: 'top' | 'sleeve' | 'inner_sleeve' | 'pants' | 'shoe_upper' | 'shoe_sole' | 'hood'
  ) => {
    if (!(m instanceof THREE.MeshStandardMaterial)) return;
    if (role === 'top') {
      m.color.set('#FFFFFF');
      m.map = topTex;
      m.roughness = spec.topKind === 'jacket' ? 0.78 : spec.topKind === 'sweater' ? 0.92 : 0.85;
      m.metalness = 0.02;
      m.needsUpdate = true;
    } else if (role === 'sleeve' || role === 'hood') {
      m.color.copy(solidTopColor);
      m.map = null;
      m.roughness = spec.topKind === 'jacket' ? 0.78 : spec.topKind === 'sweater' ? 0.92 : 0.85;
      m.metalness = 0.02;
      m.needsUpdate = true;
    } else if (role === 'inner_sleeve') {
      m.color.copy(spec.shortSleeve ? skinColor : solidTopColor);
      m.map = null;
      m.roughness = spec.shortSleeve ? 0.62 : 0.86;
      m.metalness = 0.0;
      m.needsUpdate = true;
    } else if (role === 'pants') {
      m.color.set('#FFFFFF');
      m.map = pantsTex;
      m.roughness = 0.88;
      m.metalness = 0.02;
      m.needsUpdate = true;
    } else if (role === 'shoe_upper') {
      m.color.copy(solidShoeColor);
      m.map = null;
      m.roughness = spec.shoeHex === '#472E1E' || spec.shoeHex === '#3A271B' || spec.shoeHex === '#5C3B24' ? 0.44 : 0.62;
      m.metalness = 0.04;
      m.needsUpdate = true;
    } else if (role === 'shoe_sole') {
      m.color.copy(solidSoleColor);
      m.map = null;
      m.roughness = 0.76;
      m.metalness = 0.0;
      m.needsUpdate = true;
    }
  };

  rigRoot.traverse((obj) => {
    if (obj.userData?.ol) return;
    if (!(obj instanceof THREE.Mesh)) return;

    // Walk up ancestor names to classify part cleanly
    let cur: THREE.Object3D | null = obj;
    let isTorso = false;
    let isSleeve = false;
    let isInnerSleeve = false;
    let isPants = false;
    let isShoe = false;
    while (cur && cur !== rigRoot) {
      const n = cur.name || '';
      if (n.startsWith('OutfitTorso')) isTorso = true;
      else if (n.startsWith('OutfitInnerSleeve')) isInnerSleeve = true;
      else if (n.startsWith('OutfitOuterSleeve') || n.startsWith('OutfitSleeve')) isSleeve = true;
      else if (n.startsWith('OutfitPelvis') || n.startsWith('OutfitLeg')) isPants = true;
      else if (n.startsWith('OutfitShoe')) isShoe = true;
      cur = cur.parent;
    }

    if (!isTorso && !isSleeve && !isInnerSleeve && !isPants && !isShoe) return;

    // Clone materials once so shared procedural cache materials are never mutated
    const cloned = Array.isArray(obj.material)
      ? obj.material.map((mm) => mm.clone())
      : obj.material.clone();
    obj.material = cloned;

    const mats = Array.isArray(cloned) ? cloned : [cloned];
    if (isTorso) {
      const isHoodOrTrim = obj.geometry instanceof THREE.CylinderGeometry || obj.position.y > 0.76;
      if (Array.isArray(cloned) && cloned.length >= 6) {
        // Box faces: [right, left, top, bottom, front, back]
        applyMat(cloned[0], 'hood');
        applyMat(cloned[1], 'hood');
        applyMat(cloned[2], 'hood');
        applyMat(cloned[3], 'hood');
        applyMat(cloned[4], 'top');
        applyMat(cloned[5], 'hood');
      } else {
        mats.forEach((mm) => applyMat(mm, isHoodOrTrim ? 'hood' : 'top'));
      }
    } else if (isInnerSleeve) {
      mats.forEach((mm) => applyMat(mm, 'inner_sleeve'));
    } else if (isSleeve) {
      mats.forEach((mm) => applyMat(mm, 'sleeve'));
    } else if (isPants) {
      mats.forEach((mm) => applyMat(mm, 'pants'));
    } else if (isShoe) {
      // Lower thin sole parts sit around y < -0.025 in foot-local space
      const isSole = obj.position.y < -0.025 || (obj.name || '').toLowerCase().includes('sole');
      mats.forEach((mm) => applyMat(mm, isSole ? 'shoe_sole' : 'shoe_upper'));
    }
  });
}
