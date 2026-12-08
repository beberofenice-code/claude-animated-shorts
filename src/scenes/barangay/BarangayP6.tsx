// "Ang Barangay na Nakalimot — Bahagi 6 (Huling Bahagi): Ang Huling Alaala ng San Isidro"
// 50 s / 1,500 frames @ 30 fps, 720x1280. High-DPI 2D outlined character rigs inside detailed PBR 3D worlds
// (drained 1974 memory-town, the root-choked heart of the well, the barangay hall at 10:17 pm, Mang Tomas's
// store, the cemented well) with Thin-Lens Bokeh DOF, selective HDR bloom, ACES Filmic + grade, fast cuts.
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { CharacterRig2D } from "../../characters/CharacterRig2D";
import { evaluateMicroAnim, MicroAnimResult } from "../../characters/poseSolver";
import { CharacterAppearance, CharacterFrameState, DialogueBeat, LightShading2D } from "../../characters/types";
import { PopCaptions } from "../../overlays/OverlayLayer";
import { DirectorShot } from "../cameraDirector";
import { buildStoreEnvironment } from "../environments/barangay/StoreEnv";
import { buildTownEnvironment, TownParts, TOWN_WELL_POS, TOWN_WELL_RIM_Y } from "../environments/barangay/TownEnv";
import { buildWellShaftEnvironment, ShaftParts } from "../environments/barangay/WellShaftEnv";
import { makeCanvas } from "../pbrTextures";
import {
  ActSpec,
  CROWD,
  FRANK,
  lerp,
  makeBundle,
  MELA,
  NENA,
  SceneAct,
  stateFrom,
  TOMAS,
  WELL_LIGHT,
} from "./BarangayP4";
import { BARANGAY_P6_SHOTS, FPS, HEIGHT, TOTAL_FRAMES, WIDTH } from "./barangayP6Story";
import { BARANGAY_P6_WORDS } from "./barangayP6Words";

export const BARANGAY_P6_FRAMES = TOTAL_FRAMES;

// ---------------------------------------------------------------- cast
const MELA_CLEAN: CharacterAppearance = { ...MELA, id: "mela_clean", browScar: false };
const REAL_FRANK: CharacterAppearance = { ...FRANK, id: "frank", foreheadWound: true };
const FAKE_FRANK: CharacterAppearance = { ...FRANK, id: "fakefrank" };
const TEACHER: CharacterAppearance = {
  id: "teacher",
  outfit: "collared_shirt",
  outfitColor: "#5a6a7a",
  hair: "parted",
  hairColor: "#2a201a",
  eyewear: "round_glasses",
  heightMeters: 1.7,
};
const KAPITAN: CharacterAppearance = {
  id: "kapitan",
  outfit: "collared_shirt",
  outfitColor: "#e8e0c8",
  hair: "parted",
  hairColor: "#3a3a3a",
  facialHair: "mustache_bushy",
  facialHairColor: "#3a3a3a",
  heightMeters: 1.72,
};
const SHADOW_FORMS: CharacterAppearance[] = [
  { ...NENA, id: "shadow_nena" },
  { ...KAPITAN, id: "shadow_kapitan" },
  { ...TEACHER, id: "shadow_teacher" },
];
const HAND_SHADOW: CharacterAppearance = { id: "hand_shadow", outfit: "collared_shirt", outfitColor: "#1a1a1e", headColor: "#2a2a30", hair: "none", heightMeters: 1.6 };
const FAKES: Array<{ app: CharacterAppearance; ang: number }> = [
  { app: { ...FAKE_FRANK, id: "fake_frank_n" }, ang: -1.05 },
  { app: { ...CROWD[3].app, id: "fake_c2" }, ang: -1.75 },
  { app: { ...CROWD[4].app, id: "fake_c3" }, ang: -0.35 },
  { app: { ...CROWD[2].app, id: "fake_c1" }, ang: -2.45 },
  { app: { ...CROWD[5].app, id: "fake_c4" }, ang: 0.35 },
];

