// "The Woman Who Fell From the Sky" — 720x1280, 50 s, 30 fps. 2D outlined character cards inside
// detailed PBR 3D sets, Thin-Lens Bokeh DOF + selective bloom + ACES (CinematicPostFX), captions.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { CharacterRig2D } from "../../characters/CharacterRig2D";
import { evaluateMicroAnim } from "../../characters/poseSolver";
import { CharacterAppearance, CharacterFrameState, DialogueBeat, LightShading2D } from "../../characters/types";
import { PopCaptions } from "../../overlays/OverlayLayer";
import { applyCameraState, DirectorShot, evaluateShotCamera } from "../../scenes/cameraDirector";
import { CinematicPostFX } from "../../scenes/postfx";
import {
  buildCabinEnv,
  buildForestEnv,
  buildHospitalEnv,
  buildOfficeEnv,
  buildSkyEnv,
  HOSPITAL_SEAT_Y,
  makeEnvMap,
  VesnaEnv,
} from "./envs";
import { BOOM_FRAME, EGG_BREAK_FRAME, FLASH_FRAMES, FPS, HEIGHT, SHOTS, TOTAL_FRAMES, WIDTH } from "./story";
import { WORDS } from "./words";

export const VESNA_FRAMES = TOTAL_FRAMES;

function findShot(frame: number): DirectorShot {
  return SHOTS.find((s) => frame >= s.a && frame < s.b) ?? SHOTS[SHOTS.length - 1];
}

// ------------------------------------------------------------------ cast
const HAIR = "#4a2e1c";
const CREW: Omit<CharacterAppearance, "id"> = {
  outfit: "flight_attendant",
  outfitColor: "#2b4a8c",
  outfitSecondary: "#1b2d5a",
  outfitAccent: "#d63c3c",
  hat: "pillbox_hat",
  hatColor: "#2b4a8c",
  hair: "bob",
  hairColor: HAIR,
  heightMeters: 1.65,
};
const APP = {
  vesna: { id: "vesna", ...CREW } as CharacterAppearance,
  vesnaB: { ...CREW, id: "vesnaB", hairColor: "#d3a54e" } as CharacterAppearance,
  vesnaHosp: {
    id: "vesnaHosp",
    outfit: "hospital_gown",
    outfitColor: "#b6cfe2",
    hat: "head_bandage",
    hair: "bob",
    hairColor: HAIR,
    legCasts: true,
    heightMeters: 1.65,
  } as CharacterAppearance,
  vesnaOffice: {
    id: "vesnaOffice",
    outfit: "collared_shirt",
    outfitColor: "#d9874a",
    outfitSecondary: "#8e4f24",
    outfitAccent: "#f0d6a0",
    hair: "bob",
    hairColor: HAIR,
    heightMeters: 1.65,
  } as CharacterAppearance,
  medic: {
    id: "medic",
    outfit: "winter_coat",
    outfitColor: "#5d4a38",
    outfitSecondary: "#3e3024",
    outfitAccent: "#a33232",
    hat: "fur_hat",
    hatColor: "#7a5f45",
    facialHair: "mustache_bushy",
    facialHairColor: "#6b5a48",
    heightMeters: 1.78,
  } as CharacterAppearance,
  paul: {
    id: "paul",
    outfit: "suit_waistcoat",
    outfitColor: "#2e313b",
    outfitSecondary: "#4b4f5c",
    outfitAccent: "#d9b44a",
    hair: "mop_top",
    hairColor: "#3b2516",
    heightMeters: 1.8,
  } as CharacterAppearance,
};
const PASSENGERS: CharacterAppearance[] = [
  { id: "p1", outfit: "collared_shirt", outfitColor: "#6f8f4a", hair: "parted", hairColor: "#2a1d16", heightMeters: 1.75 },
  { id: "p2", outfit: "suit_waistcoat", outfitColor: "#5a4636", outfitSecondary: "#a07c4a", hair: "dome_short", hairColor: "#7a6a5a", heightMeters: 1.78 },
  { id: "p3", outfit: "collared_shirt", outfitColor: "#c4793a", hair: "bun", hairColor: "#a86a2c", heightMeters: 1.66 },
  { id: "p4", outfit: "collared_shirt", outfitColor: "#3d6c8e", hair: "swept_tuft", hairColor: "#1e1612", eyewear: "round_glasses", heightMeters: 1.74 },
  { id: "p5", outfit: "suit_waistcoat", outfitColor: "#3a3f4a", hair: "parted", hairColor: "#c9c1b4", facialHair: "mustache_chevron", facialHairColor: "#c9c1b4", heightMeters: 1.76 },
];
const PASSENGER_SLOTS = [0, 3, 5, 6, 9, 10];

