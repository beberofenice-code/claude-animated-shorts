// "Ang Lalaking May Dalang Itim na Plastik — Bahagi 3" (finale): 50 s (1,500 frames @ 30 fps), 720x1280.
// Picks up in the dark alley right after Bahagi 2: the bright pole is dead, the man is behind him.
// He counts to three, runs home, finds the bag and a faded jacket on his table, gets a message from
// his own number, and the next night he is the one carrying the bag.
// 21 shots (1.5–3.2 s), timed to src/videos/itim3/words.ts. SHOTS entries stay flat (export_timeline.mjs).
// The home room is built at ROOM_O = (40, 0, 0): room shots use world x = 40 + local x.
import { DirectorShot } from "../../scenes/cameraDirector";
import { ExpressionName, HeldPropKind } from "../../characters/types";

export const FPS = 30;
export const WIDTH = 720;
export const HEIGHT = 1280;
export const DURATION_S = 50;
export const TOTAL_FRAMES = 1500;

export const NC: [number, number] = [-0.42, -12.45];
export const MB: [number, number] = [-0.2, -11.45];

export const SHOTS: DirectorShot[] = [
  // THE DARK
  { id: 1, a: 0, b: 78, scene: "alley", angleType: "closeup_reaction", posFrom: [-0.62, 1.04, -14.0], posTo: [-0.56, 1.04, -13.8], lookFrom: [-0.54, 1.04, -12.45], lookTo: [-0.54, 1.04, -12.45], fov: 40, dutchDeg: -2, bokehStrength: 12, focusPoint: [-0.42, 1.04, -12.45], label: "did_not_turn" },
  { id: 2, a: 78, b: 150, scene: "alley", angleType: "wide_establish", posFrom: [-0.95, 1.55, -14.25], posTo: [-0.88, 1.5, -14.0], lookFrom: [-0.3, 1.05, -11.6], lookTo: [-0.3, 1.08, -11.6], fov: 40, dutchDeg: -3, bokehStrength: 5, focusPoint: [-0.35, 1.1, -12.0], label: "pole_dead" },
  { id: 3, a: 150, b: 245, scene: "alley", angleType: "two_shot", posFrom: [1.45, 1.3, -12.2], posTo: [1.35, 1.27, -12.2], lookFrom: [-0.35, 1.15, -12.2], lookTo: [-0.35, 1.15, -12.2], fov: 52, dutchDeg: 3, bokehStrength: 6, focusPoint: [-0.35, 1.2, -12.2], label: "breath_on_nape" },
  { id: 4, a: 245, b: 325, scene: "alley", angleType: "closeup_reaction", posFrom: [-0.7, 1.05, -13.4], posTo: [-0.68, 1.05, -13.2], lookFrom: [-0.66, 1.03, -12.45], lookTo: [-0.66, 1.03, -12.45], fov: 36, dutchDeg: -3, bokehStrength: 13, focusPoint: [-0.5, 1.05, -12.45], label: "voice_whispers_again" },
  { id: 5, a: 325, b: 405, scene: "alley", angleType: "low_dutch", posFrom: [-0.42, 0.98, -13.7], posTo: [-0.42, 1.0, -13.5], lookFrom: [-0.42, 1.08, -12.45], lookTo: [-0.42, 1.08, -12.45], fov: 30, dutchDeg: 6, bokehStrength: 14, focusPoint: [-0.42, 1.08, -12.45], label: "count_to_three" },
  { id: 6, a: 405, b: 470, scene: "alley", angleType: "low_dutch", posFrom: [0.3, 0.2, -13.3], posTo: [0.25, 0.22, -13.15], lookFrom: [-0.35, 0.4, -12.1], lookTo: [-0.35, 0.45, -12.1], fov: 44, dutchDeg: -4, shakeFrames: [412, 431, 451], shakeAmp: 0.012, bokehStrength: 9, focusPoint: [-0.42, 0.4, -12.45], label: "isa_dalawa_tatlo" },
  { id: 7, a: 470, b: 535, scene: "alley", angleType: "medium_action", posFrom: [-0.15, 1.35, -17.6], posTo: [-0.15, 1.32, -17.2], lookFrom: [-0.3, 1.0, -12.5], lookTo: [-0.25, 1.05, -14.0], fov: 40, dutchDeg: 4, handheldAmp: 0.02, bokehStrength: 7, focusPoint: [-0.25, 1.1, -15.0], label: "runs" },
  { id: 8, a: 535, b: 618, scene: "alley", angleType: "wide_establish", posFrom: [1.3, 1.4, -19.0], posTo: [1.25, 1.4, -24.5], lookFrom: [-0.2, 1.0, -20.0], lookTo: [-0.2, 1.0, -25.5], fov: 42, dutchDeg: -3, handheldAmp: 0.018, bokehStrength: 4, focusPoint: [-0.2, 1.0, -22.0], label: "runs_home" },
  // HOME
  { id: 9, a: 618, b: 700, scene: "room", angleType: "wide_establish", posFrom: [39.4, 1.5, -1.3], posTo: [39.5, 1.48, -1.05], lookFrom: [40.7, 1.15, 1.9], lookTo: [40.7, 1.18, 1.9], fov: 40, dutchDeg: 2, bokehStrength: 5, focusPoint: [40.7, 1.2, 1.6], label: "door_open" },
  { id: 10, a: 700, b: 760, scene: "room", angleType: "foreground_ots", posFrom: [40.95, 1.55, 2.45], posTo: [40.85, 1.5, 2.15], lookFrom: [39.65, 0.85, -0.95], lookTo: [39.65, 0.88, -0.95], fov: 42, dutchDeg: -2, bokehStrength: 7, focusPoint: [39.7, 0.9, -0.95], label: "bag_on_table" },
  { id: 11, a: 760, b: 808, scene: "room", angleType: "closeup_reaction", posFrom: [39.75, 1.12, -0.45], posTo: [39.68, 1.05, -0.55], lookFrom: [39.52, 0.92, -0.95], lookTo: [39.52, 0.92, -0.95], fov: 36, dutchDeg: 4, bokehStrength: 12, focusPoint: [39.52, 0.92, -0.95], label: "tied_heavy" },
  { id: 12, a: 808, b: 900, scene: "room", angleType: "medium_action", posFrom: [40.15, 1.12, -0.42], posTo: [40.05, 1.02, -0.58], lookFrom: [39.97, 0.82, -0.93], lookTo: [39.97, 0.82, -0.93], fov: 36, dutchDeg: -3, bokehStrength: 12, focusPoint: [39.97, 0.82, -0.93], label: "faded_jacket_my_size" },
  { id: 13, a: 900, b: 962, scene: "room", angleType: "two_shot", posFrom: [40.05, 1.3, -1.6], posTo: [40.08, 1.32, -1.4], lookFrom: [40.2, 1.2, -0.2], lookTo: [40.2, 1.2, -0.2], fov: 38, dutchDeg: 3, shakeFrames: [904], shakeAmp: 0.008, bokehStrength: 10, focusPoint: [40.2, 1.2, -0.2], label: "phone_vibrates" },
  { id: 14, a: 962, b: 1040, scene: "room", angleType: "foreground_ots", posFrom: [40.2, 1.45, -0.15], posTo: [40.2, 1.38, -0.25], lookFrom: [40.2, 1.1, -0.52], lookTo: [40.2, 1.1, -0.52], fov: 34, dutchDeg: -2, bokehStrength: 12, focusPoint: [40.2, 1.12, -0.5], label: "message_from_ako" },
  { id: 15, a: 1040, b: 1104, scene: "room", angleType: "closeup_reaction", posFrom: [40.2, 1.36, -0.27], posTo: [40.2, 1.32, -0.33], lookFrom: [40.2, 1.11, -0.52], lookTo: [40.2, 1.11, -0.52], fov: 32, dutchDeg: 3, bokehStrength: 12, focusPoint: [40.2, 1.12, -0.5], label: "bukas_ikaw_na" },
  // THE NEXT NIGHT
  { id: 16, a: 1104, b: 1170, scene: "alley", angleType: "wide_establish", posFrom: [1.3, 3.4, 3.9], posTo: [1.27, 3.37, 3.72], lookFrom: [-0.2, 0.5, -9], lookTo: [-0.2, 0.5, -9.2], fov: 52, dutchDeg: 0, handheldAmp: 0, bokehStrength: 0, label: "cctv_next_night" },
  { id: 17, a: 1170, b: 1236, scene: "alley", angleType: "closeup_reaction", posFrom: [1.2, 1.5, -13.2], posTo: [1.15, 1.48, -15.1], lookFrom: [-0.4, 1.45, -13.5], lookTo: [-0.4, 1.45, -15.25], fov: 34, dutchDeg: 3, bokehStrength: 13, label: "head_bowed_heavy" },
  { id: 18, a: 1236, b: 1282, scene: "alley", angleType: "low_dutch", posFrom: [1.0, 0.55, -15.0], posTo: [0.95, 0.6, -16.4], lookFrom: [-0.4, 0.75, -15.3], lookTo: [-0.4, 0.8, -16.7], fov: 40, dutchDeg: -6, bokehStrength: 12, label: "faded_jacket_bag" },
  { id: 19, a: 1282, b: 1355, scene: "alley", angleType: "foreground_ots", posFrom: [-0.55, 1.5, -14.6], posTo: [-0.53, 1.5, -14.4], lookFrom: [0.3, 1.35, -3.5], lookTo: [0.3, 1.35, -3.8], fov: 30, dutchDeg: -2, bokehStrength: 8, focusPoint: [0.3, 1.4, -3.8], label: "someone_behind" },
  { id: 20, a: 1355, b: 1420, scene: "alley", angleType: "closeup_reaction", posFrom: [0.25, 1.5, -6.7], posTo: [0.28, 1.5, -6.4], lookFrom: [0.3, 1.48, -4.7], lookTo: [0.3, 1.48, -4.7], fov: 34, dutchDeg: 4, bokehStrength: 13, focusPoint: [0.3, 1.48, -4.6], label: "they_slow_down" },
  { id: 21, a: 1420, b: 1500, scene: "alley", angleType: "closeup_reaction", posFrom: [1.15, 1.42, -12.5], posTo: [1.05, 1.42, -12.85], lookFrom: [-0.5, 1.42, -13.0], lookTo: [-0.5, 1.42, -13.0], fov: 36, dutchDeg: -3, bokehStrength: 12, focusPoint: [-0.5, 1.42, -13.0], label: "like_i_did" },
];

