// "Ang Barangay na Nakalimot — Bahagi 3: Ang Mga Taong Nasa Larawan"
// 52.0 s (1,560 frames @ 30 fps CFR), 720x1280. 22 hard cuts (45–100 f each), every shot glides/pushes.
// All frame numbers are locked to projects/barangay3/voice/words.json (see words.ts).
import { DirectorShot } from "../../scenes/cameraDirector";
import { ExpressionName, HeldPropKind, PoseName } from "../../characters/types";
import { CLASS_PHOTO, WET_PHOTO, WELL_PHOTO, CHILD_PHOTO, TABLE, BOX } from "./hallWorld";

export const FPS = 30;
export const WIDTH = 720;
export const HEIGHT = 1280;
export const DURATION_S = 52;
export const TOTAL_FRAMES = 1560;

const T = TABLE.top;
// handy photo-surface points
const CP = { x: CLASS_PHOTO.x, y: T + 0.005, z: CLASS_PHOTO.z };
// Mela look-alike's head in the class photo (u=.783, v=.494)
const GIRL = { x: CLASS_PHOTO.x - CLASS_PHOTO.w / 2 + 0.783 * CLASS_PHOTO.w, z: CLASS_PHOTO.z - CLASS_PHOTO.d / 2 + 0.494 * CLASS_PHOTO.d };
// third figure in the wet photo (u=.567, v=.49)
const THIRD = { x: WET_PHOTO.x - WET_PHOTO.w / 2 + 0.567 * WET_PHOTO.w, z: WET_PHOTO.z - WET_PHOTO.d / 2 + 0.49 * WET_PHOTO.d };
// 13th face in the class photo (u=.5, v=.471)
const FACE13 = { x: CLASS_PHOTO.x, z: CLASS_PHOTO.z - CLASS_PHOTO.d / 2 + 0.471 * CLASS_PHOTO.d };

