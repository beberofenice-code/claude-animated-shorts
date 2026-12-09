// VolcanoShort: "The Ancient City Built Inside a Volcano" — 50 s (1,500 f @ 30 fps, 720x1280) Three.js + Remotion short.
// 2D outlined character cards inside detailed PBR 3D worlds (zero world outlines), Thin-Lens Bokeh DOF,
// selective HDR bloom, ACES Filmic, fast Camera Director cuts and 1–2 word pop captions.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { CharacterRig2D } from "../characters/CharacterRig2D";
import { evaluateMicroAnim } from "../characters/poseSolver";
import {
  CharacterAppearance,
  ExpressionName,
  HeldPropKind,
  LightShading2D,
  PoseName,
} from "../characters/types";
import { PopCaptions } from "../overlays/OverlayLayer";
import { applyCameraState, DirectorShot, evaluateShotCamera } from "./cameraDirector";
import { buildCraterCityEnvironment } from "./environments/CraterCityEnv";
import { buildTawilaTanksEnvironment } from "./environments/TawilaTanksEnv";
import { Weather, WEATHER_LOOKS } from "./environments/volcanoShared";
import { createProceduralEnvMap } from "./pbrTextures";
import { CinematicPostFX } from "./postfx";
import { VOLCANO_WORDS } from "./volcanoWords";
import {
  craterStoryAt,
  DIALOGUE_BEATS,
  FLASH_FRAMES,
  FPS,
  HEIGHT,
  tanksStoryAt,
  TOTAL_FRAMES,
  VOLCANO_SHOTS,
  WIDTH,
} from "./volcanoStory";

export const VOLCANO_FRAMES = TOTAL_FRAMES;

const CAST: Record<string, CharacterAppearance> = {
  merchant: {
    id: "merchant",
    outfit: "patterned_robe",
    outfitColor: "#ece4d2",
    outfitSecondary: "#7a5232",
    outfitAccent: "#c8452f",
    hair: "dome_short",
    hairColor: "#221a16",
    facialHair: "beard_full",
    facialHairColor: "#2a1e18",
    heightMeters: 1.74,
  },
  neighbor: {
    id: "neighbor",
    outfit: "patterned_robe",
    outfitColor: "#2f6f73",
    outfitSecondary: "#1f4a4d",
    outfitAccent: "#e7a42c",
    hair: "bun",
    hairColor: "#1d1614",
    heightMeters: 1.62,
  },
  digger: {
    id: "digger",
    outfit: "collared_shirt",
    outfitColor: "#c9a46a",
    outfitSecondary: "#6a4a30",
    outfitAccent: "#3a5f8a",
    hat: "conical_hat",
    hatColor: "#d8b878",
    facialHair: "mustache_bushy",
    facialHairColor: "#2a1e18",
    heightMeters: 1.72,
  },
  scholar: {
    id: "scholar",
    outfit: "patterned_robe",
    outfitColor: "#3e5e3a",
    outfitSecondary: "#24381f",
    outfitAccent: "#e4be6e",
    hair: "dome_short",
    hairColor: "#8a857e",
    eyewear: "round_glasses",
    facialHair: "beard_full",
    facialHairColor: "#9a948c",
    heightMeters: 1.7,
  },
  officer: {
    id: "officer",
    outfit: "sheriff_uniform",
    outfitColor: "#a8282c",
    outfitSecondary: "#f1e6c8",
    outfitAccent: "#e8c25a",
    hat: "captain_cap",
    hatColor: "#1d2433",
    facialHair: "mustache_handlebar",
    facialHairColor: "#4a3020",
    heightMeters: 1.82,
  },
};

const CARD_LIGHT: Record<Weather, LightShading2D> = {
  day: {
    lightAngleDeg: -50,
    litColor: "#fff3dc",
    shadowColor: "#56658a",
    headShadeStrength: 0.16,
    torsoShadeStrength: 0.32,
    rimColor: "#fff1d0",
    rimStrength: 0.22,
    ambientTint: "#b0c8e8",
    ambientBlend: 0.04,
  },
  storm: {
    lightAngleDeg: -100,
    litColor: "#cfd8e2",
    shadowColor: "#2a3240",
    headShadeStrength: 0.24,
    torsoShadeStrength: 0.42,
    rimColor: "#dfe8f2",
    rimStrength: 0.18,
    ambientTint: "#3c4656",
    ambientBlend: 0.16,
  },
  golden: {
    lightAngleDeg: -165,
    litColor: "#ffd2a0",
    shadowColor: "#4a4380",
    headShadeStrength: 0.26,
    torsoShadeStrength: 0.44,
    rimColor: "#ffb070",
    rimStrength: 0.6,
    ambientTint: "#8a6a8a",
    ambientBlend: 0.06,
  },
};

