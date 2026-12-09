// LightningShort: "The Man Lightning Couldn't Finish" — 50 s (1,500 f @ 30 fps, 720x1280) Three.js + Remotion short.
// 2D outlined characters (Roy, two coworkers, a trout-thief bear) inside detailed PBR storm worlds with HDR lightning,
// Thin-Lens Bokeh DOF + Selective Bloom + ACES Filmic, 22 fast cuts and 1–2 word captions.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { CharacterRig2D } from "../../characters/CharacterRig2D";
import { BearCard2D } from "../../characters/BearCard2D";
import { evaluateMicroAnim } from "../../characters/poseSolver";
import { LightShading2D } from "../../characters/types";
import { PopCaptions } from "../../overlays/OverlayLayer";
import { applyCameraState, DirectorShot, evaluateShotCamera } from "../cameraDirector";
import { createProceduralEnvMap } from "../pbrTextures";
import { CinematicPostFX } from "../postfx";
import { buildInterior } from "./InteriorEnv";
import { LIGHTNING_WORDS } from "./lightningWords";
import {
  FLASH_FRAMES,
  FPS,
  HEIGHT,
  LIGHTNING_SHOTS,
  LightningScene,
  royFX,
  royStage,
  sceneFlash,
  stageExpression,
  STRIKES,
  TOTAL_FRAMES,
  WIDTH,
} from "./lightningStory";
import { buildStormCloud, LightningStrike, RainField } from "./stormFX";
import { buildStormWorld } from "./StormWorldEnv";

export const LIGHTNING_FRAMES = TOTAL_FRAMES;

function findShot(frame: number): DirectorShot {
  return LIGHTNING_SHOTS.find((s) => frame >= s.a && frame < s.b) ?? LIGHTNING_SHOTS[LIGHTNING_SHOTS.length - 1];
}

const ROY_LOOK = {
  id: "roy",
  outfit: "sheriff_uniform" as const,
  outfitColor: "#9c9677",
  outfitSecondary: "#3c5034",
  outfitAccent: "#d8b24a",
  hat: "campaign_hat" as const,
  hatColor: "#a8834f",
  heightMeters: 1.8,
};

const LIGHTS: Record<LightningScene, LightShading2D> = {
  ridge: { lightAngleDeg: -130, litColor: "#dfe8f5", shadowColor: "#2a3446", headShadeStrength: 0.24, torsoShadeStrength: 0.42, rimColor: "#b9ccff", rimStrength: 0.4, ambientTint: "#2b3648", ambientBlend: 0.06 },
  road: { lightAngleDeg: -120, litColor: "#c7d6f2", shadowColor: "#151d2e", headShadeStrength: 0.28, torsoShadeStrength: 0.5, rimColor: "#ffcf8a", rimStrength: 0.45, ambientTint: "#1a2438", ambientBlend: 0.1 },
  yard: { lightAngleDeg: -40, litColor: "#ffd9a8", shadowColor: "#1a2236", headShadeStrength: 0.28, torsoShadeStrength: 0.48, rimColor: "#ffb766", rimStrength: 0.55, ambientTint: "#1e2840", ambientBlend: 0.09 },
  river: { lightAngleDeg: -135, litColor: "#e2ebf2", shadowColor: "#24343a", headShadeStrength: 0.22, torsoShadeStrength: 0.4, rimColor: "#b8d0e0", rimStrength: 0.35, ambientTint: "#2a3a40", ambientBlend: 0.05 },
  station: { lightAngleDeg: -70, litColor: "#ffe2b0", shadowColor: "#3a2414", headShadeStrength: 0.24, torsoShadeStrength: 0.42, rimColor: "#9fb6e0", rimStrength: 0.4, ambientTint: "#40281a", ambientBlend: 0.05 },
  museum: { lightAngleDeg: -90, litColor: "#fff1d6", shadowColor: "#1c2630", headShadeStrength: 0.22, torsoShadeStrength: 0.4, ambientTint: "#1c2630", ambientBlend: 0.05 },
};

const ENV_PRESET: Record<LightningScene, "storm_night" | "storm_day" | "warm_interior"> = {
  ridge: "storm_day",
  road: "storm_night",
  yard: "storm_night",
  river: "storm_day",
  station: "warm_interior",
  museum: "warm_interior",
};

const BG: Record<LightningScene, [string, string, number, number]> = {
  ridge: ["#3a4452", "#56606c", 14, 70],
  road: ["#0c121c", "#1a2232", 9, 55],
  yard: ["#0e1420", "#1c2434", 10, 55],
  river: ["#3c4650", "#5a646e", 12, 65],
  station: ["#1a120c", "#1a120c", 30, 60],
  museum: ["#0c1218", "#0c1218", 30, 60],
};

