// "Ang Barangay na Nakalimot — Bahagi 4: Ang Bahay na Walang Pintuan"
// 50 s / 1,500 frames @ 30 fps, 720x1280. High-DPI 2D outlined character rigs inside detailed PBR 3D worlds
// (bedroom, sari-sari store, Aling Nena's house, bamboo forest + doorless house, well room) with Thin-Lens
// Bokeh DOF, selective HDR bloom, ACES Filmic, fast camera director cuts and 1–2 word captions.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { CharacterRig2D } from "../../characters/CharacterRig2D";
import { evaluateMicroAnim, MicroAnimResult } from "../../characters/poseSolver";
import {
  CharacterAppearance,
  CharacterFrameState,
  DialogueBeat,
  ExpressionName,
  LightShading2D,
} from "../../characters/types";
import { PopCaptions } from "../../overlays/OverlayLayer";
import { applyCameraState, DirectorShot, evaluateShotCamera } from "../cameraDirector";
import { BuiltEnvironment } from "../environments/GarageEnv";
import { buildMoodyRoomEnvironment, ROOM_BED_SEAT_Y } from "../environments/MoodyRoomEnv";
import { buildStoreEnvironment } from "../environments/barangay/StoreEnv";
import { buildNenaHouseEnvironment } from "../environments/barangay/NenaHouseEnv";
import {
  buildForestHouseEnvironment,
  HOUSE_FRONT_Z,
  LOG_STACK_TOP_Y,
} from "../environments/barangay/ForestHouseEnv";
import { buildWellRoomEnvironment } from "../environments/barangay/WellRoomEnv";
import { createCursedPhotoTexture } from "../environments/barangay/barangayTextures";
import { createProceduralEnvMap } from "../pbrTextures";
import { CinematicPostFX } from "../postfx";
import { BARANGAY_SHOTS, FPS, HEIGHT, TOTAL_FRAMES, WIDTH } from "./barangayStory";
import { BARANGAY_WORDS } from "./barangayWords";

export const BARANGAY_FRAMES = TOTAL_FRAMES;

// ---------------------------------------------------------------- cast
export const MELA: CharacterAppearance = {
  id: "mela",
  outfit: "collared_shirt",
  outfitColor: "#b9483a",
  outfitSecondary: "#6e2620",
  outfitAccent: "#f0d9a8",
  hair: "bun",
  hairColor: "#22160f",
  browScar: true,
  heightMeters: 1.62,
};
export const FRANK: CharacterAppearance = {
  id: "frank",
  outfit: "collared_shirt",
  outfitColor: "#3f6f8e",
  outfitSecondary: "#24425a",
  outfitAccent: "#e8e0c8",
  hair: "swept_tuft",
  hairColor: "#1b1411",
  heightMeters: 1.74,
};
export const TOMAS: CharacterAppearance = {
  id: "tomas",
  outfit: "collared_shirt",
  outfitColor: "#d8cfb4",
  outfitSecondary: "#9b8f72",
  outfitAccent: "#6a5a40",
  hair: "parted",
  hairColor: "#9c9892",
  facialHair: "mustache_bushy",
  facialHairColor: "#b8b3aa",
  eyewear: "round_glasses",
  heightMeters: 1.66,
};
export const NENA: CharacterAppearance = {
  id: "nena",
  outfit: "patterned_robe",
  outfitColor: "#6c4c7c",
  outfitSecondary: "#47304f",
  outfitAccent: "#e2c98a",
  hair: "bun",
  hairColor: "#c9c6c0",
  eyewear: "round_glasses",
  heightMeters: 1.52,
};

// ---------------------------------------------------------------- generic scene act
export type Rigs = Record<string, CharacterRig2D>;

export interface ActBundle {
  env: BuiltEnvironment;
  rigs: Rigs;
  root: THREE.Group;
  extras: Record<string, THREE.Object3D>;
  disposeExtras?: () => void;
}

export interface ActSpec {
  build: () => ActBundle;
  envPreset: "garage_night" | "moody_blue_room" | "dusk_gold";
  background: string;
  fog: [string, number, number];
  bloom?: number;
  vignette?: number;
  /** Post grade saturation (constant or per frame). */
  saturation?: number | ((frame: number) => number);
  tint?: [number, number, number];
  onFrame: (frame: number, shot: DirectorShot, cam: THREE.PerspectiveCamera, b: ActBundle) => void;
}

