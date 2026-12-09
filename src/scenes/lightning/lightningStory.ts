// "The Man Lightning Couldn't Finish" — 50 s (1,500 frames @ 30 fps) shot schedule, strike schedule & staging.
// 22 cuts (45–98 f each) aligned to ElevenLabs word timestamps (shorts/lightning/voice/words.json).
import { CharacterFX, ExpressionName, HeldPropKind, PoseName } from "../../characters/types";
import { DirectorShot, V3 } from "../cameraDirector";

export const FPS = 30;
export const WIDTH = 720;
export const HEIGHT = 1280;
export const DURATION_S = 50;
export const TOTAL_FRAMES = 1500;

export type LightningScene = "ridge" | "road" | "yard" | "river" | "station" | "museum";

export const LIGHTNING_SHOTS: DirectorShot[] = [
  // HOOK — summit ridge, fire lookout tower behind
  { id: 1, a: 0, b: 66, scene: "ridge", angleType: "wide_establish", posFrom: [1.9, 1.55, 7.4], posTo: [1.45, 1.5, 6.5], lookFrom: [-0.5, 2.3, -2.0], lookTo: [-0.4, 2.1, -2.0], fov: 46, dutchDeg: 1.5, shakeFrames: [36], shakeAmp: 0.09, bokehStrength: 6.5, focusPoint: [0.3, 1.3, 0], label: "hook_ridge_strike" },
  { id: 2, a: 66, b: 125, scene: "ridge", angleType: "closeup_reaction", posFrom: [0.62, 1.5, 2.15], posTo: [0.5, 1.52, 1.8], lookFrom: [0.3, 1.48, 0], lookTo: [0.3, 1.5, 0], fov: 34, dutchDeg: -2.5, bokehStrength: 14, focusPoint: [0.3, 1.5, 0], label: "and_lived_cu" },
  { id: 3, a: 125, b: 190, scene: "ridge", angleType: "medium_action", posFrom: [-1.3, 1.25, 3.7], posTo: [-0.95, 1.28, 3.25], lookFrom: [0.3, 1.15, 0], lookTo: [0.25, 1.18, 0], fov: 38, dutchDeg: -2, bokehStrength: 11, focusPoint: [0.3, 1.2, 0], label: "park_ranger_intro" },
  { id: 4, a: 190, b: 262, scene: "ridge", angleType: "low_dutch", posFrom: [1.6, 0.45, 3.7], posTo: [1.35, 0.55, 3.25], lookFrom: [-0.9, 3.4, -3.6], lookTo: [-1.1, 3.9, -3.8], fov: 48, dutchDeg: 6, bokehStrength: 7, focusPoint: [0.3, 1.4, 0], label: "fire_tower_no_rod" },
  { id: 5, a: 262, b: 337, scene: "ridge", angleType: "foreground_ots", posFrom: [-1.15, 0.85, 3.75], posTo: [-0.9, 0.92, 3.3], lookFrom: [0.3, 0.95, 0], lookTo: [0.3, 1.0, 0], fov: 38, dutchDeg: 3.5, shakeFrames: [296], shakeAmp: 0.08, bokehStrength: 13, focusPoint: [0.3, 1.0, 0], label: "strike1_shoe" },
  // STRIKE 2 — night road, truck cab
  { id: 6, a: 337, b: 435, scene: "road", angleType: "medium_action", posFrom: [1.75, 1.7, 3.3], posTo: [1.2, 1.62, 2.55], lookFrom: [0.55, 1.5, 0.1], lookTo: [0.55, 1.52, 0.1], fov: 38, dutchDeg: -2.5, shakeFrames: [383], shakeAmp: 0.08, bokehStrength: 12, focusPoint: [0.6, 1.55, 0.1], label: "strike2_truck_eyebrows" },
  // STRIKE 3 — front yard, utility transformer
  { id: 7, a: 435, b: 500, scene: "yard", angleType: "wide_establish", posFrom: [2.3, 1.75, 6.6], posTo: [1.7, 1.62, 5.7], lookFrom: [-0.4, 2.4, -2.4], lookTo: [-0.5, 2.2, -2.4], fov: 46, dutchDeg: 1.2, bokehStrength: 6, focusPoint: [0, 1.2, 0.4], label: "front_yard_establish" },
  { id: 8, a: 500, b: 550, scene: "yard", angleType: "low_dutch", posFrom: [1.05, 0.6, 2.9], posTo: [0.9, 0.66, 2.5], lookFrom: [-0.4, 2.1, -0.8], lookTo: [-0.45, 2.2, -0.8], fov: 46, dutchDeg: 5.5, shakeFrames: [503], shakeAmp: 0.09, bokehStrength: 9, focusPoint: [0, 1.3, 0.4], label: "strike3_shoulder" },
  // STRIKE 4 — ranger station
  { id: 9, a: 550, b: 610, scene: "station", angleType: "wide_establish", posFrom: [-1.7, 1.75, 3.1], posTo: [-1.35, 1.65, 2.6], lookFrom: [0.3, 1.25, -1.2], lookTo: [0.3, 1.22, -1.2], fov: 44, dutchDeg: -1.5, bokehStrength: 7, focusPoint: [0.3, 1.2, -0.7], label: "station_establish" },
  { id: 10, a: 610, b: 660, scene: "station", angleType: "closeup_reaction", posFrom: [0.62, 1.52, 1.45], posTo: [0.5, 1.54, 1.12], lookFrom: [0.3, 1.55, -0.7], lookTo: [0.3, 1.58, -0.7], fov: 36, dutchDeg: 3.5, shakeFrames: [620], bokehStrength: 14, focusPoint: [0.3, 1.55, -0.7], label: "strike4_hair_fire" },
  { id: 11, a: 660, b: 748, scene: "station", angleType: "medium_action", posFrom: [1.75, 1.3, 2.45], posTo: [1.25, 1.3, 1.95], lookFrom: [0.3, 1.1, -0.7], lookTo: [0.3, 1.12, -0.7], fov: 38, dutchDeg: -2.5, bokehStrength: 11, focusPoint: [0.3, 1.1, -0.7], label: "water_can_everywhere" },
  // STRIKE 5 — the cloud that follows
  { id: 12, a: 748, b: 825, scene: "road", angleType: "wide_establish", posFrom: [-4.6, 2.3, 7.6], posTo: [-3.7, 2.05, 6.7], lookFrom: [0.6, 2.7, -0.5], lookTo: [0.6, 2.5, -0.5], fov: 46, dutchDeg: 2, bokehStrength: 5.5, focusPoint: [0.6, 1.5, 0.1], label: "cloud_follows_truck" },
  { id: 13, a: 825, b: 905, scene: "road", angleType: "low_dutch", posFrom: [1.35, 0.5, 4.8], posTo: [1.1, 0.58, 4.15], lookFrom: [-0.2, 1.8, 1.5], lookTo: [-0.2, 1.9, 1.5], fov: 44, dutchDeg: -6, shakeFrames: [859], shakeAmp: 0.1, bokehStrength: 10, focusPoint: [-0.2, 1.3, 1.7], label: "strike5_boom" },
  { id: 14, a: 905, b: 961, scene: "road", angleType: "closeup_reaction", posFrom: [0.1, 1.55, 3.55], posTo: [-0.05, 1.56, 3.15], lookFrom: [-0.2, 1.55, 1.7], lookTo: [-0.2, 1.58, 1.7], fov: 36, dutchDeg: 2.5, bokehStrength: 13, focusPoint: [-0.2, 1.55, 1.7], label: "water_douse" },
  // STRIKE 6 — running from another cloud
  { id: 15, a: 961, b: 1030, scene: "ridge", angleType: "medium_action", posFrom: [3.2, 1.2, 5.4], posTo: [0.4, 1.15, 5.0], lookFrom: [1.4, 2.3, 0], lookTo: [-0.9, 2.3, 0], fov: 46, dutchDeg: -2.5, bokehStrength: 9, focusPoint: [0.3, 1.2, 0], label: "running_from_cloud" },
  { id: 16, a: 1030, b: 1076, scene: "ridge", angleType: "low_dutch", posFrom: [-0.15, 0.42, 3.1], posTo: [-0.3, 0.48, 2.7], lookFrom: [-1.0, 1.05, 0], lookTo: [-1.05, 1.1, 0], fov: 42, dutchDeg: 5, shakeFrames: [1043], shakeAmp: 0.09, bokehStrength: 11, focusPoint: [-1.0, 1.0, 0], label: "strike6_ankle" },
  // STRIKE 7 — trout creek + bear
  { id: 17, a: 1076, b: 1135, scene: "river", angleType: "wide_establish", posFrom: [1.2, 1.65, 5.5], posTo: [0.8, 1.52, 4.7], lookFrom: [-0.2, 1.1, -1.4], lookTo: [-0.25, 1.05, -1.4], fov: 44, dutchDeg: 1.5, shakeFrames: [1110], shakeAmp: 0.09, bokehStrength: 7, focusPoint: [-0.6, 1.2, 0], label: "strike7_fishing" },
  { id: 18, a: 1135, b: 1205, scene: "river", angleType: "two_shot", posFrom: [0.2, 1.3, 4.5], posTo: [0.1, 1.32, 3.9], lookFrom: [0.08, 1.15, 0], lookTo: [0.08, 1.17, 0], fov: 38, dutchDeg: -3, bokehStrength: 12, focusPoint: [0.1, 1.2, 0.1], label: "bear_steals_trout" },
  // AFTERMATH
  { id: 19, a: 1205, b: 1294, scene: "station", angleType: "wide_establish", posFrom: [0.25, 1.75, 4.7], posTo: [0.2, 1.62, 3.95], lookFrom: [0.1, 1.25, -1.0], lookTo: [0.1, 1.2, -1.0], fov: 46, dutchDeg: -1.5, bokehStrength: 6, focusPoint: [0.2, 1.2, -0.3], label: "nobody_stands_near_roy" },
  { id: 20, a: 1294, b: 1384, scene: "museum", angleType: "foreground_ots", posFrom: [-1.75, 1.55, 1.55], posTo: [-1.3, 1.48, 0.95], lookFrom: [-0.85, 1.2, -1.2], lookTo: [-0.85, 1.18, -1.2], fov: 40, dutchDeg: 2.5, bokehStrength: 12, focusPoint: [-0.85, 1.2, -1.2], label: "hats_in_museum" },
  // FINALE — the sky tries once more
  { id: 21, a: 1384, b: 1440, scene: "ridge", angleType: "low_dutch", posFrom: [1.05, 0.5, 3.3], posTo: [0.92, 0.56, 2.85], lookFrom: [0.3, 1.45, 0], lookTo: [0.3, 1.5, 0], fov: 44, dutchDeg: -6, shakeFrames: [1398], shakeAmp: 0.1, bokehStrength: 10, focusPoint: [0.3, 1.3, 0], label: "sky_hit_him_again" },
  { id: 22, a: 1440, b: 1500, scene: "ridge", angleType: "closeup_reaction", posFrom: [0.5, 1.5, 2.35], posTo: [0.42, 1.52, 1.85], lookFrom: [0.3, 1.48, 0], lookTo: [0.3, 1.52, 0], fov: 34, dutchDeg: 2, bokehStrength: 14, focusPoint: [0.3, 1.5, 0], label: "kept_getting_back_up" },
];