// ------------------------------------------------------------------ lights for the 2D cards
const L_SKY: LightShading2D = { lightAngleDeg: -140, litColor: "#fff3dc", shadowColor: "#3a5a8c", headShadeStrength: 0.22, torsoShadeStrength: 0.4, rimColor: "#ffffff", rimStrength: 0.3, ambientTint: "#6d94c9", ambientBlend: 0.05 };
const L_CABIN: LightShading2D = { lightAngleDeg: -40, litColor: "#fff1d6", shadowColor: "#6b4a3a", headShadeStrength: 0.2, torsoShadeStrength: 0.38, rimColor: "#ffe2b0", rimStrength: 0.35, ambientTint: "#a07858", ambientBlend: 0.04 };
const L_FOREST: LightShading2D = { lightAngleDeg: -30, litColor: "#ffdcae", shadowColor: "#4f6a98", headShadeStrength: 0.26, torsoShadeStrength: 0.44, rimColor: "#ffc98a", rimStrength: 0.55, ambientTint: "#8fa6cc", ambientBlend: 0.06 };
const L_HOSP: LightShading2D = { lightAngleDeg: -135, litColor: "#eef4ff", shadowColor: "#5d7d70", headShadeStrength: 0.2, torsoShadeStrength: 0.36, rimColor: "#ffffff", rimStrength: 0.3, ambientTint: "#9fbcae", ambientBlend: 0.04 };
const L_OFFICE: LightShading2D = { lightAngleDeg: -100, litColor: "#fff0d2", shadowColor: "#6a4a30", headShadeStrength: 0.22, torsoShadeStrength: 0.4, rimColor: "#ffdca0", rimStrength: 0.45, ambientTint: "#b08a5a", ambientBlend: 0.04 };

type CastEntry = { rig: CharacterRig2D; state: CharacterFrameState; pos?: THREE.Vector3; hide?: boolean; yaw?: number };

function anim(frame: number, seed: number, beats: DialogueBeat[] = [], tilt = 0, lean = 0) {
  return evaluateMicroAnim(frame, FPS, { seed, beats, baseHeadTiltDeg: tilt, baseTorsoLeanDeg: lean });
}

function baseState(a: ReturnType<typeof anim>, light: LightShading2D): Omit<CharacterFrameState, "pose" | "expression"> {
  return {
    phoneme: a.phoneme,
    headTiltDeg: a.headTiltDeg,
    torsoLeanDeg: a.torsoLeanDeg,
    breathOffset: a.breathOffset,
    browBounce: a.browBounce,
    blink: a.blink,
    light,
  };
}

// ------------------------------------------------------------------ generic act
interface ActSpec {
  build: () => VesnaEnv;
  cast: (env: VesnaEnv) => Record<string, CharacterRig2D>;
  envStops: Array<[number, string]>;
  background: string;
  fog?: [string, number, number];
  bloom?: number;
  pose: (frame: number, shot: DirectorShot, rigs: Record<string, CharacterRig2D>, env: VesnaEnv) => CastEntry[];
}

const Act: React.FC<{ spec: ActSpec; shot: DirectorShot; frame: number }> = ({ spec, shot, frame }) => {
  const { camera, scene, gl } = useThree();
  const bundle = useMemo(() => {
    const env = spec.build();
    const rigs = spec.cast(env);
    const root = new THREE.Group();
    root.add(env.group);
    for (const r of Object.values(rigs)) root.add(r.group);
    return { env, rigs, root };
  }, [spec]);

  useEffect(() => {
    const envMap = makeEnvMap(gl, spec.envStops);
    scene.environment = envMap;
    scene.background = new THREE.Color(spec.background);
    scene.fog = spec.fog ? new THREE.Fog(spec.fog[0], spec.fog[1], spec.fog[2]) : null;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      Object.values(bundle.rigs).forEach((r) => r.dispose());
    };
  }, [gl, scene, bundle, spec]);

  bundle.env.update(frame, shot.id);
  bundle.env.group.updateMatrixWorld(true);
  const cam = camera as THREE.PerspectiveCamera;
  cam.near = 0.08;
  cam.far = 1200;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  for (const r of Object.values(bundle.rigs)) r.group.visible = false;
  for (const e of spec.pose(frame, shot, bundle.rigs, bundle.env)) {
    if (e.hide) continue;
    e.rig.group.visible = true;
    if (e.pos) e.rig.group.position.copy(e.pos);
    e.rig.update(cam, e.state, bundle.env.keyLightPos, e.yaw ?? 0);
  }

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={spec.bloom ?? 0.7}
        bloomThreshold={1.16}
        bloomRadius={0.7}
      />
    </>
  );
};

