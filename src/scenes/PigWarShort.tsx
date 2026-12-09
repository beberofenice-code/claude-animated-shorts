// PigWarShort: "The Man Who Accidentally Started a War" — 50-second (1,500 frames @ 30fps, 720x1280)
// Three.js + Remotion production. 2D outlined character rigs (farmer Cutlar, HBC agent Griffin, Captain Pickett,
// Captain Hornby, Admiral Baynes, a US soldier & a Royal Marine) inside two detailed PBR 3D worlds (noon island
// farm with a 3D pig, dusk shoreline camp with warships) + Bokeh DOF + Selective Bloom + ACES + Camera Director.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { CharacterRig2D } from "../characters/CharacterRig2D";
import { evaluateMicroAnim } from "../characters/poseSolver";
import { LightShading2D } from "../characters/types";
import { PopCaptions } from "../overlays/OverlayLayer";
import { applyCameraState, DirectorShot, evaluateShotCamera } from "./cameraDirector";
import { buildIslandFarmEnvironment } from "./environments/IslandFarmEnv";
import { buildShoreCampEnvironment } from "./environments/ShoreCampEnv";
import { createProceduralEnvMap } from "./pbrTextures";
import { CinematicPostFX } from "./postfx";
import {
  BAYNES_ENTER_FRAME,
  DIALOGUE_BEATS,
  FLASH_FRAMES,
  FPS,
  GRIFFIN_ENTER_FRAME,
  HEIGHT,
  JOINT_CAMP_FRAME,
  MUSKET_FRAME,
  PIG_WAR_SHOTS,
  PIG_WAR_WORDS_TIMED,
  TOTAL_FRAMES,
  WIDTH,
} from "./pigWarStory";

export const PIG_WAR_FRAMES = TOTAL_FRAMES;
const WORDS = PIG_WAR_WORDS_TIMED;

