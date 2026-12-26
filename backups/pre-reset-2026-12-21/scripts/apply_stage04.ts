import fs from 'node:fs';
import {
  type ExpressionCueItem,
  type KiboverseEpisodeRecord,
  type MotionCueItem,
  type ShotCameraSpec3D,
  type ShotCastPlacement3D,
  type StoryboardSceneSkeleton,
  type StoryboardShotSkeleton,
  type WorldPropCue,
} from './src/types/productionLayout';
import { normalizeShotCameraSpec } from './src/studio/cameraEngine';
import { EXPRESSION_PRESETS } from './src/studio/faceEngine';
import { resolveMotionId } from './src/studio/motionLibrary';

const EP_PATH = 'public/assets/episodes/ep_kiboverse_001_kota_dilipat/episode.json';
const STAGE04_PATH = 'production/kiboverse/ep01/stage-04.json';
const MERGED_PATH = 'production/kiboverse/ep01/stage-04-merged.json';

const CONFIRMED_EXPRESSIONS = new Set(EXPRESSION_PRESETS.map((e) => e.key));

interface ExpressionMappingRecord {
  shotId: string;
  actorId: string;
  sourceExpression: string;
  expressionIntent: string;
  mappedExpressionId: string;
  intensity: number;
  reason: string;
}

const expressionMappingLog: ExpressionMappingRecord[] = [];

function mapExpressionStrict(
  shotId: string,
  actorId: string,
  sourceExpr: string | undefined,
  intent: string | undefined,
  motionId: string | undefined
): { expressionId: string; intensity: number } {
  const rawIntent = (intent || sourceExpr || 'netral').trim();
  const rawSource = (sourceExpr || rawIntent).trim();

  let mapped = rawIntent;
  let intensity = 80;
  let reason = 'Exact active catalog match';

  if (rawSource === 'senang_lembut') {
    mapped = 'senang';
    intensity = 72;
    reason = 'senang_lembut not in active 21 presets -> mapped to confirmed senang (soft intensity 72%)';
  } else if (rawIntent === 'serius' || rawSource === 'serius') {
    // Bram delivering formal relocation announcement at podium (motion: talk)
    mapped = motionId === 'talk' ? 'berbicara' : 'berpikir';
    intensity = 85;
    reason =
      'serius not in active 21 presets -> deliberately mapped to confirmed berbicara (formal podium speech, no silent fallback to netral)';
  } else if (rawIntent === 'curiga' || rawSource === 'curiga') {
    mapped = 'curiga';
    intensity = 80;
    reason = 'Exact active catalog match (curiga)';
  } else if (rawIntent === 'senang' || rawSource === 'senang') {
    mapped = 'senang';
    intensity = rawSource === 'senang_lembut' ? 72 : 80;
    reason = 'Exact active catalog match (senang)';
  } else if (rawIntent === 'netral' && rawSource === 'netral') {
    mapped = 'netral';
    intensity = 100;
    reason = 'Intentional neutral per storyboard';
  }

  if (!CONFIRMED_EXPRESSIONS.has(mapped as (typeof EXPRESSION_PRESETS)[number]['key'])) {
    throw new Error(`Unconfirmed expression ID "${mapped}" for ${shotId}/${actorId} (source=${rawSource}, intent=${rawIntent})`);
  }

  expressionMappingLog.push({
    shotId,
    actorId,
    sourceExpression: rawSource,
    expressionIntent: rawIntent,
    mappedExpressionId: mapped,
    intensity,
    reason,
  });

  return { expressionId: mapped, intensity };
}

function assertMotion(motionId: string, context: string): string {
  const resolved = resolveMotionId(motionId, false);
  if (!resolved) {
    throw new Error(`Motion ID "${motionId}" not in active 40-motion catalog at ${context}`);
  }
  return resolved;
}

const ep = JSON.parse(fs.readFileSync(EP_PATH, 'utf8')) as KiboverseEpisodeRecord;
const stage04 = JSON.parse(fs.readFileSync(STAGE04_PATH, 'utf8')) as {
  operations: Array<{ op: string; path: string; value: unknown }>;
};

const rawScenes = (stage04.operations.find((o) => o.path === '/scenes')?.value ?? []) as Array<Record<string, unknown>>;
const rawShotCues = (stage04.operations.find((o) => o.path === '/cues')?.value ?? []) as Array<{
  id: string;
  shotId: string;
  sceneId: string;
  startSec: number;
  endSec: number;
  text: string;
  productionWordTiming?: Array<{ text: string; startSec: number; endSec: number }>;
}>;

