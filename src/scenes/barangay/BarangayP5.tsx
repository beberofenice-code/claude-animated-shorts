// "Ang Barangay na Nakalimot — Bahagi 5: Ang Unang Bumalik"
// 50 s / 1,500 frames @ 30 fps, 720x1280. High-DPI 2D outlined character rigs inside detailed PBR 3D worlds
// (bamboo forest + doorless house at dusk, then the chamber of carved names with the glowing mirror well)
// with Thin-Lens Bokeh DOF, selective HDR bloom, ACES Filmic, fast camera director cuts and 1–2 word captions.
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { CharacterRig2D } from "../../characters/CharacterRig2D";
import { evaluateMicroAnim, MicroAnimResult } from "../../characters/poseSolver";
import { CharacterAppearance, CharacterFrameState, DialogueBeat } from "../../characters/types";
import { PopCaptions } from "../../overlays/OverlayLayer";
import { DirectorShot } from "../cameraDirector";
import { buildForestHouseEnvironment, HOUSE_FRONT_Z } from "../environments/barangay/ForestHouseEnv";
import { buildWellRoomEnvironment, WellRoomParts, WELL_POS } from "../environments/barangay/WellRoomEnv";
import { createClassPhoto1974Texture } from "../environments/barangay/barangayTextures";
import {
  ActSpec,
  CROWD,
  FOREST_LIGHT,
  FRANK,
  lerp,
  makeBundle,
  MELA,
  SceneAct,
  stateFrom,
  WELL_LIGHT,
} from "./BarangayP4";
import { BARANGAY_P5_SHOTS, FPS, HEIGHT, TOTAL_FRAMES, WIDTH } from "./barangayP5Story";
import { BARANGAY_P5_WORDS } from "./barangayP5Words";

export const BARANGAY_P5_FRAMES = TOTAL_FRAMES;

// ---------------------------------------------------------------- cast
const FAKE_FRANK: CharacterAppearance = { ...FRANK, id: "fakefrank" };
const REAL_FRANK: CharacterAppearance = { ...FRANK, id: "frank", foreheadWound: true };
const JUNJUN: CharacterAppearance = { ...CROWD[0].app, id: "junjun" };
const OLD_TANOD: CharacterAppearance = {
  ...CROWD[1].app,
  id: "tanod",
  outfitColor: "#3c4a62",
  facialHair: "mustache_bushy",
  facialHairColor: "#c8c4bc",
  heightMeters: 1.64,
};
const DOPPEL: CharacterAppearance = { ...MELA, id: "doppel" };

function anim(frame: number, id: string, seed: number, beats: DialogueBeat[], tilt = 0, lean = 0): MicroAnimResult {
  return evaluateMicroAnim(frame, FPS, {
    seed,
    speakerId: id,
    words: BARANGAY_P5_WORDS,
    beats,
    baseHeadTiltDeg: tilt,
    baseTorsoLeanDeg: lean,
  });
}

const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const smooth = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

// ---------------------------------------------------------------- shared shaders
const QUAD_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;