export const SHOTS: DirectorShot[] = [
  // 1 hook: two-shot in the hall — "Hindi na maalala ni Frank ang mukha ni Mela."
  { id: 1, a: 0, b: 80, scene: "hall", angleType: "low_dutch", posFrom: [0.2, 0.95, 4.25], posTo: [0.08, 1.02, 3.7], lookFrom: [0.06, 1.28, 0.3], lookTo: [0.06, 1.3, 0.3], fov: 42, dutchDeg: 5, bokehStrength: 10, focusPoint: [0.05, 1.35, 0.33], label: "hook_two_shot" },
  // 2 Frank CU — "Matagal na ba tayong magkakilala?"
  { id: 2, a: 80, b: 138, scene: "hall", angleType: "closeup_reaction", posFrom: [-0.08, 1.42, 2.15], posTo: [-0.14, 1.43, 1.85], lookFrom: [-0.3, 1.3, 0.35], lookTo: [-0.3, 1.31, 0.35], fov: 34, dutchDeg: -3, bokehStrength: 14, focusPoint: [-0.3, 1.4, 0.35], label: "frank_cu_question" },
  // 3 Mela pulls out the childhood photo
  { id: 3, a: 138, b: 232, scene: "hall", angleType: "two_shot", posFrom: [0.62, 1.22, 3.75], posTo: [0.5, 1.22, 3.3], lookFrom: [0.12, 1.08, 0.3], lookTo: [0.14, 1.06, 0.3], fov: 40, dutchDeg: -2.5, bokehStrength: 11, focusPoint: [0.42, 1.2, 0.3], label: "mela_shows_photo" },
  // 4 insert: Frank alone in the photo, empty space beside him
  { id: 4, a: 232, b: 304, scene: "insert", angleType: "medium_action", posFrom: [CHILD_PHOTO.x - 0.03, T + 0.36, CHILD_PHOTO.z + 0.2], posTo: [CHILD_PHOTO.x + 0.015, T + 0.27, CHILD_PHOTO.z + 0.15], lookFrom: [CHILD_PHOTO.x - 0.02, T, CHILD_PHOTO.z + 0.005], lookTo: [CHILD_PHOTO.x + 0.02, T, CHILD_PHOTO.z], fov: 34, dutchDeg: 2, handheldAmp: 0.003, bokehStrength: 8, focusPoint: [CHILD_PHOTO.x, T, CHILD_PHOTO.z], label: "insert_child_photo" },
  // 5 wide: the cabinet in the corner, box inside
  { id: 5, a: 304, b: 370, scene: "hall", angleType: "wide_establish", posFrom: [-1.9, 1.8, 4.1], posTo: [-1.6, 1.7, 3.6], lookFrom: [1.6, 1.05, -2.0], lookTo: [1.75, 1.0, -2.1], fov: 40, dutchDeg: 0, bokehStrength: 3, focusPoint: [2.2, 1.0, -2.3], label: "cabinet_wide" },
  // 6 the box on the table, photos spilling, the two behind it
  { id: 6, a: 370, b: 416, scene: "hall", angleType: "medium_action", posFrom: [0.55, 1.75, 1.85], posTo: [0.55, 1.62, 1.5], lookFrom: [0.5, 1.0, -0.9], lookTo: [0.5, 1.02, -0.95], fov: 42, dutchDeg: 2.5, bokehStrength: 9, focusPoint: [BOX.x, T + 0.1, BOX.z], label: "box_on_table" },
  // 7 insert: class photo 1974, slide to the far end
  { id: 7, a: 416, b: 505, scene: "insert", angleType: "medium_action", posFrom: [CP.x - 0.075, T + 0.33, CP.z + 0.2], posTo: [CP.x + 0.07, T + 0.3, CP.z + 0.18], lookFrom: [CP.x - 0.075, T, CP.z - 0.005], lookTo: [CP.x + 0.075, T, CP.z - 0.01], fov: 34, dutchDeg: -1.5, handheldAmp: 0.003, bokehStrength: 7, focusPoint: [CP.x, T, CP.z], label: "insert_class_1974" },
  // 8 insert: extreme close on the girl at the end (Mela's face, the scar)
  { id: 8, a: 505, b: 556, scene: "insert", angleType: "closeup_reaction", posFrom: [GIRL.x, T + 0.26, GIRL.z + 0.13], posTo: [GIRL.x, T + 0.19, GIRL.z + 0.095], lookFrom: [GIRL.x, T, GIRL.z - 0.004], lookTo: [GIRL.x, T, GIRL.z - 0.006], fov: 34, dutchDeg: 3, handheldAmp: 0.002, bokehStrength: 4, focusPoint: [GIRL.x, T, GIRL.z], label: "insert_girl_cu" },
  // 9 Mela CU — "pati ang peklat sa kilay"
  { id: 9, a: 556, b: 603, scene: "hall", angleType: "closeup_reaction", posFrom: [0.7, 1.45, 0.45], posTo: [0.76, 1.44, 0.18], lookFrom: [0.88, 1.28, -1.35], lookTo: [0.88, 1.29, -1.35], fov: 34, dutchDeg: 4, bokehStrength: 14, focusPoint: [0.9, 1.33, -1.35], label: "mela_cu_scar" },
  // 10 insert: the photo flips — MELA / "Siya ang unang bumalik."
  { id: 10, a: 603, b: 676, scene: "insert", angleType: "medium_action", posFrom: [CP.x, T + 0.5, CP.z + 0.24], posTo: [CP.x, T + 0.42, CP.z + 0.2], lookFrom: [CP.x, T, CP.z - 0.01], lookTo: [CP.x, T, CP.z - 0.01], fov: 34, dutchDeg: -2, handheldAmp: 0.003, bokehStrength: 7, focusPoint: [CP.x, T, CP.z], label: "insert_photo_back" },
  // 11 low dutch two-shot behind the table
  { id: 11, a: 676, b: 724, scene: "hall", angleType: "low_dutch", posFrom: [0.3, 0.98, 2.45], posTo: [0.38, 1.02, 2.05], lookFrom: [0.45, 1.22, -1.35], lookTo: [0.45, 1.24, -1.35], fov: 42, dutchDeg: 6, bokehStrength: 11, focusPoint: [0.45, 1.3, -1.35], label: "two_shot_dread" },
  // 12 Tok. Tok. Tok. — the door from inside
  { id: 12, a: 724, b: 770, scene: "hall", angleType: "medium_action", posFrom: [-0.95, 1.5, 0.5], posTo: [-1.15, 1.45, 0.1], lookFrom: [-1.97, 1.15, -3.0], lookTo: [-1.97, 1.15, -3.0], fov: 38, dutchDeg: -3, shakeFrames: [727, 744, 755], shakeAmp: 0.03, bokehStrength: 8, focusPoint: [-1.97, 1.1, -3.0], label: "knock_door" },
  // 13 street: Mela at the window -> the old tanod under the lamp post, he waves
  { id: 13, a: 770, b: 870, scene: "street", angleType: "wide_establish", posFrom: [1.3, 1.6, -12.6], posTo: [-0.6, 1.5, -10.6], lookFrom: [-0.2, 1.6, -4.5], lookTo: [-2.0, 1.45, -6.9], fov: 38, dutchDeg: -2, bokehStrength: 5, focusPoint: [-2.1, 1.35, -6.9], label: "street_tanod" },
  // 14 the door opens: nobody there, a wet photo on the floor
  { id: 14, a: 870, b: 935, scene: "hall", angleType: "low_dutch", posFrom: [-1.62, 1.1, -1.05], posTo: [-1.78, 1.02, -1.5], lookFrom: [-2.0, 0.7, -7.0], lookTo: [-2.0, 0.68, -7.0], fov: 40, dutchDeg: 4.5, bokehStrength: 6, focusPoint: [-1.9, 1.0, -7.2], label: "door_opens_empty" },
  // 15 at the doorway, Mela holds the wet photo
  { id: 15, a: 935, b: 1010, scene: "street", angleType: "two_shot", posFrom: [-1.85, 1.4, -5.1], posTo: [-1.88, 1.38, -4.55], lookFrom: [-1.85, 1.22, -2.45], lookTo: [-1.85, 1.22, -2.45], fov: 36, dutchDeg: 2.5, bokehStrength: 10, focusPoint: [-1.8, 1.25, -2.45], label: "doorway_two_shot" },
  // 16 insert: the wet photo — the third person behind them
  { id: 16, a: 1010, b: 1077, scene: "insert", angleType: "closeup_reaction", posFrom: [WET_PHOTO.x, 0.32, WET_PHOTO.z + 0.2], posTo: [THIRD.x, 0.17, THIRD.z + 0.085], lookFrom: [WET_PHOTO.x, 0, WET_PHOTO.z], lookTo: [THIRD.x, 0, THIRD.z - 0.004], fov: 34, dutchDeg: -3, handheldAmp: 0.002, bokehStrength: 7, focusPoint: [THIRD.x, 0, THIRD.z], label: "insert_third_person" },
  // 17 insert: back of the wet photo — the warning
  { id: 17, a: 1077, b: 1150, scene: "insert", angleType: "medium_action", posFrom: [WET_PHOTO.x - 0.01, 0.36, WET_PHOTO.z + 0.22], posTo: [WET_PHOTO.x + 0.005, 0.3, WET_PHOTO.z + 0.18], lookFrom: [WET_PHOTO.x, 0, WET_PHOTO.z], lookTo: [WET_PHOTO.x, 0, WET_PHOTO.z], fov: 34, dutchDeg: 2.5, handheldAmp: 0.003, bokehStrength: 7, focusPoint: [WET_PHOTO.x, 0, WET_PHOTO.z], label: "insert_warning" },
  // 18 insert: counting — 12... 13. The 13th face appears, the spiral starts
  { id: 18, a: 1150, b: 1222, scene: "insert", angleType: "closeup_reaction", posFrom: [CP.x, T + 0.36, CP.z + 0.22], posTo: [FACE13.x, T + 0.24, FACE13.z + 0.14], lookFrom: [CP.x, T, CP.z], lookTo: [FACE13.x, T, FACE13.z], fov: 34, dutchDeg: -2, shakeFrames: [1188], shakeAmp: 0.012, handheldAmp: 0.002, bokehStrength: 7, focusPoint: [FACE13.x, T, FACE13.z], label: "insert_thirteen" },
  // 19 the lights die (flicker, then dark)
  { id: 19, a: 1222, b: 1310, scene: "hall", angleType: "wide_establish", posFrom: [-1.55, 0.9, 2.9], posTo: [-1.3, 0.95, 2.45], lookFrom: [0.45, 1.1, -1.2], lookTo: [0.45, 1.1, -1.25], fov: 40, dutchDeg: -5, shakeFrames: [1224], shakeAmp: 0.02, bokehStrength: 5, focusPoint: [0.45, 1.2, -1.35], label: "lights_out" },
  // 20 in the dark: "Mela... huwag mong hayaang maalala niya ako." — Frank's mouth does not move
  { id: 20, a: 1310, b: 1400, scene: "hall", angleType: "two_shot", posFrom: [0.45, 1.3, 2.1], posTo: [0.45, 1.3, 1.7], lookFrom: [0.45, 1.18, -1.35], lookTo: [0.45, 1.2, -1.35], fov: 40, dutchDeg: 3, bokehStrength: 12, focusPoint: [0.45, 1.3, -1.35], label: "dark_two_shot" },
  // 21 Frank CU: "Pero hindi gumagalaw ang bibig niya."
  { id: 21, a: 1400, b: 1460, scene: "hall", angleType: "closeup_reaction", posFrom: [-0.08, 1.45, 0.4], posTo: [-0.02, 1.44, 0.1], lookFrom: [0.0, 1.3, -1.35], lookTo: [0.0, 1.31, -1.35], fov: 33, dutchDeg: -4, bokehStrength: 14, focusPoint: [0.0, 1.38, -1.35], label: "frank_still_mouth" },
  // 22 lights back: the new photo in the box — Mela & Frank at the old well, a date not yet come
  { id: 22, a: 1460, b: 1560, scene: "insert", angleType: "medium_action", posFrom: [WELL_PHOTO.x - 0.02, T + 0.56, WELL_PHOTO.z + 0.36], posTo: [WELL_PHOTO.x + 0.03, T + 0.29, WELL_PHOTO.z + 0.12], lookFrom: [WELL_PHOTO.x, T + 0.1, WELL_PHOTO.z - 0.01], lookTo: [WELL_PHOTO.x + 0.035, T + 0.115, WELL_PHOTO.z + 0.025], fov: 34, dutchDeg: 2, handheldAmp: 0.003, bokehStrength: 9, focusPoint: [WELL_PHOTO.x, T + 0.115, WELL_PHOTO.z], label: "insert_well_future" },
];

