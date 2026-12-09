// "The Ancient City Built Inside a Volcano" — 50 s (1,500 frames @ 30 fps) shot schedule, story-state curves and
// SFX table. Every cut / reaction lands 0–3 frames before its word in shorts/volcano_city/voice/words.json.
import { DialogueBeat } from "../characters/types";
import { DirectorShot } from "./cameraDirector";
import { Weather } from "./environments/volcanoShared";

export const FPS = 30;
export const WIDTH = 720;
export const HEIGHT = 1280;
export const DURATION_S = 50;
export const TOTAL_FRAMES = FPS * DURATION_S; // 1,500 frames

export const VOLCANO_SHOTS: DirectorShot[] = [
  // ── HOOK: the city in the bowl ──────────────────────────────────────────────
  { id: 1, a: 0, b: 100, scene: "crater", angleType: "wide_establish",
    posFrom: [14, 150, 175], posTo: [9, 108, 124], lookFrom: [0, 2, -18], lookTo: [0, 3, -22],
    fov: 50, dutchDeg: 0, handheldAmp: 0.05, bokehStrength: 0, label: "hook_aerial_city_in_volcano" },
  { id: 2, a: 100, b: 170, scene: "crater", angleType: "closeup_reaction",
    posFrom: [-0.3, 1.56, 2.35], posTo: [-0.4, 1.57, 1.95], lookFrom: [-0.55, 1.47, 0], lookTo: [-0.55, 1.48, 0],
    fov: 34, dutchDeg: 3.2, bokehStrength: 14, focusPoint: [-0.55, 1.5, 0], label: "lava_least_problem_cu" },
  { id: 3, a: 170, b: 250, scene: "crater", angleType: "medium_action",
    posFrom: [1.9, 1.3, 4.4], posTo: [1.6, 1.32, 3.9], lookFrom: [0.0, 1.5, -1.2], lookTo: [0.0, 1.62, -1.3],
    fov: 38, dutchDeg: -2.2, bokehStrength: 10, focusPoint: [0.05, 1.4, -0.2], label: "district_named_crater" },
  { id: 4, a: 250, b: 340, scene: "crater", angleType: "low_dutch",
    posFrom: [1.4, 0.55, 9.5], posTo: [1.1, 0.75, 7.2], lookFrom: [-1, 13, -60], lookTo: [-1, 15, -60],
    fov: 46, dutchDeg: 5.5, bokehStrength: 0, label: "street_to_crater_walls_low" },
  { id: 5, a: 340, b: 405, scene: "crater", angleType: "wide_establish",
    posFrom: [-34, 44, 44], posTo: [-29, 39, 37], lookFrom: [8, 4, -28], lookTo: [8, 4, -30],
    fov: 46, dutchDeg: -2, handheldAmp: 0.04, bokehStrength: 0, label: "town_in_stone_bowl" },
  { id: 6, a: 405, b: 467, scene: "crater", angleType: "two_shot",
    posFrom: [0.1, 1.28, 4.6], posTo: [0.08, 1.3, 4.15], lookFrom: [0.05, 1.42, -0.2], lookTo: [0.05, 1.44, -0.2],
    fov: 36, dutchDeg: 2.5, bokehStrength: 11, focusPoint: [0.05, 1.45, -0.15], label: "rain_almost_never_two_shot" },
  // ── ESCALATION: the storm ─────────────────────────────────────────────────
  { id: 7, a: 467, b: 515, scene: "crater", angleType: "foreground_ots",
    posFrom: [-3.15, 1.85, 1.6], posTo: [-2.95, 1.8, 1.25], lookFrom: [0.3, 1.4, -0.4], lookTo: [0.3, 1.42, -0.4],
    fov: 38, dutchDeg: -4, shakeFrames: [477, 492], shakeAmp: 0.05, bokehStrength: 12,
    focusPoint: [0.05, 1.45, -0.15], label: "storm_hits_ots_stall" },
  { id: 8, a: 515, b: 573, scene: "crater", angleType: "wide_establish",
    posFrom: [26, 62, 74], posTo: [21, 54, 63], lookFrom: [-6, 12, -34], lookTo: [-6, 12, -36],
    fov: 46, dutchDeg: 2, handheldAmp: 0.05, bokehStrength: 0, label: "every_slope_drains_aerial" },
  { id: 9, a: 573, b: 646, scene: "crater", angleType: "medium_action",
    posFrom: [2.0, 1.35, 4.0], posTo: [1.7, 1.3, 3.4], lookFrom: [-0.7, 0.95, -1.6], lookTo: [-0.7, 0.95, -1.6],
    fov: 40, dutchDeg: 3, shakeFrames: [578, 603, 624], shakeAmp: 0.035, bokehStrength: 9,
    focusPoint: [-0.4, 1.2, -0.1], label: "streets_market_living_room_flood" },
  { id: 10, a: 646, b: 707, scene: "crater", angleType: "closeup_reaction",
    posFrom: [-0.28, 1.52, 2.15], posTo: [-0.38, 1.54, 1.8], lookFrom: [-0.55, 1.46, 0], lookTo: [-0.55, 1.47, 0],
    fov: 34, dutchDeg: -3.5, bokehStrength: 14, focusPoint: [-0.55, 1.5, 0], label: "luckily_plan_cu" },
  // ── THE PLAN: digging the tanks ───────────────────────────────────────────
  { id: 11, a: 707, b: 775, scene: "tanks", angleType: "medium_action",
    posFrom: [2.5, 1.75, 4.0], posTo: [2.15, 1.7, 3.45], lookFrom: [-0.2, 0.9, -4], lookTo: [-0.2, 0.95, -4.2],
    fov: 40, dutchDeg: 2.5, xfade: 6, shakeFrames: [757], shakeAmp: 0.03, bokehStrength: 9,
    focusPoint: [0.2, 1.3, -1.2], label: "unluckily_digging" },
  { id: 12, a: 775, b: 828, scene: "tanks", angleType: "foreground_ots",
    posFrom: [-2.75, 2.05, 3.9], posTo: [-2.6, 2.0, 3.45], lookFrom: [-1.25, 0.7, -1.4], lookTo: [-1.25, 0.72, -1.45],
    fov: 40, dutchDeg: -2.5, bokehStrength: 10, focusPoint: [-1.75, 1.0, 0.9], label: "funnel_over_bucket" },
  { id: 13, a: 828, b: 904, scene: "tanks", angleType: "low_dutch",
    posFrom: [1.7, -4.35, -5.0], posTo: [1.35, -4.25, -5.5], lookFrom: [-2.1, -1.0, -12.0], lookTo: [-2.1, -0.85, -12.0],
    fov: 44, dutchDeg: 5.5, shakeFrames: [861], shakeAmp: 0.03, bokehStrength: 6, focusPoint: [-2.29, -0.9, -12.14],
    label: "carved_tanks_into_rock_low" },
  { id: 14, a: 904, b: 963, scene: "tanks", angleType: "closeup_reaction",
    posFrom: [0.6, 1.5, 1.3], posTo: [0.45, 1.52, 1.0], lookFrom: [-0.6, 1.45, -1.1], lookTo: [-0.6, 1.46, -1.1],
    fov: 34, dutchDeg: 3, bokehStrength: 13, focusPoint: [-0.6, 1.5, -1.1], label: "volcanic_ash_plaster_cu" },
  { id: 15, a: 963, b: 1043, scene: "tanks", angleType: "wide_establish",
    posFrom: [9.5, 10.5, 11.5], posTo: [8.0, 9.0, 9.5], lookFrom: [0, -1.5, -9], lookTo: [0, -1.4, -9],
    fov: 44, dutchDeg: -2, shakeFrames: [968], shakeAmp: 0.04, bokehStrength: 0, label: "flood_into_tanks_not_town" },
  { id: 16, a: 1043, b: 1128, scene: "tanks", angleType: "two_shot",
    posFrom: [-0.1, 1.38, 4.3], posTo: [-0.1, 1.4, 3.85], lookFrom: [-0.1, 1.36, -1.1], lookTo: [-0.1, 1.38, -1.1],
    fov: 36, dutchDeg: 2, xfade: 5, bokehStrength: 11, focusPoint: [-0.1, 1.45, -1.1], label: "geographer_thousand_years" },
  // ── CONSEQUENCE: buried, then dug out ─────────────────────────────────────
  { id: 17, a: 1128, b: 1195, scene: "tanks", angleType: "medium_action",
    posFrom: [3.8, 3.6, 3.6], posTo: [3.3, 3.2, 2.9], lookFrom: [0, -1.4, -8], lookTo: [0, -1.0, -8],
    fov: 42, dutchDeg: -3, xfade: 5, bokehStrength: 3, focusPoint: [0, 0, -8], label: "debris_buries_tanks" },
  { id: 18, a: 1195, b: 1240, scene: "tanks", angleType: "low_dutch",
    posFrom: [4.2, 3.0, 4.2], posTo: [3.7, 2.7, 3.5], lookFrom: [0, 0.3, -8], lookTo: [0, 0.35, -8],
    fov: 40, dutchDeg: -5, bokehStrength: 5, focusPoint: [0, 1.0, -6], label: "nearly_vanished_low" },
  { id: 19, a: 1240, b: 1338, scene: "tanks", angleType: "foreground_ots",
    posFrom: [4.9, 1.45, 1.15], posTo: [4.55, 1.45, 0.75], lookFrom: [0.1, 1.0, -1.6], lookTo: [0.1, 1.05, -1.7],
    fov: 38, dutchDeg: 3.5, shakeFrames: [1311], shakeAmp: 0.03, bokehStrength: 11,
    focusPoint: [0.9, 1.4, -0.6], label: "british_1856_dig_out" },
  // ── CALLBACK TWIST ────────────────────────────────────────────────────────
  { id: 20, a: 1338, b: 1418, scene: "crater", angleType: "wide_establish",
    posFrom: [-34, 158, 150], posTo: [-26, 128, 118], lookFrom: [0, 0, -12], lookTo: [0, 0, -14],
    fov: 48, dutchDeg: 2, xfade: 6, handheldAmp: 0.05, shakeFrames: [1396], shakeAmp: 0.08, bokehStrength: 0,
    label: "volcano_built_bowl_sent_flood" },
  { id: 21, a: 1418, b: 1500, scene: "tanks", angleType: "closeup_reaction",
    posFrom: [0.4, 1.52, 1.45], posTo: [0.26, 1.53, 1.08], lookFrom: [-0.6, 1.45, -1.1], lookTo: [-0.6, 1.46, -1.1],
    fov: 34, dutchDeg: -3, bokehStrength: 13, focusPoint: [-0.6, 1.5, -1.1], label: "supplied_the_glue_cu" },
];

