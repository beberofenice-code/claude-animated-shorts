// "Ang Lalaking May Dalang Itim na Plastik — Bahagi 2": 50 s (1,500 frames @ 30 fps), 720x1280.
// Picks up the same drizzly night, right where Bahagi 1 ended: the bag under the bright pole is ringing.
// 22 shots (1.5–3.3 s each) timed to the Tagalog narration word timings (src/videos/itim2/words.ts).
// SHOTS entries stay flat objects (export_timeline.mjs parses them); staging lives in STAGE by shot id.
import { DirectorShot } from "../../scenes/cameraDirector";
import { ExpressionName, HeldPropKind } from "../../characters/types";

export const FPS = 30;
export const WIDTH = 720;
export const HEIGHT = 1280;
export const DURATION_S = 50;
export const TOTAL_FRAMES = 1500;

/** Where the narrator crouches, in front of the bag (BAG_SPOT is -0.42, -13.05). */
export const NC: [number, number] = [-0.42, -12.45];
/** Where the narrator stood frozen at the end of Bahagi 1. */
export const NS: [number, number] = [0.0, -11.85];

export const SHOTS: DirectorShot[] = [
  // THE RINGING BAG
  { id: 1, a: 0, b: 57, scene: "alley", angleType: "low_dutch", posFrom: [0.55, 0.45, -11.95], posTo: [0.45, 0.42, -12.2], lookFrom: [-0.42, 0.22, -13.05], lookTo: [-0.42, 0.22, -13.05], fov: 36, dutchDeg: 7, bokehStrength: 14, focusPoint: [-0.42, 0.22, -13.05], label: "bag_still_ringing" },
  { id: 2, a: 57, b: 122, scene: "alley", angleType: "closeup_reaction", posFrom: [-0.25, 1.45, -13.4], posTo: [-0.22, 1.47, -13.2], lookFrom: [0.0, 1.45, -11.85], lookTo: [0.0, 1.46, -11.85], fov: 34, dutchDeg: -4, bokehStrength: 13, focusPoint: [0.0, 1.45, -11.85], label: "my_own_ringtone" },
  { id: 3, a: 122, b: 168, scene: "alley", angleType: "medium_action", posFrom: [0.75, 1.25, -13.55], posTo: [0.7, 1.25, -13.35], lookFrom: [0.0, 1.05, -11.85], lookTo: [0.0, 1.05, -11.85], fov: 40, dutchDeg: 3, bokehStrength: 9, focusPoint: [0.0, 1.1, -11.85], label: "pats_pocket" },
  { id: 4, a: 168, b: 228, scene: "alley", angleType: "closeup_reaction", posFrom: [-0.15, 1.32, -13.0], posTo: [-0.12, 1.34, -12.8], lookFrom: [0.0, 1.28, -11.85], lookTo: [0.0, 1.3, -11.85], fov: 36, dutchDeg: -3, bokehStrength: 12, focusPoint: [0.0, 1.25, -11.85], label: "own_phone_silent" },
  { id: 5, a: 228, b: 290, scene: "alley", angleType: "wide_establish", posFrom: [1.45, 0.95, -11.55], posTo: [1.38, 0.9, -11.85], lookFrom: [-0.42, 0.6, -12.7], lookTo: [-0.42, 0.58, -12.7], fov: 42, dutchDeg: 2, bokehStrength: 5, focusPoint: [-0.42, 0.7, -12.5], label: "kneels_by_bag" },
  { id: 6, a: 290, b: 352, scene: "alley", angleType: "low_dutch", posFrom: [-0.25, 1.1, -12.7], posTo: [-0.3, 0.92, -12.8], lookFrom: [-0.42, 0.38, -13.05], lookTo: [-0.42, 0.4, -13.05], fov: 36, dutchDeg: -4, bokehStrength: 12, focusPoint: [-0.42, 0.42, -13.05], label: "unties_the_knot" },
  // THE PHONES
  { id: 7, a: 352, b: 444, scene: "alley", angleType: "medium_action", posFrom: [-0.4, 1.25, -12.55], posTo: [-0.41, 0.85, -12.78], lookFrom: [-0.42, 0.25, -13.05], lookTo: [-0.42, 0.27, -13.05], fov: 42, dutchDeg: 3, shakeFrames: [354], shakeAmp: 0.012, bokehStrength: 8, focusPoint: [-0.42, 0.3, -13.05], label: "bag_full_of_phones" },
  { id: 8, a: 444, b: 502, scene: "alley", angleType: "two_shot", posFrom: [-0.32, 0.95, -13.55], posTo: [-0.34, 0.97, -13.38], lookFrom: [-0.42, 0.95, -12.45], lookTo: [-0.42, 0.96, -12.45], fov: 38, dutchDeg: -2, bokehStrength: 11, focusPoint: [-0.42, 1.0, -12.45], label: "same_crack_as_mine" },
  { id: 9, a: 502, b: 583, scene: "alley", angleType: "low_dutch", posFrom: [0.05, 0.62, -13.25], posTo: [0.02, 0.66, -13.05], lookFrom: [-0.42, 1.05, -12.45], lookTo: [-0.42, 1.06, -12.45], fov: 36, dutchDeg: 6, shakeFrames: [544], shakeAmp: 0.01, bokehStrength: 13, focusPoint: [-0.42, 1.05, -12.45], label: "still_warm" },
  { id: 10, a: 583, b: 673, scene: "alley", angleType: "foreground_ots", posFrom: [0.35, 0.95, -12.3], posTo: [0.25, 0.75, -12.55], lookFrom: [0.1, 0.0, -13.0], lookTo: [0.12, 0.0, -13.0], fov: 40, dutchDeg: -3, bokehStrength: 9, focusPoint: [0.1, 0.0, -13.0], label: "date_tags" },
  { id: 11, a: 673, b: 721, scene: "alley", angleType: "closeup_reaction", posFrom: [-0.01, 0.3, -12.62], posTo: [-0.01, 0.24, -12.66], lookFrom: [-0.01, 0.005, -12.78], lookTo: [-0.01, 0.005, -12.78], fov: 30, dutchDeg: 4, bokehStrength: 10, focusPoint: [-0.01, 0.005, -12.78], label: "tag_lunes" },
  { id: 12, a: 721, b: 779, scene: "alley", angleType: "closeup_reaction", posFrom: [0.19, 0.3, -12.83], posTo: [0.17, 0.24, -12.87], lookFrom: [0.155, 0.005, -12.99], lookTo: [0.155, 0.005, -12.99], fov: 30, dutchDeg: -4, bokehStrength: 10, focusPoint: [0.155, 0.005, -12.99], label: "tag_martes" },
  { id: 13, a: 779, b: 844, scene: "alley", angleType: "closeup_reaction", posFrom: [0.06, 0.32, -13.07], posTo: [0.03, 0.25, -13.11], lookFrom: [0.015, 0.005, -13.24], lookTo: [0.015, 0.005, -13.24], fov: 30, dutchDeg: 3, bokehStrength: 10, focusPoint: [0.015, 0.005, -13.24], label: "tag_huwebes" },
  { id: 14, a: 844, b: 898, scene: "alley", angleType: "wide_establish", posFrom: [1.1, 3.1, -9.4], posTo: [1.0, 2.9, -9.8], lookFrom: [-0.3, 0.4, -12.9], lookTo: [-0.3, 0.4, -12.9], fov: 42, dutchDeg: 0, bokehStrength: 3, focusPoint: [-0.4, 0.5, -12.6], label: "every_night_i_came_home" },
  // THE CALL
  { id: 15, a: 898, b: 996, scene: "alley", angleType: "medium_action", posFrom: [-0.15, 0.8, -12.55], posTo: [-0.36, 0.52, -12.75], lookFrom: [-0.4, 0.33, -12.98], lookTo: [-0.4, 0.34, -12.98], fov: 34, dutchDeg: -4, bokehStrength: 12, focusPoint: [-0.4, 0.34, -12.98], label: "only_one_rings_tonight" },
  { id: 16, a: 996, b: 1050, scene: "alley", angleType: "closeup_reaction", posFrom: [-0.3, 1.0, -13.45], posTo: [-0.33, 1.02, -13.28], lookFrom: [-0.42, 1.0, -12.45], lookTo: [-0.42, 1.0, -12.45], fov: 34, dutchDeg: 3, shakeFrames: [1001], shakeAmp: 0.008, bokehStrength: 12, focusPoint: [-0.42, 1.0, -12.45], label: "answers" },
  { id: 17, a: 1050, b: 1112, scene: "alley", angleType: "foreground_ots", posFrom: [-0.42, 1.08, -12.36], posTo: [-0.42, 1.02, -12.42], lookFrom: [-0.42, 0.86, -12.63], lookTo: [-0.42, 0.86, -12.63], fov: 34, dutchDeg: -3, bokehStrength: 12, focusPoint: [-0.42, 0.86, -12.63], label: "screen_says_ako" },
  { id: 18, a: 1112, b: 1208, scene: "alley", angleType: "closeup_reaction", posFrom: [-0.3, 1.04, -14.0], posTo: [-0.46, 1.03, -13.75], lookFrom: [-0.54, 1.02, -12.45], lookTo: [-0.54, 1.02, -12.45], fov: 40, dutchDeg: -2, bokehStrength: 12, focusPoint: [-0.42, 1.04, -12.45], label: "breathing_close" },
  { id: 19, a: 1208, b: 1279, scene: "alley", angleType: "closeup_reaction", posFrom: [-0.42, 1.06, -13.02], posTo: [-0.42, 1.06, -12.94], lookFrom: [-0.42, 1.08, -12.45], lookTo: [-0.42, 1.08, -12.45], fov: 28, dutchDeg: -6, bokehStrength: 14, focusPoint: [-0.42, 1.08, -12.45], label: "my_own_voice" },
  { id: 20, a: 1279, b: 1347, scene: "alley", angleType: "two_shot", posFrom: [-0.62, 0.72, -14.2], posTo: [-0.58, 0.76, -14.0], lookFrom: [-0.32, 1.12, -11.4], lookTo: [-0.32, 1.14, -11.4], fov: 40, dutchDeg: 4, bokehStrength: 8, focusPoint: [-0.42, 1.05, -12.45], label: "dont_look_back" },
  { id: 21, a: 1347, b: 1408, scene: "alley", angleType: "low_dutch", posFrom: [0.35, 0.28, -10.15], posTo: [0.3, 0.26, -10.35], lookFrom: [-0.28, 0.42, -12.1], lookTo: [-0.28, 0.42, -12.1], fov: 44, dutchDeg: -5, shakeFrames: [1380], shakeAmp: 0.012, bokehStrength: 9, focusPoint: [-0.15, 0.4, -11.3], label: "rustle_behind" },
  { id: 22, a: 1408, b: 1500, scene: "alley", angleType: "wide_establish", posFrom: [-0.95, 1.55, -14.25], posTo: [-0.85, 1.45, -13.95], lookFrom: [-0.3, 1.05, -11.6], lookTo: [-0.3, 1.08, -11.6], fov: 40, dutchDeg: -3, bokehStrength: 5, focusPoint: [-0.35, 1.1, -12.0], label: "new_black_bag" },
];