/** Short white flash right after the hook, and when the lights snap back. */
export const FLASH_FRAMES = [80, 1460];

/** Frame-locked SFX events (exported to timeline.json; names drive projects/barangay3/audio/sfx.py). */
export const SFX_EVENTS: Record<string, number> = {
  STING_HOOK: 0,
  PAPER_PHOTO_OUT: 150,
  CABINET_CREAK: 306,
  BOX_THUD: 372,
  PAPER_SHUFFLE: 380,
  STING_GIRL: 520,
  PAPER_FLIP: 606,
  STING_MELA: 658,
  KNOCK_1: 727,
  KNOCK_2: 744,
  KNOCK_3: 755,
  LAMP_BUZZ: 772,
  DOOR_CREAK: 872,
  WIND_GUST: 880,
  WATER_DRIP: 940,
  STING_THIRD: 1033,
  STING_THIRTEEN: 1188,
  SPIRAL_WHISPER: 1195,
  LIGHT_FLICKER: 1224,
  POWER_DOWN: 1238,
  VOICE_BOX: 1265,
  HEARTBEAT_1: 1400,
  HEARTBEAT_2: 1420,
  LIGHT_ON: 1460,
  STING_END: 1531,
};

// ---------------------------------------------------------------- lighting state
/** 1 = interior lights on, 0 = blackout. Flickers 1224–1238, dark until 1460. */
export function lightsLevel(f: number): number {
  if (f < 1224 || f >= 1460) return 1;
  const flick = [1, 0.1, 0.8, 0.05, 0, 0.6, 0, 0, 0.3, 0, 0, 0, 0.15, 0];
  const i = f - 1224;
  if (i < flick.length) return flick[i];
  return 0;
}

