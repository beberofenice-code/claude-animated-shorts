// NakalimotPart3: "Ang Barangay na Nakalimot — Bahagi 3: Ang Mga Taong Nasa Larawan"
// 50-second (1,500 frames @ 30fps, 720x1280) Three.js + Remotion psychological-horror short.
// High-DPI 2D outlined character rigs (Mela, Frank, Mang Tomas the old tanod, the faceless 13th figure)
// inside a detailed PBR night barangay hall and the sodium-lit street / old well outside, with
// Thin-Lens Bokeh DOF + Selective HDR Bloom + ACES Filmic, flicker + blackout beats, a growing 3D spiral,
// a Camera Director schedule of 18 fast cuts and centered 1–2 word PopCaptions.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { CharacterRig2D } from "../characters/CharacterRig2D";
import { evaluateMicroAnim } from "../characters/poseSolver";
import { CharacterFrameState, HeldPropKind, LightShading2D, PoseName } from "../characters/types";
import { PopCaptions } from "../overlays/OverlayLayer";
import { applyCameraState, DirectorShot, evaluateShotCamera } from "./cameraDirector";
import { buildBarangayHallEnvironment, HALL_BOX_POS } from "./environments/BarangayHallEnv";
import { buildBarangayStreetEnvironment } from "./environments/BarangayStreetEnv";
import { createProceduralEnvMap } from "./pbrTextures";
import { CinematicPostFX } from "./postfx";
import {
  DIALOGUE_BEATS,
  FLASH_FRAMES,
  FPS,
  HEIGHT,
  NAKALIMOT_SHOTS,
  NAKALIMOT_WORDS,
  TOTAL_FRAMES,
  WIDTH,
} from "./nakalimot3Story";

export const NAKALIMOT_FRAMES = TOTAL_FRAMES;

function findShot(frame: number): DirectorShot {
  return NAKALIMOT_SHOTS.find((s) => frame >= s.a && frame < s.b) ?? NAKALIMOT_SHOTS[NAKALIMOT_SHOTS.length - 1];
}