const SceneAct: React.FC<{ scene: LightningScene; shot: DirectorShot; frame: number }> = ({ scene, shot, frame }) => {
  const { camera, scene: s3, gl } = useThree();

  const bundle = useMemo(() => {
    const root = new THREE.Group();
    const outdoor = scene !== "station" && scene !== "museum";
    const world = outdoor ? buildStormWorld(scene as "ridge" | "road" | "yard" | "river") : null;
    const interior = !outdoor ? buildInterior(scene as "station" | "museum") : null;
    root.add((world ?? interior)!.group);
    const keyLightPos = (world ?? interior)!.keyLightPos;

    const roy = new CharacterRig2D(ROY_LOOK);
    root.add(roy.group);
    const fireLight = new THREE.PointLight("#ff8a3a", 0, 4, 1.6);
    root.add(fireLight);

    const strikes = STRIKES.filter((st) => st.scene === scene && !st.windowOnly).map(
      (st) => new LightningStrike(st.seed, st.from, st.to, [st.frame])
    );
    strikes.forEach((st) => root.add(st.group));

    const cloud = scene === "road" || scene === "ridge" ? buildStormCloud(scene === "road" ? 7 : 9, 0.9) : null;
    if (cloud) root.add(cloud.group);

    const rain = outdoor ? new RainField(scene.length * 31, scene === "road" || scene === "yard" ? 1800 : 1100, [18, 9, 14], [0, 0, 1]) : null;
    if (rain) root.add(rain.mesh);

    let coworkers: CharacterRig2D[] = [];
    if (scene === "station") {
      coworkers = [
        new CharacterRig2D({ id: "cw1", outfit: "collared_shirt", outfitColor: "#7d8a6a", outfitSecondary: "#3c4a30", outfitAccent: "#d8b24a", hair: "parted", hairColor: "#5a3a22", heightMeters: 1.74 }).setPosition(-1.1, 0, -2.05),
        new CharacterRig2D({ id: "cw2", outfit: "mechanic_jacket", outfitColor: "#4f6a7a", outfitSecondary: "#e8eef2", outfitAccent: "#d8b24a", hair: "bun", hairColor: "#2c221d", eyewear: "round_glasses", heightMeters: 1.66 }).setPosition(1.2, 0, -2.0),
      ];
      coworkers.forEach((c) => root.add(c.group));
    }

    let bear: BearCard2D | null = null;
    if (scene === "river") {
      bear = new BearCard2D(1.7).setPosition(0.55, 0, 0.1);
      root.add(bear.group);
    }

    return { root, world, interior, keyLightPos, roy, fireLight, strikes, cloud, rain, coworkers, bear };
  }, [scene]);

  // Environment, background & fog are applied synchronously (not in an effect) so the very first frame a
  // fresh render tab captures is already lit — effects run after the frame and caused dark/glitched first frames.
  const envMap = useMemo(() => createProceduralEnvMap(gl, ENV_PRESET[scene]), [gl, scene]);
  if (s3.environment !== envMap) {
    s3.environment = envMap;
    const [bg, fogC, near, far] = BG[scene];
    s3.background = new THREE.Color(bg);
    s3.fog = new THREE.Fog(fogC, near, far);
  }

  useEffect(() => {
    return () => {
      envMap.dispose();
      bundle.world?.dispose();
      bundle.interior?.dispose();
      bundle.roy.dispose();
      bundle.strikes.forEach((st) => st.dispose());
      bundle.cloud?.dispose();
      bundle.rain?.dispose();
      bundle.coworkers.forEach((c) => c.dispose());
      bundle.bear?.dispose();
    };
  }, [envMap, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  // Lightning flash drives sky, key/hemi boosts & window panes
  bundle.strikes.forEach((st) => st.update(frame));
  const flash = sceneFlash(scene, frame);
  if (bundle.world) {
    bundle.world.skyFlash.value = flash * 1.15;
    bundle.world.key.intensity = (scene === "road" || scene === "yard" ? 2.6 : 2.4) + flash * 5;
    bundle.world.hemi.intensity = (scene === "road" || scene === "yard" ? 1.6 : 1.3) + flash * 2.2;
  }
  if (bundle.interior) bundle.interior.windowFlash.value = flash;
  bundle.rain?.update(frame);

  // Storm cloud that "follows" Roy
  if (bundle.cloud) {
    let visible = false;
    if (scene === "road" && shot.id >= 12) {
      visible = true;
      const u = Math.min(1, Math.max(0, (frame - 748) / 80));
      bundle.cloud.group.position.set(9 - 8.7 * u, 6.9, 0.6);
    } else if (scene === "ridge" && (shot.id === 15 || shot.id === 16)) {
      visible = true;
      const st = royStage(shot.id, frame);
      bundle.cloud.group.position.set(st.pos[0] + 0.8, 4.9, -0.6);
    }
    bundle.cloud.group.visible = visible;
    bundle.cloud.inner.intensity = visible ? 4 + flash * 40 + ((frame * 13) % 29 < 2 ? 18 : 0) : 0;
  }

  // Roy
  const stage = royStage(shot.id, frame);
  const fx = royFX(frame);
  bundle.roy.group.visible = !stage.hidden;
  bundle.roy.setPosition(stage.pos[0], stage.pos[1], stage.pos[2]);
  const anim = evaluateMicroAnim(frame, FPS, {
    seed: 17,
    beats: FLASH_FRAMES.map((f, i) => ({ frame: f, headTiltDeg: i % 2 ? 14 : -15, torsoLeanDeg: i % 2 ? -6 : 7 })),
    baseHeadTiltDeg: 4,
    baseTorsoLeanDeg: 2,
  });
  bundle.roy.update(
    cam,
    {
      pose: stage.pose,
      upperPose: stage.upperPose,
      heldProp: stage.held ?? "none",
      expression: stageExpression(stage, frame),
      phoneme: "rest",
      facing: stage.facing,
      lookX: stage.lookX ?? 0,
      gestureSide: stage.gestureSide,
      headTiltDeg: anim.headTiltDeg,
      torsoLeanDeg: stage.walk ? -8 : anim.torsoLeanDeg,
      breathOffset: anim.breathOffset,
      browBounce: anim.browBounce,
      blink: anim.blink,
      walkPhase: stage.walk ? (frame * 0.075) % 1 : 0,
      anchorMode: stage.seat ? "seat" : "feet",
      light: LIGHTS[scene],
      fx,
    },
    bundle.keyLightPos
  );
  bundle.fireLight.position.set(stage.pos[0], stage.pos[1] + (stage.seat ? 1.1 : 2.1), stage.pos[2] + 0.3);
  bundle.fireLight.intensity = stage.hidden ? 0 : (fx.hairFire ?? 0) * (5 + Math.sin(frame * 0.9) * 1.2);

  // Coworkers pressed against the walls, keeping their distance
  bundle.coworkers.forEach((c, i) => {
    c.group.visible = shot.id === 19;
    const a = evaluateMicroAnim(frame, FPS, { seed: 40 + i * 13, baseHeadTiltDeg: i ? 10 : -10, baseTorsoLeanDeg: i ? 6 : -6 });
    c.update(
      cam,
      {
        pose: i === 0 ? "two_hand_hold_prop" : "hand_on_hip",
        heldProp: i === 0 ? "coffee_cup" : "clipboard",
        expression: "worried_grimace",
        facing: i === 0 ? 1 : -1,
        lookX: i === 0 ? 0.7 : -0.7,
        gestureSide: 1,
        headTiltDeg: a.headTiltDeg,
        torsoLeanDeg: a.torsoLeanDeg,
        breathOffset: a.breathOffset,
        blink: a.blink,
        light: LIGHTS.station,
      },
      bundle.keyLightPos
    );
  });

  if (bundle.bear) {
    bundle.bear.group.visible = shot.id === 18;
    bundle.bear.update(cam, frame, -1, frame > 1160, bundle.keyLightPos);
  }

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={0.85 + flash * 0.6}
        bloomThreshold={1.16}
        bloomRadius={0.72}
        vignetteDarkness={0.38}
      />
    </>
  );
};

export const LightningShort: React.FC = () => {
  const frame = useCurrentFrame();
  const shot = findShot(frame);
  const scene = shot.scene as LightningScene;

  let flashOpacity = 0;
  for (const ff of FLASH_FRAMES) {
    if (frame >= ff && frame < ff + 4) flashOpacity = [0.75, 0.25, 0.55, 0.15][frame - ff];
  }

  return (
    <AbsoluteFill style={{ background: "#0b0e16" }}>
      <ThreeCanvas
        width={WIDTH}
        height={HEIGHT}
        shadows="percentage"
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 40, near: 0.12, far: 200 }}
      >
        <SceneAct key={scene} scene={scene} shot={shot} frame={frame} />
      </ThreeCanvas>
      {flashOpacity > 0 && <AbsoluteFill style={{ background: "#eef3ff", opacity: flashOpacity }} />}
      <PopCaptions words={LIGHTNING_WORDS} bottomPct={17.0} />
    </AbsoluteFill>
  );
};
