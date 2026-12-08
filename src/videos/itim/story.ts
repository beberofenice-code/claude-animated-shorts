// "Ang Lalaking May Dalang Itim na Plastik — Bahagi 1": 50 s (1,500 frames @ 30 fps), 720x1280.
// 22 shots (1.5–3.5 s each) timed to the Tagalog narration word timings (src/videos/itim/words.ts).
// Each SHOTS entry stays a flat object (export_timeline.mjs parses it); per-shot character staging
// lives in STAGE, keyed by shot id.
import { DirectorShot } from "../../scenes/cameraDirector";
import { ExpressionName } from "../../characters/types";

export const FPS = 30;
export const WIDTH = 720;
export const HEIGHT = 1280;
export const DURATION_S = 50;
export const TOTAL_FRAMES = 1500;

export const SHOTS: DirectorShot[] = [
  // NIGHT 1 — the alley, the man, the bag
  { id: 1, a: 0, b: 50, scene: "alley", angleType: "low_dutch", posFrom: [0.45, 1.0, 0.4], posTo: [0.4, 1.05, -0.5], lookFrom: [0.15, 1.42, 3.2], lookTo: [0.15, 1.48, 1.9], fov: 38, dutchDeg: 5, bokehStrength: 10, focusPoint: [0.15, 1.5, 2.5], label: "hook_narrator_enters" },
  { id: 2, a: 50, b: 108, scene: "alley", angleType: "wide_establish", posFrom: [0.2, 3.0, 4.2], posTo: [0.15, 2.8, 3.3], lookFrom: [0.0, 0.7, -14], lookTo: [0.0, 0.65, -14], fov: 42, dutchDeg: 0, handheldAmp: 0.008, bokehStrength: 0, label: "three_flickering_poles" },
  { id: 3, a: 108, b: 162, scene: "alley", angleType: "foreground_ots", posFrom: [0.95, 1.62, 1.3], posTo: [0.9, 1.62, -0.5], lookFrom: [-0.2, 1.35, -10], lookTo: [-0.2, 1.35, -11], fov: 38, dutchDeg: -3, bokehStrength: 9, focusPoint: [-0.2, 1.3, -9], label: "ots_walk_home" },
  { id: 4, a: 162, b: 212, scene: "alley", angleType: "medium_action", posFrom: [0.15, 1.55, -1.8], posTo: [0.12, 1.53, -3.4], lookFrom: [-0.35, 1.4, -13], lookTo: [-0.35, 1.4, -13.2], fov: 22, dutchDeg: 2, bokehStrength: 7, focusPoint: [-0.35, 1.4, -13], label: "pov_naroon_siya" },
  { id: 5, a: 212, b: 280, scene: "alley", angleType: "closeup_reaction", posFrom: [1.2, 1.5, -13.2], posTo: [1.15, 1.48, -15.1], lookFrom: [-0.4, 1.45, -13.5], lookTo: [-0.4, 1.45, -15.25], fov: 34, dutchDeg: 3, bokehStrength: 13, label: "man_profile_cu" },
  { id: 6, a: 280, b: 345, scene: "alley", angleType: "low_dutch", posFrom: [1.0, 0.55, -15.0], posTo: [0.95, 0.6, -16.4], lookFrom: [-0.4, 0.75, -15.3], lookTo: [-0.4, 0.8, -16.7], fov: 40, dutchDeg: -6, bokehStrength: 12, label: "black_bag_insert" },
  { id: 7, a: 345, b: 436, scene: "alley", angleType: "two_shot", posFrom: [0.9, 2.1, -1.6], posTo: [0.85, 2.05, -3.6], lookFrom: [-0.2, 1.0, -14], lookTo: [-0.2, 1.0, -15], fov: 36, dutchDeg: -2, bokehStrength: 5, focusPoint: [0.35, 1.3, -5.2], label: "kapitbahay_lang" },
  // NIGHTS 2 & 3 — CCTV evidence: always there
  { id: 8, a: 436, b: 506, scene: "alley", angleType: "wide_establish", posFrom: [1.3, 3.4, 3.9], posTo: [1.27, 3.37, 3.72], lookFrom: [-0.2, 0.5, -9], lookTo: [-0.2, 0.5, -9.2], fov: 52, dutchDeg: 0, handheldAmp: 0, bokehStrength: 0, label: "cctv_overtime_2231" },
  { id: 9, a: 506, b: 566, scene: "alley", angleType: "medium_action", posFrom: [-1.0, 3.5, -18.0], posTo: [-0.98, 3.47, -17.82], lookFrom: [0.1, 0.7, -8], lookTo: [0.1, 0.7, -8.1], fov: 50, dutchDeg: 0, handheldAmp: 0, bokehStrength: 0, label: "cctv_early_2130" },
  { id: 10, a: 566, b: 668, scene: "alley", angleType: "closeup_reaction", posFrom: [0.12, 1.5, -7.7], posTo: [0.16, 1.5, -7.25], lookFrom: [0.3, 1.5, -6.0], lookTo: [0.3, 1.5, -6.0], fov: 34, dutchDeg: 4, bokehStrength: 13, focusPoint: [0.3, 1.5, -6.0], label: "nakatali_sa_pag_uwi" },
  { id: 11, a: 668, b: 750, scene: "alley", angleType: "foreground_ots", posFrom: [0.95, 1.7, -1.9], posTo: [0.78, 1.7, -2.45], lookFrom: [-1.6, 1.68, -4.6], lookTo: [-1.6, 1.7, -4.6], fov: 36, dutchDeg: -3, bokehStrength: 11, focusPoint: [-1.6, 1.75, -4.6], label: "trash_schedule_sign" },
  { id: 12, a: 750, b: 832, scene: "alley", angleType: "low_dutch", posFrom: [-1.15, 0.5, -8.8], posTo: [-1.1, 0.55, -10.4], lookFrom: [0.3, 0.72, -9.1], lookTo: [0.3, 0.78, -10.9], fov: 40, dutchDeg: 6, shakeFrames: [804], shakeAmp: 0.02, bokehStrength: 12, label: "heavy_round_bag" },
  { id: 13, a: 832, b: 888, scene: "alley", angleType: "medium_action", posFrom: [-0.05, 1.3, -14.4], posTo: [-0.05, 1.32, -15.6], lookFrom: [-0.25, 1.2, -11.4], lookTo: [-0.25, 1.2, -12.9], fov: 38, dutchDeg: -2, shakeFrames: [846, 868], shakeAmp: 0.012, bokehStrength: 9, label: "bag_thumps_each_step" },
  // TONIGHT — drizzle
  { id: 14, a: 888, b: 986, scene: "alley", angleType: "wide_establish", posFrom: [0.55, 2.5, 0.4], posTo: [0.5, 2.4, -0.7], lookFrom: [-0.1, 0.9, -12], lookTo: [-0.1, 0.9, -12.5], fov: 40, dutchDeg: 0, xfade: 8, bokehStrength: 2, focusPoint: [0.3, 1.2, -2.5], label: "drizzle_ten_meters" },
  { id: 15, a: 986, b: 1043, scene: "alley", angleType: "closeup_reaction", posFrom: [0.15, 1.52, -6.0], posTo: [0.18, 1.5, -5.75], lookFrom: [0.3, 1.5, -4.0], lookTo: [0.3, 1.5, -4.4], fov: 34, dutchDeg: 4, bokehStrength: 13, label: "bumagal_ako" },
  { id: 16, a: 1043, b: 1132, scene: "alley", angleType: "low_dutch", posFrom: [0.75, 0.45, -10.2], posTo: [0.68, 0.5, -10.7], lookFrom: [-0.6, 1.9, -13.3], lookTo: [-0.6, 2.0, -13.3], fov: 40, dutchDeg: -6, bokehStrength: 6, focusPoint: [-0.7, 1.5, -13.05], label: "stops_under_bright_pole" },
  { id: 17, a: 1132, b: 1200, scene: "alley", angleType: "medium_action", posFrom: [1.45, 1.05, -12.45], posTo: [1.42, 1.0, -12.8], lookFrom: [-0.55, 0.78, -13.1], lookTo: [-0.55, 0.72, -13.1], fov: 46, dutchDeg: 2, shakeFrames: [1180], shakeAmp: 0.018, bokehStrength: 9, focusPoint: [-0.55, 0.8, -13.05], label: "sets_bag_down" },
  { id: 18, a: 1200, b: 1268, scene: "alley", angleType: "wide_establish", posFrom: [0.3, 1.9, -8.6], posTo: [0.28, 1.85, -9.2], lookFrom: [-0.4, 0.8, -15.5], lookTo: [-0.4, 0.8, -15.8], fov: 38, dutchDeg: 0, bokehStrength: 3, focusPoint: [-0.4, 0.8, -14], label: "walks_into_dark" },
  // THE BAG
  { id: 19, a: 1268, b: 1334, scene: "alley", angleType: "foreground_ots", posFrom: [-0.2, 1.6, -8.4], posTo: [-0.3, 1.55, -9.6], lookFrom: [-0.42, 0.3, -13.05], lookTo: [-0.42, 0.28, -13.05], fov: 38, dutchDeg: 3, bokehStrength: 9, focusPoint: [-0.42, 0.25, -13.05], label: "tatlong_hakbang" },
  { id: 20, a: 1334, b: 1392, scene: "alley", angleType: "low_dutch", posFrom: [0.55, 0.45, -11.95], posTo: [0.45, 0.42, -12.2], lookFrom: [-0.42, 0.2, -13.05], lookTo: [-0.42, 0.2, -13.05], fov: 36, dutchDeg: 7, shakeFrames: [1352], shakeAmp: 0.022, bokehStrength: 14, focusPoint: [-0.42, 0.22, -13.05], label: "bag_vibrates" },
  { id: 21, a: 1392, b: 1444, scene: "alley", angleType: "closeup_reaction", posFrom: [-0.25, 1.45, -13.4], posTo: [-0.22, 1.47, -13.2], lookFrom: [0.0, 1.45, -11.85], lookTo: [0.0, 1.46, -11.85], fov: 34, dutchDeg: -4, shakeFrames: [1426], shakeAmp: 0.014, bokehStrength: 13, focusPoint: [0.0, 1.45, -11.85], label: "narrator_frozen" },
  { id: 22, a: 1444, b: 1500, scene: "alley", angleType: "foreground_ots", posFrom: [-0.62, 0.42, -13.8], posTo: [-0.58, 0.46, -13.55], lookFrom: [-0.1, 1.1, -11.9], lookTo: [-0.1, 1.12, -11.9], fov: 40, dutchDeg: 3, bokehStrength: 10, focusPoint: [0.0, 1.2, -11.85], label: "pamilyar_na_ringtone" },
];

