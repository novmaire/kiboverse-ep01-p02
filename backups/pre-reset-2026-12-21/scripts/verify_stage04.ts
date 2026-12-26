import fs from 'node:fs';
import * as THREE from 'three';
import { type KiboverseEpisodeRecord } from './src/types/productionLayout';
import { evaluateProductionCamera, validateEpisodeCameras } from './src/studio/cameraEngine';
import { EXPRESSION_PRESETS } from './src/studio/faceEngine';
import { evaluateWorldProductionFrame } from './src/studio/ikCollisionEngine';
import { flattenEpisodeShots } from './src/studio/motionEngine';
import { resolveMotionId } from './src/studio/motionLibrary';
import { validateEpisodeWorld } from './src/studio/worldEngine';

const EP_PATH = 'public/assets/episodes/ep_kiboverse_001_kota_dilipat/episode.json';
const OUT_PATH = 'production/kiboverse/ep01/paket-04-verification.json';

const ep = JSON.parse(fs.readFileSync(EP_PATH, 'utf8')) as KiboverseEpisodeRecord;
const confirmedExpr = new Set(EXPRESSION_PRESETS.map((e) => e.key));

// 1. Structural & non-duplication checks
const cueIds = ep.cues.map((c) => c.id);
const uniqueCueIds = new Set(cueIds);
const flatShots = flattenEpisodeShots(ep.scenes);

const structural = {
  episodeId: ep.episodeId,
  durationSec: ep.durationSec,
  castCount: ep.cast.length,
  sceneCount: ep.scenes.length,
  shotCount: flatShots.length,
  shotSpanSec: flatShots.length > 0 ? [flatShots[0].startSec, flatShots[flatShots.length - 1].endSec] : null,
  shotsContiguous: flatShots.every((fs, i) => i === 0 || Math.abs(fs.startSec - flatShots[i - 1].endSec) < 0.001),
  narrationCueCount: ep.cues.length,
  duplicateCueIds: cueIds.length - uniqueCueIds.size,
  cuesWithWordTimestamps: ep.cues.filter((c) => Array.isArray(c.wordTimestamps) && c.wordTimestamps.length > 0).map((c) => ({ id: c.id, count: c.wordTimestamps!.length })),
  cues5To12Untouched: ep.cues.slice(4).every((c) => !c.wordTimestamps || c.wordTimestamps.length === 0) && ep.cues[11].endSec === 105,
  propDefinitionsCount: ep.world?.propDefinitions.length ?? 0,
  propInstancesCount: ep.world?.propInstances.length ?? 0,
  propCuesCount: ep.world?.propCues?.length ?? 0,
};

// 2. World & camera validators
const worldVal = validateEpisodeWorld(ep.world, { scenes: ep.scenes, cast: ep.cast });
const camVal = validateEpisodeCameras(ep, flatShots);

// 3. Full 0..35s @ 30 FPS (1,051 frames) deterministic evaluation
const totalFrames = 35 * 30 + 1;
const invalidMotions = new Set<string>();
const invalidExpressions = new Set<string>();
const blockedEvents: Array<{ t: number; shotId: string; actorId: string; by: string[]; pos: { x: number; y: number; z: number } }> = [];
const scaleViolations: Array<{ t: number; actorId: string; scale: unknown }> = [];
const hotelFoldViolations: Array<{ t: number; foldRatio: number; visible: boolean }> = [];
const hotelNewViolations: Array<{ t: number; visible: boolean }> = [];

const actorBaselineScales = new Map<string, string>();
const shotActorSummary: Record<string, Array<{ actorId: string; startPos: unknown; midPos: unknown; endPos: unknown; motionIds: string[]; exprId: string; blocked: boolean; blockedBy: string[] }>> = {};