interface CastCue {
  pos: [number, number, number];
  pose: PoseName;
  prop?: HeldPropKind;
  expression: ExpressionName;
  facing?: -1 | 0 | 1;
  gestureSide?: -1 | 1;
  lookX?: number;
  lookY?: number;
  tilt?: number;
  lean?: number;
}

/** Per-shot staging: who is on set, where, and how. */
const STAGING: Record<number, Record<string, CastCue>> = {
  1: {
    merchant: { pos: [-0.55, 0, 0], pose: "idle_relaxed", expression: "deadpan_half_lid" },
    neighbor: { pos: [0.65, 0, -0.35], pose: "hand_on_hip", expression: "deadpan_half_lid" },
  },
  2: { merchant: { pos: [-0.55, 0, 0], pose: "two_hand_hold_prop", prop: "coffee_cup", expression: "deadpan_half_lid", lookX: 0.2, tilt: -6 } },
  3: {
    merchant: { pos: [-0.55, 0, 0], pose: "point_or_present", expression: "skeptical_smirk", facing: -1, gestureSide: -1, lookX: -0.4, lookY: -0.4 },
    neighbor: { pos: [0.65, 0, -0.35], pose: "hand_on_hip", expression: "skeptical_smirk", facing: -1, gestureSide: 1, lookX: -0.5 },
  },
  4: {
    merchant: { pos: [-0.55, 0, 0], pose: "idle_relaxed", expression: "deadpan_half_lid", lookY: -0.6 },
    neighbor: { pos: [0.65, 0, -0.35], pose: "hand_on_hip", expression: "deadpan_half_lid", lookY: -0.6 },
  },
  5: {
    merchant: { pos: [-0.55, 0, 0], pose: "idle_relaxed", expression: "deadpan_half_lid" },
    neighbor: { pos: [0.65, 0, -0.35], pose: "hand_on_hip", expression: "deadpan_half_lid" },
  },
  6: {
    merchant: { pos: [-0.55, 0, 0], pose: "two_hand_hold_prop", prop: "coffee_cup", expression: "deadpan_half_lid", facing: 1, lookX: 0.3, lookY: -0.7 },
    neighbor: { pos: [0.65, 0, -0.35], pose: "hand_on_hip", expression: "deadpan_half_lid", facing: -1, gestureSide: 1, lookX: -0.3, lookY: -0.7 },
  },
  7: {
    merchant: { pos: [-0.55, 0, 0], pose: "two_hand_hold_prop", prop: "coffee_cup", expression: "surprised_wide", lookY: -0.7 },
    neighbor: { pos: [0.65, 0, -0.35], pose: "point_or_present", expression: "worried_grimace", facing: -1, gestureSide: 1, lookY: -0.7 },
  },
  8: {
    merchant: { pos: [-0.55, 0, 0], pose: "idle_relaxed", expression: "worried_grimace" },
    neighbor: { pos: [0.65, 0, -0.35], pose: "hand_on_hip", expression: "worried_grimace" },
  },
  9: {
    merchant: { pos: [-0.55, 0, 0], pose: "two_hand_hold_prop", prop: "coffee_cup", expression: "worried_grimace", facing: 1, lookX: 0.4, lookY: 0.5 },
    neighbor: { pos: [0.65, 0, -0.35], pose: "hand_on_hip", expression: "worried_grimace", facing: -1, gestureSide: 1, lookX: -0.3, lookY: 0.5 },
  },
  10: { merchant: { pos: [-0.55, 0, 0], pose: "two_hand_hold_prop", prop: "coffee_cup", expression: "starry_excited_grin", lookX: 0.25 } },
  20: {},
  // ── tanks ──
  11: {
    merchant: { pos: [-0.75, 0, -1.0], pose: "two_hand_hold_prop", prop: "rod", expression: "deadpan_half_lid", facing: 1, lookX: 0.3 },
    digger: { pos: [1.05, 0, -1.45], pose: "two_hand_hold_prop", prop: "rod", expression: "worried_grimace", facing: -1, lookX: -0.4 },
  },
  12: { merchant: { pos: [-0.6, 0, -1.6], pose: "point_or_present", expression: "warm_smile", facing: -1, gestureSide: -1, lookX: -0.5, lookY: 0.3 } },
  13: { digger: { pos: [-2.29, -1.73, -12.14], pose: "two_hand_hold_prop", prop: "rod", expression: "angry_furrow", facing: 1, lookY: 0.6 } },
  14: { merchant: { pos: [-0.6, 0, -1.1], pose: "two_hand_hold_prop", prop: "rod", expression: "happy_mustache_laugh", facing: 1, lookX: 0.3 } },
  15: {
    merchant: { pos: [-1.3, 0, -1.2], pose: "point_or_present", expression: "starry_excited_grin", facing: 1, gestureSide: 1 },
    digger: { pos: [0.7, 0, -1.4], pose: "hand_on_hip", expression: "starry_excited_grin", facing: -1 },
  },
  16: {
    scholar: { pos: [0.45, 0, -1.0], pose: "two_hand_hold_prop", prop: "clipboard", expression: "warm_smile", facing: -1, lookX: -0.3, lookY: 0.4 },
    merchant: { pos: [-0.65, 0, -1.25], pose: "hand_on_hip", expression: "warm_smile", facing: 1, gestureSide: -1, lookX: 0.4 },
  },
  17: {},
  18: {},
  19: {
    officer: { pos: [0.9, 0, -0.6], pose: "point_or_present", expression: "angry_furrow", facing: -1, gestureSide: -1, lookX: -0.5 },
    digger: { pos: [-0.45, 0, -2.5], pose: "two_hand_hold_prop", prop: "rod", expression: "worried_grimace", facing: 1, lookX: 0.4 },
  },
  21: { merchant: { pos: [-0.6, 0, -1.1], pose: "hand_on_hip", expression: "deadpan_half_lid", gestureSide: 1, lookX: 0.25 } },
};