function anim(frame: number, id: string, seed: number, beats: DialogueBeat[], tilt = 0, lean = 0): MicroAnimResult {
  return evaluateMicroAnim(frame, FPS, {
    seed,
    speakerId: id,
    words: BARANGAY_P6_WORDS,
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

// ---------------------------------------------------------------- shared FX
let smokeTex: THREE.CanvasTexture | null = null;
function getSmokeTexture(): THREE.CanvasTexture {
  if (smokeTex) return smokeTex;
  const [c, g] = makeCanvas(128, 128);
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0, "rgba(255,255,255,0.9)");
  gr.addColorStop(0.5, "rgba(255,255,255,0.35)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  smokeTex = new THREE.CanvasTexture(c);
  return smokeTex;
}

function makeSmoke(n: number, color: string): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: getSmokeTexture(), color, transparent: true, depthWrite: false, opacity: 0 }));
    s.userData = { ox: (Math.sin(i * 2.3) * 0.25), oy: 0.4 + (i % 4) * 0.35, oz: Math.cos(i * 1.7) * 0.2, sp: 0.6 + (i % 3) * 0.25 };
    g.add(s);
  }
  return g;
}

function animateSmoke(g: THREE.Group, t: number) {
  g.visible = t > 0 && t < 1.4;
  g.children.forEach((c) => {
    const s = c as THREE.Sprite;
    const u = s.userData as { ox: number; oy: number; oz: number; sp: number };
    s.position.set(u.ox * (1 + t), u.oy + t * u.sp * 1.4, u.oz * (1 + t));
    const sc = 0.5 + t * 0.9;
    s.scale.set(sc, sc, sc);
    (s.material as THREE.SpriteMaterial).opacity = Math.max(0, Math.sin(Math.min(1, t) * Math.PI)) * 0.55;
  });
}

// ---------------------------------------------------------------- 1. THE DRAINED 1974 MEMORY-TOWN
const TOWN74_LIGHT: LightShading2D = {
  lightAngleDeg: -125,
  litColor: "#f4f0e6",
  shadowColor: "#55534c",
  headShadeStrength: 0.26,
  torsoShadeStrength: 0.42,
  rimColor: "#e8e4da",
  rimStrength: 0.4,
  ambientTint: "#8a8880",
  ambientBlend: 0.07,
};

const town74Spec: ActSpec = {
  envPreset: "moody_blue_room",
  background: "#c8c4b8",
  fog: ["#cfcabc", 14, 60],
  bloom: 0.6,
  vignette: 0.46,
  // Colour slowly drains away even further as the knocks arrive
  saturation: (f) => lerp(0.26, 0.12, (f - 430) / 40),
  tint: [1.03, 1.0, 0.93],
  build: () => {
    const env = buildTownEnvironment("faded");
    return makeBundle(env, {
      mela: new CharacterRig2D(MELA).setPosition(-0.35, 0, 0.8),
      frank: new CharacterRig2D(REAL_FRANK).setPosition(0.45, 0, 0.6),
    });
  },
  onFrame: (frame, shot, cam, b) => {
    const parts = (b.env as unknown as { parts: TownParts }).parts;
    parts.sky.uTime.value = frame / FPS;
    parts.setClock(10, 17);
    const m = anim(frame, "mela", 41, [
      { frame: 2, headTiltDeg: -16, torsoLeanDeg: 14, expression: "surprised_wide" },
      { frame: 120, headTiltDeg: 10, torsoLeanDeg: 4, expression: "worried_grimace" },
      { frame: 330, headTiltDeg: -14, torsoLeanDeg: 10, expression: "worried_grimace" },
      { frame: 438, headTiltDeg: 16, torsoLeanDeg: -6, expression: "surprised_wide" },
    ]);
    const memory = frame >= 328 && frame < 390;
    const palmShow = frame >= 390 && frame < 438;
    b.rigs.mela.update(
      cam,
      stateFrom(m, TOWN74_LIGHT, {
        pose: memory || palmShow ? "palm_raised" : "idle_relaxed",
        expression: m.expressionOverride ?? "worried_grimace",
        facing: 1,
        lookX: memory ? 0.1 : palmShow ? 0.5 : 0.4,
        lookY: memory ? 0.5 : palmShow ? 0.3 : 0,
        gestureSide: 1,
        palmMark: palmShow || frame >= 438 ? 0.85 : 0.4,
      }),
      b.env.keyLightPos
    );
    const f = anim(frame, "frank", 63, [
      { frame: 2, headTiltDeg: 14, torsoLeanDeg: 12, expression: "surprised_wide" },
      { frame: 100, headTiltDeg: -10, torsoLeanDeg: -4, expression: "worried_grimace" },
      { frame: 392, headTiltDeg: 12, torsoLeanDeg: 8, expression: "worried_grimace" },
      { frame: 438, headTiltDeg: -14, torsoLeanDeg: -6, expression: "surprised_wide" },
    ]);
    b.rigs.frank.update(
      cam,
      stateFrom(f, TOWN74_LIGHT, {
        pose: frame >= 100 && frame < 150 ? "point_or_present" : "idle_relaxed",
        expression: f.expressionOverride ?? "worried_grimace",
        facing: -1,
        lookX: -0.45,
        lookY: palmShow ? -0.4 : 0,
        gestureSide: -1,
      }),
      b.env.keyLightPos
    );
  },
};

