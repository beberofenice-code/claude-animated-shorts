// "The Man Who Lived Alone in the Forest for 27 Years" — 50 s (1,500 f @ 30 fps), 720x1280.
// 22 shots, every cut timed to the narration (words.json). Visual reactions land 0-3 f before their word.
import { CharacterAppearance, ExpressionName, HeldPropKind, LightShading2D, PoseName, WordTiming } from "../../characters/types";
import { DirectorShot } from "../../scenes/cameraDirector";
import RAW_WORDS from "./words.json";
import type { HermitScene } from "./env";

export const FPS = 30;
export const WIDTH = 720;
export const HEIGHT = 1280;
export const DURATION_S = 50;
export const TOTAL_FRAMES = 1500;

export const SHOTS: DirectorShot[] = [
  // ---- HOOK: night lake cabins (0-187)
  { id: 1, a: 0, b: 67, scene: "lake", angleType: "wide_establish", posFrom: [1.6, 3.4, 13.5], posTo: [1.2, 3.0, 11.6], lookFrom: [0, 1.3, -1.5], lookTo: [0, 1.2, -1.2], fov: 40, dutchDeg: 0, handheldAmp: 0.006, bokehStrength: 0, focusPoint: [0, 1.2, 2.6], label: "lake_cabins_hook" },
  { id: 2, a: 67, b: 125, scene: "lake", angleType: "closeup_reaction", posFrom: [0.55, 1.58, 5.6], posTo: [0.45, 1.6, 4.9], lookFrom: [0.0, 1.45, 2.6], lookTo: [0.0, 1.47, 2.6], fov: 34, dutchDeg: 2.5, handheldAmp: 0.006, bokehStrength: 13, focusPoint: [0, 1.5, 2.6], label: "hermit_sneak_cu" },
  { id: 3, a: 125, b: 187, scene: "lake", angleType: "low_dutch", posFrom: [1.5, 0.45, 6.4], posTo: [1.25, 0.5, 5.6], lookFrom: [0.2, 1.5, 2.4], lookTo: [0.1, 1.55, 2.2], fov: 38, dutchDeg: 6, handheldAmp: 0.006, bokehStrength: 10, focusPoint: [0, 1.4, 2.2], label: "nobody_saw_him_low" },
  // ---- 1986: the road (187-391)
  { id: 4, a: 187, b: 262, scene: "road", angleType: "wide_establish", posFrom: [6.2, 2.4, 9.4], posTo: [5.3, 2.1, 8.2], lookFrom: [-0.2, 0.9, 0], lookTo: [-0.3, 0.95, 0.2], fov: 40, dutchDeg: 0, handheldAmp: 0.006, bokehStrength: 0, focusPoint: [-1.5, 1.2, 1.4], xfade: 0, label: "road_1986_establish" },
  { id: 5, a: 262, b: 345, scene: "road", angleType: "low_dutch", posFrom: [-0.2, 0.55, 5.0], posTo: [-0.35, 0.6, 4.3], lookFrom: [-0.9, 1.1, 0.6], lookTo: [-1.0, 1.15, 0.7], fov: 38, dutchDeg: -5, handheldAmp: 0.006, bokehStrength: 9, focusPoint: [-1.5, 1.4, 1.4], label: "gas_runs_out_low" },
  { id: 6, a: 345, b: 391, scene: "road", angleType: "medium_action", posFrom: [0.6, 1.45, 4.8], posTo: [0.2, 1.42, 4.2], lookFrom: [-2.4, 1.1, 1.0], lookTo: [-3.2, 1.05, 0.5], fov: 38, dutchDeg: 2, handheldAmp: 0.006, bokehStrength: 8, focusPoint: [-2.9, 1.3, 0.7], label: "keeps_walking" },
  // ---- the hidden camp (391-651)
  { id: 7, a: 391, b: 455, scene: "camp", angleType: "wide_establish", posFrom: [3.8, 4.6, 10.4], posTo: [3.2, 4.0, 9.0], lookFrom: [0, 0.9, -1.6], lookTo: [0, 0.85, -1.4], fov: 40, dutchDeg: 0, handheldAmp: 0.006, bokehStrength: 0, focusPoint: [-0.4, 1.2, 1.2], xfade: 6, label: "boulder_camp_establish" },
  { id: 8, a: 455, b: 523, scene: "camp", angleType: "foreground_ots", posFrom: [-5.0, 1.55, 3.6], posTo: [-4.6, 1.55, 3.1], lookFrom: [0.0, 1.3, 0.6], lookTo: [0.1, 1.32, 0.7], fov: 36, dutchDeg: -3, handheldAmp: 0.006, bokehStrength: 11, focusPoint: [-0.4, 1.5, 1.2], label: "mile_from_cabins_ots" },
  { id: 9, a: 523, b: 583, scene: "lake", angleType: "medium_action", posFrom: [-1.8, 1.35, 7.0], posTo: [-1.45, 1.35, 6.2], lookFrom: [0.3, 1.0, 2.6], lookTo: [0.6, 1.02, 2.6], fov: 38, dutchDeg: -2.5, handheldAmp: 0.006, bokehStrength: 9, focusPoint: [0.6, 1.2, 2.6], label: "food_and_propane" },
  { id: 10, a: 583, b: 651, scene: "camp", angleType: "closeup_reaction", posFrom: [1.75, 1.42, 3.1], posTo: [1.55, 1.44, 2.6], lookFrom: [0.35, 1.15, 0.0], lookTo: [0.35, 1.18, 0.0], fov: 35, dutchDeg: 3, handheldAmp: 0.006, bokehStrength: 12, focusPoint: [0.0, 1.45, 0.6], label: "no_wood_fires_cu" },
  // ---- winter (651-848)
  { id: 11, a: 651, b: 722, scene: "snow", angleType: "wide_establish", posFrom: [-3.4, 3.3, 9.0], posTo: [-2.9, 2.9, 7.9], lookFrom: [0, 0.9, -1.4], lookTo: [0, 0.9, -1.2], fov: 40, dutchDeg: 0, handheldAmp: 0.006, bokehStrength: 0, focusPoint: [-1.0, 1.2, 0.9], xfade: 6, label: "winter_stockpile" },
  { id: 12, a: 722, b: 768, scene: "snow", angleType: "low_dutch", posFrom: [0.8, 0.32, 4.4], posTo: [0.65, 0.36, 3.8], lookFrom: [0.0, 0.75, 1.2], lookTo: [0.0, 0.8, 1.2], fov: 38, dutchDeg: 6, handheldAmp: 0.006, bokehStrength: 10, focusPoint: [0, 0.8, 1.3], label: "no_footprint_low" },
  { id: 13, a: 768, b: 848, scene: "snow", angleType: "medium_action", posFrom: [0.35, 1.38, 5.4], posTo: [0.2, 1.4, 4.7], lookFrom: [0, 1.15, 1.3], lookTo: [0, 1.17, 1.3], fov: 38, dutchDeg: -2, handheldAmp: 0.006, bokehStrength: 10, focusPoint: [0, 1.4, 1.3], label: "pacing_cold" },
  // ---- 2013: the kitchen sting (848-1169)
  { id: 14, a: 848, b: 907, scene: "kitchen", angleType: "wide_establish", posFrom: [-3.3, 2.25, 2.7], posTo: [-3.0, 2.15, 2.3], lookFrom: [1.0, 1.5, -2.0], lookTo: [1.1, 1.55, -2.0], fov: 42, dutchDeg: 0, handheldAmp: 0.005, bokehStrength: 3, focusPoint: [1.3, 1.5, -1.7], xfade: 6, label: "warden_kitchen_wide" },
  { id: 15, a: 907, b: 969, scene: "kitchen", angleType: "closeup_reaction", posFrom: [0.35, 1.72, 0.5], posTo: [0.45, 1.78, 0.05], lookFrom: [1.3, 1.95, -2.2], lookTo: [1.32, 1.98, -2.2], fov: 36, dutchDeg: 3, handheldAmp: 0.005, bokehStrength: 10, focusPoint: [1.3, 1.7, -1.7], label: "hides_sensors_cu" },
  { id: 16, a: 969, b: 1027, scene: "kitchen", angleType: "low_dutch", posFrom: [-1.9, 0.6, 3.0], posTo: [-1.7, 0.65, 2.6], lookFrom: [0.8, 1.35, 0.6], lookTo: [0.8, 1.38, 0.6], fov: 38, dutchDeg: -6, handheldAmp: 0.005, shakeFrames: [1003], shakeAmp: 0.05, bokehStrength: 9, focusPoint: [0.8, 1.4, 0.9], label: "one_thirty_am_trip" },
  { id: 17, a: 1027, b: 1094, scene: "kitchen", angleType: "closeup_reaction", posFrom: [0.15, 1.6, 2.75], posTo: [0.2, 1.62, 2.35], lookFrom: [0.8, 1.52, 0.9], lookTo: [0.8, 1.53, 0.9], fov: 34, dutchDeg: 2.5, handheldAmp: 0.005, bokehStrength: 13, focusPoint: [0.8, 1.55, 0.9], label: "hermit_caught_cu" },
  { id: 18, a: 1094, b: 1169, scene: "kitchen", angleType: "two_shot", posFrom: [-0.05, 1.45, 4.9], posTo: [-0.1, 1.46, 4.3], lookFrom: [-0.1, 1.2, 1.1], lookTo: [-0.1, 1.22, 1.1], fov: 38, dutchDeg: -2, handheldAmp: 0.005, shakeFrames: [1112], shakeAmp: 0.03, bokehStrength: 8, focusPoint: [-0.1, 1.4, 1.2], label: "sensors_dont_need_one" },
  // ---- jail (1169-1261)
  { id: 19, a: 1169, b: 1261, scene: "jail", angleType: "foreground_ots", posFrom: [0.25, 1.3, 3.6], posTo: [0.12, 1.25, 3.0], lookFrom: [-0.55, 0.95, -1.2], lookTo: [-0.6, 0.95, -1.2], fov: 38, dutchDeg: 2, handheldAmp: 0.005, bokehStrength: 10, focusPoint: [-0.6, 1.1, -1.2], xfade: 6, label: "seven_months_jail" },
  // ---- the one word (1261-1500)
  { id: 20, a: 1261, b: 1364, scene: "trail", angleType: "wide_establish", posFrom: [3.0, 2.7, 9.6], posTo: [2.5, 2.3, 8.2], lookFrom: [0, 1.0, -2.0], lookTo: [0, 1.0, -1.6], fov: 40, dutchDeg: 0, handheldAmp: 0.006, bokehStrength: 0, focusPoint: [0, 1.2, 0.5], xfade: 8, label: "trail_establish" },
  { id: 21, a: 1364, b: 1431, scene: "trail", angleType: "two_shot", posFrom: [0.15, 1.42, 4.6], posTo: [0.1, 1.44, 4.0], lookFrom: [0.1, 1.22, 0.2], lookTo: [0.1, 1.24, 0.2], fov: 38, dutchDeg: 2, handheldAmp: 0.005, bokehStrength: 8, focusPoint: [0.1, 1.4, 0.3], label: "he_said_hi" },
  { id: 22, a: 1431, b: 1500, scene: "trail", angleType: "closeup_reaction", posFrom: [1.6, 1.55, 2.5], posTo: [1.5, 1.56, 2.1], lookFrom: [0.75, 1.42, 0.0], lookTo: [0.75, 1.43, 0.0], fov: 34, dutchDeg: -2.5, handheldAmp: 0.005, bokehStrength: 13, focusPoint: [0.75, 1.45, 0.0], label: "barely_looked_up" },
];

