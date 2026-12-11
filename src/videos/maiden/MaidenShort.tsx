// MaidenShort: "Her Most Famous Customer" — 70 s vertical 720x1280 Three.js + Remotion short.
// 2D outlined character cards (CharacterRig2D) inside PBR 3D worlds (envs.ts), Camera Director shots (story.ts),
// thin-lens bokeh + selective bloom + ACES (CinematicPostFX), centred 1–2 word captions.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { CharacterRig2D } from "../../characters/CharacterRig2D";
import { evaluateMicroAnim } from "../../characters/poseSolver";
import { DialogueBeat, LightShading2D } from "../../characters/types";
import { PopCaptions } from "../../overlays/OverlayLayer";
import { applyCameraState, DirectorShot, evaluateShotCamera } from "../../scenes/cameraDirector";
import { CinematicPostFX } from "../../scenes/postfx";
import { buildEnv, makeEnvMap, SceneId } from "./envs";
import { APPEARANCE, CAST, CastId, findShot, FLASH_FRAMES, FPS, HEIGHT, SHOTS, TOTAL_FRAMES, WIDTH } from "./story";
import { CAPTION_WORDS } from "./words";

export const MAIDEN_FRAMES = TOTAL_FRAMES;

const LIGHT2D: Record<SceneId, LightShading2D> = {
  mile: { lightAngleDeg: -135, litColor: "#fff3dc", shadowColor: "#3b4766", headShadeStrength: 0.22, torsoShadeStrength: 0.4, rimColor: "#ffe2b0", rimStrength: 0.35, ambientTint: "#7a8aa8", ambientBlend: 0.03 },
  halifax: { lightAngleDeg: -130, litColor: "#fff4dc", shadowColor: "#36506a", headShadeStrength: 0.22, torsoShadeStrength: 0.4, rimColor: "#ffe6b8", rimStrength: 0.3, ambientTint: "#6f8a5a", ambientBlend: 0.03 },
  court: { lightAngleDeg: -160, litColor: "#ffe2b4", shadowColor: "#3c2a3a", headShadeStrength: 0.28, torsoShadeStrength: 0.46, rimColor: "#ffb866", rimStrength: 0.55, ambientTint: "#6a4630", ambientBlend: 0.05 },
  kirk: { lightAngleDeg: -40, litColor: "#ffd49a", shadowColor: "#16224a", headShadeStrength: 0.34, torsoShadeStrength: 0.55, rimColor: "#ffae5a", rimStrength: 0.7, ambientTint: "#1c2c5a", ambientBlend: 0.14 },
};

const ENV_INTENSITY: Record<SceneId, number> = { mile: 0.35, halifax: 0.35, court: 0.45, kirk: 0.5 };

const BLOOM: Record<SceneId, number> = { mile: 0.6, halifax: 0.55, court: 0.85, kirk: 0.95 };

function castForScene(scene: SceneId): CastId[] {
  const ids = new Set<CastId>();
  for (const s of SHOTS) if (s.scene === scene) for (const p of CAST[s.id] ?? []) ids.add(p.who);
  return [...ids];
}

