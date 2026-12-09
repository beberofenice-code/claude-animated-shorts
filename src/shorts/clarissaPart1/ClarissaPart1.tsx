// "Clarissa at Waken — Part 1" — 50s (1,500 f @ 30fps, 720x1280) Three.js + Remotion horror Short.
// 2D outlined CharacterRig2D cards inside detailed PBR 3D sets (zero world outlines), Thin-Lens Bokeh DOF,
// selective HDR bloom (moon, sodium lamp, fireflies, flashlight beam), ACES Filmic, Camera Director cuts,
// practical flashlight SpotLight with volumetric cone, and centered 1–2 word Tagalog captions.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { CharacterRig2D } from "../../characters/CharacterRig2D";
import { evaluateMicroAnim } from "../../characters/poseSolver";
import {
  CharacterAppearance,
  CharacterFrameState,
  DialogueBeat,
  HeldPropKind,
  LightShading2D,
  PoseName,
  WordTiming,
} from "../../characters/types";
import { PopCaptions } from "../../overlays/OverlayLayer";
import { applyCameraState, DirectorShot, evaluateShotCamera } from "../../scenes/cameraDirector";
import { BASEMENT, buildBasementEnvironment, stairTread } from "../../scenes/environments/BasementEnv";
import { createFlashlight, flashlightHandPos } from "../../scenes/environments/envKit";
import { buildMoodyRoomEnvironment, ROOM_BED_SEAT_Y } from "../../scenes/environments/MoodyRoomEnv";
import { buildOldKitchenEnvironment } from "../../scenes/environments/OldKitchenEnv";
import { buildProvincialHouseEnvironment, HouseMood } from "../../scenes/environments/ProvincialHouseEnv";
import { createProceduralEnvMap } from "../../scenes/pbrTextures";
import { CinematicPostFX } from "../../scenes/postfx";
import {
  BLACKOUT_FRAME,
  CLARISSA_SHOTS,
  CLARISSA_WORDS,
  DIALOGUE_BEATS,
  DIP_FRAMES,
  FLASH_FRAMES,
  FPS,
  HEIGHT,
  TOTAL_FRAMES,
  WIDTH,
} from "./story";

export const CLARISSA_FRAMES = TOTAL_FRAMES;

// ---------------------------------------------------------------- cast
const CLARISSA_DAY: CharacterAppearance = {
  id: "clarissa_day",
  outfit: "patterned_robe",
  outfitColor: "#e0705e",
  outfitSecondary: "#b84a3e",
  outfitAccent: "#ffd77a",
  hair: "bun",
  hairColor: "#1a1210",
  heightMeters: 1.62,
};
const CLARISSA_NIGHT: CharacterAppearance = {
  ...CLARISSA_DAY,
  id: "clarissa_night",
  outfitColor: "#8e7fae",
  outfitSecondary: "#6a5a8c",
  outfitAccent: "#d8cdf0",
};
const WAKEN: CharacterAppearance = {
  id: "waken",
  outfit: "collared_shirt",
  outfitColor: "#8db6d8",
  outfitSecondary: "#5a7e9c",
  outfitAccent: "#f2f2ea",
  hair: "swept_tuft",
  hairColor: "#d9b45c",
  heightMeters: 1.86,
};
const ANTONIO: CharacterAppearance = {
  id: "antonio",
  outfit: "collared_shirt",
  outfitColor: "#e4d9bd",
  outfitSecondary: "#b8a888",
  outfitAccent: "#6e5a3e",
  hair: "parted",
  hairColor: "#c4c4bc",
  facialHair: "mustache_bushy",
  facialHairColor: "#cfcfc6",
  eyewear: "round_glasses",
  heightMeters: 1.64,
};
const NARRATOR: CharacterAppearance = {
  id: "narrator",
  outfit: "mechanic_jacket",
  outfitColor: "#4c5a46",
  outfitSecondary: "#2e3a2c",
  outfitAccent: "#c9a25a",
  hair: "dome_short",
  hairColor: "#1d1714",
  heightMeters: 1.74,
};
const FIGURE: CharacterAppearance = {
  id: "figure",
  outfit: "suit_waistcoat",
  outfitColor: "#222",
  hair: "dome_short",
  hairColor: "#111",
  heightMeters: 1.84,
  silhouette: "#08090b",
  silhouetteEyes: "#9fb0c8",
};

