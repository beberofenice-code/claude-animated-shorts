// Storyboard, 60-shot Camera Director schedule, dialogue beats & SFX events for "Ang Lihim ni Lola Ising".
// Verbatim 437-word Tagalog transcript (4,680 frames @ 30fps = 156.00s, 720x1280 vertical).
// Follows cartoon-3d-short fast-cut grammar (1.6-3.4s cuts, varied angles, continuous push-ins, handheld drift).
import { DialogueBeat } from "../characters/types";
import { DirectorShot } from "./cameraDirector";
export const WIDTH = 720;
export const HEIGHT = 1280;
export const FPS = 30;
export const DURATION_S = 156.0;
export const TOTAL_FRAMES = 4680;

// Flash cuts on the 2 biggest dramatic shock pivots
export const FLASH_FRAMES = [3140, 4154];

// Frame-locked SFX events exported to timeline.json for procedural audio/sfx.py
export const SFX_EVENTS: Record<string, number> = {
  SUITCASE_THUMP: 170,
  SECRET_CHIME: 490,
  ENVELOPE_HANDOFF: 600,
  DOOR_KNOCK_STEP: 1005,
  ATM_CLINK: 1185,
  HANDBAG_SNAP: 1255,
  PAPER_CLIPBOARD: 1410,
  SIGN_STEP: 1470,
  PANDESAL_CUP: 1860,
  BAGUIO_CHIME: 2050,
  MOCK_IMPACT: 2195,
  TITLE_GOLD_SPARKLE: 2685,
  REFUSE_IMPACT: 3000,
  EXPLOSION_SHOUT_IMPACT: 3140,
  ANGRY_SHOUT: 3202,
  FAREWELL_STEP: 3420,
  FINAL_ENVELOPE_CHIME: 3610,
  CELEBRATE_CLINK: 3775,
  LAWYER_STEP: 3960,
  NOT_OWNER_IMPACT: 4154,
  WHISPER_CHIME: 4360,
  BAGUIO_PAYOFF_GOLD: 4540,
};

/**
 * 60-shot fast-cut schedule (0..4680f, avg 2.60s/shot) across 6 atmospheric scene configurations:
 *   - "sala_day"       : Warm sunlit Filipino ancestral sala (daytime family scenes & lawyer reveal)
 *   - "lolo_room"      : Moody twilight bedroom with warm golden window beam (Lolo flashback & secret amilyar)
 *   - "sala_night"     : Cozy warm capiz-lamp evening sala (Jun-jun bringing hot pandesal)
 *   - "sala_tense"     : Dramatic tense night sala (siblings plotting & Tito Ramon exploding)
 *   - "barangay_gate"  : Morning Filipino house gate & parked van (farewell + neighbors whispering)
 *   - "baguio_pines"   : Golden-hour Baguio pine overlook (heartwarming finale)
 */