for (let i = 0; i < totalFrames; i++) {
  const t = Number((i / 30).toFixed(4));
  const frame = evaluateWorldProductionFrame(ep, t);

  if (frame.invalidMotionIds?.length) {
    for (const m of frame.invalidMotionIds) invalidMotions.add(m);
  }

  for (const actor of frame.actors) {
    for (const m of actor.activeMotionIds ?? []) {
      if (!resolveMotionId(m, false)) invalidMotions.add(m);
    }
    if (!confirmedExpr.has(actor.expressionId as (typeof EXPRESSION_PRESETS)[number]['key'])) {
      invalidExpressions.add(`${actor.actorId}@${t}:${actor.expressionId}`);
    }
    const scaleKey = JSON.stringify(actor.member.snapshotConfig.bodyScale);
    if (!actorBaselineScales.has(actor.actorId)) {
      actorBaselineScales.set(actor.actorId, scaleKey);
    } else if (actorBaselineScales.get(actor.actorId) !== scaleKey) {
      scaleViolations.push({ t, actorId: actor.actorId, scale: actor.member.snapshotConfig.bodyScale });
    }
    if (actor.blocked && (i % 15 === 0 || i === totalFrames - 1)) {
      blockedEvents.push({
        t,
        shotId: frame.activeShot?.shot.id ?? '?',
        actorId: actor.actorId,
        by: actor.blockedBy ?? [],
        pos: actor.positionCm,
      });
    }
  }

  const pHotel = frame.world.propsById['p_hotel'];
  if (pHotel && ((pHotel.state.foldRatio ?? 0) > 0.001 || !pHotel.visible)) {
    hotelFoldViolations.push({ t, foldRatio: pHotel.state.foldRatio ?? 0, visible: pHotel.visible });
  }
  const pHotelNew = frame.world.propsById['p_hotel_new'];
  if (pHotelNew && pHotelNew.visible) {
    hotelNewViolations.push({ t, visible: pHotelNew.visible });
  }
}

// 4. Per-shot keyframes & 9:16 camera framing audit
const aspect = 9 / 16;
const shotAudits: Array<Record<string, unknown>> = [];

for (const fsShot of flatShots) {
  const s = fsShot.shot;
  const tStart = Number((fsShot.startSec + 0.05).toFixed(3));
  const tMid = Number((fsShot.startSec + fsShot.durationSec * 0.5).toFixed(3));
  const tEnd = Number(Math.max(fsShot.startSec + 0.05, fsShot.endSec - 0.05).toFixed(3));

  const fStart = evaluateWorldProductionFrame(ep, tStart);
  const fMid = evaluateWorldProductionFrame(ep, tMid);
  const fEnd = evaluateWorldProductionFrame(ep, tEnd);

  const camMid = evaluateProductionCamera(fMid, { aspectOverride: aspect });
  const threeCam = new THREE.PerspectiveCamera(camMid.verticalFovDeg, aspect, camMid.nearCm, camMid.farCm);
  threeCam.position.set(camMid.positionCm.x, camMid.positionCm.y, camMid.positionCm.z);
  threeCam.lookAt(camMid.targetCm.x, camMid.targetCm.y, camMid.targetCm.z);
  threeCam.updateMatrixWorld(true);
  threeCam.updateProjectionMatrix();

  const project = (p: { x: number; y: number; z: number }) => {
    const v = new THREE.Vector3(p.x, p.y, p.z).project(threeCam);
    return {
      ndcX: Number(v.x.toFixed(3)),
      ndcY: Number(v.y.toFixed(3)),
      ndcZ: Number(v.z.toFixed(3)),
      inFrustum: v.z >= -1 && v.z <= 1 && Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1,
    };
  };

  const actorChecks = fMid.actors.map((a) => {
    const aStart = fStart.actors.find((x) => x.actorId === a.actorId);
    const aEnd = fEnd.actors.find((x) => x.actorId === a.actorId);
    const h = a.member.heightCm ?? 168;
    const feetNdc = project(a.positionCm);
    const headNdc = project({ x: a.positionCm.x, y: a.positionCm.y + h, z: a.positionCm.z });
    return {
      actorId: a.actorId,
      expressionId: a.expressionId,
      exprIntensity: a.expressionIntensity,
      activeMotions: a.activeMotionIds,
      startPos: aStart?.positionCm,
      midPos: a.positionCm,
      endPos: aEnd?.positionCm,
      blockedMid: a.blocked,
      blockedByMid: a.blockedBy,
      blockedEnd: aEnd?.blocked,
      blockedByEnd: aEnd?.blockedBy,
      feetNdc,
      headNdc,
    };
  });
  shotActorSummary[s.id] = actorChecks.map((a) => ({
    actorId: a.actorId,
    startPos: a.startPos,
    midPos: a.midPos,
    endPos: a.endPos,
    motionIds: a.activeMotions,
    exprId: a.expressionId,
    blocked: Boolean(a.blockedEnd || a.blockedMid),
    blockedBy: [...new Set([...(a.blockedByMid ?? []), ...(a.blockedByEnd ?? [])])],
  }));

  const distCm = Math.hypot(
    camMid.targetCm.x - camMid.positionCm.x,
    camMid.targetCm.y - camMid.positionCm.y,
    camMid.targetCm.z - camMid.positionCm.z
  );

  let warningSignCheck: unknown = undefined;
  if (s.id === 'shot_06') {
    const pw = fMid.world.propsById['p_warning'];
    if (pw) {
      const center = project({ x: pw.positionCm.x, y: 187.5, z: pw.positionCm.z });
      const left = project({ x: pw.positionCm.x - 55, y: 187.5, z: pw.positionCm.z });
      const right = project({ x: pw.positionCm.x + 55, y: 187.5, z: pw.positionCm.z });
      const top = project({ x: pw.positionCm.x, y: 225, z: pw.positionCm.z });
      const bot = project({ x: pw.positionCm.x, y: 150, z: pw.positionCm.z });
      warningSignCheck = {
        center,
        widthFrac: Number((Math.abs(right.ndcX - left.ndcX) * 0.5).toFixed(3)),
        heightFrac: Number((Math.abs(top.ndcY - bot.ndcY) * 0.5).toFixed(3)),
      };
    }
  }

  shotAudits.push({
    shotId: s.id,
    rangeSec: [fsShot.startSec, fsShot.endSec],
    moveType: s.cameraSpec?.moveType,
    focalLengthMm: s.cameraSpec?.focalLengthMm,
    verticalFovDeg: Number(camMid.verticalFovDeg.toFixed(2)),
    farCm: camMid.farCm,
    distToTargetCm: Number(distCm.toFixed(1)),
    targetInFrustum: project(camMid.targetCm),
    camWarnings: (camMid.warnings ?? []).map((w) => ({ sev: w.severity, code: w.code, msg: w.message })),
    ...(warningSignCheck ? { warningSignCheck } : {}),
    actors: actorChecks,
  });
}

