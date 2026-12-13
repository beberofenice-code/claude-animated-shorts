// LolaIsingShort: "Ang Lihim ni Lola Ising" — complete 156s (4,680 frames @ 30fps, 720x1280)
// Three.js + Remotion animated drama short in the cartoon-3d-short 2D-in-3D PBR style.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { CharacterRig2D } from "../characters/CharacterRig2D";
import { evaluateMicroAnim } from "../characters/poseSolver";
import { CharacterAppearance, HeldPropKind, LightShading2D, PoseName } from "../characters/types";
import { PopCaptions } from "../overlays/OverlayLayer";
import { applyCameraState, DirectorShot, evaluateShotCamera } from "./cameraDirector";
import {
  buildAncestralSalaEnvironment,
  SALA_ROCKER_POS,
  SALA_ROCKER_SEAT_Y,
  SalaMood,
} from "./environments/AncestralSalaEnv";
import { buildBaguioPinesEnvironment } from "./environments/BaguioPinesEnv";
import { buildBarangayGateEnvironment } from "./environments/BarangayGateEnv";
import { buildMoodyRoomEnvironment, ROOM_BED_SEAT_Y } from "./environments/MoodyRoomEnv";
import { createProceduralEnvMap } from "./pbrTextures";
import { CinematicPostFX } from "./postfx";
import {
  FLASH_FRAMES,
  FPS,
  HEIGHT,
  LOLA_DIALOGUE_BEATS,
  SHOTS,
  TOTAL_FRAMES,
  WIDTH,
} from "./lolaIsingStory";
import { LOLA_WORDS } from "./lolaIsingWords";

export const LOLA_ISING_FRAMES = TOTAL_FRAMES;

function findShot(frame: number): DirectorShot {
  return SHOTS.find((s) => frame >= s.a && frame < s.b) ?? SHOTS[SHOTS.length - 1];
}

// Shared distinct cast appearances
const APP_LOLA: CharacterAppearance = {
  id: "lola",
  outfit: "patterned_robe",
  outfitColor: "#8b6d96",
  outfitSecondary: "#5d4368",
  outfitAccent: "#e8c678",
  hair: "bun",
  hairColor: "#e4e7ee",
  eyewear: "round_glasses",
  heightMeters: 1.6,
};

const APP_RAMON: CharacterAppearance = {
  id: "ramon",
  outfit: "collared_shirt",
  outfitColor: "#7c3535",
  outfitSecondary: "#2c1d1d",
  outfitAccent: "#d9a84e",
  hair: "parted",
  hairColor: "#231f20",
  facialHair: "mustache_chevron",
  facialHairColor: "#231f20",
  heightMeters: 1.82,
};

const APP_BING: CharacterAppearance = {
  id: "bing",
  outfit: "patterned_robe",
  outfitColor: "#b83a68",
  outfitSecondary: "#5e1d38",
  outfitAccent: "#f2c64b",
  hair: "bun",
  hairColor: "#261e1c",
  eyewear: "forehead_sunglasses",
  sunglassTint: "#1a1826",
  heightMeters: 1.7,
};

const APP_LOLO: CharacterAppearance = {
  id: "lolo",
  outfit: "hospital_gown",
  outfitColor: "#9eb8a8",
  outfitSecondary: "#5b7365",
  hair: "dome_short",
  hairColor: "#dde2ea",
  facialHair: "mustache_bushy",
  facialHairColor: "#cfd6e0",
  heightMeters: 1.74,
};

const APP_JUNJUN: CharacterAppearance = {
  id: "junjun",
  outfit: "mechanic_jacket",
  outfitColor: "#1e8a5c",
  outfitSecondary: "#f2f6f8",
  outfitAccent: "#f08028",
  hat: "captain_cap",
  hatColor: "#1b6e49",
  hair: "swept_tuft",
  hairColor: "#201b18",
  heightMeters: 1.75,
};

const APP_ABOGADO: CharacterAppearance = {
  id: "abogado",
  outfit: "suit_waistcoat",
  outfitColor: "#24324a",
  outfitSecondary: "#3e4c66",
  outfitAccent: "#e4b94a",
  hair: "parted",
  hairColor: "#2b2b30",
  eyewear: "round_glasses",
  heightMeters: 1.8,
};