export const FLASH_FRAMES = [187];
/** Red alarm flash when the sensors trip ("They go off.") */
export const ALARM_FRAME = 1003;

export const SFX_EVENTS: Record<string, number> = {
  FOOTSTEP_SNEAK_1: 20,
  FOOTSTEP_SNEAK_2: 38,
  FOOTSTEP_SNEAK_3: 140,
  FLASH_1986: 187,
  CAR_DOOR_IMPACT: 262,
  FOOTSTEP_WALK_1: 352,
  FOOTSTEP_WALK_2: 368,
  FOOTSTEP_WALK_3: 384,
  PROPANE_CLINK: 556,
  STOVE_CLINK: 590,
  FOOTSTEP_SNOW_1: 790,
  FOOTSTEP_SNOW_2: 812,
  FOOTSTEP_SNOW_3: 834,
  SENSOR_CLINK: 912,
  ALARM_BEEPS: 1003,
  ALARM_IMPACT: 1003,
  SNAP_CUFFS_CLINK: 1112,
  JAIL_DOOR_IMPACT: 1169,
  HI_CHIME: 1418,
};

// ---- word timings (narrator; "Hi." is spoken by the hermit on screen)
export const WORDS: WordTiming[] = (RAW_WORDS as Array<{ w: string; s: number; e: number }>).map((w) => ({
  ...w,
  speaker: w.w.replace(/[^A-Za-z]/g, "") === "Hi" ? "hermit" : "narrator",
}));