// 5. Key prop continuity checkpoints
const propCheckpoints = [0.0, 2.8, 3.2, 3.5, 5.5, 8.8, 9.2, 12.7, 14.5, 14.9, 18.0, 22.5, 27.5, 30.2, 34.8].map((t) => {
  const f = evaluateWorldProductionFrame(ep, t);
  const pick = (id: string) => {
    const p = f.world.propsById[id];
    if (!p) return null;
    return {
      vis: p.visible,
      fold: Number((p.state.foldRatio ?? 0).toFixed(3)),
      comp: Number((p.state.compactRatio ?? 0).toFixed(3)),
      owner: p.state.ownerActorId ?? null,
      pos: { x: Math.round(p.positionCm.x), y: Math.round(p.positionCm.y), z: Math.round(p.positionCm.z) },
      custom: p.state.custom,
    };
  };
  return {
    t,
    p_home: pick('p_home'),
    p_box_1: pick('p_box_1'),
    p_store: pick('p_store'),
    p_box_2: pick('p_box_2'),
    p_school: pick('p_school'),
    p_box_3: pick('p_box_3'),
    p_hotel: pick('p_hotel'),
    p_hotel_new: pick('p_hotel_new'),
    p_old_module_01: pick('p_old_module_01'),
  };
});

// 6. Seek determinism check (forward then jump backward)
const testTimes = [2.0, 3.5, 7.0, 9.5, 14.0, 18.0, 22.5, 27.5, 32.5];
const forwardSnap = testTimes.map((t) => {
  const f = evaluateWorldProductionFrame(ep, t);
  return JSON.stringify({
    t,
    actors: f.actors.map((a) => ({ id: a.actorId, pos: a.positionCm, expr: a.expressionId, m: a.activeMotionIds })),
    props: ['p_home', 'p_store', 'p_school', 'p_hotel', 'p_box_1', 'p_box_2', 'p_box_3'].map((id) => ({
      id,
      vis: f.world.propsById[id]?.visible,
      fold: f.world.propsById[id]?.state.foldRatio,
      owner: f.world.propsById[id]?.state.ownerActorId,
      pos: f.world.propsById[id]?.positionCm,
    })),
  });
});
const backwardSnap = [...testTimes].reverse().map((t) => {
  const f = evaluateWorldProductionFrame(ep, t);
  return JSON.stringify({
    t,
    actors: f.actors.map((a) => ({ id: a.actorId, pos: a.positionCm, expr: a.expressionId, m: a.activeMotionIds })),
    props: ['p_home', 'p_store', 'p_school', 'p_hotel', 'p_box_1', 'p_box_2', 'p_box_3'].map((id) => ({
      id,
      vis: f.world.propsById[id]?.visible,
      fold: f.world.propsById[id]?.state.foldRatio,
      owner: f.world.propsById[id]?.state.ownerActorId,
      pos: f.world.propsById[id]?.positionCm,
    })),
  });
}).reverse();
const seekDeterministic = forwardSnap.every((s, idx) => s === backwardSnap[idx]);