export const FLASH_FRAMES: number[] = [];

export const SFX_EVENTS: Record<string, number> = {
  BREATH_NAPE: 200,
  WHISPER_2: 327,
  COUNT_1: 412,
  COUNT_2: 431,
  COUNT_3: 451,
  RUN_START: 468,
  DOOR_CREAK: 628,
  ROOM_STEPS: 655,
  BAG_TABLE_CRINKLE: 762,
  POCKET_VIBRATE: 900,
  MSG_CHIME: 1050,
  CCTV_CLICK: 1104,
  NEXT_NIGHT: 1104,
  WALKER_SLOWS: 1370,
  FINAL_HIT: 1452,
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
  /** true = crouch the whole shot; a number = crouch until that frame (then stands). */
  crouchUntil?: number | true;
  handOnHipUntil?: number;
  prop?: HeldPropKind;
  propAt?: Array<[number, HeldPropKind]>;
  gestureSide?: -1 | 1;
  phoneRaise?: number | [number, number, number, number];
  dim?: number;
  exprAt?: Array<[number, ExpressionName]>;
  lookXAt?: Array<[number, number]>;
  lookYAt?: Array<[number, number]>;
}

export interface ShotStage {
  /** narrator (shirt), man, narrator in the faded jacket (next night), the next walker */
  N?: CharStage;
  M?: CharStage;
  J?: CharStage;
  W?: CharStage;
  wet: boolean;
  rain: boolean;
  /** Alley: tonight (dead pole, phone pile) or next night (dry, pole 2 back on). */
  night: "tonight" | "next";
  phoneLit?: boolean;
  /** Fixed card brightness (room shots). */
  bright?: number;
  door?: Array<[number, number]>;
  phone?: "notify" | "thread";
  cctv?: string;
}