// ---- cast
export const APPEARANCE: Record<string, CharacterAppearance> = {
  hermit: {
    id: "hermit",
    outfit: "mechanic_jacket",
    outfitColor: "#5f6b3f",
    outfitSecondary: "#3d4429",
    outfitAccent: "#c9a04a",
    hair: "dome_short",
    hairColor: "#5a3a24",
    facialHair: "beard_full",
    facialHairColor: "#5a3a24",
    eyewear: "round_glasses",
    heightMeters: 1.8,
  },
  young: {
    id: "young",
    outfit: "collared_shirt",
    outfitColor: "#4f78a8",
    outfitSecondary: "#2d4a6e",
    outfitAccent: "#e4be6e",
    hair: "swept_tuft",
    hairColor: "#5a3a24",
    eyewear: "round_glasses",
    heightMeters: 1.8,
  },
  warden: {
    id: "warden",
    outfit: "sheriff_uniform",
    outfitColor: "#62774a",
    outfitSecondary: "#323d26",
    outfitAccent: "#e2c04a",
    hat: "campaign_hat",
    hatColor: "#8f7a52",
    facialHair: "mustache_chevron",
    facialHairColor: "#4a3020",
    heightMeters: 1.84,
  },
  hiker: {
    id: "hiker",
    outfit: "collared_shirt",
    outfitColor: "#c8473b",
    outfitSecondary: "#7d2a24",
    outfitAccent: "#f2e2c0",
    hat: "wide_brim_hat",
    hatColor: "#d6bf8c",
    heightMeters: 1.74,
  },
};

