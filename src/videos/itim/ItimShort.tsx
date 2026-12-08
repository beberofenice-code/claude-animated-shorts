// ItimNaPlastik: "Ang Lalaking May Dalang Itim na Plastik — Bahagi 1" (50 s, 720x1280, 30 fps).
// 2D outlined character cards inside a detailed PBR night alley (no world outlines), thin-lens
// bokeh DOF + selective HDR bloom + ACES filmic, fast camera director, CCTV HUD inserts, and
// centered 1–2 word Tagalog captions.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { CharacterRig2D } from "../../characters/CharacterRig2D";
import { evaluateMicroAnim } from "../../characters/poseSolver";
import { CharacterFrameState, ExpressionName, PoseName } from "../../characters/types";
import { CameraHUD, PopCaptions } from "../../overlays/OverlayLayer";
import { applyCameraState, DirectorShot, evaluateShotCamera } from "../../scenes/cameraDirector";
import { buildNightAlleyEnvironment, POLE_LAMPS } from "../../scenes/environments/NightAlleyEnv";
import { createProceduralEnvMap } from "../../scenes/pbrTextures";
import { CinematicPostFX } from "../../scenes/postfx";
import { bagBuzzAt, bagGlowAt, CharStage, FPS, HEIGHT, SHOTS, STAGE, TOTAL_FRAMES, WIDTH } from "./story";
import { ITIM_WORDS } from "./words";

export const ITIM_FRAMES = TOTAL_FRAMES;

function findShot(frame: number): DirectorShot {
  return SHOTS.find((s) => frame >= s.a && frame < s.b) ?? SHOTS[SHOTS.length - 1];
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const smooth = (t: number) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};

interface Placed {
  pos: THREE.Vector3;
  walking: boolean;
  phase: number;
}

function place(st: CharStage, shot: DirectorShot, frame: number, seed: number): Placed {
  const a = st.moveA ?? shot.a;
  const b = st.moveB ?? shot.b;
  const dist = Math.hypot(st.to[0] - st.from[0], st.to[1] - st.from[1]);
  const moving = dist > 0.01;
  // ease-out when the move ends before the shot does (slowing down / stopping)
  const raw = clamp((frame - a) / Math.max(1, b - a), 0, 1);
  const u = st.moveB !== undefined && st.moveB < shot.b ? 1 - (1 - raw) * (1 - raw) : raw;
  const x = st.from[0] + (st.to[0] - st.from[0]) * u;
  const z = st.from[1] + (st.to[1] - st.from[1]) * u;
  const walking = moving && frame >= a && frame < b;
  // one walk cycle (two steps) per ~1.3 m travelled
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
    // "ako" — the narrator: office worker on the way home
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
    // "siya" — the man in the faded jacket with the black plastic bag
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
    root.add(env.group, narrator.group, man.group);
    return { env, narrator, man, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "night_alley");
    scene.environment = envMap;
    scene.background = new THREE.Color("#04060b");
    scene.fog = new THREE.Fog("#05070c", 8, 34);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.narrator.dispose();
      bundle.man.dispose();
    };
  }, [gl, scene, bundle]);

  const stage = STAGE[shot.id];
  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  const setDown = stage.M?.setDown;
  const bagReleased = Boolean(setDown && frame >= setDown.release);
  const glow = bagGlowAt(frame);
  bundle.env.update(frame, cam, {
    wet: stage.wet,
    rain: stage.rain,
    bagDown: Boolean(stage.bagDown) || bagReleased,
    bagBuzz: bagBuzzAt(frame),
    bagGlow: glow,
    pole3Off: stage.pole3Off,
  });

  const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);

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

    // bag set-down (shot 17): bend forward, reach down, release, straighten
    let carryDrop = 0;
    let bendLean = 0;
    let holding = Boolean(st.bag);
    if (st.setDown) {
      const { a, b, release } = st.setDown;
      const down = smooth((frame - a) / (b - a));
      const up = smooth((frame - release - 4) / 16);
      carryDrop = 92 * down * (1 - up);
      bendLean = 19 * down * (1 - up);
      if (frame >= release) holding = false;
    }

    const pose: PoseName = pl.walking ? "walk_stride" : "idle_relaxed";
    const swing = holding ? (pl.walking ? Math.sin(pl.phase * Math.PI * 4) * 0.1 : Math.sin(frame * 0.07 + seed) * 0.025) : 0;

    const phoneLit = Boolean(stage.phoneLit) && rig === bundle.narrator;
    const light = phoneLit
      ? {
          lightAngleDeg: 100,
          litColor: "#bfeaff",
          shadowColor: "#0c1426",
          headShadeStrength: 0.42,
          torsoShadeStrength: 0.6,
          rimColor: "#8fd8ff",
          rimStrength: 0.95 * glow,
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
      heldProp: holding ? "black_bag" : "none",
      carrySide: st.carrySide ?? 1,
      carryDrop,
      carrySwing: swing,
      expression,
      phoneme: "rest",
      facing: st.facing,
      backView: st.back,
      lookX: st.lookX ?? 0,
      lookY: st.lookY ?? 0,
      blink: anim.blink,
      walkPhase: pl.walking ? pl.phase : 0,
      headTiltDeg: anim.headTiltDeg,
      torsoLeanDeg: anim.torsoLeanDeg + bendLean * (st.facing === 0 ? 0 : st.facing),
      breathOffset: anim.breathOffset,
      browBounce: 0,
      light,
    };
    rig.update(cam, state, lamp);

    // unlit cards dim with distance from the lamps (the dark swallows him)
    let k = clamp(bundle.env.lightAt(pl.pos) * 0.92, 0.07, 1.0);
    if (phoneLit) k = clamp(0.55 + 0.45 * glow, 0, 1);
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
        vignetteDarkness={0.48}
      />
    </>
  );
};

export const ItimNaPlastik: React.FC = () => {
  const frame = useCurrentFrame();
  const shot = findShot(frame);
  const stage = STAGE[shot.id];

  // dip through black into "tonight" (time change at shot 14)
  const dip = interpolate(frame, [880, 888, 896], [0, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  // very last frames fade out under the ringtone
  const outro = interpolate(frame, [1488, 1499], [0, 0.85], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const cctv = stage.cctv;

  return (
    <AbsoluteFill style={{ background: "#04060b" }}>
      <AbsoluteFill style={cctv ? { filter: "grayscale(0.82) contrast(1.15) brightness(1.12)" } : undefined}>
        <ThreeCanvas
          width={WIDTH}
          height={HEIGHT}
          shadows
          gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
          camera={{ fov: 38, near: 0.1, far: 120 }}
        >
          <AlleyScene shot={shot} frame={frame} />
        </ThreeCanvas>
      </AbsoluteFill>
      {cctv && (
        <>
          <AbsoluteFill
            style={{
              background:
                "repeating-linear-gradient(0deg, rgba(0,0,0,0.16) 0px, rgba(0,0,0,0.16) 1px, rgba(0,0,0,0) 2px, rgba(0,0,0,0) 4px)",
              mixBlendMode: "multiply",
            }}
          />
          <CameraHUD enabled mode="cctv" timestamp={cctv} label="CH-02  ESKINITA" forceRecOn={undefined} />
        </>
      )}
      {dip > 0 && <AbsoluteFill style={{ background: "#000", opacity: dip }} />}
      {outro > 0 && <AbsoluteFill style={{ background: "#000", opacity: outro }} />}
      <PopCaptions words={ITIM_WORDS} bottomPct={17.0} />
    </AbsoluteFill>
  );
};