/** Deterministic per-frame flicker noise (0..1). */
function flickerNoise(frame: number, seed: number): number {
  const x = Math.sin(frame * 12.9898 + seed * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/** Fluorescent power curve: subtle pre-knock flicker, hard blackout for the voice from the box, stuttering return. */
function hallPower(frame: number): number {
  if (frame >= 556 && frame < 572) {
    const n = flickerNoise(frame, 3);
    return n < 0.45 ? 0.18 : 0.92;
  }
  if (frame >= 1140 && frame < 1237) return 0;
  if (frame >= 1237 && frame < 1250) {
    const n = flickerNoise(frame, 7);
    return n < 0.4 ? 0.25 : 1.0;
  }
  return 1;
}

interface Staging {
  pos: [number, number, number];
  facing: -1 | 0 | 1;
  pose: PoseName;
  upperPose?: PoseName;
  prop?: HeldPropKind;
  lookX?: number;
  gestureSide?: -1 | 1;
  visible?: boolean;
}

/** Per-shot blocking for the hall scene. */
function stageHall(shotId: number, frame: number): { mela: Staging; frank: Staging; ghost: Staging } {
  const ghostHidden: Staging = { pos: [0, -5, 0], facing: 0, pose: "idle_relaxed", visible: false };
  switch (shotId) {
    case 1:
    case 2:
    case 3:
      return {
        mela: { pos: [0.55, 0, 0.5], facing: -1, pose: "two_hand_hold_prop", prop: "old_photo", lookX: -0.3 },
        frank: { pos: [-0.5, 0, 0.45], facing: 1, pose: "idle_relaxed", lookX: 0.35 },
        ghost: ghostHidden,
      };
    case 4:
      return {
        mela: { pos: [0.55, 0, 0.5], facing: -1, pose: "two_hand_hold_prop", prop: "old_photo", lookX: -0.5 },
        frank: { pos: [-1.45, 0, -1.9], facing: -1, pose: "point_or_present", gestureSide: -1, lookX: -0.4 },
        ghost: ghostHidden,
      };
    case 5:
    case 6:
    case 7:
      return {
        mela: { pos: [0.6, 0, -0.25], facing: -1, pose: "idle_relaxed", lookX: -0.4 },
        frank: {
          pos: [-0.35, 0, -0.3],
          facing: 1,
          pose: "two_hand_hold_prop",
          prop: shotId === 6 ? "old_photo_back" : "old_photo",
          lookX: 0.15,
        },
        ghost: ghostHidden,
      };
    case 8:
      return {
        mela: { pos: [0.7, 0, -0.25], facing: 1, pose: "idle_relaxed", lookX: 0.5 },
        frank: { pos: [-0.35, 0, -0.3], facing: 1, pose: "two_hand_hold_prop", prop: "old_photo", lookX: 0.5 },
        ghost: ghostHidden,
      };
    case 10:
      return {
        mela: { pos: [1.7, 0, -2.2], facing: -1, pose: "two_hand_hold_prop", prop: "old_photo", lookX: -0.2 },
        frank: { pos: [-0.4, 0, -1.5], facing: 1, pose: "idle_relaxed", lookX: 0.45 },
        ghost: ghostHidden,
      };
    case 11:
      return {
        mela: { pos: [0.6, 0, -0.1], facing: -1, pose: "two_hand_hold_prop", prop: "old_photo", lookX: -0.25 },
        frank: { pos: [-0.45, 0, -0.05], facing: 1, pose: "idle_relaxed", lookX: 0.3 },
        ghost: { pos: [0.08, 0, -0.78], facing: 0, pose: "idle_relaxed", visible: frame >= 852 },
      };
    case 12:
      return {
        mela: { pos: [0.6, 0, -0.1], facing: -1, pose: "two_hand_hold_prop", prop: "old_photo", lookX: -0.2 },
        frank: { pos: [-0.45, 0, -0.05], facing: 1, pose: "two_hand_hold_prop", prop: "old_photo_warning", lookX: 0.3 },
        ghost: ghostHidden,
      };
    case 13:
      return {
        mela: { pos: [0.48, 0, -0.12], facing: -1, pose: "two_hand_hold_prop", prop: "old_photo", lookX: -0.3 },
        frank: { pos: [-0.3, 0, 0.0], facing: 1, pose: "point_or_present", gestureSide: 1, lookX: 0.35 },
        ghost: ghostHidden,
      };
    case 14:
    case 15:
    case 16:
      return {
        mela: {
          pos: [1.25, 0, -0.45],
          facing: -1,
          pose: shotId === 16 ? "two_hand_hold_prop" : "idle_relaxed",
          prop: shotId === 16 ? "old_photo_well" : "none",
          lookX: -0.45,
          lookY: 0.3,
        } as Staging,
        frank: { pos: [-0.2, 0, -0.5], facing: 1, pose: shotId === 16 ? "hand_on_hip" : "idle_relaxed", gestureSide: -1, lookX: 0.4 },
        ghost: ghostHidden,
      };
    default:
      return {
        mela: { pos: [0.55, 0, 0.5], facing: -1, pose: "idle_relaxed" },
        frank: { pos: [-0.5, 0, 0.45], facing: 1, pose: "idle_relaxed" },
        ghost: ghostHidden,
      };
  }
}

function applyStaging(
  rig: CharacterRig2D,
  st: Staging,
  cam: THREE.Camera,
  keyLightPos: THREE.Vector3,
  anim: ReturnType<typeof evaluateMicroAnim>,
  fallbackExpression: CharacterFrameState["expression"],
  light: LightShading2D,
  phonemeOverride?: CharacterFrameState["phoneme"]
) {
  rig.group.visible = st.visible !== false;
  if (!rig.group.visible) return;
  rig.setPosition(st.pos[0], st.pos[1], st.pos[2]);
  rig.update(
    cam,
    {
      pose: st.pose,
      upperPose: st.upperPose,
      heldProp: st.prop ?? "none",
      expression: anim.expressionOverride ?? fallbackExpression,
      phoneme: phonemeOverride ?? anim.phoneme,
      facing: st.facing,
      lookX: st.lookX ?? 0,
      lookY: (st as Staging & { lookY?: number }).lookY ?? 0,
      gestureSide: st.gestureSide,
      headTiltDeg: anim.headTiltDeg,
      torsoLeanDeg: anim.torsoLeanDeg,
      breathOffset: anim.breathOffset,
      browBounce: anim.browBounce,
      blink: anim.blink,
      light,
    },
    keyLightPos
  );
}

const MELA_APPEARANCE = {
  id: "mela",
  outfit: "collared_shirt" as const,
  outfitColor: "#f1eee6",
  outfitSecondary: "#2a3a5a",
  outfitAccent: "#8e2439",
  hair: "parted" as const,
  hairColor: "#17120f",
  heightMeters: 1.62,
};

const FRANK_APPEARANCE = {
  id: "frank",
  outfit: "collared_shirt" as const,
  outfitColor: "#9db3c6",
  outfitSecondary: "#3d4a5c",
  outfitAccent: "#c8a24e",
  hair: "dome_short" as const,
  hairColor: "#1a1512",
  heightMeters: 1.74,
};

/** The thirteenth person: a faceless ink-dark silhouette that only appears where they are standing. */
const GHOST_APPEARANCE = {
  id: "ghost",
  outfit: "collared_shirt" as const,
  outfitColor: "#1b1a20",
  outfitSecondary: "#121117",
  outfitAccent: "#232229",
  hair: "dome_short" as const,
  hairColor: "#0f0e12",
  headColor: "#19181e",
  heightMeters: 1.78,
};

const TANOD_APPEARANCE = {
  id: "tanod",
  outfit: "sheriff_uniform" as const,
  outfitColor: "#22305e",
  outfitSecondary: "#d8dde8",
  outfitAccent: "#e8c45a",
  hat: "captain_cap" as const,
  hatColor: "#1a2446",
  facialHair: "mustache_bushy" as const,
  facialHairColor: "#b9b4ad",
  heightMeters: 1.66,
};

/** Growing 3D spiral (thin glowing ribbon) rising from the photo box. */
function buildSpiralRibbon(): { mesh: THREE.Mesh; totalIndices: number } {
  const pts: THREE.Vector3[] = [];
  const turns = 5.5;
  const n = 420;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = t * Math.PI * 2 * turns;
    const r = 0.02 + t * 0.52;
    pts.push(new THREE.Vector3(Math.cos(a) * r, 0.17 + t * 0.26 + Math.sin(a * 0.5) * 0.01, Math.sin(a) * r * 0.75));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, 900, 0.006, 6, false);
  const mat = new THREE.MeshStandardMaterial({
    color: "#ff7a5a",
    emissive: "#ff4a2a",
    emissiveIntensity: 2.6,
    roughness: 0.4,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(HALL_BOX_POS[0], HALL_BOX_POS[1], HALL_BOX_POS[2]);
  const totalIndices = geo.index ? geo.index.count : 0;
  geo.setDrawRange(0, 0);
  return { mesh, totalIndices };
}

const HallAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildBarangayHallEnvironment();
    const mela = new CharacterRig2D(MELA_APPEARANCE);
    const frank = new CharacterRig2D(FRANK_APPEARANCE);
    const ghost = new CharacterRig2D(GHOST_APPEARANCE);
    const spiral = buildSpiralRibbon();
    const root = new THREE.Group();
    root.add(env.group, mela.group, frank.group, ghost.group, spiral.mesh);
    return { env, mela, frank, ghost, spiral, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "barangay_hall");
    scene.environment = envMap;
    scene.background = new THREE.Color("#101210");
    scene.fog = new THREE.Fog("#1b1c17", 9, 26);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.mela.dispose();
      bundle.frank.dispose();
      bundle.ghost.dispose();
      bundle.spiral.mesh.geometry.dispose();
      (bundle.spiral.mesh.material as THREE.Material).dispose();
    };
  }, [gl, scene, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  // Practical light state: flicker before the knocks, blackout for the voice from the box, stutter back on
  const power = hallPower(frame);
  bundle.env.setPower(power);
  bundle.env.setDoorOpen(frame >= 760 ? 1 : 0);

  // Spiral rises from the box while "Umiikot ang spiral", stays until the lights die
  const spiralGrow = frame < 1072 ? 0 : frame < 1140 ? Math.min(1, (frame - 1072) / 60) : 0;
  bundle.spiral.mesh.visible = spiralGrow > 0;
  bundle.spiral.mesh.geometry.setDrawRange(0, Math.floor(bundle.spiral.totalIndices * spiralGrow));
  (bundle.spiral.mesh.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.6 + 1.4 * spiralGrow;

  const staging = stageHall(shot.id, frame);

  const mAnim = evaluateMicroAnim(frame, FPS, {
    seed: 13,
    speakerId: "mela",
    words: NAKALIMOT_WORDS,
    beats: DIALOGUE_BEATS.mela,
    baseHeadTiltDeg: -4,
    baseTorsoLeanDeg: 3,
  });
  const fAnim = evaluateMicroAnim(frame, FPS, {
    seed: 29,
    speakerId: "frank",
    words: NAKALIMOT_WORDS,
    beats: DIALOGUE_BEATS.frank,
    baseHeadTiltDeg: 5,
    baseTorsoLeanDeg: -3,
  });
  const gAnim = evaluateMicroAnim(frame, FPS, { seed: 97, baseHeadTiltDeg: 0, baseTorsoLeanDeg: 0 });

  const litHall: LightShading2D = {
    lightAngleDeg: -72,
    litColor: "#dcf4e6",
    shadowColor: "#2b2f2a",
    headShadeStrength: 0.2,
    torsoShadeStrength: 0.36,
    rimColor: "#ff9c4a",
    rimStrength: 0.26,
    ambientTint: "#3a3f36",
    ambientBlend: 0.05,
  };
  const darkHall: LightShading2D = {
    lightAngleDeg: -4,
    litColor: "#ffa454",
    shadowColor: "#0f1322",
    headShadeStrength: 0.3,
    torsoShadeStrength: 0.5,
    rimColor: "#ff9a40",
    rimStrength: 0.55,
    ambientTint: "#1b2238",
    ambientBlend: 0.2,
  };
  const light = power < 0.5 ? darkHall : litHall;

  applyStaging(bundle.mela, staging.mela, cam, bundle.env.keyLightPos, mAnim, "worried_grimace", light);
  applyStaging(
    bundle.frank,
    staging.frank,
    cam,
    bundle.env.keyLightPos,
    fAnim,
    "deadpan_half_lid",
    light,
    // During the blackout the voice is Frank's, but his mouth never moves
    frame >= 1140 && frame < 1237 ? "rest" : undefined
  );
  applyStaging(bundle.ghost, staging.ghost, cam, bundle.env.keyLightPos, gAnim, "deadpan_half_lid", {
    ...light,
    headShadeStrength: 0.08,
    torsoShadeStrength: 0.12,
    rimStrength: 0.08,
  });

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={0.74}
        bloomThreshold={1.16}
        bloomRadius={0.7}
        vignetteDarkness={0.42}
      />
    </>
  );
};

const StreetAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildBarangayStreetEnvironment();
    const tanod = new CharacterRig2D(TANOD_APPEARANCE);
    const mela = new CharacterRig2D({ ...MELA_APPEARANCE, id: "mela_well" });
    const frank = new CharacterRig2D({ ...FRANK_APPEARANCE, id: "frank_well" });
    const ghost = new CharacterRig2D({ ...GHOST_APPEARANCE, id: "ghost_well" });
    const root = new THREE.Group();
    root.add(env.group, tanod.group, mela.group, frank.group, ghost.group);
    return { env, tanod, mela, frank, ghost, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "night_street");
    scene.environment = envMap;
    scene.background = new THREE.Color("#070a16");
    scene.fog = new THREE.Fog("#0a1020", 12, 46);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.tanod.dispose();
      bundle.mela.dispose();
      bundle.frank.dispose();
      bundle.ghost.dispose();
    };
  }, [gl, scene, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  const isWell = shot.scene === "well";

  // Lamp flicker as the old tanod vanishes (frame 742), steady otherwise
  let lampPower = 1;
  if (frame >= 740 && frame < 752) lampPower = flickerNoise(frame, 5) < 0.5 ? 0.15 : 1;
  bundle.env.setLampPower(lampPower);

  const sodium: LightShading2D = {
    lightAngleDeg: -92,
    litColor: "#ffbf6a",
    shadowColor: "#1a2240",
    headShadeStrength: 0.26,
    torsoShadeStrength: 0.46,
    rimColor: "#ffa040",
    rimStrength: 0.5,
    ambientTint: "#202a44",
    ambientBlend: 0.12,
  };
  const moonlit: LightShading2D = {
    lightAngleDeg: -125,
    litColor: "#bcc9ff",
    shadowColor: "#121830",
    headShadeStrength: 0.26,
    torsoShadeStrength: 0.44,
    rimColor: "#ff9a40",
    rimStrength: 0.18,
    ambientTint: "#1c2440",
    ambientBlend: 0.16,
  };

  const tAnim = evaluateMicroAnim(frame, FPS, {
    seed: 41,
    beats: DIALOGUE_BEATS.tanod,
    baseHeadTiltDeg: -6,
    baseTorsoLeanDeg: 2,
  });
  applyStaging(
    bundle.tanod,
    { pos: [1.35, 0, -0.25], facing: 0, pose: "point_or_present", gestureSide: 1, lookX: 0.05, visible: !isWell && frame < 745 },
    cam,
    bundle.env.keyLightPos,
    tAnim,
    "deadpan_half_lid",
    sodium
  );

  const mAnim = evaluateMicroAnim(frame, FPS, {
    seed: 13,
    speakerId: "mela",
    words: NAKALIMOT_WORDS,
    beats: DIALOGUE_BEATS.mela,
    baseHeadTiltDeg: -4,
    baseTorsoLeanDeg: 3,
  });
  const fAnim = evaluateMicroAnim(frame, FPS, {
    seed: 29,
    speakerId: "frank",
    words: NAKALIMOT_WORDS,
    beats: DIALOGUE_BEATS.frank,
    baseHeadTiltDeg: 5,
    baseTorsoLeanDeg: -3,
  });
  const gAnim = evaluateMicroAnim(frame, FPS, { seed: 97 });

  applyStaging(
    bundle.mela,
    { pos: [-1.75, 0, 0.45], facing: 0, pose: "idle_relaxed", lookX: 0.1, visible: isWell },
    cam,
    bundle.env.keyLightPos,
    mAnim,
    "worried_grimace",
    moonlit
  );
  applyStaging(
    bundle.frank,
    // "Isa na lang sa kanila ang makakaalala": Frank is simply gone on the final beat
    { pos: [-2.7, 0, 0.35], facing: 1, pose: "idle_relaxed", lookX: 0.45, visible: isWell && frame < 1484 },
    cam,
    bundle.env.keyLightPos,
    fAnim,
    "worried_grimace",
    moonlit
  );
  applyStaging(
    bundle.ghost,
    { pos: [-3.6, 0, -2.8], facing: 0, pose: "idle_relaxed", visible: isWell },
    cam,
    bundle.env.keyLightPos,
    gAnim,
    "deadpan_half_lid",
    { ...moonlit, headShadeStrength: 0.08, torsoShadeStrength: 0.12, rimStrength: 0.05 }
  );

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={0.82}
        bloomThreshold={1.15}
        bloomRadius={0.72}
        vignetteDarkness={0.4}
      />
    </>
  );
};

export const NakalimotShort: React.FC = () => {
  const frame = useCurrentFrame();
  const shot = findShot(frame);

  let flashOpacity = 0;
  for (const ff of FLASH_FRAMES) {
    if (frame >= ff && frame < ff + 4) {
      flashOpacity = [0.5, 0.3, 0.14, 0.05][frame - ff];
    }
  }

  const exterior = shot.scene === "street" || shot.scene === "well";

  return (
    <AbsoluteFill style={{ background: "#07080c" }}>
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
        {!exterior && <HallAct shot={shot} frame={frame} />}
        {exterior && <StreetAct shot={shot} frame={frame} />}
      </ThreeCanvas>
      {flashOpacity > 0 && <AbsoluteFill style={{ background: "#e9fff2", opacity: flashOpacity }} />}
      <PopCaptions words={NAKALIMOT_WORDS} bottomPct={17.0} />
    </AbsoluteFill>
  );
};