const SEEDS: Record<string, number> = { merchant: 11, neighbor: 23, digger: 37, scholar: 51, officer: 67 };

function findShot(frame: number, shotId?: number): DirectorShot {
  if (shotId) {
    const s = VOLCANO_SHOTS.find((x) => x.id === shotId);
    if (s) return s;
  }
  return VOLCANO_SHOTS.find((s) => frame >= s.a && frame < s.b) ?? VOLCANO_SHOTS[VOLCANO_SHOTS.length - 1];
}

function useEnvMaps(gl: THREE.WebGLRenderer) {
  const maps = useMemo(
    () => ({
      day: createProceduralEnvMap(gl, "desert_day"),
      storm: createProceduralEnvMap(gl, "storm_grey"),
      golden: createProceduralEnvMap(gl, "dusk_gold"),
    }),
    [gl]
  );
  useEffect(() => () => Object.values(maps).forEach((m) => m.dispose()), [maps]);
  return maps;
}

function applyAtmosphere(scene: THREE.Scene, weather: Weather, envMap: THREE.Texture) {
  const look = WEATHER_LOOKS[weather];
  scene.environment = envMap;
  scene.background = new THREE.Color(look.skyHorizon);
  if (!(scene.fog instanceof THREE.Fog)) scene.fog = new THREE.Fog(look.fog, look.fogNear, look.fogFar);
  const fog = scene.fog as THREE.Fog;
  fog.color.set(look.fog);
  fog.near = look.fogNear;
  fog.far = look.fogFar;
}

