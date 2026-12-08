// HapunanShort: "Ang Hapunan sa Dulo ng Eskinita" (Part 1) — 50-second (1,500 frames @ 30fps, 720x1280)
// Three.js + Remotion production. High-DPI 2D outlined character rigs (Ran the hungry student & the
// quick-footed Ginang) inside three detailed PBR 3D worlds (morning bedroom -> dusk eskinita -> karinderya)
// with Thin-Lens Bokeh DOF + Selective HDR Bloom + ACES Filmic + Camera Director + 1–2 word captions.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { CharacterRig2D } from "../characters/CharacterRig2D";
import { evaluateMicroAnim } from "../characters/poseSolver";
import { CharacterAppearance, LightShading2D } from "../characters/types";
import { PopCaptions } from "../overlays/OverlayLayer";
import { applyCameraState, DirectorShot, evaluateShotCamera, V3 } from "./cameraDirector";
import { buildEskinitaDuskEnvironment, ESKINITA_SIDEWALK_Y } from "./environments/EskinitaDuskEnv";
import {
  buildKarinderyaEnvironment,
  KARINDERYA_KITCHEN_DOOR,
  KARINDERYA_RAN_STOOL,
  KARINDERYA_STOOL_SEAT_Y,
} from "./environments/KarinderyaEnv";
import { buildMoodyRoomEnvironment, ROOM_BED_SEAT_Y } from "./environments/MoodyRoomEnv";
import { createProceduralEnvMap } from "./pbrTextures";
import { CinematicPostFX } from "./postfx";
import {
  DIALOGUE_BEATS,
  FLASH_FRAMES,
  FPS,
  HAPUNAN_SHOTS,
  HAPUNAN_WORDS,
  HEIGHT,
  TOTAL_FRAMES,
  WIDTH,
} from "./hapunanStory";

export const HAPUNAN_FRAMES = TOTAL_FRAMES;

function findShot(frame: number): DirectorShot {
  return HAPUNAN_SHOTS.find((s) => frame >= s.a && frame < s.b) ?? HAPUNAN_SHOTS[HAPUNAN_SHOTS.length - 1];
}

/** Eased 0..1 progress of `frame` between frames a and b. */
function progress(frame: number, a: number, b: number): number {
  const u = Math.max(0, Math.min(1, (frame - a) / Math.max(1, b - a)));
  return u * u * (3 - 2 * u) * 0.6 + u * 0.4;
}

function lerp3(from: V3, to: V3, u: number): V3 {
  return [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u, from[2] + (to[2] - from[2]) * u];
}

const walkPhase = (frame: number, stride = 9) => ((frame % stride) + stride) / stride - 1 + 1e-6;

// ---------------- Characters ----------------
const RAN_APPEARANCE: CharacterAppearance = {
  id: "ran",
  outfit: "collared_shirt",
  outfitColor: "#f3f3f0",
  outfitSecondary: "#24365c",
  outfitAccent: "#c73b3b",
  hair: "dome_short",
  hairColor: "#1a1410",
  heightMeters: 1.7,
};

const GINANG_APPEARANCE: CharacterAppearance = {
  id: "ginang",
  outfit: "patterned_robe",
  outfitColor: "#b85d8c",
  outfitSecondary: "#6b2f52",
  outfitAccent: "#f1d28a",
  hair: "bun",
  hairColor: "#cfcac2",
  eyewear: "round_glasses",
  sunglassTint: "#2a3a4a",
  heightMeters: 1.56,
};

