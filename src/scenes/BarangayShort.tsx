// BarangayPart2: "Ang Barangay na Nakalimot — Bahagi 2: Ang Taong Walang Alaala"
// Complete 50-second (1,500 frames @ 30fps, 720x1280) Three.js + Remotion psychological-horror short.
// High-DPI 2D outlined character rigs (Mela, Frank, Mela's double, the teacher, Kapitan Ruben) inside four
// detailed PBR 3D worlds (moonlit well, daylight classroom, dim wooden house, night barangay hall) with
// Thin-Lens Bokeh DOF + Selective HDR Bloom + ACES Filmic, the Camera Director, and centered PopCaptions
// driven by real ElevenLabs eleven_v4 Tagalog word timestamps.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { CharacterRig2D } from "../characters/CharacterRig2D";
import { evaluateMicroAnim } from "../characters/poseSolver";
import { CharacterAppearance, LightShading2D } from "../characters/types";
import { PopCaptions } from "../overlays/OverlayLayer";
import { applyCameraState, DirectorShot, evaluateShotCamera } from "./cameraDirector";
import { buildBarangayHallEnvironment } from "./environments/BarangayHallEnv";
import { buildClassroomEnvironment } from "./environments/ClassroomEnv";
import { buildWellNightEnvironment } from "./environments/WellNightEnv";
import { buildWoodHouseEnvironment } from "./environments/WoodHouseEnv";
import { createProceduralEnvMap } from "./pbrTextures";
import { CinematicPostFX } from "./postfx";
import {
  BARANGAY_SHOTS,
  CLOCK_TICK_END,
  CLOCK_TICK_START,
  CLOCK_TICK_STEP,
  DIALOGUE_BEATS,
  FLASH_FRAMES,
  FPS,
  HEIGHT,
  STORY_WORDS,
  TOTAL_FRAMES,
  WIDTH,
} from "./barangayStory";

export const BARANGAY_FRAMES = TOTAL_FRAMES;

function findShot(frame: number): DirectorShot {
  return BARANGAY_SHOTS.find((s) => frame >= s.a && frame < s.b) ?? BARANGAY_SHOTS[BARANGAY_SHOTS.length - 1];
}

