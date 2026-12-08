// Detailed 3D Night-Time "Mang Tomas" Sari-Sari Store (Philippine barangay) — ZERO environment outlines, 100% PBR.
// Psychological-horror beat: every clock in the store has stopped at exactly 10:17, then the lights die.
// Features: cracked concrete slab under a corrugated roof, cinderblock side walls, painted back wall with the faded
// hand-painted "TOMAS STORE" signboard, worn wooden counter with glass candy jars / weighing scale / pen tin /
// red LED digital clock (10:17), half-open steel wire grille, two densely stacked goods shelves, hanging "tingi"
// sachet strips, rice sacks, egg trays, soft-drink crates, a chest cooler, an outside bench, a dark dirt road
// with distant house silhouettes under a blue-black night sky, a fluorescent tube + bare bulb practicals
// (in Group "store_lamps" for the BLACKOUT), cool night fill and an OFF warm "emergency_glow" point light.
//
// Object names (group.getObjectByName): "store_lamps", "store_light", "shelf_light", "night_fill", "hemi",
// "emergency_glow", "key_light", "wall_clock", "kitchen_clock", "digital_clock", "sachet_strips", "counter",
// "grille", "shelf_right", "shelf_back", "cooler", "crates", "bench", "sign_board", "street_windows", "moon".
import * as THREE from "three";
import { createCinderBlockPBR, createConcreteFloorPBR, createWoodPlankPBR, PBRMapSet } from "../pbrTextures";
import {
  createAnalogClockFaceTexture,
  createCorrugatedMetalPBR,
  createDirtRoadPBR,
  createPaintedPlywoodPBR,
  createProductLabelTextures,
  createRiceSackTexture,
  createSevenSegmentTexture,
  createStoreSignTexture,
} from "../pbrTexturesStore";
import { BuiltEnvironment } from "./GarageEnv";

type Disposable = { dispose: () => void };

/** The stopped time shown on every clock in the store. */
export const STORE_STOPPED_HOUR = 10;
export const STORE_STOPPED_MINUTE = 17;
/** World Y of the counter top (props & leaning hands). */
export const STORE_COUNTER_TOP_Y = 1.0;
/** World Y of the outside wooden bench seat. */
export const STORE_BENCH_SEAT_Y = 0.46;

function pushPBR(list: Disposable[], ...sets: PBRMapSet[]) {
  for (const s of sets) list.push(s.map, s.roughnessMap, s.normalMap);
}

function mesh(
  geo: THREE.BufferGeometry,
  mat: THREE.Material | THREE.Material[],
  x = 0,
  y = 0,
  z = 0,
  shadows: "both" | "cast" | "receive" | "none" = "both"
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = shadows === "both" || shadows === "cast";
  m.receiveShadow = shadows === "both" || shadows === "receive";
  return m;
}