// 7. Live server list round-trip check
const listRes = await fetch('http://127.0.0.1:3000/api/episodes/list');
const listBody = await listRes.json();
const epEntry = (listBody.episodes ?? listBody).find((e: { episodeId?: string; id?: string }) => (e.episodeId ?? e.id) === 'ep_kiboverse_001_kota_dilipat');
const refEntry = (listBody.episodes ?? listBody).find((e: { episodeId?: string; id?: string }) => (e.episodeId ?? e.id) === 'ep_mxsqjqeh_4gwfa');

const report = {
  verifiedAt: new Date().toISOString(),
  mode: 'headless_engine_eval_30fps_1051_frames',
  webglScreenshotAvailable: false,
  structural,
  worldValidation: { ok: worldVal.ok, errorCount: worldVal.issues.filter((i) => i.severity === 'error').length, warningCount: worldVal.issues.filter((i) => i.severity === 'warning').length, issues: worldVal.issues },
  cameraValidation: { ok: camVal.ok, warnings: camVal.warnings },
  invalidMotions: [...invalidMotions],
  invalidExpressions: [...invalidExpressions],
  scaleViolationsCount: scaleViolations.length,
  hotelFoldViolationsCount: hotelFoldViolations.length,
  hotelNewViolationsCount: hotelNewViolations.length,
  blockedEventsCount: blockedEvents.length,
  blockedEvents,
  seekDeterministic,
  roundTrip: { epEntry, refEntryPreserved: Boolean(refEntry) },
  shotAudits,
  propCheckpoints,
};

fs.writeFileSync(OUT_PATH, JSON.stringify(report, null, 2));

console.log('=== STRUCTURAL ===');
console.log(structural);
console.log('=== WORLD VALIDATION ===', report.worldValidation.ok, 'err:', report.worldValidation.errorCount, 'warn:', report.worldValidation.warningCount);
if (worldVal.issues.length) console.log(worldVal.issues);
console.log('=== CAMERA VALIDATION ===', camVal.ok, 'warnings:', camVal.warnings.length);
for (const w of camVal.warnings) console.log('  CAM:', w.severity, w.code, w.shotId, w.message);
console.log('=== INVARIANTS ===');
console.log({
  invalidMotions: report.invalidMotions,
  invalidExpressions: report.invalidExpressions,
  scaleViolationsCount: report.scaleViolationsCount,
  hotelFoldViolationsCount: report.hotelFoldViolationsCount,
  hotelNewViolationsCount: report.hotelNewViolationsCount,
  blockedEventsCount: report.blockedEventsCount,
  seekDeterministic,
  refEntryPreserved: report.roundTrip.refEntryPreserved,
  epEntry,
});
if (blockedEvents.length) console.log('BLOCKED EVENTS:', blockedEvents.slice(0, 20));
console.log('=== SHOT ACTOR CHECKS ===');
for (const [sid, list] of Object.entries(shotActorSummary)) {
  console.log(sid);
  for (const a of list) {
    console.log(`  ${a.actorId} | m=${a.motionIds.join('+')} | e=${a.exprId} | start=${JSON.stringify(a.startPos)} end=${JSON.stringify(a.endPos)} | blocked=${a.blocked} ${a.blockedBy.join(',')}`);
  }
}
console.log('=== PROP KEY CHECKPOINTS ===');
for (const cp of propCheckpoints) {
  console.log(
    `t=${cp.t}: home=${cp.p_home?.vis}/${cp.p_home?.fold} box1=${cp.p_box_1?.vis}@${cp.p_box_1?.owner ?? `${cp.p_box_1?.pos.x},${cp.p_box_1?.pos.y},${cp.p_box_1?.pos.z}`} | store=${cp.p_store?.vis}/${cp.p_store?.fold} box2=${cp.p_box_2?.vis}@${cp.p_box_2?.owner ?? `${cp.p_box_2?.pos.x},${cp.p_box_2?.pos.y},${cp.p_box_2?.pos.z}`} | school=${cp.p_school?.vis}/${cp.p_school?.fold} box3=${cp.p_box_3?.vis}@${cp.p_box_3?.owner ?? `${cp.p_box_3?.pos.x},${cp.p_box_3?.pos.y},${cp.p_box_3?.pos.z}`} | hotel=${cp.p_hotel?.vis}/${cp.p_hotel?.fold} oldMod1=${cp.p_old_module_01?.custom?.status ?? 'active'}`
  );
}
console.log('=== SHOT 06 WARNING SIGN FRUSTUM ===', shotAudits.find((a) => a.shotId === 'shot_06')?.warningSignCheck);