// ---------------------------------------------------------------- 2D light presets
const L_NIGHT_EXT: LightShading2D = {
  lightAngleDeg: -130,
  litColor: "#cfdcff",
  shadowColor: "#18203c",
  headShadeStrength: 0.3,
  torsoShadeStrength: 0.5,
  rimColor: "#ffb35a",
  rimStrength: 0.38,
  ambientTint: "#1c2a4a",
  ambientBlend: 0.12,
};
const L_DAY: LightShading2D = {
  lightAngleDeg: -50,
  litColor: "#fff4e0",
  shadowColor: "#4d5d7d",
  headShadeStrength: 0.16,
  torsoShadeStrength: 0.32,
  rimColor: "#ffe7b4",
  rimStrength: 0.3,
  ambientTint: "#b4c8e4",
  ambientBlend: 0.03,
};
const L_BEDROOM: LightShading2D = {
  lightAngleDeg: -150,
  litColor: "#b8ccff",
  shadowColor: "#141f42",
  headShadeStrength: 0.3,
  torsoShadeStrength: 0.52,
  rimColor: "#8fb0ff",
  rimStrength: 0.62,
  ambientTint: "#1a2a55",
  ambientBlend: 0.12,
};
const L_FLASH: LightShading2D = {
  lightAngleDeg: 40,
  litColor: "#fff1d6",
  shadowColor: "#121a2c",
  headShadeStrength: 0.32,
  torsoShadeStrength: 0.54,
  rimColor: "#8eaaf0",
  rimStrength: 0.45,
  ambientTint: "#161f36",
  ambientBlend: 0.14,
};
const L_BASEMENT: LightShading2D = {
  ...L_FLASH,
  shadowColor: "#0c120e",
  rimColor: "#7f9ee0",
  rimStrength: 0.35,
  ambientTint: "#121c16",
  ambientBlend: 0.17,
};

// ---------------------------------------------------------------- helpers
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const ease = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function findShot(frame: number): DirectorShot {
  return CLARISSA_SHOTS.find((s) => frame >= s.a && frame < s.b) ?? CLARISSA_SHOTS[CLARISSA_SHOTS.length - 1];
}

interface DriveOpts {
  seed: number;
  beats: DialogueBeat[];
  pose: PoseName;
  upperPose?: PoseName;
  held?: HeldPropKind;
  facing?: -1 | 0 | 1;
  lookX?: number;
  lookY?: number;
  gestureSide?: -1 | 1;
  light: LightShading2D;
  fallbackExpr: CharacterFrameState["expression"];
  walkPhase?: number;
  seat?: boolean;
  baseTilt?: number;
  baseLean?: number;
  words?: WordTiming[];
  speakerId?: string;
}

function drive(rig: CharacterRig2D, cam: THREE.Camera, frame: number, o: DriveOpts, keyLight?: THREE.Vector3) {
  const anim = evaluateMicroAnim(frame, FPS, {
    seed: o.seed,
    beats: o.beats,
    baseHeadTiltDeg: o.baseTilt ?? 0,
    baseTorsoLeanDeg: o.baseLean ?? 0,
    words: o.words,
    speakerId: o.speakerId,
  });
  rig.update(
    cam,
    {
      pose: o.pose,
      upperPose: o.upperPose,
      heldProp: o.held ?? "none",
      expression: anim.expressionOverride ?? o.fallbackExpr,
      phoneme: anim.phoneme,
      facing: o.facing ?? 0,
      lookX: o.lookX ?? 0,
      lookY: o.lookY ?? 0,
      gestureSide: o.gestureSide ?? 1,
      headTiltDeg: anim.headTiltDeg,
      torsoLeanDeg: anim.torsoLeanDeg,
      breathOffset: anim.breathOffset,
      browBounce: anim.browBounce,
      blink: anim.blink,
      walkPhase: o.walkPhase ?? 0,
      anchorMode: o.seat ? "seat" : "feet",
      light: o.light,
    },
    keyLight
  );
}

