// "Her Most Famous Customer" — 70 s (2,100 f @ 30 fps) shot plan, cast blocking, flashes and SFX events.
// Every cut/reaction is timed to shorts/maiden/voice/words.json (frame = word start * 30).
import { CharacterAppearance, ExpressionName, HeldPropKind, PoseName } from "../../characters/types";
import { DirectorShot, V3 } from "../../scenes/cameraDirector";

export const FPS = 30;
export const WIDTH = 720;
export const HEIGHT = 1280;
export const DURATION_S = 70;
export const TOTAL_FRAMES = 2100;

export const SHOTS: DirectorShot[] = [
  // HOOK — Royal Mile, the Maiden on its scaffold
  { id: 1, a: 0, b: 52, scene: "mile", angleType: "wide_establish", posFrom: [2.1, 2.2, 6.8], posTo: [1.6, 2.1, 5.2], lookFrom: [-0.2, 2.5, -4], lookTo: [-0.3, 2.6, -4], fov: 42, dutchDeg: 0, bokehStrength: 0, label: "hook_mile_wide" },
  { id: 2, a: 52, b: 106, scene: "mile", angleType: "low_dutch", posFrom: [1.0, 0.85, 0.4], posTo: [0.8, 0.95, -0.2], lookFrom: [-0.4, 3.0, -4.5], lookTo: [-0.4, 3.5, -4.5], fov: 44, dutchDeg: 6, bokehStrength: 5, focusPoint: [0, 3.2, -4.5], label: "maiden_low_hero" },
  { id: 3, a: 106, b: 155, scene: "mile", angleType: "closeup_reaction", posFrom: [-0.5, 2.85, -0.9], posTo: [-0.62, 2.85, -1.35], lookFrom: [-0.95, 2.78, -3.6], lookTo: [-0.95, 2.8, -3.6], fov: 40, dutchDeg: -2, shakeFrames: [113], shakeAmp: 0.03, bokehStrength: 13, focusPoint: [-0.95, 2.85, -3.6], label: "morton_gulp_cu" },
  // SETTING — 1564, the council orders the machine
  { id: 4, a: 155, b: 235, scene: "mile", angleType: "two_shot", posFrom: [0.9, 1.55, 4.3], posTo: [0.5, 1.5, 3.5], lookFrom: [-2.0, 1.3, -0.3], lookTo: [-2.1, 1.35, -0.3], fov: 38, dutchDeg: 2, bokehStrength: 10, focusPoint: [-2.0, 1.4, 0.0], label: "council_orders" },
  { id: 5, a: 235, b: 318, scene: "mile", angleType: "foreground_ots", posFrom: [-2.1, 0.75, -0.1], posTo: [-1.7, 1.05, -0.7], lookFrom: [-0.1, 2.4, -4.5], lookTo: [-0.1, 3.9, -4.5], fov: 40, dutchDeg: 3, bokehStrength: 9, focusPoint: [0, 3.0, -4.5], label: "oak_frame_tilt" },
  { id: 6, a: 318, b: 372, scene: "mile", angleType: "medium_action", posFrom: [0.35, 3.95, -2.7], posTo: [0.22, 3.9, -3.2], lookFrom: [0, 3.85, -4.5], lookTo: [0, 3.85, -4.5], fov: 36, dutchDeg: -4, shakeFrames: [360], bokehStrength: 14, focusPoint: [0, 3.85, -4.42], label: "lead_weight_insert" },
  { id: 7, a: 372, b: 431, scene: "mile", angleType: "closeup_reaction", posFrom: [2.1, 2.9, -0.5], posTo: [1.85, 2.9, -1.0], lookFrom: [0.55, 2.85, -3.6], lookTo: [0.5, 2.88, -3.7], fov: 40, dutchDeg: 3, bokehStrength: 12, focusPoint: [0.95, 2.95, -3.4], label: "provost_presents_maiden" },
  // HALIFAX — the gibbet, the brook, John Lacy
  { id: 8, a: 431, b: 486, scene: "halifax", angleType: "wide_establish", posFrom: [9.0, 3.2, 15.0], posTo: [7.4, 2.9, 13.2], lookFrom: [0, 2.6, 0], lookTo: [0, 2.6, 0], fov: 42, dutchDeg: 0, bokehStrength: 0, label: "halifax_wide" },
  { id: 9, a: 486, b: 541, scene: "halifax", angleType: "medium_action", posFrom: [2.3, 2.5, 4.0], posTo: [1.9, 2.45, 3.4], lookFrom: [0.1, 2.3, 0], lookTo: [0.1, 2.25, 0.2], fov: 40, dutchDeg: -3, shakeFrames: [519], bokehStrength: 8, focusPoint: [0.6, 2.3, 0.6], label: "lacy_yanks_out" },
  { id: 10, a: 541, b: 598, scene: "halifax", angleType: "low_dutch", posFrom: [-3.2, 0.55, 8.2], posTo: [-2.8, 0.6, 9.2], lookFrom: [0.2, 0.9, 8.0], lookTo: [0.0, 0.95, 10.0], fov: 40, dutchDeg: -6, bokehStrength: 8, focusPoint: [0.1, 1.0, 9.0], label: "lacy_runs_brook" },
  { id: 11, a: 598, b: 663, scene: "halifax", angleType: "two_shot", posFrom: [3.3, 1.5, 15.2], posTo: [2.9, 1.45, 14.5], lookFrom: [-0.4, 1.05, 9.4], lookTo: [-0.4, 1.1, 9.4], fov: 44, dutchDeg: 2, bokehStrength: 9, focusPoint: [0.3, 1.2, 11.3], label: "lacy_free" },
  { id: 12, a: 663, b: 723, scene: "halifax", angleType: "wide_establish", posFrom: [2.6, 1.75, 9.2], posTo: [2.3, 1.7, 10.1], lookFrom: [-4.6, 1.3, 18.0], lookTo: [-4.0, 1.3, 17.4], fov: 40, dutchDeg: 0, bokehStrength: 3, focusPoint: [-4.4, 1.2, 17.6], label: "lacy_returns" },
  { id: 13, a: 723, b: 770, scene: "halifax", angleType: "closeup_reaction", posFrom: [-0.15, 2.8, 3.1], posTo: [-0.3, 2.8, 2.6], lookFrom: [-0.85, 2.75, 0.6], lookTo: [-0.8, 2.78, 0.6], fov: 36, dutchDeg: 3, shakeFrames: [741], bokehStrength: 12, focusPoint: [-0.95, 2.9, 0.7], label: "finished_the_job" },
  // COURT — Morton rises, rules for a boy king
  { id: 14, a: 770, b: 828, scene: "court", angleType: "wide_establish", posFrom: [0.7, 2.7, 6.6], posTo: [0.4, 2.45, 5.2], lookFrom: [0, 1.8, -5.5], lookTo: [0, 1.75, -5.5], fov: 42, dutchDeg: 0, bokehStrength: 0, label: "court_wide" },
  { id: 15, a: 828, b: 879, scene: "court", angleType: "two_shot", posFrom: [1.1, 1.75, -0.6], posTo: [0.9, 1.7, -1.2], lookFrom: [0.6, 1.5, -5.2], lookTo: [0.6, 1.45, -5.2], fov: 44, dutchDeg: -2, bokehStrength: 10, focusPoint: [0.5, 1.6, -5.1], label: "morton_and_boy_king" },
  // KIRK O' FIELD — 1567, the mysterious death
  { id: 16, a: 879, b: 968, scene: "kirk", angleType: "wide_establish", posFrom: [-3.4, 1.9, 9.0], posTo: [-2.6, 1.8, 7.6], lookFrom: [0, 3.2, -10], lookTo: [0, 3.0, -10], fov: 42, dutchDeg: 0, bokehStrength: 0, label: "kirk_night_house" },
  { id: 17, a: 968, b: 1040, scene: "kirk", angleType: "foreground_ots", posFrom: [-0.9, 1.45, 4.8], posTo: [-0.5, 1.4, 4.1], lookFrom: [2.0, 0.7, 0.8], lookTo: [2.0, 0.65, 0.8], fov: 40, dutchDeg: 3, bokehStrength: 9, focusPoint: [2.0, 0.9, 1.2], label: "found_in_garden" },
  { id: 18, a: 1040, b: 1092, scene: "kirk", angleType: "wide_establish", posFrom: [-1.0, 1.6, 5.2], posTo: [-0.8, 1.75, 4.3], lookFrom: [0, 3.6, -10], lookTo: [0, 3.8, -10], fov: 44, dutchDeg: 0, shakeFrames: [1046, 1053], shakeAmp: 0.09, bokehStrength: 0, label: "house_explodes" },
  { id: 19, a: 1092, b: 1155, scene: "kirk", angleType: "closeup_reaction", posFrom: [0.35, 1.5, 3.5], posTo: [0.5, 1.5, 3.0], lookFrom: [1.0, 1.42, 1.6], lookTo: [1.0, 1.45, 1.6], fov: 36, dutchDeg: -3, shakeFrames: [1131], shakeAmp: 0.04, bokehStrength: 13, focusPoint: [1.0, 1.5, 1.6], label: "strangled_reaction" },
  { id: 20, a: 1155, b: 1211, scene: "kirk", angleType: "foreground_ots", posFrom: [-1.3, 1.35, 1.5], posTo: [-1.55, 1.4, 0.9], lookFrom: [-2.6, 1.5, -2.35], lookTo: [-2.6, 1.55, -2.35], fov: 38, dutchDeg: 4, bokehStrength: 12, focusPoint: [-2.6, 1.6, -2.35], label: "morton_knew" },
  // COURT — 1581 sentence
  { id: 21, a: 1211, b: 1290, scene: "court", angleType: "two_shot", posFrom: [-0.7, 1.75, 2.5], posTo: [-0.35, 1.7, 1.9], lookFrom: [2.6, 1.45, -1.2], lookTo: [2.6, 1.5, -1.2], fov: 40, dutchDeg: 2, shakeFrames: [1290 - 2], bokehStrength: 9, focusPoint: [2.0, 1.5, -1.0], label: "sentenced_to_hang" },
  { id: 22, a: 1290, b: 1366, scene: "court", angleType: "closeup_reaction", posFrom: [0.55, 1.6, -3.3], posTo: [0.4, 1.6, -3.8], lookFrom: [0, 1.55, -5.3], lookTo: [0, 1.55, -5.3], fov: 36, dutchDeg: -3, bokehStrength: 13, focusPoint: [0, 1.6, -5.25], label: "king_upgrades" },
  // MILE — the drop, the view, the spike
  { id: 23, a: 1366, b: 1420, scene: "mile", angleType: "low_dutch", posFrom: [-2.6, 0.85, 3.2], posTo: [-2.3, 0.95, 2.5], lookFrom: [0, 3.0, -4.5], lookTo: [0, 2.9, -4.5], fov: 42, dutchDeg: 7, shakeFrames: [1399], shakeAmp: 0.07, bokehStrength: 6, focusPoint: [0, 2.6, -4.5], label: "blade_drop" },
  { id: 24, a: 1420, b: 1471, scene: "mile", angleType: "wide_establish", posFrom: [0.3, 12.7, -19.2], posTo: [0.3, 12.4, -18.0], lookFrom: [0, 3.0, 8], lookTo: [0, 2.5, 8], fov: 46, dutchDeg: 0, bokehStrength: 0, label: "best_view_pov" },
  { id: 25, a: 1471, b: 1568, scene: "mile", angleType: "low_dutch", posFrom: [1.6, 1.7, -10.5], posTo: [1.3, 2.0, -12.0], lookFrom: [0, 14.9, -20.3], lookTo: [0, 15.1, -20.3], fov: 30, dutchDeg: -5, bokehStrength: 0, label: "spike_18_months" },
  // EXPLANATION — spoon vs hammer
  { id: 26, a: 1568, b: 1648, scene: "mile", angleType: "closeup_reaction", posFrom: [-2.2, 1.5, 8.5], posTo: [-2.35, 1.45, 7.9], lookFrom: [-2.6, 1.25, 5.5], lookTo: [-2.6, 1.25, 5.5], fov: 38, dutchDeg: 2, bokehStrength: 11, focusPoint: [-2.6, 1.4, 5.3], label: "spoon_tap" },
  { id: 27, a: 1648, b: 1715, scene: "mile", angleType: "medium_action", posFrom: [-2.05, 1.35, 7.05], posTo: [-2.15, 1.28, 6.8], lookFrom: [-2.44, 1.1, 6.0], lookTo: [-2.44, 1.06, 6.0], fov: 38, dutchDeg: -3, shakeFrames: [1678], shakeAmp: 0.05, bokehStrength: 14, focusPoint: [-2.44, 1.0, 6.01], label: "hammer_crunch" },
  { id: 28, a: 1715, b: 1778, scene: "mile", angleType: "low_dutch", posFrom: [-1.6, 0.95, 8.0], posTo: [-1.85, 1.0, 7.4], lookFrom: [-2.6, 1.55, 5.3], lookTo: [-2.6, 1.6, 5.3], fov: 40, dutchDeg: 6, shakeFrames: [1759], shakeAmp: 0.04, bokehStrength: 10, focusPoint: [-2.65, 1.6, 5.3], label: "way_more_crunch" },
  // TWIST — the council's own records
  { id: 29, a: 1778, b: 1846, scene: "court", angleType: "foreground_ots", posFrom: [1.3, 2.2, 0.5], posTo: [2.1, 1.85, -0.5], lookFrom: [2.95, 1.0, -1.8], lookTo: [3.0, 0.98, -1.78], fov: 38, dutchDeg: 2, bokehStrength: 10, focusPoint: [3.0, 1.0, -1.76], label: "ledger_1564" },
  { id: 30, a: 1846, b: 1933, scene: "court", angleType: "two_shot", posFrom: [-0.4, 1.65, 2.7], posTo: [0.0, 1.6, 2.0], lookFrom: [2.0, 1.45, -0.6], lookTo: [2.0, 1.5, -0.6], fov: 40, dutchDeg: -2, bokehStrength: 9, focusPoint: [1.8, 1.5, -0.4], label: "before_regent" },
  // CALLBACK
  { id: 31, a: 1933, b: 1996, scene: "mile", angleType: "low_dutch", posFrom: [1.7, 1.3, -0.5], posTo: [1.45, 1.35, -1.1], lookFrom: [-0.5, 2.8, -3.8], lookTo: [-0.5, 2.85, -3.8], fov: 40, dutchDeg: -5, bokehStrength: 8, focusPoint: [-0.95, 2.9, -3.6], label: "not_the_inventor" },
  { id: 32, a: 1996, b: 2100, scene: "mile", angleType: "wide_establish", posFrom: [1.6, 2.6, 6.8], posTo: [0.9, 2.75, 4.0], lookFrom: [-0.3, 2.6, -4], lookTo: [-0.4, 2.7, -4], fov: 40, dutchDeg: 0, bokehStrength: 4, focusPoint: [-0.95, 2.8, -3.6], label: "famous_customer" },
];