/** Lightning strikes: frame, scene, bolt origin -> impact. */
export interface StrikeDef {
  frame: number;
  scene: LightningScene;
  from: V3;
  to: V3;
  seed: number;
  /** Does the bolt hit Roy (drives soot/smoke)? */
  hitsRoy: boolean;
  /** Window-only flash (interiors). */
  windowOnly?: boolean;
}

export const STRIKES: StrikeDef[] = [
  { frame: 36, scene: "ridge", from: [1.2, 15, -3], to: [0.3, 1.9, 0], seed: 11, hitsRoy: true },
  { frame: 296, scene: "ridge", from: [-0.8, 14, -2], to: [0.42, 0.06, 0.1], seed: 23, hitsRoy: true },
  { frame: 383, scene: "road", from: [2.5, 15, -3], to: [0.62, 1.85, 0.3], seed: 37, hitsRoy: true },
  { frame: 503, scene: "yard", from: [-1.4, 16, -6], to: [-2.6, 6.85, -1.98], seed: 41, hitsRoy: false },
  { frame: 503, scene: "yard", from: [-2.6, 6.4, -1.98], to: [-0.12, 1.35, 0.4], seed: 43, hitsRoy: true },
  { frame: 620, scene: "station", from: [0, 0, 0], to: [0, 0, 0], seed: 0, hitsRoy: true, windowOnly: true },
  { frame: 859, scene: "road", from: [0.3, 6.6, 0.6], to: [-0.2, 1.9, 1.7], seed: 59, hitsRoy: true },
  { frame: 1043, scene: "ridge", from: [-0.6, 7.2, -0.3], to: [-0.95, 0.08, 0.05], seed: 61, hitsRoy: true },
  { frame: 1110, scene: "river", from: [0.8, 15, -4], to: [-0.6, 1.9, 0], seed: 71, hitsRoy: true },
  { frame: 1240, scene: "station", from: [0, 0, 0], to: [0, 0, 0], seed: 0, hitsRoy: false, windowOnly: true },
  { frame: 1398, scene: "ridge", from: [-1.5, 15, -4], to: [0.3, 1.9, 0], seed: 83, hitsRoy: true },
];