// Validate all cast IDs exist
const castSet = new Set(ep.cast.map((c) => c.castId));
const propSet = new Set(ep.world!.propInstances.map((p) => p.instanceId));

const episodeMotionCues: MotionCueItem[] = [];
const episodeExpressionCues: ExpressionCueItem[] = [];

const shotToPropRefs: Record<string, { sceneId: string; refs: string[] }> = {};

const builtScenes: StoryboardSceneSkeleton[] = rawScenes.map((rs, sIdx) => {
  const sceneId = String(rs.id);
  const rawShots = (rs.shots as Array<Record<string, unknown>>) ?? [];

  const shots: StoryboardShotSkeleton[] = rawShots.map((rsh, shIdx) => {
    const shotId = String(rsh.id);
    const startSec = Number(rsh.startSec);
    const endSec = Number(rsh.endSec);
    const durationSec = Number(rsh.durationSec);
    const prodDetails = (rsh.productionDetails ?? {}) as Record<string, unknown>;
    const propRefs = Array.isArray(prodDetails.propRefs) ? (prodDetails.propRefs as string[]) : [];
    for (const pr of propRefs) {
      if (!propSet.has(pr)) throw new Error(`Missing prop instance "${pr}" referenced by ${shotId}`);
    }
    shotToPropRefs[shotId] = { sceneId, refs: propRefs };

    const matchingCue = rawShotCues.find((c) => c.shotId === shotId);

    // Camera spec normalized to active contract
    const rawCam = (rsh.cameraSpec ?? {}) as Record<string, unknown>;
    const fixedMoveType =
      rawCam.moveType === 'dolly'
        ? 'dolly_in'
        : rawCam.moveType;

    const cameraInput: Record<string, unknown> = {
      cameraId: `cam_${shotId}`,
      shotId,
      ...rawCam,
      moveType: fixedMoveType,
      aspect: 9 / 16,
      sensorGateHeightMm: 36,
      cutMode: 'hard',
      // Shot 01: shift slightly left of p_lamp_01 (-16300,0,540) to eliminate camera_blocked occlusion while keeping Banu left foreground and p_home centered
      ...(shotId === 'shot_01'
        ? {
            positionCm: { x: -17050, y: 380, z: 200 },
            endPositionCm: { x: -16850, y: 340, z: 330 },
            targetCm: { x: -15800, y: 265, z: 1150 },
          }
        : {}),
      // Shot 09 establishing distance is ~24,274 cm; extend far plane so valley buildings behind Z=0 stay visible
      ...(shotId === 'shot_09' ? { farCm: 55000 } : { farCm: 35000 }),
      // Explicit subject reference for framing audit where appropriate
      ...(shotId === 'shot_01'
        ? { subjectRef: { kind: 'prop', id: 'p_home' }, secondarySubjectRef: { kind: 'actor', id: 'cast_banu' } }
        : shotId === 'shot_02'
        ? { subjectRef: { kind: 'actor', id: 'cast_banu' }, secondarySubjectRef: { kind: 'prop', id: 'p_box_1' } }
        : shotId === 'shot_03'
        ? { subjectRef: { kind: 'actor', id: 'cast_banu' } }
        : shotId === 'shot_04'
        ? { subjectRef: { kind: 'actor', id: 'cast_mira' } }
        : shotId === 'shot_05'
        ? { subjectRef: { kind: 'prop', id: 'p_school' }, secondarySubjectRef: { kind: 'actor', id: 'cast_sinta' } }
        : shotId === 'shot_06'
        ? { subjectRef: { kind: 'prop', id: 'p_warning' } }
        : shotId === 'shot_07'
        ? { subjectRef: { kind: 'prop', id: 'p_hotel' } }
        : shotId === 'shot_08'
        ? { subjectRef: { kind: 'actor', id: 'cast_bram' } }
        : { subjectRef: { kind: 'prop', id: 'p_deck' } }),
    };

    const cameraSpec = normalizeShotCameraSpec(cameraInput) as ShotCameraSpec3D;

    const rawPlacements = (rsh.castPlacements as Array<Record<string, unknown>>) ?? [];
    const castPlacements: ShotCastPlacement3D[] = [];
    const shotMotionCues: MotionCueItem[] = [];
    const shotExprCues: ExpressionCueItem[] = [];

    for (const rp of rawPlacements) {
      const actorId = String(rp.actorId);
      const castId = String(rp.castId);
      if (!castSet.has(castId)) throw new Error(`Missing castId "${castId}" in ${shotId}`);

      const pm = (rp.productionMotion ?? {}) as Record<string, unknown>;
      const rawMotionId = String(rp.motionId ?? 'idle');
      const confirmedMotion = assertMotion(rawMotionId, `${shotId}/${actorId}`);
      let pos = { ...(rp.positionCm as { x: number; y: number; z: number }) };
      const yawDeg = Number(rp.yawDeg ?? 0);
      const blendInSec = typeof pm.blendInSec === 'number' ? pm.blendInSec : 0.18;
      const blendOutSec = typeof pm.blendOutSec === 'number' ? pm.blendOutSec : 0.18;

      const mappedExpr = mapExpressionStrict(
        shotId,
        actorId,
        rp.expression as string | undefined,
        pm.expressionIntent as string | undefined,
        confirmedMotion
      );

      let rootMode: 'in_place' | 'root_motion' = rp.rootMode === 'root_motion' ? 'root_motion' : 'in_place';
      let pathWaypointsCm = Array.isArray(rp.pathWaypointsCm)
        ? (rp.pathWaypointsCm as ShotCastPlacement3D['pathWaypointsCm'])
        : undefined;
      let carriedPropRef: string | null = null;
      let targetPropInstanceId: string | null = null;
      let targetAnchorId: string | null = null;
      let lookAtTargetCm: { x: number; y: number; z: number } | null = null;

      // Shot-specific directional & prop attachment continuity from PDF & stage-04.json
      if (shotId === 'shot_01' && actorId === 'cast_banu') {
        lookAtTargetCm = { x: -15800, y: 265, z: 1150 };
        targetPropInstanceId = 'p_home';
      } else if (shotId === 'shot_02' && actorId === 'cast_banu') {
        // Place 40 cm outside p_home west wall (-16180) so Banu does not clip/collide during final panel close
        pos = { x: -16220, y: 0, z: 980 };
        lookAtTargetCm = { x: -15800, y: 35, z: 1150 };
        targetPropInstanceId = 'p_box_1';
      } else if (shotId === 'shot_03' && actorId === 'cast_banu') {
        // Carry while walking 260 cm toward +X: waypoint drives exact displacement, walk_slow drives legs, carry drives upper body
        rootMode = 'in_place';
        pathWaypointsCm = [
          { x: -15750, y: 0, z: 500, timeSec: 0, yawDeg: 90 },
          { x: -15490, y: 0, z: 500, timeSec: 3.8, yawDeg: 90 },
        ];
        carriedPropRef = 'p_box_1';
        targetPropInstanceId = 'p_box_1';
        targetAnchorId = 'right';
      } else if (shotId === 'shot_04' && actorId === 'cast_mira') {
        carriedPropRef = 'p_box_2';
        targetPropInstanceId = 'p_box_2';
        targetAnchorId = 'right';
      } else if (shotId === 'shot_07') {
        // Keep actors cleanly outside solid p_hotel front facade collider (Z=1025) at entrance threshold (zero clipping/scaling)
        if (actorId === 'cast_dara') {
          pos = { x: -6800, y: 0, z: 992 };
          lookAtTargetCm = { x: -6740, y: 140, z: 850 };
        } else if (actorId === 'cast_rafi') {
          pathWaypointsCm = [
            { x: -6950, y: 0, z: 840, timeSec: 0 },
            { x: -6920, y: 0, z: 980, timeSec: 4.75 },
          ];
        } else if (actorId === 'cast_vina') {
          pathWaypointsCm = [
            { x: -6740, y: 0, z: 800, timeSec: 0 },
            { x: -6740, y: 0, z: 965, timeSec: 4.75 },
          ];
        } else if (actorId === 'cast_nino') {
          pathWaypointsCm = [
            { x: -6580, y: 0, z: 710, timeSec: 0 },
            { x: -6580, y: 0, z: 980, timeSec: 4.75 },
          ];
        }
      } else if (shotId === 'shot_08') {
        if (actorId === 'cast_bram') {
          targetPropInstanceId = 'p_podium';
          lookAtTargetCm = { x: -12300, y: 145, z: -1950 };
        } else {
          lookAtTargetCm = { x: -12300, y: 155, z: -1380 };
        }
      } else if (shotId === 'shot_09') {
        if (actorId === 'cast_banu') {
          carriedPropRef = 'p_box_1';
          targetPropInstanceId = 'p_box_1';
          targetAnchorId = 'right';
        } else if (actorId === 'cast_sinta') {
          carriedPropRef = 'p_box_3';
          targetPropInstanceId = 'p_box_3';
          targetAnchorId = 'right';
        }
      }

      const placement: ShotCastPlacement3D = {
        actorId,
        castId,
        positionCm: { x: pos.x, y: pos.y, z: pos.z },
        facingDeg: yawDeg,
        yawDeg,
        visible: true,
        visibleFromSec: typeof rp.visibleFromSec === 'number' ? rp.visibleFromSec : 0,
        visibleToSec: typeof rp.visibleToSec === 'number' ? rp.visibleToSec : durationSec,
        motionId: confirmedMotion,
        rootMode,
        expression: mappedExpr.expressionId,
        expressionIntensity: mappedExpr.intensity,
        ...(lookAtTargetCm ? { lookAtTargetCm } : {}),
        ...(carriedPropRef ? { carriedPropRef } : {}),
        ...(targetPropInstanceId ? { targetPropInstanceId } : {}),
        ...(targetAnchorId ? { targetAnchorId } : {}),
        ...(pathWaypointsCm ? { pathWaypointsCm } : {}),
        preserveContinuity: shotId === 'shot_09' && actorId === 'cast_banu' ? false : false,
        ikContactNotes: String(pm.direction ?? ''),
      };
      castPlacements.push(placement);

      // Build explicit motion cues (shot-relative timeBase='shot')
      if (shotId === 'shot_03' && actorId === 'cast_banu') {
        // Layered walk_slow (base) + carry (upper_body) so Banu walks 260 cm naturally while carrying p_box_1
        shotMotionCues.push({
          cueId: `mc_${shotId}_${actorId}_walk`,
          actorId,
          motionId: assertMotion('walk_slow', `${shotId}/${actorId}_walk`),
          startSec: 0,
          endSec: 3.8,
          speed: 1.18, // 260cm / 3.8s ≈ 68.4 cm/s vs walk_slow 58 cm/s
          intensity: 0.9,
          loop: true,
          blendInSec: 0.18,
          blendOutSec: 0.18,
          rootMode: 'in_place', // pathWaypointsCm handles root XZ deterministically without double-count
          layer: 'base',
          timeBase: 'shot',
          shotId,
        });
        shotMotionCues.push({
          cueId: `mc_${shotId}_${actorId}_carry`,
          actorId,
          motionId: assertMotion('carry', `${shotId}/${actorId}_carry`),
          startSec: 0,
          endSec: durationSec,
          speed: 1,
          intensity: 1,
          loop: true,
          blendInSec: 0.18,
          blendOutSec: 0.18,
          rootMode: 'in_place',
          layer: 'upper_body',
          targetRef: { propInstanceId: 'p_box_1', anchorId: 'right', hand: 'both' },
          timeBase: 'shot',
          shotId,
        });
      } else {
        // Determine proper layer for single cue
        const isUpperOrHead =
          confirmedMotion === 'point' ||
          confirmedMotion === 'wave' ||
          confirmedMotion === 'carry' ||
          confirmedMotion === 'talk' ||
          confirmedMotion === 'cross_arms' ||
          confirmedMotion === 'nod';
        const layer =
          confirmedMotion === 'nod' ? 'head_only' : isUpperOrHead ? 'upper_body' : 'base';

        shotMotionCues.push({
          cueId: `mc_${shotId}_${actorId}`,
          actorId,
          motionId: confirmedMotion,
          startSec: 0,
          endSec: durationSec,
          speed: shotId === 'shot_07' && actorId === 'cast_rafi' ? 0.52 : shotId === 'shot_07' && actorId === 'cast_vina' ? 0.55 : shotId === 'shot_07' && actorId === 'cast_nino' ? 0.7 : shotId === 'shot_09' && actorId === 'cast_mira' ? 0.5 : 1,
          intensity: 1,
          loop:
            confirmedMotion === 'idle' ||
            confirmedMotion === 'walk' ||
            confirmedMotion === 'carry' ||
            confirmedMotion === 'wave' ||
            confirmedMotion === 'talk',
          blendInSec,
          blendOutSec,
          rootMode,
          layer,
          ...(targetPropInstanceId || lookAtTargetCm
            ? {
                targetRef: {
                  ...(targetPropInstanceId ? { propInstanceId: targetPropInstanceId } : {}),
                  ...(targetAnchorId ? { anchorId: targetAnchorId } : {}),
                  ...(lookAtTargetCm ? { targetCm: lookAtTargetCm } : {}),
                  ...(confirmedMotion === 'carry' ? { hand: 'both' as const } : confirmedMotion === 'point' || confirmedMotion === 'wave' ? { hand: 'right' as const } : {}),
                },
              }
            : {}),
          timeBase: 'shot',
          shotId,
        });
      }

      // Build explicit expression cue (shot-relative)
      shotExprCues.push({
        cueId: `ec_${shotId}_${actorId}`,
        actorId,
        expressionId: mappedExpr.expressionId,
        intensity: mappedExpr.intensity,
        startSec: 0,
        endSec: durationSec,
        blendInSec,
        blendOutSec,
        ...(lookAtTargetCm ? { lookAtTargetCm } : {}),
        timeBase: 'shot',
        shotId,
      });
    }

    const shotObj: StoryboardShotSkeleton = {
      id: shotId,
      sceneId,
      order: shIdx + 1,
      title: String(rsh.title),
      framing: String(rsh.framing ?? ''),
      action: String(rsh.action ?? ''),
      dialogueCue: matchingCue?.text ?? '',
      durationSec,
      startTimecode: '',
      startSec,
      endSec,
      castRefs: Array.isArray(rsh.castRefs) ? (rsh.castRefs as string[]) : [],
      castPlacements,
      motionCues: shotMotionCues,
      expressionCues: shotExprCues,
      cameraSpec,
      lightingSpec: {
        presetId: 'kiboverse_cinematic_natural_hd_v1',
        presetVersion: 1,
        profileId: 'siang_outdoor',
        shadows: true,
      },
      planning: {
        camera: `${cameraSpec.shotType ?? rsh.framing} · ${cameraSpec.moveType ?? 'static'} · ${cameraSpec.focalLengthMm ?? 32}mm`,
        cameraPos: `(${cameraSpec.positionCm?.x}, ${cameraSpec.positionCm?.y}, ${cameraSpec.positionCm?.z})`,
        cameraTarget: `(${cameraSpec.targetCm?.x}, ${cameraSpec.targetCm?.y}, ${cameraSpec.targetCm?.z})`,
        cameraLensMm: cameraSpec.focalLengthMm,
        cameraMotion: cameraSpec.moveType,
        lightingSummary: 'siang_outdoor konsisten tanpa auto-zoom',
        continuity: String(prodDetails.event ?? ''),
        ikContactNotes: String(prodDetails.cameraNotes ?? ''),
      },
    };

    return shotObj;
  });

  return {
    id: sceneId,
    order: sIdx + 1,
    title: String(rs.title),
    locationId: String(rs.locationId ?? 'loc_valley'),
    timeOfDay: String(rs.timeOfDay ?? 'siang'),
    durationSec: Number(rs.durationSec),
    startTimecode: '',
    lightingSpec: {
      presetId: 'kiboverse_cinematic_natural_hd_v1',
      presetVersion: 1,
      profileId: 'siang_outdoor',
      shadows: true,
    },
    shots,
  };
});