// ---------------- ACT 1: MORNING BEDROOM ----------------
const RoomAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildMoodyRoomEnvironment();
    const ran = new CharacterRig2D(RAN_APPEARANCE);
    const root = new THREE.Group();
    root.add(env.group, ran.group);
    return { env, ran, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "moody_blue_room");
    scene.environment = envMap;
    scene.background = new THREE.Color("#102140");
    scene.fog = new THREE.Fog("#162c54", 6.5, 18);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.ran.dispose();
    };
  }, [gl, scene, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  const anim = evaluateMicroAnim(frame, FPS, {
    seed: 7,
    speakerId: "ran",
    words: HAPUNAN_WORDS,
    beats: DIALOGUE_BEATS.ran,
    baseHeadTiltDeg: 6,
    baseTorsoLeanDeg: 4,
  });

  const light: LightShading2D = {
    lightAngleDeg: -148,
    litColor: "#ffe5a8",
    shadowColor: "#1d3d7a",
    headShadeStrength: 0.3,
    torsoShadeStrength: 0.48,
    rimColor: "#ffcf6e",
    rimStrength: 0.8,
    ambientTint: "#1c3c7a",
    ambientBlend: 0.06,
  };

  let pos: V3;
  let sitting = false;
  if (shot.id === 1) {
    pos = [-0.02, ROOM_BED_SEAT_Y + 0.03, 0.28];
    sitting = true;
  } else if (shot.id === 2) {
    pos = lerp3([0.3, 0, 0.9], [1.6, 0, 1.15], progress(frame, shot.a, shot.b));
  } else {
    pos = lerp3([1.5, 0, 1.0], [2.75, 0, 1.4], progress(frame, shot.a, shot.b));
  }
  bundle.ran.setPosition(pos[0], pos[1], pos[2]);

  bundle.ran.update(
    cam,
    sitting
      ? {
          pose: "sitting_bent_knees",
          upperPose: "idle_relaxed",
          expression: anim.expressionOverride ?? "surprised_wide",
          phoneme: anim.phoneme,
          facing: 1,
          lookX: 0.3,
          lookY: -0.2,
          headTiltDeg: anim.headTiltDeg,
          torsoLeanDeg: anim.torsoLeanDeg,
          breathOffset: anim.breathOffset,
          browBounce: anim.browBounce,
          blink: anim.blink,
          anchorMode: "seat",
          light,
        }
      : {
          pose: "walk_stride",
          expression: anim.expressionOverride ?? "worried_grimace",
          phoneme: anim.phoneme,
          facing: 1,
          lookX: 0.45,
          walkPhase: walkPhase(frame, 8),
          gestureSide: 1,
          headTiltDeg: anim.headTiltDeg,
          torsoLeanDeg: anim.torsoLeanDeg + 4,
          breathOffset: anim.breathOffset,
          browBounce: anim.browBounce,
          blink: anim.blink,
          light,
        },
    bundle.env.keyLightPos
  );

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={0.8}
        bloomThreshold={1.16}
        bloomRadius={0.72}
      />
    </>
  );
};

