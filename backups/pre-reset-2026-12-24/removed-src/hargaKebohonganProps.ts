import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { cmToRig } from './motionEngine';
import type { EvaluatedPropInstance } from './worldEngine';

const richTexCache = new Map<string, THREE.CanvasTexture>();

function makeCanvas(w: number, h: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function getCachedTex(key: string, build: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, w: number, h: number, repeatX = 1, repeatY = 1): THREE.CanvasTexture | null {
  const fullKey = `${key}_${repeatX}_${repeatY}`;
  const hit = richTexCache.get(fullKey);
  if (hit) return hit;
  const c = makeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  build(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeatX > 1 || repeatY > 1) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
  } else {
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
  }
  t.anisotropy = 4;
  t.needsUpdate = true;
  richTexCache.set(fullKey, t);
  return t;
}

function stdMat(color: string, roughness = 0.78, metalness = 0.04, map?: THREE.CanvasTexture | null, extra?: Partial<THREE.MeshStandardMaterialParameters>): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(map ? '#FFFFFF' : color),
    roughness,
    metalness,
    envMapIntensity: 0.45,
    ...(map ? { map } : {}),
    ...extra,
  });
}

function glassMat(color = '#A8D0EC', opacity = 0.36): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: 0.12,
    metalness: 0.18,
    transparent: true,
    opacity,
    depthWrite: false,
    envMapIntensity: 0.85,
  });
}

function addM(parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, xCm: number, yCm: number, zCm: number, cast = true, receive = true): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(cmToRig(xCm), cmToRig(yCm), cmToRig(zCm));
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

export function getBanknoteTexture(): THREE.CanvasTexture | null {
  return getCachedTex(
    'hk_banknote',
    (ctx, w, h) => {
      ctx.fillStyle = '#E5F0DC';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#3B7A4A';
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = '#539463';
      ctx.fillRect(20, 20, w - 40, h - 40);
      ctx.fillStyle = '#D9E8CB';
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.5, w * 0.24, h * 0.33, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#255231';
      ctx.font = 'bold 46px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('100', w * 0.5, h * 0.52);
      ctx.fillStyle = '#E8C55B';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('K', 38, 38);
      ctx.fillText('K', w - 38, h - 36);
    },
    256,
    128
  );
}

function getSignTexture(key: string, title: string, subtitle: string, bg: string, fg: string, border: string, w = 512, h = 160): THREE.CanvasTexture | null {
  return getCachedTex(
    `hk_sign_${key}`,
    (ctx, cw, ch) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, cw, ch);
      ctx.strokeStyle = border;
      ctx.lineWidth = 14;
      ctx.strokeRect(10, 10, cw - 20, ch - 20);
      ctx.fillStyle = fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (subtitle) {
        ctx.font = '900 54px sans-serif';
        ctx.fillText(title, cw * 0.5, ch * 0.36);
        ctx.fillStyle = border;
        ctx.font = 'bold 30px sans-serif';
        ctx.fillText(subtitle, cw * 0.5, ch * 0.72);
      } else {
        ctx.font = '900 58px sans-serif';
        ctx.fillText(title, cw * 0.5, ch * 0.52);
      }
    },
    w,
    h
  );
}

function getPromoSignTexture(): THREE.CanvasTexture | null {
  return getCachedTex(
    'hk_promo_sign_uang_gratis',
    (ctx, w, h) => {
      ctx.fillStyle = '#FAF3E1';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#C9982E';
      ctx.lineWidth = 22;
      ctx.strokeRect(14, 14, w - 28, h - 28);
      ctx.fillStyle = '#2A5936';
      ctx.fillRect(42, 46, w - 84, 168);
      ctx.fillStyle = '#F7DA72';
      ctx.font = '900 72px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('UANG', w * 0.5, 102);
      ctx.fillText('GRATIS', w * 0.5, 174);
      ctx.fillStyle = '#1D2026';
      ctx.font = '900 44px sans-serif';
      ctx.fillText('CUKUP', w * 0.5, 300);
      ctx.fillText('PUJI AKU!', w * 0.5, 360);
      ctx.fillStyle = '#C9982E';
      ctx.fillRect(96, 412, w - 192, 10);
      ctx.fillStyle = '#4A524D';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('SYARAT BERLAKU', w * 0.5, 456);
    },
    400,
    540
  );
}

function getAwningStripeTex(c1: string, c2: string): THREE.CanvasTexture | null {
  return getCachedTex(
    `hk_awning_${c1}_${c2}`,
    (ctx, w, h) => {
      const stripes = 8;
      const sw = w / stripes;
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? c1 : c2;
        ctx.fillRect(i * sw, 0, sw, h);
      }
    },
    256,
    64
  );
}

function getOfficeFacadeTex(): THREE.CanvasTexture | null {
  return getCachedTex(
    'hk_office_glass',
    (ctx, w, h) => {
      ctx.fillStyle = '#8B929B';
      ctx.fillRect(0, 0, w, h);
      const rows = 8;
      const cols = 6;
      const cellW = w / cols;
      const cellH = h / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * cellW + 6;
          const y = r * cellH + 8;
          const grad = ctx.createLinearGradient(x, y, x, y + cellH - 16);
          grad.addColorStop(0, '#72A5CE');
          grad.addColorStop(0.55, '#4F7FA8');
          grad.addColorStop(1, '#396187');
          ctx.fillStyle = grad;
          ctx.fillRect(x, y, cellW - 12, cellH - 16);
          ctx.fillStyle = 'rgba(255,255,255,0.16)';
          ctx.fillRect(x + 4, y + 4, 10, cellH - 26);
        }
      }
    },
    512,
    512
  );
}