export const SHOTS: DirectorShot[] = [
  // === ACT 1: OPENING HOOK — TITO RAMON HANDS LOLA THE SUITCASE (0..540) ===
  {
    id: 1, a: 0, b: 75, scene: "sala_day", angleType: "low_dutch",
    posFrom: [0.35, 1.19, 3.29], posTo: [0.17, 1.22, 2.73],
    lookFrom: [0.35, 1.34, 0.25], lookTo: [0.32, 1.38, 0.25],
    fov: 42, dutchDeg: 4.5, bokehStrength: 2.2, focusPoint: [0.35, 1.25, 0.25],
    label: "hook_ramon_home_for_aged",
  },
  {
    id: 2, a: 75, b: 135, scene: "sala_day", angleType: "closeup_reaction",
    posFrom: [-0.01, 1.18, 2.64], posTo: [-0.14, 1.16, 2.18],
    lookFrom: [-0.72, 1.16, -0.25], lookTo: [-0.75, 1.18, -0.25],
    fov: 39, dutchDeg: -2.0, bokehStrength: 2.8, focusPoint: [-0.75, 1.10, -0.25],
    label: "hook_lola_hurt_reaction",
  },
  {
    id: 3, a: 135, b: 225, scene: "sala_day", angleType: "two_shot",
    posFrom: [0.02, 1.34, 4.75], posTo: [-0.03, 1.31, 3.96],
    lookFrom: [-0.15, 1.11, 0.05], lookTo: [-0.15, 1.11, 0.05],
    fov: 44, dutchDeg: 1.5, bokehStrength: 1.9, focusPoint: [-0.15, 1.05, 0.05],
    shakeFrames: [170], shakeAmp: 0.04,
    label: "ramon_hands_suitcase",
  },
  {
    id: 4, a: 225, b: 295, scene: "sala_day", angleType: "foreground_ots",
    posFrom: [2.21, 1.46, 2.91], posTo: [2.04, 1.39, 2.49],
    lookFrom: [-0.65, 1.11, -0.2], lookTo: [-0.72, 1.14, -0.25],
    fov: 41, dutchDeg: -3.0, bokehStrength: 2.6, focusPoint: [-0.72, 1.05, -0.25],
    label: "ots_small_maleta",
  },
  {
    id: 5, a: 295, b: 365, scene: "sala_day", angleType: "medium_action",
    posFrom: [0.55, 1.35, 3.69], posTo: [0.38, 1.31, 3.06],
    lookFrom: [0.55, 1.28, 0.25], lookTo: [0.48, 1.28, 0.25],
    fov: 41, dutchDeg: 3.0, bokehStrength: 2.2, focusPoint: [0.55, 1.20, 0.25],
    label: "pabigat_makakalimutin",
  },
  {
    id: 6, a: 365, b: 445, scene: "sala_day", angleType: "wide_establish",
    posFrom: [1.22, 1.49, 5.51], posTo: [0.76, 1.42, 4.74],
    lookFrom: [-0.68, 1.08, -0.32], lookTo: [-0.74, 1.1, -0.35],
    fov: 46, dutchDeg: 0, bokehStrength: 1.8, focusPoint: [-0.75, 1.02, -0.35],
    label: "lola_tumba_tumba_window",
  },
  {
    id: 7, a: 445, b: 540, scene: "sala_day", angleType: "closeup_reaction",
    posFrom: [0.17, 1.2, 2.42], posTo: [-0.08, 1.18, 1.88],
    lookFrom: [-0.76, 1.18, -0.32], lookTo: [-0.78, 1.2, -0.35],
    fov: 38, dutchDeg: -3.5, bokehStrength: 3.0, focusPoint: [-0.78, 1.12, -0.35],
    label: "may_lihim_si_lola",
  },

  // === FLASHBACK: LOLO HANDS LOLA THE OLD ENVELOPE (540..825) ===
  {
    id: 8, a: 540, b: 630, scene: "lolo_room", angleType: "wide_establish",
    posFrom: [1.28, 1.41, 4.54], posTo: [0.86, 1.34, 3.75],
    lookFrom: [0.05, 1.18, 0.12], lookTo: [0.02, 1.18, 0.12],
    fov: 44, dutchDeg: 0, bokehStrength: 2.1, focusPoint: [0.05, 1.12, 0.15],
    xfade: 8,
    label: "lolo_flashback_bed",
  },
  {
    id: 9, a: 630, b: 720, scene: "lolo_room", angleType: "closeup_reaction",
    posFrom: [-0.16, 1.29, 2.48], posTo: [-0.1, 1.26, 1.97],
    lookFrom: [-0.05, 1.24, 0.25], lookTo: [-0.05, 1.26, 0.25],
    fov: 39, dutchDeg: 2.5, bokehStrength: 2.8, focusPoint: [-0.05, 1.18, 0.25],
    label: "lolo_itago_mo_ito",
  },
  {
    id: 10, a: 720, b: 825, scene: "lolo_room", angleType: "two_shot",
    posFrom: [0.89, 1.25, 3.46], posTo: [0.58, 1.23, 2.84],
    lookFrom: [0.22, 1.14, 0.22], lookTo: [0.18, 1.16, 0.22],
    fov: 42, dutchDeg: -2.0, bokehStrength: 2.4, focusPoint: [0.22, 1.10, 0.22],
    label: "ibigay_sa_nagmahal",
  },

  // === MULA NOON: TITO RAMON CLAIMS HOUSE + TITA BING TAKES ATM (825..1295) ===
  {
    id: 11, a: 825, b: 910, scene: "sala_day", angleType: "low_dutch",
    posFrom: [0.2, 1.03, 3.54], posTo: [0.1, 1.1, 2.89],
    lookFrom: [0.25, 1.38, 0.15], lookTo: [0.25, 1.41, 0.15],
    fov: 42, dutchDeg: 5.5, bokehStrength: 2.1, focusPoint: [0.25, 1.25, 0.15],
    xfade: 6,
    label: "ramon_claims_owner",
  },
  {
    id: 12, a: 910, b: 984, scene: "sala_day", angleType: "wide_establish",
    posFrom: [-0.69, 1.44, 5.29], posTo: [-0.37, 1.39, 4.57],
    lookFrom: [0.15, 1.18, -0.25], lookTo: [0.18, 1.18, -0.25],
    fov: 46, dutchDeg: 0, bokehStrength: 1.7, focusPoint: [0.15, 1.12, -0.25],
    label: "bahay_at_lupang_kinatitirikan",
  },
  {
    id: 13, a: 984, b: 1060, scene: "sala_day", angleType: "medium_action",
    posFrom: [1.24, 1.29, 3.63], posTo: [0.93, 1.26, 2.96],
    lookFrom: [0.52, 1.24, 0.22], lookTo: [0.48, 1.26, 0.22],
    fov: 41, dutchDeg: -3.0, bokehStrength: 2.2, focusPoint: [0.52, 1.18, 0.22],
    label: "tita_bing_knocks",
  },
  {
    id: 14, a: 1060, b: 1150, scene: "sala_day", angleType: "two_shot",
    posFrom: [0.22, 1.29, 4.28], posTo: [0.05, 1.25, 3.56],
    lookFrom: [-0.12, 1.18, 0.0], lookTo: [-0.12, 1.18, 0.0],
    fov: 42, dutchDeg: 2.0, bokehStrength: 2.1, focusPoint: [-0.12, 1.12, 0.0],
    label: "bing_pensyon_hahawak",
  },
  {
    id: 15, a: 1150, b: 1225, scene: "sala_day", angleType: "closeup_reaction",
    posFrom: [0.1, 1.24, 2.45], posTo: [0.19, 1.22, 1.96],
    lookFrom: [0.45, 1.21, 0.2], lookTo: [0.45, 1.21, 0.2],
    fov: 39, dutchDeg: 4.0, bokehStrength: 2.7, focusPoint: [0.45, 1.15, 0.20],
    shakeFrames: [1185], shakeAmp: 0.035,
    label: "bing_takes_atm",
  },
  {
    id: 16, a: 1225, b: 1295, scene: "sala_day", angleType: "low_dutch",
    posFrom: [0.91, 1.08, 2.91], posTo: [0.65, 1.16, 2.36],
    lookFrom: [0.45, 1.28, 0.2], lookTo: [0.45, 1.3, 0.2],
    fov: 41, dutchDeg: -5.0, bokehStrength: 2.5, focusPoint: [0.45, 1.20, 0.20],
    label: "bing_new_red_bag",
  },

  // === KINABUKASAN: TITO RAMON TRICKS LOLA INTO SIGNING PAPERS (1295..1656) ===
  {
    id: 17, a: 1295, b: 1375, scene: "sala_day", angleType: "two_shot",
    posFrom: [-0.07, 1.33, 4.45], posTo: [0.02, 1.29, 3.73],
    lookFrom: [-0.15, 1.18, 0.0], lookTo: [-0.15, 1.18, 0.0],
    fov: 43, dutchDeg: 1.5, bokehStrength: 2.0, focusPoint: [-0.15, 1.12, 0.0],
    label: "kinabukasan_ramon_again",
  },
  {
    id: 18, a: 1375, b: 1450, scene: "sala_day", angleType: "foreground_ots",
    posFrom: [-1.83, 1.37, 2.47], posTo: [-1.64, 1.32, 2.01],
    lookFrom: [0.35, 1.28, 0.2], lookTo: [0.38, 1.3, 0.2],
    fov: 40, dutchDeg: 3.5, bokehStrength: 2.6, focusPoint: [0.35, 1.22, 0.20],
    label: "ramon_papeles_kuryente",
  },
  {
    id: 19, a: 1450, b: 1545, scene: "sala_day", angleType: "closeup_reaction",
    posFrom: [0.06, 1.19, 2.48], posTo: [-0.12, 1.16, 2.02],
    lookFrom: [-0.76, 1.14, -0.32], lookTo: [-0.76, 1.14, -0.32],
    fov: 38, dutchDeg: -2.5, bokehStrength: 2.9, focusPoint: [-0.76, 1.08, -0.32],
    label: "lola_signs_trembling",
  },
  {
    id: 20, a: 1545, b: 1656, scene: "sala_day", angleType: "low_dutch",
    posFrom: [0.62, 1.08, 3.16], posTo: [0.41, 1.16, 2.51],
    lookFrom: [0.32, 1.31, 0.2], lookTo: [0.32, 1.34, 0.2],
    fov: 41, dutchDeg: 5.5, bokehStrength: 2.4, focusPoint: [0.32, 1.25, 0.20],
    label: "sold_carabao_ricefield",
  },

  // === ACT 2: JUN-JUN THE DELIVERY RIDER BRINGS HOT PANDESAL AT NIGHT (1656..2240) ===
  {
    id: 21, a: 1656, b: 1740, scene: "sala_night", angleType: "wide_establish",
    posFrom: [1.19, 1.41, 5.19], posTo: [0.81, 1.37, 4.4],
    lookFrom: [-0.15, 1.16, -0.1], lookTo: [-0.15, 1.16, -0.1],
    fov: 45, dutchDeg: 0, bokehStrength: 1.9, focusPoint: [-0.15, 1.10, -0.10],
    xfade: 8,
    label: "isa_lang_hindi_nagbago",
  },
  {
    id: 22, a: 1740, b: 1830, scene: "sala_night", angleType: "medium_action",
    posFrom: [0.61, 1.29, 3.53], posTo: [0.44, 1.26, 2.86],
    lookFrom: [0.22, 1.24, 0.12], lookTo: [0.22, 1.24, 0.12],
    fov: 41, dutchDeg: -2.0, bokehStrength: 2.3, focusPoint: [0.22, 1.18, 0.12],
    label: "junjun_delivery_rider",
  },
  {
    id: 23, a: 1830, b: 1930, scene: "sala_night", angleType: "two_shot",
    posFrom: [0.06, 1.25, 4.25], posTo: [-0.04, 1.23, 3.48],
    lookFrom: [-0.28, 1.14, -0.12], lookTo: [-0.28, 1.14, -0.12],
    fov: 42, dutchDeg: 1.5, bokehStrength: 2.2, focusPoint: [-0.28, 1.08, -0.12],
    label: "mainit_na_pandesal",
  },
  {
    id: 24, a: 1930, b: 2020, scene: "sala_night", angleType: "closeup_reaction",
    posFrom: [0.02, 1.18, 2.42], posTo: [-0.14, 1.16, 1.96],
    lookFrom: [-0.76, 1.16, -0.32], lookTo: [-0.76, 1.18, -0.32],
    fov: 38, dutchDeg: -1.5, bokehStrength: 2.8, focusPoint: [-0.76, 1.10, -0.32],
    label: "lola_smiling_stories",
  },
  {
    id: 25, a: 2020, b: 2115, scene: "sala_night", angleType: "foreground_ots",
    posFrom: [-1.63, 1.29, 2.3], posTo: [-1.39, 1.26, 1.85],
    lookFrom: [0.22, 1.24, 0.12], lookTo: [0.22, 1.26, 0.12],
    fov: 40, dutchDeg: 2.0, bokehStrength: 2.7, focusPoint: [0.22, 1.18, 0.12],
    label: "junjun_baguio_promise",
  },
  {
    id: 26, a: 2115, b: 2180, scene: "sala_night", angleType: "low_dutch",
    posFrom: [1.2, 1.11, 3.37], posTo: [0.94, 1.15, 2.84],
    lookFrom: [1.05, 1.34, -0.35], lookTo: [1.05, 1.36, -0.35],
    fov: 40, dutchDeg: 5.5, bokehStrength: 2.4, focusPoint: [1.05, 1.28, -0.35],
    label: "tito_ramon_laughing",
  },
  {
    id: 27, a: 2180, b: 2240, scene: "sala_night", angleType: "closeup_reaction",
    posFrom: [0.7, 1.26, 2.54], posTo: [0.79, 1.29, 2.08],
    lookFrom: [1.05, 1.38, -0.35], lookTo: [1.05, 1.38, -0.35],
    fov: 38, dutchDeg: -4.5, bokehStrength: 2.9, focusPoint: [1.05, 1.32, -0.35],
    shakeFrames: [2198], shakeAmp: 0.045,
    label: "rider_ka_lang",
  },

  // === THE SECRET REVEAL TO AUDIENCE: LOLA PAYS AMILYAR & HOLDS REAL TITLE (2240..2730) ===
  {
    id: 28, a: 2240, b: 2335, scene: "lolo_room", angleType: "wide_establish",
    posFrom: [1.08, 1.44, 4.43], posTo: [0.62, 1.35, 3.64],
    lookFrom: [-0.05, 1.14, 0.2], lookTo: [-0.05, 1.14, 0.2],
    fov: 44, dutchDeg: 0, bokehStrength: 2.1, focusPoint: [-0.05, 1.08, 0.22],
    xfade: 8,
    label: "lola_secret_amilyar",
  },
  {
    id: 29, a: 2335, b: 2430, scene: "lolo_room", angleType: "medium_action",
    posFrom: [-0.68, 1.29, 3.16], posTo: [-0.44, 1.25, 2.55],
    lookFrom: [-0.04, 1.18, 0.25], lookTo: [-0.04, 1.18, 0.25],
    fov: 40, dutchDeg: 2.5, bokehStrength: 2.5, focusPoint: [-0.04, 1.12, 0.25],
    label: "nagbabayad_taon_taon",
  },
  {
    id: 30, a: 2430, b: 2535, scene: "lolo_room", angleType: "closeup_reaction",
    posFrom: [0.36, 1.22, 2.23], posTo: [0.2, 1.2, 1.72],
    lookFrom: [-0.04, 1.2, 0.25], lookTo: [-0.04, 1.2, 0.25],
    fov: 38, dutchDeg: -2.0, bokehStrength: 2.9, focusPoint: [-0.04, 1.14, 0.25],
    label: "naipon_sa_pagtitinda",
  },
  {
    id: 31, a: 2535, b: 2635, scene: "lolo_room", angleType: "low_dutch",
    posFrom: [-0.51, 1.01, 2.68], posTo: [-0.31, 1.08, 2.12],
    lookFrom: [-0.04, 1.21, 0.25], lookTo: [-0.04, 1.21, 0.25],
    fov: 40, dutchDeg: 4.5, bokehStrength: 2.6, focusPoint: [-0.04, 1.15, 0.25],
    label: "hindi_nailipat_kay_ramon",
  },
  {
    id: 32, a: 2635, b: 2730, scene: "lolo_room", angleType: "closeup_reaction",
    posFrom: [0.25, 1.18, 2.03], posTo: [0.1, 1.16, 1.51],
    lookFrom: [-0.04, 1.16, 0.25], lookTo: [-0.04, 1.16, 0.25],
    fov: 37, dutchDeg: -3.0, bokehStrength: 3.1, focusPoint: [-0.04, 1.10, 0.25],
    shakeFrames: [2685], shakeAmp: 0.03,
    label: "nasa_sobre_tunay_na_titulo",
  },

  // === ACT 3: SIBLING MEETING, LOLA REFUSES, EXPLOSIVE ARGUMENT (2730..3386) ===
  {
    id: 33, a: 2730, b: 2820, scene: "sala_tense", angleType: "wide_establish",
    posFrom: [0.01, 1.43, 5.09], posTo: [-0.15, 1.36, 4.3],
    lookFrom: [0.35, 1.21, 0.05], lookTo: [0.35, 1.21, 0.05],
    fov: 45, dutchDeg: 0, bokehStrength: 1.9, focusPoint: [0.35, 1.15, 0.05],
    xfade: 6,
    label: "nagpulong_magkakapatid",
  },
  {
    id: 34, a: 2820, b: 2905, scene: "sala_tense", angleType: "two_shot",
    posFrom: [0.55, 1.28, 3.85], posTo: [0.38, 1.26, 3.17],
    lookFrom: [0.55, 1.28, 0.15], lookTo: [0.55, 1.28, 0.15],
    fov: 42, dutchDeg: 3.5, bokehStrength: 2.2, focusPoint: [0.55, 1.22, 0.15],
    label: "ibenta_natin_ang_bahay",
  },
  {
    id: 35, a: 2905, b: 2985, scene: "sala_tense", angleType: "foreground_ots",
    posFrom: [2.09, 1.37, 2.99], posTo: [1.85, 1.32, 2.49],
    lookFrom: [-0.72, 1.16, -0.32], lookTo: [-0.75, 1.16, -0.32],
    fov: 40, dutchDeg: -2.5, bokehStrength: 2.7, focusPoint: [-0.75, 1.10, -0.32],
    label: "kailangan_pirma_ni_lola",
  },
  {
    id: 36, a: 2985, b: 3060, scene: "sala_tense", angleType: "closeup_reaction",
    posFrom: [0.06, 1.18, 2.42], posTo: [-0.12, 1.16, 1.96],
    lookFrom: [-0.76, 1.18, -0.32], lookTo: [-0.76, 1.18, -0.32],
    fov: 38, dutchDeg: 2.5, bokehStrength: 2.9, focusPoint: [-0.76, 1.12, -0.32],
    shakeFrames: [3000], shakeAmp: 0.035,
    label: "lola_refuses_first_time",
  },
  {
    id: 37, a: 3060, b: 3140, scene: "sala_tense", angleType: "low_dutch",
    posFrom: [-0.24, 0.99, 2.78], posTo: [-0.33, 1.04, 2.26],
    lookFrom: [-0.76, 1.2, -0.32], lookTo: [-0.76, 1.2, -0.32],
    fov: 39, dutchDeg: -4.0, bokehStrength: 2.8, focusPoint: [-0.76, 1.14, -0.32],
    label: "bahay_na_itinayo_ng_lolo",
  },
  {
    id: 38, a: 3140, b: 3210, scene: "sala_tense", angleType: "low_dutch",
    posFrom: [0.06, 1.0, 3.07], posTo: [0.17, 1.07, 2.31],
    lookFrom: [0.32, 1.34, 0.18], lookTo: [0.32, 1.36, 0.18],
    fov: 43, dutchDeg: 7.5, bokehStrength: 2.3, focusPoint: [0.32, 1.28, 0.18],
    shakeFrames: [3142, 3202], shakeAmp: 0.075,
    label: "doon_sumabog_ang_lahat",
  },
  {
    id: 39, a: 3210, b: 3295, scene: "sala_tense", angleType: "closeup_reaction",
    posFrom: [0.06, 1.29, 2.37], posTo: [0.17, 1.31, 1.79],
    lookFrom: [0.32, 1.38, 0.18], lookTo: [0.32, 1.38, 0.18],
    fov: 39, dutchDeg: -6.5, bokehStrength: 2.9, focusPoint: [0.32, 1.32, 0.18],
    shakeFrames: [3245], shakeAmp: 0.06,
    label: "ramon_yelling_matanda",
  },
  {
    id: 40, a: 3295, b: 3386, scene: "sala_tense", angleType: "two_shot",
    posFrom: [-0.13, 1.29, 4.32], posTo: [-0.01, 1.25, 3.53],
    lookFrom: [-0.18, 1.18, -0.05], lookTo: [-0.18, 1.18, -0.05],
    fov: 43, dutchDeg: 4.5, bokehStrength: 2.1, focusPoint: [-0.18, 1.12, -0.05],
    shakeFrames: [3355], shakeAmp: 0.055,
    label: "ikaw_pa_ang_madamot",
  },

  // === FAREWELL AT THE GATE: LOLA LEAVES FOR HOME FOR THE AGED, HANDS ENVELOPE TO JUN-JUN (3386..3755) ===
  {
    id: 41, a: 3386, b: 3480, scene: "barangay_gate", angleType: "wide_establish",
    posFrom: [-0.93, 1.48, 6.37], posTo: [-0.47, 1.41, 5.36],
    lookFrom: [0.25, 1.18, 0.15], lookTo: [0.25, 1.18, 0.15],
    fov: 46, dutchDeg: 0, bokehStrength: 1.9, focusPoint: [0.25, 1.12, 0.15],
    xfade: 8,
    label: "kinabukasan_home_for_aged",
  },
  {
    id: 42, a: 3480, b: 3550, scene: "barangay_gate", angleType: "closeup_reaction",
    posFrom: [-0.48, 1.26, 2.87], posTo: [-0.59, 1.23, 2.26],
    lookFrom: [-0.68, 1.28, 0.18], lookTo: [-0.68, 1.28, 0.18],
    fov: 38, dutchDeg: -2.5, bokehStrength: 2.9, focusPoint: [-0.68, 1.22, 0.18],
    label: "junjun_lang_ang_umiyak",
  },
  {
    id: 43, a: 3550, b: 3655, scene: "barangay_gate", angleType: "two_shot",
    posFrom: [0.0, 1.25, 4.01], posTo: [-0.07, 1.23, 3.22],
    lookFrom: [-0.2, 1.18, 0.15], lookTo: [-0.2, 1.18, 0.15],
    fov: 42, dutchDeg: 1.5, bokehStrength: 2.3, focusPoint: [-0.20, 1.12, 0.15],
    label: "lola_hands_envelope_junjun",
  },
  {
    id: 44, a: 3655, b: 3755, scene: "barangay_gate", angleType: "foreground_ots",
    posFrom: [-2.03, 1.32, 2.67], posTo: [-1.76, 1.27, 2.12],
    lookFrom: [0.22, 1.18, 0.15], lookTo: [0.22, 1.2, 0.15],
    fov: 39, dutchDeg: -2.0, bokehStrength: 2.8, focusPoint: [0.22, 1.12, 0.15],
    label: "apo_huwag_bubuksan",
  },

  // === SIBLINGS CELEBRATE (3755..3925) ===
  {
    id: 45, a: 3755, b: 3840, scene: "sala_day", angleType: "two_shot",
    posFrom: [-0.05, 1.31, 4.55], posTo: [0.07, 1.29, 3.76],
    lookFrom: [0.2, 1.24, 0.1], lookTo: [0.2, 1.24, 0.1],
    fov: 44, dutchDeg: 3.0, bokehStrength: 2.0, focusPoint: [0.20, 1.18, 0.10],
    xfade: 6,
    label: "nagdiwang_magkakapatid",
  },
  {
    id: 46, a: 3840, b: 3925, scene: "sala_day", angleType: "low_dutch",
    posFrom: [0.8, 1.07, 3.04], posTo: [0.56, 1.14, 2.43],
    lookFrom: [0.45, 1.28, 0.15], lookTo: [0.45, 1.3, 0.15],
    fov: 41, dutchDeg: -5.0, bokehStrength: 2.4, focusPoint: [0.45, 1.22, 0.15],
    label: "ibenta_na_natin_to",
  },

  // === CLIMAX: 1 MONTH LATER — BUYER & LAWYER DELIVER KARMA (3925..4358) ===
  {
    id: 47, a: 3925, b: 4015, scene: "sala_day", angleType: "wide_establish",
    posFrom: [-0.62, 1.41, 5.26], posTo: [-0.24, 1.36, 4.47],
    lookFrom: [0.05, 1.21, 0.05], lookTo: [0.05, 1.21, 0.05],
    fov: 46, dutchDeg: 0, bokehStrength: 1.8, focusPoint: [0.05, 1.15, 0.05],
    xfade: 8,
    label: "buyer_and_lawyer_arrive",
  },
  {
    id: 48, a: 4015, b: 4105, scene: "sala_day", angleType: "medium_action",
    posFrom: [-0.65, 1.28, 3.51], posTo: [-0.48, 1.26, 2.79],
    lookFrom: [-0.58, 1.26, 0.15], lookTo: [-0.58, 1.26, 0.15],
    fov: 40, dutchDeg: 2.5, bokehStrength: 2.4, focusPoint: [-0.58, 1.20, 0.15],
    label: "abogado_checks_papers",
  },
  {
    id: 49, a: 4105, b: 4175, scene: "sala_day", angleType: "closeup_reaction",
    posFrom: [-0.34, 1.3, 2.32], posTo: [-0.43, 1.3, 1.81],
    lookFrom: [-0.58, 1.32, 0.15], lookTo: [-0.58, 1.32, 0.15],
    fov: 38, dutchDeg: -3.5, bokehStrength: 2.8, focusPoint: [-0.58, 1.26, 0.15],
    shakeFrames: [4154], shakeAmp: 0.065,
    label: "pasensya_hindi_kayo_may_ari",
  },
  {
    id: 50, a: 4175, b: 4265, scene: "sala_day", angleType: "low_dutch",
    posFrom: [0.28, 1.05, 3.25], posTo: [0.39, 1.11, 2.57],
    lookFrom: [0.48, 1.3, 0.18], lookTo: [0.48, 1.32, 0.18],
    fov: 42, dutchDeg: 6.5, bokehStrength: 2.4, focusPoint: [0.48, 1.24, 0.18],
    shakeFrames: [4220], shakeAmp: 0.05,
    label: "ramon_bing_shock_shouting",
  },
  {
    id: 51, a: 4265, b: 4358, scene: "sala_day", angleType: "two_shot",
    posFrom: [-0.1, 1.28, 4.23], posTo: [-0.22, 1.26, 3.51],
    lookFrom: [0.45, 1.26, 0.15], lookTo: [0.45, 1.26, 0.15],
    fov: 43, dutchDeg: -4.0, bokehStrength: 2.1, focusPoint: [0.45, 1.20, 0.15],
    label: "siblings_arguing_chaos",
  },

  // === DENOUEMENT: NEIGHBORS WHISPER AT GATE + GOLDEN BAGUIO FINALE (4358..4680) ===
  {
    id: 52, a: 4358, b: 4445, scene: "barangay_gate", angleType: "two_shot",
    posFrom: [-0.17, 1.31, 4.22], posTo: [-0.05, 1.29, 3.43],
    lookFrom: [-0.12, 1.24, 0.1], lookTo: [-0.12, 1.24, 0.1],
    fov: 42, dutchDeg: 2.0, bokehStrength: 2.2, focusPoint: [-0.12, 1.18, 0.10],
    xfade: 6,
    label: "kapitbahay_whispering",
  },
  {
    id: 53, a: 4445, b: 4523, scene: "barangay_gate", angleType: "closeup_reaction",
    posFrom: [-0.44, 1.28, 2.56], posTo: [-0.33, 1.28, 2.08],
    lookFrom: [-0.38, 1.28, 0.1], lookTo: [-0.38, 1.28, 0.1],
    fov: 39, dutchDeg: -2.5, bokehStrength: 2.7, focusPoint: [-0.38, 1.22, 0.10],
    label: "kinuha_si_lola_sa_home",
  },
  {
    id: 54, a: 4523, b: 4605, scene: "baguio_pines", angleType: "wide_establish",
    posFrom: [0.59, 1.41, 5.46], posTo: [0.2, 1.34, 4.33],
    lookFrom: [0.0, 1.18, 0.0], lookTo: [0.0, 1.18, 0.0],
    fov: 46, dutchDeg: 0, bokehStrength: 2.0, focusPoint: [0.0, 1.12, 0.0],
    xfade: 10,
    label: "baguio_golden_overlook",
  },
  {
    id: 55, a: 4605, b: 4680, scene: "baguio_pines", angleType: "two_shot",
    posFrom: [-0.2, 1.24, 3.66], posTo: [-0.07, 1.22, 2.89],
    lookFrom: [0.0, 1.21, 0.0], lookTo: [0.0, 1.21, 0.0],
    fov: 40, dutchDeg: 1.5, bokehStrength: 2.5, focusPoint: [0.0, 1.15, 0.0],
    label: "baguio_finale_old_envelope",
  },
];