// ---------------- ACT 2: DUSK ESKINITA ----------------
const StreetAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildEskinitaDuskEnvironment();
    const ran = new CharacterRig2D(RAN_APPEARANCE);
    const root = new THREE.Group();
    root.add(env.group, ran.group);
    return { env, ran, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "dusk_gold");
    scene.environment = envMap;
    scene.background = new THREE.Color("#2a2446");
    scene.fog = new THREE.Fog("#463a5e", 12, 46);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.ran.dispose();
    };
  }, [gl, scene, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  const anim = evaluateMicroAnim(frame, FPS, {
    seed: 7,
    speakerId: "ran",
    words: HAPUNAN_WORDS,
    beats: DIALOGUE_BEATS.ran,
    baseHeadTiltDeg: 6,
    baseTorsoLeanDeg: 4,
  });

  const light: LightShading2D = {
    lightAngleDeg: -150,
    litColor: "#ffc78a",
    shadowColor: "#3b2e5a",
    headShadeStrength: 0.26,
    torsoShadeStrength: 0.44,
    rimColor: "#ff9a4a",
    rimStrength: 0.55,
    ambientTint: "#4a3d66",
    ambientBlend: 0.07,
  };

  const Y = ESKINITA_SIDEWALK_Y;
  let pos: V3 = [-0.95, Y, 0.25];
  let walking = false;
  let facing: -1 | 0 | 1 = 1;
  let lookX = 0.2;
  let pose: "walk_stride" | "hand_on_hip" | "idle_relaxed" | "two_hand_hold_prop" = "idle_relaxed";

  if (shot.id === 4) {
    pos = lerp3([-2.7, Y, 0.3], [-1.55, Y, 0.3], progress(frame, shot.a, shot.b));
    walking = true;
  } else if (shot.id === 5) {
    const stopF = shot.a + 48;
    pos = lerp3([-1.65, Y, 0.3], [-0.95, Y, 0.25], progress(frame, shot.a, stopF));
    walking = frame < stopF;
    pose = walking ? "walk_stride" : "hand_on_hip";
    lookX = -0.3;
  } else if (shot.id === 6) {
    pose = "hand_on_hip";
    facing = -1;
    lookX = -0.35;
    pos = [-0.95, Y, 0.25];
  } else if (shot.id === 7) {
    // Pure environment beat: the hidden kainan glowing at the end of the alley (Ran is off-frame, walking over)
    pos = [-0.3, Y, 0.3];
    walking = true;
  } else if (shot.id === 8) {
    const stopF = shot.a + 48;
    pos = lerp3([1.0, Y, 0.3], [1.5, Y, -0.5], progress(frame, shot.a, stopF));
    walking = frame < stopF;
    pose = walking ? "walk_stride" : "idle_relaxed";
    lookX = 0.4;
  } else if (shot.id === 9) {
    pos = [1.5, Y, -0.5];
    pose = "two_hand_hold_prop"; // both ball hands clutch the growling stomach
    lookX = frame < 690 ? -0.3 : 0.35;
  } else if (shot.id === 10) {
    pos = lerp3([1.6, Y, -0.7], [2.45, Y, -2.9], progress(frame, shot.a, shot.b));
    walking = true;
  }
  if (walking) pose = "walk_stride";
  bundle.ran.setPosition(pos[0], pos[1], pos[2]);

  bundle.ran.update(
    cam,
    {
      pose,
      heldProp: "none",
      expression: anim.expressionOverride ?? "deadpan_half_lid",
      phoneme: anim.phoneme,
      facing,
      lookX,
      walkPhase: walking ? walkPhase(frame, 9) : 0,
      gestureSide: -1,
      headTiltDeg: anim.headTiltDeg,
      torsoLeanDeg: anim.torsoLeanDeg + (walking ? 3 : 0),
      breathOffset: anim.breathOffset,
      browBounce: anim.browBounce,
      blink: anim.blink,
      light,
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
        bloomThreshold={1.15}
        bloomRadius={0.74}
      />
    </>
  );
};

// ---------------- ACT 3: THE KARINDERYA ----------------
const KainanAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildKarinderyaEnvironment();
    const ran = new CharacterRig2D(RAN_APPEARANCE);
    const ginang = new CharacterRig2D(GINANG_APPEARANCE);
    const root = new THREE.Group();
    root.add(env.group, ran.group, ginang.group);
    return { env, ran, ginang, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "garage_night");
    scene.environment = envMap;
    scene.background = new THREE.Color("#2b2a26");
    scene.fog = new THREE.Fog("#3a3630", 9, 24);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.ran.dispose();
      bundle.ginang.dispose();
    };
  }, [gl, scene, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);
  bundle.env.tick(frame / FPS);

  const rAnim = evaluateMicroAnim(frame, FPS, {
    seed: 7,
    speakerId: "ran",
    words: HAPUNAN_WORDS,
    beats: DIALOGUE_BEATS.ran,
    baseHeadTiltDeg: 6,
    baseTorsoLeanDeg: 4,
  });
  const gAnim = evaluateMicroAnim(frame, FPS, {
    seed: 41,
    speakerId: "ginang",
    words: HAPUNAN_WORDS,
    beats: DIALOGUE_BEATS.ginang,
    baseHeadTiltDeg: -6,
    baseTorsoLeanDeg: 3,
  });

  const light: LightShading2D = {
    lightAngleDeg: -62,
    litColor: "#fff6e4",
    shadowColor: "#6a7a76",
    headShadeStrength: 0.16,
    torsoShadeStrength: 0.3,
    rimColor: "#ffd9a0",
    rimStrength: 0.25,
    ambientTint: "#d8e6df",
    ambientBlend: 0.04,
  };
  // The final stare: the practicals feel colder as the smile leaves her face
  const stareU = shot.id === 18 ? Math.min(1, (frame - shot.a) / 70) : 0;
  const ginangLight: LightShading2D =
    stareU > 0
      ? {
          ...light,
          shadowColor: "#4a5e78",
          headShadeStrength: 0.16 + 0.18 * stareU,
          torsoShadeStrength: 0.3 + 0.2 * stareU,
          rimColor: "#9fc4ff",
          rimStrength: 0.25 + 0.35 * stareU,
          ambientTint: "#8da2b8",
          ambientBlend: 0.04 + 0.14 * stareU,
        }
      : light;

  // ---- Ran ----
  const [stoolX, stoolZ] = KARINDERYA_RAN_STOOL;
  const seated = shot.id >= 14;
  let ranPos: V3 = [stoolX, KARINDERYA_STOOL_SEAT_Y + 0.02, stoolZ];
  let ranWalking = false;
  if (shot.id === 11) {
    const stopF = shot.a + 60;
    ranPos = lerp3([0.95, 0, 2.25], [0.2, 0, 1.35], progress(frame, shot.a, stopF));
    ranWalking = frame < stopF;
  } else if (shot.id === 12 || shot.id === 13) {
    ranPos = [0.2, 0, 1.35];
  }
  bundle.ran.setPosition(ranPos[0], ranPos[1], ranPos[2]);

  bundle.ran.update(
    cam,
    seated
      ? {
          pose: "sitting_bent_knees",
          upperPose: shot.id === 17 ? "point_or_present" : "idle_relaxed",
          expression: rAnim.expressionOverride ?? "deadpan_half_lid",
          phoneme: rAnim.phoneme,
          facing: 1,
          lookX: shot.id === 15 ? -0.15 : 0.4,
          lookY: shot.id === 15 || shot.id === 17 ? 0.35 : 0.0,
          gestureSide: -1,
          headTiltDeg: rAnim.headTiltDeg,
          torsoLeanDeg: rAnim.torsoLeanDeg,
          breathOffset: rAnim.breathOffset,
          browBounce: rAnim.browBounce,
          blink: rAnim.blink,
          anchorMode: "seat",
          light,
        }
      : {
          pose: ranWalking ? "walk_stride" : "idle_relaxed",
          expression: rAnim.expressionOverride ?? "surprised_wide",
          phoneme: rAnim.phoneme,
          facing: shot.id === 11 ? -1 : 1,
          lookX: shot.id === 11 ? -0.3 : 0.45,
          walkPhase: ranWalking ? walkPhase(frame, 9) : 0,
          gestureSide: 1,
          headTiltDeg: rAnim.headTiltDeg,
          torsoLeanDeg: rAnim.torsoLeanDeg,
          breathOffset: rAnim.breathOffset,
          browBounce: rAnim.browBounce,
          blink: rAnim.blink,
          light,
        },
    bundle.env.keyLightPos
  );

  // ---- Ginang (she never blinks) ----
  const [kx, kz] = KARINDERYA_KITCHEN_DOOR;
  const standPos: V3 = [0.65, 0, 0.5];
  let gPos: V3 = standPos;
  let gWalking = false;
  let gVisible = true;
  if (shot.id === 11) {
    gVisible = false;
  } else if (shot.id === 12) {
    const stopF = shot.a + 66;
    gPos = lerp3([kx, 0, kz + 0.1], standPos, progress(frame, shot.a, stopF));
    gWalking = frame < stopF;
  }
  bundle.ginang.group.visible = gVisible;
  bundle.ginang.setPosition(gPos[0], gPos[1], gPos[2]);

  const gPose = gWalking
    ? "walk_stride"
    : shot.id === 13
    ? "hand_on_hip"
    : shot.id === 14
    ? "point_or_present"
    : shot.id === 15 || shot.id === 16
    ? "two_hand_hold_prop"
    : "idle_relaxed";

  bundle.ginang.update(
    cam,
    {
      pose: gPose,
      heldProp: "none",
      expression: gAnim.expressionOverride ?? "warm_smile",
      phoneme: shot.id === 18 ? "rest" : gAnim.phoneme,
      facing: -1,
      lookX: shot.id === 18 ? 0.0 : -0.4,
      lookY: shot.id === 18 ? 0.0 : -0.15,
      walkPhase: gWalking ? walkPhase(frame, 7) : 0,
      gestureSide: -1,
      headTiltDeg: gAnim.headTiltDeg,
      torsoLeanDeg: gAnim.torsoLeanDeg,
      breathOffset: shot.id === 18 ? gAnim.breathOffset * (1 - stareU * 0.85) : gAnim.breathOffset,
      browBounce: shot.id === 18 ? 0 : gAnim.browBounce,
      blink: false,
      light: ginangLight,
    },
    bundle.env.keyLightPos
  );

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={0.72}
        bloomThreshold={1.16}
        bloomRadius={0.7}
        vignetteDarkness={0.32 + 0.3 * stareU}
      />
    </>
  );
};