export const SceneAct: React.FC<{ spec: ActSpec; shot: DirectorShot; frame: number }> = ({ spec, shot, frame }) => {
  const { camera, scene, gl } = useThree();
  const bundle = useMemo(() => spec.build(), [spec]);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, spec.envPreset);
    scene.environment = envMap;
    scene.background = new THREE.Color(spec.background);
    scene.fog = new THREE.Fog(spec.fog[0], spec.fog[1], spec.fog[2]);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      Object.values(bundle.rigs).forEach((r) => r.dispose());
      bundle.disposeExtras?.();
    };
  }, [gl, scene, bundle, spec]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);
  spec.onFrame(frame, shot, cam, bundle);

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={spec.bloom ?? 0.8}
        bloomThreshold={1.16}
        bloomRadius={0.72}
        vignetteDarkness={spec.vignette ?? 0.42}
        saturation={typeof spec.saturation === "function" ? spec.saturation(frame) : spec.saturation ?? 1}
        tint={spec.tint ?? [1, 1, 1]}
      />
    </>
  );
};

export function makeBundle(env: BuiltEnvironment, rigs: Rigs, extras: Record<string, THREE.Object3D> = {}): ActBundle {
  const root = new THREE.Group();
  root.add(env.group);
  Object.values(rigs).forEach((r) => root.add(r.group));
  Object.values(extras).forEach((o) => root.add(o));
  return { env, rigs, root, extras };
}

function anim(frame: number, id: string, seed: number, beats: DialogueBeat[], tilt = 0, lean = 0): MicroAnimResult {
  return evaluateMicroAnim(frame, FPS, {
    seed,
    speakerId: id,
    words: BARANGAY_WORDS,
    beats,
    baseHeadTiltDeg: tilt,
    baseTorsoLeanDeg: lean,
  });
}

export function stateFrom(
  a: MicroAnimResult,
  light: LightShading2D,
  s: Partial<CharacterFrameState> & { pose: CharacterFrameState["pose"]; expression: ExpressionName }
): CharacterFrameState {
  return {
    phoneme: a.phoneme,
    headTiltDeg: a.headTiltDeg,
    torsoLeanDeg: a.torsoLeanDeg,
    breathOffset: a.breathOffset,
    browBounce: a.browBounce,
    blink: a.blink,
    light,
    ...s,
  };
}

export const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t));

// ---------------------------------------------------------------- 1. BEDROOM
const BEDROOM_LIGHT: LightShading2D = {
  lightAngleDeg: -148,
  litColor: "#ffe5a8",
  shadowColor: "#1d3d7a",
  headShadeStrength: 0.3,
  torsoShadeStrength: 0.5,
  rimColor: "#ffcf6e",
  rimStrength: 0.8,
  ambientTint: "#1c3c7a",
  ambientBlend: 0.06,
};

const PHOTO_POS = new THREE.Vector3(0.08, 0.835, 0.37);

const bedroomSpec: ActSpec = {
  envPreset: "moody_blue_room",
  background: "#102140",
  fog: ["#162c54", 6.5, 18],
  build: () => {
    const env = buildMoodyRoomEnvironment();
    const mela = new CharacterRig2D(MELA).setPosition(-0.02, ROOM_BED_SEAT_Y + 0.03, 0.28);
    const tex = createCursedPhotoTexture();
    const photo = new THREE.Mesh(
      new THREE.PlaneGeometry(0.128, 0.156),
      new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(0.95, 0.95, 0.95) })
    );
    photo.position.copy(PHOTO_POS);
    photo.renderOrder = 3;
    const b = makeBundle(env, { mela }, { photo });
    b.disposeExtras = () => {
      tex.dispose();
      photo.geometry.dispose();
    };
    return b;
  },
  onFrame: (frame, shot, cam, b) => {
    const insert = shot.id === 2;
    const a = anim(frame, "mela", 37, [
      { frame: 4, headTiltDeg: 10, torsoLeanDeg: 6, expression: "deadpan_half_lid" },
      { frame: 70, headTiltDeg: -14, torsoLeanDeg: 8, expression: "worried_grimace" },
    ], 8, 5);
    b.rigs.mela.update(
      cam,
      stateFrom(a, BEDROOM_LIGHT, {
        pose: "sitting_bent_knees",
        upperPose: "two_hand_hold_prop",
        heldProp: insert ? "none" : "photo",
        expression: a.expressionOverride ?? "deadpan_half_lid",
        phoneme: "rest",
        facing: 1,
        lookX: 0.2,
        lookY: 0.6,
        anchorMode: "seat",
      }),
      b.env.keyLightPos
    );
    const photo = b.extras.photo;
    photo.visible = insert;
    photo.lookAt(cam.position);
  },
};