export type V3 = [number, number, number];

/** Per-shot character direction. `expr` may switch on frames: [[frame, expression], ...]. */
export interface CharDirective {
  who: string;
  from: V3;
  to?: V3;
  pose: PoseName;
  upperPose?: PoseName;
  prop?: HeldPropKind;
  expr: ExpressionName | Array<[number, ExpressionName]>;
  facing?: -1 | 0 | 1;
  lookX?: number;
  lookY?: number;
  gestureSide?: -1 | 1;
  walk?: boolean;
  /** Walk cycle period in frames (default 22). Pacing reverses direction via `pingpong`. */
  walkPeriod?: number;
  pingpong?: boolean;
  tilt?: number;
  lean?: number;
  anchorMode?: "feet" | "seat";
  speaker?: boolean;
}

export const CAST: Record<number, CharDirective[]> = {
  1: [{ who: "hermit", from: [-0.6, 0, 3.0], to: [0.3, 0, 2.6], pose: "walk_stride", upperPose: "two_hand_hold_prop", prop: "grocery_bag", expr: "deadpan_half_lid", facing: 1, walk: true, walkPeriod: 26 }],
  2: [{ who: "hermit", from: [0, 0, 2.6], pose: "two_hand_hold_prop", prop: "grocery_bag", expr: [[67, "skeptical_smirk"], [104, "deadpan_half_lid"]], facing: 1, lookX: 0.7, tilt: -10 }],
  3: [{ who: "hermit", from: [-0.7, 0, 2.4], to: [0.5, 0, 2.1], pose: "walk_stride", upperPose: "two_hand_hold_prop", prop: "grocery_bag", expr: "deadpan_half_lid", facing: 1, walk: true, walkPeriod: 24, lookX: -0.6 }],
  4: [{ who: "young", from: [-1.5, 0, 1.4], pose: "hand_on_hip", expr: [[187, "deadpan_half_lid"], [235, "warm_smile"]], facing: 1, lookX: 0.6, gestureSide: 1 }],
  5: [{ who: "young", from: [-1.5, 0, 1.4], pose: "hand_on_hip", expr: [[262, "deadpan_half_lid"], [324, "worried_grimace"]], facing: 1, lookX: 0.8, gestureSide: -1, tilt: 12 }],
  6: [{ who: "young", from: [-2.1, 0, 1.3], to: [-3.6, 0, 0.3], pose: "walk_stride", expr: "warm_smile", facing: -1, walk: true, walkPeriod: 20 }],
  7: [{ who: "hermit", from: [-0.4, 0, 1.2], pose: "hand_on_hip", expr: "warm_smile", facing: 0, gestureSide: 1 }],
  8: [{ who: "hermit", from: [-0.4, 0, 1.2], pose: "point_or_present", expr: [[455, "skeptical_smirk"], [500, "deadpan_half_lid"]], facing: -1, lookX: -0.8, gestureSide: -1 }],
  9: [{ who: "hermit", from: [-0.2, 0, 2.8], to: [1.1, 0, 2.4], pose: "walk_stride", upperPose: "two_hand_hold_prop", prop: "propane_tank", expr: [[523, "deadpan_half_lid"], [556, "starry_excited_grin"]], facing: 1, walk: true, walkPeriod: 22 }],
  10: [{ who: "hermit", from: [0.0, 0, 0.6], pose: "point_or_present", expr: [[583, "deadpan_half_lid"], [615, "angry_furrow"]], facing: 1, lookX: 0.6, gestureSide: 1, tilt: -8 }],
  11: [{ who: "hermit", from: [-1.3, 0, 1.0], to: [-0.6, 0, 0.8], pose: "walk_stride", upperPose: "two_hand_hold_prop", prop: "propane_tank", expr: "deadpan_half_lid", facing: 1, walk: true, walkPeriod: 26 }],
  12: [{ who: "hermit", from: [0, 0, 1.3], pose: "hand_on_hip", expr: "skeptical_smirk", facing: 0, gestureSide: 1 }],
  13: [{ who: "hermit", from: [-1.1, 0, 1.3], to: [1.1, 0, 1.3], pose: "walk_stride", expr: "worried_grimace", facing: 1, walk: true, walkPeriod: 18, pingpong: true }],
  14: [{ who: "warden", from: [1.3, 0, -1.7], pose: "point_or_present", expr: "skeptical_smirk", facing: 1, lookX: 0.5, lookY: -0.6, gestureSide: 1 }],
  15: [{ who: "warden", from: [1.3, 0, -1.7], pose: "point_or_present", expr: [[907, "skeptical_smirk"], [940, "deadpan_half_lid"]], facing: -1, lookX: -0.6, gestureSide: 1, tilt: 10 }],
  16: [{ who: "hermit", from: [1.4, 0, 1.4], to: [0.8, 0, 0.9], pose: "walk_stride", upperPose: "two_hand_hold_prop", prop: "grocery_bag", expr: [[969, "deadpan_half_lid"], [1001, "surprised_wide"]], facing: -1, walk: true, walkPeriod: 26 }],
  17: [{ who: "hermit", from: [0.8, 0, 0.9], pose: "two_hand_hold_prop", prop: "grocery_bag", expr: [[1027, "surprised_wide"], [1062, "skeptical_smirk"]], facing: 0, lookX: -0.5, tilt: -12 }],
  18: [
    { who: "warden", from: [-1.0, 0, 1.3], pose: "point_or_present", prop: "flashlight", expr: "deadpan_half_lid", facing: 1, lookX: 0.6, gestureSide: 1 },
    { who: "hermit", from: [0.8, 0, 0.9], pose: "two_hand_hold_prop", prop: "grocery_bag", expr: [[1094, "skeptical_smirk"], [1110, "worried_grimace"]], facing: -1, lookX: -0.7 },
  ],
  19: [{ who: "hermit", from: [-0.6, 0.66, -1.2], pose: "sitting_bent_knees", expr: [[1169, "deadpan_half_lid"], [1220, "worried_grimace"]], facing: 0, anchorMode: "seat" }],
  20: [{ who: "hermit", from: [0.9, 0, -1.6], to: [0.3, 0, 0.3], pose: "walk_stride", expr: "deadpan_half_lid", facing: -1, walk: true, walkPeriod: 24 }],
  21: [
    { who: "hermit", from: [-0.55, 0, 0.5], pose: "point_or_present", expr: [[1364, "deadpan_half_lid"], [1400, "warm_smile"]], facing: 1, lookX: 0.6, gestureSide: 1, speaker: true },
    { who: "hiker", from: [1.6, 0, 0.0], to: [0.55, 0, 0.1], pose: "walk_stride", upperPose: "two_hand_hold_prop", prop: "trail_map", expr: "deadpan_half_lid", facing: -1, lookY: 0.9, walk: true, walkPeriod: 24 },
  ],
  22: [
    { who: "hiker", from: [0.75, 0, 0.0], to: [0.55, 0, 0.0], pose: "walk_stride", upperPose: "two_hand_hold_prop", prop: "trail_map", expr: "deadpan_half_lid", facing: -1, lookY: 0.9, walk: true, walkPeriod: 28 },
    { who: "hermit", from: [-0.7, 0, -0.9], pose: "point_or_present", expr: "warm_smile", facing: 1, gestureSide: 1 },
  ],
};

