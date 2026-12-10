// ItimNaPlastik3: "Ang Lalaking May Dalang Itim na Plastik — Bahagi 3" (finale, 50 s, 720x1280, 30 fps).
// Same PBR night alley (no world outlines) + the narrator's home room (built far off at ROOM_O),
// 2D outlined character cards, thin-lens bokeh DOF + selective HDR bloom + ACES filmic, fast camera
// director, CCTV insert, centered 1–2 word Tagalog captions.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { CharacterRig2D } from "../../characters/CharacterRig2D";
import { evaluateMicroAnim } from "../../characters/poseSolver";
import { CharacterFrameState, ExpressionName, HeldPropKind, PoseName } from "../../characters/types";
import { CameraHUD, PopCaptions } from "../../overlays/OverlayLayer";
import { applyCameraState, DirectorShot, evaluateShotCamera } from "../../scenes/cameraDirector";
import { buildNightAlleyEnvironment, POLE_LAMPS } from "../../scenes/environments/NightAlleyEnv";
import { createProceduralEnvMap } from "../../scenes/pbrTextures";
import { CinematicPostFX } from "../../scenes/postfx";
import { buildPhonePile } from "../itim2/phonePile";
import { buildHomeRoom, ROOM_O } from "./homeRoom";
import { CharStage, FPS, HEIGHT, msgShownAt, SHOTS, STAGE, TOTAL_FRAMES, WIDTH } from "./story";
import { ITIM3_WORDS } from "./words";

export const ITIM3_FRAMES = TOTAL_FRAMES;

function findShot(frame: number): DirectorShot {
  return SHOTS.find((s) => frame >= s.a && frame < s.b) ?? SHOTS[SHOTS.length - 1];
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const smooth = (t: number) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};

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
  // running strides are longer: one cycle per ~1.8 m when fast
  const speed = dist / Math.max(1, b - a);
  const cycleLen = speed > 0.07 ? 1.8 : 1.3;
  const phase = (dist * u) / cycleLen + seed * 0.37;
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

const BULB = new THREE.Vector3(ROOM_O.x - 0.3, 2.2, ROOM_O.z - 0.95);