const smooth = (u: number) => {
  const x = Math.max(0, Math.min(1, u));
  return x * x * (3 - 2 * x);
};
const hash01 = (n: number) => {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

// ---------------------------------------------------------------- cast
const MELA: CharacterAppearance = {
  id: "mela",
  outfit: "collared_shirt",
  outfitColor: "#f1ece0",
  outfitSecondary: "#cfc6b2",
  outfitAccent: "#8e2430",
  hair: "long_straight",
  hairColor: "#1a1412",
  heightMeters: 1.62,
};
const FRANK: CharacterAppearance = {
  id: "frank",
  outfit: "collared_shirt",
  outfitColor: "#8d979e",
  outfitSecondary: "#5f6a72",
  outfitAccent: "#3b4a56",
  hair: "messy_spiky",
  hairColor: "#17120f",
  heightMeters: 1.74,
};
const DOUBLE: CharacterAppearance = {
  ...MELA,
  id: "double",
  headColor: "#e6e6ec",
  outfitColor: "#d9d4c8",
  outfitSecondary: "#b8b1a2",
};
const TEACHER: CharacterAppearance = {
  id: "teacher",
  outfit: "collared_shirt",
  outfitColor: "#4b6f9c",
  outfitSecondary: "#2f4a6b",
  outfitAccent: "#e4c56e",
  hair: "bun",
  hairColor: "#2a1a12",
  eyewear: "round_glasses",
  heightMeters: 1.65,
};
const KAPITAN: CharacterAppearance = {
  id: "kapitan",
  outfit: "collared_shirt",
  outfitColor: "#dccfa6",
  outfitSecondary: "#b7a77c",
  outfitAccent: "#6b4d2c",
  hair: "parted",
  hairColor: "#8c8884",
  facialHair: "mustache_bushy",
  facialHairColor: "#6e6a66",
  heightMeters: 1.72,
};

// ---------------------------------------------------------------- scene-matched 2D edge shading
const WELL_LIGHT: LightShading2D = {
  lightAngleDeg: -52,
  litColor: "#dfe8ff",
  shadowColor: "#111a30",
  headShadeStrength: 0.3,
  torsoShadeStrength: 0.46,
  rimColor: "#a4bbff",
  rimStrength: 0.5,
  ambientTint: "#141c33",
  ambientBlend: 0.1,
};
const CLASS_LIGHT: LightShading2D = {
  lightAngleDeg: -132,
  litColor: "#fff6e6",
  shadowColor: "#5a5040",
  headShadeStrength: 0.2,
  torsoShadeStrength: 0.34,
  rimColor: "#ffe9b8",
  rimStrength: 0.45,
  ambientTint: "#e8dcc0",
  ambientBlend: 0.03,
};
const HOUSE_LIGHT: LightShading2D = {
  lightAngleDeg: -82,
  litColor: "#ffe0b0",
  shadowColor: "#2a180e",
  headShadeStrength: 0.3,
  torsoShadeStrength: 0.46,
  rimColor: "#ffb870",
  rimStrength: 0.5,
  ambientTint: "#3a2414",
  ambientBlend: 0.1,
};
const HALL_LIGHT: LightShading2D = {
  lightAngleDeg: -140,
  litColor: "#d6e2ff",
  shadowColor: "#161a2c",
  headShadeStrength: 0.32,
  torsoShadeStrength: 0.48,
  rimColor: "#aebcff",
  rimStrength: 0.55,
  ambientTint: "#1a1e30",
  ambientBlend: 0.12,
};

type Anim = ReturnType<typeof evaluateMicroAnim>;
const micro = (frame: number, seed: number, id: string, baseTilt: number, baseLean: number): Anim =>
  evaluateMicroAnim(frame, FPS, {
    seed,
    speakerId: id,
    words: STORY_WORDS,
    beats: DIALOGUE_BEATS[id],
    baseHeadTiltDeg: baseTilt,
    baseTorsoLeanDeg: baseLean,
  });

// ================================================================ ACT 1: MOONLIT WELL
const WellAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();
  const bundle = useMemo(() => {
    const env = buildWellNightEnvironment();
    const mela = new CharacterRig2D(MELA).setPosition(-0.42, 0, 0.5);
    const frank = new CharacterRig2D(FRANK).setPosition(0.45, 0, 0.35);
    const dbl = new CharacterRig2D(DOUBLE).setPosition(-0.55, 0, -2.0);
    const root = new THREE.Group();
    root.add(env.group, mela.group, frank.group, dbl.group);
    return { env, mela, frank, dbl, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "moonlit_night");
    scene.environment = envMap;
    scene.background = new THREE.Color("#070a14");
    scene.fog = new THREE.Fog("#0b1222", 5.5, 34);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.mela.dispose();
      bundle.frank.dispose();
      bundle.dbl.dispose();
    };
  }, [gl, scene, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  // The double slides backward into the dark behind the well during shot 4 (no footsteps, no walking)
  const u = smooth((frame - 201) / 87);
  const dz = -2.0 - 2.7 * u;
  const dx = -0.55 + 0.35 * u;
  bundle.dbl.setPosition(dx, 0, dz);

  const mA = micro(frame, 11, "mela", -4, 3);
  const fA = micro(frame, 23, "frank", 6, -3);
  const dA = micro(frame, 41, "double", 0, 0);

  bundle.mela.update(
    cam,
    {
      pose: "idle_relaxed",
      expression: mA.expressionOverride ?? "worried_grimace",
      phoneme: mA.phoneme,
      facing: 1,
      lookX: shot.id === 1 ? -0.55 : 0.3,
      lookY: shot.id === 1 ? 0.1 : 0,
      headTiltDeg: mA.headTiltDeg,
      torsoLeanDeg: mA.torsoLeanDeg,
      breathOffset: mA.breathOffset,
      browBounce: mA.browBounce,
      blink: mA.blink,
      light: WELL_LIGHT,
    },
    bundle.env.keyLightPos
  );
  bundle.frank.update(
    cam,
    {
      pose: shot.id === 4 ? "point_or_present" : "idle_relaxed",
      expression: fA.expressionOverride ?? "worried_grimace",
      phoneme: fA.phoneme,
      facing: -1,
      lookX: -0.5,
      gestureSide: -1,
      headTiltDeg: fA.headTiltDeg,
      torsoLeanDeg: fA.torsoLeanDeg,
      breathOffset: fA.breathOffset,
      browBounce: fA.browBounce,
      blink: fA.blink,
      light: { ...WELL_LIGHT, lightAngleDeg: -120 },
    },
    bundle.env.keyLightPos
  );
  bundle.dbl.update(
    cam,
    {
      pose: "idle_relaxed",
      expression: dA.expressionOverride ?? "deadpan_half_lid",
      phoneme: dA.phoneme,
      facing: 0,
      lookX: 0.15,
      lookY: -0.05,
      headTiltDeg: dA.headTiltDeg,
      torsoLeanDeg: 0,
      breathOffset: 0,
      browBounce: 0,
      blink: false, // she never blinks
      light: { ...WELL_LIGHT, headShadeStrength: 0.42, ambientTint: "#0e1324", ambientBlend: 0.22 + 0.5 * u, rimStrength: 0.7 },
    },
    bundle.env.keyLightPos
  );

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={0.9}
        bloomThreshold={1.16}
        bloomRadius={0.74}
        vignetteDarkness={0.46}
      />
    </>
  );
};