function getBgBuildingTex(tint: string): THREE.CanvasTexture | null {
  return getCachedTex(
    `hk_bg_bldg_${tint}`,
    (ctx, w, h) => {
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, w, h);
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 4; c++) {
          const x = 18 + c * 60;
          const y = 20 + r * 78;
          ctx.fillStyle = '#536A84';
          ctx.fillRect(x, y, 36, 48);
          ctx.strokeStyle = '#EDE9E0';
          ctx.lineWidth = 3;
          ctx.strokeRect(x, y, 36, 48);
          ctx.fillStyle = 'rgba(220,238,255,0.28)';
          ctx.fillRect(x + 3, y + 3, 12, 42);
        }
      }
    },
    256,
    512
  );
}

function getPlazaPavingTex(): THREE.CanvasTexture | null {
  return getCachedTex(
    'hk_plaza_paving',
    (ctx, w, h) => {
      ctx.fillStyle = '#E6D9C3';
      ctx.fillRect(0, 0, w, h);
      const step = 64;
      for (let y = 0; y < h; y += step) {
        for (let x = 0; x < w; x += step) {
          const off = (y / step) % 2 === 0 ? 0 : step * 0.5;
          const tone = ((x + y) / step) % 3 === 0 ? '#DFD1B8' : '#EBE0CC';
          ctx.fillStyle = tone;
          ctx.fillRect((x + off) % w, y, step - 3, step - 3);
        }
      }
      ctx.strokeStyle = 'rgba(92, 78, 56, 0.16)';
      ctx.lineWidth = 2;
      for (let p = 0; p < w; p += step) {
        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(w, p);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, h);
        ctx.stroke();
      }
    },
    256,
    256,
    22,
    5
  );
}

/**
 * Returns a composite solid 3D prop Group for Harga Kebohongan propIds,
 * or null if the propId should fall back to standard worldBuilder geometry.
 */