// ---------------------------------------------------------------- 2. SARI-SARI STORE
const STORE_LIGHT: LightShading2D = {
  lightAngleDeg: -40,
  litColor: "#fff3dc",
  shadowColor: "#3d5a54",
  headShadeStrength: 0.24,
  torsoShadeStrength: 0.4,
  rimColor: "#ffd9a0",
  rimStrength: 0.4,
  ambientTint: "#2d4a44",
  ambientBlend: 0.04,
};

const storeSpec: ActSpec = {
  envPreset: "moody_blue_room",
  background: "#2a3a36",
  fog: ["#3a4a46", 9, 24],
  bloom: 0.75,
  vignette: 0.4,
  build: () => {
    const env = buildStoreEnvironment();
    return makeBundle(env, {
      mela: new CharacterRig2D(MELA).setPosition(-0.38, 0, 0.35),
      frank: new CharacterRig2D(FRANK).setPosition(0.36, 0, 0.2),
      tomas: new CharacterRig2D(TOMAS).setPosition(0.25, 0, -1.32),
    });
  },
  onFrame: (frame, shot, cam, b) => {
    // Mela runs in from the left during the establishing shot
    const runT = (frame - 122) / (178 - 122);
    const running = frame < 178;
    b.rigs.mela.setPosition(lerp(-1.25, -0.38, runT), 0, lerp(0.95, 0.35, runT));

    const m = anim(frame, "mela", 41, [
      { frame: 126, headTiltDeg: 6, torsoLeanDeg: 10, expression: "worried_grimace" },
      { frame: 196, headTiltDeg: 14, torsoLeanDeg: 8, expression: "worried_grimace" },
      { frame: 262, headTiltDeg: -12, torsoLeanDeg: 2, expression: "surprised_wide" },
      { frame: 340, headTiltDeg: 10, torsoLeanDeg: -4, expression: "worried_grimace" },
      { frame: 500, headTiltDeg: -16, torsoLeanDeg: -6, expression: "surprised_wide" },
      { frame: 528, headTiltDeg: 12, torsoLeanDeg: -3, expression: "worried_grimace" },
    ]);
    let mPose: CharacterFrameState["pose"] = "idle_relaxed";
    if (running) mPose = "walk_stride";
    else if (frame < 262) mPose = "point_or_present";
    else if (frame >= 324 && frame < 409) mPose = "point_or_present";
    b.rigs.mela.update(
      cam,
      stateFrom(m, STORE_LIGHT, {
        pose: mPose,
        expression: m.expressionOverride ?? "worried_grimace",
        facing: 1,
        lookX: frame >= 324 && frame < 409 ? 0.5 : 0.35,
        gestureSide: 1,
        walkPhase: running ? (frame / 13) % 1 : 0,
      }),
      b.env.keyLightPos
    );

    const f = anim(frame, "frank", 59, [
      { frame: 200, headTiltDeg: -8, torsoLeanDeg: -6, expression: "surprised_wide" },
      { frame: 258, headTiltDeg: -15, torsoLeanDeg: -4, expression: "skeptical_smirk" },
      { frame: 300, headTiltDeg: 12, torsoLeanDeg: -2, expression: "deadpan_half_lid" },
    ], -4, -2);
    b.rigs.frank.update(
      cam,
      stateFrom(f, STORE_LIGHT, {
        pose: "hand_on_hip",
        heldProp: "bread_bag",
        expression: f.expressionOverride ?? "deadpan_half_lid",
        facing: -1,
        lookX: -0.4,
        gestureSide: -1,
      }),
      b.env.keyLightPos
    );

    const t = anim(frame, "tomas", 73, [
      { frame: 330, headTiltDeg: 12, torsoLeanDeg: 4, expression: "deadpan_half_lid" },
      { frame: 372, headTiltDeg: -10, torsoLeanDeg: 5, expression: "worried_grimace" },
    ], -3, 2);
    b.rigs.tomas.update(
      cam,
      stateFrom(t, STORE_LIGHT, {
        pose: "two_hand_hold_prop",
        heldProp: "none",
        expression: t.expressionOverride ?? "warm_smile",
        facing: -1,
        lookX: -0.45,
      }),
      b.env.keyLightPos
    );
    b.rigs.mela.group.visible = shot.id !== 7;
  },
};