export const FLASH_FRAMES = [155, 1045];

/** Sound events (frame numbers) consumed by shorts/maiden/audio/timeline.py. */
export const SFX_EVENTS: Record<string, number> = {
  STING_HOOK: 0,
  BLADE_GLINT: 94,
  GULP: 114,
  FLASH_1564: 155,
  HAMMERING: 190,
  WOOD_CREAK: 262,
  METAL_RING: 295,
  LEAD_THUD: 360,
  REVEAL_CHIME: 396,
  WIND_HILL: 431,
  BLADE_DROP_EMPTY: 512,
  BLADE_THUD_EMPTY: 519,
  SPLASH_1: 562,
  SPLASH_2: 574,
  SPLASH_3: 586,
  CROWD_JEER: 600,
  FOOTSTEPS_RETURN: 663,
  BLADE_DROP_JOB: 735,
  BLADE_THUD_JOB: 741,
  COURT_FANFARE: 770,
  NIGHT_OWL: 880,
  LANTERN_CREAK: 975,
  EXPLOSION: 1045,
  RUMBLE_DEBRIS: 1052,
  HIT_NO: 1069,
  HIT_NO2: 1097,
  HIT_STRANGLED: 1131,
  SUSPENSE_STING: 1160,
  GAVEL: 1288,
  KING_TRUMPET: 1340,
  BLADE_DROP_MORTON: 1396,
  BLADE_THUD_MORTON: 1399,
  CROWD_GASP: 1401,
  WIND_HIGH: 1420,
  CROW_CAW: 1500,
  SEASONS_WHOOSH: 1531,
  SPOON_TAP_1: 1606,
  SPOON_TAP_2: 1616,
  SPOON_TAP_3: 1626,
  HAMMER_WHOOSH: 1668,
  NUT_CRUNCH: 1678,
  CRUNCH_ACCENT: 1759,
  RECORD_SCRATCH: 1783,
  PAGE_FLIP: 1800,
  TWIST_HIT: 1903,
  BUTTON_STING: 2022,
};