export const FLASH_FRAMES = [36, 296, 383, 503, 620, 859, 1043, 1110, 1398];

export const SFX_EVENTS: Record<string, number> = {
  RAIN_BED: 0,
  THUNDER_HOOK: 36,
  HAT_SIZZLE_1: 44,
  THUNDER_STRIKE1: 296,
  THUNDER_STRIKE2: 383,
  THUNDER_STRIKE3: 503,
  THUNDER_STRIKE4: 620,
  FIRE_IGNITE_1: 623,
  CAN_CLINK: 668,
  THUNDER_STRIKE5: 859,
  FIRE_IGNITE_2: 863,
  WATER_SPLASH: 912,
  FOOTSTEP_1: 975,
  FOOTSTEP_2: 988,
  FOOTSTEP_3: 1001,
  FOOTSTEP_4: 1014,
  THUNDER_STRIKE6: 1043,
  THUNDER_STRIKE7: 1110,
  FIRE_IGNITE_3: 1113,
  BEAR_GROWL: 1150,
  THUNDER_DISTANT: 1240,
  MUSEUM_CHIME: 1300,
  THUNDER_FINALE: 1398,
  PAYOFF_CHIME: 1452,
};

// ---------------- Roy staging per shot ----------------
export interface RoyStage {
  pos: V3;
  pose: PoseName;
  upperPose?: PoseName;
  held?: HeldPropKind;
  exprs: Array<[number, ExpressionName]>;
  facing: -1 | 0 | 1;
  lookX?: number;
  gestureSide?: -1 | 1;
  seat?: boolean;
  walk?: boolean;
  hidden?: boolean;
}

