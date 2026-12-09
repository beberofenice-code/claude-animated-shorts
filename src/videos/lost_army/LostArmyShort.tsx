// "The Army That Vanished in the Desert": 50 s, 720x1280, 30 fps. 2D outlined cards in PBR 3D deserts.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { PopCaptions } from "../../overlays/OverlayLayer";
import { applyCameraState, evaluateShotCamera } from "../../scenes/cameraDirector";
import { createDesertEnvMap } from "../../scenes/pbrTextures";
import { CinematicPostFX } from "../../scenes/postfx";
import { buildScene } from "./acts";
import { FLASH_FRAMES, FPS, HEIGHT, SHOTS, StoryShot, TOTAL_FRAMES, WIDTH, WORDS } from "./story";

export const LOST_ARMY_FRAMES = TOTAL_FRAMES;

function findShot(frame: number): StoryShot {
  return SHOTS.find((s) => frame >= s.a && frame < s.b) ?? SHOTS[SHOTS.length - 1];
}

const Act: React.FC<{ sceneKey: string; shot: StoryShot; frame: number }> = ({ sceneKey, shot, frame }) => {
  const { camera, scene, gl } = useThree();
  const rt = useMemo(() => buildScene(sceneKey, shot), [sceneKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // Environment, background and fog are created with the scene and applied during render (not in an effect),
  // so the very first frame drawn after a cut already has them. An effect runs too late for frame-accurate renders.
  const env = useMemo(() => {
    const p = rt.world.preset;
    return {
      map: createDesertEnvMap(gl, p.envTop, p.envHorizon, p.envGround, p.sunDisc),
      background: new THREE.Color(p.skyHorizon),
      fog: new THREE.Fog(rt.world.fogColor.clone(), rt.world.fogNear, rt.world.fogFar),
    };
  }, [gl, rt]);
  if (scene.environment !== env.map) scene.environment = env.map;
  if (scene.background !== env.background) scene.background = env.background;
  if (scene.fog !== env.fog) scene.fog = env.fog;

  useEffect(() => {
    return () => {
      env.map.dispose();
      rt.dispose();
    };
  }, [env, rt]);

  const cam = camera as THREE.PerspectiveCamera;
  const ev = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, ev);
  rt.update(frame, shot, cam);
  if (scene.fog instanceof THREE.Fog) {
    scene.fog.color.copy(rt.world.fogColor);
    scene.fog.near = rt.world.fogNear;
    scene.fog.far = rt.world.fogFar;
  }

  return (
    <>
      <primitive object={rt.root} dispose={null} />
      <CinematicPostFX
        focusDistance={ev.focusDistance}
        bokehStrength={ev.bokehStrength}
        bloomIntensity={shot.light === "bluehour" || shot.light === "golden" ? 0.85 : 0.6}
        bloomThreshold={1.16}
        bloomRadius={0.7}
        vignetteDarkness={0.3}
      />
    </>
  );
};

export const LostArmyShort: React.FC<{ withAudio?: boolean }> = ({ withAudio }) => {
  const frame = useCurrentFrame();
  const shot = findShot(frame);

  let flash = 0;
  for (const ff of FLASH_FRAMES) {
    if (frame >= ff && frame < ff + 4) flash = [0.85, 0.6, 0.32, 0.12][frame - ff];
  }

  return (
    <AbsoluteFill style={{ background: "#0b0e16" }}>
      <ThreeCanvas
        width={WIDTH}
        height={HEIGHT}
        shadows="percentage"
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 38, near: 0.1, far: 900 }}
      >
        <Act key={shot.scene} sceneKey={shot.scene} shot={shot} frame={frame} />
      </ThreeCanvas>
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
      <PopCaptions words={WORDS} bottomPct={17.0} />
      {withAudio ? <Audio src={staticFile("lost_army_mix.wav")} /> : null}
    </AbsoluteFill>
  );
};
