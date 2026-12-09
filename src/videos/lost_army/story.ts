// Shot plan for "The Army That Vanished in the Desert" (50 s / 1,500 frames @ 30 fps, 720x1280).
// Every cut lands 0-3 frames before its word (voice words.json, atempo 1.03 -> exactly 50.0 s).
import { WordTiming } from "../../characters/types";
import { DirectorShot, V3 } from "../../scenes/cameraDirector";
import { LightPresetName, WorldKind } from "./world";
import RAW_WORDS from "./words.json";

export const FPS = 30;
export const WIDTH = 720;
export const HEIGHT = 1280;
export const DURATION_S = 50;
export const TOTAL_FRAMES = 1500;

export const WORDS: WordTiming[] = (RAW_WORDS as Array<{ w: string; s: number; e: number }>).map((w) => ({
  ...w,
  stress: /[!?.,]$/.test(w.w) || w.w.length >= 7,
}));

/** Frame of the first word matching `text` (optionally the n-th match). */
export function wordFrame(text: string, nth = 0): number {
  const hits = WORDS.filter((w) => w.w.toLowerCase().replace(/[^a-z']/g, "") === text.toLowerCase());
  const w = hits[Math.min(nth, hits.length - 1)];
  return w ? Math.round(w.s * FPS) : 0;
}

/** Words spoken within a frame range: used to lip-sync a character to the narrator's line. */
export function wordsBetween(a: number, b: number): WordTiming[] {
  return WORDS.filter((w) => w.s * FPS >= a && w.s * FPS < b);
}

// ---------------------------------------------------------------------------------------------
// Marching column geometry (shared by world placement and camera keys)
// ---------------------------------------------------------------------------------------------
export const MARCH = {
  dir: [0.6, 0, -0.8] as V3,
  perp: [0.8, 0, 0.6] as V3,
  speed: 1.3,
  ranks: 26,
  files: 3,
  spacing: 1.5,
  head: [19.5, 0, -24] as V3,
};

export function marchPos(rank: number, file: number, frame: number): V3 {
  const t = frame / FPS;
  const k = MARCH.speed * t - rank * MARCH.spacing;
  const off = (file - 1) * 0.95;
  return [
    MARCH.head[0] + MARCH.dir[0] * k + MARCH.perp[0] * off,
    0,
    MARCH.head[2] + MARCH.dir[2] * k + MARCH.perp[2] * off,
  ];
}

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** Hero soldier marches at the tail, near file. */
export const HERO_RANK = 24;
export const HERO_FILE = 2;
const heroAt = (f: number) => marchPos(HERO_RANK, HERO_FILE, f);

// ---------------------------------------------------------------------------------------------
// Shots
// ---------------------------------------------------------------------------------------------
export interface StoryShot extends DirectorShot {
  world: WorldKind;
  light: LightPresetName;
}

export const SHOTS: StoryShot[] = [
  // HOOK: "Fifty thousand soldiers marched into the desert."
  { id: 1, a: 0, b: 66, scene: "march_day", world: "march", light: "day", angleType: "wide_establish",
    posFrom: [-9.5, 6.2, 15], posTo: [-8.4, 5.4, 13.2], lookFrom: [4, 0.4, -10], lookTo: [4.5, 0.6, -10],
    fov: 40, dutchDeg: 0, bokehStrength: 0, focusPoint: [-1, 1, 3], label: "hook_column_wide" },
  // "Not one marched out."
  { id: 2, a: 66, b: 129, scene: "march_day", world: "march", light: "day", angleType: "low_dutch",
    posFrom: [-3.4, 0.55, 6.6], posTo: [-3.0, 0.6, 5.7], lookFrom: [2.5, 1.5, -5], lookTo: [3.0, 1.6, -5.5],
    fov: 38, dutchDeg: 5.5, bokehStrength: 9, focusPoint: [-0.4, 1.2, 2.4], label: "column_walks_away_low" },
  // "Egypt, five twenty-four B.C."
  { id: 3, a: 129, b: 187, scene: "camp_day", world: "camp", light: "day", angleType: "wide_establish",
    posFrom: [-1.6, 3.4, 10.5], posTo: [-1.1, 3.0, 9.2], lookFrom: [1.0, 2.6, -12], lookTo: [1.0, 2.4, -12],
    fov: 44, dutchDeg: 0, bokehStrength: 0, label: "egypt_camp_wide" },
  // "King Cambyses of Persia"
  { id: 4, a: 187, b: 239, scene: "camp_day", world: "camp", light: "day", angleType: "closeup_reaction",
    posFrom: [-0.05, 1.62, 3.0], posTo: [-0.15, 1.6, 2.55], lookFrom: [-0.4, 1.62, 0.4], lookTo: [-0.4, 1.62, 0.4],
    fov: 36, dutchDeg: -2.5, bokehStrength: 13, focusPoint: [-0.4, 1.6, 0.4], label: "cambyses_cu" },
  // "orders his army to burn"
  { id: 5, a: 239, b: 286, scene: "camp_day", world: "camp", light: "day", angleType: "two_shot",
    posFrom: [0.3, 1.3, 5.7], posTo: [0.18, 1.32, 5.0], lookFrom: [0.12, 1.25, 0.5], lookTo: [0.1, 1.27, 0.5],
    fov: 40, dutchDeg: 3.5, shakeFrames: [271], bokehStrength: 10, focusPoint: [0.1, 1.3, 0.5], label: "orders_burn_two_shot" },
  // "the Oracle of Amun at Siwa."
  { id: 6, a: 286, b: 337, scene: "oracle_day", world: "oracle", light: "day", angleType: "wide_establish",
    posFrom: [2.8, 1.9, 13.5], posTo: [2.2, 1.85, 11.8], lookFrom: [0, 3.6, -8], lookTo: [0, 3.5, -8],
    fov: 42, dutchDeg: 0, bokehStrength: 0, label: "siwa_oracle_wide" },
  // "Seven days across the sand."
  { id: 7, a: 337, b: 392, scene: "march_day", world: "march", light: "day", angleType: "medium_action",
    posFrom: add(heroAt(337), [1.4, 1.25, 3.1]), posTo: add(heroAt(392), [1.25, 1.22, 2.7]),
    lookFrom: add(heroAt(337), [0.2, 1.15, 0]), lookTo: add(heroAt(392), [0.25, 1.15, 0]),
    fov: 38, dutchDeg: -2.5, bokehStrength: 11, focusPoint: add(heroAt(364), [0, 1.3, 0]), label: "hero_march_tracking" },
  // "They reach an oasis. They sit down for lunch."
  { id: 8, a: 392, b: 470, scene: "oasis", world: "oasis", light: "day", angleType: "foreground_ots",
    posFrom: [3.4, 1.35, 4.6], posTo: [2.9, 1.3, 4.0], lookFrom: [0.0, 0.95, -0.6], lookTo: [0.05, 0.95, -0.6],
    fov: 40, dutchDeg: 2.5, bokehStrength: 10, focusPoint: [0.1, 1.0, 0.0], label: "oasis_lunch_ots" },
  // "Then the south wind rises..."
  { id: 9, a: 470, b: 529, scene: "oasis", world: "oasis", light: "day", angleType: "closeup_reaction",
    posFrom: [-0.2, 0.95, 2.45], posTo: [-0.3, 0.98, 2.05], lookFrom: [-0.55, 1.4, -1.0], lookTo: [-0.55, 1.42, -1.0],
    fov: 38, dutchDeg: 3, bokehStrength: 12, focusPoint: [-0.55, 1.1, 0.2], label: "wind_rises_cu" },
  // "and buries every last man."
  { id: 10, a: 529, b: 588, scene: "oasis", world: "oasis", light: "day", angleType: "wide_establish",
    posFrom: [1.6, 2.5, 7.6], posTo: [1.3, 2.3, 6.8], lookFrom: [0, 0.9, -3], lookTo: [0, 0.8, -3],
    fov: 44, dutchDeg: -4, shakeFrames: [536, 556], shakeAmp: 0.08, bokehStrength: 4, focusPoint: [0, 0.8, 0], label: "storm_buries_wide" },
  // "Luckily, the oracle was fine."
  { id: 11, a: 588, b: 646, scene: "oracle_day", world: "oracle", light: "day", angleType: "two_shot",
    posFrom: [1.3, 1.35, 3.4], posTo: [1.05, 1.35, 2.9], lookFrom: [0.0, 1.6, -1.6], lookTo: [0.0, 1.62, -1.6],
    fov: 38, dutchDeg: -2, bokehStrength: 10, focusPoint: [0.0, 1.4, -1.0], label: "oracle_fine_priests" },
  // "Unluckily, it was the only thing that was."
  { id: 12, a: 646, b: 720, scene: "buried", world: "buried", light: "dusty", angleType: "low_dutch",
    posFrom: [2.2, 1.05, 3.7], posTo: [1.9, 0.98, 3.1], lookFrom: [-0.3, 0.25, -2.5], lookTo: [-0.3, 0.22, -2.5],
    fov: 40, dutchDeg: 6.5, bokehStrength: 11, focusPoint: [0.35, 0.1, 0.9], label: "buried_helmet_low" },
  // "But experts say sandstorms don't kill armies."
  { id: 13, a: 720, b: 802, scene: "dig", world: "dig", light: "day", angleType: "medium_action",
    posFrom: [0.8, 1.42, 4.5], posTo: [0.62, 1.4, 3.9], lookFrom: [0.12, 1.28, 0.6], lookTo: [0.1, 1.28, 0.6],
    fov: 38, dutchDeg: -2.5, bokehStrength: 10, focusPoint: [0.3, 1.4, 1.0], label: "expert_skeptic_ms" },
  // "Egyptologist Olaf Kaper found a rebel's name,"
  { id: 14, a: 802, b: 892, scene: "dig", world: "dig", light: "day", angleType: "foreground_ots",
    posFrom: [1.1, 1.35, 2.65], posTo: [1.02, 1.3, 2.2], lookFrom: [0.8, 1.0, -0.6], lookTo: [0.8, 1.02, -0.6],
    fov: 40, dutchDeg: 3, bokehStrength: 9, focusPoint: [0.85, 0.6, 0.0], label: "cartouche_block_ots" },
  // "Petubastis, carved in a desert temple."
  { id: 15, a: 892, b: 966, scene: "rebel", world: "rebel", light: "bluehour", angleType: "closeup_reaction",
    posFrom: [0.05, 1.5, 2.75], posTo: [0.12, 1.5, 2.25], lookFrom: [0.5, 1.6, -0.6], lookTo: [0.55, 1.62, -0.6],
    fov: 36, dutchDeg: -3.5, bokehStrength: 12, focusPoint: [0.3, 1.5, -0.6], label: "petubastis_cu" },
  // "His theory: rebels ambushed the army,"
  { id: 16, a: 966, b: 1043, scene: "ambush", world: "ambush", light: "day", angleType: "medium_action",
    posFrom: [-1.6, 1.35, 4.6], posTo: [-1.35, 1.32, 4.0], lookFrom: [1.0, 1.05, -2.0], lookTo: [1.05, 1.08, -2.0],
    fov: 42, dutchDeg: 4, shakeFrames: [1003], shakeAmp: 0.07, bokehStrength: 6, focusPoint: [0.2, 1.2, -0.4], label: "rebel_ambush" },
  // "and a later king blamed the weather. Like showing up late and blaming traffic."
  { id: 17, a: 1043, b: 1144, scene: "palace", world: "palace", light: "day", angleType: "two_shot",
    posFrom: [0.25, 1.6, 5.6], posTo: [0.1, 1.7, 4.6], lookFrom: [0.0, 2.1, -0.6], lookTo: [0.0, 2.12, -0.6],
    fov: 42, dutchDeg: -2, bokehStrength: 8, focusPoint: [0.0, 1.6, -0.3], label: "darius_blames_weather" },
  // "Treasure hunters still comb the dunes."
  { id: 18, a: 1144, b: 1210, scene: "hunt", world: "hunt", light: "day", angleType: "wide_establish",
    posFrom: [2.0, 2.7, 8.2], posTo: [1.6, 2.4, 7.0], lookFrom: [-0.6, 0.9, -1.8], lookTo: [-0.5, 0.9, -1.8],
    fov: 42, dutchDeg: 0, bokehStrength: 3, focusPoint: [0, 1, -0.5], label: "treasure_hunters_wide" },
  // "Bones, arrowheads, nothing proven."
  { id: 19, a: 1210, b: 1277, scene: "hunt", world: "hunt", light: "day", angleType: "low_dutch",
    posFrom: [0.25, 0.98, 3.1], posTo: [0.15, 0.95, 2.7], lookFrom: [0.1, 0.78, -0.8], lookTo: [0.1, 0.8, -0.8],
    fov: 44, dutchDeg: -6, bokehStrength: 10, focusPoint: [0.1, 0.1, 0.9], label: "bones_arrowheads_low" },
  // "And the oracle? Two centuries later,"
  { id: 20, a: 1277, b: 1358, scene: "oracle_golden", world: "oracle", light: "golden", angleType: "wide_establish",
    posFrom: [-3.2, 2.2, 12.5], posTo: [-2.5, 2.0, 10.8], lookFrom: [0, 3.0, -8], lookTo: [0, 2.9, -8],
    fov: 40, dutchDeg: 0, bokehStrength: 0, label: "oracle_golden_wide" },
  // "it called Alexander the Great the son of a god."
  { id: 21, a: 1358, b: 1427, scene: "oracle_golden", world: "oracle", light: "golden", angleType: "two_shot",
    posFrom: [-0.05, 1.35, 4.4], posTo: [-0.15, 1.35, 3.8], lookFrom: [-0.12, 1.35, -0.9], lookTo: [-0.15, 1.37, -0.9],
    fov: 40, dutchDeg: 2.5, bokehStrength: 10, focusPoint: [-0.1, 1.4, -0.8], label: "son_of_god_two_shot" },
  // "Then Alexander conquered Persia."
  { id: 22, a: 1427, b: 1500, scene: "oracle_golden", world: "oracle", light: "golden", angleType: "low_dutch",
    posFrom: [-0.15, 0.7, 2.6], posTo: [-0.3, 0.78, 2.1], lookFrom: [-0.7, 1.55, -0.6], lookTo: [-0.7, 1.6, -0.6],
    fov: 38, dutchDeg: 6, shakeFrames: [1474], shakeAmp: 0.06, bokehStrength: 11, focusPoint: [-0.7, 1.4, -0.6], label: "conquered_persia_low" },
];

/** White flash after the hook, and on the jump to the present day. */
export const FLASH_FRAMES = [129, 720];

export const SFX_EVENTS: Record<string, number> = {
  WIND_DESERT_OPEN: 0,
  MARCH_FOOTSTEPS: 4,
  FLASH_WHOOSH: 129,
  CROWN_CLINK: 190,
  ORDER_BURN_IMPACT: 271,
  TEMPLE_CHIME: 288,
  MARCH_FOOTSTEPS_2: 337,
  WATER_SPLASH: 394,
  BREAD_CRUNCH: 452,
  WIND_RISE: 472,
  SANDSTORM_ROAR: 529,
  BURY_IMPACT: 536,
  LUCKILY_DING: 590,
  UNLUCKILY_THUD: 648,
  FLASH_WHOOSH_2: 720,
  BRUSH_SCRAPE: 842,
  REVEAL_CHIME: 894,
  TORCH_CRACKLE: 900,
  AMBUSH_HIT: 1003,
  CLOUD_POOF: 1071,
  CAR_HORN_TRAFFIC: 1132,
  DETECTOR_BEEP: 1170,
  BONE_CLINK: 1212,
  SHRUG_BOING: 1253,
  ORACLE_CHIME: 1279,
  CHOIR_GOD: 1397,
  CROWN_IMPACT: 1474,
};

export const VALIDATE_SHOTS = SHOTS;
