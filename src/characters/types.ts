// Shared types and constants for the high-DPI 2D-in-3D character rig system.

export type P2 = [number, number];

export type OutfitKind =
  | "collared_shirt"
  | "sheriff_uniform"
  | "suit_waistcoat"
  | "hospital_gown"
  | "patterned_robe"
  | "armor_tunic"
  | "mechanic_jacket";

export type HatKind =
  | "none"
  | "campaign_hat"
  | "top_hat"
  | "captain_cap"
  | "wide_brim_hat"
  | "conical_hat";

export type HairKind = "none" | "dome_short" | "swept_tuft" | "parted" | "bun";

export type EyewearKind = "none" | "forehead_sunglasses" | "round_glasses";

export type FacialHairKind =
  | "none"
  | "mustache_bushy"
  | "mustache_handlebar"
  | "mustache_chevron"
  | "beard_full";

export type ExpressionName =
  | "deadpan_half_lid"
  | "angry_furrow"
  | "happy_mustache_laugh"
  | "starry_excited_grin"
  | "worried_grimace"
  | "surprised_wide"
  | "skeptical_smirk"
  | "warm_smile";

export type Phoneme = "rest" | "A" | "E" | "O" | "M";

export type PoseName =
  | "idle_relaxed"
  | "hand_on_hip"
  | "two_hand_hold_prop"
  | "point_or_present"
  | "sitting_bent_knees"
  | "walk_stride";

export type HeldPropKind =
  | "none"
  | "coffee_cup"
  | "clipboard"
  | "rod"
  | "wrench"
  | "lantern_mini"
  | "gold_nugget"
  | "water_can"
  | "fishing_rod";

/** Optional 2D cartoon gag effects drawn on the character card (hair fire, smoke, soot, singed brows, water drench). */
export interface CharacterFX {
  /** 0..1 cartoon flame size burning on top of the hat/hair. */
  hairFire?: number;
  /** 0..1 rising smoke wisps from the head/hat. */
  smoke?: number;
  /** Soot smudges across the face. */
  soot?: boolean;
  /** Eyebrows burned off. */
  noBrows?: boolean;
  /** 0..1 water stream pouring over the head (dousing the flames). */
  drench?: number;
  /** Animation phase (typically frame number) for flicker / rise. */
  phase?: number;
}

export interface LightShading2D {
  /** Canvas-space angle in degrees that key light comes FROM (0 = right, -90 = top, -140 = top-left, 180 = left). */
  lightAngleDeg: number;
  /** Subtle perimeter tint on the lit edge (sRGB hex). */
  litColor: string;
  /** Soft edge shadow crescent color on the shadow side (sRGB hex). */
  shadowColor: string;
  /** Soft edge shading intensity on the white head (0.08–0.32 keeps face flat 2D while integrating into 3D light). */
  headShadeStrength: number;
  /** Soft directional shading intensity across the pill torso (0.22–0.52). */
  torsoShadeStrength: number;
  /** Optional warm/colored edge rim along the lit side (e.g., golden window beam or dusk backlight). */
  rimColor?: string;
  /** Rim strength 0..1. */
  rimStrength?: number;
  /** Overall scene ambient tint multiplied gently over the character so night/dusk scenes feel physically cohesive. */
  ambientTint?: string;
  /** Ambient tint blend 0..0.35. */
  ambientBlend?: number;
}

export interface CharacterAppearance {
  id: string;
  outfit: OutfitKind;
  outfitColor: string;
  outfitSecondary?: string;
  outfitAccent?: string;
  hat?: HatKind;
  hatColor?: string;
  hair?: HairKind;
  hairColor?: string;
  eyewear?: EyewearKind;
  sunglassTint?: string;
  facialHair?: FacialHairKind;
  facialHairColor?: string;
  headColor?: string;
  /** World standing height in meters (feet to crown, excluding tall hats). Default 1.78m. */
  heightMeters?: number;
}

export interface CharacterFrameState {
  pose: PoseName;
  /** Optional upper-body pose override (e.g. pose="sitting_bent_knees" + upperPose="two_hand_hold_prop"). */
  upperPose?: PoseName;
  heldProp?: HeldPropKind;
  expression: ExpressionName;
  phoneme?: Phoneme;
  /** -1 = looking/facing screen left, 0 = front, +1 = looking/facing screen right. */
  facing?: -1 | 0 | 1;
  /** Subtle pupil gaze nudge (-1..1). */
  lookX?: number;
  lookY?: number;
  blink?: boolean;
  /** 0..1 repeating phase for walk_stride and idle micro-sway. */
  walkPhase?: number;
  /** Which side gestures or places hand on hip (-1 = character's left/screen-left, +1 = screen-right). */
  gestureSide?: -1 | 1;
  /** Head tilt in degrees (snappy 10–20 deg dialogue beats). */
  headTiltDeg?: number;
  /** Torso lean in degrees (spring-eased dialogue leans). */
  torsoLeanDeg?: number;
  /** Idle breathing vertical offset in design units. */
  breathOffset?: number;
  /** 0..1 eyebrow bounce on stressed words. */
  browBounce?: number;
  /** Sitting hip drop / seat anchor mode. */
  anchorMode?: "feet" | "seat";
  /** Scene-matched 2D directional edge shading. */
  light: LightShading2D;
  /** Optional cartoon gag effects. */
  fx?: CharacterFX;
}

export interface WordTiming {
  w: string;
  s: number;
  e: number;
  speaker?: string;
  stress?: boolean;
}

export interface DialogueBeat {
  /** Frame when beat hits. */
  frame: number;
  /** Target head tilt degrees (typically ±10..20°). */
  headTiltDeg?: number;
  /** Target torso lean degrees (typically ±4..9°). */
  torsoLeanDeg?: number;
  /** Optional expression switch on this beat. */
  expression?: ExpressionName;
}

/** High-DPI canvas design metrics (rendered at 900x1350 for razor-sharp 2D vector edges in 3D). */
export const RIG_METRICS = {
  CANVAS_W: 900,
  CANVAS_H: 1350,
  CX: 450,
  /** Ground sole baseline for standing poses. */
  SOLE_Y: 1210,
  /** Seat edge baseline when anchorMode === "seat". */
  SEAT_Y: 945,
  /** Head: slightly wide white oval (1.12:1 W:H). */
  HEAD_W: 246,
  HEAD_H: 220,
  HEAD_RX: 123,
  HEAD_RY: 110,
  HEAD_AVG_R: 116.5,
  /** Thick uniform #141418 outline (~7.5% of head radius). */
  OUTLINE_W: 9.2,
  OUTLINE_COLOR: "#141418",
  /** Torso: compact rounded-rectangle pill capsule (width = 0.70 * headW, height = 1.15 * headH), zero neck. */
  TORSO_W: 172,
  TORSO_H: 253,
  /** Head overlaps top of pill torso cleanly so there is ZERO neck gap. */
  CHIN_OVERLAP: 20,
  /** Thin uniform-width #18181C stick limbs, small round black ball hands, short angled L-bend feet. */
  LIMB_COLOR: "#18181C",
  LIMB_FAR_COLOR: "#101014",
  LIMB_W: 13.5,
  HAND_R: 16.5,
  FOOT_LEN: 44,
  FOOT_W: 15.0,
  /** Upper/lower limb segment lengths in design units (sleek natural stick proportions). */
  UPPER_ARM: 92,
  LOWER_ARM: 88,
  UPPER_LEG: 154,
  LOWER_LEG: 154,
} as const;