/** Shared scene environment hook: PMREM env map + background + fog, disposed on unmount. */
function useSceneSetup(
  preset: Parameters<typeof createProceduralEnvMap>[1],
  bg: string,
  fog: [string, number, number],
  dispose: () => void
) {
  const { scene, gl } = useThree();
  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, preset);
    scene.environment = envMap;
    scene.background = new THREE.Color(bg);
    scene.fog = new THREE.Fog(fog[0], fog[1], fog[2]);
    return () => {
      envMap.dispose();
      dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene]);
}

// ================================================================ ACT: provincial house (night hook / day flashback)
const HouseAct: React.FC<{ shot: DirectorShot; frame: number; mood: HouseMood }> = ({ shot, frame, mood }) => {
  const { camera } = useThree();
  const night = mood === "night";
  const b = useMemo(() => {
    const env = buildProvincialHouseEnvironment(mood);
    const root = new THREE.Group();
    root.add(env.group);
    const rigs: Record<string, CharacterRig2D> = {};
    if (night) {
      rigs.narrator = new CharacterRig2D(NARRATOR).setCardGain(0.86);
    } else {
      rigs.clarissa = new CharacterRig2D(CLARISSA_DAY);
      rigs.waken = new CharacterRig2D(WAKEN);
      rigs.antonio = new CharacterRig2D(ANTONIO);
    }
    Object.values(rigs).forEach((r) => root.add(r.group));
    return { env, root, rigs };
  }, [mood, night]);

  useSceneSetup(
    night ? "night_exterior" : "day_exterior",
    night ? "#05080f" : "#9cc8ee",
    night ? ["#0d1422", 9, 46] : ["#cfe0ea", 28, 95],
    () => {
      b.env.dispose();
      Object.values(b.rigs).forEach((r) => r.dispose());
    }
  );

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);
  b.env.update(frame, FPS);
  const t = frame / FPS;

  if (night) {
    const n = b.rigs.narrator;
    const walking = frame < 96;
    const x = -2.6 + 0.5 * Math.min(t, 3.2);
    n.setPosition(x, 0, 0.9);
    drive(
      n,
      cam,
      frame,
      {
        seed: 7,
        beats: DIALOGUE_BEATS.narrator,
        pose: walking ? "walk_stride" : "idle_relaxed",
        walkPhase: (t * 0.83) % 1,
        facing: shot.id === 3 ? -1 : walking ? 1 : -1,
        lookX: shot.id === 3 ? -0.6 : 0.3,
        lookY: shot.id === 3 ? -0.2 : 0,
        light: L_NIGHT_EXT,
        fallbackExpr: "deadpan_half_lid",
        baseTilt: -4,
      },
      b.env.keyLightPos
    );
  } else {
    const c = b.rigs.clarissa;
    const w = b.rigs.waken;
    const a = b.rigs.antonio;
    const river = shot.scene === "house_day_river";
    if (river) {
      c.setPosition(5.1, 0, 0.3);
      w.setPosition(5.65, 0, 0.0);
    } else {
      c.setPosition(-0.2, 0, -1.15);
      w.setPosition(0.6, 0, -1.25);
    }
    const antonioOn = shot.id >= 7;
    a.group.visible = antonioOn;
    const keyToClarissa = frame >= 652;
    drive(
      c,
      cam,
      frame,
      {
        seed: 21,
        beats: DIALOGUE_BEATS.clarissa_day,
        pose: river ? "point_or_present" : keyToClarissa ? "hand_on_hip" : "idle_relaxed",
        held: keyToClarissa && !river ? "house_key" : "none",
        facing: river ? 1 : antonioOn ? -1 : 1,
        lookX: river ? 0.5 : antonioOn ? -0.5 : 0.4,
        gestureSide: 1,
        light: L_DAY,
        fallbackExpr: "starry_excited_grin",
        baseTilt: 6,
      },
      b.env.keyLightPos
    );
    drive(
      w,
      cam,
      frame,
      {
        seed: 33,
        beats: DIALOGUE_BEATS.waken,
        pose: river ? "idle_relaxed" : shot.id === 5 ? "hand_on_hip" : "idle_relaxed",
        facing: river ? 1 : -1,
        lookX: river ? 0.4 : -0.45,
        gestureSide: 1,
        light: L_DAY,
        fallbackExpr: "warm_smile",
        baseTilt: -6,
      },
      b.env.keyLightPos
    );
    if (antonioOn) {
      // Hands over the key, then hurries out through the gate toward the road
      const leaving = frame >= 668;
      const u = ease((frame - 668) / 60);
      const ax = leaving ? lerp(-0.95, 0.35, u) : -1.1;
      const az = leaving ? lerp(-1.5, 0.9, u) : -1.85;
      a.setPosition(ax, 0, az);
      drive(
        a,
        cam,
        frame,
        {
          seed: 45,
          beats: DIALOGUE_BEATS.antonio,
          pose: leaving ? "walk_stride" : frame >= 628 ? "point_or_present" : "two_hand_hold_prop",
          held: frame < 652 ? "house_key" : "none",
          walkPhase: (t * 1.4) % 1,
          facing: leaving ? 1 : 1,
          lookX: leaving ? 0.6 : 0.4,
          gestureSide: 1,
          light: L_DAY,
          fallbackExpr: "warm_smile",
          baseTilt: 5,
          baseLean: leaving ? 8 : 0,
        },
        b.env.keyLightPos
      );
    }
  }

  return (
    <>
      <primitive object={b.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={night ? 0.95 : 0.55}
        bloomThreshold={night ? 1.15 : 1.2}
        bloomRadius={0.72}
        vignetteDarkness={night ? 0.55 : 0.3}
      />
    </>
  );
};