// ---------------------------------------------------------------- 2. THE HEART OF THE WELL + ROPE
const SHAFT_LIGHT: LightShading2D = { ...WELL_LIGHT, ambientBlend: 0.14, headShadeStrength: 0.36 };
const SHADOW_LIGHT: LightShading2D = { ...WELL_LIGHT, ambientTint: "#050609", ambientBlend: 0.8, rimColor: "#7fe8dc", rimStrength: 1.0 };
const ROPE_Z = -0.08;
const LEDGE_Y = 7.3;

const shaftSpec: ActSpec = {
  envPreset: "garage_night",
  background: "#040707",
  fog: ["#071010", 5, 16],
  bloom: 1.1,
  vignette: 0.58,
  build: () => {
    const env = buildWellShaftEnvironment();
    const rigs: Record<string, CharacterRig2D> = {
      mela: new CharacterRig2D(MELA).setPosition(-0.4, 0, 0.9),
      frank: new CharacterRig2D(REAL_FRANK).setPosition(0.4, 0, 0.95),
      fake: new CharacterRig2D(FAKE_FRANK).setPosition(0, LEDGE_Y, -1.9),
    };
    SHADOW_FORMS.forEach((a, i) => (rigs[`form${i}`] = new CharacterRig2D(a).setPosition(0.2, 0, -1.3)));
    for (let i = 0; i < 3; i++) rigs[`hand${i}`] = new CharacterRig2D({ ...HAND_SHADOW, id: `hand${i}` });
    // Stone lip of the upper well mouth where the copy kneels
    const ledgeMat = new THREE.MeshStandardMaterial({ color: "#6c6a62", roughness: 0.9 });
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.3, 1.0), ledgeMat);
    ledge.position.set(0, LEDGE_Y - 0.15, -1.95);
    ledge.castShadow = true;
    ledge.receiveShadow = true;
    const splash = makeSmoke(8, "#bff2ea");
    splash.position.set(0, 0, 0);
    const b = makeBundle(env, rigs, { ledge, splash });
    b.disposeExtras = () => {
      ledge.geometry.dispose();
      ledgeMat.dispose();
    };
    return b;
  },
  onFrame: (frame, shot, cam, b) => {
    const parts = (b.env as unknown as { parts: ShaftParts }).parts;
    const names = smooth((frame - 955) / 70);
    parts.top.uAngle.value = frame * 0.004;
    parts.water.uAngle.value = frame * 0.02 + Math.max(0, frame - 690) * 0.05;
    parts.top.uGain.value = frame >= 743 ? 2.2 : 1.5;
    parts.setRope(smooth((frame - 702) / 14));
    parts.burst.intensity = 40 * names * (frame > 1100 ? 1.6 : 1);
    parts.topLight.intensity = 60 + 60 * smooth((frame - 1040) / 60);
    animateSmoke(b.extras.splash as THREE.Group, (frame - 714) / 20);

    const climbing = frame >= 743;
    // ---- Mela
    const mela = b.rigs.mela;
    let mY = 0;
    let mPos: [number, number, number] = [-0.4, 0, 0.9];
    if (frame >= 642 && frame < 743) mPos = [lerp(-0.4, -0.2, (frame - 642) / 12), 0, lerp(0.9, 0.45, (frame - 642) / 12)];
    if (climbing) {
      mY = frame < 1036 ? lerp(4.2, 4.6, (frame - 743) / 200) : lerp(4.6, 3.6, smooth((frame - 1036) / 40));
      mPos = [0.02, mY, ROPE_Z];
    }
    mela.setPosition(...mPos);
    const m = anim(frame, "mela", 47, [
      { frame: 474, headTiltDeg: 12, torsoLeanDeg: -4, expression: "surprised_wide" },
      { frame: 575, headTiltDeg: -10, torsoLeanDeg: -6, expression: "worried_grimace" },
      { frame: 642, headTiltDeg: 14, torsoLeanDeg: 10, expression: "angry_furrow" },
      { frame: 745, headTiltDeg: -12, torsoLeanDeg: 4, expression: "worried_grimace" },
      { frame: 950, headTiltDeg: 16, torsoLeanDeg: 8, expression: "angry_furrow" },
      { frame: 1036, headTiltDeg: -10, torsoLeanDeg: 6, expression: "surprised_wide" },
    ]);
    let mPose: CharacterFrameState["pose"] = "idle_relaxed";
    if (frame >= 642 && frame < 699) mPose = "point_or_present";
    if (climbing) mPose = frame >= 955 && frame < 1036 ? "palm_raised" : "two_hand_hold_prop";
    mela.update(
      cam,
      stateFrom(m, SHAFT_LIGHT, {
        pose: mPose,
        heldProp: "none",
        expression: m.expressionOverride ?? "worried_grimace",
        facing: climbing ? 0 : frame >= 571 && frame < 642 ? -1 : 1,
        lookX: frame >= 571 && frame < 642 ? -0.3 : 0.3,
        lookY: frame < 571 ? 0.8 : frame >= 743 && frame < 805 ? 0.7 : frame >= 805 && frame < 850 ? -0.7 : 0,
        gestureSide: frame >= 642 && frame < 699 ? -1 : 1,
        palmMark: 0.9 + 0.1 * names,
      }),
      b.env.keyLightPos
    );

    // ---- Real Frank
    const fr = b.rigs.frank;
    if (climbing) fr.setPosition(-0.02, frame < 1036 ? 2.2 : lerp(2.2, 2.6, smooth((frame - 1036) / 40)), ROPE_Z - 0.02);
    else fr.setPosition(0.4, 0, 0.95);
    const fa = anim(frame, "frank", 59, [
      { frame: 474, headTiltDeg: -12, torsoLeanDeg: -2, expression: "surprised_wide" },
      { frame: 575, headTiltDeg: 10, torsoLeanDeg: -6, expression: "worried_grimace" },
      { frame: 805, headTiltDeg: -14, torsoLeanDeg: 8, expression: "angry_furrow" },
      { frame: 1040, headTiltDeg: 12, torsoLeanDeg: 4, expression: "surprised_wide" },
    ]);
    fr.update(
      cam,
      stateFrom(fa, SHAFT_LIGHT, {
        pose: climbing ? "two_hand_hold_prop" : "idle_relaxed",
        heldProp: "none",
        expression: fa.expressionOverride ?? "worried_grimace",
        facing: climbing ? 0 : -1,
        lookX: -0.3,
        lookY: frame < 571 || climbing ? 0.7 : 0,
      }),
      b.env.keyLightPos
    );

    // ---- The copy at the upper mouth, kneeling forward with an outstretched hand
    const fake = b.rigs.fake;
    fake.group.visible = climbing && frame < 1107;
    if (fake.group.visible) {
      const fk = anim(frame, "fakefrank", 61, [
        { frame: 743, headTiltDeg: 12, torsoLeanDeg: 16, expression: "creepy_wide_smile" },
        { frame: 929, headTiltDeg: 18, torsoLeanDeg: 18, expression: "spiral_eyes" },
      ], 0, 14);
      fake.update(
        cam,
        stateFrom(fk, { ...SHAFT_LIGHT, ambientBlend: 0.1 }, {
          pose: "point_or_present",
          expression: frame >= 929 ? "spiral_eyes" : "creepy_wide_smile",
          blink: false,
          facing: 0,
          lookY: -0.8,
          gestureSide: 1,
        }),
        b.env.keyLightPos
      );
      fake.setOpacity(1 - smooth((frame - 1040) / 30));
    }

    // ---- The faceless shadow that keeps changing who it is
    const formIdx = Math.floor(frame / 9) % SHADOW_FORMS.length;
    SHADOW_FORMS.forEach((_, i) => {
      const r = b.rigs[`form${i}`];
      const on = frame >= 560 && frame < 700 && i === formIdx;
      r.group.visible = on;
      if (!on) return;
      const sa = anim(frame, "shadow", 5 + i, [{ frame: 571, headTiltDeg: 14, torsoLeanDeg: 8, expression: "creepy_wide_smile" }], 8, 6);
      r.update(
        cam,
        stateFrom(sa, SHADOW_LIGHT, {
          pose: "point_or_present",
          expression: "creepy_wide_smile",
          blink: false,
          facing: 0,
          gestureSide: -1,
          phoneme: sa.phoneme,
        }),
        b.env.keyLightPos
      );
      r.setOpacity(frame >= 690 ? 1 - (frame - 690) / 10 : 1);
    });

    // ---- Shadow hands dragging the real Frank down
    for (let i = 0; i < 3; i++) {
      const h = b.rigs[`hand${i}`];
      const on = frame >= 805 && frame < 1100;
      h.group.visible = on;
      if (!on) continue;
      h.setPosition(-0.35 + i * 0.35, 0.3 + (i % 2) * 0.35, -0.3 - (i % 2) * 0.25);
      h.update(
        cam,
        {
          pose: "palm_raised",
          expression: "creepy_wide_smile",
          facing: 0,
          gestureSide: i === 0 ? 1 : -1,
          blink: false,
          breathOffset: Math.sin(frame / 5 + i) * 0.5,
          light: SHADOW_LIGHT,
        },
        b.env.keyLightPos
      );
      h.setOpacity(1 - smooth((frame - 1040) / 45));
    }
  },
};