const APP_BUYER: CharacterAppearance = {
  id: "buyer",
  outfit: "collared_shirt",
  outfitColor: "#3b6b8c",
  outfitSecondary: "#243b4d",
  outfitAccent: "#e2bc68",
  hair: "dome_short",
  hairColor: "#362820",
  heightMeters: 1.76,
};

const APP_NEIGHBOR1: CharacterAppearance = {
  id: "neighbor1",
  outfit: "collared_shirt",
  outfitColor: "#c4953a",
  outfitSecondary: "#5e4618",
  hair: "bun",
  hairColor: "#2a201b",
  heightMeters: 1.66,
};

const APP_NEIGHBOR2: CharacterAppearance = {
  id: "neighbor2",
  outfit: "collared_shirt",
  outfitColor: "#4d7ea8",
  outfitSecondary: "#253e54",
  hair: "dome_short",
  hairColor: "#25201c",
  heightMeters: 1.7,
};

// === 1. ANCESTRAL SALA (WARM DAY / NIGHT WARM / TENSE NIGHT) ===
const SalaAct: React.FC<{ shot: DirectorShot; frame: number; mood: SalaMood }> = ({
  shot,
  frame,
  mood,
}) => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildAncestralSalaEnvironment(mood);
    const lola = new CharacterRig2D(APP_LOLA);
    const ramon = new CharacterRig2D(APP_RAMON);
    const bing = new CharacterRig2D(APP_BING);
    const junjun = new CharacterRig2D(APP_JUNJUN);
    const abogado = new CharacterRig2D(APP_ABOGADO);
    const buyer = new CharacterRig2D(APP_BUYER);

    const root = new THREE.Group();
    root.add(env.group, lola.group, ramon.group, bing.group, junjun.group, abogado.group, buyer.group);
    return { env, lola, ramon, bing, junjun, abogado, buyer, root };
  }, [mood]);

  useEffect(() => {
    const preset = mood === "warm_day" ? "dusk_gold" : "moody_blue_room";
    const envMap = createProceduralEnvMap(gl, preset);
    scene.environment = envMap;
    scene.background = new THREE.Color(
      mood === "warm_day" ? "#2d2118" : mood === "night_warm" ? "#16121a" : "#1c1012"
    );
    scene.fog = new THREE.Fog(
      mood === "warm_day" ? "#473424" : mood === "night_warm" ? "#1b1620" : "#241315",
      7.5,
      20
    );
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.lola.dispose();
      bundle.ramon.dispose();
      bundle.bing.dispose();
      bundle.junjun.dispose();
      bundle.abogado.dispose();
      bundle.buyer.dispose();
    };
  }, [gl, scene, bundle, mood]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  const salaLight: LightShading2D =
    mood === "warm_day"
      ? {
          lightAngleDeg: -145,
          litColor: "#fff0c8",
          shadowColor: "#4d3524",
          headShadeStrength: 0.22,
          torsoShadeStrength: 0.36,
          rimColor: "#ffd884",
          rimStrength: 0.55,
          ambientTint: "#6e4b2e",
          ambientBlend: 0.04,
        }
      : mood === "night_warm"
      ? {
          lightAngleDeg: -95,
          litColor: "#ffe0a3",
          shadowColor: "#24223b",
          headShadeStrength: 0.28,
          torsoShadeStrength: 0.44,
          rimColor: "#ffbe66",
          rimStrength: 0.62,
          ambientTint: "#282238",
          ambientBlend: 0.08,
        }
      : {
          lightAngleDeg: -85,
          litColor: "#ffb894",
          shadowColor: "#2e161d",
          headShadeStrength: 0.32,
          torsoShadeStrength: 0.48,
          rimColor: "#ff7e52",
          rimStrength: 0.72,
          ambientTint: "#3a1a1d",
          ambientBlend: 0.1,
        };

  const lolaAnim = evaluateMicroAnim(frame, FPS, {
    seed: 11,
    speakerId: "lola",
    words: LOLA_WORDS,
    beats: LOLA_DIALOGUE_BEATS.lola,
    baseHeadTiltDeg: 5,
    baseTorsoLeanDeg: 3,
  });
  const ramonAnim = evaluateMicroAnim(frame, FPS, {
    seed: 23,
    speakerId: "ramon",
    words: LOLA_WORDS,
    beats: LOLA_DIALOGUE_BEATS.ramon,
    baseHeadTiltDeg: -6,
    baseTorsoLeanDeg: 4,
  });
  const bingAnim = evaluateMicroAnim(frame, FPS, {
    seed: 37,
    speakerId: "bing",
    words: LOLA_WORDS,
    beats: LOLA_DIALOGUE_BEATS.bing,
    baseHeadTiltDeg: -5,
    baseTorsoLeanDeg: -3,
  });
  const junAnim = evaluateMicroAnim(frame, FPS, {
    seed: 43,
    speakerId: "junjun",
    words: LOLA_WORDS,
    beats: LOLA_DIALOGUE_BEATS.junjun,
    baseHeadTiltDeg: 6,
    baseTorsoLeanDeg: 4,
  });
  const abogAnim = evaluateMicroAnim(frame, FPS, {
    seed: 59,
    speakerId: "abogado",
    words: LOLA_WORDS,
    beats: LOLA_DIALOGUE_BEATS.abogado,
    baseHeadTiltDeg: -4,
    baseTorsoLeanDeg: 2,
  });

  // Hide all by default, then enable & position active cast for the current beat
  bundle.lola.group.visible = false;
  bundle.ramon.group.visible = false;
  bundle.bing.group.visible = false;
  bundle.junjun.group.visible = false;
  bundle.abogado.group.visible = false;
  bundle.buyer.group.visible = false;

  const sid = shot.id;

  // Lola sits in the rocking chair during Shots 1..27 and 33..40
  const showLola = sid <= 27 || (sid >= 33 && sid <= 40);
  if (showLola) {
    bundle.lola.group.visible = true;
    bundle.lola.setPosition(SALA_ROCKER_POS.x + 0.04, SALA_ROCKER_SEAT_Y + 0.04, SALA_ROCKER_POS.z + 0.14);
    let lolaProp: HeldPropKind = "none";
    let lolaUpper: PoseName = "idle_relaxed";
    if (sid === 7) {
      lolaProp = "envelope";
      lolaUpper = "two_hand_hold_prop";
    } else if (sid === 19) {
      lolaProp = "contract_paper";
      lolaUpper = "two_hand_hold_prop";
    } else if (sid >= 23 && sid <= 25) {
      lolaProp = "pandesal_bag";
      lolaUpper = "two_hand_hold_prop";
    }
    bundle.lola.update(
      cam,
      {
        pose: "sitting_bent_knees",
        upperPose: lolaUpper,
        heldProp: lolaProp,
        expression: lolaAnim.expressionOverride ?? (sid >= 21 && sid <= 25 ? "warm_smile" : "worried_grimace"),
        phoneme: lolaAnim.phoneme,
        facing: 1,
        lookX: 0.35,
        headTiltDeg: lolaAnim.headTiltDeg,
        torsoLeanDeg: lolaAnim.torsoLeanDeg,
        breathOffset: lolaAnim.breathOffset,
        browBounce: lolaAnim.browBounce,
        blink: lolaAnim.blink,
        anchorMode: "seat",
        light: salaLight,
      },
      bundle.env.keyLightPos
    );
  }

  // Tito Ramon active in opening (1..7), claiming (11..12), deed trick (17..20), mocking (26..27),
  // tense fight (33..40), celebration (45..46), and climax (47..51)
  const showRamon =
    sid <= 7 || (sid >= 11 && sid <= 12) || (sid >= 17 && sid <= 20) || (sid >= 26 && sid <= 27) || (sid >= 33 && sid <= 40) || sid >= 45;
  if (showRamon) {
    bundle.ramon.group.visible = true;
    if (sid >= 26 && sid <= 27) {
      bundle.ramon.setPosition(1.05, 0, -0.35);
    } else if (sid >= 45 && sid <= 46) {
      bundle.ramon.setPosition(-0.22, 0, 0.15);
    } else if (sid >= 47) {
      bundle.ramon.setPosition(0.32, 0, 0.18);
    } else {
      bundle.ramon.setPosition(0.35, 0, 0.22);
    }

    let rProp: HeldPropKind = "none";
    let rPose: PoseName = "point_or_present";
    if (sid >= 1 && sid <= 4) {
      rProp = "suitcase";
      rPose = "two_hand_hold_prop";
    } else if (sid >= 11 && sid <= 12) {
      rPose = "hand_on_hip";
    } else if (sid >= 17 && sid <= 20) {
      rProp = "contract_paper";
      rPose = sid === 20 ? "two_hand_hold_prop" : "point_or_present";
    } else if (sid >= 26 && sid <= 27) {
      rPose = "hand_on_hip";
    } else if (sid >= 33 && sid <= 35) {
      rProp = "contract_paper";
      rPose = "point_or_present";
    } else if (sid >= 45 && sid <= 46) {
      rProp = "contract_paper";
      rPose = "point_or_present";
    } else if (sid >= 47) {
      rPose = sid >= 50 ? "point_or_present" : "hand_on_hip";
    }

    bundle.ramon.update(
      cam,
      {
        pose: rPose,
        heldProp: rProp,
        expression: ramonAnim.expressionOverride ?? "skeptical_smirk",
        phoneme: ramonAnim.phoneme,
        facing: sid >= 47 ? -1 : -1,
        lookX: -0.3,
        gestureSide: -1,
        headTiltDeg: ramonAnim.headTiltDeg,
        torsoLeanDeg: ramonAnim.torsoLeanDeg,
        breathOffset: ramonAnim.breathOffset,
        browBounce: ramonAnim.browBounce,
        blink: ramonAnim.blink,
        light: salaLight,
      },
      bundle.env.keyLightPos
    );
  }

  // Tita Bing active in opening background (3..6), ATM/handbag (13..16), tense meeting (33..35, 40),
  // celebration (45..46), and climax (47..51)
  const showBing =
    (sid >= 3 && sid <= 6) || (sid >= 13 && sid <= 16) || (sid >= 33 && sid <= 35) || sid === 40 || sid >= 45;
  if (showBing) {
    bundle.bing.group.visible = true;
    if (sid >= 13 && sid <= 16) {
      bundle.bing.setPosition(0.45, 0, 0.2);
    } else if (sid >= 45 && sid <= 46) {
      bundle.bing.setPosition(0.55, 0, 0.15);
    } else if (sid >= 47) {
      bundle.bing.setPosition(0.95, 0, 0.12);
    } else {
      bundle.bing.setPosition(1.02, 0, -0.35);
    }

    let bProp: HeldPropKind = "none";
    let bPose: PoseName = "hand_on_hip";
    if (sid === 15) {
      bProp = "atm_card";
      bPose = "point_or_present";
    } else if (sid === 16 || sid === 46) {
      bProp = "handbag";
      bPose = "two_hand_hold_prop";
    } else if (sid >= 13 && sid <= 14) {
      bPose = "point_or_present";
    } else if (sid >= 50) {
      bPose = "point_or_present";
    }

    bundle.bing.update(
      cam,
      {
        pose: bPose,
        heldProp: bProp,
        expression: bingAnim.expressionOverride ?? "skeptical_smirk",
        phoneme: bingAnim.phoneme,
        facing: -1,
        lookX: -0.35,
        gestureSide: -1,
        headTiltDeg: bingAnim.headTiltDeg,
        torsoLeanDeg: bingAnim.torsoLeanDeg,
        breathOffset: bingAnim.breathOffset,
        browBounce: bingAnim.browBounce,
        blink: bingAnim.blink,
        light: salaLight,
      },
      bundle.env.keyLightPos
    );
  }

  // Jun-jun active in warm night pandesal visit (21..25)
  if (sid >= 21 && sid <= 25) {
    bundle.junjun.group.visible = true;
    bundle.junjun.setPosition(0.22, 0, 0.12);
    bundle.junjun.update(
      cam,
      {
        pose: sid <= 22 ? "two_hand_hold_prop" : "point_or_present",
        heldProp: sid <= 22 ? "pandesal_bag" : "none",
        expression: junAnim.expressionOverride ?? "warm_smile",
        phoneme: junAnim.phoneme,
        facing: -1,
        lookX: -0.3,
        gestureSide: -1,
        headTiltDeg: junAnim.headTiltDeg,
        torsoLeanDeg: junAnim.torsoLeanDeg,
        breathOffset: junAnim.breathOffset,
        browBounce: junAnim.browBounce,
        blink: junAnim.blink,
        light: salaLight,
      },
      bundle.env.keyLightPos
    );
  }

  // Abogado & Buyer active in climax (47..51)
  if (sid >= 47 && sid <= 51) {
    bundle.abogado.group.visible = true;
    bundle.abogado.setPosition(-0.58, 0, 0.15);
    bundle.abogado.update(
      cam,
      {
        pose: sid <= 48 ? "two_hand_hold_prop" : "point_or_present",
        heldProp: "contract_paper",
        expression: abogAnim.expressionOverride ?? "deadpan_half_lid",
        phoneme: abogAnim.phoneme,
        facing: 1,
        lookX: 0.35,
        gestureSide: 1,
        headTiltDeg: abogAnim.headTiltDeg,
        torsoLeanDeg: abogAnim.torsoLeanDeg,
        breathOffset: abogAnim.breathOffset,
        browBounce: abogAnim.browBounce,
        blink: abogAnim.blink,
        light: salaLight,
      },
      bundle.env.keyLightPos
    );

    bundle.buyer.group.visible = true;
    bundle.buyer.setPosition(-1.22, 0, -0.25);
    bundle.buyer.update(
      cam,
      {
        pose: "hand_on_hip",
        heldProp: "clipboard",
        expression: sid >= 49 ? "surprised_wide" : "deadpan_half_lid",
        phoneme: "rest",
        facing: 1,
        lookX: 0.4,
        headTiltDeg: -4,
        torsoLeanDeg: 2,
        breathOffset: Math.sin(frame * 0.08) * 3,
        light: salaLight,
      },
      bundle.env.keyLightPos
    );
  }

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={mood === "warm_day" ? 0.72 : 0.85}
        bloomThreshold={1.16}
        bloomRadius={0.7}
      />
    </>
  );
};