// ================================================================ ACT: midnight bedroom
const BedroomAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera } = useThree();
  const b = useMemo(() => {
    const env = buildMoodyRoomEnvironment({ night: true });
    const c = new CharacterRig2D(CLARISSA_NIGHT).setCardGain(0.86);
    const root = new THREE.Group();
    root.add(env.group, c.group);
    return { env, c, root };
  }, []);
  useSceneSetup("night_interior", "#070c18", ["#0c1428", 6, 16], () => {
    b.env.dispose();
    b.c.dispose();
  });
  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  const standing = shot.id === 13;
  if (standing) b.c.setPosition(0.85, 0, 0.95);
  else b.c.setPosition(-0.02, ROOM_BED_SEAT_Y + 0.03, 0.28);
  drive(
    b.c,
    cam,
    frame,
    {
      seed: 57,
      beats: DIALOGUE_BEATS.clarissa_night,
      pose: standing ? "idle_relaxed" : "sitting_bent_knees",
      seat: !standing,
      facing: standing ? -1 : 1,
      lookX: standing ? -0.7 : shot.id === 12 ? -0.5 : 0.2,
      lookY: shot.id === 12 ? 0.25 : 0,
      light: L_BEDROOM,
      fallbackExpr: "deadpan_half_lid",
      baseTilt: 5,
    },
    b.env.keyLightPos
  );

  return (
    <>
      <primitive object={b.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={0.85}
        bloomThreshold={1.16}
        bloomRadius={0.72}
        vignetteDarkness={0.55}
      />
    </>
  );
};