// ---------------------------------------------------------------- props over time
export const classFlip = (f: number) => {
  if (f < 606) return 0;
  if (f < 620) {
    const u = (f - 606) / 14;
    return u * u * (3 - 2 * u);
  }
  if (f < 1150) return 1;
  return 0;
};
export const wetFlip = (f: number) => (f >= 1077 && f < 1150 ? 1 : 0);
export const thirteenVisible = (f: number) => f >= 1188 && f < 1460;
export const spiralProgress = (f: number) => (f < 1195 ? 0 : Math.min(1, (f - 1195) / 95));
export const doorOpen = (f: number) => {
  if (f < 872) return 0;
  if (f < 894) {
    const u = (f - 872) / 22;
    return 1 - Math.pow(1 - u, 3);
  }
  return f < 1150 ? 1 : 0;
};

// ---------------------------------------------------------------- character blocking
export interface CharCue {
  visible: boolean;
  pos: [number, number, number];
  pose: PoseName;
  held?: HeldPropKind;
  expr: ExpressionName;
  facing: -1 | 0 | 1;
  lookX?: number;
  lipSync?: boolean;
  gestureSide?: -1 | 1;
}

const HIDE: CharCue = { visible: false, pos: [0, -50, 0], pose: "idle_relaxed", expr: "deadpan_half_lid", facing: 0 };