// ---------------------------------------------------------------- 3. BARANGAY HALL, 10:17 PM
const NIGHT_LIGHT: LightShading2D = {
  lightAngleDeg: -60,
  litColor: "#dfe8ff",
  shadowColor: "#1a2240",
  headShadeStrength: 0.34,
  torsoShadeStrength: 0.52,
  rimColor: "#ffc27a",
  rimStrength: 0.7,
  ambientTint: "#1a2440",
  ambientBlend: 0.12,
};

const nightSpec: ActSpec = {
  envPreset: "garage_night",
  background: "#0a0f1e",
  fog: ["#121a30", 10, 50],
  bloom: 1.0,
  vignette: 0.5,
  build: () => {
    const env = buildTownEnvironment("night");
    const rigs: Record<string, CharacterRig2D> = {
      mela: new CharacterRig2D(MELA),
      frank: new CharacterRig2D(REAL_FRANK),
    };
    const extras: Record<string, THREE.Object3D> = {};
    FAKES.forEach((fk, i) => {
      const x = TOWN_WELL_POS.x + Math.cos(fk.ang) * 1.45;
      const z = TOWN_WELL_POS.z + Math.sin(fk.ang) * 1.45;
      rigs[fk.app.id] = new CharacterRig2D(fk.app).setPosition(x, 0, z);
      const sm = makeSmoke(7, "#9aa4b8");
      sm.position.set(x, 0, z);
      extras[`smoke${i}`] = sm;
    });
    return makeBundle(env, rigs, extras);
  },
  onFrame: (frame, shot, cam, b) => {
    const parts = (b.env as unknown as { parts: TownParts }).parts;
    parts.sky.uTime.value = frame / FPS;
    parts.sky.uShatter.value = smooth((frame - 1110) / 55);
    parts.setClock(10, frame >= 1203 ? 18 : 17);
    // Lid: slid off at first, shoved back into place
    const lidT = smooth((frame - 1124) / 13);
    parts.lid.position.set(lerp(0.95, 0, lidT), lerp(0.42, TOWN_WELL_RIM_Y + 0.045, lidT), lerp(0.35, 0, lidT));
    parts.lid.rotation.z = lerp(-1.1, 0, lidT);

    // Mela & Frank burst up out of the mouth and land beside it
    const up = (delay: number) => smooth((frame - 1107 - delay) / 12);
    const out = (delay: number) => smooth((frame - 1117 - delay) / 8);
    const place = (r: CharacterRig2D, delay: number, land: [number, number]) => {
      const u = up(delay);
      const o = out(delay);
      const y = lerp(-1.4, 0.9, u) * (1 - o) + 0 * o + Math.sin(o * Math.PI) * 0.25;
      r.setPosition(lerp(TOWN_WELL_POS.x, land[0], o), y, lerp(TOWN_WELL_POS.z, land[1], o));
    };
    place(b.rigs.mela, 0, [TOWN_WELL_POS.x - 0.95, TOWN_WELL_POS.z + 0.55]);
    place(b.rigs.frank, 3, [TOWN_WELL_POS.x - 0.35, TOWN_WELL_POS.z + 0.95]);
    const pushing = frame >= 1124 && frame < 1145;
    const m = anim(frame, "mela", 21, [
      { frame: 1108, headTiltDeg: -14, torsoLeanDeg: 10, expression: "surprised_wide" },
      { frame: 1124, headTiltDeg: 10, torsoLeanDeg: 16, expression: "angry_furrow" },
      { frame: 1150, headTiltDeg: -8, torsoLeanDeg: -4, expression: "surprised_wide" },
    ]);
    b.rigs.mela.update(
      cam,
      stateFrom(m, NIGHT_LIGHT, {
        pose: pushing ? "point_or_present" : "idle_relaxed",
        expression: m.expressionOverride ?? "worried_grimace",
        facing: 1,
        lookX: 0.4,
        lookY: frame >= 1150 ? 0.7 : 0,
        gestureSide: 1,
        palmMark: 1 - smooth((frame - 1150) / 40),
      }),
      b.env.keyLightPos
    );
    const f = anim(frame, "frank", 67, [
      { frame: 1110, headTiltDeg: 12, torsoLeanDeg: 10, expression: "surprised_wide" },
      { frame: 1124, headTiltDeg: -10, torsoLeanDeg: 16, expression: "angry_furrow" },
      { frame: 1150, headTiltDeg: 8, torsoLeanDeg: -4, expression: "surprised_wide" },
    ]);
    b.rigs.frank.update(
      cam,
      stateFrom(f, NIGHT_LIGHT, {
        pose: pushing ? "point_or_present" : "idle_relaxed",
        expression: f.expressionOverride ?? "worried_grimace",
        facing: 1,
        lookX: 0.4,
        lookY: frame >= 1150 ? 0.7 : 0,
        gestureSide: 1,
      }),
      b.env.keyLightPos
    );
    // The smiling copies melt into smoke
    FAKES.forEach((fk, i) => {
      const r = b.rigs[fk.app.id];
      const t0 = 1158 + i * 4;
      r.update(
        cam,
        {
          pose: i === 0 ? "point_or_present" : "idle_relaxed",
          expression: "creepy_wide_smile",
          facing: 0,
          blink: false,
          headTiltDeg: 10 + i * 3,
          gestureSide: -1,
          light: { ...NIGHT_LIGHT, ambientBlend: 0.22 },
        },
        b.env.keyLightPos
      );
      r.setOpacity(1 - smooth((frame - t0) / 18));
      animateSmoke(b.extras[`smoke${i}`] as THREE.Group, (frame - t0) / 26);
    });
  },
};