/** No white flashes in this horror short (lamp drop-outs do that job). */
export const FLASH_FRAMES: number[] = [];

/** Event frames for the sound design (timeline.json -> audio). */
export const SFX_EVENTS: Record<string, number> = {
  DOG_BARK_FAR: 120,
  LAMP_BUZZ_FLICKER: 62,
  CCTV_CLICK_1: 436,
  CCTV_CLICK_2: 506,
  BAG_THUD_HEAVY: 804,
  BAG_THUMP_1: 846,
  BAG_THUMP_2: 868,
  RAIN_START: 888,
  STEPS_STOP: 1046,
  BAG_SET_DOWN: 1180,
  FAST_STEPS_AWAY: 1205,
  PHONE_VIBRATE: 1352,
  RINGTONE_START: 1426,
};

export interface CharStage {
  /** Start / end ground position [x, z]. Equal = standing still. */
  from: [number, number];
  to: [number, number];
  /** Frame window of the move inside the shot (defaults to the whole shot). */
  moveA?: number;
  moveB?: number;
  /** -1/1 = profile walking screen-left/right, 0 = toward or away from the camera. */
  facing: -1 | 0 | 1;
  back?: boolean;
  expr: ExpressionName;
  lookX?: number;
  lookY?: number;
  tilt?: number;
  lean?: number;
  bag?: boolean;
  carrySide?: -1 | 1;
  /** Bag set-down animation for the man (shot 17). */
  setDown?: { a: number; b: number; release: number };
  /** Expression switch at a frame. */
  exprAt?: Array<[number, ExpressionName]>;
}

