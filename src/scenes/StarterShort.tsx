// StarterShort: complete 50-second (1,500 frames @ 30fps, 720x1280) Three.js + Remotion production template.
// Combines high-DPI 2D outlined character rigs + 2-bone IK/FK micro-animation + detailed 3D PBR environments
// + Thin-Lens Bokeh DOF + Selective HDR Bloom + ACES Filmic + Camera Director + centered 1–2 word PopCaptions.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { CharacterRig2D } from "../characters/CharacterRig2D";
import { evaluateMicroAnim } from "../characters/poseSolver";
import { PopCaptions } from "../overlays/OverlayLayer";
import { applyCameraState, DirectorShot, evaluateShotCamera } from "./cameraDirector";
import { buildDuskGoldMineEnvironment } from "./environments/DuskGoldMineEnv";
import { buildGarageEnvironment } from "./environments/GarageEnv";
import { buildMoodyRoomEnvironment, ROOM_BED_SEAT_Y } from "./environments/MoodyRoomEnv";
import { createProceduralEnvMap } from "./pbrTextures";
import { CinematicPostFX } from "./postfx";
import {
  DIALOGUE_BEATS,
  FLASH_FRAMES,
  FPS,
  HEIGHT,
  STARTER_SHOTS,
  STARTER_WORDS,
  TOTAL_FRAMES,
  WIDTH,
} from "./starterStory";

export const STARTER_FRAMES = TOTAL_FRAMES;

function findShot(frame: number): DirectorShot {
  return STARTER_SHOTS.find((s) => frame >= s.a && frame < s.b) ?? STARTER_SHOTS[STARTER_SHOTS.length - 1];
}

const GarageAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildGarageEnvironment();
    const sheriff = new CharacterRig2D({
      id: "sheriff",
      outfit: "sheriff_uniform",
      outfitColor: "#c5a474",
      outfitSecondary: "#3d342a",
      outfitAccent: "#ecc048",
      hat: "campaign_hat",
      hatColor: "#b89564",
      facialHair: "mustache_chevron",
      facialHairColor: "#3d281c",
      heightMeters: 1.82,
    }).setPosition(-0.56, 0, 0.35);

    const mechanic = new CharacterRig2D({
      id: "mechanic",
      outfit: "mechanic_jacket",
      outfitColor: "#246e78",
      outfitSecondary: "#e8eef2",
      outfitAccent: "#e45538",
      hair: "dome_short",
      hairColor: "#2c221d",
      eyewear: "forehead_sunglasses",
      sunglassTint: "#162538",
      heightMeters: 1.76,
    }).setPosition(0.58, 0, 0.52);

    const root = new THREE.Group();
    root.add(env.group, sheriff.group, mechanic.group);
    return { env, sheriff, mechanic, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "garage_night");
    scene.environment = envMap;
    scene.background = new THREE.Color("#0c1018");
    scene.fog = new THREE.Fog("#0e131e", 7.5, 22);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.sheriff.dispose();
      bundle.mechanic.dispose();
    };
  }, [gl, scene, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  const sAnim = evaluateMicroAnim(frame, FPS, {
    seed: 11,
    speakerId: "sheriff",
    words: STARTER_WORDS,
    beats: DIALOGUE_BEATS.sheriff,
    baseHeadTiltDeg: -5,
    baseTorsoLeanDeg: 3,
  });
  const mAnim = evaluateMicroAnim(frame, FPS, {
    seed: 23,
    speakerId: "mechanic",
    words: STARTER_WORDS,
    beats: DIALOGUE_BEATS.mechanic,
    baseHeadTiltDeg: 8,
    baseTorsoLeanDeg: -4,
  });

  const garageLight = {
    lightAngleDeg: -55,
    litColor: "#e6f5ff",
    shadowColor: "#1b243b",
    headShadeStrength: 0.22,
    torsoShadeStrength: 0.38,
    rimColor: "#ffb35c",
    rimStrength: 0.32,
    ambientTint: "#1c2842",
    ambientBlend: 0.05,
  };

  bundle.sheriff.update(
    cam,
    {
      pose: shot.id === 7 ? "point_or_present" : "hand_on_hip",
      heldProp: "clipboard",
      expression: sAnim.expressionOverride ?? "deadpan_half_lid",
      phoneme: sAnim.phoneme,
      facing: 1,
      lookX: 0.4,
      gestureSide: -1,
      headTiltDeg: sAnim.headTiltDeg,
      torsoLeanDeg: sAnim.torsoLeanDeg,
      breathOffset: sAnim.breathOffset,
      browBounce: sAnim.browBounce,
      blink: sAnim.blink,
      light: { ...garageLight, lightAngleDeg: -130, rimStrength: 0.42 },
    },
    bundle.env.keyLightPos
  );

  bundle.mechanic.update(
    cam,
    {
      pose: shot.id === 6 ? "two_hand_hold_prop" : "point_or_present",
      heldProp: "wrench",
      expression: mAnim.expressionOverride ?? "starry_excited_grin",
      phoneme: mAnim.phoneme,
      facing: -1,
      lookX: -0.35,
      gestureSide: -1,
      headTiltDeg: mAnim.headTiltDeg,
      torsoLeanDeg: mAnim.torsoLeanDeg,
      breathOffset: mAnim.breathOffset,
      browBounce: mAnim.browBounce,
      blink: mAnim.blink,
      light: garageLight,
    },
    bundle.env.keyLightPos
  );

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={0.78}
        bloomThreshold={1.16}
        bloomRadius={0.7}
      />
    </>
  );
};

const RoomAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildMoodyRoomEnvironment();
    const sitter = new CharacterRig2D({
      id: "sitter",
      outfit: "collared_shirt",
      outfitColor: "#467594",
      outfitSecondary: "#243b4d",
      outfitAccent: "#e4be6e",
      hair: "swept_tuft",
      hairColor: "#7c3f22",
      heightMeters: 1.72,
    }).setPosition(-0.02, ROOM_BED_SEAT_Y + 0.03, 0.28);

    const root = new THREE.Group();
    root.add(env.group, sitter.group);
    return { env, sitter, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "moody_blue_room");
    scene.environment = envMap;
    scene.background = new THREE.Color("#102140");
    scene.fog = new THREE.Fog("#162c54", 6.5, 18);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.sitter.dispose();
    };
  }, [gl, scene, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  const anim = evaluateMicroAnim(frame, FPS, {
    seed: 37,
    beats: DIALOGUE_BEATS.sitter,
    baseHeadTiltDeg: 6,
    baseTorsoLeanDeg: 5,
  });

  bundle.sitter.update(
    cam,
    {
      pose: "sitting_bent_knees",
      upperPose: "two_hand_hold_prop",
      heldProp: "coffee_cup",
      expression: anim.expressionOverride ?? "deadpan_half_lid",
      phoneme: "rest",
      facing: 1,
      lookX: 0.2,
      headTiltDeg: anim.headTiltDeg,
      torsoLeanDeg: anim.torsoLeanDeg,
      breathOffset: anim.breathOffset,
      browBounce: anim.browBounce,
      blink: anim.blink,
      anchorMode: "seat",
      light: {
        lightAngleDeg: -148,
        litColor: "#ffe5a8",
        shadowColor: "#1d3d7a",
        headShadeStrength: 0.34,
        torsoShadeStrength: 0.52,
        rimColor: "#ffcf6e",
        rimStrength: 0.85,
        ambientTint: "#1c3c7a",
        ambientBlend: 0.06,
      },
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

const DuskAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildDuskGoldMineEnvironment();
    const explorer = new CharacterRig2D({
      id: "explorer",
      outfit: "suit_waistcoat",
      outfitColor: "#2d3548",
      outfitSecondary: "#82552e",
      outfitAccent: "#f2c64b",
      hat: "top_hat",
      hatColor: "#22242e",
      heightMeters: 1.76,
    }).setPosition(-0.78, 0, -0.25);

    const boss = new CharacterRig2D({
      id: "boss",
      outfit: "sheriff_uniform",
      outfitColor: "#b87a42",
      outfitSecondary: "#3c291e",
      outfitAccent: "#f5c84c",
      hat: "wide_brim_hat",
      hatColor: "#cca66c",
      facialHair: "mustache_handlebar",
      facialHairColor: "#3e2618",
      heightMeters: 1.82,
    }).setPosition(0.05, 0, -0.58);

    const sidekick = new CharacterRig2D({
      id: "sidekick",
      outfit: "patterned_robe",
      outfitColor: "#6e2e3d",
      outfitSecondary: "#402130",
      outfitAccent: "#e4b64c",
      hat: "conical_hat",
      hatColor: "#cfa864",
      heightMeters: 1.7,
    }).setPosition(0.84, 0, -0.18);

    const root = new THREE.Group();
    root.add(env.group, explorer.group, boss.group, sidekick.group);
    return { env, explorer, boss, sidekick, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "dusk_gold");
    scene.environment = envMap;
    scene.background = new THREE.Color("#2a1c3d");
    scene.fog = new THREE.Fog("#a86452", 14, 48);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.explorer.dispose();
      bundle.boss.dispose();
      bundle.sidekick.dispose();
    };
  }, [gl, scene, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  const eAnim = evaluateMicroAnim(frame, FPS, {
    seed: 51,
    speakerId: "explorer",
    words: STARTER_WORDS,
    beats: DIALOGUE_BEATS.explorer,
    baseHeadTiltDeg: 10,
    baseTorsoLeanDeg: 4,
  });
  const bAnim = evaluateMicroAnim(frame, FPS, {
    seed: 67,
    speakerId: "boss",
    words: STARTER_WORDS,
    beats: DIALOGUE_BEATS.boss,
    baseHeadTiltDeg: -8,
    baseTorsoLeanDeg: -3,
  });
  const kAnim = evaluateMicroAnim(frame, FPS, {
    seed: 83,
    speakerId: "sidekick",
    words: STARTER_WORDS,
    beats: DIALOGUE_BEATS.sidekick,
    baseHeadTiltDeg: -11,
    baseTorsoLeanDeg: -5,
  });

  const duskLight = {
    lightAngleDeg: -38,
    litColor: "#ffd488",
    shadowColor: "#3e2a5c",
    headShadeStrength: 0.28,
    torsoShadeStrength: 0.44,
    rimColor: "#ffaa44",
    rimStrength: 0.65,
    ambientTint: "#683c54",
    ambientBlend: 0.06,
  };

  bundle.explorer.update(
    cam,
    {
      pose: "point_or_present",
      heldProp: "gold_nugget",
      expression: eAnim.expressionOverride ?? "starry_excited_grin",
      phoneme: eAnim.phoneme,
      facing: 1,
      lookX: 0.25,
      gestureSide: 1,
      headTiltDeg: eAnim.headTiltDeg,
      torsoLeanDeg: eAnim.torsoLeanDeg,
      breathOffset: eAnim.breathOffset,
      browBounce: eAnim.browBounce,
      blink: eAnim.blink,
      light: duskLight,
    },
    bundle.env.keyLightPos
  );

  bundle.boss.update(
    cam,
    {
      pose: "hand_on_hip",
      expression: bAnim.expressionOverride ?? "happy_mustache_laugh",
      phoneme: bAnim.phoneme,
      facing: 0,
      gestureSide: -1,
      headTiltDeg: bAnim.headTiltDeg,
      torsoLeanDeg: bAnim.torsoLeanDeg,
      breathOffset: bAnim.breathOffset,
      browBounce: bAnim.browBounce,
      blink: bAnim.blink,
      light: duskLight,
    },
    bundle.env.keyLightPos
  );

  bundle.sidekick.update(
    cam,
    {
      pose: "two_hand_hold_prop",
      heldProp: "lantern_mini",
      expression: kAnim.expressionOverride ?? "worried_grimace",
      phoneme: kAnim.phoneme,
      facing: -1,
      lookX: -0.45,
      headTiltDeg: kAnim.headTiltDeg,
      torsoLeanDeg: kAnim.torsoLeanDeg,
      breathOffset: kAnim.breathOffset,
      browBounce: kAnim.browBounce,
      blink: kAnim.blink,
      light: duskLight,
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
        bloomRadius={0.72}
      />
    </>
  );
};

export const StarterShort: React.FC = () => {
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
        {shot.scene === "garage" && <GarageAct shot={shot} frame={frame} />}
        {shot.scene === "room" && <RoomAct shot={shot} frame={frame} />}
        {shot.scene === "dusk_mine" && <DuskAct shot={shot} frame={frame} />}
      </ThreeCanvas>
      {flashOpacity > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flashOpacity }} />}
      <PopCaptions words={STARTER_WORDS} bottomPct={17.0} />
    </AbsoluteFill>
  );
};