const SceneAct: React.FC<{ scene: SceneId; shot: DirectorShot; frame: number }> = ({ scene, shot, frame }) => {
  const { camera, scene: three, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildEnv(scene);
    const rigs = new Map<CastId, CharacterRig2D>();
    for (const id of castForScene(scene)) {
      const rig = new CharacterRig2D(APPEARANCE[id]);
      rigs.set(id, rig);
      env.group.add(rig.group);
    }
    return { env, rigs };
  }, [scene]);

  // Apply reflections/fog/background synchronously so frame 1 of every render pass matches the rest.
  const envMap = useMemo(() => makeEnvMap(gl, bundle.env.envPreset), [gl, bundle]);
  three.environment = envMap;
  (three as THREE.Scene & { environmentIntensity?: number }).environmentIntensity = ENV_INTENSITY[scene];
  three.background = bundle.env.background;
  three.fog = bundle.env.fog;
  useEffect(() => {
    return () => {
      envMap.dispose();
      bundle.rigs.forEach((r) => r.dispose());
    };
  }, [envMap, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const ce = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, ce);
  const focus = shot.focusPoint ? new THREE.Vector3(...shot.focusPoint) : ce.lookAt.clone();
  bundle.env.update(frame, shot.id, focus);

  const placements = CAST[shot.id] ?? [];
  const active = new Set(placements.map((p) => p.who));
  bundle.rigs.forEach((rig, id) => (rig.group.visible = active.has(id)));

  const dur = Math.max(1, shot.b - shot.a);
  placements.forEach((p, i) => {
    const rig = bundle.rigs.get(p.who)!;
    const u = Math.min(1, Math.max(0, (frame - shot.a) / dur));
    const pos = p.to ? p.pos.map((v, k) => v + (p.to![k] - v) * u) : p.pos;
    rig.setPosition(pos[0], pos[1], pos[2]);
    const seed = 7 + i * 13 + p.who.length * 5;
    const beats: DialogueBeat[] = (p.beats ?? []).map((b) => ({ frame: b.f, expression: b.expr, headTiltDeg: b.tilt, torsoLeanDeg: b.lean }));
    const anim = evaluateMicroAnim(frame, FPS, { seed, beats, baseHeadTiltDeg: p.tilt ?? 0, baseTorsoLeanDeg: p.lean ?? 0 });
    const walking = p.pose === "walk_stride";
    rig.update(
      cam,
      {
        pose: p.pose,
        upperPose: p.upper,
        heldProp: p.prop ?? "none",
        expression: anim.expressionOverride ?? p.expr,
        phoneme: "rest",
        facing: p.facing ?? 0,
        lookX: p.lookX ?? 0,
        lookY: p.lookY ?? 0,
        gestureSide: p.gesture ?? 1,
        walkPhase: walking ? ((frame / FPS) * (p.cadence ?? 1.4)) % 1 : (frame % 90) / 90,
        headTiltDeg: anim.headTiltDeg,
        torsoLeanDeg: anim.torsoLeanDeg,
        breathOffset: anim.breathOffset,
        browBounce: anim.browBounce,
        blink: anim.blink,
        anchorMode: p.anchor ?? "feet",
        light: LIGHT2D[scene],
      },
      bundle.env.keyLightPos
    );
  });

  return (
    <>
      <primitive object={bundle.env.group} dispose={null} />
      <CinematicPostFX
        focusDistance={ce.focusDistance}
        bokehStrength={ce.bokehStrength}
        bloomIntensity={BLOOM[scene]}
        bloomThreshold={1.16}
        bloomRadius={0.7}
        vignetteDarkness={scene === "kirk" ? 0.45 : 0.3}
      />
    </>
  );
};

export const MaidenShort: React.FC<{ withAudio?: boolean }> = ({ withAudio = false }) => {
  const frame = useCurrentFrame();
  const shot = findShot(frame);
  const scene = shot.scene as SceneId;

  let flash = 0;
  let flashColor = "#ffffff";
  for (const ff of FLASH_FRAMES) {
    if (frame >= ff && frame < ff + 5) {
      flash = [0.9, 0.65, 0.38, 0.18, 0.06][frame - ff];
      flashColor = ff === 1045 ? "#ffe2b0" : "#ffffff";
    }
  }

  return (
    <AbsoluteFill style={{ background: "#0b0e16" }}>
      <ThreeCanvas
        width={WIDTH}
        height={HEIGHT}
        shadows="percentage"
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 40, near: 0.1, far: 400 }}
      >
        <SceneAct key={scene} scene={scene} shot={shot} frame={frame} />
      </ThreeCanvas>
      {flash > 0 && <AbsoluteFill style={{ background: flashColor, opacity: flash }} />}
      <PopCaptions words={CAPTION_WORDS} bottomPct={17.0} />
      {withAudio && <Audio src={staticFile("maiden/mix.wav")} />}
    </AbsoluteFill>
  );
};