export interface ShotStage {
  N?: CharStage;
  M?: CharStage;
  wet: boolean;
  rain: boolean;
  bagDown?: boolean;
  cctv?: string;
  pole3Off?: boolean;
  /** Cyan phone glow lighting the narrator's face from below. */
  phoneLit?: boolean;
}

const NIGHT1 = { wet: false, rain: false };
const TONIGHT = { wet: true, rain: true };

export const STAGE: Record<number, ShotStage> = {
  1: { ...NIGHT1, N: { from: [0.15, 3.4], to: [0.15, 1.8], facing: 0, expr: "deadpan_half_lid", lookY: 0.25 } },
  2: { ...NIGHT1, N: { from: [0.15, -0.6], to: [0.1, -2.4], facing: 0, back: true, expr: "deadpan_half_lid" } },
  3: { ...NIGHT1, N: { from: [0.35, -0.2], to: [0.35, -2.0], facing: 0, back: true, expr: "deadpan_half_lid" } },
  4: { ...NIGHT1, M: { from: [-0.35, -12.6], to: [-0.35, -13.3], facing: 0, back: true, expr: "deadpan_half_lid", bag: true, carrySide: 1 } },
  5: { ...NIGHT1, M: { from: [-0.4, -13.4], to: [-0.4, -15.2], facing: 1, expr: "deadpan_half_lid", lookY: 0.7, lookX: 0.3, tilt: 6, bag: true, carrySide: -1 } },
  6: { ...NIGHT1, M: { from: [-0.4, -15.3], to: [-0.4, -16.9], facing: 1, expr: "deadpan_half_lid", lookY: 0.7, tilt: 6, bag: true, carrySide: -1 } },
  7: {
    ...NIGHT1,
    N: { from: [0.35, -4.2], to: [0.35, -6.2], facing: 0, back: true, expr: "deadpan_half_lid" },
    M: { from: [-0.35, -17.0], to: [-0.35, -19.2], facing: 0, back: true, expr: "deadpan_half_lid", bag: true, carrySide: 1 },
  },
  8: {
    ...NIGHT1,
    cctv: "2026/11/18  22:31:",
    N: { from: [0.3, 0.2], to: [0.3, -2.0], facing: 0, back: true, expr: "deadpan_half_lid" },
    M: { from: [-0.3, -11.5], to: [-0.3, -13.2], facing: 0, back: true, expr: "deadpan_half_lid", bag: true, carrySide: 1 },
  },
  9: {
    ...NIGHT1,
    cctv: "2026/11/19  21:30:",
    N: { from: [0.3, -3.0], to: [0.3, -4.4], facing: 0, expr: "worried_grimace" },
    M: { from: [0.05, -12.6], to: [0.05, -14.0], facing: 0, expr: "deadpan_half_lid", lookY: 0.8, bag: true, carrySide: -1 },
  },
  10: { ...NIGHT1, N: { from: [0.3, -6.0], to: [0.3, -6.0], facing: 0, expr: "deadpan_half_lid", lookX: 0.2, exprAt: [[590, "worried_grimace"]] } },
  11: { ...NIGHT1 },
  12: { ...NIGHT1, M: { from: [0.3, -9.0], to: [0.3, -10.8], facing: -1, expr: "deadpan_half_lid", lookY: 0.7, tilt: -6, bag: true, carrySide: 1 } },
  13: { ...NIGHT1, M: { from: [-0.25, -11.4], to: [-0.25, -12.9], facing: 0, expr: "deadpan_half_lid", lookY: 0.85, bag: true, carrySide: -1 } },
  14: {
    ...TONIGHT,
    N: { from: [0.3, -3.2], to: [0.3, -4.6], facing: 0, back: true, expr: "worried_grimace" },
    M: { from: [-0.3, -13.2], to: [-0.3, -14.4], facing: 0, back: true, expr: "deadpan_half_lid", bag: true, carrySide: 1 },
  },
  15: { ...TONIGHT, N: { from: [0.3, -4.0], to: [0.3, -4.45], moveA: 986, moveB: 1014, facing: 0, expr: "worried_grimace", lookY: -0.1 } },
  16: { ...TONIGHT, M: { from: [-0.7, -12.4], to: [-0.7, -13.05], moveA: 1043, moveB: 1062, facing: 0, back: true, expr: "deadpan_half_lid", bag: true, carrySide: 1 } },
  17: {
    ...TONIGHT,
    M: { from: [-0.7, -13.05], to: [-0.7, -13.05], facing: 1, expr: "deadpan_half_lid", lookY: 0.9, tilt: 8, bag: true, carrySide: 1, setDown: { a: 1146, b: 1176, release: 1180 } },
  },
  18: {
    ...TONIGHT,
    bagDown: true,
    pole3Off: true,
    M: { from: [-0.7, -13.05], to: [-0.45, -18.8], moveA: 1203, moveB: 1262, facing: 0, back: true, expr: "deadpan_half_lid" },
  },
  19: { ...TONIGHT, bagDown: true, pole3Off: true, N: { from: [0.2, -10.0], to: [0.12, -11.3], facing: 0, back: true, expr: "worried_grimace" } },
  20: { ...TONIGHT, bagDown: true, pole3Off: true },
  21: { ...TONIGHT, bagDown: true, pole3Off: true, phoneLit: true, N: { from: [0.0, -11.85], to: [0.0, -11.85], facing: 0, expr: "surprised_wide", lookY: 0.6, lookX: -0.3 } },
  22: { ...TONIGHT, bagDown: true, pole3Off: true, phoneLit: true, N: { from: [0.0, -11.85], to: [0.0, -11.85], facing: 0, expr: "surprised_wide", lookY: 0.7, lookX: -0.2 } },
};

/** Bag vibration (0..1) and phone glow (0..1) by frame. */
export function bagBuzzAt(f: number): number {
  if (f < 1350) return 0;
  // vibrate in pulses (phone vibrate pattern: 0.4 s on / 0.25 s off)
  const t = ((f - 1350) % 20) / 20;
  return t < 0.62 ? 1 : 0.08;
}
export function bagGlowAt(f: number): number {
  if (f < 1352) return 0;
  const ramp = Math.min(1, (f - 1352) / 6);
  const pulse = 0.78 + 0.22 * Math.sin((f - 1352) * 0.5);
  return ramp * pulse;
}
