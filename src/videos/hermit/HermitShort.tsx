// HermitShort: "The Man Who Lived Alone in the Forest for 27 Years" (50 s, 720x1280, 30 fps).
// 2D outlined character cards inside detailed PBR 3D forest / lake / kitchen / jail worlds,
// Thin-Lens Bokeh DOF + selective HDR bloom + ACES Filmic, 1-2 word captions.
import React, { useEffect, useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { CharacterRig2D } from "../../characters/CharacterRig2D";
import { evaluateMicroAnim } from "../../characters/poseSolver";
import { ExpressionName } from "../../characters/types";
import { PopCaptions } from "../../overlays/OverlayLayer";
import { applyCameraState, DirectorShot, evaluateShotCamera } from "../../scenes/cameraDirector";
import { createProceduralEnvMap } from "../../scenes/pbrTextures";
import { CinematicPostFX } from "../../scenes/postfx";
import { buildHermitEnvironment, HermitScene } from "./env";
import {
  ALARM_FRAME,
  APPEARANCE,
  BACKGROUND,
  BLOOM,
  CARD_LIGHT,
  CAST,
  CharDirective,
  FLASH_FRAMES,
  FPS,
  HEIGHT,
  SHOTS,
  TOTAL_FRAMES,
  WIDTH,
  WORDS,
} from "./story";

export const HERMIT_FRAMES = TOTAL_FRAMES;

function findShot(frame: number): DirectorShot {
  return SHOTS.find((s) => frame >= s.a && frame < s.b) ?? SHOTS[SHOTS.length - 1];
}

function exprAt(d: CharDirective, frame: number): ExpressionName {
  if (typeof d.expr === "string") return d.expr;
  let e = d.expr[0][1];
  for (const [f, x] of d.expr) if (frame >= f - 2) e = x; // reactions land ~2 f before the word
  return e;
}

function castMembers(scene: string): string[] {
  const ids = new Set<string>();
  for (const s of SHOTS) if (s.scene === scene) for (const d of CAST[s.id] ?? []) ids.add(d.who);
  return [...ids];
}

const SceneAct: React.FC<{ scene: HermitScene; shot: DirectorShot; frame: number }> = ({ scene, shot, frame }) => {
  const { camera, scene: three, gl, advance } = useThree();

  const bundle = useMemo(() => {
    const env = buildHermitEnvironment(scene);
    const rigs: Record<string, CharacterRig2D> = {};
    const root = new THREE.Group();
    root.add(env.group);
    for (const id of castMembers(scene)) {
      rigs[id] = new CharacterRig2D(APPEARANCE[id]);
      root.add(rigs[id].group);
    }
    return { env, rigs, root };
  }, [scene]);

  // Environment, background and fog are applied synchronously (not in an effect) so the very first
  // frame a fresh render tab captures is already fully lit.
  const envMap = useMemo(() => createProceduralEnvMap(gl, BACKGROUND[scene].env), [gl, scene]);
  const bg = BACKGROUND[scene];
  if (three.environment !== envMap) {
    three.environment = envMap;
    three.background = new THREE.Color(bg.bg);
    three.fog = new THREE.Fog(bg.fog, bg.near, bg.far);
  }

  // A freshly mounted scene (new tab or scene change) must not be captured before the EffectComposer
  // has sized its targets: hold the frame until two full renders have happened after mount.
  useLayoutEffect(() => {
    const h = delayRender(`hermit scene ${scene} warm-up`);
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      advance(performance.now());
      raf2 = requestAnimationFrame(() => {
        advance(performance.now());
        continueRender(h);
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      continueRender(h);
    };
  }, [scene, advance]);

  useEffect(() => {
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      Object.values(bundle.rigs).forEach((r) => r.dispose());
    };
  }, [bundle, envMap]);

  const cam = camera as THREE.PerspectiveCamera;
  cam.far = 260;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);
  bundle.env.tick(frame);

  const directives = CAST[shot.id] ?? [];
  const active = new Set(directives.map((d) => d.who));
  for (const [id, rig] of Object.entries(bundle.rigs)) rig.group.visible = active.has(id);

  directives.forEach((d, i) => {
    const rig = bundle.rigs[d.who];
    const u = (frame - shot.a) / Math.max(1, shot.b - shot.a);
    const to = d.to ?? d.from;
    let facing = d.facing ?? 0;
    let x: number, y: number, z: number;
    if (d.pingpong) {
      const per = 46; // one pass across the camp per 46 f
      const ph = ((frame - shot.a) / per) % 2;
      const k = ph < 1 ? ph : 2 - ph;
      const ks = k * k * (3 - 2 * k);
      x = d.from[0] + (to[0] - d.from[0]) * ks;
      y = d.from[1] + (to[1] - d.from[1]) * ks;
      z = d.from[2] + (to[2] - d.from[2]) * ks;
      facing = ph < 1 ? 1 : -1;
    } else {
      x = d.from[0] + (to[0] - d.from[0]) * u;
      y = d.from[1] + (to[1] - d.from[1]) * u;
      z = d.from[2] + (to[2] - d.from[2]) * u;
    }
    rig.setPosition(x, y, z);
    const anim = evaluateMicroAnim(frame, FPS, {
      seed: 13 + i * 17 + d.who.length * 5,
      speakerId: d.speaker ? d.who : "__none__",
      words: d.speaker ? WORDS : [],
      baseHeadTiltDeg: d.tilt ?? 0,
      baseTorsoLeanDeg: d.lean ?? (d.walk ? 5 * (facing || 1) : 0),
    });
    const walkPhase = d.walk ? (((frame - shot.a) / (d.walkPeriod ?? 22)) % 1 + 1) % 1 : undefined;
    // little vertical bob while walking (2D rigs handle the legs)
    if (d.walk && walkPhase !== undefined) rig.group.position.y = y + Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 0.03;
    rig.update(
      cam,
      {
        pose: d.pose,
        upperPose: d.upperPose,
        heldProp: d.prop ?? "none",
        expression: exprAt(d, frame),
        phoneme: anim.phoneme,
        facing: facing as -1 | 0 | 1,
        lookX: d.lookX ?? facing * 0.4,
        lookY: d.lookY ?? 0,
        gestureSide: d.gestureSide ?? 1,
        walkPhase,
        headTiltDeg: anim.headTiltDeg,
        torsoLeanDeg: anim.torsoLeanDeg,
        breathOffset: anim.breathOffset,
        browBounce: anim.browBounce,
        blink: anim.blink,
        anchorMode: d.anchorMode ?? "feet",
        light: CARD_LIGHT[scene],
      },
      bundle.env.keyLightPos
    );
  });

  const bloom = BLOOM[scene];
  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={bloom.intensity}
        bloomThreshold={bloom.threshold}
        bloomRadius={0.7}
      />
    </>
  );
};