export const FLASH_FRAMES = [100, 477, 1240];

export const SFX_EVENTS: Record<string, number> = {
  FLASH_HOOK_IMPACT: 100,
  MUG_CLINK: 112,
  THUNDER_STRIKE: 475,
  RAIN_ON_1: 468,
  SPLASH_HIT: 492,
  THUNDER_ROLL: 525,
  SURGE_STREETS: 578,
  SURGE_MARKET: 603,
  SPLASH_ROOM: 624,
  RAIN_OFF_1: 707,
  SHOVEL_DIG_1: 745,
  SHOVEL_DIG_2: 757,
  SHOVEL_DIG_3: 770,
  POUR_ON_1: 790,
  POUR_OFF_1: 828,
  SHOVEL_DIG_4: 840,
  CHISEL_CLINK: 861,
  SHOVEL_DIG_5: 880,
  PLASTER_CLINK: 919,
  RAIN_ON_2: 963,
  THUNDER_TANKS: 966,
  POUR_ON_2: 968,
  SPLASH_TANK: 996,
  POUR_OFF_2: 1043,
  RAIN_OFF_2: 1043,
  PAGE_CHIME: 1094,
  RAIN_ON_3: 1128,
  SURGE_DEBRIS: 1159,
  RAIN_OFF_3: 1195,
  FLASH_1856_IMPACT: 1240,
  SHOVEL_DIG_6: 1290,
  SHOVEL_DIG_7: 1311,
  SHOVEL_DIG_8: 1327,
  THUNDER_CALLBACK: 1394,
  PAYOFF_CHIME: 1444,
};