// Deterministic world propCues for 0..35s (strictly matching WorldPropCue schema & Paket 04 storyboard events)
const propCues: WorldPropCue[] = [
  // SHOT 01 (0..3s): p_home folds 0 -> 0.9 with articulated panels
  {
    cueId: 'pc_s01_p_home_fold_01',
    targetInstanceId: 'p_home',
    sceneId: 'scene_01',
    shotId: 'shot_01',
    timeBase: 'episode',
    operation: 'fold',
    startSec: 0.35,
    endSec: 2.8,
    from: 0,
    to: 0.9,
    easing: 'linear',
    ikEnabled: false,
    finalState: {
      visible: true,
      foldRatio: 0.9,
      custom: { foldState: 'folding', foldRatio: 0.9 },
    },
  },
  // SHOT 02 (3..5s): p_home finishes folding 0.9 -> 1, hides, swaps to p_box_1 at (-15800, 0, 1150)
  {
    cueId: 'pc_s02_p_box_1_move',
    targetInstanceId: 'p_box_1',
    sceneId: 'scene_01',
    shotId: 'shot_02',
    timeBase: 'episode',
    operation: 'move',
    startSec: 2.9,
    endSec: 2.95,
    easing: 'step',
    ikEnabled: false,
    targetPositionCm: { x: -15800, y: 0, z: 1150 },
    targetRotationDeg: { x: 0, y: 0, z: 0 },
  },
  {
    cueId: 'pc_s02_p_home_fold_02',
    targetInstanceId: 'p_home',
    sceneId: 'scene_01',
    shotId: 'shot_02',
    timeBase: 'episode',
    operation: 'fold',
    startSec: 3.0,
    endSec: 3.4,
    from: 0.9,
    to: 1.0,
    easing: 'ease_in_out',
    ikEnabled: false,
    finalState: {
      foldRatio: 1.0,
      compactRatio: 1.0,
      custom: { foldState: 'closed', foldRatio: 1.0 },
    },
  },
  {
    cueId: 'pc_s02_p_home_hide',
    targetInstanceId: 'p_home',
    sceneId: 'scene_01',
    shotId: 'shot_02',
    timeBase: 'episode',
    operation: 'visibility',
    startSec: 3.4,
    endSec: 3.41,
    contactTimeSec: 3.4,
    visibility: false,
    ikEnabled: false,
    finalState: { visible: false, foldRatio: 1.0, compactRatio: 1.0, custom: { foldState: 'closed', foldRatio: 1.0 } },
  },
  {
    cueId: 'pc_s02_p_box_1_show',
    targetInstanceId: 'p_box_1',
    sceneId: 'scene_01',
    shotId: 'shot_02',
    timeBase: 'episode',
    operation: 'visibility',
    startSec: 3.4,
    endSec: 3.41,
    contactTimeSec: 3.4,
    visibility: true,
    ikEnabled: false,
    finalState: { visible: true, custom: { sourceProp: 'p_home', owner: 'cast_banu' } },
  },
  // SHOT 03 (5..9s): Attach p_box_1 to Banu while he carries & walks 260cm along p_path_2
  {
    cueId: 'pc_s03_p_box_1_attach_banu',
    targetInstanceId: 'p_box_1',
    sceneId: 'scene_02',
    shotId: 'shot_03',
    timeBase: 'episode',
    operation: 'attach',
    startSec: 5.0,
    endSec: 5.05,
    contactTimeSec: 5.0,
    actorId: 'cast_banu',
    hand: 'right',
    anchorId: 'right',
    ikEnabled: false,
    finalState: { visible: true, ownerActorId: 'cast_banu', ownerHand: 'right' },
  },
  // SHOT 04 (9..12.5s): p_store already folded off-screen before shot cut; p_box_2 revealed & attached to Mira
  {
    cueId: 'pc_s04_p_store_folded',
    targetInstanceId: 'p_store',
    sceneId: 'scene_02',
    shotId: 'shot_04',
    timeBase: 'episode',
    operation: 'fold',
    startSec: 8.95,
    endSec: 8.98,
    from: 0,
    to: 1.0,
    easing: 'step',
    ikEnabled: false,
    finalState: { foldRatio: 1.0, compactRatio: 1.0, custom: { foldState: 'closed', foldRatio: 1.0 } },
  },
  {
    cueId: 'pc_s04_p_store_hide',
    targetInstanceId: 'p_store',
    sceneId: 'scene_02',
    shotId: 'shot_04',
    timeBase: 'episode',
    operation: 'visibility',
    startSec: 8.98,
    endSec: 8.99,
    contactTimeSec: 8.98,
    visibility: false,
    ikEnabled: false,
    finalState: { visible: false, foldRatio: 1.0, compactRatio: 1.0, custom: { foldState: 'closed', foldRatio: 1.0 } },
  },
  {
    cueId: 'pc_s04_p_box_2_move',
    targetInstanceId: 'p_box_2',
    sceneId: 'scene_02',
    shotId: 'shot_04',
    timeBase: 'episode',
    operation: 'move',
    startSec: 8.9,
    endSec: 8.95,
    easing: 'step',
    ikEnabled: false,
    targetPositionCm: { x: -14050, y: 0, z: 1000 },
    targetRotationDeg: { x: 0, y: 0, z: 0 },
  },
  {
    cueId: 'pc_s04_p_box_2_show',
    targetInstanceId: 'p_box_2',
    sceneId: 'scene_02',
    shotId: 'shot_04',
    timeBase: 'episode',
    operation: 'visibility',
    startSec: 8.98,
    endSec: 8.99,
    contactTimeSec: 8.98,
    visibility: true,
    ikEnabled: false,
    finalState: { visible: true, custom: { sourceProp: 'p_store', owner: 'cast_mira' } },
  },
  {
    cueId: 'pc_s04_p_box_2_attach_mira',
    targetInstanceId: 'p_box_2',
    sceneId: 'scene_02',
    shotId: 'shot_04',
    timeBase: 'episode',
    operation: 'attach',
    startSec: 9.0,
    endSec: 9.05,
    contactTimeSec: 9.0,
    actorId: 'cast_mira',
    hand: 'right',
    anchorId: 'right',
    ikEnabled: false,
    finalState: { visible: true, ownerActorId: 'cast_mira', ownerHand: 'right' },
  },
  // SHOT 05 (12.5..16s): p_school folds 0 -> 1, hides, swaps to p_box_3 (40x40x40) at (-10500, 0, 1850)
  {
    cueId: 'pc_s05_p_box_3_move',
    targetInstanceId: 'p_box_3',
    sceneId: 'scene_02',
    shotId: 'shot_05',
    timeBase: 'episode',
    operation: 'move',
    startSec: 14.7,
    endSec: 14.75,
    easing: 'step',
    ikEnabled: false,
    targetPositionCm: { x: -10500, y: 0, z: 1850 },
    targetRotationDeg: { x: 0, y: 0, z: 0 },
  },
  {
    cueId: 'pc_s05_p_school_fold',
    targetInstanceId: 'p_school',
    sceneId: 'scene_02',
    shotId: 'shot_05',
    timeBase: 'episode',
    operation: 'fold',
    startSec: 12.6,
    endSec: 14.8,
    from: 0,
    to: 1.0,
    easing: 'linear',
    ikEnabled: false,
    finalState: { foldRatio: 1.0, compactRatio: 1.0, custom: { foldState: 'closed', foldRatio: 1.0 } },
  },
  {
    cueId: 'pc_s05_p_school_hide',
    targetInstanceId: 'p_school',
    sceneId: 'scene_02',
    shotId: 'shot_05',
    timeBase: 'episode',
    operation: 'visibility',
    startSec: 14.8,
    endSec: 14.81,
    contactTimeSec: 14.8,
    visibility: false,
    ikEnabled: false,
    finalState: { visible: false, foldRatio: 1.0, compactRatio: 1.0, custom: { foldState: 'closed', foldRatio: 1.0 } },
  },
  {
    cueId: 'pc_s05_p_box_3_show',
    targetInstanceId: 'p_box_3',
    sceneId: 'scene_02',
    shotId: 'shot_05',
    timeBase: 'episode',
    operation: 'visibility',
    startSec: 14.8,
    endSec: 14.81,
    contactTimeSec: 14.8,
    visibility: true,
    ikEnabled: false,
    finalState: { visible: true, custom: { sourceProp: 'p_school', owner: 'cast_sinta' } },
  },
  // SHOT 09 (30..35s): p_old_module_01 marked empty (p_hotel stays OPEN with 4 occupants!), p_box_2 detached at drop spot, p_box_3 attached to Sinta
  {
    cueId: 'pc_s09_p_old_module_01_empty',
    targetInstanceId: 'p_old_module_01',
    sceneId: 'scene_04',
    shotId: 'shot_09',
    timeBase: 'episode',
    operation: 'set_state',
    startSec: 30.0,
    endSec: 30.05,
    contactTimeSec: 30.0,
    ikEnabled: false,
    finalState: { custom: { status: 'empty', occupantCount: 0 } },
  },
  {
    cueId: 'pc_s09_p_box_2_detach_mira',
    targetInstanceId: 'p_box_2',
    sceneId: 'scene_04',
    shotId: 'shot_09',
    timeBase: 'episode',
    operation: 'detach',
    startSec: 30.0,
    endSec: 30.05,
    contactTimeSec: 30.0,
    ikEnabled: false,
    targetPositionCm: { x: -14680, y: 0, z: 510 },
    targetRotationDeg: { x: 0, y: 90, z: 0 },
    finalState: { visible: true, ownerActorId: null, ownerHand: null },
  },
  {
    cueId: 'pc_s09_p_box_3_attach_sinta',
    targetInstanceId: 'p_box_3',
    sceneId: 'scene_04',
    shotId: 'shot_09',
    timeBase: 'episode',
    operation: 'attach',
    startSec: 30.0,
    endSec: 30.05,
    contactTimeSec: 30.0,
    actorId: 'cast_sinta',
    hand: 'right',
    anchorId: 'right',
    ikEnabled: false,
    finalState: { visible: true, ownerActorId: 'cast_sinta', ownerHand: 'right' },
  },
];

