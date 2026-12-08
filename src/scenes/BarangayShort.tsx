// BarangayShort: "Ang Barangay na Nakalimot — Bahagi 1: Ang Balon"
// Complete 50-second (1,500 frames @ 30fps, 720x1280) Tagalog psychological-horror Three.js + Remotion short.
// High-DPI 2D outlined character rigs (Mela, Frank, Aling Nena, the child, the two "mothers", Mang Tomas and
// Mela's shadow double) inside three detailed PBR 3D sets (moonlit barangay street + old well, nipa-house
// interiors, Mang Tomas' sari-sari store) with Thin-Lens Bokeh DOF + Selective HDR Bloom + ACES Filmic,
// a 22-cut Camera Director schedule, voice-synced lip-sync and centered 1–2 word Tagalog PopCaptions.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { CharacterRig2D } from "../characters/CharacterRig2D";
import { evaluateMicroAnim, MicroAnimResult } from "../characters/poseSolver";
import { CharacterAppearance, CharacterFrameState, LightShading2D } from "../characters/types";
import { PopCaptions } from "../overlays/OverlayLayer";
import { applyCameraState, DirectorShot, evaluateShotCamera } from "./cameraDirector";
import { buildBarangayNightEnvironment } from "./environments/BarangayNightEnv";
import { buildBahayInteriorEnvironment } from "./environments/BahayInteriorEnv";
import { buildSariSariStoreEnvironment } from "./environments/SariSariStoreEnv";
import { createProceduralEnvMap } from "./pbrTextures";
import { CinematicPostFX } from "./postfx";
import {
  BARANGAY_SHOTS,
  BARANGAY_WORDS,
  DIALOGUE_BEATS,
  F,
  FPS,
  HEIGHT,
  POS,
  TOTAL_FRAMES,
  WIDTH,
} from "./barangayStory";

export const BARANGAY_FRAMES = TOTAL_FRAMES;

function findShot(frame: number): DirectorShot {
  return BARANGAY_SHOTS.find((s) => frame >= s.a && frame < s.b) ?? BARANGAY_SHOTS[BARANGAY_SHOTS.length - 1];
}

// ---------------------------------------------------------------- cast
const MELA: CharacterAppearance = {
  id: "mela",
  outfit: "collared_shirt",
  outfitColor: "#b79bd2",
  outfitSecondary: "#5a4a72",
  outfitAccent: "#f0d9a0",
  hair: "parted",
  hairColor: "#1e1a1c",
  heightMeters: 1.64,
};
const FRANK: CharacterAppearance = {
  id: "frank",
  outfit: "collared_shirt",
  outfitColor: "#2f6b5e",
  outfitSecondary: "#1d3a33",
  outfitAccent: "#d8c38a",
  hair: "dome_short",
  hairColor: "#17120f",
  heightMeters: 1.78,
};
const NENA: CharacterAppearance = {
  id: "nena",
  outfit: "patterned_robe",
  outfitColor: "#8a4b6e",
  outfitSecondary: "#4a2a40",
  outfitAccent: "#e9c985",
  hair: "bun",
  hairColor: "#cfcbc6",
  eyewear: "round_glasses",
  heightMeters: 1.55,
};
const BATA: CharacterAppearance = {
  id: "bata",
  outfit: "collared_shirt",
  outfitColor: "#ece6f2",
  outfitSecondary: "#b9afc9",
  outfitAccent: "#ffffff",
  hair: "parted",
  hairColor: "#1a1416",
  heightMeters: 1.12,
};
const INA: CharacterAppearance = {
  id: "ina",
  outfit: "patterned_robe",
  outfitColor: "#4f6f98",
  outfitSecondary: "#2c3f5a",
  outfitAccent: "#e8d7a8",
  hair: "bun",
  hairColor: "#2a2320",
  heightMeters: 1.6,
};
const TOMAS: CharacterAppearance = {
  id: "tomas",
  outfit: "collared_shirt",
  outfitColor: "#d6c48e",
  outfitSecondary: "#6a5a3a",
  outfitAccent: "#9a2a2a",
  facialHair: "mustache_bushy",
  facialHairColor: "#3a2a22",
  heightMeters: 1.7,
};

