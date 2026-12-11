// "The Woman Who Fell From the Sky" — 50 s (1,500 f @ 30 fps), 22 shots timed to voice/words.json.
// Every visual reaction lands 0–3 frames before its word.
import { DirectorShot } from "../../scenes/cameraDirector";

export const FPS = 30;
export const WIDTH = 720;
export const HEIGHT = 1280;
export const DURATION_S = 50;
export const TOTAL_FRAMES = 1500;

/** Bomb / break-up frame ("bomb" @ 13.91 s = f417). */
export const BOOM_FRAME = 415;
/** Cabin section hits the snowy forest ("crashed" @ 19.60 s = f588). */
export const IMPACT_FRAME = 586;
/** Egg smashes ("breaks" @ 34.66 s = f1040). */
export const EGG_BREAK_FRAME = 1037;

export const SHOTS: DirectorShot[] = [
  // HOOK — falling (0–5.7 s)
  { id: 1, a: 0, b: 75, scene: "sky", angleType: "low_dutch", posFrom: [0.12, 0.72, 4.0], posTo: [0.26, 0.86, 3.3], lookFrom: [0.5, 1.05, 1.1], lookTo: [0.55, 1.1, 1.1], fov: 40, dutchDeg: 6, handheldAmp: 0.02, bokehStrength: 9, focusPoint: [0.62, 1.15, 1.1], label: "fall_cu_hook" },
  { id: 2, a: 75, b: 172, scene: "sky", angleType: "wide_establish", posFrom: [16, -4, 22], posTo: [12.5, -3.2, 17], lookFrom: [0, -1, 0], lookTo: [0, -1.5, 0], fov: 32, dutchDeg: -3, handheldAmp: 0.05, bokehStrength: 0, label: "fall_wide_33000ft" },
  { id: 3, a: 172, b: 220, scene: "hospital", angleType: "closeup_reaction", posFrom: [0.32, 1.42, 2.15], posTo: [0.2, 1.42, 1.8], lookFrom: [0, 1.36, 0.28], lookTo: [0, 1.37, 0.28], fov: 34, dutchDeg: 2, bokehStrength: 13, focusPoint: [0, 1.36, 0.28], label: "and_lived_cu" },
  // SETTING — the mix-up (7.3–12 s)
  { id: 4, a: 220, b: 290, scene: "cabin", angleType: "medium_action", posFrom: [0.22, 1.46, 0.95], posTo: [0.1, 1.42, 0.35], lookFrom: [0, 1.22, -1.8], lookTo: [0, 1.24, -1.8], fov: 40, dutchDeg: -2, bokehStrength: 10, focusPoint: [0, 1.3, -1.8], label: "cabin_vesna_aisle" },
  { id: 5, a: 290, b: 360, scene: "cabin", angleType: "two_shot", posFrom: [0.1, 1.4, -0.7], posTo: [0.04, 1.38, -0.25], lookFrom: [0.02, 1.24, 2.3], lookTo: [0.02, 1.26, 2.3], fov: 40, dutchDeg: 3, bokehStrength: 9, focusPoint: [0, 1.3, 2.28], label: "two_vesnas_galley" },
  // ACTION — the bomb (12–15.5 s)
  { id: 6, a: 360, b: 414, scene: "sky", angleType: "wide_establish", posFrom: [33, 8, -7], posTo: [29.5, 7, -3.5], lookFrom: [0, 0.4, -0.5], lookTo: [0, 0.3, -1], fov: 38, dutchDeg: -2, handheldAmp: 0.04, bokehStrength: 0, label: "dc9_cruise" },
  { id: 7, a: 414, b: 466, scene: "sky", angleType: "medium_action", posFrom: [22, 3, -17], posTo: [24, 4, -15], lookFrom: [0, -0.4, -3.5], lookTo: [0, -1.2, -3], fov: 44, dutchDeg: 5, shakeFrames: [415, 424], shakeAmp: 0.35, bokehStrength: 0, label: "bomb_breakup" },
  { id: 8, a: 466, b: 528, scene: "sky", angleType: "closeup_reaction", posFrom: [0.8, 1.26, 3.0], posTo: [0.72, 1.26, 2.45], lookFrom: [0.62, 1.15, 1.1], lookTo: [0.62, 1.16, 1.1], fov: 34, dutchDeg: -4, handheldAmp: 0.02, bokehStrength: 13, focusPoint: [0.62, 1.15, 1.1], label: "inside_chunk_cu" },
  { id: 9, a: 528, b: 575, scene: "sky", angleType: "foreground_ots", posFrom: [-0.5, 1.2, 3.1], posTo: [-0.4, 1.22, 2.75], lookFrom: [0.5, 0.95, 1.1], lookTo: [0.55, 0.98, 1.1], fov: 38, dutchDeg: 4, handheldAmp: 0.02, bokehStrength: 12, focusPoint: [0.62, 1.1, 1.1], label: "pinned_by_cart" },
  // SNAP — the forest (19–26 s)
  { id: 10, a: 575, b: 678, scene: "forest", angleType: "low_dutch", posFrom: [5.4, 1.0, 9.2], posTo: [6.6, 2.7, 11.4], lookFrom: [0.3, 2.4, -1.5], lookTo: [0, 1.7, -3.5], fov: 46, dutchDeg: 5, shakeFrames: [586], shakeAmp: 0.16, bokehStrength: 0, label: "crash_into_forest" },
  { id: 11, a: 678, b: 778, scene: "forest", angleType: "medium_action", posFrom: [3.1, 1.5, 7.2], posTo: [2.6, 1.42, 6.2], lookFrom: [2.6, 1.05, 0.9], lookTo: [1.35, 1.0, 0.8], fov: 40, dutchDeg: -2, bokehStrength: 8, focusPoint: [1.9, 1.2, 1.6], label: "medic_finds_her" },
  // DEADPAN DOUBLE — hospital (26–31.7 s)
  { id: 12, a: 778, b: 836, scene: "hospital", angleType: "medium_action", posFrom: [1.1, 1.35, 3.45], posTo: [0.85, 1.3, 3.0], lookFrom: [-0.05, 1.05, 0.2], lookTo: [-0.05, 1.08, 0.22], fov: 38, dutchDeg: -2, bokehStrength: 9, focusPoint: [0, 1.3, 0.28], label: "luckily_no_memory" },
  { id: 13, a: 836, b: 895, scene: "hospital", angleType: "closeup_reaction", posFrom: [-0.36, 1.4, 1.95], posTo: [-0.26, 1.4, 1.68], lookFrom: [0, 1.36, 0.28], lookTo: [0, 1.37, 0.28], fov: 34, dutchDeg: -3, shakeFrames: [869], shakeAmp: 0.035, bokehStrength: 13, focusPoint: [0, 1.36, 0.28], label: "unluckily_skull" },
  { id: 14, a: 895, b: 950, scene: "hospital", angleType: "low_dutch", posFrom: [0.95, 0.58, 2.35], posTo: [0.78, 0.66, 1.98], lookFrom: [0.05, 0.86, 0.35], lookTo: [0.05, 0.9, 0.35], fov: 40, dutchDeg: 6, shakeFrames: [920], shakeAmp: 0.04, bokehStrength: 11, focusPoint: [0.05, 0.8, 0.32], label: "spine_and_legs" },
  // EXPLANATION — the egg (31.7–37.3 s)
  { id: 15, a: 950, b: 1010, scene: "cabin", angleType: "foreground_ots", posFrom: [1.3, 1.36, 0.2], posTo: [1.12, 1.35, 0.6], lookFrom: [0.05, 1.18, 2.3], lookTo: [0.03, 1.2, 2.3], fov: 38, dutchDeg: -3, bokehStrength: 12, focusPoint: [0, 1.25, 2.3], label: "galley_egg_intro" },
  { id: 16, a: 1010, b: 1060, scene: "cabin", angleType: "closeup_reaction", posFrom: [0.22, 1.3, 0.7], posTo: [0.15, 1.3, 0.98], lookFrom: [0, 1.15, 2.3], lookTo: [0, 1.16, 2.3], fov: 36, dutchDeg: 2, shakeFrames: [1037], shakeAmp: 0.04, bokehStrength: 13, focusPoint: [0, 1.15, 2.3], label: "stiff_hand_breaks" },
  { id: 17, a: 1060, b: 1118, scene: "cabin", angleType: "low_dutch", posFrom: [-0.55, 0.72, 0.35], posTo: [-0.45, 0.78, 0.72], lookFrom: [0, 1.18, 2.3], lookTo: [0, 1.22, 2.3], fov: 38, dutchDeg: 6, bokehStrength: 11, focusPoint: [0, 1.15, 2.3], label: "soft_hand_survives" },
  { id: 18, a: 1118, b: 1180, scene: "forest", angleType: "wide_establish", posFrom: [14, 9.5, -6], posTo: [13, 8.2, -8], lookFrom: [0, 6.0, -15], lookTo: [0, 3.0, -9], fov: 40, dutchDeg: -3, bokehStrength: 0, label: "trees_and_snow_slide" },
  // CONSEQUENCE + CALLBACK — the office (39.3–50 s)
  { id: 19, a: 1180, b: 1275, scene: "office", angleType: "two_shot", posFrom: [0.12, 1.36, 4.2], posTo: [0.05, 1.32, 3.55], lookFrom: [0.02, 1.16, 0.95], lookTo: [0.02, 1.18, 0.95], fov: 38, dutchDeg: 2, bokehStrength: 10, focusPoint: [0, 1.3, 0.97], label: "record_certificate" },
  { id: 20, a: 1275, b: 1322, scene: "office", angleType: "medium_action", posFrom: [0.55, 1.42, 1.65], posTo: [0.8, 1.38, 1.2], lookFrom: [2.1, 1.2, -1.35], lookTo: [2.15, 1.22, -1.4], fov: 38, dutchDeg: -3, bokehStrength: 10, focusPoint: [1.9, 1.3, -1.2], label: "asks_to_fly" },
  { id: 21, a: 1322, b: 1395, scene: "office", angleType: "closeup_reaction", posFrom: [0.26, 1.3, 1.28], posTo: [0.18, 1.3, 0.98], lookFrom: [0, 1.2, -0.78], lookTo: [0, 1.21, -0.78], fov: 36, dutchDeg: 2, bokehStrength: 12, focusPoint: [0, 1.25, -0.78], label: "desk_job_fair_enough" },
  { id: 22, a: 1395, b: 1500, scene: "office", angleType: "wide_establish", posFrom: [-0.6, 1.45, 1.6], posTo: [-1.0, 1.6, 3.4], lookFrom: [0.5, 1.45, -2.4], lookTo: [0.6, 1.6, -2.4], fov: 42, dutchDeg: -2, bokehStrength: 3, focusPoint: [0, 1.25, -0.78], label: "jet_passes_window" },
];

export const FLASH_FRAMES = [220, 415];

export const SFX_EVENTS: Record<string, number> = {
  WIND_FALL: 0,
  CABIN_CHIME: 222,
  BOMB_BLAST: 415,
  METAL_TEAR: 428,
  WIND_FALL_2: 466,
  CART_CLANK: 540,
  SNOW_IMPACT: 586,
  FOOTSTEP_1: 690,
  FOOTSTEP_2: 708,
  FOOTSTEP_3: 726,
  FOOTSTEP_4: 744,
  HEART_MONITOR: 790,
  BONE_HIT_1: 869,
  BONE_HIT_2: 888,
  BONE_HIT_3: 920,
  EGG_CRACK: 1037,
  EGG_SAFE: 1096,
  SNOW_SLIDE: 1120,
  RECORD_FANFARE: 1186,
  CAMERA_FLASH: 1250,
  TYPEWRITER: 1330,
  STAMP: 1352,
  JET_FLYBY: 1405,
};