// Update sceneRefs/shotRefs on propInstances for shots 01..09 (additive only)
const updatedPropInstances = ep.world!.propInstances.map((inst) => {
  const sRefs = new Set(inst.sceneRefs ?? []);
  const shRefs = new Set(inst.shotRefs ?? []);
  for (const [shotId, info] of Object.entries(shotToPropRefs)) {
    if (info.refs.includes(inst.instanceId)) {
      sRefs.add(info.sceneId);
      shRefs.add(shotId);
    }
  }
  return {
    ...inst,
    sceneRefs: [...sRefs].sort(),
    shotRefs: [...shRefs].sort(),
  };
});

// Link cue_narr_01..04 to scene_01..04 and merge wordTimestamps from stage-04.json WITHOUT duplicating cues (keep exact 12 cues!)
const cueSceneMap: Record<string, { sceneId: string; shotIds: string[] }> = {
  cue_narr_01: { sceneId: 'scene_01', shotIds: ['shot_01', 'shot_02'] },
  cue_narr_02: { sceneId: 'scene_02', shotIds: ['shot_03', 'shot_04', 'shot_05'] },
  cue_narr_03: { sceneId: 'scene_03', shotIds: ['shot_06', 'shot_07'] },
  cue_narr_04: { sceneId: 'scene_04', shotIds: ['shot_08', 'shot_09'] },
};