/** Deterministic PRNG (mulberry32-compatible) local to this environment's dressing. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deep blue-black barangay night sky dome (BackSide). */
function buildNightSky(disposables: Disposable[]): THREE.Mesh {
  const geo = new THREE.SphereGeometry(70, 28, 18);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color("#020309") },
      uMid: { value: new THREE.Color("#070b18") },
      uHorizon: { value: new THREE.Color("#101a30") },
    },
    vertexShader: /* glsl */ `
      varying vec3 vPos;
      void main() {
        vPos = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      varying vec3 vPos;
      void main() {
        float h = clamp(vPos.y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.12, h));
        col = mix(col, uZenith, smoothstep(0.1, 0.6, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  disposables.push(mat, geo);
  const sky = new THREE.Mesh(geo, mat);
  sky.name = "night_sky";
  return sky;
}

/** Analog wall clock stopped at 10:17 (dial = canvas texture, hands = thin 3D meshes). Faces +Z. */
function buildAnalogClock(
  radius: number,
  faceTex: THREE.Texture,
  rimMat: THREE.Material,
  style: "round" | "square",
  secondAngleDeg = 252,
  faceTint = "#ffffff"
): THREE.Group {
  const g = new THREE.Group();
  const depth = radius * 0.22;

  if (style === "round") {
    const rim = mesh(new THREE.CylinderGeometry(radius * 1.1, radius * 1.1, depth, 40), rimMat, 0, 0, -depth * 0.5 + 0.004, "cast");
    rim.rotation.x = Math.PI / 2;
    g.add(rim);
  } else {
    const body = mesh(new THREE.BoxGeometry(radius * 2.4, radius * 2.4, depth), rimMat, 0, 0, -depth * 0.5 + 0.004, "cast");
    g.add(body);
  }

  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, color: faceTint, roughness: 0.55, metalness: 0.0 });
  const face = mesh(new THREE.CircleGeometry(radius, 48), faceMat, 0, 0, 0.006, "none");
  g.add(face);

  // Glass cover (slight gloss catch, no refraction)
  const glass = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 1.02, 48),
    new THREE.MeshPhysicalMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.08,
      roughness: 0.03,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      depthWrite: false,
    })
  );
  glass.position.z = 0.03;
  g.add(glass);

  const handMat = new THREE.MeshStandardMaterial({ color: "#101013", roughness: 0.4, metalness: 0.2 });
  const redMat = new THREE.MeshStandardMaterial({ color: "#c81e1e", roughness: 0.4 });
  const makeHand = (len: number, w: number, tail: number, mat: THREE.Material, angleDeg: number, z: number) => {
    const geo = new THREE.BoxGeometry(w, len + tail, 0.004);
    geo.translate(0, (len - tail) * 0.5, 0);
    const h = new THREE.Mesh(geo, mat);
    h.position.z = z;
    h.rotation.z = -THREE.MathUtils.degToRad(angleDeg);
    h.castShadow = false;
    g.add(h);
  };
  const hourDeg = (STORE_STOPPED_HOUR + STORE_STOPPED_MINUTE / 60) * 30; // 308.5°
  const minuteDeg = STORE_STOPPED_MINUTE * 6; // 102°
  makeHand(radius * 0.56, radius * 0.075, radius * 0.1, handMat, hourDeg, 0.012);
  makeHand(radius * 0.82, radius * 0.055, radius * 0.12, handMat, minuteDeg, 0.016);
  makeHand(radius * 0.86, radius * 0.02, radius * 0.2, redMat, secondAngleDeg, 0.02);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.06, radius * 0.06, 0.01, 12), handMat);
  pin.rotation.x = Math.PI / 2;
  pin.position.z = 0.022;
  g.add(pin);
  return g;
}

interface GoodsKit {
  rand: () => number;
  labelMats: THREE.MeshStandardMaterial[];
  canTopMat: THREE.MeshStandardMaterial;
  bottleMats: THREE.MeshPhysicalMaterial[];
  capMats: THREE.MeshStandardMaterial[];
  pouchMats: THREE.MeshStandardMaterial[];
}

/** Densely pack one shelf (local coords: x0..x1 along X, shelf top at y, centered on z, depth d). */
function fillShelf(parent: THREE.Object3D, kit: GoodsKit, x0: number, x1: number, y: number, z: number, d: number) {
  const { rand } = kit;
  let x = x0 + 0.03;
  while (x < x1 - 0.04) {
    const r = rand();
    if (r < 0.34) {
      // Carton box
      const w = 0.07 + rand() * 0.09;
      const h = 0.11 + rand() * 0.14;
      const dd = Math.min(d - 0.04, 0.06 + rand() * 0.09);
      if (x + w > x1 - 0.02) break;
      const mat = kit.labelMats[Math.floor(rand() * kit.labelMats.length)];
      const b = mesh(new THREE.BoxGeometry(w, h, dd), mat, x + w * 0.5, y + h * 0.5, z + (rand() - 0.5) * (d - dd) * 0.6);
      b.rotation.y = (rand() - 0.5) * 0.12;
      parent.add(b);
      x += w + 0.012 + rand() * 0.02;
    } else if (r < 0.58) {
      // Tin can (optionally stacked two high)
      const rad = 0.032 + rand() * 0.01;
      const h = 0.1 + rand() * 0.035;
      if (x + rad * 2 > x1 - 0.02) break;
      const side = kit.labelMats[Math.floor(rand() * kit.labelMats.length)];
      const stack = rand() > 0.6 ? 2 : 1;
      for (let s = 0; s < stack; s++) {
        const can = mesh(new THREE.CylinderGeometry(rad, rad, h, 18), [side, kit.canTopMat, kit.canTopMat], x + rad, y + h * 0.5 + s * h, z + (rand() - 0.5) * 0.04);
        can.rotation.y = rand() * Math.PI;
        parent.add(can);
      }
      x += rad * 2 + 0.01 + rand() * 0.015;
    } else if (r < 0.78) {
      // Soda / condiment bottle
      const rad = 0.026 + rand() * 0.01;
      const bodyH = 0.13 + rand() * 0.08;
      if (x + rad * 2 > x1 - 0.02) break;
      const bm = kit.bottleMats[Math.floor(rand() * kit.bottleMats.length)];
      const body = mesh(new THREE.CylinderGeometry(rad, rad * 0.94, bodyH, 16), bm, x + rad, y + bodyH * 0.5, z);
      parent.add(body);
      const shoulder = mesh(new THREE.CylinderGeometry(rad * 0.45, rad, rad * 0.9, 16), bm, x + rad, y + bodyH + rad * 0.45, z, "none");
      parent.add(shoulder);
      const neck = mesh(new THREE.CylinderGeometry(rad * 0.42, rad * 0.45, 0.04, 12), bm, x + rad, y + bodyH + rad * 0.9 + 0.02, z, "none");
      parent.add(neck);
      const cap = mesh(new THREE.CylinderGeometry(rad * 0.46, rad * 0.46, 0.014, 12), kit.capMats[Math.floor(rand() * kit.capMats.length)], x + rad, y + bodyH + rad * 0.9 + 0.047, z, "none");
      parent.add(cap);
      // Paper label band
      const label = mesh(new THREE.CylinderGeometry(rad * 1.01, rad * 1.01, bodyH * 0.42, 16, 1, true), kit.labelMats[Math.floor(rand() * kit.labelMats.length)], x + rad, y + bodyH * 0.5, z, "none");
      parent.add(label);
      x += rad * 2 + 0.012 + rand() * 0.012;
    } else {
      // Row of small snack packets / pouches standing up
      const n = 2 + Math.floor(rand() * 4);
      const w = 0.035 + rand() * 0.02;
      const h = 0.09 + rand() * 0.07;
      const pm = kit.pouchMats[Math.floor(rand() * kit.pouchMats.length)];
      for (let i = 0; i < n; i++) {
        if (x + w > x1 - 0.02) break;
        const p = mesh(new THREE.BoxGeometry(w, h, 0.022), pm, x + w * 0.5, y + h * 0.5, z + 0.03 + (rand() - 0.5) * 0.02);
        p.rotation.y = (rand() - 0.5) * 0.3;
        p.rotation.x = (rand() - 0.5) * 0.08;
        parent.add(p);
        x += w + 0.004;
      }
      x += 0.014;
    }
  }
}

export function buildSariSariStoreEnvironment(): BuiltEnvironment {
  const group = new THREE.Group();
  group.name = "env_sari_sari_store_night";
  const disposables: Disposable[] = [];
  const rand = rng(1017);

  // ---------- Procedural PBR texture sets ----------
  const concrete = createConcreteFloorPBR(5, 4);
  const cinderSide = createCinderBlockPBR("#5c6965", 2.75, 1.75);
  const cinderBack = createCinderBlockPBR("#5c6965", 3.4, 1.75);
  const counterWood = createWoodPlankPBR("#6a4a2e", "#36220f", 3, 1);
  const timber = createWoodPlankPBR("#4f3621", "#24150a", 1, 1);
  const plywood = createPaintedPlywoodPBR("#6b8c7c", "#8a6646", 2, 1);
  const plywoodBack = createPaintedPlywoodPBR("#7a8f86", "#8a6646", 3, 1);
  const corrugated = createCorrugatedMetalPBR(7, 1);
  const dirt = createDirtRoadPBR(12, 12);
  pushPBR(disposables, concrete, cinderSide, cinderBack, counterWood, timber, plywood, plywoodBack, corrugated, dirt);

  const sackTex = createRiceSackTexture();
  const signTex = createStoreSignTexture();
  const clockFaceTex = createAnalogClockFaceTexture(512);
  const ledTex = createSevenSegmentTexture("10:17");
  const labelTexes = createProductLabelTextures(12, 5150);
  disposables.push(sackTex, signTex, clockFaceTex, ledTex, ...labelTexes);

  // ---------- Shared materials ----------
  const floorMat = new THREE.MeshStandardMaterial({
    map: concrete.map,
    roughnessMap: concrete.roughnessMap,
    normalMap: concrete.normalMap,
    normalScale: new THREE.Vector2(0.8, 0.8),
    color: "#8f9399", // darker / greyer worn slab
    roughness: 0.82,
    metalness: 0.04,
  });
  const cinderSideMat = new THREE.MeshStandardMaterial({
    map: cinderSide.map,
    roughnessMap: cinderSide.roughnessMap,
    normalMap: cinderSide.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.9,
  });
  const cinderBackMat = new THREE.MeshStandardMaterial({
    map: cinderBack.map,
    roughnessMap: cinderBack.roughnessMap,
    normalMap: cinderBack.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.9,
  });
  const counterWoodMat = new THREE.MeshStandardMaterial({
    map: counterWood.map,
    roughnessMap: counterWood.roughnessMap,
    normalMap: counterWood.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.68,
  });
  const timberMat = new THREE.MeshStandardMaterial({
    map: timber.map,
    roughnessMap: timber.roughnessMap,
    normalMap: timber.normalMap,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.84,
  });
  const plywoodMat = new THREE.MeshStandardMaterial({
    map: plywood.map,
    roughnessMap: plywood.roughnessMap,
    normalMap: plywood.normalMap,
    normalScale: new THREE.Vector2(0.6, 0.6),
    roughness: 0.78,
  });
  const plywoodBackMat = new THREE.MeshStandardMaterial({
    map: plywoodBack.map,
    roughnessMap: plywoodBack.roughnessMap,
    normalMap: plywoodBack.normalMap,
    normalScale: new THREE.Vector2(0.6, 0.6),
    roughness: 0.8,
  });
  const corrugatedMat = new THREE.MeshStandardMaterial({
    map: corrugated.map,
    roughnessMap: corrugated.roughnessMap,
    normalMap: corrugated.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughness: 0.55,
    metalness: 0.62,
  });
  const dirtMat = new THREE.MeshStandardMaterial({
    map: dirt.map,
    roughnessMap: dirt.roughnessMap,
    normalMap: dirt.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.92,
  });
  const dullMetalMat = new THREE.MeshStandardMaterial({ color: "#6e737a", metalness: 0.78, roughness: 0.48 });
  const wireMat = new THREE.MeshStandardMaterial({ color: "#3e4248", metalness: 0.55, roughness: 0.6 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: "#2a2d33", metalness: 0.7, roughness: 0.45 });
  const blackPlasticMat = new THREE.MeshStandardMaterial({ color: "#15151a", roughness: 0.55, metalness: 0.05 });
  disposables.push(wireMat, floorMat, cinderSideMat, cinderBackMat, counterWoodMat, timberMat, plywoodMat, plywoodBackMat, corrugatedMat, dirtMat, dullMetalMat, darkMetalMat, blackPlasticMat);

  // ---------- 1. Structure ----------
  // Cracked concrete slab (top at y = 0) spanning the stall footprint; raised 10 cm above the dirt road.
  const slab = mesh(new THREE.BoxGeometry(5.6, 0.1, 4.7), floorMat, 0, -0.05, -0.95, "receive");
  slab.name = "floor";
  group.add(slab);

  // Dirt road / yard around & in front of the stall
  const road = mesh(new THREE.PlaneGeometry(70, 70), dirtMat, 0, -0.1, 4, "receive");
  road.rotation.x = -Math.PI / 2;
  group.add(road);

  // Side cinderblock walls (inner faces at x = ±2.6, z from -3.2 to +1.2)
  for (const sx of [-1, 1]) {
    const wall = mesh(new THREE.BoxGeometry(0.2, 2.8, 4.4), cinderSideMat, sx * 2.7, 1.4, -1.0, "receive");
    wall.name = sx < 0 ? "wall_left" : "wall_right";
    group.add(wall);
  }
  // Back wall (front face at z = -2.75): cinderblock lower course + painted plywood upper panel
  const backLower = mesh(new THREE.BoxGeometry(5.6, 1.25, 0.2), cinderBackMat, 0, 0.625, -2.85, "receive");
  group.add(backLower);
  const backUpper = mesh(new THREE.BoxGeometry(5.6, 1.56, 0.2), plywoodBackMat, 0, 2.03, -2.85, "receive");
  group.add(backUpper);
  const backRail = mesh(new THREE.BoxGeometry(5.6, 0.07, 0.03), timberMat, 0, 1.25, -2.735, "none");
  group.add(backRail);

  // Hand-painted "TOMAS STORE" signboard high on the back wall
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.82 });
  disposables.push(signMat);
  const sign = mesh(new THREE.BoxGeometry(1.74, 0.4, 0.035), [plywoodMat, plywoodMat, plywoodMat, plywoodMat, signMat, plywoodMat], -0.5, 2.45, -2.73, "none");
  sign.name = "sign_board";
  group.add(sign);

  // Corrugated metal roof (underside at y = 2.75) with wooden rafters & front fascia
  const roof = mesh(new THREE.BoxGeometry(5.8, 0.05, 4.9), corrugatedMat, 0, 2.775, -0.95, "none");
  roof.receiveShadow = true;
  roof.name = "roof";
  group.add(roof);
  for (const rz of [-2.6, -1.9, -1.2, -0.5, 0.2, 0.9]) {
    const rafter = mesh(new THREE.BoxGeometry(5.6, 0.12, 0.08), timberMat, 0, 2.69, rz, "none");
    rafter.receiveShadow = true;
    group.add(rafter);
  }
  for (const px of [-1.5, 1.5]) {
    const purlin = mesh(new THREE.BoxGeometry(0.07, 0.07, 4.7), timberMat, px, 2.6, -0.95, "none");
    group.add(purlin);
  }
  const fascia = mesh(new THREE.BoxGeometry(5.8, 0.24, 0.05), timberMat, 0, 2.63, 1.45, "none");
  group.add(fascia);

  // ---------- 2. Counter ----------
  const counter = new THREE.Group();
  counter.name = "counter";
  counter.position.set(0, 0, -1.45);
  const counterBody = mesh(new THREE.BoxGeometry(2.4, 0.95, 0.56), plywoodMat, 0, 0.475, 0);
  counter.add(counterBody);
  const counterTop = mesh(new THREE.BoxGeometry(2.56, 0.05, 0.72), counterWoodMat, 0, STORE_COUNTER_TOP_Y - 0.025, 0);
  counter.add(counterTop);
  // Timber trim strips on the painted front face
  for (const ty of [0.07, 0.9]) counter.add(mesh(new THREE.BoxGeometry(2.42, 0.06, 0.03), timberMat, 0, ty, 0.285, "none"));
  for (const tx of [-1.19, -0.4, 0.4, 1.19]) counter.add(mesh(new THREE.BoxGeometry(0.05, 0.9, 0.03), timberMat, tx, 0.48, 0.285, "none"));
  // Low inner shelf behind counter (visible between counter and back shelves from above)
  counter.add(mesh(new THREE.BoxGeometry(2.3, 0.03, 0.4), plywoodMat, 0, 0.55, -0.1, "receive"));
  group.add(counter);

  // Half-open steel wire grille above the counter (y 1.6 -> 2.6), side guide channels to the roof
  const grille = new THREE.Group();
  grille.name = "grille";
  grille.position.set(0, 0, -1.45);
  for (const gx of [-1.26, 1.26]) grille.add(mesh(new THREE.BoxGeometry(0.06, 1.75, 0.06), darkMetalMat, gx, 1.875, 0, "cast"));
  for (const gy of [1.6, 2.6]) grille.add(mesh(new THREE.BoxGeometry(2.52, 0.04, 0.04), darkMetalMat, 0, gy, 0, "cast"));
  const wireV = new THREE.CylinderGeometry(0.0038, 0.0038, 1.0, 6);
  const wireH = new THREE.CylinderGeometry(0.0038, 0.0038, 2.48, 6);
  disposables.push(wireV, wireH);
  for (let i = 0; i <= 19; i++) {
    const w = mesh(wireV, wireMat, -1.1875 + i * 0.125, 2.1, 0, "cast");
    grille.add(w);
  }
  for (let j = 1; j < 4; j++) {
    const w = mesh(wireH, wireMat, 0, 1.6 + j * 0.25, 0, "cast");
    w.rotation.z = Math.PI / 2;
    grille.add(w);
  }
  group.add(grille);

  // ---------- Goods materials kit (shared by counter props, shelves, crates, sachets) ----------
  const canTopMat = new THREE.MeshStandardMaterial({ color: "#b9bcc2", metalness: 0.85, roughness: 0.32 });
  const labelMats = labelTexes.map((t) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.62, metalness: 0.02 }));
  const bottleMats = ["#2a140a", "#1d6b2f", "#d2641a", "#7a1e22", "#c7c9a8", "#2a3f8f"].map(
    (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.12, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: 1.3 })
  );
  const capMats = ["#c8c8cc", "#d02a2a", "#e8c22a", "#1f1f24", "#2d6dc9"].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: 0.3 }));
  const pouchMats = ["#c93a24", "#2a66bd", "#d9a21f", "#2f8f40", "#cf4e8e", "#1e1e22", "#6d3590", "#178c94"].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.38, metalness: 0.22 })
  );
  disposables.push(canTopMat, ...labelMats, ...bottleMats, ...capMats, ...pouchMats);
  const kit: GoodsKit = { rand, labelMats, canTopMat, bottleMats, capMats, pouchMats };

  // ---------- Counter props ----------
  const ctY = STORE_COUNTER_TOP_Y;
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: "#dfeee8",
    transparent: true,
    opacity: 0.3,
    roughness: 0.05,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.6,
    depthWrite: false,
  });
  disposables.push(glassMat);
  const candyColors = ["#e23b3b", "#f2c330", "#2d9bd8", "#3fb24a", "#f08a2c", "#e864b8", "#f5f0dc"];
  const candyGeo = new THREE.SphereGeometry(0.017, 10, 8);
  disposables.push(candyGeo);
  const lidMats = [
    new THREE.MeshStandardMaterial({ color: "#c0242a", roughness: 0.45 }),
    new THREE.MeshStandardMaterial({ color: "#2756a8", roughness: 0.45 }),
    new THREE.MeshStandardMaterial({ color: "#e0b22a", roughness: 0.45 }),
  ];
  disposables.push(...lidMats);
  const jarSpecs: Array<[number, number, number]> = [
    [-0.62, -1.56, 0],
    [-0.4, -1.58, 1],
    [-0.18, -1.55, 2],
  ];
  for (const [jx, jz, li] of jarSpecs) {
    const jar = new THREE.Group();
    jar.position.set(jx, ctY, jz);
    const r = 0.082;
    const h = 0.22;
    // Candies inside (opaque, drawn before the translucent glass)
    const n = 16 + Math.floor(rand() * 6);
    for (let i = 0; i < n; i++) {
      const a = rand() * Math.PI * 2;
      const rr = rand() * (r - 0.024);
      const cm = new THREE.MeshStandardMaterial({ color: candyColors[Math.floor(rand() * candyColors.length)], roughness: 0.25 });
      disposables.push(cm);
      const c = mesh(candyGeo, cm, Math.cos(a) * rr, 0.02 + rand() * 0.14, Math.sin(a) * rr, "none");
      jar.add(c);
    }
    const glass = mesh(new THREE.CylinderGeometry(r, r * 0.96, h, 22, 1, true), glassMat, 0, h * 0.5, 0, "cast");
    glass.renderOrder = 3;
    jar.add(glass);
    const base = mesh(new THREE.CylinderGeometry(r * 0.96, r * 0.96, 0.012, 22), glassMat, 0, 0.006, 0, "none");
    jar.add(base);
    const lid = mesh(new THREE.CylinderGeometry(r * 1.04, r * 1.04, 0.028, 22), lidMats[li], 0, h + 0.014, 0, "cast");
    jar.add(lid);
    group.add(jar);
  }

  // Egg trays (two stacked, top one filled with brown eggs) at the counter's left end
  const trayMat = new THREE.MeshStandardMaterial({ color: "#8c7b66", roughness: 0.95 });
  const eggMat = new THREE.MeshStandardMaterial({ color: "#c9ad86", roughness: 0.6 });
  disposables.push(trayMat, eggMat);
  const eggsGroup = new THREE.Group();
  eggsGroup.position.set(-0.98, ctY, -1.5);
  eggsGroup.rotation.y = 0.12;
  eggsGroup.add(mesh(new THREE.BoxGeometry(0.3, 0.03, 0.3), trayMat, 0, 0.015, 0));
  eggsGroup.add(mesh(new THREE.BoxGeometry(0.3, 0.03, 0.3), trayMat, 0, 0.045, 0));
  const eggGeo = new THREE.SphereGeometry(0.021, 12, 10);
  eggGeo.scale(1, 1.22, 1);
  disposables.push(eggGeo);
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 5; j++) {
      const e = mesh(eggGeo, eggMat, -0.11 + i * 0.055, 0.06 + 0.021, -0.11 + j * 0.055, "cast");
      eggsGroup.add(e);
    }
  }
  group.add(eggsGroup);

  // Red LED digital clock reading 10:17 (named "digital_clock"), tilted to face the camera
  const digital = new THREE.Group();
  digital.name = "digital_clock";
  digital.position.set(0.1, ctY, -1.34);
  digital.rotation.x = -0.2;
  digital.rotation.y = -0.08;
  digital.add(mesh(new THREE.BoxGeometry(0.27, 0.105, 0.075), blackPlasticMat, 0, 0.0525, 0, "cast"));
  const ledMat = new THREE.MeshStandardMaterial({
    color: "#000000",
    map: ledTex,
    emissive: "#ff3a22",
    emissiveMap: ledTex,
    emissiveIntensity: 2.8,
    roughness: 0.3,
  });
  disposables.push(ledMat);
  const ledFace = mesh(new THREE.PlaneGeometry(0.23, 0.082), ledMat, 0, 0.056, 0.038, "none");
  ledFace.name = "digital_clock_face";
  digital.add(ledFace);
  group.add(digital);

  // Small mechanical weighing scale
  const scale = new THREE.Group();
  scale.position.set(0.5, ctY, -1.52);
  const scaleMat = new THREE.MeshStandardMaterial({ color: "#d8dde0", metalness: 0.6, roughness: 0.35 });
  const scaleRed = new THREE.MeshStandardMaterial({ color: "#b8282a", metalness: 0.3, roughness: 0.4 });
  disposables.push(scaleMat, scaleRed);
  scale.add(mesh(new THREE.BoxGeometry(0.22, 0.08, 0.18), scaleRed, 0, 0.04, 0));
  scale.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 20), scaleRed, 0, 0.165, 0.0, "cast"));
  scale.add(mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.1, 10), scaleMat, 0, 0.12, 0, "none"));
  scale.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.012, 24), scaleMat, 0, 0.19, 0, "cast"));
  const dial = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 20), scaleMat, 0, 0.1, 0.085, "none");
  dial.rotation.x = Math.PI / 2;
  scale.add(dial);
  const dialFace = mesh(new THREE.CircleGeometry(0.052, 20), new THREE.MeshStandardMaterial({ color: "#cfcbc0", roughness: 0.6 }), 0, 0.1, 0.096, "none");
  disposables.push(dialFace.material as THREE.Material);
  scale.add(dialFace);
  const needle = mesh(new THREE.BoxGeometry(0.004, 0.045, 0.003), scaleRed, 0, 0.115, 0.098, "none");
  needle.rotation.z = -0.5;
  scale.add(needle);
  group.add(scale);

  // Tin can of ballpens
  const penCan = new THREE.Group();
  penCan.position.set(0.8, ctY, -1.5);
  penCan.add(mesh(new THREE.CylinderGeometry(0.04, 0.038, 0.11, 18), canTopMat, 0, 0.055, 0));
  const penColors = ["#1d4fc0", "#c92a2a", "#1a1a1e", "#1d8a3c", "#e1b623"];
  for (let i = 0; i < 7; i++) {
    const pm = new THREE.MeshStandardMaterial({ color: penColors[i % penColors.length], roughness: 0.35 });
    disposables.push(pm);
    const pen = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.15, 6), pm, (rand() - 0.5) * 0.045, 0.14, (rand() - 0.5) * 0.045, "none");
    pen.rotation.set((rand() - 0.5) * 0.5, 0, (rand() - 0.5) * 0.5);
    penCan.add(pen);
  }
  group.add(penCan);

  // A couple of loose items on the counter (notebook "listahan" + coins)
  const noteMat = new THREE.MeshStandardMaterial({ color: "#5a6ea8", roughness: 0.7 });
  disposables.push(noteMat);
  const notebook = mesh(new THREE.BoxGeometry(0.16, 0.014, 0.22), noteMat, -0.85, ctY + 0.007, -1.25);
  notebook.rotation.y = -0.3;
  group.add(notebook);

  // ---------- 3. Shelves ----------
  // Back-wall shelf unit (x -2.3..0.3, 4 shelves, low enough that the clocks above stay unobstructed)
  const shelfBack = new THREE.Group();
  shelfBack.name = "shelf_back";
  shelfBack.position.set(-1.0, 0, -2.56);
  const sbW = 2.6;
  for (const ux of [-sbW / 2, -sbW / 6, sbW / 6, sbW / 2]) shelfBack.add(mesh(new THREE.BoxGeometry(0.04, 1.5, 0.36), plywoodMat, ux, 0.75, 0));
  for (const sy of [0.3, 0.68, 1.06, 1.44]) {
    shelfBack.add(mesh(new THREE.BoxGeometry(sbW, 0.03, 0.36), plywoodMat, 0, sy, 0));
    fillShelf(shelfBack, kit, -sbW / 2 + 0.03, sbW / 2 - 0.03, sy + 0.015, 0.0, 0.34);
  }
  // Toe kick
  shelfBack.add(mesh(new THREE.BoxGeometry(sbW, 0.28, 0.33), plywoodMat, 0, 0.14, 0, "receive"));
  group.add(shelfBack);

  // Tall free-standing right shelf unit (x 0.45..1.95 at z = -2.0, 6 shelves, with plywood back panel)
  const shelfRight = new THREE.Group();
  shelfRight.name = "shelf_right";
  shelfRight.position.set(1.2, 0, -2.0);
  const srW = 1.5;
  for (const ux of [-srW / 2, 0, srW / 2]) shelfRight.add(mesh(new THREE.BoxGeometry(0.04, 2.2, 0.4), plywoodMat, ux, 1.1, 0));
  shelfRight.add(mesh(new THREE.BoxGeometry(srW + 0.04, 2.2, 0.02), plywoodMat, 0, 1.1, -0.19));
  for (const sy of [0.26, 0.64, 1.02, 1.4, 1.78]) {
    shelfRight.add(mesh(new THREE.BoxGeometry(srW, 0.03, 0.4), plywoodMat, 0, sy, 0));
    fillShelf(shelfRight, kit, -srW / 2 + 0.03, srW / 2 - 0.03, sy + 0.015, 0.02, 0.36);
  }
  shelfRight.add(mesh(new THREE.BoxGeometry(srW, 0.03, 0.4), plywoodMat, 0, 2.18, 0));
  group.add(shelfRight);
  // Delivery cartons stacked on the floor between the right shelf and the right wall
  let cartonY = 0;
  for (let i = 0; i < 3; i++) {
    const w = 0.42 - i * 0.05;
    const h = 0.2 + rand() * 0.08;
    const b = mesh(new THREE.BoxGeometry(w, h, 0.34), labelMats[(i * 3 + 1) % labelMats.length], 2.25, cartonY + h * 0.5, -2.45);
    b.rotation.y = (rand() - 0.5) * 0.25;
    group.add(b);
    cartonY += h;
  }

  // Rice sacks on the floor at the back-left (two stacked + one upright)
  const sackMat = new THREE.MeshStandardMaterial({ map: sackTex, roughness: 0.92 });
  disposables.push(sackMat);
  const sackGeo = new THREE.SphereGeometry(0.5, 22, 16);
  disposables.push(sackGeo);
  const sackSpecs: Array<[number, number, number, number, number, number, number]> = [
    [-1.75, 0.17, -2.2, 0.62, 0.34, 0.44, 0.1],
    [-1.72, 0.49, -2.18, 0.58, 0.31, 0.42, -0.18],
    [-2.25, 0.3, -1.6, 0.36, 0.6, 0.3, 0.3],
  ];
  for (const [x, y, z, sx, sy, sz, ry] of sackSpecs) {
    const s = mesh(sackGeo, sackMat, x, y, z);
    s.scale.set(sx, sy, sz);
    s.rotation.y = ry;
    group.add(s);
  }
  // Tied-off sack necks
  const neckMat = new THREE.MeshStandardMaterial({ color: "#a8a08e", roughness: 0.95 });
  disposables.push(neckMat);
  group.add(mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.1, 10), neckMat, -2.25, 0.93, -1.6, "cast"));

  // ---------- Hanging "tingi" sachet strips on a bamboo pole slung behind the grille ----------
  const strips = new THREE.Group();
  strips.name = "sachet_strips";
  const poleMat = new THREE.MeshStandardMaterial({ color: "#a08a52", roughness: 0.75 });
  disposables.push(poleMat);
  const bamboo = mesh(new THREE.CylinderGeometry(0.022, 0.022, 3.4, 10), poleMat, 0, 2.5, -1.7, "cast");
  bamboo.rotation.z = Math.PI / 2;
  strips.add(bamboo);
  for (const hx of [-1.5, 1.5]) strips.add(mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.18, 6), wireMat, hx, 2.6, -1.7, "none"));
  const stripXs = [-1.3, -1.0, -0.3, 0.42, 0.72, 1.02, 1.32];
  const sachetGeo = new THREE.BoxGeometry(0.075, 0.095, 0.012);
  const sachetLabelGeo = new THREE.BoxGeometry(0.046, 0.034, 0.013);
  disposables.push(sachetGeo, sachetLabelGeo);
  const sachetLabelMat = new THREE.MeshStandardMaterial({ color: "#cdc8bc", roughness: 0.42, metalness: 0.1 });
  const hookMat = dullMetalMat;
  disposables.push(sachetLabelMat);
  for (let s = 0; s < stripXs.length; s++) {
    const strip = new THREE.Group();
    strip.name = `sachet_strip_${s}`;
    strip.position.set(stripXs[s], 2.49, -1.7 + (rand() - 0.5) * 0.05);
    strip.rotation.y = (rand() - 0.5) * 0.5;
    strip.rotation.z = (rand() - 0.5) * 0.06;
    const hook = mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.08, 6), hookMat, 0, -0.04, 0, "none");
    strip.add(hook);
    const count = 10 + Math.floor(rand() * 5);
    // Explicit per-strip wrap colors (darkest strips nearest the fluorescent so nothing but lamps blooms)
    const stripColorIdx = [5, 2, 1, 4, 3, 0, 6];
    const mainMat = pouchMats[stripColorIdx[s % stripColorIdx.length]];
    const altMat = pouchMats[(stripColorIdx[s % stripColorIdx.length] + 3) % pouchMats.length];
    for (let i = 0; i < count; i++) {
      const y = -0.08 - i * 0.104 - 0.05;
      const sm = rand() > 0.82 ? altMat : mainMat;
      const sachet = mesh(sachetGeo, sm, (rand() - 0.5) * 0.012, y, 0, "cast");
      sachet.rotation.y = (rand() - 0.5) * 0.28;
      sachet.rotation.z = (rand() - 0.5) * 0.08;
      strip.add(sachet);
      const lab = mesh(sachetLabelGeo, sachetLabelMat, sachet.position.x, y + 0.004, 0.001, "none");
      lab.rotation.copy(sachet.rotation);
      strip.add(lab);
    }
    strips.add(strip);
  }
  group.add(strips);

  // ---------- Soft-drink crates (right), chest cooler (left), bench (outside) ----------
  const crates = new THREE.Group();
  crates.name = "crates";
  crates.position.set(1.9, 0, -0.9);
  const crateColors = ["#c2272b", "#d9b22a", "#2a4fa8"];
  for (let i = 0; i < 3; i++) {
    const cm = new THREE.MeshStandardMaterial({ color: crateColors[i % 3], roughness: 0.5 });
    disposables.push(cm);
    const c = new THREE.Group();
    c.position.y = i * 0.3;
    c.rotation.y = (rand() - 0.5) * 0.3;
    c.add(mesh(new THREE.BoxGeometry(0.44, 0.02, 0.3), cm, 0, 0.01, 0));
    for (const px of [-0.205, 0.205]) for (const pz of [-0.135, 0.135]) c.add(mesh(new THREE.BoxGeometry(0.03, 0.3, 0.03), cm, px, 0.15, pz));
    for (const sy of [0.08, 0.17, 0.27]) {
      for (const pz of [-0.142, 0.142]) c.add(mesh(new THREE.BoxGeometry(0.44, 0.03, 0.014), cm, 0, sy, pz));
      for (const px of [-0.212, 0.212]) c.add(mesh(new THREE.BoxGeometry(0.014, 0.03, 0.3), cm, px, sy, 0));
    }
    // Bottles inside the lowest crate
    if (i === 0) {
      for (let bx = 0; bx < 4; bx++) {
        for (let bz = 0; bz < 3; bz++) {
          const b = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 10), bottleMats[(bx + bz) % bottleMats.length], -0.15 + bx * 0.1, 0.13, -0.09 + bz * 0.09, "none");
          c.add(b);
        }
      }
    }
    crates.add(c);
  }
  group.add(crates);

  const cooler = new THREE.Group();
  cooler.name = "cooler";
  cooler.position.set(-1.9, 0, -0.7);
  cooler.rotation.y = 0.18;
  const coolerRed = new THREE.MeshStandardMaterial({ color: "#b8232a", roughness: 0.42 });
  const coolerWhite = new THREE.MeshStandardMaterial({ color: "#cfd2d0", roughness: 0.45 });
  disposables.push(coolerRed, coolerWhite);
  cooler.add(mesh(new THREE.BoxGeometry(0.78, 0.42, 0.44), coolerRed, 0, 0.21, 0));
  cooler.add(mesh(new THREE.BoxGeometry(0.8, 0.1, 0.46), coolerWhite, 0, 0.47, 0));
  cooler.add(mesh(new THREE.BoxGeometry(0.3, 0.03, 0.05), coolerWhite, 0, 0.535, 0.2, "none"));
  cooler.add(mesh(new THREE.BoxGeometry(0.8, 0.05, 0.46), coolerWhite, 0, 0.03, 0, "none"));
  group.add(cooler);

  const bench = new THREE.Group();
  bench.name = "bench";
  bench.position.set(-1.6, 0, 1.3);
  bench.rotation.y = 0.14;
  bench.add(mesh(new THREE.BoxGeometry(1.3, 0.05, 0.32), timberMat, 0, STORE_BENCH_SEAT_Y - 0.025, 0));
  for (const lx of [-0.55, 0.55]) {
    bench.add(mesh(new THREE.BoxGeometry(0.06, 0.44, 0.3), timberMat, lx, 0.22, 0));
  }
  bench.add(mesh(new THREE.BoxGeometry(1.1, 0.06, 0.05), timberMat, 0, 0.14, 0, "cast"));
  group.add(bench);

  // ---------- 4. Clocks (story-critical) ----------
  const clockRimDark = new THREE.MeshStandardMaterial({ color: "#1c1c22", roughness: 0.4, metalness: 0.25 });
  const clockRimCream = new THREE.MeshStandardMaterial({ color: "#c9bfa6", roughness: 0.55 });
  disposables.push(clockRimDark, clockRimCream);
  const wallClock = buildAnalogClock(0.22, clockFaceTex, clockRimDark, "round", 252);
  wallClock.name = "wall_clock";
  wallClock.position.set(-0.85, 1.98, -2.735);
  group.add(wallClock);

  // Second (smaller) analog clock: cheap cream square kitchen clock. Mounted on the back wall at x = +0.12
  // (NOT the x = -2.6 side wall: a 9:16 frame from x = 0 looking toward -z can never see that wall).
  const kitchenClock = buildAnalogClock(0.125, clockFaceTex, clockRimCream, "square", 108, "#a7a194");
  kitchenClock.name = "kitchen_clock";
  kitchenClock.position.set(0.12, 1.95, -2.735);
  group.add(kitchenClock);

  // ---------- Outside: distant house silhouettes, utility pole, moon, sky ----------
  group.add(buildNightSky(disposables));
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.1, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.85, 2.1), fog: false }));
  moon.name = "moon";
  moon.position.set(4, 14, 48);
  disposables.push(moon.material as THREE.Material, moon.geometry);
  group.add(moon);

  const houseMat = new THREE.MeshStandardMaterial({ color: "#141821", roughness: 1.0 });
  const houseMat2 = new THREE.MeshStandardMaterial({ color: "#1b202b", roughness: 1.0 });
  const windowMat = new THREE.MeshStandardMaterial({ color: "#000000", emissive: "#ffb060", emissiveIntensity: 1.25 });
  disposables.push(houseMat, houseMat2, windowMat);
  const streetWindows = new THREE.Group();
  streetWindows.name = "street_windows";
  const houseSpecs: Array<[number, number, number, number, number]> = [
    [-13, 19.5, 4.6, 3.0, 3.5],
    [-8.0, 21.0, 3.8, 2.6, 3.2],
    [-3.4, 22.5, 4.8, 3.4, 3.0],
    [1.6, 20.5, 3.4, 2.5, 3.4],
    [5.8, 22.0, 4.4, 3.1, 3.6],
    [10.4, 20.0, 3.8, 2.8, 3.0],
    [-18.5, 24, 5.2, 3.8, 4.0],
    [16.2, 24.5, 5.4, 3.4, 4.2],
    [-1.0, 27.0, 6.0, 4.2, 4.0],
  ];
  for (let i = 0; i < houseSpecs.length; i++) {
    const [hx, hz, w, h, d] = houseSpecs[i];
    const house = mesh(new THREE.BoxGeometry(w, h, d), i % 2 ? houseMat : houseMat2, hx, h * 0.5 - 0.1, hz, "none");
    group.add(house);
    const roofBox = mesh(new THREE.BoxGeometry(w + 0.4, 0.12, d + 0.4), houseMat, hx, h - 0.1, hz, "none");
    group.add(roofBox);
    if (i % 3 !== 1) {
      const win = mesh(new THREE.PlaneGeometry(0.5, 0.6), windowMat, hx + (i % 2 ? 0.8 : -0.9), h * 0.45, hz - d * 0.5 - 0.01, "none");
      win.rotation.y = Math.PI;
      streetWindows.add(win);
    }
  }
  // Lone distant street lamp (warm bokeh dot down the road)
  const streetLampMat = new THREE.MeshStandardMaterial({ color: "#ffe6b0", emissive: "#ffb860", emissiveIntensity: 3.0 });
  disposables.push(streetLampMat);
  const streetLamp = mesh(new THREE.SphereGeometry(0.12, 10, 8), streetLampMat, 4.2, 5.2, 17, "none");
  streetWindows.add(streetLamp);
  const streetLampLight = new THREE.PointLight("#ffb860", 6, 12, 1.8);
  streetLampLight.position.set(4.2, 5.0, 17);
  streetWindows.add(streetLampLight);
  group.add(streetWindows);

  const pole = mesh(new THREE.CylinderGeometry(0.09, 0.13, 7.5, 10), new THREE.MeshStandardMaterial({ color: "#2a2622", roughness: 0.95 }), 3.4, 3.65, 3.6, "none");
  disposables.push(pole.material as THREE.Material);
  group.add(pole);
  group.add(mesh(new THREE.BoxGeometry(1.4, 0.1, 0.1), timberMat, 3.4, 6.6, 3.6, "none"));

  // ---------- 5. Lights ----------
  // Practical lamps: every EMISSIVE lamp mesh lives in Group "store_lamps" (dim emissiveIntensity in the BLACKOUT)
  const storeLamps = new THREE.Group();
  storeLamps.name = "store_lamps";

  // Fluorescent tube (1.2 m) under a metal reflector at (0, 2.5, -1.1)
  const reflector = mesh(new THREE.BoxGeometry(1.32, 0.07, 0.16), dullMetalMat, 0, 2.565, -1.1, "none");
  group.add(reflector);
  for (const ex of [-0.64, 0.64]) group.add(mesh(new THREE.BoxGeometry(0.04, 0.09, 0.14), darkMetalMat, ex, 2.52, -1.1, "none"));
  const tubeMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    emissive: new THREE.Color(1.7, 2.0, 1.85),
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });
  disposables.push(tubeMat);
  const tube = mesh(new THREE.CylinderGeometry(0.019, 0.019, 1.2, 14), tubeMat, 0, 2.5, -1.1, "none");
  tube.rotation.z = Math.PI / 2;
  tube.name = "fluorescent_tube";
  storeLamps.add(tube);

  // Warm bare bulb over the tall right shelf at (1.0, 2.4, -2.3) on a cord
  const cord = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.26, 6), blackPlasticMat, 1.0, 2.58, -2.3, "none");
  group.add(cord);
  group.add(mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.05, 10), blackPlasticMat, 1.0, 2.445, -2.3, "none"));
  const bulbMat = new THREE.MeshStandardMaterial({ color: "#fff1d6", emissive: "#ffb060", emissiveIntensity: 3.4, roughness: 0.3 });
  disposables.push(bulbMat);
  const bulb = mesh(new THREE.SphereGeometry(0.034, 16, 12), bulbMat, 1.0, 2.4, -2.3, "none");
  bulb.scale.set(1, 1.2, 1);
  bulb.name = "shelf_bulb";
  storeLamps.add(bulb);
  group.add(storeLamps);

  const storeLight = new THREE.PointLight("#d8ffe8", 12, 9, 1.6);
  storeLight.name = "store_light";
  storeLight.position.set(0, 2.42, -1.1);
  group.add(storeLight);

  const shelfLight = new THREE.PointLight("#ffb060", 5, 7, 1.7);
  shelfLight.name = "shelf_light";
  shelfLight.position.set(1.0, 2.34, -2.3);
  group.add(shelfLight);

  // OFF emergency glow (phone / candle) the Act turns on during the blackout
  const emergencyGlow = new THREE.PointLight("#ffa050", 0, 5, 1.7);
  emergencyGlow.name = "emergency_glow";
  emergencyGlow.position.set(0.2, 1.3, 0.3);
  group.add(emergencyGlow);

  // Cool dim night fill from the open street side (shadow-casting)
  const nightFill = new THREE.DirectionalLight("#8ea2d8", 0.55);
  nightFill.name = "night_fill";
  nightFill.position.set(1.5, 4.5, 7);
  nightFill.target.position.set(0, 0.8, -1);
  nightFill.castShadow = true;
  nightFill.shadow.mapSize.set(2048, 2048);
  nightFill.shadow.camera.near = 0.5;
  nightFill.shadow.camera.far = 24;
  nightFill.shadow.camera.left = -8;
  nightFill.shadow.camera.right = 8;
  nightFill.shadow.camera.top = 8;
  nightFill.shadow.camera.bottom = -8;
  nightFill.shadow.bias = -0.0005;
  nightFill.shadow.normalBias = 0.03;
  nightFill.shadow.radius = 3;
  group.add(nightFill);
  group.add(nightFill.target);

  const hemi = new THREE.HemisphereLight("#1c2230", "#0d0a08", 0.6);
  hemi.name = "hemi";
  group.add(hemi);

  // Main shadow caster for the 2D character cards
  const keyLightPos = new THREE.Vector3(-1.6, 3.6, 1.9);
  const keyLight = new THREE.DirectionalLight("#e6fff2", 1.7);
  keyLight.name = "key_light";
  keyLight.position.copy(keyLightPos);
  keyLight.target.position.set(0.1, 0.9, 0.1);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 20;
  keyLight.shadow.camera.left = -7;
  keyLight.shadow.camera.right = 7;
  keyLight.shadow.camera.top = 7;
  keyLight.shadow.camera.bottom = -7;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.025;
  keyLight.shadow.radius = 2.4;
  group.add(keyLight);
  group.add(keyLight.target);

  return {
    group,
    keyLightPos,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