// ================================================================ ACT 2: DAYLIGHT CLASSROOM
const ClassAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();
  const bundle = useMemo(() => {
    const env = buildClassroomEnvironment();
    const teacher = new CharacterRig2D(TEACHER).setPosition(1.15, 0, -1.35);
    const mela = new CharacterRig2D(MELA).setPosition(-0.55, 0, -0.75);
    const frank = new CharacterRig2D(FRANK).setPosition(-1.15, 0, -0.3);
    const root = new THREE.Group();
    root.add(env.group, teacher.group, mela.group, frank.group);
    return { env, teacher, mela, frank, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "daylight_classroom");
    scene.environment = envMap;
    scene.background = new THREE.Color("#cfd9e4");
    scene.fog = new THREE.Fog("#d9dfe6", 9, 30);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.teacher.dispose();
      bundle.mela.dispose();
      bundle.frank.dispose();
    };
  }, [gl, scene, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  // Walk in from the right during shot 5, then stop in front of the teacher
  const walkU = smooth((frame - 288) / 66);
  const walking = frame < 352;
  bundle.mela.setPosition(-1.35 + 0.8 * walkU, 0, -0.75);
  bundle.frank.setPosition(-1.95 + 0.8 * walkU, 0, -0.3);
  const phase = ((frame - 288) / 14) % 1;

  const tA = micro(frame, 31, "teacher", -3, 2);
  const mA = micro(frame, 11, "mela", -4, 3);
  const fA = micro(frame, 23, "frank", 6, -3);

  bundle.teacher.update(
    cam,
    {
      pose: "hand_on_hip",
      heldProp: "clipboard",
      expression: tA.expressionOverride ?? "warm_smile",
      phoneme: tA.phoneme,
      facing: -1,
      lookX: -0.45,
      gestureSide: 1,
      headTiltDeg: tA.headTiltDeg,
      torsoLeanDeg: tA.torsoLeanDeg,
      breathOffset: tA.breathOffset,
      browBounce: tA.browBounce,
      blink: tA.blink,
      light: { ...CLASS_LIGHT, lightAngleDeg: -150 },
    },
    bundle.env.keyLightPos
  );
  bundle.mela.update(
    cam,
    {
      pose: walking ? "walk_stride" : "point_or_present",
      walkPhase: phase,
      expression: mA.expressionOverride ?? "worried_grimace",
      phoneme: mA.phoneme,
      facing: 1,
      lookX: 0.45,
      gestureSide: 1,
      headTiltDeg: mA.headTiltDeg,
      torsoLeanDeg: mA.torsoLeanDeg,
      breathOffset: mA.breathOffset,
      browBounce: mA.browBounce,
      blink: mA.blink,
      light: CLASS_LIGHT,
    },
    bundle.env.keyLightPos
  );
  bundle.frank.update(
    cam,
    {
      pose: walking ? "walk_stride" : "hand_on_hip",
      walkPhase: (phase + 0.5) % 1,
      expression: fA.expressionOverride ?? "deadpan_half_lid",
      phoneme: fA.phoneme,
      facing: 1,
      lookX: 0.4,
      gestureSide: -1,
      headTiltDeg: fA.headTiltDeg,
      torsoLeanDeg: fA.torsoLeanDeg,
      breathOffset: fA.breathOffset,
      browBounce: fA.browBounce,
      blink: fA.blink,
      light: CLASS_LIGHT,
    },
    bundle.env.keyLightPos
  );

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={0.55}
        bloomThreshold={1.18}
        bloomRadius={0.6}
        vignetteDarkness={0.26}
      />
    </>
  );
};

