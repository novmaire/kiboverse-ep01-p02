import * as THREE from 'three';
import { getBanknoteTexture } from './hargaKebohonganProps';
import { cmToRig } from './motionEngine';

interface MoneyBurstSpec {
  id: string;
  originCm: [number, number, number];
  startSec: number;
  durationSec: number;
  billCount: number;
  particleCount: number;
  seed: number;
}

const HARGA_KEBOHONGAN_BURSTS: MoneyBurstSpec[] = [
  // Shot 02: NPC 01 lies in front of Kedai Kopi — money flies from wallet & turns into gold particles!
  {
    id: 'shot02_npc01',
    originCm: [-1000, 122, -430],
    startSec: 4.05,
    durationSec: 1.55,
    billCount: 9,
    particleCount: 44,
    seed: 101,
  },
  // Shot 07: All 6 queued NPCs praise Lumi (lying!) — staggered cascade losing ALL their money!
  { id: 'shot07_npc03', originCm: [0, 122, -220], startSec: 19.25, durationSec: 1.55, billCount: 7, particleCount: 30, seed: 203 },
  { id: 'shot07_npc04', originCm: [0, 126, -60], startSec: 19.45, durationSec: 1.55, billCount: 7, particleCount: 30, seed: 204 },
  { id: 'shot07_npc05', originCm: [0, 120, 100], startSec: 19.65, durationSec: 1.55, billCount: 7, particleCount: 30, seed: 205 },
  { id: 'shot07_npc06', originCm: [0, 128, 260], startSec: 19.85, durationSec: 1.55, billCount: 7, particleCount: 30, seed: 206 },
  { id: 'shot07_npc07', originCm: [0, 124, 420], startSec: 20.05, durationSec: 1.55, billCount: 7, particleCount: 30, seed: 207 },
  { id: 'shot07_npc08', originCm: [0, 122, 580], startSec: 20.25, durationSec: 1.55, billCount: 7, particleCount: 30, seed: 208 },
];

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createGoldSparkTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255, 248, 200, 1)');
  g.addColorStop(0.32, 'rgba(255, 206, 78, 0.92)');
  g.addColorStop(0.7, 'rgba(232, 164, 34, 0.25)');
  g.addColorStop(1, 'rgba(232, 164, 34, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

interface BurstBillItem {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rx0: number;
  rz0: number;
  spinY: number;
  spinX: number;
  delay: number;
}

interface BurstParticleState {
  origin: THREE.Vector3;
  vx: number;
  vy: number;
  vz: number;
  delay: number;
  life: number;
}

interface BurstRuntime {
  spec: MoneyBurstSpec;
  group: THREE.Group;
  bills: BurstBillItem[];
  points: THREE.Points;
  posAttr: THREE.BufferAttribute;
  pStates: BurstParticleState[];
  pMat: THREE.PointsMaterial;
}

export interface EpisodeVfxHandle {
  root: THREE.Group;
  update: (episodeId: string | null | undefined, timeSec: number) => void;
  dispose: () => void;
}

export function createEpisodeVfxHandle(): EpisodeVfxHandle {
  const root = new THREE.Group();
  root.name = 'kiboverse_episode_vfx';
  root.visible = false;

  const billGeo = new THREE.BoxGeometry(cmToRig(16), cmToRig(0.4), cmToRig(7.8));
  const billTex = getBanknoteTexture();
  const billMatBase = new THREE.MeshStandardMaterial({
    color: billTex ? 0xffffff : 0x5d9c6c,
    map: billTex ?? undefined,
    roughness: 0.65,
    metalness: 0.08,
    emissive: new THREE.Color('#2E5232'),
    emissiveIntensity: 0.14,
  });

  const sparkTex = createGoldSparkTexture();
  const bursts: BurstRuntime[] = [];

  for (const spec of HARGA_KEBOHONGAN_BURSTS) {
    const group = new THREE.Group();
    group.name = `vfx_burst_${spec.id}`;
    group.visible = false;
    const rand = seededRand(spec.seed);

    const bills: BurstBillItem[] = [];
    for (let i = 0; i < spec.billCount; i++) {
      const m = new THREE.Mesh(billGeo, billMatBase.clone());
      m.castShadow = false;
      m.receiveShadow = false;
      group.add(m);
      const ang = rand() * Math.PI * 2;
      const spd = 28 + rand() * 58;
      bills.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: 75 + rand() * 92,
        vz: Math.sin(ang) * spd,
        rx0: (rand() - 0.5) * 1.4,
        rz0: (rand() - 0.5) * 1.4,
        spinY: (rand() - 0.5) * 9,
        spinX: 3 + rand() * 6,
        delay: (i / Math.max(1, spec.billCount)) * 0.28,
      });
    }

    const posArr = new Float32Array(spec.particleCount * 3);
    const pGeo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(posArr, 3);
    pGeo.setAttribute('position', posAttr);
    const pMat = new THREE.PointsMaterial({
      color: 0xffd76a,
      map: sparkTex ?? undefined,
      size: cmToRig(18),
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    const points = new THREE.Points(pGeo, pMat);
    points.frustumCulled = false;
    group.add(points);

    const pStates: BurstParticleState[] = [];
    const baseOrig = new THREE.Vector3(
      cmToRig(spec.originCm[0]),
      cmToRig(spec.originCm[1]),
      cmToRig(spec.originCm[2])
    );
    for (let i = 0; i < spec.particleCount; i++) {
      const ang = rand() * Math.PI * 2;
      const r = rand() * 44;
      pStates.push({
        origin: baseOrig,
        vx: Math.cos(ang) * (r * 1.4),
        vy: 58 + rand() * 145,
        vz: Math.sin(ang) * (r * 1.4),
        delay: 0.08 + rand() * 0.48,
        life: 0.65 + rand() * 0.7,
      });
    }

    root.add(group);
    bursts.push({ spec, group, bills, points, posAttr, pStates, pMat });
  }

  // Soft high-altitude 10:00 AM light clouds drifting lazily across sky
  const cloudsGroup = new THREE.Group();
  cloudsGroup.name = 'hk_sky_clouds';
  const cloudMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#FAFBFD'),
    roughness: 0.96,
    metalness: 0.0,
    emissive: new THREE.Color('#E8F1FA'),
    emissiveIntensity: 0.35,
  });
  const cloudDefs = [
    { x: -1800, y: 2450, z: -3600, s: 1.35 },
    { x: 400, y: 2620, z: -4100, s: 1.65 },
    { x: 2400, y: 2380, z: -3400, s: 1.2 },
    { x: -3200, y: 2550, z: -2600, s: 1.15 },
  ];
  const cloudPuffs: Array<{ grp: THREE.Group; baseX: number; speed: number }> = [];
  const puffGeo = new THREE.SphereGeometry(cmToRig(240), 12, 8);
  for (let i = 0; i < cloudDefs.length; i++) {
    const d = cloudDefs[i];
    const cg = new THREE.Group();
    const mk = (ox: number, oy: number, oz: number, sx: number, sy: number, sz: number) => {
      const m = new THREE.Mesh(puffGeo, cloudMat);
      m.position.set(cmToRig(ox), cmToRig(oy), cmToRig(oz));
      m.scale.set(sx * d.s, sy * d.s, sz * d.s);
      cg.add(m);
    };
    mk(0, 0, 0, 1.8, 0.52, 0.9);
    mk(-220, -25, 40, 1.2, 0.42, 0.78);
    mk(210, -20, -30, 1.3, 0.45, 0.8);
    cg.position.set(cmToRig(d.x), cmToRig(d.y), cmToRig(d.z));
    cloudsGroup.add(cg);
    cloudPuffs.push({ grp: cg, baseX: d.x, speed: 12 + i * 3 });
  }
  root.add(cloudsGroup);

  const update = (episodeId: string | null | undefined, timeSec: number) => {
    const active = episodeId === 'ep_harga_kebohongan';
    root.visible = active;
    if (!active) return;

    // Drift sky clouds smoothly & deterministically
    for (const cp of cloudPuffs) {
      cp.grp.position.x = cmToRig(cp.baseX + timeSec * cp.speed);
    }

    for (const b of bursts) {
      const localT = timeSec - b.spec.startSec;
      if (localT < 0 || localT > b.spec.durationSec) {
        b.group.visible = false;
        continue;
      }
      b.group.visible = true;
      const origX = cmToRig(b.spec.originCm[0]);
      const origY = cmToRig(b.spec.originCm[1]);
      const origZ = cmToRig(b.spec.originCm[2]);

      // Fluttering 3D banknotes rising & shrinking as they dissolve into golden dust
      for (const bill of b.bills) {
        const bt = localT - bill.delay;
        if (bt < 0 || bt > 1.05) {
          bill.mesh.visible = false;
          continue;
        }
        const p = bt / 1.05;
        bill.mesh.visible = true;
        const flutter = Math.sin(bt * 16 + bill.spinY) * cmToRig(8);
        bill.mesh.position.set(
          origX + cmToRig(bill.vx * bt) + flutter,
          origY + cmToRig(bill.vy * bt - 26 * bt * bt),
          origZ + cmToRig(bill.vz * bt)
        );
        bill.mesh.rotation.set(
          bill.rx0 + bt * bill.spinX,
          bt * bill.spinY,
          bill.rz0 + Math.sin(bt * 9) * 0.6
        );
        // Solid banknote shrinks & vanishes only as it transforms into particles near p>0.62
        const sc = p < 0.58 ? 1.0 : Math.max(0.01, 1.0 - (p - 0.58) / 0.42);
        bill.mesh.scale.set(sc, sc, sc);
      }

      // Rising shimmering golden particles
      const arr = b.posAttr.array as Float32Array;
      let anyVisible = false;
      for (let i = 0; i < b.pStates.length; i++) {
        const ps = b.pStates[i];
        const pt = localT - ps.delay;
        if (pt < 0 || pt > ps.life) {
          arr[i * 3] = 0;
          arr[i * 3 + 1] = -999;
          arr[i * 3 + 2] = 0;
          continue;
        }
        anyVisible = true;
        const sway = Math.sin(pt * 8 + i) * cmToRig(6);
        arr[i * 3] = ps.origin.x + cmToRig(ps.vx * pt) + sway;
        arr[i * 3 + 1] = ps.origin.y + cmToRig(ps.vy * pt - 18 * pt * pt);
        arr[i * 3 + 2] = ps.origin.z + cmToRig(ps.vz * pt);
      }
      b.posAttr.needsUpdate = true;
      const globalP = localT / b.spec.durationSec;
      b.pMat.opacity = anyVisible
        ? Math.max(0, Math.min(1, globalP < 0.18 ? globalP / 0.18 : (1 - globalP) / 0.45))
        : 0;
    }
  };

  const dispose = () => {
    billGeo.dispose();
    billMatBase.dispose();
    sparkTex?.dispose();
    puffGeo.dispose();
    cloudMat.dispose();
    for (const b of bursts) {
      for (const bill of b.bills) {
        (bill.mesh.material as THREE.Material).dispose();
      }
      b.points.geometry.dispose();
      b.pMat.dispose();
    }
  };

  return { root, update, dispose };
}
