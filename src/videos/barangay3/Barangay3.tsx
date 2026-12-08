// Barangay3Short — "Ang Barangay na Nakalimot, Bahagi 3: Ang Mga Taong Nasa Larawan"
// 720x1280, 1,560 frames @ 30 fps. 2D outlined character cards inside a PBR-lit 3D barangay hall (no world ink),
// thin-lens bokeh DOF + selective HDR bloom + ACES filmic (src/scenes/postfx.tsx), 1–2 word captions.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { CharacterRig2D } from "../../characters/CharacterRig2D";
import { evaluateMicroAnim } from "../../characters/poseSolver";
import { LightShading2D } from "../../characters/types";
import { PopCaptions } from "../../overlays/OverlayLayer";
import { applyCameraState, evaluateShotCamera } from "../../scenes/cameraDirector";
import { createProceduralEnvMap } from "../../scenes/pbrTextures";
import { CinematicPostFX } from "../../scenes/postfx";
import { buildHallWorld } from "./hallWorld";
import {
  blocking,
  CharCue,
  classFlip,
  doorOpen,
  findShot,
  FLASH_FRAMES,
  FPS,
  HEIGHT,
  lightsLevel,
  spiralProgress,
  thirteenVisible,
  TOTAL_FRAMES,
  wetFlip,
  WIDTH,
} from "./story";
import { WORDS } from "./words";

export const BARANGAY3_FRAMES = TOTAL_FRAMES;

const INTERIOR_LIGHT: LightShading2D = {
  lightAngleDeg: -105,
  litColor: "#f1f6ff",
  shadowColor: "#2a3450",
  headShadeStrength: 0.24,
  torsoShadeStrength: 0.42,
  rimColor: "#9fc0ff",
  rimStrength: 0.12,
  ambientTint: "#1a2440",
  ambientBlend: 0.05,
};
const STREET_LIGHT: LightShading2D = {
  lightAngleDeg: -60,
  litColor: "#ffd9a8",
  shadowColor: "#1b2140",
  headShadeStrength: 0.3,
  torsoShadeStrength: 0.5,
  rimColor: "#ffae5c",
  rimStrength: 0.55,
  ambientTint: "#20284a",
  ambientBlend: 0.12,
};
const DARK_LIGHT: LightShading2D = {
  lightAngleDeg: -150,
  litColor: "#9fb6ff",
  shadowColor: "#070b18",
  headShadeStrength: 0.42,
  torsoShadeStrength: 0.62,
  rimColor: "#7fa0ff",
  rimStrength: 0.6,
  ambientTint: "#0a1230",
  ambientBlend: 0.22,
};