// ---------------------------------------------------------------- 4. MANG TOMAS'S STORE, NEXT MORNING
const MORNING_LIGHT: LightShading2D = {
  lightAngleDeg: -40,
  litColor: "#fff4dc",
  shadowColor: "#4a5a50",
  headShadeStrength: 0.22,
  torsoShadeStrength: 0.38,
  rimColor: "#ffe0a8",
  rimStrength: 0.5,
  ambientTint: "#3a4a44",
  ambientBlend: 0.03,
};

const storeSpec: ActSpec = {
  envPreset: "moody_blue_room",
  background: "#2a3a36",
  fog: ["#3a4a46", 9, 24],
  bloom: 0.75,
  vignette: 0.36,
  tint: [1.04, 1.01, 0.95],
  build: () =>
    makeBundle(buildStoreEnvironment(), {
      mela: new CharacterRig2D(MELA_CLEAN).setPosition(-0.38, 0, 0.35),
      frank: new CharacterRig2D(FRANK).setPosition(0.36, 0, 0.2),
      tomas: new CharacterRig2D(TOMAS).setPosition(0.25, 0, -1.32),
    }),
  onFrame: (frame, shot, cam, b) => {
    const walkT = smooth((frame - 1252) / 18);
    b.rigs.mela.setPosition(lerp(-0.7, -0.38, walkT), 0, lerp(0.75, 0.35, walkT));
    b.rigs.frank.setPosition(lerp(0.6, 0.36, walkT), 0, lerp(0.7, 0.2, walkT));
    const lookEach = frame >= 1290;
    const m = anim(frame, "mela", 3, [
      { frame: 1254, headTiltDeg: 8, torsoLeanDeg: 2, expression: "warm_smile" },
      { frame: 1292, headTiltDeg: 14, torsoLeanDeg: 4, expression: "happy_mustache_laugh" },
    ]);
    b.rigs.mela.update(
      cam,
      stateFrom(m, MORNING_LIGHT, {
        pose: walkT < 1 ? "walk_stride" : "idle_relaxed",
        expression: m.expressionOverride ?? "warm_smile",
        facing: 1,
        lookX: lookEach ? 0.6 : 0.3,
        walkPhase: walkT < 1 ? (frame / 13) % 1 : 0,
      }),
      b.env.keyLightPos
    );
    const f = anim(frame, "frank", 9, [
      { frame: 1254, headTiltDeg: -8, torsoLeanDeg: -2, expression: "warm_smile" },
      { frame: 1292, headTiltDeg: -14, torsoLeanDeg: -4, expression: "happy_mustache_laugh" },
    ]);
    b.rigs.frank.update(
      cam,
      stateFrom(f, MORNING_LIGHT, {
        pose: walkT < 1 ? "walk_stride" : "hand_on_hip",
        heldProp: "bread_bag",
        expression: f.expressionOverride ?? "warm_smile",
        facing: -1,
        lookX: lookEach ? -0.6 : -0.3,
        gestureSide: -1,
        walkPhase: walkT < 1 ? (frame / 13) % 1 : 0,
      }),
      b.env.keyLightPos
    );
    const t = anim(frame, "tomas", 11, [
      { frame: 1252, headTiltDeg: 12, torsoLeanDeg: 6, expression: "happy_mustache_laugh" },
      { frame: 1290, headTiltDeg: -10, torsoLeanDeg: 4, expression: "warm_smile" },
    ], 0, 3);
    b.rigs.tomas.update(
      cam,
      stateFrom(t, MORNING_LIGHT, {
        pose: "point_or_present",
        expression: t.expressionOverride ?? "happy_mustache_laugh",
        facing: 0,
        gestureSide: -1,
        lookX: -0.2,
      }),
      b.env.keyLightPos
    );
  },
};