const updatedCues = ep.cues.map((cue) => {
  const mapping = cueSceneMap[cue.id];
  if (!mapping) return cue; // Keep cue_narr_05..12 completely untouched!

  const mergedWords: Array<{ word: string; startSec: number; endSec: number }> = [];
  for (const sid of mapping.shotIds) {
    const sc = rawShotCues.find((c) => c.shotId === sid);
    if (!sc?.productionWordTiming) continue;
    for (const w of sc.productionWordTiming) {
      mergedWords.push({
        word: w.text,
        startSec: w.startSec,
        endSec: w.endSec,
      });
    }
  }
  return {
    ...cue,
    wordTimestamps: mergedWords,
    // Keep canonical metadata strictly intact
    speakerId: cue.speakerId,
    speakerName: cue.speakerName,
    text: cue.text,
    startSec: cue.startSec,
    endSec: cue.endSec,
    ...((cue as Record<string, unknown>).voStatus ? { voStatus: (cue as Record<string, unknown>).voStatus } : {}),
  };
});

if (updatedCues.length !== 12) {
  throw new Error(`Expected exactly 12 canonical narration cues, got ${updatedCues.length}`);
}

// Keep ep.world intact except propCues & updated propInstances sceneRefs/shotRefs
const updatedEpisode: KiboverseEpisodeRecord = {
  ...ep,
  scenes: builtScenes,
  cues: updatedCues,
  motionCues: episodeMotionCues,
  expressionCues: episodeExpressionCues,
  world: {
    ...ep.world!,
    propInstances: updatedPropInstances,
    propCues,
  },
  visualSpec: {
    ...ep.visualSpec!,
    presetId: 'kiboverse_cinematic_natural_hd_v1',
    presetVersion: 1,
    lighting: {
      ...(ep.visualSpec?.lighting ?? {}),
      profileId: 'siang_outdoor',
      shadows: true,
    },
  },
};

fs.writeFileSync(
  MERGED_PATH,
  JSON.stringify(
    {
      episodeId: updatedEpisode.episodeId,
      stage: 'paket_04',
      expressionMappingLog,
      cueSceneMap,
      scenes: updatedEpisode.scenes,
      propCues: updatedEpisode.world!.propCues,
      narrationCueCount: updatedEpisode.cues.length,
    },
    null,
    2
  )
);

console.log(`Built Paket 04: ${builtScenes.length} scenes, ${builtScenes.reduce((s, x) => s + x.shots.length, 0)} shots, ${propCues.length} propCues, ${updatedCues.length} narration cues`);
console.log('Expression mapping summary:');
for (const m of expressionMappingLog) {
  console.log(`  ${m.shotId}/${m.actorId}: src=${m.sourceExpression} intent=${m.expressionIntent} -> ${m.mappedExpressionId} (${m.intensity}%)`);
}

// Persist via live server API
const res = await fetch('http://127.0.0.1:3000/api/episodes/save', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ episode: updatedEpisode, mediaBinaries: [] }),
});
const body = await res.json();
if (!res.ok || body.ok === false) {
  console.error('SAVE FAILED:', res.status, body);
  process.exit(1);
}
console.log('SAVE OK:', res.status, body);