const worldOf = (o: THREE.Object3D) => {
  o.updateWorldMatrix(true, false);
  return o.getWorldPosition(new THREE.Vector3());
};

// ------------------------------------------------------------------ scene specs
const SKY: ActSpec = {
  build: buildSkyEnv,
  cast: () => ({ vesna: new CharacterRig2D(APP.vesna) }),
  envStops: [[0, "#2f6fd0"], [0.48, "#b9d6f2"], [0.52, "#f2f5f9"], [1, "#cfdbe9"]],
  background: "#b9d6f2",
  fog: ["#c7dcf2", 120, 900],
  bloom: 0.8,
  pose: (frame, shot, rigs, env) => {
    if (shot.id === 2 || shot.id === 6 || shot.id === 7) return [];
    const a = anim(frame, 3, [], shot.id === 1 ? 10 : -8, 4);
    const pos = worldOf(env.anchors.vesnaSeat);
    const expr = shot.id === 9 ? "worried_grimace" : "surprised_wide";
    return [
      {
        rig: rigs.vesna,
        pos,
        state: {
          ...baseState(a, L_SKY),
          pose: "sitting_bent_knees",
          upperPose: "arms_up_flail",
          walkPhase: ((frame / 30) * 1.6) % 1,
          expression: expr,
          phoneme: shot.id === 9 ? "rest" : "O",
          facing: -1,
          anchorMode: "seat",
          lookY: -0.2,
        },
      },
    ];
  },
};

const CABIN: ActSpec = {
  build: buildCabinEnv,
  cast: () => {
    const r: Record<string, CharacterRig2D> = { vesna: new CharacterRig2D(APP.vesna), vesnaB: new CharacterRig2D(APP.vesnaB) };
    PASSENGERS.forEach((p) => (r[p.id] = new CharacterRig2D(p)));
    return r;
  },
  envStops: [[0, "#f4ead8"], [0.5, "#e8dcc6"], [0.55, "#9c6a52"], [1, "#5a3428"]],
  background: "#e9e1d2",
  bloom: 0.6,
  pose: (frame, shot, rigs, env) => {
    const out: CastEntry[] = [];
    if (shot.id === 4) {
      const a = anim(frame, 5, [{ frame: 246, headTiltDeg: -14, torsoLeanDeg: 4, expression: "skeptical_smirk" }], 6, 0);
      out.push({ rig: rigs.vesna, pos: new THREE.Vector3(0, 0, -1.8), state: { ...baseState(a, L_CABIN), pose: "two_hand_hold_prop", heldProp: "serving_tray", expression: a.expressionOverride ?? "warm_smile", facing: 0, phoneme: "rest" } });
      PASSENGERS.forEach((p, i) => {
        const pa = anim(frame, 20 + i, [], (i % 2 ? 6 : -6), 2);
        out.push({ rig: rigs[p.id], pos: worldOf(env.anchors[`seat${PASSENGER_SLOTS[i]}`]), state: { ...baseState(pa, L_CABIN), pose: "sitting_bent_knees", expression: i % 2 ? "deadpan_half_lid" : "warm_smile", facing: 0, anchorMode: "seat", phoneme: "rest" } });
      });
    } else if (shot.id === 5) {
      const a = anim(frame, 7, [{ frame: 318, headTiltDeg: 14, torsoLeanDeg: 5, expression: "surprised_wide" }], -4, 0);
      const b = anim(frame, 9, [{ frame: 330, headTiltDeg: -16, torsoLeanDeg: -6, expression: "skeptical_smirk" }], 6, 0);
      out.push({ rig: rigs.vesna, pos: new THREE.Vector3(-0.24, 0, 2.25), state: { ...baseState(a, L_CABIN), pose: "hand_on_hip", gestureSide: -1, expression: a.expressionOverride ?? "deadpan_half_lid", facing: 1, lookX: 0.6, phoneme: "rest" } });
      out.push({ rig: rigs.vesnaB, pos: new THREE.Vector3(0.27, 0, 2.3), state: { ...baseState(b, L_CABIN), pose: "point_or_present", gestureSide: -1, expression: b.expressionOverride ?? "warm_smile", facing: -1, lookX: -0.6, phoneme: "rest" } });
    } else {
      // galley egg demo (shots 15–17)
      const beats: DialogueBeat[] = [
        { frame: 975, headTiltDeg: 10, torsoLeanDeg: 3, expression: "skeptical_smirk" },
        { frame: EGG_BREAK_FRAME, headTiltDeg: -18, torsoLeanDeg: -6, expression: "worried_grimace" },
        { frame: 1072, headTiltDeg: 8, torsoLeanDeg: 2, expression: "deadpan_half_lid" },
        { frame: 1094, headTiltDeg: 16, torsoLeanDeg: 5, expression: "starry_excited_grin" },
      ];
      const a = anim(frame, 11, beats, 0, 0);
      const broken = frame >= EGG_BREAK_FRAME && frame < 1060;
      const sinking = frame >= 1060;
      out.push({
        rig: rigs.vesna,
        pos: new THREE.Vector3(0, 0, 2.3),
        state: {
          ...baseState(a, L_CABIN),
          pose: sinking ? "hand_on_hip" : "two_hand_hold_prop",
          gestureSide: -1,
          heldProp: broken ? "egg_broken" : "egg",
          expression: a.expressionOverride ?? "deadpan_half_lid",
          facing: 0,
          phoneme: "rest",
          lookY: 0.3,
        },
      });
    }
    return out;
  },
};