// ---------------------------------------------------------------- 3. ALING NENA'S HOUSE
const NENA_LIGHT: LightShading2D = {
  lightAngleDeg: -110,
  litColor: "#fff1d8",
  shadowColor: "#4a2e1c",
  headShadeStrength: 0.3,
  torsoShadeStrength: 0.48,
  rimColor: "#ffb15c",
  rimStrength: 0.6,
  ambientTint: "#3a2414",
  ambientBlend: 0.06,
};

const nenaSpec: ActSpec = {
  envPreset: "moody_blue_room",
  background: "#1c120c",
  fog: ["#2a1c12", 7, 20],
  bloom: 0.85,
  build: () =>
    makeBundle(buildNenaHouseEnvironment(), {
      nena: new CharacterRig2D(NENA).setPosition(-0.38, 0, -0.9),
      mela: new CharacterRig2D(MELA).setPosition(0.38, 0, -0.45),
    }),
  onFrame: (frame, shot, cam, b) => {
    const n = anim(frame, "nena", 13, [
      { frame: 566, headTiltDeg: 8, torsoLeanDeg: 8, expression: "deadpan_half_lid" },
      { frame: 668, headTiltDeg: -14, torsoLeanDeg: 4, expression: "deadpan_half_lid" },
      { frame: 728, headTiltDeg: 15, torsoLeanDeg: 6, expression: "worried_grimace" },
      { frame: 790, headTiltDeg: -10, torsoLeanDeg: 7, expression: "deadpan_half_lid" },
    ], 4, 6);
    b.rigs.nena.update(
      cam,
      stateFrom(n, NENA_LIGHT, {
        pose: frame < 667 ? "two_hand_hold_prop" : "point_or_present",
        heldProp: "salt_bowl",
        expression: n.expressionOverride ?? "deadpan_half_lid",
        facing: 1,
        lookX: 0.45,
        gestureSide: 1,
      }),
      b.env.keyLightPos
    );
    const m = anim(frame, "mela", 29, [
      { frame: 570, headTiltDeg: -10, torsoLeanDeg: -4, expression: "worried_grimace" },
      { frame: 700, headTiltDeg: 14, torsoLeanDeg: -6, expression: "surprised_wide" },
      { frame: 790, headTiltDeg: -16, torsoLeanDeg: -8, expression: "worried_grimace" },
    ]);
    b.rigs.mela.update(
      cam,
      stateFrom(m, NENA_LIGHT, {
        pose: "idle_relaxed",
        expression: m.expressionOverride ?? "worried_grimace",
        facing: -1,
        lookX: -0.45,
      }),
      b.env.keyLightPos
    );
  },
};

// ---------------------------------------------------------------- 4. BAMBOO FOREST + DOORLESS HOUSE
export const FOREST_LIGHT: LightShading2D = {
  lightAngleDeg: 200,
  litColor: "#ffc78a",
  shadowColor: "#26362e",
  headShadeStrength: 0.32,
  torsoShadeStrength: 0.5,
  rimColor: "#ffae5c",
  rimStrength: 0.7,
  ambientTint: "#2e4036",
  ambientBlend: 0.08,
};