function driveCast(
  rigs: Record<string, CharacterRig2D>,
  shot: DirectorShot,
  frame: number,
  cam: THREE.Camera,
  weather: Weather,
  keyLightPos: THREE.Vector3
) {
  const staging = STAGING[shot.id] ?? {};
  for (const [name, rig] of Object.entries(rigs)) {
    const cue = staging[name];
    rig.group.visible = Boolean(cue);
    if (!cue) continue;
    rig.setPosition(...cue.pos);
    const anim = evaluateMicroAnim(frame, FPS, {
      seed: SEEDS[name] ?? 5,
      beats: DIALOGUE_BEATS[name],
      baseHeadTiltDeg: cue.tilt ?? 0,
      baseTorsoLeanDeg: cue.lean ?? 0,
    });
    // Beats from earlier shots should not override this shot's staged expression unless they land inside it.
    const beatInShot = (DIALOGUE_BEATS[name] ?? []).some((b) => b.frame >= shot.a - 3 && b.frame <= frame);
    rig.update(
      cam,
      {
        pose: cue.pose,
        heldProp: cue.prop ?? "none",
        expression: beatInShot && anim.expressionOverride ? anim.expressionOverride : cue.expression,
        phoneme: "rest",
        facing: cue.facing ?? 0,
        lookX: cue.lookX ?? 0,
        lookY: cue.lookY ?? 0,
        gestureSide: cue.gestureSide ?? 1,
        headTiltDeg: anim.headTiltDeg,
        torsoLeanDeg: anim.torsoLeanDeg,
        breathOffset: anim.breathOffset,
        browBounce: anim.browBounce,
        blink: anim.blink,
        light: CARD_LIGHT[weather],
      },
      keyLightPos
    );
  }
}

const CraterAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();
  const maps = useEnvMaps(gl);
  const bundle = useMemo(() => {
    const env = buildCraterCityEnvironment();
    const rigs = {
      merchant: new CharacterRig2D(CAST.merchant),
      neighbor: new CharacterRig2D(CAST.neighbor),
    };
    const root = new THREE.Group();
    root.add(env.group, ...Object.values(rigs).map((r) => r.group));
    return { env, rigs, root };
  }, []);
  useEffect(
    () => () => {
      bundle.env.dispose();
      Object.values(bundle.rigs).forEach((r) => r.dispose());
    },
    [bundle]
  );

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);
  const st = craterStoryAt(frame);
  applyAtmosphere(scene, st.weather, maps[st.weather]);
  bundle.env.setState({ ...st, frame, camPos: cam.position });
  driveCast(bundle.rigs, shot, frame, cam, st.weather, bundle.env.keyLightPos);

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={0.7}
        bloomThreshold={1.16}
        bloomRadius={0.7}
        vignetteDarkness={st.weather === "storm" ? 0.45 : 0.3}
      />
    </>
  );
};

const TanksAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();
  const maps = useEnvMaps(gl);
  const bundle = useMemo(() => {
    const env = buildTawilaTanksEnvironment();
    const rigs = {
      merchant: new CharacterRig2D(CAST.merchant),
      digger: new CharacterRig2D(CAST.digger),
      scholar: new CharacterRig2D(CAST.scholar),
      officer: new CharacterRig2D(CAST.officer),
    };
    const root = new THREE.Group();
    root.add(env.group, ...Object.values(rigs).map((r) => r.group));
    return { env, rigs, root };
  }, []);
  useEffect(
    () => () => {
      bundle.env.dispose();
      Object.values(bundle.rigs).forEach((r) => r.dispose());
    },
    [bundle]
  );

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);
  const st = tanksStoryAt(frame);
  applyAtmosphere(scene, st.weather, maps[st.weather]);
  bundle.env.setState({ ...st, frame, camPos: cam.position });
  driveCast(bundle.rigs, shot, frame, cam, st.weather, bundle.env.keyLightPos);

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={0.72}
        bloomThreshold={1.16}
        bloomRadius={0.7}
        vignetteDarkness={st.weather === "storm" ? 0.45 : 0.3}
      />
    </>
  );
};

export const VolcanoShort: React.FC<{ shotId?: number }> = ({ shotId }) => {
  const frame = useCurrentFrame();
  const shot = findShot(frame, shotId);

  let flashOpacity = 0;
  for (const ff of FLASH_FRAMES) {
    if (frame >= ff && frame < ff + 4) flashOpacity = [0.85, 0.6, 0.32, 0.12][frame - ff];
  }

  return (
    <AbsoluteFill style={{ background: "#0b0e16" }}>
      <ThreeCanvas
        width={WIDTH}
        height={HEIGHT}
        shadows="percentage"
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 38, near: 0.12, far: 3200 }}
      >
        {shot.scene === "crater" && <CraterAct shot={shot} frame={frame} />}
        {shot.scene === "tanks" && <TanksAct shot={shot} frame={frame} />}
      </ThreeCanvas>
      {flashOpacity > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flashOpacity }} />}
      <PopCaptions words={VOLCANO_WORDS} bottomPct={17.0} />
    </AbsoluteFill>
  );
};