// ---------------------------------------------------------------- light rigs for the 2D cards
const MOON_LIGHT: LightShading2D = {
  lightAngleDeg: -120,
  litColor: "#dbe6ff",
  shadowColor: "#0f1830",
  headShadeStrength: 0.3,
  torsoShadeStrength: 0.48,
  rimColor: "#b9c9ff",
  rimStrength: 0.5,
  ambientTint: "#101828",
  ambientBlend: 0.08,
};
const BULB_LIGHT: LightShading2D = {
  lightAngleDeg: -100,
  litColor: "#ffd9a8",
  shadowColor: "#1a1c30",
  headShadeStrength: 0.3,
  torsoShadeStrength: 0.46,
  rimColor: "#ffc080",
  rimStrength: 0.5,
  ambientTint: "#1a1410",
  ambientBlend: 0.06,
};
const STORE_LIGHT: LightShading2D = {
  lightAngleDeg: -92,
  litColor: "#e8fff4",
  shadowColor: "#141a28",
  headShadeStrength: 0.28,
  torsoShadeStrength: 0.44,
  rimColor: "#cfe9dc",
  rimStrength: 0.4,
  ambientTint: "#141a1c",
  ambientBlend: 0.06,
};
const BLACKOUT_LIGHT: LightShading2D = {
  lightAngleDeg: 62, // phone glow from low-right
  litColor: "#a9dcff",
  shadowColor: "#05070c",
  headShadeStrength: 0.42,
  torsoShadeStrength: 0.62,
  rimColor: "#8fd0ff",
  rimStrength: 0.7,
  ambientTint: "#070a12",
  ambientBlend: 0.34,
};
const BEDROOM_LIGHT: LightShading2D = {
  lightAngleDeg: -150,
  litColor: "#c9d8ff",
  shadowColor: "#0c1020",
  headShadeStrength: 0.34,
  torsoShadeStrength: 0.52,
  rimColor: "#9fb6ff",
  rimStrength: 0.6,
  ambientTint: "#0e1220",
  ambientBlend: 0.1,
};
const YARD_LIGHT: LightShading2D = {
  lightAngleDeg: -90,
  litColor: "#dfe8ff",
  shadowColor: "#0a0d18",
  headShadeStrength: 0.36,
  torsoShadeStrength: 0.55,
  rimColor: "#c0d0ff",
  rimStrength: 0.55,
  ambientTint: "#0c1020",
  ambientBlend: 0.14,
};
const ANINO_LIGHT: LightShading2D = {
  lightAngleDeg: -60, // the well lantern grazes the shadow's right edge from above
  litColor: "#2a1a10",
  shadowColor: "#000000",
  headShadeStrength: 0.55,
  torsoShadeStrength: 0.7,
  rimColor: "#ffb062",
  rimStrength: 1.0,
  ambientTint: "#05060a",
  ambientBlend: 0.74,
};

const frameHash = (f: number, salt = 0) => {
  const x = Math.sin(f * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

function baseState(
  anim: MicroAnimResult,
  fallback: CharacterFrameState["expression"],
  light: LightShading2D,
  extra: Partial<CharacterFrameState>
): CharacterFrameState {
  return {
    pose: "idle_relaxed",
    expression: anim.expressionOverride ?? fallback,
    phoneme: anim.phoneme,
    headTiltDeg: anim.headTiltDeg,
    torsoLeanDeg: anim.torsoLeanDeg,
    breathOffset: anim.breathOffset,
    browBounce: anim.browBounce,
    blink: anim.blink,
    light,
    ...extra,
  };
}

function setLightIntensity(root: THREE.Object3D, name: string, factor: number) {
  const obj = root.getObjectByName(name) as (THREE.Light & { userData: { base?: number } }) | undefined;
  if (!obj || !("intensity" in obj)) return;
  if (obj.userData.base === undefined) obj.userData.base = obj.intensity;
  obj.intensity = (obj.userData.base ?? 0) * factor;
}

function setGroupEmissive(root: THREE.Object3D, name: string, factor: number) {
  const grp = root.getObjectByName(name);
  if (!grp) return;
  grp.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      const sm = m as THREE.MeshStandardMaterial & { userData: { baseEm?: number } };
      if (sm.emissiveIntensity === undefined) continue;
      if (sm.userData.baseEm === undefined) sm.userData.baseEm = sm.emissiveIntensity;
      sm.emissiveIntensity = (sm.userData.baseEm ?? 0) * factor;
    }
  });
}