// ================================================================ ACT: midnight kitchen
const KitchenAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera } = useThree();
  const b = useMemo(() => {
    const env = buildOldKitchenEnvironment();
    const c = new CharacterRig2D(CLARISSA_NIGHT).setCardGain(0.84);
    const torch = createFlashlight("#fff0d2", 16, 0.42);
    const root = new THREE.Group();
    root.add(env.group, c.group, torch.group);
    return { env, c, torch, root };
  }, []);
  useSceneSetup("night_interior", "#05080f", ["#0a1020", 5, 14], () => {
    b.env.dispose();
    b.c.dispose();
    b.torch.dispose();
  });
  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);
  b.env.update(frame, FPS);
  const t = frame / FPS;

  let pos: THREE.Vector3;
  let facing: -1 | 0 | 1 = 1;
  let walking = false;
  if (shot.id === 14) {
    const u = ease((frame - 959) / 72);
    pos = v3(lerp(0.4, 1.1, u), 0, lerp(1.4, -0.7, u));
    walking = frame > 992;
    facing = 1;
  } else if (shot.id === 15) {
    pos = v3(1.1, 0, -0.7);
    facing = -1;
  } else {
    pos = v3(1.1, 0, -0.7);
    facing = 1;
  }
  b.c.setPosition(pos.x, pos.y, pos.z);
  const torchOn = frame >= 990;
  drive(
    b.c,
    cam,
    frame,
    {
      seed: 57,
      beats: DIALOGUE_BEATS.clarissa_night,
      pose: walking ? "walk_stride" : "idle_relaxed",
      upperPose: "two_hand_hold_prop",
      held: "flashlight",
      walkPhase: (t * 0.8) % 1,
      facing,
      lookX: facing * 0.6,
      light: L_FLASH,
      fallbackExpr: "worried_grimace",
      baseTilt: -4,
    },
    b.env.keyLightPos
  );

  const hand = flashlightHandPos(pos, 1.62, cam, facing);
  const target = b.env.doorGap.clone().add(v3(Math.sin(t * 2.1) * 0.08, Math.sin(t * 1.3) * 0.06 - 0.15, 0));
  const dir = target.clone().sub(hand).normalize();
  b.torch.group.visible = torchOn;
  const kBeam = shot.id === 14 ? 1.0 : shot.id === 15 ? 0.6 : 0.35;
  b.torch.aim(hand.clone().addScaledVector(dir, 0.22), target, 70, 0, kBeam);

  return (
    <>
      <primitive object={b.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={0.9}
        bloomThreshold={1.15}
        bloomRadius={0.75}
        vignetteDarkness={0.6}
      />
    </>
  );
};

// ================================================================ ACT: the basement
const BasementAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera } = useThree();
  const b = useMemo(() => {
    const env = buildBasementEnvironment();
    const c = new CharacterRig2D(CLARISSA_NIGHT).setCardGain(0.8);
    const fig = new CharacterRig2D(FIGURE);
    fig.setPosition(BASEMENT.figurePos.x, 0, BASEMENT.figurePos.z);
    const torch = createFlashlight("#fff0d2", 22, 0.42);
    const root = new THREE.Group();
    root.add(env.group, c.group, fig.group, torch.group);
    return { env, c, fig, torch, root };
  }, []);
  useSceneSetup("basement_dark", "#030404", ["#060908", 4, 13], () => {
    b.env.dispose();
    b.c.dispose();
    b.fig.dispose();
    b.torch.dispose();
  });
  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);
  b.env.update(frame, FPS);
  const t = frame / FPS;

  let pos: THREE.Vector3;
  let walking = false;
  let facing: -1 | 0 | 1 = 1;
  let target: THREE.Vector3;
  if (shot.id === 17) {
    // Descending the creaking stairs, one tread at a time
    const steps = clamp01((frame - 1163) / 71) * 4;
    const i0 = 2 + Math.floor(steps);
    const fr = ease(steps - Math.floor(steps));
    const p0 = stairTread(i0);
    const p1 = stairTread(Math.min(10, i0 + 1));
    pos = p0.clone().lerp(p1, fr);
    walking = true;
    facing = 1;
    target = v3(-2.35, 0.0, -1.4);
  } else if (shot.id === 18) {
    pos = v3(-2.3, 0, -0.35);
    facing = 1;
    const u = ease((frame - 1234) / 73);
    target = v3(lerp(-1.7, 1.9, u), lerp(0.5, 0.45, u), lerp(-2.6, -1.4, u));
  } else if (shot.id === 19) {
    pos = v3(-2.0, 0, -0.3);
    const u = ease((frame - 1307) / 53);
    target = v3(lerp(1.4, 2.6, u), 0.45, lerp(-0.4, -2.0, u));
  } else if (shot.id === 20) {
    pos = v3(-2.0, 0, -0.3);
    target = v3(-1.55, 1.15 + Math.sin(t * 2) * 0.1, -3.9);
  } else {
    pos = v3(0.0, 0, 0.55);
    facing = -1;
    const u = ease((frame - 1407) / 22);
    target = v3(lerp(1.2, 0.15, u), lerp(0.6, 1.35, u), -2.8);
  }
  b.c.setPosition(pos.x, pos.y, pos.z);
  b.c.group.visible = shot.id === 17 || shot.id === 18 || shot.id === 21;
  b.fig.group.visible = shot.id === 21;

  const hand = flashlightHandPos(pos, 1.62, cam, facing);
  const dir = target.clone().sub(hand).normalize();
  // Nervous hand jitter + dying-battery flicker on the reveal
  target.add(v3(Math.sin(t * 9.1) * 0.025, Math.sin(t * 7.3) * 0.02, 0));
  let flicker = 0;
  if (frame >= 1442) {
    const k = frame - 1442;
    flicker = [0, 0.9, 0.2, 0, 0.95, 0.95, 0.3, 0, 0, 0.85, 0.1, 0, 0, 0, 0.9, 0.9, 0.9, 0.4, 0][k % 19] ?? 0;
  }
  const reach = target.distanceTo(hand);
  const power = 110 * Math.max(0.18, Math.min(1, Math.pow(reach / 4.2, 1.6)));
  const kBeam = ({ 17: 0.2, 18: 1.6, 19: 0.35, 20: 0.3, 21: 0.28 } as Record<number, number>)[shot.id] ?? 1;
  b.torch.aim(hand.clone().addScaledVector(dir, 0.22), target, power, flicker, kBeam);

  drive(
    b.c,
    cam,
    frame,
    {
      seed: 57,
      beats: DIALOGUE_BEATS.clarissa_night,
      pose: walking ? "walk_stride" : "idle_relaxed",
      upperPose: "two_hand_hold_prop",
      held: "flashlight",
      walkPhase: (t * 0.7) % 1,
      facing,
      lookX: facing * 0.6,
      light: L_BASEMENT,
      fallbackExpr: "worried_grimace",
      baseTilt: -5,
    },
    b.env.keyLightPos
  );
  drive(
    b.fig,
    cam,
    frame,
    {
      seed: 99,
      beats: [],
      pose: "idle_relaxed",
      facing: 0,
      light: L_BASEMENT,
      fallbackExpr: "deadpan_half_lid",
    },
    b.torch.spot.position
  );
  // The figure never shadows the wall it stands against: its silhouette must read against the lit wall
  b.fig.group.traverse((o) => (o.castShadow = false));

  return (
    <>
      <primitive object={b.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={1.0}
        bloomThreshold={1.15}
        bloomRadius={0.78}
        vignetteDarkness={0.62}
      />
    </>
  );
};