/** Character beats (head tilt / lean / expression) — narration only, so no lip-sync. */
export const DIALOGUE_BEATS: Record<string, DialogueBeat[]> = {
  merchant: [
    { frame: 103, headTiltDeg: -12, torsoLeanDeg: 3, expression: "deadpan_half_lid" },
    { frame: 222, headTiltDeg: 14, torsoLeanDeg: -5, expression: "skeptical_smirk" },
    { frame: 432, headTiltDeg: -10, torsoLeanDeg: 2, expression: "deadpan_half_lid" },
    { frame: 474, headTiltDeg: 16, torsoLeanDeg: -7, expression: "surprised_wide" },
    { frame: 576, headTiltDeg: -14, torsoLeanDeg: 6, expression: "worried_grimace" },
    { frame: 644, headTiltDeg: 15, torsoLeanDeg: -4, expression: "starry_excited_grin" },
    { frame: 705, headTiltDeg: -10, torsoLeanDeg: 4, expression: "deadpan_half_lid" },
    { frame: 790, headTiltDeg: 12, torsoLeanDeg: -5, expression: "warm_smile" },
    { frame: 902, headTiltDeg: -13, torsoLeanDeg: 4, expression: "happy_mustache_laugh" },
    { frame: 966, headTiltDeg: 14, torsoLeanDeg: -6, expression: "starry_excited_grin" },
    { frame: 1043, headTiltDeg: -8, torsoLeanDeg: 3, expression: "warm_smile" },
    { frame: 1418, headTiltDeg: -14, torsoLeanDeg: 4, expression: "deadpan_half_lid" },
    { frame: 1441, headTiltDeg: 16, torsoLeanDeg: -4, expression: "skeptical_smirk" },
  ],
  neighbor: [
    { frame: 175, headTiltDeg: 10, torsoLeanDeg: -3, expression: "skeptical_smirk" },
    { frame: 432, headTiltDeg: 14, torsoLeanDeg: -4, expression: "deadpan_half_lid" },
    { frame: 476, headTiltDeg: -16, torsoLeanDeg: 6, expression: "worried_grimace" },
  ],
  digger: [
    { frame: 705, headTiltDeg: 12, torsoLeanDeg: -5, expression: "worried_grimace" },
    { frame: 757, headTiltDeg: -14, torsoLeanDeg: 7, expression: "angry_furrow" },
    { frame: 861, headTiltDeg: 12, torsoLeanDeg: -6, expression: "starry_excited_grin" },
    { frame: 1240, headTiltDeg: -12, torsoLeanDeg: 6, expression: "worried_grimace" },
    { frame: 1311, headTiltDeg: 14, torsoLeanDeg: 8, expression: "angry_furrow" },
  ],
  scholar: [
    { frame: 1043, headTiltDeg: 12, torsoLeanDeg: -4, expression: "warm_smile" },
    { frame: 1092, headTiltDeg: -14, torsoLeanDeg: 5, expression: "starry_excited_grin" },
  ],
  officer: [
    { frame: 1242, headTiltDeg: -12, torsoLeanDeg: 5, expression: "angry_furrow" },
    { frame: 1297, headTiltDeg: 14, torsoLeanDeg: -6, expression: "happy_mustache_laugh" },
  ],
};

