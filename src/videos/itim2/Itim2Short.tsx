// ItimNaPlastik2: "Ang Lalaking May Dalang Itim na Plastik — Bahagi 2" (50 s, 720x1280, 30 fps).
// Same detailed PBR night alley (no world outlines) as Bahagi 1, 2D outlined character cards,
// a 3D opened bag full of identical cracked phones with taped date tags, thin-lens bokeh DOF +
// selective HDR bloom + ACES filmic, fast camera director, centered 1–2 word Tagalog captions.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { CharacterRig2D } from "../../characters/CharacterRig2D";
import { evaluateMicroAnim } from "../../characters/poseSolver";
import { CharacterFrameState, ExpressionName, PoseName } from "../../characters/types";
import { PopCaptions } from "../../overlays/OverlayLayer";
import { applyCameraState, DirectorShot, evaluateShotCamera } from "../../scenes/cameraDirector";
import { buildNightAlleyEnvironment, POLE_LAMPS } from "../../scenes/environments/NightAlleyEnv";
import { createProceduralEnvMap } from "../../scenes/pbrTextures";
import { CinematicPostFX } from "../../scenes/postfx";
import { buildPhonePile } from "./phonePile";
import { CharStage, FPS, HEIGHT, pole2LevelAt, ringBuzzAt, ringGlowAt, SHOTS, STAGE, TOTAL_FRAMES, WIDTH } from "./story";
import { ITIM2_WORDS } from "./words";

export const ITIM2_FRAMES = TOTAL_FRAMES;

function findShot(frame: number): DirectorShot {
  return SHOTS.find((s) => frame >= s.a && frame < s.b) ?? SHOTS[SHOTS.length - 1];
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const smooth = (t: number) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};

/** Piecewise-linear keyframes [frame, value]. */
function keyed(keys: Array<[number, number]> | undefined, frame: number, fallback: number): number {
  if (!keys || keys.length === 0) return fallback;
  if (frame <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (frame <= keys[i][0]) {
      const [f0, v0] = keys[i - 1];
      const [f1, v1] = keys[i];
      return v0 + (v1 - v0) * smooth((frame - f0) / Math.max(1, f1 - f0));
    }
  }
  return keys[keys.length - 1][1];
}

function place(st: CharStage, shot: DirectorShot, frame: number, seed: number) {
  const a = st.moveA ?? shot.a;
  const b = st.moveB ?? shot.b;
  const dist = Math.hypot(st.to[0] - st.from[0], st.to[1] - st.from[1]);
  const moving = dist > 0.01;
  const raw = clamp((frame - a) / Math.max(1, b - a), 0, 1);
  const u = st.moveB !== undefined && st.moveB < shot.b ? 1 - (1 - raw) * (1 - raw) : raw;
  const x = st.from[0] + (st.to[0] - st.from[0]) * u;
  const z = st.from[1] + (st.to[1] - st.from[1]) * u;
  const walking = moving && frame >= a && frame < b;
  const phase = (dist * u) / 1.3 + seed * 0.37;
  return { pos: new THREE.Vector3(x, 0, z), walking, phase };
}

function nearestLamp(p: THREE.Vector3): THREE.Vector3 {
  let best = POLE_LAMPS[0];
  let bd = Infinity;
  for (const l of POLE_LAMPS) {
    const d = Math.hypot(l.x - p.x, l.z - p.z);
    if (d < bd) {
      bd = d;
      best = l;
    }
  }
  return best;
}