const T = { wet: true, rain: true, night: "tonight" as const };
const NEXT = { wet: false, rain: false, night: "next" as const };
const ROOM = { wet: false, rain: true, night: "tonight" as const, bright: 0.82 };
const NCROUCH: CharStage = { from: NC, to: NC, facing: 0, crouchUntil: true, expr: "worried_grimace", prop: "phone_lit", gestureSide: 1, phoneRaise: 1, lookX: -0.7, lookY: 0.1 };
const MBEHIND: CharStage = { from: MB, to: MB, facing: 0, expr: "deadpan_half_lid", lookY: 0.9, bag: true, carrySide: 1, dim: 0.42 };
const JWALK = { expr: "deadpan_half_lid" as ExpressionName, bag: true, lookY: 0.85 };

export const STAGE: Record<number, ShotStage> = {
  1: { ...T, phoneLit: true, N: { ...NCROUCH, expr: "surprised_wide", exprAt: [[40, "worried_grimace"]] }, M: MBEHIND },
  2: { ...T, phoneLit: true, N: { ...NCROUCH }, M: { ...MBEHIND, lookYAt: [[78, 0.9], [120, 0.9], [140, 0.35]] } },
  3: {
    ...T,
    phoneLit: true,
    N: { from: NC, to: NC, facing: 1, crouchUntil: true, expr: "worried_grimace", prop: "phone_lit", gestureSide: 1, phoneRaise: 1, lookY: 0.2 },
    M: { from: MB, to: [-0.25, -11.95], moveA: 160, moveB: 205, facing: 1, expr: "deadpan_half_lid", lookY: 0.75, lean: 16, tilt: 10, bag: true, carrySide: -1, dim: 0.48 },
  },
  4: { ...T, phoneLit: true, N: { ...NCROUCH, lookX: -0.5, lookY: 0.0 } },
  5: { ...T, phoneLit: true, N: { ...NCROUCH, lookX: 0.0, lookY: 0.0, exprAt: [[388, "surprised_wide"]] } },
  6: {
    ...T,
    phoneLit: true,
    N: { ...NCROUCH, crouchUntil: 462, expr: "surprised_wide", phoneRaise: [405, 418, 1, 0] },
    M: { ...MBEHIND, from: [-0.25, -11.95], to: [-0.25, -11.95] },
  },
  7: {
    ...T,
    phoneLit: true,
    N: { from: NC, to: [-0.2, -16.3], moveA: 470, moveB: 533, facing: 0, expr: "surprised_wide", prop: "phone_lit", gestureSide: 1, phoneRaise: 0, lean: 6 },
    M: { ...MBEHIND, from: [-0.25, -11.95], to: [-0.25, -11.95], lookY: 0.3, dim: 0.35 },
  },
  8: { ...T, N: { from: [-0.2, -18.6], to: [-0.2, -26.0], facing: 1, expr: "worried_grimace", lean: 9, lookX: 0.4 } },
  9: { ...ROOM, door: [[618, 0.3], [636, 0.3], [652, 1.3]], N: { from: [40.7, 2.7], to: [40.7, 1.35], moveA: 650, moveB: 690, facing: 0, expr: "worried_grimace", lookX: -0.3, lookY: 0.2 } },
  10: { ...ROOM, door: [[700, 1.3]], N: { from: [40.6, 1.3], to: [40.45, 0.85], moveA: 700, moveB: 745, facing: 0, back: true, expr: "worried_grimace" } },
  11: { ...ROOM, door: [[760, 1.3]] },
  12: { ...ROOM, door: [[808, 1.3]] },
  13: {
    ...ROOM,
    door: [[900, 1.3]],
    N: { from: [40.2, -0.2], to: [40.2, -0.2], facing: 0, expr: "worried_grimace", handOnHipUntil: 918, gestureSide: 1, propAt: [[918, "phone"], [940, "phone_lit"]], phoneRaise: 0, lookY: 0.75, lookX: 0.2 },
  },
  14: { ...ROOM, door: [[962, 1.3]], phone: "notify" },
  15: { ...ROOM, door: [[1040, 1.3]], phone: "thread" },
  16: { ...NEXT, cctv: "2026/11/21  22:00:", J: { ...JWALK, from: [-0.3, -6.2], to: [-0.3, -8.4], facing: 0, back: true, carrySide: 1 } },
  17: { ...NEXT, J: { ...JWALK, from: [-0.4, -13.4], to: [-0.4, -15.2], facing: 1, lookX: 0.3, tilt: 6, carrySide: -1 } },
  18: { ...NEXT, J: { ...JWALK, from: [-0.4, -15.3], to: [-0.4, -16.9], facing: 1, tilt: 6, carrySide: -1 } },
  19: {
    ...NEXT,
    J: { ...JWALK, from: [-0.25, -13.2], to: [-0.25, -13.5], facing: 0, carrySide: 1, dim: 0.8 },
    W: { from: [0.3, -2.8], to: [0.3, -4.2], facing: 0, expr: "deadpan_half_lid", lookY: 0.3 },
  },
  20: { ...NEXT, W: { from: [0.3, -4.2], to: [0.3, -4.6], moveA: 1355, moveB: 1388, facing: 0, expr: "deadpan_half_lid", lookY: 0.1, exprAt: [[1368, "worried_grimace"]], lookYAt: [[1355, 0.1], [1380, 0.1], [1395, -0.1]] } },
  21: {
    ...NEXT,
    J: { ...JWALK, from: [-0.5, -12.6], to: [-0.5, -13.05], moveA: 1420, moveB: 1450, facing: 1, tilt: 6, carrySide: -1, lookXAt: [[1420, 0.0], [1455, 0.0], [1474, -0.7]] },
  },
};

/** Phone message reveal: typing dots 1040–1050, then the text types in by 1092. */
export function msgShownAt(f: number): number {
  return Math.max(0, Math.min(29, ((f - 1050) / 42) * 29));
}