const Scene: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildNightAlleyEnvironment();
    const pile = buildPhonePile();
    const room = buildHomeRoom();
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
    // the narrator, the next night, in the faded jacket
    const jacketed = new CharacterRig2D({
      id: "narrator_jacket",
      outfit: "faded_jacket",
      outfitColor: "#6a6c5c",
      outfitSecondary: "#3f4038",
      outfitAccent: "#8a8b7d",
      hair: "parted",
      hairColor: "#251b16",
      heightMeters: 1.72,
    });
    // the next one walking home
    const walker = new CharacterRig2D({
      id: "walker",
      outfit: "collared_shirt",
      outfitColor: "#b4873f",
      outfitSecondary: "#6e5122",
      outfitAccent: "#efe6d2",
      hair: "bun",
      hairColor: "#1e1612",
      eyewear: "round_glasses",
      heightMeters: 1.62,
    });
    const root = new THREE.Group();
    root.add(env.group, pile.group, room.group, narrator.group, man.group, jacketed.group, walker.group);
    return { env, pile, room, narrator, man, jacketed, walker, root };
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
      bundle.room.dispose();
      bundle.narrator.dispose();
      bundle.man.dispose();
      bundle.jacketed.dispose();
      bundle.walker.dispose();
    };
  }, [gl, scene, bundle]);

  const stage = STAGE[shot.id];
  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);
  const inRoom = shot.scene === "room";
  const tonight = stage.night === "tonight";

  bundle.env.group.visible = !inRoom;
  bundle.room.group.visible = inRoom;
  bundle.env.update(frame, cam, {
    wet: stage.wet,
    rain: stage.rain && !inRoom,
    bagDown: false,
    bagBuzz: 0,
    bagGlow: 0,
    pole3Off: tonight,
    pole2Level: tonight ? 0 : 1,
  });
  bundle.pile.update(frame, {
    openBag: tonight && !inRoom,
    spilled: tonight && !inRoom,
    ringInBag: false,
    ringBuzz: 0,
    ringGlow: 0,
    handPhone: false,
    callSeconds: 0,
  });
  bundle.pile.group.visible = tonight && !inRoom;
  bundle.room.update(frame, {
    door: keyed(stage.door, frame, 1.3),
    phone: stage.phone ?? "none",
    typing: frame < 1050,
    shown: msgShownAt(frame),
    buzz: stage.phone === "notify" ? (Math.floor((frame - 962) / 10) % 2 === 0 && frame < 1000 ? 1 : 0) : 0,
  });

  const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
  const faceGlow = 0.85 + 0.15 * Math.sin(frame * 0.13);

  const drive = (rig: CharacterRig2D, st: CharStage | undefined, seed: number) => {
    if (!st) {
      rig.setVisible(false);
      return;
    }
    rig.setVisible(true);
    const pl = place(st, shot, frame, seed);
    rig.setPosition(pl.pos.x, 0, pl.pos.z);

    const keyPos = inRoom ? BULB : nearestLamp(pl.pos);
    const side = clamp(new THREE.Vector3().subVectors(keyPos, pl.pos).dot(camRight), -2, 2);
    const anim = evaluateMicroAnim(frame, FPS, { seed, baseHeadTiltDeg: st.tilt ?? 0, baseTorsoLeanDeg: st.lean ?? 0 });

    let expression: ExpressionName = st.expr;
    for (const [f, e] of st.exprAt ?? []) if (frame >= f) expression = e;
    let prop: HeldPropKind = st.prop ?? "none";
    for (const [f, p] of st.propAt ?? []) if (frame >= f) prop = p;

    const crouching = st.crouchUntil === true || (typeof st.crouchUntil === "number" && frame < st.crouchUntil);
    let pose: PoseName = pl.walking ? "walk_stride" : crouching ? "crouch" : "idle_relaxed";
    let upperPose: PoseName | undefined;
    const onHip = st.handOnHipUntil !== undefined && frame < st.handOnHipUntil;
    if (onHip && !pl.walking) {
      if (crouching) upperPose = "hand_on_hip";
      else pose = "hand_on_hip";
    }
    const crouchLean = crouching && st.facing !== 0 ? 14 * st.facing : 0;

    let phoneRaise = 0;
    if (Array.isArray(st.phoneRaise)) {
      const [a, b, v0, v1] = st.phoneRaise;
      phoneRaise = v0 + (v1 - v0) * smooth((frame - a) / (b - a));
    } else if (typeof st.phoneRaise === "number") phoneRaise = st.phoneRaise;

    const holdingBag = Boolean(st.bag);
    const swing = holdingBag ? (pl.walking ? Math.sin(pl.phase * Math.PI * 4) * 0.1 : Math.sin(frame * 0.09 + seed) * 0.04) : 0;

    const phoneLit = Boolean(stage.phoneLit) && rig === bundle.narrator && prop === "phone_lit";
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
          lightAngleDeg: inRoom ? -110 + side * 18 : -90 + side * 22,
          litColor: "#ffe2b8",
          shadowColor: "#121a30",
          headShadeStrength: 0.34,
          torsoShadeStrength: 0.52,
          rimColor: inRoom ? "#9fb4e6" : "#ffbe78",
          rimStrength: 0.35,
          ambientTint: "#16203a",
          ambientBlend: 0.1,
        };

    const state: CharacterFrameState = {
      pose,
      upperPose,
      heldProp: holdingBag ? "black_bag" : prop,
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
    rig.update(cam, state, keyPos);

    let k = stage.bright ?? clamp(bundle.env.lightAt(pl.pos) * 0.92, 0.07, 1.0);
    if (phoneLit) k = clamp(0.55 + 0.45 * faceGlow, 0, 1);
    k *= st.dim ?? 1;
    rig.setBrightness(k, phoneLit ? [0.9, 0.98, 1.05] : inRoom ? [1.0, 0.93, 0.84] : [1.0, 0.95, 0.88]);
  };

  drive(bundle.narrator, stage.N, 5);
  drive(bundle.man, stage.M, 13);
  drive(bundle.jacketed, stage.J, 7);
  drive(bundle.walker, stage.W, 21);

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

export const ItimNaPlastik3: React.FC = () => {
  const frame = useCurrentFrame();
  const shot = findShot(frame);
  const stage = STAGE[shot.id];

  // opens out of Bahagi 2's black
  const intro = interpolate(frame, [0, 14], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  // dip to black into "Kinabukasan" (the next night)
  const dip = interpolate(frame, [1096, 1104, 1112], [0, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const outro = interpolate(frame, [1478, 1497], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const cctv = stage.cctv;

  return (
    <AbsoluteFill style={{ background: "#04060b" }}>
      <AbsoluteFill style={cctv ? { filter: "grayscale(0.82) contrast(1.15) brightness(1.12)" } : undefined}>
        <ThreeCanvas
          width={WIDTH}
          height={HEIGHT}
          shadows
          gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
          camera={{ fov: 38, near: 0.05, far: 120 }}
        >
          <Scene shot={shot} frame={frame} />
        </ThreeCanvas>
      </AbsoluteFill>
      {cctv && (
        <>
          <AbsoluteFill
            style={{
              background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.16) 0px, rgba(0,0,0,0.16) 1px, rgba(0,0,0,0) 2px, rgba(0,0,0,0) 4px)",
              mixBlendMode: "multiply",
            }}
          />
          <CameraHUD enabled mode="cctv" timestamp={cctv} label="CH-02  ESKINITA" forceRecOn={undefined} />
        </>
      )}
      {intro > 0 && <AbsoluteFill style={{ background: "#000", opacity: intro }} />}
      {dip > 0 && <AbsoluteFill style={{ background: "#000", opacity: dip }} />}
      {outro > 0 && <AbsoluteFill style={{ background: "#000", opacity: outro }} />}
      <PopCaptions words={ITIM3_WORDS} bottomPct={17.0} />
    </AbsoluteFill>
  );
};