/** Card light per scene (2D edge shading that matches the 3D key light). */
export const CARD_LIGHT: Record<HermitScene, LightShading2D> = {
  lake: { lightAngleDeg: -130, litColor: "#b8ccff", shadowColor: "#1c2a4f", headShadeStrength: 0.28, torsoShadeStrength: 0.46, rimColor: "#ffb46a", rimStrength: 0.55, ambientTint: "#22345e", ambientBlend: 0.16 },
  road: { lightAngleDeg: -150, litColor: "#ffd9a8", shadowColor: "#3e3a78", headShadeStrength: 0.26, torsoShadeStrength: 0.42, rimColor: "#ffb36b", rimStrength: 0.75, ambientTint: "#6a4a6a", ambientBlend: 0.06 },
  camp: { lightAngleDeg: -50, litColor: "#fff3dc", shadowColor: "#3a4a6a", headShadeStrength: 0.16, torsoShadeStrength: 0.32, ambientTint: "#a8c8ee", ambientBlend: 0.02 },
  trail: { lightAngleDeg: -50, litColor: "#fff3dc", shadowColor: "#3a4a6a", headShadeStrength: 0.16, torsoShadeStrength: 0.32, ambientTint: "#a8c8ee", ambientBlend: 0.02 },
  snow: { lightAngleDeg: -120, litColor: "#c8d8ff", shadowColor: "#24365e", headShadeStrength: 0.28, torsoShadeStrength: 0.44, rimColor: "#ffb060", rimStrength: 0.45, ambientTint: "#2c4070", ambientBlend: 0.14 },
  kitchen: { lightAngleDeg: -95, litColor: "#ffe2b8", shadowColor: "#2a3050", headShadeStrength: 0.24, torsoShadeStrength: 0.42, rimColor: "#7f9cff", rimStrength: 0.4, ambientTint: "#2e3a5c", ambientBlend: 0.08 },
  jail: { lightAngleDeg: -60, litColor: "#fff1d6", shadowColor: "#3a4252", headShadeStrength: 0.22, torsoShadeStrength: 0.4, ambientTint: "#8a98ac", ambientBlend: 0.05 },
};