export const HermitShort: React.FC = () => {
  const frame = useCurrentFrame();
  const shot = findShot(frame);

  let flash = 0;
  for (const ff of FLASH_FRAMES) if (frame >= ff && frame < ff + 4) flash = [0.85, 0.6, 0.32, 0.12][frame - ff];

  // red alarm pulse when the motion sensors trip
  let red = 0;
  if (frame >= ALARM_FRAME && frame < 1094) {
    const df = frame - ALARM_FRAME;
    red = (df < 4 ? [0.55, 0.42, 0.3, 0.2][df] : 0.1) * (Math.floor(frame / 4) % 2 === 0 ? 1 : 0.45);
  }

  // dip-from-black on place/time changes
  let dip = 0;
  if (shot.xfade && frame < shot.a + shot.xfade) dip = 1 - (frame - shot.a) / shot.xfade;
  const next = SHOTS.find((s) => s.a > frame && s.a - frame <= 3 && s.xfade);
  if (next) dip = Math.max(dip, (1 - (next.a - frame) / 4) * 0.8);

  return (
    <AbsoluteFill style={{ background: "#05070c" }}>
      <ThreeCanvas
        width={WIDTH}
        height={HEIGHT}
        shadows="percentage"
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 38, near: 0.12, far: 260 }}
      >
        <SceneAct key={shot.scene} scene={shot.scene as HermitScene} shot={shot} frame={frame} />
      </ThreeCanvas>
      {red > 0 && <AbsoluteFill style={{ background: "#ff1a10", opacity: red, mixBlendMode: "screen" }} />}
      {dip > 0 && <AbsoluteFill style={{ background: "#000", opacity: dip }} />}
      {flash > 0 && <AbsoluteFill style={{ background: "#fff", opacity: flash }} />}
      <PopCaptions words={WORDS} bottomPct={17.0} />
    </AbsoluteFill>
  );
};