// ================================================================ ACT 3: DIM WOODEN HOUSE
const HouseAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();
  const bundle = useMemo(() => {
    const env = buildWoodHouseEnvironment();
    const mela = new CharacterRig2D(MELA).setPosition(-1.55, 0, -0.1);
    const frank = new CharacterRig2D(FRANK).setPosition(-0.9, 0, -0.9);
    const root = new THREE.Group();
    root.add(env.group, mela.group, frank.group);
    return { env, mela, frank, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "dim_wood_room");
    scene.environment = envMap;
    scene.background = new THREE.Color("#0c0906");
    scene.fog = new THREE.Fog("#140e09", 6, 20);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.mela.dispose();
      bundle.frank.dispose();
    };
  }, [gl, scene, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  const kitchen = frame >= 662; // "Nang gabing iyon" — later that night, Mela alone in her kitchen
  const macro = frame >= 592 && frame < 662;
  if (kitchen) bundle.mela.setPosition(0.3, 0, -0.35);
  else if (macro) bundle.mela.setPosition(-1.2, 0, 0.4);
  else bundle.mela.setPosition(-1.55, 0, -0.1);
  bundle.frank.group.visible = !kitchen;
  bundle.env.glassGroup.visible = frame >= 744;
  const spiralPhase = frame < 700 ? 0 : Math.min(1, (frame - 700) / 70);
  bundle.env.setSpiral(spiralPhase, frame * 0.11);

  const mA = micro(frame, 11, "mela", -4, 3);
  const fA = micro(frame, 23, "frank", 6, -3);

  bundle.mela.update(
    cam,
    {
      pose: kitchen ? (frame >= 744 ? "idle_relaxed" : "two_hand_hold_prop") : "point_or_present",
      heldProp: kitchen && frame < 744 ? "water_glass" : "none",
      expression: mA.expressionOverride ?? "worried_grimace",
      phoneme: mA.phoneme,
      facing: kitchen ? 0 : -1,
      lookX: kitchen ? 0 : -0.5,
      lookY: kitchen ? 0.35 : 0.05,
      gestureSide: -1,
      headTiltDeg: mA.headTiltDeg,
      torsoLeanDeg: mA.torsoLeanDeg,
      breathOffset: mA.breathOffset,
      browBounce: mA.browBounce,
      blink: mA.blink,
      light: HOUSE_LIGHT,
    },
    bundle.env.keyLightPos
  );
  bundle.frank.update(
    cam,
    {
      pose: "idle_relaxed",
      expression: fA.expressionOverride ?? "worried_grimace",
      phoneme: fA.phoneme,
      facing: -1,
      lookX: -0.5,
      headTiltDeg: fA.headTiltDeg,
      torsoLeanDeg: fA.torsoLeanDeg,
      breathOffset: fA.breathOffset,
      browBounce: fA.browBounce,
      blink: fA.blink,
      light: { ...HOUSE_LIGHT, lightAngleDeg: -60 },
    },
    bundle.env.keyLightPos
  );

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={0.85}
        bloomThreshold={1.16}
        bloomRadius={0.7}
        vignetteDarkness={0.48}
      />
    </>
  );
};