export function blocking(shotId: number, f: number): { frank: CharCue; mela: CharCue; tanod: CharCue } {
  const behindFrank: CharCue = { visible: true, pos: [0.0, 0, -1.35], pose: "idle_relaxed", expr: "worried_grimace", facing: 1, lookX: 0.2 };
  const behindMela: CharCue = { visible: true, pos: [0.9, 0, -1.35], pose: "idle_relaxed", expr: "worried_grimace", facing: -1, lookX: -0.2 };
  switch (shotId) {
    case 1:
      return {
        frank: { visible: true, pos: [-0.3, 0, 0.35], pose: "idle_relaxed", expr: "worried_grimace", facing: 1, lookX: 0.5 },
        mela: { visible: true, pos: [0.42, 0, 0.3], pose: "idle_relaxed", expr: "worried_grimace", facing: -1, lookX: -0.5 },
        tanod: HIDE,
      };
    case 2:
      return {
        frank: { visible: true, pos: [-0.3, 0, 0.35], pose: "idle_relaxed", expr: "worried_grimace", facing: 1, lookX: 0.6, lipSync: true },
        mela: { visible: true, pos: [0.42, 0, 0.3], pose: "idle_relaxed", expr: "worried_grimace", facing: -1, lookX: -0.5 },
        tanod: HIDE,
      };
    case 3:
      return {
        frank: { visible: true, pos: [-0.3, 0, 0.35], pose: "idle_relaxed", expr: f > 200 ? "surprised_wide" : "worried_grimace", facing: 1, lookX: 0.6 },
        mela: { visible: true, pos: [0.42, 0, 0.3], pose: "two_hand_hold_prop", held: "photo", expr: "worried_grimace", facing: -1, lookX: -0.4 },
        tanod: HIDE,
      };
    case 5:
      return {
        frank: { visible: true, pos: [1.85, 0, -1.75], pose: "point_or_present", expr: "worried_grimace", facing: 1, lookX: 0.6, gestureSide: 1 },
        mela: { visible: true, pos: [0.95, 0, 1.05], pose: "idle_relaxed", expr: "worried_grimace", facing: 1, lookX: 0.6 },
        tanod: HIDE,
      };
    case 6:
    case 11:
      return { frank: behindFrank, mela: { ...behindMela, expr: shotId === 11 ? "surprised_wide" : "worried_grimace" }, tanod: HIDE };
    case 9:
      return { frank: behindFrank, mela: { ...behindMela, expr: "surprised_wide", facing: 0, lookX: 0 }, tanod: HIDE };
    case 12:
      return {
        frank: { ...behindFrank, facing: -1, lookX: -0.7, expr: "surprised_wide" },
        mela: { ...behindMela, facing: -1, lookX: -0.7, expr: "worried_grimace" },
        tanod: HIDE,
      };
    case 13:
      return {
        frank: { visible: true, pos: [-0.25, 0, -2.25], pose: "idle_relaxed", expr: "worried_grimace", facing: 1, lookX: 0.3 },
        mela: { visible: true, pos: [0.45, 0, -2.5], pose: "idle_relaxed", expr: "worried_grimace", facing: 0, lookX: -0.3 },
        tanod: {
          visible: true,
          pos: [-2.1, 0, -6.9],
          pose: f >= 845 ? "point_or_present" : "idle_relaxed",
          expr: "deadpan_half_lid",
          facing: 0,
          lookX: 0.3,
          gestureSide: 1,
        },
      };
    case 15:
      return {
        frank: { visible: true, pos: [-2.02, 0, -2.4], pose: "idle_relaxed", expr: "worried_grimace", facing: 1, lookX: 0.5 },
        mela: { visible: true, pos: [-1.62, 0, -2.5], pose: "two_hand_hold_prop", held: "photo", expr: "surprised_wide", facing: -1, lookX: -0.2 },
        tanod: HIDE,
      };
    case 19:
      return { frank: { ...behindFrank, expr: "surprised_wide" }, mela: { ...behindMela, expr: "surprised_wide" }, tanod: HIDE };
    case 20:
      return {
        frank: { ...behindFrank, expr: "deadpan_half_lid", facing: 0, lookX: 0 },
        mela: { ...behindMela, expr: "worried_grimace", facing: -1, lookX: -0.8 },
        tanod: HIDE,
      };
    case 21:
      return { frank: { ...behindFrank, expr: "deadpan_half_lid", facing: 0, lookX: 0 }, mela: { ...behindMela, expr: "worried_grimace" }, tanod: HIDE };
    default:
      // inserts and the empty-door shot: characters off-camera
      return { frank: HIDE, mela: HIDE, tanod: HIDE };
  }
}

export function findShot(f: number): DirectorShot {
  return SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
}