/** No white flashes; the bright pole dying is the last beat. */
export const FLASH_FRAMES: number[] = [];

/** Event frames for the sound design (timeline.json -> audio). */
export const SFX_EVENTS: Record<string, number> = {
  RINGTONE_START: 0,
  KNEEL_SCUFF: 246,
  KNOT_UNTIE: 300,
  BAG_OPEN: 342,
  PHONES_CLATTER: 354,
  PICK_UP: 1000,
  RINGTONE_STOP: 1002,
  CALL_CONNECT: 1004,
  BREATH_LINE: 1112,
  WHISPER_STING: 1279,
  RUSTLE_BEHIND: 1376,
  STEP_BEHIND_1: 1356,
  STEP_BEHIND_2: 1372,
  STEP_BEHIND_3: 1388,
  LAMP_DIE: 1462,
};

export interface CharStage {
  from: [number, number];
  to: [number, number];
  moveA?: number;
  moveB?: number;
  facing: -1 | 0 | 1;
  back?: boolean;
  expr: ExpressionName;
  lookX?: number;
  lookY?: number;
  tilt?: number;
  lean?: number;
  bag?: boolean;
  carrySide?: -1 | 1;
  /** Crouch from this frame on (or the whole shot when true). */
  crouch?: boolean | number;
  /** Hand on the hip / pocket (pats the pocket). */
  handOnHip?: boolean;
  prop?: HeldPropKind;
  gestureSide?: -1 | 1;
  /** Phone raise to the ear: [startFrame, endFrame] ramp 0->1, or a constant. */
  phoneRaise?: number | [number, number];
  /** Brightness multiplier (keeps the man a dim silhouette). */
  dim?: number;
  exprAt?: Array<[number, ExpressionName]>;
  lookXAt?: Array<[number, number]>;
  lookYAt?: Array<[number, number]>;
}