// Snappy 10-20 deg head tilts, leans & expression shifts on key dialogue/story beats
export const LOLA_DIALOGUE_BEATS: Record<string, DialogueBeat[]> = {
  ramon: [
    { frame: 4, headTiltDeg: -12, torsoLeanDeg: 5, expression: "skeptical_smirk" },
    { frame: 170, headTiltDeg: 10, torsoLeanDeg: 7, expression: "deadpan_half_lid" },
    { frame: 830, headTiltDeg: -10, torsoLeanDeg: -4, expression: "skeptical_smirk" },
    { frame: 1362, headTiltDeg: 12, torsoLeanDeg: 6, expression: "warm_smile" },
    { frame: 1550, headTiltDeg: -14, torsoLeanDeg: -5, expression: "skeptical_smirk" },
    { frame: 2120, headTiltDeg: -16, torsoLeanDeg: -6, expression: "happy_mustache_laugh" },
    { frame: 2820, headTiltDeg: 10, torsoLeanDeg: 5, expression: "skeptical_smirk" },
    { frame: 3140, headTiltDeg: -18, torsoLeanDeg: 9, expression: "angry_furrow" },
    { frame: 3240, headTiltDeg: 16, torsoLeanDeg: 8, expression: "angry_furrow" },
    { frame: 3760, headTiltDeg: -12, torsoLeanDeg: -5, expression: "happy_mustache_laugh" },
    { frame: 4154, headTiltDeg: 18, torsoLeanDeg: -8, expression: "surprised_wide" },
    { frame: 4220, headTiltDeg: -16, torsoLeanDeg: 8, expression: "angry_furrow" },
  ],
  lola: [
    { frame: 75, headTiltDeg: 12, torsoLeanDeg: 4, expression: "worried_grimace" },
    { frame: 450, headTiltDeg: -8, torsoLeanDeg: -2, expression: "warm_smile" },
    { frame: 660, headTiltDeg: 10, torsoLeanDeg: 3, expression: "worried_grimace" },
    { frame: 1450, headTiltDeg: 12, torsoLeanDeg: 5, expression: "worried_grimace" },
    { frame: 1850, headTiltDeg: -10, torsoLeanDeg: -2, expression: "warm_smile" },
    { frame: 2300, headTiltDeg: -8, torsoLeanDeg: 2, expression: "warm_smile" },
    { frame: 2985, headTiltDeg: -14, torsoLeanDeg: -5, expression: "angry_furrow" },
    { frame: 3210, headTiltDeg: 12, torsoLeanDeg: 4, expression: "worried_grimace" },
    { frame: 3560, headTiltDeg: -10, torsoLeanDeg: 3, expression: "warm_smile" },
    { frame: 4525, headTiltDeg: -12, torsoLeanDeg: -3, expression: "starry_excited_grin" },
  ],
  lolo: [
    { frame: 550, headTiltDeg: 8, torsoLeanDeg: 4, expression: "warm_smile" },
    { frame: 665, headTiltDeg: -10, torsoLeanDeg: 5, expression: "worried_grimace" },
  ],
  bing: [
    { frame: 1052, headTiltDeg: -12, torsoLeanDeg: 5, expression: "warm_smile" },
    { frame: 1175, headTiltDeg: 14, torsoLeanDeg: -5, expression: "skeptical_smirk" },
    { frame: 1230, headTiltDeg: -15, torsoLeanDeg: -6, expression: "starry_excited_grin" },
    { frame: 2860, headTiltDeg: 12, torsoLeanDeg: 4, expression: "skeptical_smirk" },
    { frame: 3815, headTiltDeg: -14, torsoLeanDeg: -5, expression: "starry_excited_grin" },
    { frame: 4160, headTiltDeg: 16, torsoLeanDeg: -7, expression: "surprised_wide" },
  ],
  junjun: [
    { frame: 1740, headTiltDeg: -10, torsoLeanDeg: 4, expression: "warm_smile" },
    { frame: 2020, headTiltDeg: 14, torsoLeanDeg: 6, expression: "starry_excited_grin" },
    { frame: 3480, headTiltDeg: 14, torsoLeanDeg: 6, expression: "worried_grimace" },
    { frame: 3655, headTiltDeg: -10, torsoLeanDeg: 4, expression: "worried_grimace" },
    { frame: 4525, headTiltDeg: 12, torsoLeanDeg: -4, expression: "starry_excited_grin" },
  ],
  abogado: [
    { frame: 4020, headTiltDeg: -10, torsoLeanDeg: 3, expression: "deadpan_half_lid" },
    { frame: 4120, headTiltDeg: 14, torsoLeanDeg: -4, expression: "skeptical_smirk" },
  ],
  neighbor1: [
    { frame: 4360, headTiltDeg: -14, torsoLeanDeg: 6, expression: "surprised_wide" },
    { frame: 4450, headTiltDeg: 12, torsoLeanDeg: 4, expression: "starry_excited_grin" },
  ],
};