// ------------------------------------------------------------------ cast
export type CastId =
  | "morton"
  | "provost"
  | "carpenter"
  | "lacy"
  | "lacy_old"
  | "guard_a"
  | "guard_b"
  | "king"
  | "judge"
  | "courtier"
  | "town_a"
  | "town_b"
  | "town_c"
  | "town_d";

export const APPEARANCE: Record<CastId, CharacterAppearance> = {
  morton: { id: "morton", outfit: "doublet", outfitColor: "#2b2733", outfitSecondary: "#7a1f24", outfitAccent: "#e1b94b", hat: "tudor_bonnet", hatColor: "#1f1d24", facialHair: "beard_full", facialHairColor: "#a4542c", ruff: true, heightMeters: 1.8 },
  provost: { id: "provost", outfit: "patterned_robe", outfitColor: "#2f5a43", outfitSecondary: "#1f3d2d", outfitAccent: "#e2bb52", hat: "tudor_bonnet", hatColor: "#6a1f24", facialHair: "mustache_bushy", facialHairColor: "#cfcac0", ruff: true, heightMeters: 1.74 },
  carpenter: { id: "carpenter", outfit: "collared_shirt", outfitColor: "#9a7449", outfitSecondary: "#5d4027", outfitAccent: "#d8c39a", hair: "dome_short", hairColor: "#3b2a1e", facialHair: "mustache_chevron", facialHairColor: "#3b2a1e", heightMeters: 1.76 },
  lacy: { id: "lacy", outfit: "collared_shirt", outfitColor: "#6f7d3c", outfitSecondary: "#4a5426", outfitAccent: "#c9a86a", hair: "swept_tuft", hairColor: "#b3542a", heightMeters: 1.72 },
  lacy_old: { id: "lacy_old", outfit: "collared_shirt", outfitColor: "#6a6f48", outfitSecondary: "#43462c", outfitAccent: "#c9a86a", hat: "wide_brim_hat", hatColor: "#6e5232", facialHair: "beard_full", facialHairColor: "#9c8f80", heightMeters: 1.72 },
  guard_a: { id: "guard_a", outfit: "armor_tunic", outfitColor: "#7b828c", outfitSecondary: "#8a2a2a", outfitAccent: "#d6b45a", hat: "tudor_bonnet", hatColor: "#3c3f46", facialHair: "mustache_chevron", facialHairColor: "#2e221a", heightMeters: 1.8 },
  guard_b: { id: "guard_b", outfit: "armor_tunic", outfitColor: "#6f7680", outfitSecondary: "#2a4a7a", outfitAccent: "#d6b45a", hair: "dome_short", hairColor: "#1f1a16", heightMeters: 1.76 },
  king: { id: "king", outfit: "doublet", outfitColor: "#2f4f93", outfitSecondary: "#e0c060", outfitAccent: "#f2d77a", hat: "crown", hatColor: "#e3b440", hair: "parted", hairColor: "#7a4a26", ruff: true, heightMeters: 1.32 },
  judge: { id: "judge", outfit: "patterned_robe", outfitColor: "#8d1f28", outfitSecondary: "#5a1219", outfitAccent: "#f0ece0", hat: "tudor_bonnet", hatColor: "#18171c", eyewear: "round_glasses", facialHair: "mustache_handlebar", facialHairColor: "#bdb8ae", ruff: true, heightMeters: 1.76 },
  courtier: { id: "courtier", outfit: "doublet", outfitColor: "#5a2d5e", outfitSecondary: "#2a1a2e", outfitAccent: "#e0c060", hat: "tudor_bonnet", hatColor: "#2a1a2e", ruff: true, heightMeters: 1.74 },
  town_a: { id: "town_a", outfit: "collared_shirt", outfitColor: "#7a3b2e", outfitSecondary: "#4c241c", hair: "bun", hairColor: "#5a3a22", heightMeters: 1.64 },
  town_b: { id: "town_b", outfit: "suit_waistcoat", outfitColor: "#3d4f6a", outfitSecondary: "#6b5236", hat: "wide_brim_hat", hatColor: "#4a3a28", facialHair: "mustache_bushy", facialHairColor: "#4a3020", heightMeters: 1.78 },
  town_c: { id: "town_c", outfit: "patterned_robe", outfitColor: "#4f6b4a", outfitSecondary: "#314530", outfitAccent: "#d8b866", hair: "bun", hairColor: "#c9a26a", heightMeters: 1.62 },
  town_d: { id: "town_d", outfit: "collared_shirt", outfitColor: "#5c6f84", outfitSecondary: "#38475a", hair: "swept_tuft", hairColor: "#2a2420", heightMeters: 1.74 },
};