const World: React.FC<{ frame: number }> = ({ frame }) => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const world = buildHallWorld();
    const frank = new CharacterRig2D({
      id: "frank",
      outfit: "collared_shirt",
      outfitColor: "#8e9aa6",
      outfitSecondary: "#4c5662",
      outfitAccent: "#d8d2c4",
      hair: "swept_tuft",
      hairColor: "#1d1a1c",
      heightMeters: 1.66,
    });
    const mela = new CharacterRig2D({
      id: "mela",
      outfit: "collared_shirt",
      outfitColor: "#eeece6",
      outfitSecondary: "#23305a",
      outfitAccent: "#23305a",
      hair: "long_bangs",
      hairColor: "#18141a",
      heightMeters: 1.58,
    });
    const tanod = new CharacterRig2D({
      id: "tanod",
      outfit: "sheriff_uniform",
      outfitColor: "#3d4f6e",
      outfitSecondary: "#232c3e",
      outfitAccent: "#d9c27a",
      hat: "captain_cap",
      hatColor: "#2c3850",
      facialHair: "mustache_bushy",
      facialHairColor: "#cfcac0",
      headColor: "#e9e6de",
      heightMeters: 1.64,
    });
    const root = new THREE.Group();
    root.add(world.group, frank.group, mela.group, tanod.group);
    return { world, frank, mela, tanod, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "garage_night");
    scene.environment = envMap;
    scene.environmentIntensity = 0.35;
    scene.background = new THREE.Color("#05070d");
    scene.fog = new THREE.Fog("#0b1120", 12, 55);
    return () => {
      envMap.dispose();
      bundle.world.dispose();
      bundle.frank.dispose();
      bundle.mela.dispose();
      bundle.tanod.dispose();
    };
  }, [gl, scene, bundle]);

  const shot = findShot(frame);
  const cam = camera as THREE.PerspectiveCamera;
  cam.near = shot.scene === "insert" ? 0.02 : 0.08;
  cam.far = 160;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  const W = bundle.world;
  const lv = lightsLevel(frame);
  const exterior = shot.scene === "street";

  // ---- lights
  W.interiorKey.intensity = 2.3 * lv;
  W.interiorKey.castShadow = !exterior && lv > 0.5;
  W.interiorFill.intensity = 9 * lv;
  W.tubeMat.emissiveIntensity = 3.2 * lv;
  W.hemi.intensity = 0.3 + 0.25 * lv;
  W.warmLight.intensity = 2.2 * lv;
  W.moonSpot.intensity = 90 * (1 - lv) + 8;
  W.lampSpot.castShadow = exterior || shot.id === 14;

  // ---- props
  W.setClassPhoto({ thirteen: thirteenVisible(frame), spiral: spiralProgress(frame) });
  W.classPhoto.setFlip(classFlip(frame));
  W.classPhoto.group.visible = frame >= 370 && frame < 1460;
  W.wetPhoto.setFlip(wetFlip(frame));
  W.wetPhoto.group.visible = frame >= 870;
  W.childPhoto.group.visible = frame >= 200;
  W.wellPhoto.group.visible = frame >= 1460;
  W.tableBox.visible = frame >= 370;
  W.cabinetBox.visible = frame < 370;
  for (const e of W.extras) e.visible = frame >= 370;
  W.cabinetDoor.rotation.y = frame >= 304 ? 1.75 : 0;
  W.doorPivot.rotation.y = -1.35 * doorOpen(frame);
  const glowOn = frame >= 1224 && frame < 1460 ? Math.min(1, (frame - 1226) / 30) * (1 - lv) : 0;
  (W.spiralGlow.material as THREE.MeshBasicMaterial).opacity = glowOn * (0.75 + 0.25 * Math.sin(frame * 0.35));
  W.spiralGlow.visible = glowOn > 0.01;

  // ---- characters
  const cues = blocking(shot.id, frame);
  const baseLight = exterior ? STREET_LIGHT : lv < 0.5 ? DARK_LIGHT : INTERIOR_LIGHT;
  const brightness = exterior ? 0.86 : 0.62 + 0.38 * lv;
  const tint: [number, number, number] = lv < 0.5 && !exterior ? [0.7, 0.82, 1.15] : exterior ? [1.0, 0.92, 0.82] : [1, 1, 1];

  const drive = (rig: CharacterRig2D, cue: CharCue, seed: number, speaker: string) => {
    rig.group.visible = cue.visible;
    if (!cue.visible) return;
    rig.setPosition(cue.pos[0], cue.pos[1], cue.pos[2]);
    rig.setBrightness(brightness, tint);
    const anim = evaluateMicroAnim(frame, FPS, {
      seed,
      speakerId: speaker,
      words: cue.lipSync ? WORDS : undefined,
      baseHeadTiltDeg: cue.facing * -4,
      baseTorsoLeanDeg: cue.facing * 2,
    });
    // the frozen-mouth beat: no breathing sway, no blinks
    const frozen = shot.id === 20 || shot.id === 21;
    const waving = speaker === "tanod" && cue.pose === "point_or_present";
    rig.update(
      cam,
      {
        pose: cue.pose,
        heldProp: cue.held ?? "none",
        expression: cue.expr,
        phoneme: cue.lipSync ? anim.phoneme : "rest",
        facing: cue.facing,
        lookX: cue.lookX ?? 0,
        gestureSide: cue.gestureSide,
        headTiltDeg: frozen && speaker === "frank" ? 0 : anim.headTiltDeg,
        torsoLeanDeg: waving ? Math.sin(frame * 0.55) * 5 : frozen && speaker === "frank" ? 0 : anim.torsoLeanDeg,
        breathOffset: frozen && speaker === "frank" ? 0 : anim.breathOffset,
        browBounce: anim.browBounce,
        blink: frozen && speaker === "frank" ? false : anim.blink,
        light: baseLight,
      },
      exterior ? W.lampLightPos : W.keyLightPos
    );
  };
  drive(bundle.frank, cues.frank, 11, "frank");
  drive(bundle.mela, cues.mela, 23, "mela");
  drive(bundle.tanod, cues.tanod, 41, "tanod");

  const dark = lv < 0.5 && !exterior;
  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={dark ? 1.1 : 0.8}
        bloomThreshold={1.16}
        bloomRadius={0.7}
        vignetteDarkness={dark ? 0.62 : 0.46}
      />
    </>
  );
};

export const Barangay3Short: React.FC = () => {
  const frame = useCurrentFrame();
  let flashOpacity = 0;
  for (const ff of FLASH_FRAMES) {
    if (frame >= ff && frame < ff + 4) flashOpacity = [0.7, 0.45, 0.22, 0.08][frame - ff];
  }
  return (
    <AbsoluteFill style={{ background: "#05070d" }}>
      <ThreeCanvas
        width={WIDTH}
        height={HEIGHT}
        shadows="percentage"
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 38, near: 0.05, far: 160 }}
      >
        <World frame={frame} />
      </ThreeCanvas>
      {flashOpacity > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flashOpacity }} />}
      <PopCaptions words={WORDS} bottomPct={17.0} />
    </AbsoluteFill>
  );
};