const FOREST: ActSpec = {
  build: buildForestEnv,
  cast: () => ({ vesna: new CharacterRig2D(APP.vesna), medic: new CharacterRig2D(APP.medic) }),
  envStops: [[0, "#5d7fae"], [0.48, "#e8d9cc"], [0.52, "#f1f3f8"], [1, "#c9d2e0"]],
  background: "#e8d9cc",
  fog: ["#dfe0e8", 28, 150],
  bloom: 0.7,
  pose: (frame, shot, rigs, env) => {
    if (shot.id !== 11 && !(shot.id === 10 && frame > 600)) return [];
    const out: CastEntry[] = [];
    const va = anim(frame, 13, [{ frame: 700, headTiltDeg: -12, torsoLeanDeg: -4 }, { frame: 756, headTiltDeg: 14, torsoLeanDeg: 4, expression: "surprised_wide" }], 6, 2);
    out.push({
      rig: rigs.vesna,
      pos: worldOf(env.anchors.vesnaSeat),
      state: { ...baseState(va, L_FOREST), pose: "sitting_bent_knees", upperPose: frame < 756 ? "arms_up_flail" : "idle_relaxed", walkPhase: ((frame / 30) * 2.2) % 1, expression: va.expressionOverride ?? "worried_grimace", phoneme: frame >= 700 && frame < 756 ? (Math.floor(frame / 5) % 2 ? "A" : "O") : "rest", facing: 1, anchorMode: "seat" },
    });
    if (shot.id === 11) {
      const walkEnd = 750;
      const u = Math.min(1, (frame - 678) / (walkEnd - 678));
      const x = 4.6 - u * 2.6;
      const ma = anim(frame, 17, [{ frame: 752, headTiltDeg: -14, torsoLeanDeg: -8, expression: "surprised_wide" }], 0, -3);
      out.push({
        rig: rigs.medic,
        pos: new THREE.Vector3(x, 0.02, 1.7),
        state: {
          ...baseState(ma, L_FOREST),
          pose: frame < walkEnd ? "walk_stride" : "point_or_present",
          gestureSide: -1,
          walkPhase: ((frame - 678) / 18) % 1,
          expression: ma.expressionOverride ?? "deadpan_half_lid",
          facing: -1,
          lookX: -0.6,
          phoneme: "rest",
        },
      });
    }
    return out;
  },
};

const HOSPITAL: ActSpec = {
  build: buildHospitalEnv,
  cast: () => ({ vesna: new CharacterRig2D(APP.vesnaHosp) }),
  envStops: [[0, "#e6efe9"], [0.5, "#cfe0d6"], [0.55, "#8aa598"], [1, "#5d6f66"]],
  background: "#cfe0d6",
  bloom: 0.55,
  pose: (frame, shot, rigs) => {
    const beats: DialogueBeat[] = [
      { frame: 176, headTiltDeg: 14, torsoLeanDeg: 3, expression: "deadpan_half_lid" },
      { frame: 781, headTiltDeg: -10, torsoLeanDeg: 3, expression: "warm_smile" },
      { frame: 836, headTiltDeg: 12, torsoLeanDeg: -3, expression: "worried_grimace" },
      { frame: 869, headTiltDeg: -18, torsoLeanDeg: -6, expression: "worried_grimace" },
      { frame: 920, headTiltDeg: 10, torsoLeanDeg: 6, expression: "angry_furrow" },
    ];
    const a = anim(frame, 19, beats, 4, 2);
    return [
      {
        rig: rigs.vesna,
        pos: new THREE.Vector3(-0.02, HOSPITAL_SEAT_Y + 0.03, 0.28),
        state: { ...baseState(a, L_HOSP), pose: "sitting_bent_knees", expression: a.expressionOverride ?? "deadpan_half_lid", facing: 1, anchorMode: "seat", phoneme: "rest" },
      },
    ];
  },
};