export interface Beat {
  f: number;
  expr?: ExpressionName;
  tilt?: number;
  lean?: number;
}

export interface Placement {
  who: CastId;
  pos: V3;
  /** Optional walk/run target reached at the end of the shot. */
  to?: V3;
  pose: PoseName;
  upper?: PoseName;
  prop?: HeldPropKind;
  expr: ExpressionName;
  beats?: Beat[];
  facing?: -1 | 0 | 1;
  lookX?: number;
  lookY?: number;
  gesture?: -1 | 1;
  anchor?: "feet" | "seat";
  /** walk cycles per second (walk_stride) */
  cadence?: number;
  tilt?: number;
  lean?: number;
}

const PLAT = 1.4;
const MORTON_PLAT: V3 = [-0.95, PLAT, -3.6];
const KING_SEAT: V3 = [0, 0.45 + 0.55, -5.25];

export const CAST: Record<number, Placement[]> = {
  1: [
    { who: "morton", pos: MORTON_PLAT, pose: "hand_on_hip", expr: "warm_smile", facing: 1, lookX: 0.3, gesture: -1, tilt: -6, lean: -4 },
    { who: "town_a", pos: [-2.4, 0, 1.2], pose: "idle_relaxed", expr: "skeptical_smirk", facing: 1, lookY: -0.4 },
    { who: "town_b", pos: [2.3, 0, 0.6], pose: "hand_on_hip", expr: "deadpan_half_lid", facing: -1, gesture: 1 },
    { who: "town_c", pos: [-3.2, 0, -0.2], pose: "idle_relaxed", expr: "warm_smile", facing: 1 },
  ],
  2: [{ who: "morton", pos: MORTON_PLAT, pose: "point_or_present", expr: "starry_excited_grin", facing: 1, gesture: 1, lookX: 0.5, lookY: -0.4, tilt: 8, beats: [{ f: 94, expr: "happy_mustache_laugh", tilt: -10 }] }],
  3: [{ who: "morton", pos: MORTON_PLAT, pose: "idle_relaxed", expr: "happy_mustache_laugh", facing: 0, lookX: 0.3, beats: [{ f: 112, expr: "worried_grimace", tilt: 14, lean: -6 }, { f: 130, expr: "surprised_wide", tilt: -12 }] }],
  4: [
    { who: "provost", pos: [-1.5, 0, 0.3], pose: "two_hand_hold_prop", prop: "scroll", expr: "warm_smile", facing: -1, lookX: -0.5, beats: [{ f: 207, expr: "starry_excited_grin", tilt: 12, lean: 4 }] },
    { who: "carpenter", pos: [-2.9, 0, -0.6], pose: "two_hand_hold_prop", prop: "rod", expr: "deadpan_half_lid", facing: 1, lookX: 0.5, beats: [{ f: 226, expr: "skeptical_smirk", tilt: -10 }] },
  ],
  5: [],
  6: [],
  7: [
    { who: "provost", pos: [0.95, PLAT, -3.4], pose: "point_or_present", expr: "starry_excited_grin", facing: -1, gesture: -1, lookX: -0.4, beats: [{ f: 396, expr: "happy_mustache_laugh", tilt: -14, lean: -5 }] },
  ],
  8: [
    { who: "guard_a", pos: [-0.9, 1.2, 0.7], pose: "hand_on_hip", expr: "deadpan_half_lid", facing: 1, gesture: -1 },
    { who: "lacy", pos: [0.6, 1.2, 0.7], pose: "idle_relaxed", expr: "worried_grimace", facing: -1 },
  ],
  9: [
    { who: "guard_a", pos: [-0.9, 1.2, 0.7], pose: "hand_on_hip", expr: "deadpan_half_lid", facing: 1, gesture: -1, beats: [{ f: 520, expr: "surprised_wide", tilt: 14 }] },
    { who: "lacy", pos: [0.45, 1.2, 0.55], pose: "idle_relaxed", expr: "worried_grimace", facing: -1, lean: 6, beats: [{ f: 500, expr: "surprised_wide", lean: -14, tilt: -16 }, { f: 526, expr: "starry_excited_grin", lean: 10, tilt: 10 }] },
  ],
  10: [
    { who: "lacy", pos: [0.4, 0, 6.9], to: [0.0, 0, 11.0], pose: "walk_stride", expr: "starry_excited_grin", facing: 1, cadence: 2.6, lean: 10 },
    { who: "guard_a", pos: [0.8, 0, 3.6], to: [0.6, 0, 5.4], pose: "walk_stride", expr: "angry_furrow", facing: 1, cadence: 2.2, lean: 8 },
  ],
  11: [
    { who: "lacy", pos: [0.3, 0, 11.3], pose: "hand_on_hip", expr: "happy_mustache_laugh", facing: 1, gesture: 1, tilt: 12, beats: [{ f: 640, expr: "starry_excited_grin", tilt: -12 }] },
    { who: "guard_a", pos: [-1.3, 0, 7.1], pose: "point_or_present", expr: "angry_furrow", facing: 1, gesture: 1, lean: 6 },
    { who: "guard_b", pos: [-2.4, 0, 6.6], pose: "hand_on_hip", expr: "angry_furrow", facing: 1, gesture: -1 },
  ],
  12: [{ who: "lacy_old", pos: [-5.6, 0, 19.4], to: [-3.6, 0, 16.6], pose: "walk_stride", upper: "two_hand_hold_prop", prop: "rod", expr: "warm_smile", facing: -1, cadence: 1.2, lean: 3 }],
  13: [
    { who: "guard_a", pos: [-0.9, 1.2, 0.7], pose: "two_hand_hold_prop", prop: "rod", expr: "deadpan_half_lid", facing: 1, lookX: 0.4, beats: [{ f: 741, expr: "deadpan_half_lid", tilt: -12 }] },
    { who: "guard_b", pos: [-1.9, 1.2, 0.2], pose: "hand_on_hip", expr: "deadpan_half_lid", facing: 1, gesture: -1 },
  ],
  14: [
    { who: "king", pos: KING_SEAT, pose: "sitting_bent_knees", expr: "deadpan_half_lid", anchor: "seat", facing: 0 },
    { who: "morton", pos: [1.25, 0.45, -5.0], pose: "hand_on_hip", expr: "happy_mustache_laugh", facing: -1, gesture: 1, tilt: -8 },
    { who: "courtier", pos: [-3.0, 0, -2.6], pose: "idle_relaxed", expr: "worried_grimace", facing: 1 },
    { who: "guard_b", pos: [3.4, 0, -3.4], pose: "two_hand_hold_prop", prop: "rod", expr: "deadpan_half_lid", facing: -1 },
  ],
  15: [
    { who: "king", pos: KING_SEAT, pose: "sitting_bent_knees", expr: "deadpan_half_lid", anchor: "seat", facing: 1, lookX: 0.6, beats: [{ f: 856, expr: "worried_grimace", tilt: 10 }] },
    { who: "morton", pos: [1.25, 0.45, -5.0], pose: "point_or_present", expr: "starry_excited_grin", facing: -1, gesture: 1, tilt: -10, beats: [{ f: 849, expr: "happy_mustache_laugh", tilt: 12, lean: -6 }] },
  ],
  16: [],
  17: [
    { who: "guard_a", pos: [0.5, 0, 1.9], pose: "two_hand_hold_prop", prop: "lantern_mini", expr: "worried_grimace", facing: 1, lookY: 0.6, lookX: 0.4 },
    { who: "guard_b", pos: [3.2, 0, 1.6], pose: "two_hand_hold_prop", prop: "lantern_mini", expr: "surprised_wide", facing: -1, lookY: 0.6, beats: [{ f: 982, expr: "surprised_wide", tilt: 14 }] },
  ],
  18: [],
  19: [
    { who: "guard_a", pos: [1.0, 0, 1.7], pose: "two_hand_hold_prop", prop: "lantern_mini", expr: "worried_grimace", facing: 1, lookY: 0.5, lookX: 0.3, beats: [{ f: 1069, expr: "skeptical_smirk", tilt: 10 }, { f: 1097, expr: "skeptical_smirk", tilt: -10 }, { f: 1129, expr: "surprised_wide", tilt: 16, lean: -8 }] },
    { who: "guard_b", pos: [3.2, 0, 1.6], pose: "two_hand_hold_prop", prop: "lantern_mini", expr: "worried_grimace", facing: -1, lookY: 0.4 },
  ],
  20: [{ who: "morton", pos: [-2.6, 0, -2.35], pose: "idle_relaxed", expr: "skeptical_smirk", facing: 1, lookX: 0.7, tilt: 14, beats: [{ f: 1178, expr: "skeptical_smirk", tilt: -10 }, { f: 1198, expr: "deadpan_half_lid", tilt: 8 }] }],
  21: [
    { who: "judge", pos: [3.95, 0, -1.25], pose: "point_or_present", expr: "angry_furrow", facing: -1, gesture: -1, beats: [{ f: 1254, expr: "angry_furrow", tilt: -12, lean: 5 }, { f: 1288, expr: "angry_furrow", tilt: 14, lean: 8 }] },
    { who: "morton", pos: [1.3, 0, -0.5], pose: "idle_relaxed", expr: "worried_grimace", facing: 1, lookX: 0.6, beats: [{ f: 1290, expr: "surprised_wide", tilt: -14, lean: -8 }] },
    { who: "guard_a", pos: [0.3, 0, -1.6], pose: "two_hand_hold_prop", prop: "rod", expr: "deadpan_half_lid", facing: 1 },
  ],
  22: [{ who: "king", pos: KING_SEAT, pose: "sitting_bent_knees", upper: "point_or_present", expr: "skeptical_smirk", anchor: "seat", facing: 1, gesture: 1, beats: [{ f: 1337, expr: "starry_excited_grin", tilt: 14, lean: 6 }, { f: 1362, expr: "happy_mustache_laugh", tilt: -12 }] }],
  23: [
    { who: "town_a", pos: [-3.6, 0, 0.4], pose: "idle_relaxed", expr: "worried_grimace", facing: 1, lookY: -0.6, beats: [{ f: 1399, expr: "surprised_wide", tilt: 14, lean: -8 }] },
    { who: "town_b", pos: [2.2, 0, 0.2], pose: "hand_on_hip", expr: "deadpan_half_lid", facing: -1, lookY: -0.6, beats: [{ f: 1400, expr: "surprised_wide", tilt: -12 }] },
    { who: "town_d", pos: [-3.3, 0, -0.6], pose: "idle_relaxed", expr: "worried_grimace", facing: 1, lookY: -0.5, beats: [{ f: 1401, expr: "surprised_wide", tilt: 12 }] },
  ],
  24: [
    { who: "town_a", pos: [-1.6, 0, 2.6], pose: "idle_relaxed", expr: "worried_grimace", facing: 1 },
    { who: "town_b", pos: [1.8, 0, 3.4], pose: "hand_on_hip", expr: "deadpan_half_lid", facing: -1 },
    { who: "town_c", pos: [-0.6, 0, 6.2], pose: "walk_stride", to: [-0.4, 0, 7.6], expr: "warm_smile", facing: 1, cadence: 1.1 },
    { who: "town_d", pos: [2.6, 0, 8.6], pose: "idle_relaxed", expr: "deadpan_half_lid", facing: -1 },
  ],
  25: [],
  26: [{ who: "carpenter", pos: [-2.75, 0, 5.25], pose: "two_hand_hold_prop", prop: "spoon", expr: "deadpan_half_lid", facing: 0, lookY: 0.7, beats: [{ f: 1606, tilt: 8, lean: 4 }, { f: 1616, tilt: -6, lean: 5 }, { f: 1626, tilt: 7, lean: 4 }] }],
  27: [],
  28: [{ who: "carpenter", pos: [-2.75, 0, 5.25], pose: "hand_on_hip", expr: "starry_excited_grin", facing: 1, gesture: -1, lookY: 0.5, beats: [{ f: 1742, expr: "happy_mustache_laugh", tilt: 14 }, { f: 1759, expr: "starry_excited_grin", tilt: -14, lean: 6 }] }],
  29: [{ who: "provost", pos: [2.0, 0, -2.7], pose: "point_or_present", expr: "skeptical_smirk", facing: 1, gesture: 1, lookY: 0.5, beats: [{ f: 1809, expr: "starry_excited_grin", tilt: 12 }] }],
  30: [
    { who: "provost", pos: [2.35, 0, -0.75], pose: "point_or_present", expr: "starry_excited_grin", facing: 1, gesture: 1, lookY: 0.4, beats: [{ f: 1873, expr: "skeptical_smirk", tilt: -10 }] },
    { who: "morton", pos: [1.0, 0, 0.1], pose: "hand_on_hip", expr: "deadpan_half_lid", facing: 1, lookX: 0.5, gesture: -1, beats: [{ f: 1903, expr: "worried_grimace", tilt: 12, lean: -5 }] },
  ],
  31: [{ who: "morton", pos: MORTON_PLAT, pose: "hand_on_hip", expr: "deadpan_half_lid", facing: 1, gesture: -1, lookX: 0.6, beats: [{ f: 1969, expr: "skeptical_smirk", tilt: -10 }] }],
  32: [
    { who: "morton", pos: MORTON_PLAT, pose: "point_or_present", expr: "deadpan_half_lid", facing: 1, gesture: 1, beats: [{ f: 2010, expr: "happy_mustache_laugh", tilt: 12, lean: -5 }, { f: 2040, expr: "starry_excited_grin", tilt: -8 }] },
    { who: "town_a", pos: [-2.4, 0, 1.2], pose: "idle_relaxed", expr: "skeptical_smirk", facing: 1 },
    { who: "town_b", pos: [2.3, 0, 0.6], pose: "hand_on_hip", expr: "deadpan_half_lid", facing: -1, gesture: 1 },
    { who: "town_c", pos: [-3.2, 0, -0.2], pose: "idle_relaxed", expr: "warm_smile", facing: 1 },
  ],
};

export function findShot(frame: number): DirectorShot {
  return SHOTS.find((s) => frame >= s.a && frame < s.b) ?? SHOTS[SHOTS.length - 1];
}