export const BLOOM: Record<HermitScene, { intensity: number; threshold: number }> = {
  lake: { intensity: 0.85, threshold: 1.15 },
  road: { intensity: 0.7, threshold: 1.16 },
  camp: { intensity: 0.55, threshold: 1.18 },
  trail: { intensity: 0.55, threshold: 1.18 },
  snow: { intensity: 0.8, threshold: 1.15 },
  kitchen: { intensity: 0.85, threshold: 1.15 },
  jail: { intensity: 0.6, threshold: 1.16 },
};

export const BACKGROUND: Record<HermitScene, { bg: string; fog: string; near: number; far: number; env: "garage_night" | "moody_blue_room" | "dusk_gold" }> = {
  lake: { bg: "#0c1830", fog: "#1a2c4c", near: 18, far: 90, env: "moody_blue_room" },
  road: { bg: "#f0b080", fog: "#e8b48c", near: 22, far: 110, env: "dusk_gold" },
  camp: { bg: "#b8d0ec", fog: "#b8d0ec", near: 25, far: 120, env: "moody_blue_room" },
  trail: { bg: "#b8d0ec", fog: "#b8d0ec", near: 22, far: 110, env: "moody_blue_room" },
  snow: { bg: "#22365e", fog: "#3a5076", near: 10, far: 60, env: "moody_blue_room" },
  kitchen: { bg: "#0f1422", fog: "#0f1422", near: 30, far: 80, env: "garage_night" },
  jail: { bg: "#7a838c", fog: "#7a838c", near: 30, far: 80, env: "garage_night" },
};