const OFFICE: ActSpec = {
  build: buildOfficeEnv,
  cast: () => ({ vesna: new CharacterRig2D(APP.vesnaOffice), paul: new CharacterRig2D(APP.paul) }),
  envStops: [[0, "#f3e6c8"], [0.5, "#d9c49a"], [0.55, "#6b6f3a"], [1, "#3e3a24"]],
  background: "#cfe0f2",
  bloom: 0.65,
  pose: (frame, shot, rigs) => {
    if (shot.id === 19) {
      const v = anim(frame, 23, [{ frame: 1186, headTiltDeg: 14, torsoLeanDeg: 4, expression: "starry_excited_grin" }, { frame: 1250, headTiltDeg: -10, torsoLeanDeg: 5, expression: "starry_excited_grin" }], 4, 0);
      const p = anim(frame, 29, [{ frame: 1225, headTiltDeg: -12, torsoLeanDeg: -5, expression: "warm_smile" }], -6, -2);
      const handed = frame >= 1228;
      return [
        { rig: rigs.vesna, pos: new THREE.Vector3(-0.45, 0, 0.95), state: { ...baseState(v, L_OFFICE), pose: handed ? "two_hand_hold_prop" : "hand_on_hip", gestureSide: -1, heldProp: handed ? "certificate" : "none", expression: v.expressionOverride ?? "warm_smile", facing: 1, lookX: 0.5, phoneme: "rest" } },
        { rig: rigs.paul, pos: new THREE.Vector3(0.52, 0, 1.0), state: { ...baseState(p, L_OFFICE), pose: "point_or_present", gestureSide: -1, heldProp: handed ? "none" : "certificate", expression: p.expressionOverride ?? "warm_smile", facing: -1, lookX: -0.5, phoneme: "rest" } },
      ];
    }
    if (shot.id === 20) {
      const v = anim(frame, 31, [{ frame: 1290, headTiltDeg: 16, torsoLeanDeg: 6, expression: "starry_excited_grin" }], 6, 2);
      return [{ rig: rigs.vesna, pos: new THREE.Vector3(1.75, 0, -1.15), state: { ...baseState(v, L_OFFICE), pose: "point_or_present", gestureSide: 1, expression: v.expressionOverride ?? "warm_smile", facing: 1, lookX: 0.7, phoneme: "rest" } }];
    }
    const v = anim(frame, 37, [{ frame: 1349, headTiltDeg: -12, torsoLeanDeg: -3, expression: "deadpan_half_lid" }, { frame: 1368, headTiltDeg: 10, torsoLeanDeg: 2, expression: "skeptical_smirk" }, { frame: 1440, headTiltDeg: -6, torsoLeanDeg: 0, expression: "deadpan_half_lid" }], 0, 0);
    return [{ rig: rigs.vesna, pos: new THREE.Vector3(0, 0.5, -0.78), state: { ...baseState(v, L_OFFICE), pose: "sitting_bent_knees", upperPose: "two_hand_hold_prop", heldProp: "clipboard", expression: v.expressionOverride ?? "deadpan_half_lid", facing: 0, anchorMode: "seat", phoneme: "rest" } }];
  },
};

const SPECS: Record<string, ActSpec> = { sky: SKY, cabin: CABIN, forest: FOREST, hospital: HOSPITAL, office: OFFICE };

export const VesnaShort: React.FC = () => {
  const frame = useCurrentFrame();
  const shot = findShot(frame);
  const spec = SPECS[shot.scene];

  let flash = 0;
  let flashColor = "#ffffff";
  for (const ff of FLASH_FRAMES) {
    if (frame >= ff && frame < ff + 4) {
      flash = [0.85, 0.6, 0.32, 0.12][frame - ff];
      flashColor = ff === BOOM_FRAME ? "#ffd29a" : "#ffffff";
    }
  }

  return (
    <AbsoluteFill style={{ background: "#0b0e16" }}>
      <ThreeCanvas
        width={WIDTH}
        height={HEIGHT}
        shadows="percentage"
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 38, near: 0.08, far: 1200 }}
      >
        <Act key={shot.scene} spec={spec} shot={shot} frame={frame} />
      </ThreeCanvas>
      {flash > 0 && <AbsoluteFill style={{ background: flashColor, opacity: flash }} />}
      <PopCaptions words={WORDS} bottomPct={17.0} />
    </AbsoluteFill>
  );
};