// ---------------------------------------------------------------- 5. THE CEMENTED WELL, AFTERNOON
const AFTERNOON_LIGHT: LightShading2D = {
  lightAngleDeg: -150,
  litColor: "#ffe2b4",
  shadowColor: "#4a4a62",
  headShadeStrength: 0.28,
  torsoShadeStrength: 0.44,
  rimColor: "#ffc98a",
  rimStrength: 0.75,
  ambientTint: "#3c4060",
  ambientBlend: 0.05,
};

const PUDDLE_POS = new THREE.Vector3(TOWN_WELL_POS.x, TOWN_WELL_RIM_Y + 0.223, TOWN_WELL_POS.z);
const MELA_AT_WELL = new THREE.Vector3(TOWN_WELL_POS.x - 0.95, 0, TOWN_WELL_POS.z + 0.6);

function makeReflection(rig: CharacterRig2D): { mesh: THREE.Mesh; mat: THREE.ShaderMaterial } {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uMap: { value: rig.cardTexture }, uT: { value: 0 }, uCrop: { value: new THREE.Vector4(0.27, 0.46, 0.73, 0.7) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uT; uniform vec4 uCrop; varying vec2 vUv;
      void main(){
        vec2 p = vUv - 0.5;
        float mask = smoothstep(0.5, 0.42, length(p));
        vec2 uv = vec2(mix(uCrop.x, uCrop.z, 1.0 - vUv.x), mix(uCrop.y, uCrop.w, vUv.y));
        uv.x += sin(vUv.y * 38.0 + uT * 3.0) * 0.0025;
        vec4 t = texture2D(uMap, uv);
        vec3 col = t.rgb * vec3(0.8, 0.86, 0.96);
        gl_FragColor = vec4(col, t.a * 0.85 * mask);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(0.3, 48), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = 4;
  return { mesh, mat };
}

const daySpec: ActSpec = {
  envPreset: "dusk_gold",
  background: "#9fc0e0",
  fog: ["#c8d8e6", 18, 70],
  bloom: 0.7,
  vignette: 0.4,
  tint: [1.03, 1.0, 0.96],
  build: () => {
    const env = buildTownEnvironment("day");
    const mela = new CharacterRig2D(MELA_CLEAN).setPosition(MELA_AT_WELL.x, 0, MELA_AT_WELL.z);
    const frank = new CharacterRig2D(FRANK).setPosition(-1.4, 0, 1.6);
    const puddle = new THREE.Mesh(
      new THREE.CircleGeometry(0.3, 48),
      new THREE.MeshStandardMaterial({ color: "#8fb0cc", roughness: 0.05, metalness: 0.25 })
    );
    puddle.rotation.x = -Math.PI / 2;
    puddle.position.copy(PUDDLE_POS);
    const refl = makeReflection(mela);
    refl.mesh.position.copy(PUDDLE_POS).add(new THREE.Vector3(0, 0.003, 0));
    const dust = makeSmoke(6, "#c8c0b0");
    dust.position.set(TOWN_WELL_POS.x, TOWN_WELL_RIM_Y - 0.1, TOWN_WELL_POS.z);
    const b = makeBundle(env, { mela, frank }, { puddle, refl: refl.mesh, dust });
    b.disposeExtras = () => {
      puddle.geometry.dispose();
      refl.mesh.geometry.dispose();
      refl.mat.dispose();
    };
    return b;
  },
  onFrame: (frame, shot, cam, b) => {
    const parts = (b.env as unknown as { parts: TownParts }).parts;
    parts.sky.uTime.value = frame / FPS;
    ((b.extras.refl as THREE.Mesh).material as THREE.ShaderMaterial).uniforms.uT.value = frame / FPS;
    animateSmoke(b.extras.dust as THREE.Group, (frame - 1465) / 22);
    const mela = b.rigs.mela;
    const leave = smooth((frame - 1440) / 50);
    mela.setPosition(lerp(MELA_AT_WELL.x, 0.6, leave), 0, lerp(MELA_AT_WELL.z, 0.9, leave));
    mela.group.visible = shot.id !== 21;
    const m = anim(frame, "mela", 15, [
      { frame: 1322, headTiltDeg: 10, torsoLeanDeg: 12, expression: "warm_smile" },
      { frame: 1368, headTiltDeg: -6, torsoLeanDeg: 4, expression: "deadpan_half_lid" },
      { frame: 1466, headTiltDeg: -16, torsoLeanDeg: -4, expression: "surprised_wide" },
    ]);
    const reflect = shot.id === 21;
    mela.update(
      cam,
      stateFrom(m, AFTERNOON_LIGHT, {
        pose: frame < 1368 ? "point_or_present" : leave > 0 && leave < 1 ? "walk_stride" : "idle_relaxed",
        expression: reflect ? "deadpan_half_lid" : m.expressionOverride ?? "warm_smile",
        facing: reflect ? 0 : frame >= 1440 && frame < 1466 ? -1 : 1,
        lookX: reflect ? 0 : 0.5,
        lookY: reflect ? 0 : frame < 1368 ? -0.4 : 0,
        gestureSide: 1,
        walkPhase: leave > 0 && leave < 1 ? (frame / 14) % 1 : 0,
        backView: false,
        headTiltDeg: reflect ? 0 : m.headTiltDeg,
      }),
      b.env.keyLightPos
    );
    const f = anim(frame, "frank", 19, [{ frame: 1322, headTiltDeg: 8, torsoLeanDeg: 2, expression: "warm_smile" }]);
    b.rigs.frank.update(
      cam,
      stateFrom(f, AFTERNOON_LIGHT, {
        pose: "hand_on_hip",
        expression: "warm_smile",
        facing: 1,
        lookX: 0.5,
        gestureSide: 1,
      }),
      b.env.keyLightPos
    );
  },
};

const SPECS: Record<string, ActSpec> = {
  town74: town74Spec,
  shaft: shaftSpec,
  townnight: nightSpec,
  store: storeSpec,
  townday: daySpec,
};

function findShot(frame: number): DirectorShot {
  return BARANGAY_P6_SHOTS.find((s) => frame >= s.a && frame < s.b) ?? BARANGAY_P6_SHOTS[BARANGAY_P6_SHOTS.length - 1];
}

export const BarangayP6: React.FC = () => {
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
      <PopCaptions words={BARANGAY_P6_WORDS} bottomPct={17.0} />
    </AbsoluteFill>
  );
};
