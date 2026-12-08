// VerificationShowcase: renders the 3 canonical 720x1280 look-verification stills into test_renders/:
//   Frame 0 -> v2_garage_two_shot.jpg
//   Frame 1 -> v2_sitting_coffee_room.jpg
//   Frame 2 -> v2_dusk_foreground_trio.jpg
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { CharacterRig2D } from "../characters/CharacterRig2D";
import { PopCaptions } from "../overlays/OverlayLayer";
import { createProceduralEnvMap } from "./pbrTextures";
import { CinematicPostFX } from "./postfx";
import { buildGarageEnvironment } from "./environments/GarageEnv";
import { buildMoodyRoomEnvironment, ROOM_BED_SEAT_Y } from "./environments/MoodyRoomEnv";
import { buildDuskGoldMineEnvironment } from "./environments/DuskGoldMineEnv";

export const VERIFICATION_FRAMES = 3;

const GarageStillScene: React.FC = () => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildGarageEnvironment();

    // Left character: Sheriff / Ranger with campaign hat, sheriff uniform, hand on hip + clipboard
    const sheriff = new CharacterRig2D({
      id: "sheriff",
      outfit: "sheriff_uniform",
      outfitColor: "#c5a474",
      outfitSecondary: "#3d342a",
      outfitAccent: "#ecc048",
      hat: "campaign_hat",
      hatColor: "#b89564",
      facialHair: "mustache_chevron",
      facialHairColor: "#3d281c",
      heightMeters: 1.8,
    });
    sheriff.setPosition(-0.56, 0, 0.38);

    // Right character: Mechanic buddy with forehead sunglasses, dark hair dome, mechanic jacket, gesturing
    const mechanic = new CharacterRig2D({
      id: "mechanic",
      outfit: "mechanic_jacket",
      outfitColor: "#246e78",
      outfitSecondary: "#e8eef2",
      outfitAccent: "#e45538",
      hair: "dome_short",
      hairColor: "#2c221d",
      eyewear: "forehead_sunglasses",
      sunglassTint: "#162538",
      heightMeters: 1.74,
    });
    mechanic.setPosition(0.56, 0, 0.52);

    const root = new THREE.Group();
    root.add(env.group, sheriff.group, mechanic.group);
    return { env, sheriff, mechanic, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "garage_night");
    scene.environment = envMap;
    scene.background = new THREE.Color("#0c1018");
    scene.fog = new THREE.Fog("#0f1522", 8.5, 24);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.sheriff.dispose();
      bundle.mechanic.dispose();
    };
  }, [gl, scene, bundle]);

  // Low Dutch angle (~3.8 deg) framing BOTH complete characters (hats to L-bend feet + cast 3D floor shadows)
  // against the glossy red car, red tool chest, and blooming hexagonal ceiling LED grid!
  const cam = camera as THREE.PerspectiveCamera;
  cam.fov = 41;
  cam.position.set(0.04, 1.16, 4.92);
  cam.up.set(0, 1, 0);
  cam.lookAt(0.02, 1.12, -0.35);
  cam.rotateZ(THREE.MathUtils.degToRad(3.6));
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  const garageLight = {
    lightAngleDeg: -125, // Key light from upper-left + hex LEDs overhead
    litColor: "#e6f5ff",
    shadowColor: "#1b243b",
    headShadeStrength: 0.22,
    torsoShadeStrength: 0.38,
    rimColor: "#ffaa4c",
    rimStrength: 0.36,
    ambientTint: "#1c2842",
    ambientBlend: 0.04,
  };

  bundle.sheriff.update(
    cam,
    {
      pose: "hand_on_hip",
      heldProp: "clipboard",
      expression: "deadpan_half_lid",
      phoneme: "rest",
      facing: 1,
      lookX: 0.45,
      gestureSide: -1,
      headTiltDeg: -6,
      torsoLeanDeg: 3,
      light: garageLight,
    },
    bundle.env.keyLightPos
  );

  bundle.mechanic.update(
    cam,
    {
      pose: "point_or_present",
      heldProp: "wrench",
      expression: "starry_excited_grin",
      phoneme: "A",
      facing: -1,
      lookX: -0.35,
      gestureSide: -1,
      headTiltDeg: 10,
      torsoLeanDeg: -5,
      browBounce: 0.4,
      light: { ...garageLight, lightAngleDeg: -60, rimColor: "#cdeaff", rimStrength: 0.3 },
    },
    bundle.env.keyLightPos
  );

  const focusDist = cam.position.distanceTo(new THREE.Vector3(0.0, 1.12, 0.45));

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={focusDist}
        bokehStrength={12.0}
        bloomIntensity={0.78}
        bloomThreshold={1.16}
        bloomRadius={0.7}
        vignetteDarkness={0.32}
      />
    </>
  );
};