export function royStage(shotId: number, frame: number): RoyStage {
  switch (shotId) {
    case 1:
      return { pos: [0.3, 0, 0], pose: "hand_on_hip", exprs: [[0, "deadpan_half_lid"], [36, "surprised_wide"]], facing: 0, gestureSide: 1 };
    case 2:
      return { pos: [0.3, 0, 0], pose: "hand_on_hip", exprs: [[0, "surprised_wide"], [92, "deadpan_half_lid"]], facing: 0, lookX: 0.2, gestureSide: -1 };
    case 3:
      return { pos: [0.3, 0, 0], pose: "hand_on_hip", held: "clipboard", exprs: [[0, "warm_smile"], [160, "skeptical_smirk"]], facing: -1, lookX: -0.3, gestureSide: 1 };
    case 4:
      return { pos: [0.3, 0, 0], pose: "point_or_present", exprs: [[0, "starry_excited_grin"], [245, "worried_grimace"]], facing: -1, lookX: -0.6, gestureSide: -1 };
    case 5:
      return { pos: [0.3, 0, 0], pose: "hand_on_hip", exprs: [[0, "worried_grimace"], [296, "surprised_wide"], [318, "deadpan_half_lid"]], facing: 1, lookX: 0.3, gestureSide: 1 };
    case 6:
      return { pos: [0.62, 1.0, 0.08], pose: "sitting_bent_knees", upperPose: "two_hand_hold_prop", held: "none", seat: true, exprs: [[0, "warm_smile"], [383, "surprised_wide"], [400, "deadpan_half_lid"]], facing: -1, lookX: -0.4 };
    case 7:
      return { pos: [0, 0, 0.4], pose: "hand_on_hip", held: "coffee_cup", exprs: [[0, "warm_smile"]], facing: 1, lookX: 0.3, gestureSide: 1 };
    case 8:
      return { pos: [0, 0, 0.4], pose: "hand_on_hip", held: "coffee_cup", exprs: [[0, "skeptical_smirk"], [503, "surprised_wide"], [520, "worried_grimace"]], facing: -1, lookX: -0.5, gestureSide: 1 };
    case 9:
      return { pos: [0.3, 0, -0.7], pose: "two_hand_hold_prop", held: "clipboard", exprs: [[0, "deadpan_half_lid"]], facing: 1, lookX: 0.4 };
    case 10:
      return { pos: [0.3, 0, -0.7], pose: "two_hand_hold_prop", held: "clipboard", exprs: [[0, "deadpan_half_lid"], [620, "surprised_wide"], [634, "worried_grimace"]], facing: 0 };
    case 11:
      return { pos: [0.3, 0, -0.7], pose: "two_hand_hold_prop", held: "water_can", exprs: [[0, "deadpan_half_lid"], [721, "skeptical_smirk"]], facing: 1, lookX: 0.5 };
    case 12:
      return { pos: [0.62, 1.0, 0.08], pose: "sitting_bent_knees", upperPose: "two_hand_hold_prop", held: "none", seat: true, exprs: [[0, "worried_grimace"]], facing: -1, lookX: -0.6 };
    case 13:
      return { pos: [-0.2, 0, 1.7], pose: "hand_on_hip", exprs: [[0, "worried_grimace"], [859, "surprised_wide"], [872, "angry_furrow"]], facing: 1, lookX: 0.4, gestureSide: -1 };
    case 14:
      return { pos: [-0.2, 0, 1.7], pose: "two_hand_hold_prop", held: "water_can", exprs: [[0, "worried_grimace"], [930, "skeptical_smirk"]], facing: 0 };
    case 15: {
      const u = Math.min(1, (frame - 961) / 69);
      return { pos: [1.6 - 2.6 * u, 0, 0], pose: "walk_stride", walk: true, exprs: [[0, "worried_grimace"]], facing: -1, lookX: 0.6 };
    }
    case 16:
      return { pos: [-1.0, 0, 0], pose: "walk_stride", walk: frame < 1043, exprs: [[0, "worried_grimace"], [1043, "surprised_wide"], [1056, "angry_furrow"]], facing: -1, lookX: 0.6 };
    case 17:
      return { pos: [-0.6, 0, 0], pose: "two_hand_hold_prop", held: "fishing_rod", exprs: [[0, "warm_smile"], [1110, "surprised_wide"]], facing: 1, lookX: 0.4 };
    case 18:
      return { pos: [-0.42, 0, 0], pose: "two_hand_hold_prop", held: "fishing_rod", exprs: [[0, "angry_furrow"], [1170, "worried_grimace"]], facing: 1, lookX: 0.7 };
    case 19:
      return { pos: [0.2, 0, -0.3], pose: "two_hand_hold_prop", held: "water_can", exprs: [[0, "deadpan_half_lid"], [1262, "skeptical_smirk"]], facing: 0 };
    case 20:
      return { pos: [0, 0, 0], pose: "idle_relaxed", exprs: [[0, "warm_smile"]], facing: 0, hidden: true };
    case 21:
      return { pos: [0.3, 0, 0], pose: "hand_on_hip", exprs: [[0, "skeptical_smirk"], [1398, "surprised_wide"], [1416, "deadpan_half_lid"]], facing: 0, gestureSide: 1 };
    default:
      return { pos: [0.3, 0, 0], pose: "point_or_present", exprs: [[0, "deadpan_half_lid"], [1452, "warm_smile"], [1478, "happy_mustache_laugh"]], facing: 0, gestureSide: 1 };
  }
}