// === 2. LOLO'S BEDROOM / LOLA'S SECRET ROOM (MOODY BLUE + GOLDEN SUNBEAM) ===
const LoloRoomAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildMoodyRoomEnvironment();
    const lolo = new CharacterRig2D(APP_LOLO);
    const lola = new CharacterRig2D(APP_LOLA);
    const root = new THREE.Group();
    root.add(env.group, lolo.group, lola.group);
    return { env, lolo, lola, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "moody_blue_room");
    scene.environment = envMap;
    scene.background = new THREE.Color("#102140");
    scene.fog = new THREE.Fog("#162c54", 6.5, 18);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.lolo.dispose();
      bundle.lola.dispose();
    };
  }, [gl, scene, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  const roomLight: LightShading2D = {
    lightAngleDeg: -148,
    litColor: "#ffe5a8",
    shadowColor: "#1d3d7a",
    headShadeStrength: 0.32,
    torsoShadeStrength: 0.48,
    rimColor: "#ffcf6e",
    rimStrength: 0.82,
    ambientTint: "#1c3c7a",
    ambientBlend: 0.06,
  };

  const loloAnim = evaluateMicroAnim(frame, FPS, {
    seed: 17,
    speakerId: "lolo",
    words: LOLA_WORDS,
    beats: LOLA_DIALOGUE_BEATS.lolo,
    baseHeadTiltDeg: 6,
    baseTorsoLeanDeg: 4,
  });
  const lolaAnim = evaluateMicroAnim(frame, FPS, {
    seed: 31,
    speakerId: "lola",
    words: LOLA_WORDS,
    beats: LOLA_DIALOGUE_BEATS.lola,
    baseHeadTiltDeg: -5,
    baseTorsoLeanDeg: 3,
  });

  const isFlashback = shot.id <= 12;
  if (isFlashback) {
    // Shots 8..10: Lolo sits on bed handing the old envelope to Lola standing right
    bundle.lolo.group.visible = true;
    bundle.lolo.setPosition(-0.08, ROOM_BED_SEAT_Y + 0.03, 0.25);
    bundle.lolo.update(
      cam,
      {
        pose: "sitting_bent_knees",
        upperPose: "two_hand_hold_prop",
        heldProp: "envelope",
        expression: loloAnim.expressionOverride ?? "warm_smile",
        phoneme: loloAnim.phoneme,
        facing: 1,
        lookX: 0.35,
        headTiltDeg: loloAnim.headTiltDeg,
        torsoLeanDeg: loloAnim.torsoLeanDeg,
        breathOffset: loloAnim.breathOffset,
        browBounce: loloAnim.browBounce,
        blink: loloAnim.blink,
        anchorMode: "seat",
        light: roomLight,
      },
      bundle.env.keyLightPos
    );

    bundle.lola.group.visible = true;
    bundle.lola.setPosition(0.68, 0, 0.38);
    bundle.lola.update(
      cam,
      {
        pose: "idle_relaxed",
        expression: "worried_grimace",
        phoneme: "rest",
        facing: -1,
        lookX: -0.4,
        headTiltDeg: lolaAnim.headTiltDeg,
        torsoLeanDeg: lolaAnim.torsoLeanDeg,
        breathOffset: lolaAnim.breathOffset,
        blink: lolaAnim.blink,
        light: roomLight,
      },
      bundle.env.keyLightPos
    );
  } else {
    // Shots 28..32: Lola alone on bed quietly guarding the true title inside the old envelope
    bundle.lolo.group.visible = false;
    bundle.lola.group.visible = true;
    bundle.lola.setPosition(-0.04, ROOM_BED_SEAT_Y + 0.03, 0.25);
    bundle.lola.update(
      cam,
      {
        pose: "sitting_bent_knees",
        upperPose: "two_hand_hold_prop",
        heldProp: shot.id === 29 ? "contract_paper" : "envelope",
        expression: lolaAnim.expressionOverride ?? "warm_smile",
        phoneme: "rest",
        facing: 1,
        lookX: 0.2,
        headTiltDeg: lolaAnim.headTiltDeg,
        torsoLeanDeg: lolaAnim.torsoLeanDeg,
        breathOffset: lolaAnim.breathOffset,
        browBounce: lolaAnim.browBounce,
        blink: lolaAnim.blink,
        anchorMode: "seat",
        light: roomLight,
      },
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
        bloomRadius={0.72}
      />
    </>
  );
};

// === 3. BARANGAY HOUSE GATE & STREET (FAREWELL BY VAN + NEIGHBORS WHISPERING) ===
const BarangayGateAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildBarangayGateEnvironment();
    const lola = new CharacterRig2D(APP_LOLA);
    const junjun = new CharacterRig2D(APP_JUNJUN);
    const ramon = new CharacterRig2D(APP_RAMON);
    const n1 = new CharacterRig2D(APP_NEIGHBOR1);
    const n2 = new CharacterRig2D(APP_NEIGHBOR2);
    const root = new THREE.Group();
    root.add(env.group, lola.group, junjun.group, ramon.group, n1.group, n2.group);
    return { env, lola, junjun, ramon, n1, n2, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "dusk_gold");
    scene.environment = envMap;
    scene.background = new THREE.Color("#9ec4e6");
    scene.fog = new THREE.Fog("#cadcf0", 14, 42);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.lola.dispose();
      bundle.junjun.dispose();
      bundle.ramon.dispose();
      bundle.n1.dispose();
      bundle.n2.dispose();
    };
  }, [gl, scene, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  const dayLight: LightShading2D = {
    lightAngleDeg: -135,
    litColor: "#fff4d8",
    shadowColor: "#425470",
    headShadeStrength: 0.18,
    torsoShadeStrength: 0.34,
    rimColor: "#ffe3a8",
    rimStrength: 0.45,
    ambientTint: "#7fa6cf",
    ambientBlend: 0.04,
  };

  const lolaAnim = evaluateMicroAnim(frame, FPS, {
    seed: 13,
    speakerId: "lola",
    words: LOLA_WORDS,
    beats: LOLA_DIALOGUE_BEATS.lola,
    baseHeadTiltDeg: -6,
    baseTorsoLeanDeg: 3,
  });
  const junAnim = evaluateMicroAnim(frame, FPS, {
    seed: 29,
    speakerId: "junjun",
    words: LOLA_WORDS,
    beats: LOLA_DIALOGUE_BEATS.junjun,
    baseHeadTiltDeg: 8,
    baseTorsoLeanDeg: 5,
  });
  const n1Anim = evaluateMicroAnim(frame, FPS, {
    seed: 71,
    speakerId: "neighbor1",
    words: LOLA_WORDS,
    beats: LOLA_DIALOGUE_BEATS.neighbor1,
    baseHeadTiltDeg: -8,
    baseTorsoLeanDeg: 4,
  });

  const isFarewell = shot.id <= 44;
  bundle.lola.group.visible = isFarewell;
  bundle.junjun.group.visible = isFarewell;
  bundle.ramon.group.visible = isFarewell;
  bundle.n1.group.visible = !isFarewell;
  bundle.n2.group.visible = !isFarewell;

  if (isFarewell) {
    bundle.junjun.setPosition(-0.68, 0, 0.18);
    bundle.junjun.update(
      cam,
      {
        pose: shot.id === 44 ? "two_hand_hold_prop" : "idle_relaxed",
        heldProp: shot.id === 44 ? "envelope" : "none",
        expression: junAnim.expressionOverride ?? "worried_grimace",
        phoneme: "rest",
        facing: 1,
        lookX: 0.35,
        headTiltDeg: junAnim.headTiltDeg,
        torsoLeanDeg: junAnim.torsoLeanDeg,
        breathOffset: junAnim.breathOffset,
        blink: junAnim.blink,
        light: dayLight,
      },
      bundle.env.keyLightPos
    );

    bundle.lola.setPosition(0.22, 0, 0.15);
    bundle.lola.update(
      cam,
      {
        pose: "two_hand_hold_prop",
        heldProp: shot.id <= 42 ? "suitcase" : "envelope",
        expression: lolaAnim.expressionOverride ?? "warm_smile",
        phoneme: lolaAnim.phoneme,
        facing: -1,
        lookX: -0.35,
        headTiltDeg: lolaAnim.headTiltDeg,
        torsoLeanDeg: lolaAnim.torsoLeanDeg,
        breathOffset: lolaAnim.breathOffset,
        browBounce: lolaAnim.browBounce,
        blink: lolaAnim.blink,
        light: dayLight,
      },
      bundle.env.keyLightPos
    );

    bundle.ramon.setPosition(1.15, 0, 0.35);
    bundle.ramon.update(
      cam,
      {
        pose: "hand_on_hip",
        expression: "deadpan_half_lid",
        phoneme: "rest",
        facing: -1,
        lookX: -0.4,
        headTiltDeg: -4,
        torsoLeanDeg: -2,
        breathOffset: Math.sin(frame * 0.08) * 3,
        light: dayLight,
      },
      bundle.env.keyLightPos
    );
  } else {
    // Shots 52..53: Neighbors whispering excitedly outside the gate
    bundle.n1.setPosition(-0.38, 0, 0.1);
    bundle.n1.update(
      cam,
      {
        pose: "point_or_present",
        expression: n1Anim.expressionOverride ?? "surprised_wide",
        phoneme: n1Anim.phoneme,
        facing: 1,
        lookX: 0.4,
        gestureSide: 1,
        headTiltDeg: n1Anim.headTiltDeg,
        torsoLeanDeg: n1Anim.torsoLeanDeg,
        breathOffset: n1Anim.breathOffset,
        browBounce: n1Anim.browBounce,
        blink: n1Anim.blink,
        light: dayLight,
      },
      bundle.env.keyLightPos
    );

    bundle.n2.setPosition(0.32, 0, 0.14);
    bundle.n2.update(
      cam,
      {
        pose: "hand_on_hip",
        expression: "starry_excited_grin",
        phoneme: "rest",
        facing: -1,
        lookX: -0.35,
        headTiltDeg: 8,
        torsoLeanDeg: -4,
        breathOffset: Math.sin(frame * 0.09 + 1) * 3,
        light: dayLight,
      },
      bundle.env.keyLightPos
    );
  }

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={0.68}
        bloomThreshold={1.2}
        bloomRadius={0.65}
      />
    </>
  );
};