const forestSpec: ActSpec = {
  envPreset: "dusk_gold",
  background: "#56645a",
  fog: ["#5a6a60", 5.5, 26],
  bloom: 0.82,
  vignette: 0.5,
  build: () =>
    makeBundle(buildForestHouseEnvironment(), {
      mela: new CharacterRig2D(MELA).setPosition(0.6, 0, 0.2),
      frank: new CharacterRig2D(FRANK).setPosition(0.7, 0, 3.9),
    }),
  onFrame: (frame, shot, cam, b) => {
    const mela = b.rigs.mela;
    let pose: CharacterFrameState["pose"] = "idle_relaxed";
    let facing: -1 | 0 | 1 = -1;
    let walkPhase = 0;
    let gestureSide: -1 | 1 = -1;
    let backView = false;
    let palmMark = 0;
    let lookX = -0.3;
    let lookY = 0;
    if (shot.id === 12) {
      const t = (frame - 828) / 64;
      mela.setPosition(lerp(1.6, 0.5, t), 0, lerp(2.6, 0.6, t));
      pose = "walk_stride";
      walkPhase = (frame / 15) % 1;
    } else if (shot.id === 13) {
      const t = (frame - 892) / 66;
      mela.setPosition(lerp(-1.0, 0.0, t), 0, -0.72);
      pose = "walk_stride";
      facing = 1;
      walkPhase = (frame / 15) % 1;
      lookX = -0.2;
      lookY = -0.4;
    } else if (shot.id === 14 || shot.id === 15) {
      mela.setPosition(-0.45, 0, -0.95);
      pose = "point_or_present";
      gestureSide = -1;
      facing = -1;
      lookX = 0.5;
    } else if (shot.id === 16) {
      mela.setPosition(1.0, LOG_STACK_TOP_Y, HOUSE_FRONT_Z + 0.42);
      pose = "point_or_present";
      gestureSide = 1;
      facing = 0;
      lookY = -0.9;
    } else if (shot.id === 19) {
      mela.setPosition(-0.58, 0, 0.1);
      backView = true;
      facing = 0;
    } else if (shot.id === 21) {
      mela.setPosition(-0.22, 0, -0.95);
      pose = "palm_raised";
      gestureSide = 1;
      facing = 1;
      lookX = 0.6;
      lookY = 0.4;
      palmMark = Math.max(0, Math.min(1, (frame - 1420) / 40));
    }
    const m = anim(frame, "mela", 17, [
      { frame: 830, headTiltDeg: -6, torsoLeanDeg: 4, expression: "worried_grimace" },
      { frame: 958, headTiltDeg: -18, torsoLeanDeg: -8, expression: "surprised_wide" },
      { frame: 1000, headTiltDeg: -16, torsoLeanDeg: -6, expression: "worried_grimace" },
      { frame: 1092, headTiltDeg: 8, torsoLeanDeg: 4, expression: "worried_grimace" },
      { frame: 1402, headTiltDeg: -12, torsoLeanDeg: -9, expression: "surprised_wide" },
      { frame: 1444, headTiltDeg: 16, torsoLeanDeg: -6, expression: "worried_grimace" },
    ]);
    mela.update(
      cam,
      stateFrom(m, FOREST_LIGHT, {
        pose,
        expression: m.expressionOverride ?? "worried_grimace",
        facing,
        lookX,
        lookY,
        gestureSide,
        walkPhase,
        backView,
        palmMark,
      }),
      b.env.keyLightPos
    );

    const frank = b.rigs.frank;
    frank.group.visible = shot.id >= 19;
    if (frank.group.visible) {
      const f = anim(frame, "frank", 61, [
        { frame: 1270, headTiltDeg: 10, torsoLeanDeg: 0, expression: "creepy_wide_smile" },
        { frame: 1330, headTiltDeg: 18, torsoLeanDeg: 3, expression: "creepy_wide_smile" },
      ]);
      frank.update(
        cam,
        stateFrom(f, FOREST_LIGHT, {
          pose: "two_hand_hold_prop",
          heldProp: "wooden_box",
          expression: "creepy_wide_smile",
          // He never blinks and his grin never moves with his words
          phoneme: "rest",
          blink: false,
          facing: 0,
          lookX: -0.15,
          light: { ...FOREST_LIGHT, ambientBlend: 0.12 },
        }),
        b.env.keyLightPos
      );
    }
  },
};

// ---------------------------------------------------------------- 5. WELL ROOM
export const WELL_LIGHT: LightShading2D = {
  lightAngleDeg: 90,
  litColor: "#c8fff6",
  shadowColor: "#0c1c1e",
  headShadeStrength: 0.42,
  torsoShadeStrength: 0.62,
  rimColor: "#9ff2ea",
  rimStrength: 0.9,
  ambientTint: "#0f2a2c",
  ambientBlend: 0.22,
};