// ---------------------------------------------------------------- ACT 1 & 5: moonlit street / the well
const StreetAct: React.FC<{ shot: DirectorShot; frame: number; mode: "street" | "well" }> = ({ shot, frame, mode }) => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildBarangayNightEnvironment();
    const mela = new CharacterRig2D(MELA);
    const frank = new CharacterRig2D(FRANK);
    const anino = new CharacterRig2D({ ...MELA, id: "anino" });
    const root = new THREE.Group();
    root.add(env.group, mela.group, frank.group, anino.group);
    return { env, mela, frank, anino, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "barangay_night");
    scene.environment = envMap;
    scene.background = new THREE.Color("#05070f");
    scene.fog = new THREE.Fog("#0a1020", 9, 40);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.mela.dispose();
      bundle.frank.dispose();
      bundle.anino.dispose();
    };
  }, [gl, scene, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  const mAnim = evaluateMicroAnim(frame, FPS, {
    seed: 11,
    speakerId: "mela",
    words: BARANGAY_WORDS,
    beats: DIALOGUE_BEATS.mela,
    baseHeadTiltDeg: 4,
    baseTorsoLeanDeg: 2,
  });
  const fAnim = evaluateMicroAnim(frame, FPS, {
    seed: 23,
    speakerId: "frank",
    words: BARANGAY_WORDS,
    beats: DIALOGUE_BEATS.frank,
    baseHeadTiltDeg: -5,
    baseTorsoLeanDeg: -3,
  });
  const aAnim = evaluateMicroAnim(frame, FPS, { seed: 97, beats: DIALOGUE_BEATS.anino, baseHeadTiltDeg: 6 });

  if (mode === "street") {
    // Walk home toward camera during shot 2, then stand and talk
    const u = Math.max(0, Math.min(1, (frame - F.walkStart) / (F.walkEnd - F.walkStart)));
    const walking = frame >= F.walkStart && frame < F.walkEnd;
    const mz = POS.street.melaWalkFromZ + (POS.street.mela[2] - POS.street.melaWalkFromZ) * u;
    const fz = POS.street.frankWalkFromZ + (POS.street.frank[2] - POS.street.frankWalkFromZ) * u;
    bundle.mela.setPosition(POS.street.mela[0], 0, mz);
    bundle.frank.setPosition(POS.street.frank[0], 0, fz);
    bundle.anino.group.visible = false;
    const travelled = (POS.street.melaWalkFromZ - mz) / 0.85;

    bundle.mela.update(
      cam,
      baseState(mAnim, "worried_grimace", MOON_LIGHT, {
        pose: walking ? "walk_stride" : frame >= 216 && frame < 300 ? "point_or_present" : "idle_relaxed",
        walkPhase: travelled % 1,
        facing: frame >= 370 ? 1 : 1,
        lookX: frame >= 370 ? 0.55 : 0.35,
        gestureSide: 1,
      }),
      bundle.env.keyLightPos
    );
    bundle.frank.update(
      cam,
      baseState(fAnim, "skeptical_smirk", MOON_LIGHT, {
        pose: walking ? "walk_stride" : frame >= 300 && frame < 370 ? "hand_on_hip" : "idle_relaxed",
        walkPhase: (travelled + 0.5) % 1,
        facing: -1,
        lookX: frame >= 370 ? 0.5 : -0.4,
        gestureSide: -1,
      }),
      bundle.env.keyLightPos
    );
  } else {
    bundle.mela.setPosition(POS.well.mela[0], 0, POS.well.mela[2]);
    bundle.frank.setPosition(POS.well.frank[0], 0, POS.well.frank[2]);
    bundle.anino.setPosition(POS.well.anino[0], 0, POS.well.anino[2]);
    bundle.anino.group.visible = frame >= F.aninoAppear;

    const recoil = frame >= 1235 ? Math.min(0.32, (frame - 1235) * 0.012) : 0;
    bundle.mela.setPosition(POS.well.mela[0] - recoil, 0, POS.well.mela[2] + recoil * 0.6);

    bundle.mela.update(
      cam,
      baseState(mAnim, "worried_grimace", MOON_LIGHT, {
        pose: frame >= 1105 && frame < 1235 ? "two_hand_hold_prop" : "idle_relaxed",
        heldProp: frame >= 1105 && frame < 1235 ? "phone" : "none",
        facing: 1,
        lookX: frame >= 1309 ? 0.55 : 0.4,
        lookY: frame >= 1160 && frame < 1235 ? 0.45 : 0,
        gestureSide: 1,
      }),
      bundle.env.keyLightPos
    );
    bundle.frank.update(
      cam,
      baseState(fAnim, "worried_grimace", MOON_LIGHT, {
        pose: frame < 1235 ? "point_or_present" : frame < 1309 ? "idle_relaxed" : "hand_on_hip",
        facing: frame >= 1309 ? -1 : 1,
        lookX: frame >= 1309 ? -0.45 : 0.5,
        lookY: frame < 1235 ? 0.4 : 0,
        gestureSide: 1,
      }),
      bundle.env.keyLightPos
    );
    bundle.anino.update(
      cam,
      baseState(aAnim, "deadpan_half_lid", ANINO_LIGHT, {
        pose: "idle_relaxed",
        facing: 0,
        lookX: 0,
        blink: false,
        phoneme: "rest",
      }),
      bundle.env.keyLightPos
    );
  }

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={0.8}
        bloomThreshold={1.16}
        bloomRadius={0.7}
        vignetteDarkness={0.4}
      />
    </>
  );
};