// ── Story-state curves ───────────────────────────────────────────────────────
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (a: number, b: number, f: number) => {
  const t = clamp01((f - a) / Math.max(1, b - a));
  return t * t * (3 - 2 * t);
};
/** Spring-ish rise into a step (water surges on each word). */
const surge = (f: number, at: number, len = 10) => smooth(at - 2, at + len, f);

export interface CraterStory {
  weather: Weather;
  water: number;
  streams: number;
  rain: number;
  lightning: number;
}

export function craterStoryAt(f: number): CraterStory {
  if (f >= 1338) {
    // Callback: sunny bowl, then "sent the flood" brings the storm back down the walls.
    const storm = f >= 1396;
    return {
      weather: storm ? "storm" : "day",
      water: 0,
      streams: storm ? smooth(1396, 1408, f) : 0,
      rain: storm ? 0.4 : 0,
      lightning: f >= 1394 && f < 1398 ? [1, 0.7, 0.4, 0.15][f - 1394] : 0,
    };
  }
  const storm = f >= 467 && f < 707;
  const water =
    0.22 * smooth(535, 573, f) + 0.18 * surge(f, 578) + 0.38 * surge(f, 603) + 0.32 * surge(f, 624) + 0.05 * smooth(646, 707, f);
  const flashes: Record<number, number> = { 475: 1, 476: 0.75, 477: 0.45, 478: 0.2, 525: 0.8, 526: 0.4, 527: 0.15 };
  return {
    weather: storm ? "storm" : "day",
    water: storm ? water : 0,
    streams: storm ? smooth(500, 540, f) : 0,
    rain: storm ? (f < 646 ? smooth(467, 473, f) : 0.55) : 0,
    lightning: flashes[f] ?? 0,
  };
}

export interface TanksStory {
  weather: Weather;
  water: number;
  mud: number;
  inflow: number;
  rain: number;
  lightning: number;
  dig: boolean;
  funnel: boolean;
}

export function tanksStoryAt(f: number): TanksStory {
  const DRY = -9;
  const base: TanksStory = { weather: "day", water: DRY, mud: DRY, inflow: 0, rain: 0, lightning: 0, dig: false, funnel: false };
  if (f < 775) return { ...base, dig: true, mud: -4.85 };
  if (f < 828) return { ...base, funnel: true };
  if (f < 963) return { ...base, dig: f < 904 };
  if (f < 1043) {
    const flashes: Record<number, number> = { 964: 1, 965: 0.7, 966: 0.4, 967: 0.15 };
    return {
      ...base,
      weather: "storm",
      water: -4.8 + 4.3 * smooth(968, 1036, f),
      inflow: smooth(964, 972, f),
      rain: 1,
      lightning: flashes[f] ?? 0,
    };
  }
  if (f < 1128) return { ...base, weather: "golden", water: -0.5 };
  if (f < 1195) return { ...base, weather: "storm", mud: -4.7 + 5.5 * smooth(1132, 1192, f), rain: 0.7 };
  if (f < 1240) return { ...base, mud: 1.7 };
  if (f < 1338) return { ...base, dig: true, mud: 1.7 - 3.6 * smooth(1250, 1336, f) };
  return { ...base, water: -0.45 };
}