export const CROWD: Array<{ app: CharacterAppearance; pos: [number, number, number] }> = [
  {
    app: { id: "kid_redbag", outfit: "collared_shirt", outfitColor: "#e8e2d2", hair: "dome_short", hairColor: "#1e1612", backpackColor: "#c92a2a", heightMeters: 1.18 },
    pos: [-0.6, 0, -0.1],
  },
  {
    app: { id: "tanod", outfit: "sheriff_uniform", outfitColor: "#2e3d5c", outfitSecondary: "#1c2538", outfitAccent: "#d8c070", hat: "captain_cap", hatColor: "#26324c", heightMeters: 1.7 },
    pos: [0.75, 0, -0.05],
  },
  { app: { id: "c1", outfit: "collared_shirt", outfitColor: "#5a6b3c", hair: "parted", hairColor: "#2a201a", heightMeters: 1.72 }, pos: [-1.2, 0, -0.6] },
  { app: { id: "c2", outfit: "patterned_robe", outfitColor: "#7a3a46", hair: "bun", hairColor: "#141010", heightMeters: 1.58 }, pos: [-0.98, 0, 0.38] },
  { app: { id: "c3", outfit: "mechanic_jacket", outfitColor: "#3a4a56", hair: "dome_short", hairColor: "#3a2a20", heightMeters: 1.76 }, pos: [1.15, 0, 0.3] },
  { app: { id: "c4", outfit: "collared_shirt", outfitColor: "#8a7a5a", hair: "swept_tuft", hairColor: "#20160f", heightMeters: 1.68 }, pos: [1.3, 0, -0.78] },
  { app: { id: "c5", outfit: "hospital_gown", outfitColor: "#8fa4a8", hair: "bun", hairColor: "#bdb8b0", heightMeters: 1.5 }, pos: [-1.6, 0, 0.75] },
  { app: { id: "c6", outfit: "collared_shirt", outfitColor: "#4a3a5a", hair: "dome_short", hairColor: "#191210", heightMeters: 1.74 }, pos: [1.62, 0, 0.82] },
  { app: { id: "c7", outfit: "armor_tunic", outfitColor: "#5c5444", hair: "parted", hairColor: "#2c241c", heightMeters: 1.7 }, pos: [-1.0, 0, -1.5] },
  { app: { id: "c8", outfit: "collared_shirt", outfitColor: "#3c5a5a", hair: "swept_tuft", hairColor: "#2a1c14", heightMeters: 1.66 }, pos: [0.95, 0, -1.55] },
];

const wellSpec: ActSpec = {
  envPreset: "garage_night",
  background: "#050808",
  fog: ["#0a1414", 3.5, 11],
  bloom: 1.05,
  vignette: 0.6,
  build: () => {
    const rigs: Rigs = { doppel: new CharacterRig2D({ ...MELA, id: "doppel" }).setPosition(0.05, 0, 0.2) };
    for (const c of CROWD) rigs[c.app.id] = new CharacterRig2D(c.app).setPosition(...c.pos);
    return makeBundle(buildWellRoomEnvironment(), rigs);
  },
  onFrame: (frame, shot, cam, b) => {
    for (const c of CROWD) {
      b.rigs[c.app.id].update(
        cam,
        {
          pose: "idle_relaxed",
          expression: "deadpan_half_lid",
          backView: true,
          facing: 0,
          breathOffset: 0,
          light: WELL_LIGHT,
        },
        b.env.keyLightPos
      );
    }
    const turned = frame >= 1182;
    const d = anim(frame, "doppel", 7, [
      { frame: 1182, headTiltDeg: 14, torsoLeanDeg: 2, expression: "spiral_eyes" },
      { frame: 1214, headTiltDeg: -10, torsoLeanDeg: 4, expression: "spiral_eyes" },
    ]);
    b.rigs.doppel.update(
      cam,
      stateFrom(d, { ...WELL_LIGHT, ambientBlend: 0.12 }, {
        pose: shot.id === 18 ? "finger_to_lips" : "idle_relaxed",
        expression: "spiral_eyes",
        backView: !turned,
        facing: 0,
        gestureSide: 1,
        blink: false,
        lookX: (frame % 120) / 120,
        phoneme: shot.id === 18 && d.phoneme !== "rest" ? "O" : "rest",
      }),
      b.env.keyLightPos
    );
  },
};

const SPECS: Record<string, ActSpec> = {
  bedroom: bedroomSpec,
  store: storeSpec,
  nena: nenaSpec,
  forest: forestSpec,
  wellroom: wellSpec,
};

function findShot(frame: number): DirectorShot {
  return BARANGAY_SHOTS.find((s) => frame >= s.a && frame < s.b) ?? BARANGAY_SHOTS[BARANGAY_SHOTS.length - 1];
}

export const BarangayP4: React.FC = () => {
  const frame = useCurrentFrame();
  const shot = findShot(frame);
  const spec = SPECS[shot.scene];

  return (
    <AbsoluteFill style={{ background: "#07090c" }}>
      <ThreeCanvas
        width={WIDTH}
        height={HEIGHT}
        shadows="percentage"
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 38, near: 0.08, far: 160 }}
      >
        <SceneAct key={shot.scene} spec={spec} shot={shot} frame={frame} />
      </ThreeCanvas>
      <PopCaptions words={BARANGAY_WORDS} bottomPct={17.0} />
    </AbsoluteFill>
  );
};