// ---------------------------------------------------------------- ACT 2: Aling Nena's sala
const NenaAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildBahayInteriorEnvironment("nena_sala");
    const nena = new CharacterRig2D(NENA).setPosition(POS.nena.nena[0], 0, POS.nena.nena[2]);
    const mela = new CharacterRig2D(MELA).setPosition(POS.nena.mela[0], 0, POS.nena.mela[2]);
    const root = new THREE.Group();
    root.add(env.group, nena.group, mela.group);
    return { env, nena, mela, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "warm_interior");
    scene.environment = envMap;
    scene.background = new THREE.Color("#07080c");
    scene.fog = new THREE.Fog("#0c0e16", 10, 30);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.nena.dispose();
      bundle.mela.dispose();
    };
  }, [gl, scene, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  // Candle flicker
  const candle = bundle.env.group.getObjectByName("candle_light") as THREE.PointLight | undefined;
  if (candle) {
    if (candle.userData.base === undefined) candle.userData.base = candle.intensity;
    candle.intensity = candle.userData.base * (0.8 + 0.35 * frameHash(frame, 3));
  }

  const nAnim = evaluateMicroAnim(frame, FPS, {
    seed: 37,
    speakerId: "nena",
    words: BARANGAY_WORDS,
    beats: DIALOGUE_BEATS.nena,
    baseHeadTiltDeg: -4,
    baseTorsoLeanDeg: 3,
  });
  const mAnim = evaluateMicroAnim(frame, FPS, {
    seed: 11,
    speakerId: "mela",
    words: BARANGAY_WORDS,
    beats: DIALOGUE_BEATS.mela,
    baseHeadTiltDeg: 6,
    baseTorsoLeanDeg: 3,
  });

  bundle.nena.update(
    cam,
    baseState(nAnim, "deadpan_half_lid", BULB_LIGHT, {
      pose: frame < 540 ? "two_hand_hold_prop" : "idle_relaxed",
      heldProp: frame < 540 ? "folded_cloth" : "none",
      facing: -1,
      lookX: -0.4,
      gestureSide: -1,
    }),
    bundle.env.keyLightPos
  );
  bundle.mela.update(
    cam,
    baseState(mAnim, "worried_grimace", BULB_LIGHT, {
      pose: "idle_relaxed",
      facing: 1,
      lookX: 0.45,
      gestureSide: 1,
    }),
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
        vignetteDarkness={0.38}
      />
    </>
  );
};