export function tryBuildHargaKebohonganPropGroup(prop: EvaluatedPropInstance): THREE.Group | null {
  const id = prop.propId;
  if (!id.startsWith('hk_')) return null;

  const root = new THREE.Group();
  root.name = `prop_${prop.instanceId}`;
  const W = prop.dimensionsCm.x;
  const H = prop.dimensionsCm.y;
  const D = prop.dimensionsCm.z;

  // 1. Toko Lumi (900x450x700) — fasad krem, kusen hitam, kaca ganda, kanopi sage
  if (id === 'hk_store_lumi') {
    const wall = stdMat('#EFE6D5', 0.84, 0.02);
    const frame = stdMat('#22262C', 0.48, 0.35);
    const sage = stdMat('#789476', 0.78, 0.02);
    const interior = stdMat('#D7CBB6', 0.9, 0.0);
    const plinth = stdMat('#9E9689', 0.86, 0.02);
    const gMat = glassMat('#B6D8ED', 0.34);

    // Solid building shell & parapet roof
    addM(root, new THREE.BoxGeometry(cmToRig(W), cmToRig(H - 28), cmToRig(D)), wall, 0, (H - 28) * 0.5, 0);
    addM(root, new THREE.BoxGeometry(cmToRig(W + 24), cmToRig(28), cmToRig(D + 20)), sage, 0, H - 14, 0);
    addM(root, new THREE.BoxGeometry(cmToRig(W + 10), cmToRig(18), cmToRig(D + 6)), plinth, 0, 9, 0);
    // Recessed storefront interior backing & double glass windows on +Z front face
    const zFront = D * 0.5;
    addM(root, new THREE.BoxGeometry(cmToRig(W - 80), cmToRig(250), cmToRig(8)), interior, 0, 145, zFront - 2);
    // Left & right large display glass panes
    for (const sx of [-1, 1]) {
      addM(root, new THREE.BoxGeometry(cmToRig(260), cmToRig(220), cmToRig(4)), gMat, sx * 265, 132, zFront + 3, false, false);
      // Black aluminum window frames
      addM(root, new THREE.BoxGeometry(cmToRig(274), cmToRig(12), cmToRig(10)), frame, sx * 265, 242, zFront + 4);
      addM(root, new THREE.BoxGeometry(cmToRig(274), cmToRig(18), cmToRig(12)), frame, sx * 265, 22, zFront + 4);
      addM(root, new THREE.BoxGeometry(cmToRig(12), cmToRig(230), cmToRig(10)), frame, sx * 265 - 131, 132, zFront + 4);
      addM(root, new THREE.BoxGeometry(cmToRig(12), cmToRig(230), cmToRig(10)), frame, sx * 265 + 131, 132, zFront + 4);
      addM(root, new THREE.BoxGeometry(cmToRig(8), cmToRig(220), cmToRig(8)), frame, sx * 265, 132, zFront + 4);
    }
    // Center double glass entry doors
    addM(root, new THREE.BoxGeometry(cmToRig(164), cmToRig(235), cmToRig(8)), frame, 0, 120, zFront + 4);
    addM(root, new THREE.BoxGeometry(cmToRig(144), cmToRig(215), cmToRig(5)), gMat, 0, 114, zFront + 6, false, false);
    addM(root, new THREE.BoxGeometry(cmToRig(7), cmToRig(218), cmToRig(10)), frame, 0, 114, zFront + 6);
    addM(root, new THREE.BoxGeometry(cmToRig(4), cmToRig(26), cmToRig(6)), stdMat('#D9B052', 0.3, 0.78), -10, 106, zFront + 11);
    addM(root, new THREE.BoxGeometry(cmToRig(4), cmToRig(26), cmToRig(6)), stdMat('#D9B052', 0.3, 0.78), 10, 106, zFront + 11);
    // Sage sloped canopy awning
    const awning = addM(root, new THREE.BoxGeometry(cmToRig(W - 30), cmToRig(16), cmToRig(120)), sage, 0, 278, zFront + 56);
    awning.rotation.x = THREE.MathUtils.degToRad(14);
    addM(root, new THREE.BoxGeometry(cmToRig(W - 30), cmToRig(18), cmToRig(8)), stdMat('#5F7A5D', 0.8, 0.02), 0, 258, zFront + 114);
    return root;
  }

  // 2. Kedai Kopi (850x450x700) — cokelat muda dan kayu
  if (id === 'hk_cafe') {
    const stucco = stdMat('#C69D73', 0.86, 0.02);
    const wood = stdMat('#6E4A2E', 0.74, 0.03);
    const trim = stdMat('#4A311E', 0.7, 0.04);
    const awningTex = getAwningStripeTex('#5D3D26', '#EEDDC4');
    const awningMat = stdMat('#5D3D26', 0.82, 0.0, awningTex);
    const gMat = glassMat('#C6DFF0', 0.35);
    const zFront = D * 0.5;

    addM(root, new THREE.BoxGeometry(cmToRig(W), cmToRig(H - 26), cmToRig(D)), stucco, 0, (H - 26) * 0.5, 0);
    addM(root, new THREE.BoxGeometry(cmToRig(W + 22), cmToRig(26), cmToRig(D + 20)), trim, 0, H - 13, 0);
    // Wood lower wainscoting band
    addM(root, new THREE.BoxGeometry(cmToRig(W + 6), cmToRig(95), cmToRig(12)), wood, 0, 47.5, zFront + 2);
    // Cafe glass storefront & door
    for (const sx of [-1, 1]) {
      addM(root, new THREE.BoxGeometry(cmToRig(245), cmToRig(155), cmToRig(4)), gMat, sx * 250, 172, zFront + 3, false, false);
      addM(root, new THREE.BoxGeometry(cmToRig(258), cmToRig(10), cmToRig(10)), trim, sx * 250, 250, zFront + 4);
      addM(root, new THREE.BoxGeometry(cmToRig(258), cmToRig(10), cmToRig(10)), trim, sx * 250, 95, zFront + 4);
      addM(root, new THREE.BoxGeometry(cmToRig(10), cmToRig(160), cmToRig(10)), trim, sx * 250 - 124, 172, zFront + 4);
      addM(root, new THREE.BoxGeometry(cmToRig(10), cmToRig(160), cmToRig(10)), trim, sx * 250 + 124, 172, zFront + 4);
    }
    addM(root, new THREE.BoxGeometry(cmToRig(135), cmToRig(235), cmToRig(10)), wood, 0, 118, zFront + 4);
    addM(root, new THREE.BoxGeometry(cmToRig(105), cmToRig(135), cmToRig(5)), gMat, 0, 152, zFront + 7, false, false);
    // Striped cafe awning
    const awn = addM(root, new THREE.BoxGeometry(cmToRig(W - 40), cmToRig(14), cmToRig(115)), awningMat, 0, 276, zFront + 52);
    awn.rotation.x = THREE.MathUtils.degToRad(16);
    addM(root, new THREE.BoxGeometry(cmToRig(W - 40), cmToRig(16), cmToRig(6)), trim, 0, 256, zFront + 108);
    return root;
  }

  // 3. Toko Pakaian (900x500x700) — putih tulang dan kaca
  if (id === 'hk_clothing_shop') {
    const ivory = stdMat('#F4F0E8', 0.82, 0.02);
    const frame = stdMat('#323740', 0.45, 0.35);
    const gMat = glassMat('#BEDAF0', 0.36);
    const zFront = D * 0.5;

    addM(root, new THREE.BoxGeometry(cmToRig(W), cmToRig(H - 30), cmToRig(D)), ivory, 0, (H - 30) * 0.5, 0);
    addM(root, new THREE.BoxGeometry(cmToRig(W + 24), cmToRig(30), cmToRig(D + 22)), frame, 0, H - 15, 0);
    // Tall luxury boutique glass showcase panels
    for (const sx of [-1, 1]) {
      addM(root, new THREE.BoxGeometry(cmToRig(265), cmToRig(260), cmToRig(4)), gMat, sx * 270, 148, zFront + 3, false, false);
      addM(root, new THREE.BoxGeometry(cmToRig(278), cmToRig(10), cmToRig(10)), frame, sx * 270, 278, zFront + 4);
      addM(root, new THREE.BoxGeometry(cmToRig(278), cmToRig(18), cmToRig(12)), frame, sx * 270, 16, zFront + 4);
      addM(root, new THREE.BoxGeometry(cmToRig(10), cmToRig(265), cmToRig(10)), frame, sx * 270 - 134, 148, zFront + 4);
      addM(root, new THREE.BoxGeometry(cmToRig(10), cmToRig(265), cmToRig(10)), frame, sx * 270 + 134, 148, zFront + 4);
    }
    // Center entry portal
    addM(root, new THREE.BoxGeometry(cmToRig(160), cmToRig(265), cmToRig(10)), frame, 0, 132, zFront + 4);
    addM(root, new THREE.BoxGeometry(cmToRig(140), cmToRig(245), cmToRig(5)), gMat, 0, 126, zFront + 7, false, false);
    // Upper minimalist window strip
    addM(root, new THREE.BoxGeometry(cmToRig(W - 120), cmToRig(76), cmToRig(5)), gMat, 0, 415, zFront + 4, false, false);
    addM(root, new THREE.BoxGeometry(cmToRig(W - 108), cmToRig(8), cmToRig(10)), frame, 0, 455, zFront + 4);
    addM(root, new THREE.BoxGeometry(cmToRig(W - 108), cmToRig(8), cmToRig(10)), frame, 0, 375, zFront + 4);
    return root;
  }

  // 4. Kantor (1200x1800x1000) — beton abu-abu dan kaca biru
  if (id === 'hk_office') {
    const facadeTex = getOfficeFacadeTex();
    const concrete = stdMat('#8B929B', 0.85, 0.04);
    const bodyMat = stdMat('#8B929B', 0.42, 0.25, facadeTex);
    const frame = stdMat('#4E555E', 0.5, 0.35);

    addM(root, new THREE.BoxGeometry(cmToRig(W), cmToRig(H - 60), cmToRig(D)), bodyMat, 0, (H - 60) * 0.5, 0);
    // Concrete parapet crown & rooftop mechanical penthouse
    addM(root, new THREE.BoxGeometry(cmToRig(W + 36), cmToRig(60), cmToRig(D + 36)), concrete, 0, H - 30, 0);
    addM(root, new THREE.BoxGeometry(cmToRig(420), cmToRig(120), cmToRig(360)), frame, -120, H + 60, -80);
    // Ground-floor lobby canopy
    addM(root, new THREE.BoxGeometry(cmToRig(420), cmToRig(24), cmToRig(140)), frame, 0, 290, D * 0.5 + 66);
    // Vertical architectural concrete piers
    for (const px of [-W * 0.48, 0, W * 0.48]) {
      addM(root, new THREE.BoxGeometry(cmToRig(44), cmToRig(H - 40), cmToRig(28)), concrete, px, (H - 40) * 0.5, D * 0.5 + 8);
    }
    return root;
  }

  // 5. Gedung latar (900x1400x700)
  if (id === 'hk_bg_building') {
    const tex = getBgBuildingTex(prop.colorHex || '#C9C4BA');
    const wall = stdMat(prop.colorHex || '#C9C4BA', 0.84, 0.02, tex);
    const roof = stdMat('#5F6670', 0.82, 0.06);
    addM(root, new THREE.BoxGeometry(cmToRig(W), cmToRig(H - 36), cmToRig(D)), wall, 0, (H - 36) * 0.5, 0);
    addM(root, new THREE.BoxGeometry(cmToRig(W + 28), cmToRig(36), cmToRig(D + 28)), roof, 0, H - 18, 0);
    return root;
  }

  // 6. Plaza depan toko
  if (id === 'hk_plaza') {
    const tex = getPlazaPavingTex();
    const mat = stdMat('#E6D9C3', 0.88, 0.0, tex, {
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    addM(root, new THREE.BoxGeometry(cmToRig(W), cmToRig(H), cmToRig(D)), mat, 0, H * 0.5, 0, false, true);
    return root;
  }

  // 7. Storefront signs (280x65x12)
  if (id === 'hk_sign_lumi' || id === 'hk_sign_cafe' || id === 'hk_sign_shop') {
    const frameMat = stdMat('#23262D', 0.45, 0.4);
    const signTex =
      id === 'hk_sign_lumi'
        ? getSignTexture('lumi', 'TOKO LUMI', 'BUTIK & KOLEKSI', '#243026', '#F4DA7E', '#C9A447')
        : id === 'hk_sign_cafe'
          ? getSignTexture('cafe', 'KEDAI KOPI', 'KOPI & PASTRI', '#49301E', '#F8EAD5', '#C69D73')
          : getSignTexture('shop', 'BUSANA', 'FASHION STUDIO', '#F4F0E8', '#22262C', '#9E978B');
    const faceMat = stdMat('#FFFFFF', 0.62, 0.05, signTex);
    addM(root, new THREE.BoxGeometry(cmToRig(W + 10), cmToRig(H + 8), cmToRig(D)), frameMat, 0, H * 0.5, 0);
    addM(root, new THREE.BoxGeometry(cmToRig(W), cmToRig(H), cmToRig(3)), faceMat, 0, H * 0.5, D * 0.5 + 1.5);
    return root;
  }

  // 8. Papan promosi (65x120x45) — UANG GRATIS — CUKUP PUJI AKU!
  if (id === 'hk_promo_sign') {
    const wood = stdMat('#6B4A2E', 0.72, 0.04);
    const boardTex = getPromoSignTexture();
    const faceMat = stdMat('#FAF3E1', 0.65, 0.0, boardTex);
    // Front tilted board
    const front = new THREE.Group();
    front.position.set(0, cmToRig(H), 0);
    front.rotation.x = THREE.MathUtils.degToRad(-9);
    addM(front, new THREE.BoxGeometry(cmToRig(W), cmToRig(H * 0.88), cmToRig(5)), wood, 0, -H * 0.44, D * 0.14);
    addM(front, new THREE.BoxGeometry(cmToRig(W - 8), cmToRig(H * 0.78), cmToRig(2.5)), faceMat, 0, -H * 0.43, D * 0.14 + 3.2);
    // Two lower legs
    addM(front, new THREE.BoxGeometry(cmToRig(5), cmToRig(H), cmToRig(5)), wood, -W * 0.44, -H * 0.5, D * 0.14);
    addM(front, new THREE.BoxGeometry(cmToRig(5), cmToRig(H), cmToRig(5)), wood, W * 0.44, -H * 0.5, D * 0.14);
    root.add(front);
    // Rear support A-frame
    const back = new THREE.Group();
    back.position.set(0, cmToRig(H), 0);
    back.rotation.x = THREE.MathUtils.degToRad(9);
    addM(back, new THREE.BoxGeometry(cmToRig(W), cmToRig(H * 0.88), cmToRig(5)), wood, 0, -H * 0.44, -D * 0.14);
    addM(back, new THREE.BoxGeometry(cmToRig(W - 8), cmToRig(H * 0.78), cmToRig(2.5)), faceMat, 0, -H * 0.43, -D * 0.14 - 3.2);
    addM(back, new THREE.BoxGeometry(cmToRig(5), cmToRig(H), cmToRig(5)), wood, -W * 0.44, -H * 0.5, -D * 0.14);
    addM(back, new THREE.BoxGeometry(cmToRig(5), cmToRig(H), cmToRig(5)), wood, W * 0.44, -H * 0.5, -D * 0.14);
    root.add(back);
    // Top hinge cross-bar
    addM(root, new THREE.BoxGeometry(cmToRig(W + 4), cmToRig(6), cmToRig(10)), wood, 0, H - 3, 0);
    return root;
  }

  // 9. Meja kayu (180x95x75)
  if (id === 'hk_table') {
    const woodTop = stdMat('#9E6E44', 0.62, 0.03);
    const woodBase = stdMat('#78502E', 0.72, 0.03);
    const topThick = 6;
    const legH = H - topThick;
    addM(root, new RoundedBoxGeometry(cmToRig(W), cmToRig(topThick), cmToRig(D), 2, cmToRig(1.2)), woodTop, 0, H - topThick * 0.5, 0);
    // Apron & front modesty panel
    addM(root, new THREE.BoxGeometry(cmToRig(W - 18), cmToRig(12), cmToRig(D - 18)), woodBase, 0, legH - 6, 0);
    addM(root, new THREE.BoxGeometry(cmToRig(W - 18), cmToRig(44), cmToRig(4)), stdMat('#8B5E38', 0.72, 0.02), 0, legH - 26, D * 0.5 - 10);
    // Four sturdy legs + lower stretcher rail
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addM(root, new THREE.BoxGeometry(cmToRig(8), cmToRig(legH), cmToRig(8)), woodBase, sx * (W * 0.5 - 10), legH * 0.5, sz * (D * 0.5 - 10));
      }
    }
    addM(root, new THREE.BoxGeometry(cmToRig(W - 22), cmToRig(6), cmToRig(6)), woodBase, 0, 22, 0);
    return root;
  }

  // 10. Mobil sedan composite (180x150x420) — aligned along local Z (rotate yaw=90° for road along X!)
  if (id === 'hk_car') {
    const body = stdMat(prop.colorHex || '#F0F2F5', 0.28, 0.34);
    const darkTrim = stdMat('#20242A', 0.65, 0.2);
    const tireMat = stdMat('#1D1F23', 0.88, 0.05);
    const rimMat = stdMat('#C9CFD8', 0.24, 0.82);
    const gMat = glassMat('#7EA4C2', 0.52);
    const headLight = stdMat('#FFF6D6', 0.18, 0.1, null, { emissive: new THREE.Color('#FFF2BF'), emissiveIntensity: 0.75 });
    const tailLight = stdMat('#C9362E', 0.22, 0.1, null, { emissive: new THREE.Color('#B8261E'), emissiveIntensity: 0.6 });

    // Lower beveled body hull
    addM(root, new RoundedBoxGeometry(cmToRig(W), cmToRig(62), cmToRig(D), 3, cmToRig(14)), body, 0, 58, 0);
    // Upper greenhouse cabin
    addM(root, new RoundedBoxGeometry(cmToRig(W - 20), cmToRig(58), cmToRig(D * 0.52), 3, cmToRig(16)), body, 0, 114, -18);
    // Front/rear windshields & side windows
    addM(root, new THREE.BoxGeometry(cmToRig(W - 28), cmToRig(40), cmToRig(D * 0.44)), gMat, 0, 114, -18, false, false);
    addM(root, new RoundedBoxGeometry(cmToRig(W - 32), cmToRig(40), cmToRig(D * 0.52 + 2), 2, cmToRig(6)), gMat, 0, 114, -18, false, false);
    // Bumpers & grill
    addM(root, new RoundedBoxGeometry(cmToRig(W + 4), cmToRig(18), cmToRig(22), 2, cmToRig(6)), darkTrim, 0, 32, D * 0.5 - 4);
    addM(root, new RoundedBoxGeometry(cmToRig(W + 4), cmToRig(18), cmToRig(22), 2, cmToRig(6)), darkTrim, 0, 32, -D * 0.5 + 4);
    // Headlights & taillights
    for (const sx of [-1, 1]) {
      addM(root, new THREE.BoxGeometry(cmToRig(30), cmToRig(14), cmToRig(6)), headLight, sx * (W * 0.34), 66, D * 0.5 + 1);
      addM(root, new THREE.BoxGeometry(cmToRig(32), cmToRig(14), cmToRig(6)), tailLight, sx * (W * 0.34), 66, -D * 0.5 - 1);
      // Side mirrors
      addM(root, new RoundedBoxGeometry(cmToRig(16), cmToRig(12), cmToRig(14), 2, cmToRig(3)), body, sx * (W * 0.5 + 6), 98, D * 0.14);
      // 4 wheels resting flush at y=0
      for (const sz of [-1, 1]) {
        const wGroup = new THREE.Group();
        wGroup.position.set(cmToRig(sx * (W * 0.47)), cmToRig(33), cmToRig(sz * (D * 0.31)));
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(cmToRig(33), cmToRig(33), cmToRig(24), 20), tireMat);
        tire.rotation.z = Math.PI / 2;
        tire.castShadow = true;
        tire.receiveShadow = true;
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(cmToRig(19), cmToRig(19), cmToRig(26), 14), rimMat);
        rim.rotation.z = Math.PI / 2;
        wGroup.add(tire, rim);
        root.add(wGroup);
      }
    }
    return root;
  }

  // 11. Sepeda composite (175x105x55)
  if (id === 'hk_bicycle') {
    const frame = stdMat(prop.colorHex || '#22262B', 0.38, 0.55);
    const tire = stdMat('#1D1F24', 0.85, 0.05);
    const rim = stdMat('#C7CDD4', 0.25, 0.8);
    const leather = stdMat('#4A3222', 0.68, 0.05);
    const wheelR = 34;
    for (const sx of [-1, 1]) {
      const wx = sx * 54;
      const tMesh = addM(root, new THREE.TorusGeometry(cmToRig(wheelR), cmToRig(3.6), 10, 24), tire, wx, wheelR + 3.6, 0);
      tMesh.rotation.y = Math.PI / 2;
      const rMesh = addM(root, new THREE.TorusGeometry(cmToRig(wheelR - 4), cmToRig(1.6), 8, 20), rim, wx, wheelR + 3.6, 0);
      rMesh.rotation.y = Math.PI / 2;
      // Hub & crossed spokes
      addM(root, new THREE.CylinderGeometry(cmToRig(3.5), cmToRig(3.5), cmToRig(8), 10), rim, wx, wheelR + 3.6, 0).rotation.x = Math.PI / 2;
    }
    // Diamond tube frame
    const topBar = addM(root, new THREE.CylinderGeometry(cmToRig(2.2), cmToRig(2.2), cmToRig(58), 10), frame, 0, 74, 0);
    topBar.rotation.z = Math.PI / 2;
    const seatTube = addM(root, new THREE.CylinderGeometry(cmToRig(2.2), cmToRig(2.2), cmToRig(52), 10), frame, -22, 58, 0);
    seatTube.rotation.z = THREE.MathUtils.degToRad(18);
    const downTube = addM(root, new THREE.CylinderGeometry(cmToRig(2.4), cmToRig(2.4), cmToRig(56), 10), frame, 8, 54, 0);
    downTube.rotation.z = THREE.MathUtils.degToRad(-42);
    const fork = addM(root, new THREE.CylinderGeometry(cmToRig(2.1), cmToRig(1.8), cmToRig(54), 10), frame, 44, 62, 0);
    fork.rotation.z = THREE.MathUtils.degToRad(-16);
    // Handlebars & grips
    addM(root, new THREE.CylinderGeometry(cmToRig(2), cmToRig(2), cmToRig(48), 10), rim, 36, 98, 0).rotation.x = Math.PI / 2;
    addM(root, new THREE.CylinderGeometry(cmToRig(2.8), cmToRig(2.8), cmToRig(12), 10), leather, 36, 98, 22).rotation.x = Math.PI / 2;
    addM(root, new THREE.CylinderGeometry(cmToRig(2.8), cmToRig(2.8), cmToRig(12), 10), leather, 36, 98, -22).rotation.x = Math.PI / 2;
    // Saddle
    addM(root, new RoundedBoxGeometry(cmToRig(26), cmToRig(6), cmToRig(14), 2, cmToRig(2)), leather, -28, 86, 0);
    // Rear stay & kickstand
    const stay = addM(root, new THREE.CylinderGeometry(cmToRig(1.6), cmToRig(1.6), cmToRig(46), 8), frame, -38, 46, 0);
    stay.rotation.z = THREE.MathUtils.degToRad(-42);
    return root;
  }

  // 12. Pohon kota (240x450x240)
  if (id === 'hk_tree') {
    const curb = stdMat('#B8B2A6', 0.88, 0.02);
    const soil = stdMat('#5A4636', 0.96, 0.0);
    const bark = stdMat('#694B33', 0.92, 0.0);
    const leaf1 = stdMat('#4F7F48', 0.84, 0.0);
    const leaf2 = stdMat('#629656', 0.82, 0.0);
    const leaf3 = stdMat('#3D6B38', 0.88, 0.0);

    addM(root, new THREE.BoxGeometry(cmToRig(124), cmToRig(10), cmToRig(124)), curb, 0, 5, 0);
    addM(root, new THREE.BoxGeometry(cmToRig(102), cmToRig(6), cmToRig(102)), soil, 0, 8, 0);
    addM(root, new THREE.CylinderGeometry(cmToRig(16), cmToRig(22), cmToRig(215), 12), bark, 0, 114, 0);
    // Angled branch forks
    const b1 = addM(root, new THREE.CylinderGeometry(cmToRig(7), cmToRig(11), cmToRig(85), 10), bark, 22, 232, 12);
    b1.rotation.z = -0.5;
    const b2 = addM(root, new THREE.CylinderGeometry(cmToRig(7), cmToRig(11), cmToRig(80), 10), bark, -20, 228, -14);
    b2.rotation.z = 0.48;
    // Layered composite foliage crown
    const piv = new THREE.Group();
    piv.position.set(0, cmToRig(245), 0);
    addM(piv, new THREE.DodecahedronGeometry(cmToRig(98), 1), leaf1, 0, 95, 0);
    addM(piv, new THREE.DodecahedronGeometry(cmToRig(76), 1), leaf2, 54, 62, 34);
    addM(piv, new THREE.DodecahedronGeometry(cmToRig(72), 1), leaf3, -58, 56, -24);
    addM(piv, new THREE.DodecahedronGeometry(cmToRig(64), 1), leaf2, -16, 138, 22);
    addM(piv, new THREE.DodecahedronGeometry(cmToRig(58), 1), leaf3, 28, 72, -48);
    root.add(piv);
    root.userData.foliagePivot = piv;
    return root;
  }

  // 13. Lampu jalan logam hitam (45x420x45)
  if (id === 'hk_lamp') {
    const metal = stdMat('#252930', 0.36, 0.72);
    const diffuser = stdMat('#F7F1DF', 0.25, 0.05, null, { emissive: new THREE.Color('#FFF0C9'), emissiveIntensity: 0.4 });
    addM(root, new THREE.CylinderGeometry(cmToRig(16), cmToRig(22), cmToRig(36), 12), metal, 0, 18, 0);
    addM(root, new THREE.CylinderGeometry(cmToRig(6.5), cmToRig(9.5), cmToRig(H - 60), 12), metal, 0, 36 + (H - 60) * 0.5, 0);
    addM(root, new THREE.BoxGeometry(cmToRig(10), cmToRig(8), cmToRig(56)), metal, 0, H - 18, 24);
    addM(root, new RoundedBoxGeometry(cmToRig(34), cmToRig(12), cmToRig(44), 2, cmToRig(3)), metal, 0, H - 16, 52);
    addM(root, new THREE.BoxGeometry(cmToRig(26), cmToRig(6), cmToRig(34)), diffuser, 0, H - 23, 52, false, false);
    root.userData.lampGlowMat = diffuser;
    return root;
  }

  // 14. Pot beton krem (65x75x65)
  if (id === 'hk_planter') {
    const concrete = stdMat('#DDD3C0', 0.88, 0.02);
    const soil = stdMat('#584333', 0.96, 0.0);
    const leaf1 = stdMat('#4D7B47', 0.84, 0.0);
    const leaf2 = stdMat('#699B58', 0.82, 0.0);
    addM(root, new RoundedBoxGeometry(cmToRig(W), cmToRig(42), cmToRig(D), 2, cmToRig(2)), concrete, 0, 21, 0);
    addM(root, new THREE.BoxGeometry(cmToRig(W + 6), cmToRig(6), cmToRig(D + 6)), concrete, 0, 42, 0);
    addM(root, new THREE.BoxGeometry(cmToRig(W - 8), cmToRig(5), cmToRig(D - 8)), soil, 0, 43, 0);
    addM(root, new THREE.DodecahedronGeometry(cmToRig(23), 1), leaf1, 0, 62, 0);
    addM(root, new THREE.DodecahedronGeometry(cmToRig(17), 1), leaf2, 16, 55, 10);
    addM(root, new THREE.DodecahedronGeometry(cmToRig(16), 1), leaf2, -15, 56, -8);
    return root;
  }

  // 15. Bangku kayu/logam (180x85x65)
  if (id === 'hk_bench') {
    const wood = stdMat('#8E623C', 0.72, 0.02);
    const metal = stdMat('#2B3038', 0.42, 0.65);
    for (const sx of [-1, 1]) {
      addM(root, new THREE.BoxGeometry(cmToRig(8), cmToRig(44), cmToRig(D - 10)), metal, sx * (W * 0.42), 22, 0);
      addM(root, new THREE.BoxGeometry(cmToRig(8), cmToRig(44), cmToRig(8)), metal, sx * (W * 0.42), 62, -D * 0.42);
      addM(root, new THREE.BoxGeometry(cmToRig(8), cmToRig(6), cmToRig(44)), metal, sx * (W * 0.42), 56, -2);
    }
    // 3 seat slats
    for (const sz of [-14, 0, 14]) {
      addM(root, new RoundedBoxGeometry(cmToRig(W), cmToRig(5), cmToRig(12), 2, cmToRig(1)), wood, 0, 45, sz);
    }
    // 2 backrest slats
    for (const sy of [60, 76]) {
      const slat = addM(root, new RoundedBoxGeometry(cmToRig(W), cmToRig(12), cmToRig(4.5), 2, cmToRig(1)), wood, 0, sy, -D * 0.4 + 2);
      slat.rotation.x = THREE.MathUtils.degToRad(-8);
    }
    return root;
  }

  // 16. Tempat sampah (45x90x45)
  if (id === 'hk_trash_bin') {
    const body = stdMat('#414852', 0.56, 0.45);
    const accent = stdMat('#24282E', 0.48, 0.5);
    const slot = stdMat('#111317', 0.9, 0.0);
    addM(root, new THREE.BoxGeometry(cmToRig(W + 4), cmToRig(6), cmToRig(D + 4)), accent, 0, 3, 0);
    addM(root, new RoundedBoxGeometry(cmToRig(W), cmToRig(72), cmToRig(D), 2, cmToRig(2)), body, 0, 42, 0);
    addM(root, new RoundedBoxGeometry(cmToRig(W + 2), cmToRig(16), cmToRig(D + 2), 2, cmToRig(3)), accent, 0, 82, 0);
    addM(root, new THREE.BoxGeometry(cmToRig(W - 12), cmToRig(14), cmToRig(3)), slot, 0, 62, D * 0.5 + 0.5);
    return root;
  }

  // 17. Pembatas antrean (35x95x35) + connecting velvet rope span along +Z
  if (id === 'hk_stanchion' || id === 'hk_stanchion_end') {
    const gold = stdMat('#C9A447', 0.28, 0.85);
    const black = stdMat('#24272E', 0.42, 0.55);
    const ropeMat = stdMat('#8E262E', 0.86, 0.02);
    addM(root, new THREE.CylinderGeometry(cmToRig(16), cmToRig(17.5), cmToRig(5), 20), black, 0, 2.5, 0);
    addM(root, new THREE.CylinderGeometry(cmToRig(2.8), cmToRig(3.2), cmToRig(82), 14), black, 0, 46, 0);
    addM(root, new THREE.SphereGeometry(cmToRig(4.6), 14, 12), gold, 0, 90, 0);
    if (id === 'hk_stanchion') {
      // Draped catenary velvet rope reaching next post at +260 cm along +Z
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, cmToRig(82), cmToRig(2)),
        new THREE.Vector3(0, cmToRig(62), cmToRig(130)),
        new THREE.Vector3(0, cmToRig(82), cmToRig(258))
      );
      const ropeGeo = new THREE.TubeGeometry(curve, 16, cmToRig(2.4), 8, false);
      const rope = new THREE.Mesh(ropeGeo, ropeMat);
      rope.castShadow = true;
      root.add(rope);
    }
    return root;
  }

  // 18. Tumpukan uang (16x3x7) — emerald-cream printed banknotes with gold strap
  if (id === 'hk_money_stack') {
    const billTex = getBanknoteTexture();
    const topMat = stdMat('#FFFFFF', 0.72, 0.0, billTex);
    const sideMat = stdMat('#D7E2CE', 0.86, 0.0);
    const bandMat = stdMat('#E4B949', 0.45, 0.25);
    const mats = [sideMat, sideMat, topMat, sideMat, sideMat, sideMat];
    addM(root, new THREE.BoxGeometry(cmToRig(W), cmToRig(H), cmToRig(D)), mats as unknown as THREE.Material, 0, H * 0.5, 0);
    addM(root, new THREE.BoxGeometry(cmToRig(W * 0.24), cmToRig(H + 0.35), cmToRig(D + 0.35)), bandMat, 0, H * 0.5, 0);
    return root;
  }

  // 19. Dompet kulit (12x9x2)
  if (id === 'hk_wallet') {
    const leather = stdMat(prop.colorHex || '#5C3A23', 0.54, 0.06);
    const billTex = getBanknoteTexture();
    const billMat = stdMat('#FFFFFF', 0.7, 0.0, billTex);
    addM(root, new RoundedBoxGeometry(cmToRig(W), cmToRig(H), cmToRig(D), 2, cmToRig(0.4)), leather, 0, H * 0.5, 0);
    // Crisp peeking green banknote edge inside the wallet
    addM(root, new THREE.BoxGeometry(cmToRig(W * 0.76), cmToRig(H * 0.36), cmToRig(0.4)), billMat, 0, H * 0.92, 0);
    return root;
  }

  // 20. Marka jalan putih (300x0.3x15)
  if (id === 'hk_road_mark') {
    const mat = stdMat('#F2EFE8', 0.85, 0.0, null, {
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    addM(root, new THREE.BoxGeometry(cmToRig(W), cmToRig(Math.max(0.6, H)), cmToRig(D)), mat, 0, Math.max(0.3, H * 0.5), 0, false, true);
    return root;
  }

  return null;
}