// ================================================================ composition
const CAPTION_WORDS: WordTiming[] = CLARISSA_WORDS.map((w) =>
  /^(kaskas|tok)/i.test(w.w) ? { ...w, speaker: "fx" } : w
);

export const ClarissaPart1: React.FC = () => {
  const frame = useCurrentFrame();
  const shot = findShot(frame);

  let flash = 0;
  for (const ff of FLASH_FRAMES) {
    if (frame >= ff && frame < ff + 5) flash = [0.95, 0.75, 0.45, 0.22, 0.08][frame - ff];
  }
  let dip = 0;
  for (const df of DIP_FRAMES) {
    if (frame >= df - 4 && frame < df) dip = [0.25, 0.5, 0.75, 0.92][frame - (df - 4)];
    if (frame >= df && frame < df + 6) dip = [1, 0.85, 0.65, 0.45, 0.25, 0.1][frame - df];
  }
  const blackout = frame >= BLACKOUT_FRAME;

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas
        width={WIDTH}
        height={HEIGHT}
        shadows="percentage"
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 40, near: 0.08, far: 200 }}
      >
        {shot.scene === "house_night" && <HouseAct key="night" shot={shot} frame={frame} mood="night" />}
        {(shot.scene === "house_day" || shot.scene === "house_day_river") && (
          <HouseAct key="day" shot={shot} frame={frame} mood="day" />
        )}
        {shot.scene === "bedroom_night" && <BedroomAct shot={shot} frame={frame} />}
        {shot.scene === "kitchen" && <KitchenAct shot={shot} frame={frame} />}
        {shot.scene === "basement" && <BasementAct shot={shot} frame={frame} />}
      </ThreeCanvas>
      {flash > 0 && <AbsoluteFill style={{ background: "#fffaf0", opacity: flash }} />}
      {dip > 0 && <AbsoluteFill style={{ background: "#000", opacity: dip }} />}
      {blackout && <AbsoluteFill style={{ background: "#000" }} />}
      {!blackout && <PopCaptions words={CAPTION_WORDS} bottomPct={17.0} />}
    </AbsoluteFill>
  );
};