// ---------------------------------------------------------------- ACT 3: sari-sari store (clocks + blackout)
const StoreAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildSariSariStoreEnvironment();
    const mela = new CharacterRig2D(MELA).setPosition(POS.store.mela[0], 0, POS.store.mela[2]);
    const frank = new CharacterRig2D(FRANK).setPosition(POS.store.frank[0], 0, POS.store.frank[2]);
    const bata = new CharacterRig2D(BATA).setPosition(POS.store.bata[0], 0, POS.store.bata[2]);
    const tomas = new CharacterRig2D(TOMAS).setPosition(POS.store.tomas[0], 0, POS.store.tomas[2]);
    const root = new THREE.Group();
    root.add(env.group, mela.group, frank.group, bata.group, tomas.group);
    return { env, mela, frank, bata, tomas, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "store_night");
    scene.environment = envMap;
    scene.background = new THREE.Color("#05060a");
    scene.fog = new THREE.Fog("#0a0c12", 12, 40);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.mela.dispose();
      bundle.frank.dispose();
      bundle.bata.dispose();
      bundle.tomas.dispose();
    };
  }, [gl, scene, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  // Lighting state machine: steady -> stuttering flicker -> blackout (phone glow) -> stutter back on
  let lamp = 1.0;
  if (frame >= F.lightsFlickerStart && frame < F.lightsOut) {
    lamp = frameHash(frame, 7) > 0.38 ? 1.0 : 0.12;
  } else if (frame >= F.lightsOut && frame < F.lightsOn) {
    lamp = 0.0;
  } else if (frame >= F.lightsOn && frame < F.lightsOn + 7) {
    lamp = frameHash(frame, 9) > 0.5 ? 1.0 : 0.1;
  }
  const blackout = frame >= F.lightsOut && frame < F.lightsOn;
  setLightIntensity(bundle.env.group, "store_light", lamp);
  setLightIntensity(bundle.env.group, "shelf_light", lamp);
  setLightIntensity(bundle.env.group, "key_light", 0.25 + 0.75 * lamp);
  setGroupEmissive(bundle.env.group, "store_lamps", Math.max(0.04, lamp));
  const glow = bundle.env.group.getObjectByName("emergency_glow") as THREE.PointLight | undefined;
  if (glow) {
    glow.intensity = blackout ? 5.5 + 1.2 * frameHash(frame, 5) : 0;
    glow.position.set(POS.store.mela[0] + 0.1, 1.08, POS.store.mela[2] + 0.35);
  }
  scene.background = new THREE.Color(blackout ? "#020304" : "#05060a");

  const rig = blackout ? BLACKOUT_LIGHT : STORE_LIGHT;

  const mAnim = evaluateMicroAnim(frame, FPS, {
    seed: 11,
    speakerId: "mela",
    words: BARANGAY_WORDS,
    beats: DIALOGUE_BEATS.mela,
    baseHeadTiltDeg: 4,
    baseTorsoLeanDeg: 2,
  });
  const fAnim = evaluateMicroAnim(frame, FPS, {
    seed: 23,
    speakerId: "frank",
    words: BARANGAY_WORDS,
    beats: DIALOGUE_BEATS.frank,
    baseHeadTiltDeg: -5,
    baseTorsoLeanDeg: -3,
  });
  const bAnim = evaluateMicroAnim(frame, FPS, {
    seed: 61,
    speakerId: "bata",
    words: BARANGAY_WORDS,
    beats: DIALOGUE_BEATS.bata,
    baseHeadTiltDeg: 10,
    baseTorsoLeanDeg: 2,
  });
  const tAnim = evaluateMicroAnim(frame, FPS, {
    seed: 43,
    beats: DIALOGUE_BEATS.tomas,
    baseHeadTiltDeg: -3,
    baseTorsoLeanDeg: 1,
  });

  bundle.bata.group.visible = frame >= F.bataAppear && frame < F.bataVanish;

  bundle.mela.update(
    cam,
    baseState(mAnim, "deadpan_half_lid", rig, {
      pose: frame >= 690 ? "two_hand_hold_prop" : "idle_relaxed",
      heldProp: frame >= 690 ? "phone" : "none",
      facing: frame >= F.bataAppear ? 1 : 1,
      lookX: frame >= F.bataAppear ? 0.7 : frame >= 705 ? -0.5 : 0.2,
      lookY: frame >= 705 && frame < 768 ? -0.35 : frame >= 690 && frame < 705 ? 0.5 : 0,
      gestureSide: 1,
    }),
    bundle.env.keyLightPos
  );
  bundle.frank.update(
    cam,
    baseState(fAnim, "deadpan_half_lid", rig, {
      pose: frame < 705 ? "hand_on_hip" : "idle_relaxed",
      facing: frame >= F.bataAppear ? 1 : -1,
      lookX: frame >= F.bataAppear ? 0.6 : frame >= 705 ? -0.6 : -0.3,
      lookY: frame >= 705 && frame < 768 ? -0.35 : frame >= 797 && frame < 840 ? 0.6 : 0,
      gestureSide: -1,
    }),
    bundle.env.keyLightPos
  );
  bundle.bata.update(
    cam,
    baseState(bAnim, "deadpan_half_lid", rig, {
      pose: "idle_relaxed",
      facing: 0,
      lookX: 0,
      lookY: 0.75,
      blink: false,
    }),
    bundle.env.keyLightPos
  );
  bundle.tomas.update(
    cam,
    baseState(tAnim, "deadpan_half_lid", rig, {
      pose: "idle_relaxed",
      facing: -1,
      lookX: -0.3,
      phoneme: "rest",
    }),
    bundle.env.keyLightPos
  );

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={blackout ? 0.95 : 0.78}
        bloomThreshold={1.15}
        bloomRadius={0.7}
        vignetteDarkness={blackout ? 0.55 : 0.36}
      />
    </>
  );
};