const AlleyScene: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildNightAlleyEnvironment();
    const pile = buildPhonePile();
    const narrator = new CharacterRig2D({
      id: "narrator",
      outfit: "collared_shirt",
      outfitColor: "#4d6f93",
      outfitSecondary: "#2b3e55",
      outfitAccent: "#d9d2c0",
      hair: "parted",
      hairColor: "#251b16",
      heightMeters: 1.72,
    });
    const man = new CharacterRig2D({
      id: "man",
      outfit: "faded_jacket",
      outfitColor: "#6a6c5c",
      outfitSecondary: "#3f4038",
      outfitAccent: "#8a8b7d",
      hair: "dome_short",
      hairColor: "#1b1917",
      heightMeters: 1.8,
    });
    const root = new THREE.Group();
    root.add(env.group, pile.group, narrator.group, man.group);
    return { env, pile, narrator, man, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "night_alley");
    scene.environment = envMap;
    scene.background = new THREE.Color("#04060b");
    scene.fog = new THREE.Fog("#05070c", 8, 34);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.pile.dispose();
      bundle.narrator.dispose();
      bundle.man.dispose();
    };
  }, [gl, scene, bundle]);

  const stage = STAGE[shot.id];
  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  const ringGlow = ringGlowAt(frame);
  const untie = stage.untie ? smooth((frame - stage.untie[0]) / (stage.untie[1] - stage.untie[0])) : 0;
  bundle.env.update(frame, cam, {
    wet: stage.wet,
    rain: stage.rain,
    bagDown: Boolean(stage.bagDown),
    bagBuzz: stage.bagDown ? ringBuzzAt(frame) * (1 - untie * 0.7) : 0,
    bagGlow: stage.bagDown ? ringGlow : 0,
    pole3Off: true,
    pole2Level: pole2LevelAt(frame),
    bagUntie: untie,
  });
  bundle.pile.update(frame, {
    openBag: Boolean(stage.openBag),
    spilled: Boolean(stage.spilled),
    ringInBag: Boolean(stage.ringInBag),
    ringBuzz: ringBuzzAt(frame),
    ringGlow,
    handPhone: Boolean(stage.handPhone),
    callSeconds: Math.max(0, (frame - 1004) / FPS),
  });

  const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
  // the phone in his hand (after answering) or the ringing bag lights his face
  const faceGlow = frame >= 996 ? 0.85 + 0.15 * Math.sin(frame * 0.13) : ringGlow;

  const drive = (rig: CharacterRig2D, st: CharStage | undefined, seed: number) => {
    if (!st) {
      rig.setVisible(false);
      return;
    }
    rig.setVisible(true);
    const pl = place(st, shot, frame, seed);
    rig.setPosition(pl.pos.x, 0, pl.pos.z);

    const lamp = nearestLamp(pl.pos);
    const side = clamp(new THREE.Vector3().subVectors(lamp, pl.pos).dot(camRight), -2, 2);
    const anim = evaluateMicroAnim(frame, FPS, {
      seed,
      baseHeadTiltDeg: st.tilt ?? 0,
      baseTorsoLeanDeg: st.lean ?? 0,
    });

    let expression: ExpressionName = st.expr;
    for (const [f, e] of st.exprAt ?? []) if (frame >= f) expression = e;

    const crouching = st.crouch === true || (typeof st.crouch === "number" && frame >= st.crouch);
    let pose: PoseName = pl.walking ? "walk_stride" : crouching ? "crouch" : "idle_relaxed";
    let upperPose: PoseName | undefined;
    if (st.handOnHip && !pl.walking) {
      if (crouching) upperPose = "hand_on_hip";
      else pose = "hand_on_hip";
    }
    // crouching side-on leans into the bag
    const crouchLean = crouching && st.facing !== 0 ? 14 * st.facing : 0;

    let phoneRaise = 0;
    if (Array.isArray(st.phoneRaise)) phoneRaise = smooth((frame - st.phoneRaise[0]) / (st.phoneRaise[1] - st.phoneRaise[0]));
    else if (typeof st.phoneRaise === "number") phoneRaise = st.phoneRaise;

    const holdingBag = Boolean(st.bag);
    const swing = holdingBag ? (pl.walking ? Math.sin(pl.phase * Math.PI * 4) * 0.12 : Math.sin(frame * 0.09 + seed) * 0.05) : 0;

    const phoneLit = Boolean(stage.phoneLit) && rig === bundle.narrator;
    const light = phoneLit
      ? {
          lightAngleDeg: 100,
          litColor: "#bfeaff",
          shadowColor: "#0c1426",
          headShadeStrength: 0.42,
          torsoShadeStrength: 0.6,
          rimColor: "#8fd8ff",
          rimStrength: 0.95 * faceGlow,
          ambientTint: "#0e1a33",
          ambientBlend: 0.12,
        }
      : {
          lightAngleDeg: -90 + side * 22,
          litColor: "#ffe2b8",
          shadowColor: "#121a30",
          headShadeStrength: 0.34,
          torsoShadeStrength: 0.52,
          rimColor: "#ffbe78",
          rimStrength: 0.35,
          ambientTint: "#16203a",
          ambientBlend: 0.1,
        };

    const state: CharacterFrameState = {
      pose,
      upperPose,
      heldProp: holdingBag ? "black_bag" : st.prop ?? "none",
      phoneRaise,
      gestureSide: st.gestureSide,
      carrySide: st.carrySide ?? 1,
      carryDrop: 0,
      carrySwing: swing,
      expression,
      phoneme: "rest",
      facing: st.facing,
      backView: st.back,
      lookX: keyed(st.lookXAt, frame, st.lookX ?? 0),
      lookY: keyed(st.lookYAt, frame, st.lookY ?? 0),
      blink: anim.blink,
      walkPhase: pl.walking ? pl.phase : 0,
      headTiltDeg: anim.headTiltDeg,
      torsoLeanDeg: anim.torsoLeanDeg + crouchLean,
      breathOffset: anim.breathOffset,
      browBounce: 0,
      light,
    };
    rig.update(cam, state, lamp);

    let k = clamp(bundle.env.lightAt(pl.pos) * 0.92, 0.07, 1.0);
    if (phoneLit) k = clamp(0.55 + 0.45 * faceGlow, 0, 1);
    k *= st.dim ?? 1;
    // the dying lamp takes everyone with it
    k *= 0.25 + 0.75 * pole2LevelAt(frame);
    rig.setBrightness(k, phoneLit ? [0.9, 0.98, 1.05] : [1.0, 0.95, 0.88]);
  };

  drive(bundle.narrator, stage.N, 5);
  drive(bundle.man, stage.M, 13);

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={0.95}
        bloomThreshold={1.16}
        bloomRadius={0.72}
        vignetteDarkness={0.5}
      />
    </>
  );
};

export const ItimNaPlastik2: React.FC = () => {
  const frame = useCurrentFrame();
  const shot = findShot(frame);

  // fade in from black (continues straight from Bahagi 1's last frame)
  const intro = interpolate(frame, [0, 10], [0.85, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  // the lamp dies, then black
  const outro = interpolate(frame, [1478, 1496], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ background: "#04060b" }}>
      <ThreeCanvas
        width={WIDTH}
        height={HEIGHT}
        shadows
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 38, near: 0.05, far: 120 }}
      >
        <AlleyScene shot={shot} frame={frame} />
      </ThreeCanvas>
      {intro > 0 && <AbsoluteFill style={{ background: "#000", opacity: intro }} />}
      {outro > 0 && <AbsoluteFill style={{ background: "#000", opacity: outro }} />}
      <PopCaptions words={ITIM2_WORDS} bottomPct={17.0} />
    </AbsoluteFill>
  );
};