function findShot(frame: number): DirectorShot {
  return PIG_WAR_SHOTS.find((s) => frame >= s.a && frame < s.b) ?? PIG_WAR_SHOTS[PIG_WAR_SHOTS.length - 1];
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

// ---------------------------------------------------------------------------------------------------------------
// ACT 1 + EPILOGUE: NOON ISLAND FARM
// ---------------------------------------------------------------------------------------------------------------
const FARM_LIGHT: LightShading2D = {
  lightAngleDeg: -118,
  litColor: "#fff6e2",
  shadowColor: "#4a6a8a",
  headShadeStrength: 0.2,
  torsoShadeStrength: 0.36,
  rimColor: "#fff0c8",
  rimStrength: 0.28,
  ambientTint: "#8fb8d8",
  ambientBlend: 0.04,
};

const FarmAct: React.FC<{ shot: DirectorShot; frame: number; epilogue: boolean }> = ({ shot, frame, epilogue }) => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildIslandFarmEnvironment();
    const cutlar = new CharacterRig2D({
      id: "cutlar",
      outfit: "collared_shirt",
      outfitColor: "#8d4a2e",
      outfitSecondary: "#3d2a1e",
      outfitAccent: "#d9b66a",
      hat: "wide_brim_hat",
      hatColor: "#8f7247",
      facialHair: "beard_full",
      facialHairColor: "#5a3a22",
      heightMeters: 1.8,
    }).setPosition(0.55, 0, 0.35);

    const griffin = new CharacterRig2D({
      id: "griffin",
      outfit: "suit_waistcoat",
      outfitColor: "#2a3346",
      outfitSecondary: "#7a1f26",
      outfitAccent: "#d8b45a",
      hat: "top_hat",
      hatColor: "#1d1f28",
      facialHair: "mustache_handlebar",
      facialHairColor: "#3a2416",
      heightMeters: 1.76,
    }).setPosition(-0.75, 0, 0.5);

    const root = new THREE.Group();
    root.add(env.group, cutlar.group, griffin.group);
    return { env, cutlar, griffin, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "island_day");
    scene.environment = envMap;
    scene.background = new THREE.Color("#9ccbee");
    scene.fog = new THREE.Fog("#cfe3f2", 22, 75);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.cutlar.dispose();
      bundle.griffin.dispose();
    };
  }, [gl, scene, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  // Hero pig: rooting bob before the shot, keels over on its side right after the musket fires
  const pig = bundle.env.pig;
  const grave = bundle.env.grave;
  pig.visible = !epilogue;
  grave.visible = epilogue;
  if (!epilogue) {
    if (frame < MUSKET_FRAME) {
      const chew = Math.abs(Math.sin(frame * 0.42));
      pig.position.set(-0.15, chew * 0.025, -0.5);
      pig.rotation.set(0, THREE.MathUtils.degToRad(-150), chew * 0.1);
    } else {
      const u = clamp01((frame - MUSKET_FRAME) / 7);
      const k = u * u * (3 - 2 * u);
      pig.position.set(-0.15, 0.02 + k * 0.27, -0.5);
      pig.rotation.set(0, THREE.MathUtils.degToRad(-150), k * (Math.PI / 2) * 1.02);
    }
  }

  bundle.griffin.group.visible = epilogue || frame >= GRIFFIN_ENTER_FRAME;
  bundle.griffin.setPosition(epilogue ? -0.5 : -0.75, 0, epilogue ? 0.55 : 0.5);

  const cAnim = evaluateMicroAnim(frame, FPS, {
    seed: 7,
    speakerId: "cutlar",
    words: WORDS,
    beats: DIALOGUE_BEATS.cutlar,
    baseHeadTiltDeg: -5,
    baseTorsoLeanDeg: 3,
  });
  const gAnim = evaluateMicroAnim(frame, FPS, {
    seed: 19,
    speakerId: "griffin",
    words: WORDS,
    beats: DIALOGUE_BEATS.griffin,
    baseHeadTiltDeg: 9,
    baseTorsoLeanDeg: -5,
  });

  const aiming = frame >= 300 && frame < 430;
  bundle.cutlar.update(
    cam,
    {
      pose: epilogue ? "idle_relaxed" : aiming ? "two_hand_hold_prop" : frame >= GRIFFIN_ENTER_FRAME ? "point_or_present" : "two_hand_hold_prop",
      heldProp: epilogue ? "none" : "musket",
      expression: cAnim.expressionOverride ?? (epilogue ? "worried_grimace" : "deadpan_half_lid"),
      phoneme: cAnim.phoneme,
      facing: -1,
      lookX: epilogue ? -0.5 : -0.4,
      lookY: epilogue ? 0.5 : 0.1,
      gestureSide: 1,
      headTiltDeg: cAnim.headTiltDeg,
      torsoLeanDeg: cAnim.torsoLeanDeg,
      breathOffset: cAnim.breathOffset,
      browBounce: cAnim.browBounce,
      blink: cAnim.blink,
      light: FARM_LIGHT,
    },
    bundle.env.keyLightPos
  );

  bundle.griffin.update(
    cam,
    {
      pose: epilogue ? "hand_on_hip" : "point_or_present",
      heldProp: epilogue ? "none" : "ledger",
      expression: gAnim.expressionOverride ?? (epilogue ? "worried_grimace" : "angry_furrow"),
      phoneme: gAnim.phoneme,
      facing: 1,
      lookX: epilogue ? 0.5 : 0.35,
      lookY: epilogue ? 0.5 : 0.0,
      gestureSide: -1,
      headTiltDeg: gAnim.headTiltDeg,
      torsoLeanDeg: gAnim.torsoLeanDeg,
      breathOffset: gAnim.breathOffset,
      browBounce: gAnim.browBounce,
      blink: gAnim.blink,
      light: { ...FARM_LIGHT, lightAngleDeg: -62 },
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
        bloomRadius={0.62}
      />
    </>
  );
};

// ---------------------------------------------------------------------------------------------------------------
// ACT 2 + 3: DUSK SHORELINE CAMP STANDOFF
// ---------------------------------------------------------------------------------------------------------------
const CAMP_LIGHT: LightShading2D = {
  lightAngleDeg: -42,
  litColor: "#ffd090",
  shadowColor: "#2e3a66",
  headShadeStrength: 0.28,
  torsoShadeStrength: 0.46,
  rimColor: "#ffb258",
  rimStrength: 0.62,
  ambientTint: "#4a5a90",
  ambientBlend: 0.07,
};

const CampAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildShoreCampEnvironment();
    const pickett = new CharacterRig2D({
      id: "pickett",
      outfit: "sheriff_uniform",
      outfitColor: "#2c3f78",
      outfitSecondary: "#1c2238",
      outfitAccent: "#f0c860",
      hat: "campaign_hat",
      hatColor: "#2a2f44",
      facialHair: "mustache_chevron",
      facialHairColor: "#3b2a1c",
      heightMeters: 1.8,
    }).setPosition(-0.6, 0, 0.35);

    const soldier = new CharacterRig2D({
      id: "soldier",
      outfit: "sheriff_uniform",
      outfitColor: "#34487e",
      outfitSecondary: "#1c2238",
      outfitAccent: "#d7b35a",
      hat: "campaign_hat",
      hatColor: "#2a2f44",
      hair: "dome_short",
      hairColor: "#2a1e16",
      heightMeters: 1.72,
    }).setPosition(-1.65, 0, -0.45);

    const hornby = new CharacterRig2D({
      id: "hornby",
      outfit: "suit_waistcoat",
      outfitColor: "#1c2a52",
      outfitSecondary: "#f1e6c8",
      outfitAccent: "#e6c35c",
      hat: "captain_cap",
      hatColor: "#141a30",
      facialHair: "mustache_chevron",
      facialHairColor: "#2c1d14",
      heightMeters: 1.78,
    }).setPosition(0.7, 0, 0.4);

    const baynes = new CharacterRig2D({
      id: "baynes",
      outfit: "suit_waistcoat",
      outfitColor: "#1a2448",
      outfitSecondary: "#f4ecd6",
      outfitAccent: "#f0cc62",
      hat: "captain_cap",
      hatColor: "#10152a",
      eyewear: "round_glasses",
      facialHair: "beard_full",
      facialHairColor: "#d9d2c4",
      heightMeters: 1.74,
    }).setPosition(1.5, 0, -0.2);

    const marine = new CharacterRig2D({
      id: "marine",
      outfit: "sheriff_uniform",
      outfitColor: "#b3232e",
      outfitSecondary: "#1d2440",
      outfitAccent: "#ecd890",
      hair: "dome_short",
      hairColor: "#1f1712",
      heightMeters: 1.74,
    }).setPosition(2.7, 0, -2.4);

    const root = new THREE.Group();
    root.add(env.group, pickett.group, soldier.group, hornby.group, baynes.group, marine.group);
    const fireLight = env.fire.children.find((c) => (c as THREE.PointLight).isPointLight) as THREE.PointLight | undefined;
    return { env, pickett, soldier, hornby, baynes, marine, root, fireLight };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "shore_dusk");
    scene.environment = envMap;
    scene.background = new THREE.Color("#1b2446");
    scene.fog = new THREE.Fog("#3c4a78", 24, 110);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.pickett.dispose();
      bundle.soldier.dispose();
      bundle.hornby.dispose();
      bundle.baynes.dispose();
      bundle.marine.dispose();
    };
  }, [gl, scene, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  // Living campfire flicker + joint-occupation British flag
  const flick = 1 + Math.sin(frame * 1.31) * 0.09 + Math.sin(frame * 2.77 + 1.2) * 0.06;
  bundle.env.fire.scale.set(1 + (flick - 1) * 0.5, flick, 1 + (flick - 1) * 0.5);
  if (bundle.fireLight) bundle.fireLight.intensity = 16 * (0.9 + (flick - 1) * 1.4);
  bundle.env.britishFlag.visible = frame >= JOINT_CAMP_FRAME;
  bundle.baynes.group.visible = frame >= BAYNES_ENTER_FRAME;

  const mk = (seed: number, id: string, baseHead: number, baseLean: number) =>
    evaluateMicroAnim(frame, FPS, {
      seed,
      speakerId: id,
      words: WORDS,
      beats: DIALOGUE_BEATS[id],
      baseHeadTiltDeg: baseHead,
      baseTorsoLeanDeg: baseLean,
    });
  const pAnim = mk(31, "pickett", -6, 3);
  const sAnim = mk(43, "soldier", 8, -3);
  const hAnim = mk(59, "hornby", 7, -4);
  const bAnim = mk(71, "baynes", -8, 2);
  const mAnim = mk(89, "marine", -9, -4);

  const standoff = frame >= 836 && frame < JOINT_CAMP_FRAME;
  const relaxed = frame >= JOINT_CAMP_FRAME;

  bundle.pickett.update(
    cam,
    {
      pose: standoff ? "point_or_present" : relaxed ? "hand_on_hip" : "hand_on_hip",
      expression: pAnim.expressionOverride ?? "deadpan_half_lid",
      phoneme: pAnim.phoneme,
      facing: 1,
      lookX: 0.4,
      gestureSide: 1,
      headTiltDeg: pAnim.headTiltDeg,
      torsoLeanDeg: pAnim.torsoLeanDeg,
      breathOffset: pAnim.breathOffset,
      browBounce: pAnim.browBounce,
      blink: pAnim.blink,
      light: { ...CAMP_LIGHT, lightAngleDeg: -48 },
    },
    bundle.env.keyLightPos
  );

  bundle.soldier.update(
    cam,
    {
      pose: relaxed ? "sitting_bent_knees" : "two_hand_hold_prop",
      upperPose: relaxed ? "two_hand_hold_prop" : undefined,
      heldProp: relaxed ? "coffee_cup" : "musket",
      expression: sAnim.expressionOverride ?? "worried_grimace",
      phoneme: sAnim.phoneme,
      facing: 1,
      lookX: 0.45,
      headTiltDeg: sAnim.headTiltDeg,
      torsoLeanDeg: sAnim.torsoLeanDeg,
      breathOffset: sAnim.breathOffset,
      browBounce: sAnim.browBounce,
      blink: sAnim.blink,
      anchorMode: relaxed ? "seat" : "feet",
      light: { ...CAMP_LIGHT, lightAngleDeg: -50 },
    },
    bundle.env.keyLightPos
  );
  // Seat the relaxed soldier on the crate-height ground edge near the campfire
  bundle.soldier.setPosition(-1.65, relaxed ? 0.28 : 0, -0.45);

  bundle.hornby.update(
    cam,
    {
      pose: standoff ? "point_or_present" : "hand_on_hip",
      expression: hAnim.expressionOverride ?? "skeptical_smirk",
      phoneme: hAnim.phoneme,
      facing: -1,
      lookX: -0.4,
      gestureSide: -1,
      headTiltDeg: hAnim.headTiltDeg,
      torsoLeanDeg: hAnim.torsoLeanDeg,
      breathOffset: hAnim.breathOffset,
      browBounce: hAnim.browBounce,
      blink: hAnim.blink,
      light: CAMP_LIGHT,
    },
    bundle.env.keyLightPos
  );

  bundle.baynes.update(
    cam,
    {
      pose: "hand_on_hip",
      expression: bAnim.expressionOverride ?? "deadpan_half_lid",
      phoneme: bAnim.phoneme,
      facing: -1,
      lookX: -0.35,
      gestureSide: 1,
      headTiltDeg: bAnim.headTiltDeg,
      torsoLeanDeg: bAnim.torsoLeanDeg,
      breathOffset: bAnim.breathOffset,
      browBounce: bAnim.browBounce,
      blink: bAnim.blink,
      light: CAMP_LIGHT,
    },
    bundle.env.keyLightPos
  );

  bundle.marine.update(
    cam,
    {
      pose: "two_hand_hold_prop",
      heldProp: relaxed ? "lantern_mini" : "musket",
      expression: mAnim.expressionOverride ?? "angry_furrow",
      phoneme: mAnim.phoneme,
      facing: -1,
      lookX: -0.45,
      headTiltDeg: mAnim.headTiltDeg,
      torsoLeanDeg: mAnim.torsoLeanDeg,
      breathOffset: mAnim.breathOffset,
      browBounce: mAnim.browBounce,
      blink: mAnim.blink,
      light: CAMP_LIGHT,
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

export const PigWarShort: React.FC = () => {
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
          toneMappingExposure: 1.0,
        }}
        camera={{ fov: 38, near: 0.15, far: 200 }}
      >
        {shot.scene === "farm" && <FarmAct shot={shot} frame={frame} epilogue={false} />}
        {shot.scene === "camp" && <CampAct shot={shot} frame={frame} />}
        {shot.scene === "farm_end" && <FarmAct shot={shot} frame={frame} epilogue />}
      </ThreeCanvas>
      {flashOpacity > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flashOpacity }} />}
      <PopCaptions words={WORDS} bottomPct={17.0} />
    </AbsoluteFill>
  );
};