export const HapunanShort: React.FC = () => {
  const frame = useCurrentFrame();
  const shot = findShot(frame);

  let flashOpacity = 0;
  for (const ff of FLASH_FRAMES) {
    if (frame >= ff && frame < ff + 4) {
      flashOpacity = [0.85, 0.6, 0.32, 0.12][frame - ff];
    }
  }

  return (
    <AbsoluteFill style={{ background: "#0b0e16" }}>
      <ThreeCanvas
        width={WIDTH}
        height={HEIGHT}
        shadows="percentage"
        gl={{
          antialias: false,
          stencil: false,
          powerPreference: "high-performance",
          // Keep the WebGL drawing buffer intact until Remotion screenshots the canvas (prevents torn/tiled frames)
          preserveDrawingBuffer: true,
          toneMappingExposure: 1.0,
        }}
        camera={{ fov: 38, near: 0.15, far: 160 }}
      >
        {shot.scene === "room" && <RoomAct shot={shot} frame={frame} />}
        {shot.scene === "eskinita" && <StreetAct shot={shot} frame={frame} />}
        {shot.scene === "karinderya" && <KainanAct shot={shot} frame={frame} />}
      </ThreeCanvas>
      {flashOpacity > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flashOpacity }} />}
      <PopCaptions words={HAPUNAN_WORDS} bottomPct={17.0} />
    </AbsoluteFill>
  );
};
