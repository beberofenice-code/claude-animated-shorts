// PagbalikShort: 50-second (1,500 frames @ 30fps, 720x1280) Tagalog dream short.
// 2D outlined character rigs (anak + tatay) inside detailed 3D PBR worlds: a 3 AM Manila apartment,
// a ghost jeepney interior, and a flight over Manila rooftops. Thin-Lens Bokeh DOF + Selective HDR Bloom
// + ACES Filmic + fast-paced Camera Director + centered 1–2 word PopCaptions.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { CharacterRig2D } from "../../characters/CharacterRig2D";
import { evaluateMicroAnim } from "../../characters/poseSolver";
import { CharacterAppearance, LightShading2D } from "../../characters/types";
import { PopCaptions } from "../../overlays/OverlayLayer";
import { applyCameraState, DirectorShot, evaluateShotCamera } from "../cameraDirector";
import { APT_BED_SEAT_Y, buildApartmentRoomEnvironment } from "../environments/ApartmentRoomEnv";
import { buildJeepneyInteriorEnvironment, JEEP_BENCH_SEAT_Y } from "../environments/JeepneyInteriorEnv";
import { buildSkyFlightEnvironment } from "../environments/SkyFlightEnv";
import { createProceduralEnvMap } from "../pbrTextures";
import { CinematicPostFX } from "../postfx";
import {
  DIALOGUE_BEATS,
  FAN_STOP_FRAME,
  FLASH_FRAMES,
  FPS,
  HEIGHT,
  JEEP_STOP_FRAME,
  LIFTOFF_FRAME,
  PAGBALIK_SHOTS,
  PAGBALIK_WORDS,
  TOTAL_FRAMES,
  WAKE_FRAME,
  WIDTH,
} from "./pagbalikStory";

export const PAGBALIK_FRAMES = TOTAL_FRAMES;

const ANAK: CharacterAppearance = {
  id: "anak",
  outfit: "plain_tee",
  outfitColor: "#6f7f93",
  outfitSecondary: "#3a3f4c",
  outfitAccent: "#e3b85a",
  hair: "swept_tuft",
  hairColor: "#1d1714",
  heightMeters: 1.68,
};

const TATAY: CharacterAppearance = {
  id: "tatay",
  outfit: "collared_shirt",
  outfitColor: "#b9c4c2",
  outfitSecondary: "#5a5f66",
  outfitAccent: "#8a7a5a",
  hair: "parted",
  hairColor: "#6f6a66",
  facialHair: "mustache_chevron",
  facialHairColor: "#4a4442",
  heightMeters: 1.72,
};

function findShot(frame: number): DirectorShot {
  return PAGBALIK_SHOTS.find((s) => frame >= s.a && frame < s.b) ?? PAGBALIK_SHOTS[PAGBALIK_SHOTS.length - 1];
}

/** Electric fan angle: spinning at 3 AM, winds down at FAN_STOP_FRAME, stays dead, spins again after waking. */
function fanAngleAt(frame: number): number {
  const omega = (Math.PI * 2 * 1.7) / FPS; // rad per frame
  const decel = 26;
  if (frame < FAN_STOP_FRAME) return frame * omega;
  const stopAngle = FAN_STOP_FRAME * omega;
  if (frame < FAN_STOP_FRAME + decel) {
    const u = (frame - FAN_STOP_FRAME) / decel;
    return stopAngle + omega * decel * (u - u * u * 0.5);
  }
  const dead = stopAngle + omega * decel * 0.5;
  if (frame < WAKE_FRAME) return dead;
  const back = frame - WAKE_FRAME;
  const accel = 40;
  if (back < accel) {
    const u = back / accel;
    return dead + omega * accel * (u * u * 0.5);
  }
  return dead + omega * accel * 0.5 + (back - accel) * omega;
}

const RoomAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildApartmentRoomEnvironment();
    const anak = new CharacterRig2D(ANAK);
    const root = new THREE.Group();
    root.add(env.group, anak.group);
    return { env, anak, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "moody_blue_room");
    scene.environment = envMap;
    scene.background = new THREE.Color("#0b0d14");
    scene.fog = new THREE.Fog("#1a140f", 5.0, 15.0);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.anak.dispose();
    };
  }, [gl, scene, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  const awake = frame >= WAKE_FRAME;
  const t = frame / FPS;
  const rain = awake ? Math.min(1, (frame - WAKE_FRAME) / 60) : 0;
  const tailT = frame >= 1395 ? Math.min(1, (frame - 1395) / 105) : -1;
  bundle.env.tick({
    fanAngle: fanAngleAt(frame),
    phoneTime: awake ? "3:05" : "3:00",
    rain,
    taillightT: tailT,
    doorOpen: !awake && frame >= 262,
    pandesal: awake,
    neonFlicker: 0.55 + 0.45 * Math.abs(Math.sin(t * 9.0) * Math.cos(t * 2.3)),
  });

  const anim = evaluateMicroAnim(frame, FPS, {
    seed: 17,
    speakerId: "anak",
    words: PAGBALIK_WORDS,
    beats: DIALOGUE_BEATS.anak,
    baseHeadTiltDeg: 6,
    baseTorsoLeanDeg: 4,
  });

  const light: LightShading2D = {
    lightAngleDeg: -32,
    litColor: "#ffc27a",
    shadowColor: "#1f2f5a",
    headShadeStrength: 0.3,
    torsoShadeStrength: 0.48,
    rimColor: "#ffa552",
    rimStrength: 0.6,
    ambientTint: "#20305a",
    ambientBlend: 0.07,
  };

  // Seated on the bed edge; after waking she sits nearer the pillow, turned toward it
  if (awake) bundle.anak.setPosition(-0.35, APT_BED_SEAT_Y + 0.02, -1.1);
  else bundle.anak.setPosition(-0.75, APT_BED_SEAT_Y + 0.02, -1.08);

  const eyesShut = frame >= WAKE_FRAME && frame < WAKE_FRAME + 12;
  const lookingUp = frame >= 132 && frame < 262;
  bundle.anak.update(
    cam,
    {
      pose: "sitting_bent_knees",
      upperPose: frame >= 1326 ? "point_or_present" : undefined,
      expression: anim.expressionOverride ?? "deadpan_half_lid",
      phoneme: anim.phoneme,
      facing: awake ? -1 : 1,
      lookX: awake ? -0.5 : 0.35,
      lookY: lookingUp ? -0.9 : awake ? 0.3 : 0.1,
      gestureSide: -1,
      headTiltDeg: anim.headTiltDeg + (lookingUp ? -6 : 0),
      torsoLeanDeg: anim.torsoLeanDeg,
      breathOffset: anim.breathOffset,
      browBounce: anim.browBounce,
      blink: anim.blink || eyesShut,
      anchorMode: "seat",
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
        bloomIntensity={0.82}
        bloomThreshold={1.16}
        bloomRadius={0.72}
      />
    </>
  );
};

const JeepAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildJeepneyInteriorEnvironment();
    const anak = new CharacterRig2D(ANAK);
    const tatay = new CharacterRig2D(TATAY);
    const root = new THREE.Group();
    root.add(env.group, anak.group, tatay.group);
    return { env, anak, tatay, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "garage_night");
    scene.environment = envMap;
    scene.background = new THREE.Color("#07091a");
    scene.fog = new THREE.Fog("#141026", 6.0, 40.0);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.anak.dispose();
      bundle.tatay.dispose();
    };
  }, [gl, scene, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  // Gentle floating sway of the whole cabin once airborne
  const flying = frame >= LIFTOFF_FRAME && frame < JEEP_STOP_FRAME;
  if (flying) {
    const t = frame / FPS;
    camEval.position.y += Math.sin(t * 1.3) * 0.012;
    camEval.rollRad += Math.sin(t * 0.9) * 0.012;
  }
  applyCameraState(cam, camEval);

  const t = frame / FPS;
  bundle.env.tick({
    t,
    flying,
    lift: flying ? Math.min(1, (frame - LIFTOFF_FRAME) / 70) : 0,
  });

  const aAnim = evaluateMicroAnim(frame, FPS, {
    seed: 17,
    speakerId: "anak",
    words: PAGBALIK_WORDS,
    beats: DIALOGUE_BEATS.anak,
    baseHeadTiltDeg: 6,
    baseTorsoLeanDeg: 4,
  });
  const tAnim = evaluateMicroAnim(frame, FPS, {
    seed: 41,
    speakerId: "tatay",
    words: PAGBALIK_WORDS,
    beats: DIALOGUE_BEATS.tatay,
    baseHeadTiltDeg: -5,
    baseTorsoLeanDeg: 2,
  });

  const jeepLight: LightShading2D = {
    lightAngleDeg: -140,
    litColor: "#cfe0ff",
    shadowColor: "#2a1a30",
    headShadeStrength: 0.26,
    torsoShadeStrength: 0.44,
    rimColor: "#ffb257",
    rimStrength: 0.55,
    ambientTint: "#2a2044",
    ambientBlend: 0.06,
  };

  // Tatay: seated at the far end of the right bench (+x = screen-left from the front), facing the aisle
  bundle.tatay.setPosition(0.52, JEEP_BENCH_SEAT_Y + 0.02, 1.5);
  const handing = frame >= 1010 && frame < 1072;
  bundle.tatay.update(
    cam,
    {
      pose: "sitting_bent_knees",
      upperPose: handing ? "point_or_present" : "two_hand_hold_prop",
      heldProp: "paper_bag",
      expression: tAnim.expressionOverride ?? "warm_smile",
      phoneme: tAnim.phoneme,
      facing: 1,
      lookX: 0.4,
      gestureSide: 1,
      headTiltDeg: tAnim.headTiltDeg,
      torsoLeanDeg: tAnim.torsoLeanDeg,
      breathOffset: tAnim.breathOffset,
      browBounce: tAnim.browBounce,
      blink: tAnim.blink,
      anchorMode: "seat",
      light: jeepLight,
    },
    bundle.env.keyLightPos
  );

  // Anak: boards through the rear estribo (shot 7), then sits on the opposite bench facing tatay
  const boarding = frame < 640;
  if (boarding) {
    const u = Math.min(1, Math.max(0, (frame - 512) / 60));
    const z = 2.1 - u * 0.85;
    bundle.anak.setPosition(-0.12 - u * 0.28, 0, z);
  } else {
    bundle.anak.setPosition(-0.52, JEEP_BENCH_SEAT_Y + 0.02, 1.1);
  }
  const walkPhase = ((frame - 512) * 0.075) % 1;
  const walking = boarding && frame < 572;
  bundle.anak.update(
    cam,
    {
      pose: boarding ? (walking ? "walk_stride" : "idle_relaxed") : "sitting_bent_knees",
      expression: aAnim.expressionOverride ?? "worried_grimace",
      phoneme: aAnim.phoneme,
      facing: -1,
      lookX: -0.4,
      walkPhase,
      gestureSide: -1,
      headTiltDeg: aAnim.headTiltDeg,
      torsoLeanDeg: aAnim.torsoLeanDeg,
      breathOffset: aAnim.breathOffset,
      browBounce: aAnim.browBounce,
      blink: aAnim.blink,
      anchorMode: boarding ? "feet" : "seat",
      light: { ...jeepLight, lightAngleDeg: -40 },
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
      />
    </>
  );
};

const SkyAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildSkyFlightEnvironment();
    const root = new THREE.Group();
    root.add(env.group);
    return { env, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "garage_night");
    scene.environment = envMap;
    scene.background = new THREE.Color("#070a1c");
    scene.fog = new THREE.Fog("#1a1630", 18, 85);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
    };
  }, [gl, scene, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);
  bundle.env.tick(frame / FPS);

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={1.0}
        bloomThreshold={1.15}
        bloomRadius={0.78}
      />
    </>
  );
};

export const PagbalikShort: React.FC = () => {
  const frame = useCurrentFrame();
  const shot = findShot(frame);

  let flashOpacity = 0;
  for (const ff of FLASH_FRAMES) {
    if (frame >= ff && frame < ff + 4) {
      flashOpacity = [0.85, 0.6, 0.32, 0.12][frame - ff];
    }
  }

  return (
    <AbsoluteFill style={{ background: "#07080f" }}>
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
        camera={{ fov: 38, near: 0.12, far: 220 }}
      >
        {shot.scene === "room" && <RoomAct shot={shot} frame={frame} />}
        {shot.scene === "jeep" && <JeepAct shot={shot} frame={frame} />}
        {shot.scene === "sky" && <SkyAct shot={shot} frame={frame} />}
      </ThreeCanvas>
      {flashOpacity > 0 && <AbsoluteFill style={{ background: "#fff4e6", opacity: flashOpacity }} />}
      <PopCaptions words={PAGBALIK_WORDS} bottomPct={17.0} />
    </AbsoluteFill>
  );
};