// ================================================================ ACT 4: NIGHT BARANGAY HALL
const HallAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();
  const bundle = useMemo(() => {
    const env = buildBarangayHallEnvironment();
    const kapitan = new CharacterRig2D(KAPITAN).setPosition(1.75, 0, -2.0);
    const frank = new CharacterRig2D(FRANK).setPosition(-0.25, 0, -0.55);
    const mela = new CharacterRig2D(MELA).setPosition(0.75, 0, -0.4);
    const dbl = new CharacterRig2D(DOUBLE).setPosition(env.doorPos.x + 0.05, 0, env.doorPos.z);
    const root = new THREE.Group();
    root.add(env.group, kapitan.group, frank.group, mela.group, dbl.group);
    return { env, kapitan, frank, mela, dbl, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "moonlit_night");
    scene.environment = envMap;
    scene.background = new THREE.Color("#06080f");
    scene.fog = new THREE.Fog("#0a0e1a", 7, 40);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.kapitan.dispose();
      bundle.frank.dispose();
      bundle.mela.dispose();
      bundle.dbl.dispose();
    };
  }, [gl, scene, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  // Clock: frozen at 12:15 until the ledger reveal, then the hands tick BACKWARD, then every clock stops
  let ticks = 0;
  if (frame >= CLOCK_TICK_START) {
    ticks = Math.floor((Math.min(frame, CLOCK_TICK_END) - CLOCK_TICK_START) / CLOCK_TICK_STEP) + 1;
  }
  bundle.env.setClockTime(12.25 - ticks * (2 / 60));

  // Bulb flicker: gentle hum, with dropouts while the clock runs backward and when the double appears
  const h = hash01(frame);
  const unstable = frame >= CLOCK_TICK_START - 6 || false;
  let flicker = 0.92 + 0.08 * Math.sin(frame * 0.9);
  if (unstable && h < 0.07) flicker = 0.3;
  if (frame >= 1338 && frame < 1352) flicker = 0.25 + 0.5 * hash01(frame * 3);
  bundle.env.setBulb(flicker);

  const dblVisible = frame >= 1338;
  bundle.dbl.group.visible = dblVisible;

  // During the two ledger inserts (shots 13 & 16) Mela and Frank step aside so the lens is not blocked
  const ledgerInsert = (frame >= 900 && frame < 948) || (frame >= 1110 && frame < 1215);
  bundle.frank.setPosition(ledgerInsert ? -0.6 : -0.25, 0, ledgerInsert ? -0.7 : -0.55);
  bundle.mela.setPosition(ledgerInsert ? 1.1 : 0.75, 0, ledgerInsert ? -0.5 : -0.4);

  const kA = micro(frame, 53, "kapitan", -5, 2);
  const fA = micro(frame, 23, "frank", 6, -3);
  const mA = micro(frame, 11, "mela", -4, 3);
  const dA = micro(frame, 41, "double", 0, 0);

  const frankTurned = frame >= 1215;
  bundle.kapitan.update(
    cam,
    {
      pose: "hand_on_hip",
      heldProp: frame < 900 ? "clipboard" : "none",
      expression: kA.expressionOverride ?? "deadpan_half_lid",
      phoneme: kA.phoneme,
      facing: -1,
      lookX: -0.4,
      gestureSide: 1,
      headTiltDeg: kA.headTiltDeg,
      torsoLeanDeg: kA.torsoLeanDeg,
      breathOffset: kA.breathOffset,
      browBounce: kA.browBounce,
      blink: kA.blink,
      light: HALL_LIGHT,
    },
    bundle.env.keyLightPos
  );
  bundle.frank.update(
    cam,
    {
      pose: frankTurned ? "idle_relaxed" : "point_or_present",
      expression: fA.expressionOverride ?? "deadpan_half_lid",
      phoneme: fA.phoneme,
      facing: 1,
      lookX: frankTurned ? 0.5 : 0.35,
      lookY: frankTurned ? 0 : 0.3,
      gestureSide: 1,
      headTiltDeg: fA.headTiltDeg,
      torsoLeanDeg: fA.torsoLeanDeg,
      breathOffset: fA.breathOffset,
      browBounce: fA.browBounce,
      blink: fA.blink,
      light: HALL_LIGHT,
    },
    bundle.env.keyLightPos
  );
  bundle.mela.update(
    cam,
    {
      pose: "two_hand_hold_prop",
      heldProp: "notebook",
      expression: mA.expressionOverride ?? "worried_grimace",
      phoneme: mA.phoneme,
      facing: -1,
      lookX: frame >= 1338 ? 0.6 : -0.45,
      lookY: frame >= 900 && frame < 1008 ? 0.3 : 0,
      headTiltDeg: mA.headTiltDeg,
      torsoLeanDeg: mA.torsoLeanDeg,
      breathOffset: mA.breathOffset,
      browBounce: mA.browBounce,
      blink: mA.blink,
      light: { ...HALL_LIGHT, lightAngleDeg: -150 },
    },
    bundle.env.keyLightPos
  );
  bundle.dbl.update(
    cam,
    {
      pose: "idle_relaxed",
      expression: "deadpan_half_lid",
      phoneme: "rest",
      facing: -1,
      lookX: -0.5,
      headTiltDeg: dA.headTiltDeg,
      torsoLeanDeg: 0,
      breathOffset: 0,
      browBounce: 0,
      blink: false,
      light: { ...HALL_LIGHT, lightAngleDeg: 180, headShadeStrength: 0.45, ambientTint: "#0a0c16", ambientBlend: 0.4, rimStrength: 0.2 },
    },
    bundle.env.keyLightPos
  );

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={0.88}
        bloomThreshold={1.16}
        bloomRadius={0.72}
        vignetteDarkness={0.5}
      />
    </>
  );
};