/** Silhouette decal cut from a rig's live card texture: the shadow that points the wrong way. */
function makeWrongShadow(rig: CharacterRig2D): { mesh: THREE.Group; dispose: () => void } {
  const [w, h] = rig.cardSize;
  const geo = new THREE.PlaneGeometry(w, h);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    uniforms: { uMap: { value: rig.cardTexture }, uFeetV: { value: 0.1 } },
    vertexShader: QUAD_VERT,
    fragmentShader: `uniform sampler2D uMap; uniform float uFeetV; varying vec2 vUv;
      void main(){
        vec4 t = texture2D(uMap, vUv);
        float fade = 1.0 - smoothstep(uFeetV, 1.0, vUv.y) * 0.55;
        float a = smoothstep(0.3, 0.6, t.a) * 0.95 * fade * step(uFeetV - 0.01, vUv.y);
        gl_FragColor = vec4(0.015, 0.02, 0.03, a);
      }`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = 1;
  const g = new THREE.Group();
  g.add(m);
  g.userData = { mesh: m, mat, h };
  return {
    mesh: g,
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}

/** Pale concentric ripples spreading across the cement where the wall turns to cold water. */
function makeWallRipple(): { mesh: THREE.Mesh; dispose: () => void } {
  const geo = new THREE.PlaneGeometry(1.9, 2.3);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uAmp: { value: 0 } },
    vertexShader: QUAD_VERT,
    fragmentShader: `uniform float uT; uniform float uAmp; varying vec2 vUv;
      void main(){
        vec2 p = (vUv - vec2(0.5, 0.42)) * vec2(1.9, 2.3);
        float r = length(p);
        float rings = pow(sin(r * 22.0 - uT * 7.0) * 0.5 + 0.5, 6.0);
        float mask = smoothstep(1.0, 0.15, r);
        float core = smoothstep(0.55, 0.0, r) * 0.35;
        float a = (rings * 0.8 + core) * mask * uAmp;
        gl_FragColor = vec4(vec3(0.55, 1.0, 0.92) * a, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 3;
  return { mesh, dispose: () => (geo.dispose(), mat.dispose()) };
}

// ---------------------------------------------------------------- 1. FOREST (outside the doorless house)
const MELA_WALL = new THREE.Vector3(-0.45, 0, HOUSE_FRONT_Z + 0.32);
const FAKE_POS = new THREE.Vector3(-0.05, 0, 0.6);
const FOREST_WELL = new THREE.Vector3(-2.3, 0, 3.4);

const forestSpec: ActSpec = {
  envPreset: "dusk_gold",
  background: "#56645a",
  fog: ["#5a6a60", 5.5, 26],
  bloom: 0.85,
  vignette: 0.52,
  build: () => {
    const env = buildForestHouseEnvironment();
    const mela = new CharacterRig2D(MELA).setPosition(MELA_WALL.x, 0, MELA_WALL.z);
    const fake = new CharacterRig2D(FAKE_FRANK).setPosition(FAKE_POS.x, 0, FAKE_POS.z);
    fake.castsShadows = false;
    const shadow = makeWrongShadow(fake);
    shadow.mesh.position.set(FAKE_POS.x, 0.035, FAKE_POS.z);
    const dx = FOREST_WELL.x - FAKE_POS.x;
    const dz = FOREST_WELL.z - FAKE_POS.z;
    shadow.mesh.rotation.y = Math.atan2(-dx, -dz);
    const ripple = makeWallRipple();
    ripple.mesh.position.set(MELA_WALL.x, 1.05, HOUSE_FRONT_Z + 0.012);
    const b = makeBundle(env, { mela, fake }, { shadow: shadow.mesh, ripple: ripple.mesh });
    b.disposeExtras = () => {
      shadow.dispose();
      ripple.dispose();
    };
    return b;
  },
  onFrame: (frame, shot, cam, b) => {
    // ---- Mela pinned against the wall, then swallowed by it
    const mela = b.rigs.mela;
    const sinkT = smooth((frame - 302) / 28);
    mela.setPosition(MELA_WALL.x, -0.04 * sinkT, lerp(MELA_WALL.z, HOUSE_FRONT_Z - 0.75, sinkT));
    const m = anim(frame, "mela", 23, [
      { frame: 2, headTiltDeg: -10, torsoLeanDeg: -6, expression: "worried_grimace" },
      { frame: 150, headTiltDeg: 12, torsoLeanDeg: -8, expression: "worried_grimace" },
      { frame: 238, headTiltDeg: -16, torsoLeanDeg: -4, expression: "surprised_wide" },
      { frame: 296, headTiltDeg: 18, torsoLeanDeg: -16, expression: "surprised_wide" },
    ], 0, -6);
    mela.update(
      cam,
      stateFrom(m, FOREST_LIGHT, {
        pose: frame >= 290 ? "palm_raised" : "idle_relaxed",
        expression: m.expressionOverride ?? "worried_grimace",
        facing: 1,
        lookX: frame >= 237 && frame < 290 ? -0.5 : 0.45,
        lookY: frame >= 237 && frame < 290 ? 0.2 : 0,
        gestureSide: 1,
      }),
      b.env.keyLightPos
    );

    // ---- The copy: frozen face, only the mouth opens; never blinks
    const fake = b.rigs.fake;
    const f = anim(frame, "fakefrank", 61, [
      { frame: 40, headTiltDeg: 12, torsoLeanDeg: 2, expression: "creepy_wide_smile" },
      { frame: 200, headTiltDeg: 18, torsoLeanDeg: 4, expression: "creepy_wide_smile" },
    ]);
    fake.update(
      cam,
      stateFrom(f, { ...FOREST_LIGHT, ambientBlend: 0.12 }, {
        pose: "two_hand_hold_prop",
        heldProp: "wooden_box",
        expression: frame >= 300 ? "creepy_wide_smile" : "deadpan_half_lid",
        phoneme: f.phoneme,
        blink: false,
        browBounce: 0,
        facing: -1,
        lookX: -0.4,
        light: { ...FOREST_LIGHT, ambientBlend: 0.12 },
      }),
      b.env.keyLightPos
    );
    const sh = b.extras.shadow;
    const sm = sh.userData.mesh as THREE.Mesh;
    const smat = sh.userData.mat as THREE.ShaderMaterial;
    const feetV = fake.feetV;
    smat.uniforms.uFeetV.value = feetV;
    // Lay the card silhouette flat with the feet line at the anchor and stretch it toward the well
    const len = 1.75;
    sm.scale.set(1, len, 1);
    sm.position.set(0, 0, -((0.5 - feetV) * (sh.userData.h as number)) * len);

    // ---- The wall turning to water behind her
    const rip = b.extras.ripple as THREE.Mesh;
    const rm = rip.material as THREE.ShaderMaterial;
    rm.uniforms.uT.value = frame / FPS;
    const amp = frame < 237 ? 0 : frame < 262 ? 0.35 * smooth((frame - 237) / 6) : lerp(0.45, 1.0, (frame - 262) / 40);
    rm.uniforms.uAmp.value = frame > 330 ? amp * (1 - smooth((frame - 330) / 5)) : amp;
    rip.visible = amp > 0.001;
  },
};

// ---------------------------------------------------------------- 2. THE CHAMBER OF NAMES
const ROOM_HALF = 3.3;
const PHOTO_74_POS = new THREE.Vector3(1.2, 1.6, -ROOM_HALF + 0.02);

const CHAMBER_LIGHT = { ...WELL_LIGHT, ambientBlend: 0.16, headShadeStrength: 0.36 };

const chamberSpec: ActSpec = {
  envPreset: "garage_night",
  background: "#050808",
  fog: ["#0a1414", 4.5, 13],
  bloom: 1.05,
  vignette: 0.58,
  build: () => {
    const env = buildWellRoomEnvironment({ half: ROOM_HALF, height: 3.4, namesWall: true, mirror: true, tiledFloor: true });
    const tex = createClassPhoto1974Texture();
    const photo = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, 0.5),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, emissive: new THREE.Color("#ffffff"), emissiveMap: tex, emissiveIntensity: 0.35 })
    );
    photo.position.copy(PHOTO_74_POS);
    const photoLight = new THREE.SpotLight("#bdf2ec", 4, 3.5, 0.5, 0.7, 1.4);
    photoLight.position.set(1.2, 2.6, -2.2);
    photoLight.target = photo;
    const b = makeBundle(
      env,
      {
        mela: new CharacterRig2D(MELA).setPosition(0.6, 0, 0.75),
        junjun: new CharacterRig2D(JUNJUN).setPosition(0.28, 0, 0.95),
        frank: new CharacterRig2D(REAL_FRANK).setPosition(-1.5, 0, -1.3),
        tanod: new CharacterRig2D(OLD_TANOD).setPosition(-1.1, 0, 0.25),
        doppel: new CharacterRig2D(DOPPEL).setPosition(0.95, 0, -0.85),
      },
      { photo, photoLight }
    );
    b.disposeExtras = () => {
      tex.dispose();
      photo.geometry.dispose();
    };
    return b;
  },
  onFrame: (frame, shot, cam, b) => {
    const parts = (b.env as unknown as { parts: WellRoomParts }).parts;
    const L = CHAMBER_LIGHT;
    const fall = frame >= 1442 ? frame - 1442 : 0;
    const g = 9.8 / (FPS * FPS);

    // ---- Swirling mirror water: slow drift, then racing after the knocks
    if (parts.mirrorUniforms) {
      const fast = Math.max(0, frame - 1315);
      parts.mirrorUniforms.uAngle.value = frame * 0.012 + fast * fast * 0.0016;
      parts.mirrorUniforms.uTwist.value = 1.2 + Math.min(4, fast * 0.04);
      parts.mirrorUniforms.uGain.value = 1.6 + Math.min(0.6, fast * 0.006);
    }
    // ---- The floor gives way, slabs nearest the well first
    for (const t of parts.tiles) {
      const delay = t.dist * 5;
      const tt = fall - delay;
      if (tt > 0 && t.dist < 2.2) {
        t.mesh.position.y = t.base.y - 0.5 * g * 1.3 * tt * tt;
        t.mesh.rotation.x = tt * 0.02 * Math.sign(t.base.z - WELL_POS.z || 1);
      } else {
        t.mesh.position.y = t.base.y;
        t.mesh.rotation.x = 0;
      }
    }
    parts.well.position.y = fall > 0 ? -0.5 * g * 1.3 * fall * fall : 0;
    if (parts.voidDisc) parts.voidDisc.visible = frame >= 1436;
    const drop = (delay: number) => (fall > delay ? -0.5 * g * 1.2 * (fall - delay) ** 2 : 0);

    // ---- Mela
    const mela = b.rigs.mela;
    if (frame >= 1133) mela.setPosition(0.38, drop(4), 0.22);
    else mela.setPosition(0.6, 0, 0.75);
    const m = anim(frame, "mela", 31, [
      { frame: 336, headTiltDeg: -14, torsoLeanDeg: 8, expression: "surprised_wide" },
      { frame: 384, headTiltDeg: 10, torsoLeanDeg: 2, expression: "worried_grimace" },
      { frame: 503, headTiltDeg: -12, torsoLeanDeg: -4, expression: "surprised_wide" },
      { frame: 560, headTiltDeg: 8, torsoLeanDeg: 4, expression: "warm_smile" },
      { frame: 620, headTiltDeg: -8, torsoLeanDeg: 2, expression: "worried_grimace" },
      { frame: 729, headTiltDeg: 14, torsoLeanDeg: -6, expression: "surprised_wide" },
      { frame: 905, headTiltDeg: -12, torsoLeanDeg: -4, expression: "worried_grimace" },
      { frame: 968, headTiltDeg: 10, torsoLeanDeg: 6, expression: "worried_grimace" },
      { frame: 1140, headTiltDeg: -6, torsoLeanDeg: 12, expression: "worried_grimace" },
      { frame: 1260, headTiltDeg: 12, torsoLeanDeg: 4, expression: "warm_smile" },
      { frame: 1315, headTiltDeg: -16, torsoLeanDeg: -6, expression: "surprised_wide" },
    ]);
    let mPose: CharacterFrameState["pose"] = "idle_relaxed";
    let mFacing: -1 | 0 | 1 = -1;
    let mLookX = -0.3;
    let mLookY = 0;
    let palm = 0;
    let mGesture: -1 | 1 = -1;
    if (frame < 380) {
      mPose = "two_hand_hold_prop";
      mLookX = -0.5;
      mLookY = -0.5;
    } else if (frame < 502) {
      mLookX = Math.sin(frame / 22) * 0.6;
      mLookY = -0.3;
      mFacing = 0;
    } else if (frame < 723) {
      mLookX = -0.5;
    } else if (frame < 968) {
      mFacing = 1;
      mLookX = 0.45;
      mLookY = -0.1;
    } else if (frame < 1033) {
      mPose = "palm_raised";
      mGesture = 1;
      mFacing = 1;
      mLookX = 0.6;
      mLookY = 0.4;
      palm = 0.6 + 0.4 * smooth((frame - 975) / 30);
    } else if (frame < 1133) {
      mFacing = -1;
      mLookX = -0.5;
    } else {
      mFacing = -1;
      mLookX = -0.2;
      mLookY = -0.8;
      if (frame >= 1250 && frame < 1434) {
        mPose = "point_or_present";
        mGesture = -1;
      }
    }
    mela.update(
      cam,
      stateFrom(m, L, {
        pose: mPose,
        heldProp: "none",
        expression: frame >= 1434 ? "surprised_wide" : m.expressionOverride ?? "worried_grimace",
        facing: mFacing,
        lookX: mLookX,
        lookY: mLookY,
        gestureSide: mGesture,
        palmMark: palm,
      }),
      b.env.keyLightPos
    );

    // ---- Junjun (real, warm, panting)
    const jj = b.rigs.junjun;
    if (frame < 380) {
      const t = smooth((frame - 335) / 12);
      jj.setPosition(lerp(-0.1, 0.24, t), 0, lerp(1.2, 0.92, t));
    } else jj.setPosition(1.25, 0, 0.95);
    const j = anim(frame, "junjun", 5, [
      { frame: 335, headTiltDeg: 14, torsoLeanDeg: 10, expression: "worried_grimace" },
      { frame: 1320, headTiltDeg: -12, torsoLeanDeg: -4, expression: "surprised_wide" },
    ], 0, 4);
    jj.update(
      cam,
      stateFrom(j, L, {
        pose: frame < 380 ? "two_hand_hold_prop" : "idle_relaxed",
        heldProp: "none",
        expression: j.expressionOverride ?? "worried_grimace",
        facing: frame < 380 ? 1 : -1,
        lookX: frame < 380 ? 0.4 : -0.4,
        lookY: frame < 380 ? 0.5 : 0,
      }),
      b.env.keyLightPos
    );

    // ---- Real Frank: steps out of the shadow beside the well
    const fr = b.rigs.frank;
    fr.group.visible = frame >= 500;
    let frPose: CharacterFrameState["pose"] = "idle_relaxed";
    if (frame < 560) {
      const t = smooth((frame - 504) / 46);
      fr.setPosition(lerp(-1.5, -0.2, t), 0, lerp(-1.3, 0.72, t));
      frPose = t < 1 ? "walk_stride" : "two_hand_hold_prop";
    } else if (frame < 1133) {
      fr.setPosition(-0.2, 0, 0.72);
      frPose = frame < 618 ? "two_hand_hold_prop" : "idle_relaxed";
    } else {
      fr.setPosition(-0.36, drop(7), 0.26);
      frPose = frame >= 1250 && frame < 1434 ? "point_or_present" : "idle_relaxed";
    }
    const fa = anim(frame, "frank", 59, [
      { frame: 505, headTiltDeg: -10, torsoLeanDeg: 8, expression: "worried_grimace" },
      { frame: 560, headTiltDeg: 12, torsoLeanDeg: 6, expression: "worried_grimace" },
      { frame: 729, headTiltDeg: -14, torsoLeanDeg: -4, expression: "surprised_wide" },
      { frame: 1250, headTiltDeg: 10, torsoLeanDeg: 8, expression: "angry_furrow" },
      { frame: 1315, headTiltDeg: -12, torsoLeanDeg: -6, expression: "surprised_wide" },
    ]);
    fr.update(
      cam,
      stateFrom(fa, L, {
        pose: frPose,
        heldProp: "none",
        expression: frame >= 1434 ? "surprised_wide" : fa.expressionOverride ?? "worried_grimace",
        facing: 1,
        lookX: 0.5,
        lookY: frame >= 1133 && frame < 1250 ? -0.6 : 0,
        gestureSide: 1,
        walkPhase: frPose === "walk_stride" ? (frame / 14) % 1 : 0,
      }),
      b.env.keyLightPos
    );

    // ---- Old tanod with the faded logbook
    const td = b.rigs.tanod;
    td.group.visible = frame >= 600;
    const ta = anim(frame, "tanod", 71, [
      { frame: 618, headTiltDeg: 8, torsoLeanDeg: 6, expression: "deadpan_half_lid" },
      { frame: 1033, headTiltDeg: -10, torsoLeanDeg: 4, expression: "worried_grimace" },
    ], 3, 5);
    td.update(
      cam,
      stateFrom(ta, L, {
        pose: frame >= 1083 && frame < 1133 ? "point_or_present" : "two_hand_hold_prop",
        heldProp: frame >= 1083 && frame < 1133 ? "none" : "notebook",
        expression: ta.expressionOverride ?? "deadpan_half_lid",
        facing: 1,
        lookX: 0.45,
        gestureSide: 1,
      }),
      b.env.keyLightPos
    );

    // ---- The spiral-eyed copy of Mela by the well
    const dp = b.rigs.doppel;
    dp.group.visible = frame >= 380 && frame < 1250;
    const da = anim(frame, "doppel", 7, [
      { frame: 723, headTiltDeg: 12, torsoLeanDeg: 4, expression: "spiral_eyes" },
      { frame: 885, headTiltDeg: -14, torsoLeanDeg: 6, expression: "spiral_eyes" },
    ], 6, 3);
    dp.update(
      cam,
      stateFrom(da, { ...L, ambientBlend: 0.1 }, {
        pose: frame >= 723 && frame < 968 ? "point_or_present" : "idle_relaxed",
        expression: "spiral_eyes",
        blink: false,
        facing: -1,
        lookX: (frame % 120) / 120,
        gestureSide: -1,
      }),
      b.env.keyLightPos
    );
  },
};

const SPECS: Record<string, ActSpec> = {
  forest: forestSpec,
  wellroom: chamberSpec,
};

function findShot(frame: number): DirectorShot {
  return BARANGAY_P5_SHOTS.find((s) => frame >= s.a && frame < s.b) ?? BARANGAY_P5_SHOTS[BARANGAY_P5_SHOTS.length - 1];
}

export const BarangayP5: React.FC = () => {
  const frame = useCurrentFrame();
  const shot = findShot(frame);
  const spec = SPECS[shot.scene];

  return (
    <AbsoluteFill style={{ background: "#07090c" }}>
      <ThreeCanvas
        width={WIDTH}
        height={HEIGHT}
        shadows="percentage"
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 38, near: 0.08, far: 160 }}
      >
        <SceneAct key={shot.scene} spec={spec} shot={shot} frame={frame} />
      </ThreeCanvas>
      <PopCaptions words={BARANGAY_P5_WORDS} bottomPct={17.0} />
    </AbsoluteFill>
  );
};