export function stageExpression(stage: RoyStage, frame: number): ExpressionName {
  let e = stage.exprs[0][1];
  for (const [f, ex] of stage.exprs) if (frame >= f) e = ex;
  return e;
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const ROY_HITS = STRIKES.filter((s) => s.hitsRoy).map((s) => s.frame);
const FIRE_RANGES: Array<[number, number]> = [
  [621, 668],
  [861, 936],
  [1111, 1205],
];

/** Hair fire / smoke / soot / singed-brow gag state for Roy at a given frame. */
export function royFX(frame: number): CharacterFX {
  let hairFire = 0;
  for (const [a, b] of FIRE_RANGES) {
    if (frame >= a && frame < b) hairFire = Math.max(hairFire, clamp01((frame - a) / 4) * clamp01((b - frame) / 4));
  }
  // Water douse kills the strike-5 fire
  if (frame >= 905 && frame < 936) hairFire *= 1 - clamp01((frame - 912) / 18);
  const drench = frame >= 908 && frame < 950 ? clamp01((frame - 908) / 5) * clamp01((950 - frame) / 8) : 0;
  let smoke = 0;
  let soot = false;
  for (const h of ROY_HITS) {
    const d = frame - h;
    if (d >= 0 && d < 120) {
      smoke = Math.max(smoke, 1 - (d / 120) * 0.7);
      soot = true;
    }
  }
  if (hairFire > 0.05) smoke = Math.max(smoke, 0.8);
  if (frame >= 930 && frame < 960) smoke = Math.max(smoke, 0.9); // steam after the douse
  if (frame >= 1440) {
    smoke = Math.max(smoke, 0.55);
    soot = true;
  }
  return { hairFire, smoke, soot, noBrows: frame >= 383, drench, phase: frame };
}

/** Strike flash intensity at a frame for a scene (0..1). */
export const FLICKER = [1.0, 0.25, 1.0, 0.85, 0.35, 0.7, 0.3, 0.12, 0.0];
export function sceneFlash(scene: LightningScene, frame: number): number {
  let k = 0;
  for (const s of STRIKES) {
    if (s.scene !== scene) continue;
    const d = frame - s.frame;
    if (d >= 0 && d < FLICKER.length) k = Math.max(k, FLICKER[d]);
  }
  // Ambient distant flicker in storm scenes so no shot feels static
  if (scene !== "museum" && scene !== "station") {
    const p = (frame * 7 + 13) % 173;
    if (p < 3) k = Math.max(k, [0.22, 0.08, 0.16][p]);
  }
  return k;
}