// ---------------------------------------------------------------- ACT 4: Mela's bedroom at midnight
const BedroomAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildBahayInteriorEnvironment("mela_kuwarto");
    const mela = new CharacterRig2D(MELA).setPosition(POS.bedroom.mela[0], 0, POS.bedroom.mela[2]);
    const inaFake = new CharacterRig2D({ ...INA, id: "ina_fake" }).setPosition(
      POS.bedroom.inaFake[0],
      0,
      POS.bedroom.inaFake[2]
    );
    const inaReal = new CharacterRig2D({ ...INA, id: "ina_real" }).setPosition(
      POS.bedroom.inaReal[0],
      0,
      POS.bedroom.inaReal[2]
    );
    const root = new THREE.Group();
    root.add(env.group, mela.group, inaFake.group, inaReal.group);
    return { env, mela, inaFake, inaReal, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "warm_interior");
    scene.environment = envMap;
    scene.background = new THREE.Color("#05060c");
    scene.fog = new THREE.Fog("#0a0c18", 12, 34);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.mela.dispose();
      bundle.inaFake.dispose();
      bundle.inaReal.dispose();
    };
  }, [gl, scene, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  const mAnim = evaluateMicroAnim(frame, FPS, {
    seed: 11,
    speakerId: "mela",
    words: BARANGAY_WORDS,
    beats: DIALOGUE_BEATS.mela,
    baseHeadTiltDeg: -4,
    baseTorsoLeanDeg: 3,
  });
  const fakeAnim = evaluateMicroAnim(frame, FPS, { seed: 71, beats: DIALOGUE_BEATS.inaFake, baseHeadTiltDeg: 2 });
  const realAnim = evaluateMicroAnim(frame, FPS, { seed: 73, beats: DIALOGUE_BEATS.inaReal, baseHeadTiltDeg: 5 });

  bundle.mela.update(
    cam,
    baseState(mAnim, "worried_grimace", BEDROOM_LIGHT, {
      pose: "idle_relaxed",
      facing: 1,
      lookX: 0.35,
      lookY: -0.2,
    }),
    bundle.env.keyLightPos
  );
  // The thing in the yard: smiling, eyes locked, never blinks, slow unnatural stillness
  bundle.inaFake.update(
    cam,
    baseState(fakeAnim, "warm_smile", YARD_LIGHT, {
      pose: "idle_relaxed",
      facing: 0,
      lookX: 0,
      lookY: 0,
      blink: false,
      phoneme: frame >= 968 && frame < 1000 ? (["O", "M", "E", "A"] as const)[Math.floor(frame / 5) % 4] : "rest",
      breathOffset: 0,
    }),
    bundle.env.keyLightPos
  );
  bundle.inaReal.update(
    cam,
    baseState(realAnim, "deadpan_half_lid", BULB_LIGHT, {
      pose: "two_hand_hold_prop",
      heldProp: "coffee_cup",
      facing: 1,
      lookX: 0.5,
      lookY: 0.4,
      phoneme: "rest",
    }),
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
        bloomRadius={0.7}
        vignetteDarkness={0.42}
      />
    </>
  );
};

export const BarangayShort: React.FC = () => {
  const frame = useCurrentFrame();
  const shot = findShot(frame);

  // Dark pulse on the shadow reveal (a brief darkening instead of a white flash)
  let darkOpacity = 0;
  if (frame >= F.aninoSting && frame < F.aninoSting + 5) {
    darkOpacity = [0.55, 0.42, 0.28, 0.14, 0.05][frame - F.aninoSting];
  }

  return (
    <AbsoluteFill style={{ background: "#04050a" }}>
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
        camera={{ fov: 38, near: 0.15, far: 160 }}
      >
        {(shot.scene === "street" || shot.scene === "well") && (
          <StreetAct key={shot.scene} shot={shot} frame={frame} mode={shot.scene === "well" ? "well" : "street"} />
        )}
        {shot.scene === "nena" && <NenaAct shot={shot} frame={frame} />}
        {shot.scene === "store" && <StoreAct shot={shot} frame={frame} />}
        {shot.scene === "bedroom" && <BedroomAct shot={shot} frame={frame} />}
      </ThreeCanvas>
      {darkOpacity > 0 && <AbsoluteFill style={{ background: "#000000", opacity: darkOpacity }} />}
      <PopCaptions words={BARANGAY_WORDS} bottomPct={17.0} />
    </AbsoluteFill>
  );
};