const SittingCoffeeRoomScene: React.FC = () => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildMoodyRoomEnvironment();

    // Character sitting cleanly ON the front mattress edge (z = 0.28 > bed front edge z = 0.16!)
    // so his Z-folded bent knees, dangling shins & L-bend feet are 100% unobstructed and crisp!
    const sitter = new CharacterRig2D({
      id: "coffee_sitter",
      outfit: "collared_shirt",
      outfitColor: "#467594",
      outfitSecondary: "#243b4d",
      outfitAccent: "#e4be6e",
      hair: "swept_tuft",
      hairColor: "#7c3f22",
      heightMeters: 1.72,
    });
    sitter.setPosition(-0.02, ROOM_BED_SEAT_Y + 0.03, 0.28);

    const root = new THREE.Group();
    root.add(env.group, sitter.group);
    return { env, sitter, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "moody_blue_room");
    scene.environment = envMap;
    scene.background = new THREE.Color("#102140");
    scene.fog = new THREE.Fog("#162c54", 6.5, 18);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.sitter.dispose();
    };
  }, [gl, scene, bundle]);

  // Frame slightly wider & angled from right-front so glowing left window edge + golden sunbeam,
  // moody blue room, bedside lamp, 3D bed, AND full seated character + Z-folded knees + coffee cup shine!
  const cam = camera as THREE.PerspectiveCamera;
  cam.fov = 41;
  cam.position.set(1.02, 1.24, 3.68);
  cam.up.set(0, 1, 0);
  cam.lookAt(-0.18, 0.94, -0.05);
  cam.rotateZ(THREE.MathUtils.degToRad(-2.2));
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  // Warm golden window beam hits from upper-left (-148 deg), shadow side falls into moody deep blue!
  bundle.sitter.update(
    cam,
    {
      pose: "sitting_bent_knees",
      upperPose: "two_hand_hold_prop",
      heldProp: "coffee_cup",
      expression: "deadpan_half_lid",
      phoneme: "rest",
      facing: 1,
      lookX: 0.25,
      lookY: 0.08,
      headTiltDeg: 8,
      torsoLeanDeg: 5,
      anchorMode: "seat",
      light: {
        lightAngleDeg: -148,
        litColor: "#ffe5a8",
        shadowColor: "#1d3d7a",
        headShadeStrength: 0.34,
        torsoShadeStrength: 0.52,
        rimColor: "#ffcf6e",
        rimStrength: 0.85,
        ambientTint: "#1c3c7a",
        ambientBlend: 0.06,
      },
    },
    bundle.env.keyLightPos
  );

  const focusDist = cam.position.distanceTo(new THREE.Vector3(-0.02, 1.0, 0.28));

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={focusDist}
        bokehStrength={11.5}
        bloomIntensity={0.8}
        bloomThreshold={1.16}
        bloomRadius={0.72}
        vignetteDarkness={0.32}
      />
    </>
  );
};