export interface ShotStage {
  N?: CharStage;
  M?: CharStage;
  /** Tied bag (env) on the ground. */
  bagDown?: boolean;
  /** Knot untie window [a, b]. */
  untie?: [number, number];
  openBag?: boolean;
  spilled?: boolean;
  ringInBag?: boolean;
  handPhone?: boolean;
  /** Cyan phone glow lighting the narrator's face. */
  phoneLit?: boolean;
}

const RAIN = { wet: true, rain: true };
const OPEN = { openBag: true, spilled: true };

export const STAGE: Record<number, ShotStage & { wet: boolean; rain: boolean }> = {
  1: { ...RAIN, bagDown: true },
  2: { ...RAIN, bagDown: true, phoneLit: true, N: { from: NS, to: NS, facing: 0, expr: "surprised_wide", lookY: 0.6, lookX: -0.3, exprAt: [[96, "worried_grimace"]] } },
  3: { ...RAIN, bagDown: true, N: { from: NS, to: NS, facing: 0, expr: "worried_grimace", handOnHip: true, gestureSide: 1, lookY: 0.75, lookX: 0.35, tilt: 8 } },
  4: { ...RAIN, bagDown: true, N: { from: NS, to: NS, facing: 0, expr: "deadpan_half_lid", prop: "phone", gestureSide: 1, phoneRaise: 0, lookY: 0.85, exprAt: [[206, "worried_grimace"]] } },
  5: { ...RAIN, bagDown: true, N: { from: NS, to: NC, moveA: 228, moveB: 247, facing: 1, expr: "worried_grimace", lookY: 0.6, crouch: 248 } },
  6: { ...RAIN, bagDown: true, untie: [300, 342] },
  7: { ...RAIN, openBag: true, ringInBag: true },
  8: { ...RAIN, ...OPEN, ringInBag: true, phoneLit: true, N: { from: NC, to: NC, facing: 0, crouch: true, expr: "worried_grimace", prop: "phone", gestureSide: 1, phoneRaise: 0, lookY: 0.8, lookX: 0.2 } },
  9: { ...RAIN, ...OPEN, ringInBag: true, phoneLit: true, N: { from: NC, to: NC, facing: 0, crouch: true, expr: "worried_grimace", lookY: 0.7, tilt: -6, exprAt: [[542, "surprised_wide"]] } },
  10: { ...RAIN, ...OPEN, ringInBag: true },
  11: { ...RAIN, ...OPEN, ringInBag: true },
  12: { ...RAIN, ...OPEN, ringInBag: true },
  13: { ...RAIN, ...OPEN, ringInBag: true },
  14: { ...RAIN, ...OPEN, ringInBag: true, N: { from: NC, to: NC, facing: 0, back: true, crouch: true, expr: "worried_grimace" } },
  15: { ...RAIN, ...OPEN, ringInBag: true },
  16: { ...RAIN, ...OPEN, phoneLit: true, N: { from: NC, to: NC, facing: 0, crouch: true, expr: "worried_grimace", prop: "phone_lit", gestureSide: 1, phoneRaise: 0, lookY: 0.75 } },
  17: { ...RAIN, ...OPEN, handPhone: true },
  18: {
    ...RAIN,
    ...OPEN,
    phoneLit: true,
    N: {
      from: NC,
      to: NC,
      facing: 0,
      crouch: true,
      expr: "worried_grimace",
      prop: "phone_lit",
      gestureSide: 1,
      phoneRaise: [1112, 1128],
      lookY: 0.1,
      lookXAt: [[1112, 0.0], [1150, -0.35], [1180, 0.3], [1205, -0.1]],
    },
  },
  19: {
    ...RAIN,
    ...OPEN,
    phoneLit: true,
    N: { from: NC, to: NC, facing: 0, crouch: true, expr: "worried_grimace", lookY: 0.05, exprAt: [[1248, "surprised_wide"]], lookXAt: [[1208, 0.0], [1252, 0.0], [1262, -0.9]] },
  },
  20: {
    ...RAIN,
    ...OPEN,
    phoneLit: true,
    N: { from: NC, to: NC, facing: 0, crouch: true, expr: "surprised_wide", prop: "phone_lit", gestureSide: 1, phoneRaise: 1, lookX: -0.7, lookY: 0.1 },
    M: { from: [-0.12, -10.95], to: [-0.12, -10.95], facing: 0, expr: "deadpan_half_lid", lookY: 0.9, bag: true, carrySide: 1, dim: 0.55 },
  },
  21: {
    ...RAIN,
    ...OPEN,
    N: { from: NC, to: NC, facing: 0, back: true, crouch: true, expr: "surprised_wide" },
    M: { from: [-0.12, -10.75], to: [-0.18, -11.45], moveA: 1350, moveB: 1392, facing: 0, back: true, expr: "deadpan_half_lid", bag: true, carrySide: 1, dim: 0.7 },
  },
  22: {
    ...RAIN,
    ...OPEN,
    phoneLit: true,
    N: { from: NC, to: NC, facing: 0, crouch: true, expr: "surprised_wide", prop: "phone_lit", gestureSide: 1, phoneRaise: 1, lookX: -0.75, lookY: 0.1 },
    M: { from: [-0.2, -11.45], to: [-0.2, -11.45], facing: 0, expr: "deadpan_half_lid", lookY: 0.9, lookYAt: [[1408, 0.9], [1440, 0.9], [1452, 0.0]], bag: true, carrySide: 1, dim: 0.62 },
  },
};

/** The ringing phone: vibrate pulses until it is answered (frame 1000). */
export function ringBuzzAt(f: number): number {
  if (f >= 1000) return 0;
  const t = (f % 20) / 20;
  return t < 0.62 ? 1 : 0.08;
}
export function ringGlowAt(f: number): number {
  if (f >= 1000) return 0;
  return 0.8 + 0.2 * Math.sin(f * 0.5);
}
/** Bright pole 2 dies at the very end. */
export function pole2LevelAt(f: number): number {
  if (f < 1462) return 1;
  if (f >= 1480) return 0;
  const k = [1, 0.2, 1, 1, 0.1, 0.7, 0, 0, 0.6, 0, 0, 0, 0.3, 0, 0, 0, 0, 0];
  return k[f - 1462] ?? 0;
}