// === 4. BAGUIO PINE PARK OVERLOOK (GOLDEN-HOUR FINALE) ===
const BaguioPinesAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildBaguioPinesEnvironment();
    const junjun = new CharacterRig2D(APP_JUNJUN).setPosition(-0.42, 0, 0.05);
    const lola = new CharacterRig2D(APP_LOLA).setPosition(0.38, 0, 0.05);
    const root = new THREE.Group();
    root.add(env.group, junjun.group, lola.group);
    return { env, junjun, lola, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "dusk_gold");
    scene.environment = envMap;
    scene.background = new THREE.Color("#5c6b8c");
    scene.fog = new THREE.Fog("#e8b07a", 12, 46);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.junjun.dispose();
      bundle.lola.dispose();
    };
  }, [gl, scene, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  const goldenLight: LightShading2D = {
    lightAngleDeg: -42,
    litColor: "#ffe099",
    shadowColor: "#46395c",
    headShadeStrength: 0.24,
    torsoShadeStrength: 0.38,
    rimColor: "#ffbe55",
    rimStrength: 0.78,
    ambientTint: "#7c5848",
    ambientBlend: 0.06,
  };

  const junAnim = evaluateMicroAnim(frame, FPS, {
    seed: 61,
    beats: LOLA_DIALOGUE_BEATS.junjun,
    baseHeadTiltDeg: 8,
    baseTorsoLeanDeg: 3,
  });
  const lolaAnim = evaluateMicroAnim(frame, FPS, {
    seed: 73,
    beats: LOLA_DIALOGUE_BEATS.lola,
    baseHeadTiltDeg: -8,
    baseTorsoLeanDeg: -3,
  });

  bundle.junjun.update(
    cam,
    {
      pose: "point_or_present",
      expression: "starry_excited_grin",
      phoneme: "rest",
      facing: 1,
      lookX: 0.25,
      gestureSide: 1,
      headTiltDeg: junAnim.headTiltDeg,
      torsoLeanDeg: junAnim.torsoLeanDeg,
      breathOffset: junAnim.breathOffset,
      blink: junAnim.blink,
      light: goldenLight,
    },
    bundle.env.keyLightPos
  );

  bundle.lola.update(
    cam,
    {
      pose: "two_hand_hold_prop",
      heldProp: "envelope",
      expression: "starry_excited_grin",
      phoneme: "rest",
      facing: -1,
      lookX: -0.2,
      headTiltDeg: lolaAnim.headTiltDeg,
      torsoLeanDeg: lolaAnim.torsoLeanDeg,
      breathOffset: lolaAnim.breathOffset,
      blink: lolaAnim.blink,
      light: goldenLight,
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
        bloomRadius={0.75}
      />
    </>
  );
};

export const LolaIsingShort: React.FC = () => {
  const frame = useCurrentFrame();
  const shot = findShot(frame);

  let flashOpacity = 0;
  for (const ff of FLASH_FRAMES) {
    if (frame >= ff && frame < ff + 4) {
      flashOpacity = [0.85, 0.58, 0.3, 0.12][frame - ff];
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
        camera={{ fov: 38, near: 0.15, far: 160 }}
      >
        {shot.scene === "sala_day" && <SalaAct shot={shot} frame={frame} mood="warm_day" />}
        {shot.scene === "sala_night" && <SalaAct shot={shot} frame={frame} mood="night_warm" />}
        {shot.scene === "sala_tense" && <SalaAct shot={shot} frame={frame} mood="tense_night" />}
        {shot.scene === "lolo_room" && <LoloRoomAct shot={shot} frame={frame} />}
        {shot.scene === "barangay_gate" && <BarangayGateAct shot={shot} frame={frame} />}
        {shot.scene === "baguio_pines" && <BaguioPinesAct shot={shot} frame={frame} />}
      </ThreeCanvas>
      {flashOpacity > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flashOpacity }} />}
      <PopCaptions words={LOLA_WORDS} bottomPct={17.0} />
    </AbsoluteFill>
  );
};