const DuskForegroundTrioScene: React.FC = () => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildDuskGoldMineEnvironment();

    // All three expressive outlined characters framed cleanly inside 720x1280 with generous margins!
    const explorer = new CharacterRig2D({
      id: "explorer",
      outfit: "suit_waistcoat",
      outfitColor: "#2d3548",
      outfitSecondary: "#82552e",
      outfitAccent: "#f2c64b",
      hat: "top_hat",
      hatColor: "#22242e",
      heightMeters: 1.76,
    });
    explorer.setPosition(-0.88, 0, -0.22);

    const boss = new CharacterRig2D({
      id: "boss",
      outfit: "sheriff_uniform",
      outfitColor: "#b87a42",
      outfitSecondary: "#3c291e",
      outfitAccent: "#f5c84c",
      hat: "wide_brim_hat",
      hatColor: "#cca66c",
      facialHair: "mustache_handlebar",
      facialHairColor: "#3e2618",
      heightMeters: 1.82,
    });
    boss.setPosition(0.06, 0, -0.62);

    const sidekick = new CharacterRig2D({
      id: "sidekick",
      outfit: "patterned_robe",
      outfitColor: "#6e2e3d",
      outfitSecondary: "#402130",
      outfitAccent: "#e4b64c",
      hat: "conical_hat",
      hatColor: "#cfa864",
      heightMeters: 1.7,
    });
    sidekick.setPosition(0.92, 0, -0.18);

    const root = new THREE.Group();
    root.add(env.group, explorer.group, boss.group, sidekick.group);
    return { env, explorer, boss, sidekick, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "dusk_gold");
    scene.environment = envMap;
    scene.background = new THREE.Color("#2e1e48");
    scene.fog = new THREE.Fog("#bd7058", 16, 56);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.explorer.dispose();
      bundle.boss.dispose();
      bundle.sidekick.dispose();
    };
  }, [gl, scene, bundle]);

  // Wide enough to show ALL 3 expressive outlined characters completely + foreground glowing gold chest + dusk sky!
  const cam = camera as THREE.PerspectiveCamera;
  cam.fov = 42;
  cam.position.set(0.04, 1.18, 5.34);
  cam.up.set(0, 1, 0);
  cam.lookAt(0.02, 1.06, -0.55);
  cam.rotateZ(THREE.MathUtils.degToRad(-2.8));
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  const duskLight = {
    lightAngleDeg: -142, // Low golden sunset sun from upper-left-back, deep violet shadow crescent on right!
    litColor: "#ffd88c",
    shadowColor: "#462f6b",
    headShadeStrength: 0.28,
    torsoShadeStrength: 0.44,
    rimColor: "#ffae44",
    rimStrength: 0.7,
    ambientTint: "#6e4260",
    ambientBlend: 0.05,
  };

  bundle.explorer.update(
    cam,
    {
      pose: "point_or_present",
      heldProp: "gold_nugget",
      expression: "starry_excited_grin",
      phoneme: "rest",
      facing: 1,
      lookX: 0.25,
      lookY: 0.15,
      gestureSide: 1,
      headTiltDeg: 10,
      torsoLeanDeg: 5,
      browBounce: 0.35,
      light: duskLight,
    },
    bundle.env.keyLightPos
  );

  bundle.boss.update(
    cam,
    {
      pose: "hand_on_hip",
      expression: "happy_mustache_laugh",
      phoneme: "rest",
      facing: 0,
      gestureSide: 1,
      headTiltDeg: -7,
      torsoLeanDeg: -3,
      light: duskLight,
    },
    bundle.env.keyLightPos
  );

  bundle.sidekick.update(
    cam,
    {
      pose: "two_hand_hold_prop",
      heldProp: "lantern_mini",
      expression: "worried_grimace",
      phoneme: "rest",
      facing: -1,
      lookX: -0.45,
      headTiltDeg: -11,
      torsoLeanDeg: -5,
      light: duskLight,
    },
    bundle.env.keyLightPos
  );

  const focusDist = cam.position.distanceTo(new THREE.Vector3(0.05, 1.15, -0.35));

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={focusDist}
        bokehStrength={13.0}
        bloomIntensity={0.82}
        bloomThreshold={1.15}
        bloomRadius={0.72}
        vignetteDarkness={0.3}
      />
    </>
  );
};

const CAPTIONS = ["THAT CAR?", "LONG NIGHT.", "PURE GOLD."];

export const VerificationShowcase: React.FC = () => {
  const f = useCurrentFrame();
  const idx = Math.max(0, Math.min(2, f));

  return (
    <AbsoluteFill style={{ background: "#0b0e16" }}>
      <ThreeCanvas
        width={720}
        height={1280}
        shadows="percentage"
        gl={{
          antialias: false,
          stencil: false,
          powerPreference: "high-performance",
          // Keep the WebGL drawing buffer intact until Remotion screenshots the canvas (prevents torn/tiled frames)
          preserveDrawingBuffer: true,
          toneMappingExposure: 1.0,
        }}
        camera={{ fov: 41, near: 0.15, far: 160 }}
      >
        {idx === 0 && <GarageStillScene />}
        {idx === 1 && <SittingCoffeeRoomScene />}
        {idx === 2 && <DuskForegroundTrioScene />}
      </ThreeCanvas>
      <PopCaptions staticText={CAPTIONS[idx]} bottomPct={16.5} />
    </AbsoluteFill>
  );
};