export const BarangayShort: React.FC = () => {
  const frame = useCurrentFrame();
  const shot = findShot(frame);

  let flashOpacity = 0;
  for (const ff of FLASH_FRAMES) {
    if (frame >= ff && frame < ff + 4) {
      flashOpacity = [0.8, 0.55, 0.28, 0.1][frame - ff];
    }
  }

  return (
    <AbsoluteFill style={{ background: "#06070c" }}>
      <ThreeCanvas
        width={WIDTH}
        height={HEIGHT}
        shadows="percentage"
        gl={{
          antialias: false,
          stencil: false,
          powerPreference: "high-performance",
          toneMappingExposure: 1.0,
        }}
        camera={{ fov: 38, near: 0.15, far: 200 }}
      >
        {shot.scene === "well" && <WellAct shot={shot} frame={frame} />}
        {shot.scene === "classroom" && <ClassAct shot={shot} frame={frame} />}
        {shot.scene === "house" && <HouseAct shot={shot} frame={frame} />}
        {shot.scene === "hall" && <HallAct shot={shot} frame={frame} />}
      </ThreeCanvas>
      {flashOpacity > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flashOpacity }} />}
      <PopCaptions words={STORY_WORDS} bottomPct={17.0} />
    </AbsoluteFill>
  );
};
