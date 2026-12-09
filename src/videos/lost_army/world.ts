// 3D desert worlds for "The Army That Vanished in the Desert".
// STRICT VISUAL SPLIT: every surface here is PBR-lit 3D with ZERO outlines; only the 2D character cards carry ink.
import * as THREE from "three";
import { createSandPBR, createSandstonePBR, PBRMapSet } from "../../scenes/pbrTextures";

export type LightPresetName = "day" | "golden" | "storm" | "bluehour" | "dusty";

export interface LightPreset {
  sunColor: string;
  sunIntensity: number;
  /** Sun azimuth (deg, 0 = +z toward default camera, 90 = +x) and elevation (deg). */
  az: number;
  el: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  skyTop: string;
  skyHorizon: string;
  sunDisc: string;
  fogNear: number;
  fogFar: number;
  /** 2D card shading for this light. */
  card: {
    litColor: string;
    shadowColor: string;
    headShade: number;
    torsoShade: number;
    rimColor?: string;
    rimStrength?: number;
    ambientTint?: string;
    ambientBlend?: number;
    tint: number;
  };
  envTop: string;
  envHorizon: string;
  envGround: string;
}

export const LIGHTS: Record<LightPresetName, LightPreset> = {
  day: {
    sunColor: "#fff0d8",
    sunIntensity: 3.1,
    az: 60,
    el: 50,
    hemiSky: "#a8c8f0",
    hemiGround: "#c79a62",
    hemiIntensity: 1.05,
    skyTop: "#3d7ccc",
    skyHorizon: "#d9e2e6",
    sunDisc: "#fff6e0",
    fogNear: 45,
    fogFar: 260,
    card: {
      litColor: "#fff4dc",
      shadowColor: "#5a6a9a",
      headShade: 0.2,
      torsoShade: 0.36,
      rimColor: "#fff1c8",
      rimStrength: 0.2,
      ambientTint: "#ffe2b0",
      ambientBlend: 0.03,
      tint: 1.06,
    },
    envTop: "#4f86cf",
    envHorizon: "#e2e4dc",
    envGround: "#b98d5a",
  },
  golden: {
    sunColor: "#ffb46b",
    sunIntensity: 3.4,
    az: 200,
    el: 10,
    hemiSky: "#8e86b8",
    hemiGround: "#a66d45",
    hemiIntensity: 0.95,
    skyTop: "#6a5a9a",
    skyHorizon: "#ffc47c",
    sunDisc: "#ffd9a0",
    fogNear: 30,
    fogFar: 240,
    card: {
      litColor: "#ffd9a0",
      shadowColor: "#4a3f86",
      headShade: 0.28,
      torsoShade: 0.44,
      rimColor: "#ffb15a",
      rimStrength: 0.62,
      ambientTint: "#ffb36b",
      ambientBlend: 0.07,
      tint: 1.03,
    },
    envTop: "#6a5a9a",
    envHorizon: "#ffc47c",
    envGround: "#8a5a3a",
  },
  storm: {
    sunColor: "#e0a060",
    sunIntensity: 2.2,
    az: 210,
    el: 30,
    hemiSky: "#c99a64",
    hemiGround: "#7a4e2c",
    hemiIntensity: 1.0,
    skyTop: "#9a6a3c",
    skyHorizon: "#d8a066",
    sunDisc: "#ffd8a0",
    fogNear: 30,
    fogFar: 220,
    card: {
      litColor: "#ffd8a8",
      shadowColor: "#6a4426",
      headShade: 0.3,
      torsoShade: 0.46,
      rimColor: "#ffb070",
      rimStrength: 0.35,
      ambientTint: "#b0743c",
      ambientBlend: 0.1,
      tint: 1.0,
    },
    envTop: "#9a6a3c",
    envHorizon: "#d8a066",
    envGround: "#6a4426",
  },
  bluehour: {
    sunColor: "#9ab0ff",
    sunIntensity: 0.9,
    az: 230,
    el: 22,
    hemiSky: "#5a6ab0",
    hemiGround: "#4a3040",
    hemiIntensity: 0.75,
    skyTop: "#1c2654",
    skyHorizon: "#c97a62",
    sunDisc: "#ffb08a",
    fogNear: 20,
    fogFar: 160,
    card: {
      litColor: "#ffc890",
      shadowColor: "#26306a",
      headShade: 0.32,
      torsoShade: 0.5,
      rimColor: "#ff9a40",
      rimStrength: 0.7,
      ambientTint: "#3a4a90",
      ambientBlend: 0.1,
      tint: 0.98,
    },
    envTop: "#1c2654",
    envHorizon: "#c97a62",
    envGround: "#2a1e2a",
  },
  dusty: {
    sunColor: "#ffe4c0",
    sunIntensity: 2.4,
    az: 70,
    el: 36,
    hemiSky: "#d8c8b0",
    hemiGround: "#b08a5c",
    hemiIntensity: 1.1,
    skyTop: "#a8a0a0",
    skyHorizon: "#e8d4b4",
    sunDisc: "#fff0d8",
    fogNear: 25,
    fogFar: 180,
    card: {
      litColor: "#fff0d8",
      shadowColor: "#7a6a6a",
      headShade: 0.22,
      torsoShade: 0.38,
      ambientTint: "#e0c8a0",
      ambientBlend: 0.05,
      tint: 1.02,
    },
    envTop: "#a8a0a0",
    envHorizon: "#e8d4b4",
    envGround: "#b08a5c",
  },
};

export function sunDirection(p: LightPreset): THREE.Vector3 {
  const az = THREE.MathUtils.degToRad(p.az);
  const el = THREE.MathUtils.degToRad(p.el);
  return new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
}

export interface WorldBuilt {
  group: THREE.Group;
  keyLightPos: THREE.Vector3;
  preset: LightPreset;
  /** Per-frame animation (storm, banners, flames, burial...). */
  update: (frame: number, camera: THREE.Camera) => void;
  /** Fog / background state may change per frame (storm). */
  fogColor: THREE.Color;
  fogNear: number;
  fogFar: number;
  dispose: () => void;
}

// ---------------------------------------------------------------------------------------------
// Shared resources
// ---------------------------------------------------------------------------------------------
class Kit {
  disposables: Array<{ dispose: () => void }> = [];
  track<T extends { dispose: () => void }>(x: T): T {
    this.disposables.push(x);
    return x;
  }
  pbr(set: PBRMapSet, extra: THREE.MeshStandardMaterialParameters = {}) {
    this.track(set.map);
    this.track(set.roughnessMap);
    this.track(set.normalMap);
    return this.track(
      new THREE.MeshStandardMaterial({
        map: set.map,
        roughnessMap: set.roughnessMap,
        normalMap: set.normalMap,
        roughness: 0.9,
        ...extra,
      })
    );
  }
  std(p: THREE.MeshStandardMaterialParameters) {
    return this.track(new THREE.MeshStandardMaterial(p));
  }
  dispose() {
    this.disposables.forEach((d) => d.dispose());
  }
}

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, cast = true, recv = true): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast;
  m.receiveShadow = recv;
  return m;
}

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------------------------
// Sky dome with sun glow
// ---------------------------------------------------------------------------------------------
function buildSky(kit: Kit, p: LightPreset): { mesh: THREE.Mesh; mat: THREE.ShaderMaterial } {
  const mat = kit.track(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTop: { value: new THREE.Color(p.skyTop) },
        uHorizon: { value: new THREE.Color(p.skyHorizon) },
        uSun: { value: new THREE.Color(p.sunDisc) },
        uSunDir: { value: sunDirection(p) },
        uHaze: { value: new THREE.Color(p.skyHorizon) },
        uHazeAmt: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_Position = p.xyww;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uSun; uniform vec3 uSunDir;
        uniform vec3 uHaze; uniform float uHazeAmt;
        varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uTop, pow(smoothstep(0.0, 0.75, h), 0.7));
          float s = max(dot(d, normalize(uSunDir)), 0.0);
          col += uSun * (pow(s, 900.0) * 2.4 + pow(s, 24.0) * 0.28 + pow(s, 4.0) * 0.08);
          col = mix(col, uHaze, uHazeAmt);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  const m = new THREE.Mesh(kit.track(new THREE.SphereGeometry(400, 32, 20)), mat);
  m.frustumCulled = false;
  m.renderOrder = -100;
  return { mesh: m, mat };
}

// ---------------------------------------------------------------------------------------------
// Dune terrain (flat play-area in the middle, rolling dunes outside)
// ---------------------------------------------------------------------------------------------
export function duneHeight(x: number, z: number, flatR: number, amp: number, seed = 0): number {
  const dist = Math.hypot(x, z);
  const k = THREE.MathUtils.smoothstep(dist, flatR, flatR * 2.6);
  const u = x * 0.045 + z * 0.018 + seed;
  const v = z * 0.05 - x * 0.012 + seed * 0.7;
  const ridge = (t: number) => {
    const s = 0.5 + 0.5 * Math.sin(t + 0.55 * Math.sin(t * 0.5));
    return s * s;
  };
  const h = ridge(u * 2.0) * 0.55 + ridge(v * 1.6 + 1.3) * 0.35 + ridge((u + v) * 3.1) * 0.12;
  return h * amp * k;
}

function buildDunes(kit: Kit, flatR: number, amp: number, seed = 0, sandHex = "#d8b07a"): THREE.Mesh {
  const geo = kit.track(new THREE.PlaneGeometry(520, 520, 220, 220));
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    // finer tessellation matters only near the camera; outer ring stays smooth
    pos.setY(i, duneHeight(x, z, flatR, amp, seed));
  }
  geo.computeVertexNormals();
  const mat = kit.pbr(createSandPBR(120, 120, sandHex), {
    roughness: 0.95,
    normalScale: new THREE.Vector2(0.9, 0.9),
  });
  return mesh(geo, mat, false, true);
}

// ---------------------------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------------------------
let frondTex: THREE.CanvasTexture | null = null;
function getFrondTexture(): THREE.CanvasTexture {
  if (frondTex) return frondTex;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, 512, 128);
  for (let i = 0; i < 46; i++) {
    const x = 8 + i * 11;
    const len = 56 * Math.sin((i / 46) * Math.PI * 0.95 + 0.12);
    for (const sgn of [-1, 1]) {
      const grad = g.createLinearGradient(x, 64, x + 18, 64 + sgn * len);
      grad.addColorStop(0, "#3f6a26");
      grad.addColorStop(1, "#6e9a3a");
      g.strokeStyle = grad;
      g.lineWidth = 7;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(x, 64);
      g.lineTo(x + 20, 64 + sgn * len);
      g.stroke();
    }
  }
  g.strokeStyle = "#6a5a2a";
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(0, 64);
  g.lineTo(512, 64);
  g.stroke();
  frondTex = new THREE.CanvasTexture(c);
  frondTex.colorSpace = THREE.SRGBColorSpace;
  return frondTex;
}

export function buildPalm(kit: Kit, height = 7, lean = 0.25, seed = 1): THREE.Group {
  const g = new THREE.Group();
  const r = rng(seed);
  const trunkMat = kit.std({ color: "#7a5f43", roughness: 0.95 });
  const ringMat = kit.std({ color: "#5c4630", roughness: 1 });
  const segs = 12;
  let top = new THREE.Vector3();
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const p0 = new THREE.Vector3(Math.pow(t0, 1.6) * lean * height, t0 * height, 0);
    const p1 = new THREE.Vector3(Math.pow(t1, 1.6) * lean * height, t1 * height, 0);
    const len = p0.distanceTo(p1);
    const rad = 0.2 - t0 * 0.07;
    const seg = mesh(kit.track(new THREE.CylinderGeometry(rad * 0.92, rad, len * 1.04, 10)), i % 2 ? trunkMat : ringMat);
    seg.position.copy(p0.clone().add(p1).multiplyScalar(0.5));
    seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize());
    g.add(seg);
    top = p1;
  }
  const frondMat = kit.track(
    new THREE.MeshStandardMaterial({
      map: getFrondTexture(),
      alphaTest: 0.5,
      side: THREE.DoubleSide,
      roughness: 0.8,
    })
  );
  const n = 11;
  for (let i = 0; i < n; i++) {
    const L = 3.2 + r() * 0.9;
    const geo = kit.track(new THREE.PlaneGeometry(L, 0.9, 12, 1));
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < pos.count; k++) {
      const x = pos.getX(k) + L / 2; // 0..L
      const droop = 0.12 * x * x * (0.8 + r() * 0.05);
      pos.setXYZ(k, x, pos.getY(k) * 0.15 + 0.35 * x - droop, pos.getY(k) * 0.95);
    }
    geo.computeVertexNormals();
    const f = mesh(geo, frondMat, true, false);
    f.position.copy(top);
    f.rotation.y = (i / n) * Math.PI * 2 + r() * 0.3;
    f.rotation.z = -0.15 + r() * 0.3;
    g.add(f);
  }
  const dateMat = kit.std({ color: "#8a4a1e", roughness: 0.6 });
  for (let i = 0; i < 3; i++) {
    const d = mesh(kit.track(new THREE.SphereGeometry(0.22, 10, 8)), dateMat);
    d.position.copy(top).add(new THREE.Vector3(Math.cos(i * 2.1) * 0.25, -0.35, Math.sin(i * 2.1) * 0.25));
    d.scale.set(1, 1.4, 1);
    g.add(d);
  }
  return g;
}

function stripeTexture(a: string, b: string, n = 10): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const g = c.getContext("2d")!;
  for (let i = 0; i < n; i++) {
    g.fillStyle = i % 2 ? a : b;
    g.fillRect((i * 256) / n, 0, 256 / n + 1, 64);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function buildPersianTent(kit: Kit, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const tex = kit.track(stripeTexture("#a8322e", "#e8d6b0", 14));
  const mat = kit.std({ map: tex, roughness: 0.92, side: THREE.DoubleSide });
  const body = mesh(kit.track(new THREE.CylinderGeometry(1.9, 2.0, 1.6, 14, 1, true)), mat);
  body.position.y = 0.8;
  g.add(body);
  const roof = mesh(kit.track(new THREE.ConeGeometry(2.3, 1.7, 14, 1, true)), mat);
  roof.position.y = 2.45;
  g.add(roof);
  const doorMat = kit.std({ color: "#2a1a14", roughness: 1 });
  const door = mesh(kit.track(new THREE.PlaneGeometry(0.9, 1.3)), doorMat, false, false);
  door.position.set(0, 0.65, 2.01);
  g.add(door);
  const poleMat = kit.std({ color: "#5b3a22", roughness: 0.8 });
  const pole = mesh(kit.track(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 6)), poleMat);
  pole.position.y = 3.6;
  g.add(pole);
  const pennant = mesh(kit.track(new THREE.PlaneGeometry(0.7, 0.3)), kit.std({ color: "#d6a23a", side: THREE.DoubleSide }), true, false);
  pennant.position.set(0.36, 3.95, 0);
  g.add(pennant);
  g.scale.setScalar(scale);
  return g;
}

/** Achaemenid standard: tall pole with a golden falcon on a disc. */
function buildStandard(kit: Kit): THREE.Group {
  const g = new THREE.Group();
  const pole = mesh(kit.track(new THREE.CylinderGeometry(0.045, 0.05, 4.2, 8)), kit.std({ color: "#4a2e1c", roughness: 0.8 }));
  pole.position.y = 2.1;
  g.add(pole);
  const gold = kit.std({ color: "#e0b040", metalness: 0.9, roughness: 0.28, emissive: "#3a2400", emissiveIntensity: 0.4 });
  const disc = mesh(kit.track(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 24)), gold);
  disc.rotation.x = Math.PI / 2;
  disc.position.y = 4.15;
  g.add(disc);
  const body = mesh(kit.track(new THREE.SphereGeometry(0.16, 12, 10)), gold);
  body.scale.set(1, 0.8, 1.6);
  body.position.set(0, 4.55, 0);
  g.add(body);
  for (const s of [-1, 1]) {
    const wing = mesh(kit.track(new THREE.BoxGeometry(0.55, 0.06, 0.24)), gold);
    wing.position.set(s * 0.32, 4.62, 0);
    wing.rotation.z = s * 0.35;
    g.add(wing);
  }
  const banner = mesh(kit.track(new THREE.PlaneGeometry(0.9, 1.2, 8, 1)), kit.std({ color: "#9a2428", side: THREE.DoubleSide, roughness: 0.9 }), true, false);
  banner.position.set(0.47, 3.3, 0);
  banner.name = "banner";
  g.add(banner);
  return g;
}

function buildObelisk(kit: Kit, stone: THREE.Material, h = 9): THREE.Group {
  const g = new THREE.Group();
  const shaft = mesh(kit.track(new THREE.CylinderGeometry(0.42, 0.62, h, 4, 1)), stone);
  shaft.rotation.y = Math.PI / 4;
  shaft.position.y = h / 2;
  g.add(shaft);
  const cap = mesh(
    kit.track(new THREE.ConeGeometry(0.42, 0.7, 4)),
    kit.std({ color: "#e8c050", metalness: 0.85, roughness: 0.25 })
  );
  cap.rotation.y = Math.PI / 4;
  cap.position.y = h + 0.35;
  g.add(cap);
  const base = mesh(kit.track(new THREE.BoxGeometry(1.6, 0.5, 1.6)), stone);
  base.position.y = 0.25;
  g.add(base);
  return g;
}

/** Egyptian temple pylon: two battered towers + gate. */
function buildPylon(kit: Kit, stone: THREE.Material, glyph: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const geo = kit.track(new THREE.CylinderGeometry(2.4, 3.2, 9, 4, 1));
    const t = mesh(geo, glyph);
    t.rotation.y = Math.PI / 4;
    t.scale.set(1.2, 1, 0.45);
    t.position.set(s * 4.4, 4.5, 0);
    g.add(t);
    const cornice = mesh(kit.track(new THREE.BoxGeometry(4.4, 0.5, 1.9)), stone);
    cornice.position.set(s * 4.4, 9.1, 0);
    g.add(cornice);
  }
  const gate = mesh(kit.track(new THREE.BoxGeometry(3.0, 6.5, 2.2)), stone);
  gate.position.set(0, 3.25, 0);
  g.add(gate);
  const doorway = mesh(kit.track(new THREE.BoxGeometry(1.6, 4.2, 2.3)), kit.std({ color: "#1e140c", roughness: 1 }));
  doorway.position.set(0, 2.1, 0.02);
  g.add(doorway);
  return g;
}

/** Smooth weathered rock / boulder: low-frequency noise on a sphere (no faceted spikes). */
function buildRock(kit: Kit, mat: THREE.Material, sx: number, sy: number, sz: number, seed = 1, flatTop = 0): THREE.Mesh {
  const geo = kit.track(new THREE.SphereGeometry(1, 28, 18));
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const a = seed * 1.37;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    let y = pos.getY(i);
    const z = pos.getZ(i);
    const n =
      Math.sin(x * 2.1 + a) * Math.cos(z * 1.7 - a) * 0.12 +
      Math.sin(y * 3.3 + x * 1.3 + a * 2) * 0.07 +
      Math.sin((x + z) * 5.1 + a) * 0.025;
    if (flatTop > 0 && y > 1 - flatTop) y = 1 - flatTop + (y - (1 - flatTop)) * 0.15;
    if (y < -0.3) y = -0.3 + (y + 0.3) * 0.3;
    const k = 1 + n;
    pos.setXYZ(i, x * k, y * k, z * k);
  }
  geo.computeVertexNormals();
  const m = mesh(geo, mat);
  m.scale.set(sx, sy, sz);
  return m;
}

export function buildSpear3D(kit: Kit): THREE.Group {
  const g = new THREE.Group();
  const shaft = mesh(kit.track(new THREE.CylinderGeometry(0.022, 0.025, 2.2, 6)), kit.std({ color: "#6b4528", roughness: 0.8 }));
  shaft.position.y = 1.1;
  g.add(shaft);
  const tip = mesh(kit.track(new THREE.ConeGeometry(0.05, 0.28, 6)), kit.std({ color: "#b8873a", metalness: 0.85, roughness: 0.35 }));
  tip.position.y = 2.34;
  g.add(tip);
  return g;
}

function buildHelmet3D(kit: Kit): THREE.Group {
  const g = new THREE.Group();
  const bronze = kit.std({ color: "#a87a3a", metalness: 0.85, roughness: 0.4 });
  const dome = mesh(kit.track(new THREE.SphereGeometry(0.17, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)), bronze);
  g.add(dome);
  const spike = mesh(kit.track(new THREE.ConeGeometry(0.05, 0.16, 8)), bronze);
  spike.position.y = 0.2;
  g.add(spike);
  return g;
}

function buildShield3D(kit: Kit): THREE.Mesh {
  const tex = kit.track(stripeTexture("#8a6a3a", "#b08a50", 22));
  const m = mesh(kit.track(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 24)), kit.std({ map: tex, roughness: 0.9 }));
  return m;
}

function buildBone3D(kit: Kit, mat: THREE.Material, len = 0.42): THREE.Group {
  const g = new THREE.Group();
  const shaft = mesh(kit.track(new THREE.CylinderGeometry(0.025, 0.025, len, 8)), mat);
  shaft.rotation.z = Math.PI / 2;
  g.add(shaft);
  for (const s of [-1, 1]) {
    for (const o of [-1, 1]) {
      const knob = mesh(kit.track(new THREE.SphereGeometry(0.04, 10, 8)), mat);
      knob.position.set((s * len) / 2, 0, o * 0.03);
      g.add(knob);
    }
  }
  return g;
}

function buildArrowhead3D(kit: Kit): THREE.Mesh {
  const m = mesh(kit.track(new THREE.ConeGeometry(0.03, 0.09, 3)), kit.std({ color: "#7a5a2a", metalness: 0.7, roughness: 0.5 }));
  m.rotation.z = Math.PI / 2;
  return m;
}

/** Persepolis column: fluted shaft, bell base, double-bull capital block. */
function buildColumn(kit: Kit, stone: THREE.Material, h = 8): THREE.Group {
  const g = new THREE.Group();
  const base = mesh(kit.track(new THREE.CylinderGeometry(0.55, 0.75, 0.7, 20)), stone);
  base.position.y = 0.35;
  g.add(base);
  const shaft = mesh(kit.track(new THREE.CylinderGeometry(0.34, 0.38, h, 16)), stone);
  shaft.position.y = h / 2 + 0.7;
  g.add(shaft);
  const cap = mesh(kit.track(new THREE.BoxGeometry(0.9, 0.8, 0.9)), stone);
  cap.position.y = h + 1.1;
  g.add(cap);
  for (const s of [-1, 1]) {
    const bull = mesh(kit.track(new THREE.BoxGeometry(1.0, 0.6, 0.6)), stone);
    bull.position.set(s * 0.75, h + 1.45, 0);
    g.add(bull);
    const head = mesh(kit.track(new THREE.SphereGeometry(0.3, 12, 10)), stone);
    head.position.set(s * 1.3, h + 1.45, 0);
    g.add(head);
  }
  return g;
}

function buildMudbrickHouse(kit: Kit, mat: THREE.Material, w: number, h: number, d: number): THREE.Group {
  const g = new THREE.Group();
  const b = mesh(kit.track(new THREE.BoxGeometry(w, h, d)), mat);
  b.position.y = h / 2;
  g.add(b);
  const dark = kit.std({ color: "#2a1c12", roughness: 1 });
  for (let i = 0; i < 2; i++) {
    const win = mesh(kit.track(new THREE.PlaneGeometry(0.35, 0.45)), dark, false, false);
    win.position.set(-w / 4 + (i * w) / 2, h * 0.62, d / 2 + 0.01);
    g.add(win);
  }
  return g;
}

/** Billowing haboob sand wall (front of a moving storm). */
function buildSandWall(kit: Kit): { mesh: THREE.Mesh; mat: THREE.ShaderMaterial } {
  const mat = kit.track(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        uLit: { value: new THREE.Color("#d89a5a") },
        uDark: { value: new THREE.Color("#7a4824") },
        uOpacity: { value: 1 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime; uniform vec3 uLit; uniform vec3 uDark; uniform float uOpacity;
        varying vec2 vUv;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
        }
        float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p); p *= 2.03; a *= 0.5; } return s; }
        void main() {
          vec2 p = vec2(vUv.x * 9.0, vUv.y * 3.0);
          float n = fbm(p + vec2(uTime * 0.15, -uTime * 0.25));
          float billow = fbm(p * 1.7 + n * 1.4 + vec2(0.0, -uTime * 0.4));
          float top = 0.72 + 0.22 * fbm(vec2(vUv.x * 14.0 + uTime * 0.1, uTime * 0.05));
          float a = smoothstep(top, top - 0.18, vUv.y);
          vec3 col = mix(uDark, uLit, smoothstep(0.25, 0.85, billow) * (0.45 + 0.55 * vUv.y));
          gl_FragColor = vec4(col, a * uOpacity);
        }
      `,
    })
  );
  const geo = kit.track(new THREE.CylinderGeometry(60, 60, 46, 64, 1, true, -Math.PI * 0.42, Math.PI * 0.84));
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  return { mesh: m, mat };
}

function buildSandParticles(kit: Kit, count = 2600): { points: THREE.Points; mat: THREE.PointsMaterial; base: Float32Array } {
  const geo = kit.track(new THREE.BufferGeometry());
  const r = rng(77);
  const base = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    base[i * 3] = (r() - 0.5) * 40;
    base[i * 3 + 1] = r() * 6;
    base[i * 3 + 2] = (r() - 0.5) * 30;
  }
  geo.setAttribute("position", new THREE.BufferAttribute(base.slice(), 3));
  const mat = kit.track(
    new THREE.PointsMaterial({ color: "#e0b07a", size: 0.05, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false })
  );
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, mat, base };
}

function buildTorch3D(kit: Kit, withLight = true): THREE.Group {
  const g = new THREE.Group();
  const stand = mesh(kit.track(new THREE.CylinderGeometry(0.04, 0.06, 1.6, 8)), kit.std({ color: "#3a2a1c", roughness: 0.8 }));
  stand.position.y = 0.8;
  g.add(stand);
  const bowl = mesh(kit.track(new THREE.CylinderGeometry(0.18, 0.1, 0.18, 12)), kit.std({ color: "#5a4a3a", metalness: 0.6, roughness: 0.5 }));
  bowl.position.y = 1.65;
  g.add(bowl);
  const flame = mesh(
    kit.track(new THREE.ConeGeometry(0.14, 0.42, 10)),
    kit.std({ color: "#ffb040", emissive: "#ff8a20", emissiveIntensity: 5.0 }),
    false,
    false
  );
  flame.position.y = 1.92;
  flame.name = "flame";
  g.add(flame);
  if (withLight) {
    const pl = new THREE.PointLight("#ff9a40", 9, 9, 1.6);
    pl.position.y = 2.0;
    g.add(pl);
  }
  return g;
}

// ---------------------------------------------------------------------------------------------
// Scene assembly
// ---------------------------------------------------------------------------------------------
export type WorldKind = "march" | "camp" | "oracle" | "oasis" | "buried" | "dig" | "rebel" | "ambush" | "palace" | "hunt";

export const OASIS_SEAT_Y = 0.46;
export const STORM_START = 472;
export const STORM_FULL = 560;

export function stormAmount(frame: number): number {
  return THREE.MathUtils.smoothstep(frame, STORM_START, STORM_FULL);
}

export function buildWorld(kind: WorldKind, presetName: LightPresetName): WorldBuilt {
  const kit = new Kit();
  const preset = LIGHTS[presetName];
  const group = new THREE.Group();
  group.name = `world_${kind}`;
  const updaters: Array<(frame: number, cam: THREE.Camera) => void> = [];

  const sky = buildSky(kit, preset);
  group.add(sky.mesh);

  // sandstone materials (seams + carvings in the normal map, never ink)
  const stone = kit.pbr(createSandstonePBR(2, 2, { seed: 11 }), { roughness: 0.88 });
  const glyphStone = kit.pbr(createSandstonePBR(1, 1, { glyphs: true, seed: 21 }), { roughness: 0.86 });
  const rockMat = kit.pbr(createSandstonePBR(1, 1, { baseHex: "#b98a5e", rows: 2, seed: 33 }), { roughness: 0.92 });
  const farRock = kit.std({ color: "#c49064", roughness: 0.95 });

  const flatR = kind === "palace" ? 60 : kind === "march" ? 28 : kind === "hunt" || kind === "ambush" || kind === "buried" ? 10 : 14;
  const amp = kind === "palace" ? 0 : kind === "march" || kind === "hunt" || kind === "ambush" ? 7 : 5;
  const ground = buildDunes(kit, flatR, amp, kind.length * 1.7, kind === "rebel" ? "#c49a6a" : "#d8b07a");
  group.add(ground);

  const sunDir = sunDirection(preset);
  const keyLightPos = sunDir.clone().multiplyScalar(30);
  const sun = new THREE.DirectionalLight(preset.sunColor, preset.sunIntensity);
  sun.position.copy(keyLightPos);
  sun.target.position.set(0, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 80;
  const sr = kind === "march" || kind === "camp" ? 16 : 11;
  sun.shadow.camera.left = -sr;
  sun.shadow.camera.right = sr;
  sun.shadow.camera.top = sr;
  sun.shadow.camera.bottom = -sr;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 2.5;
  group.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(preset.hemiSky, preset.hemiGround, preset.hemiIntensity);
  group.add(hemi);

  const fogColor = new THREE.Color(preset.skyHorizon);
  const world: WorldBuilt = {
    group,
    keyLightPos,
    preset,
    fogColor,
    fogNear: preset.fogNear,
    fogFar: preset.fogFar,
    update: (frame, cam) => updaters.forEach((u) => u(frame, cam)),
    dispose: () => kit.dispose(),
  };

  const addPalms = (spots: Array<[number, number, number, number]>) => {
    spots.forEach(([x, z, h, lean], i) => {
      const p = buildPalm(kit, h, lean, i + 3);
      p.position.set(x, 0, z);
      p.rotation.y = i * 1.7;
      group.add(p);
    });
  };

  const addFarMesas = () => {
    const spots: Array<[number, number, number, number, number]> = [
      [-70, -150, 40, 14, 20],
      [60, -170, 50, 18, 22],
      [140, -120, 30, 10, 18],
      [-150, -90, 36, 12, 18],
    ];
    spots.forEach(([x, z, sx, sy, sz], i) => {
      const m = buildRock(kit, farRock, sx, sy, sz, i + 40, 0.45);
      m.position.set(x, sy * 0.15, z);
      m.castShadow = false;
      group.add(m);
    });
  };

  if (kind === "march" || kind === "ambush") {
    addFarMesas();
    // scattered rocks for scale
    const r = rng(5);
    for (let i = 0; i < 14; i++) {
      const m = buildRock(kit, rockMat, 0.3 + r() * 0.6, 0.2 + r() * 0.3, 0.3 + r() * 0.6, i);
      m.position.set((r() - 0.5) * 40, 0.05, -r() * 40 + 6);
      group.add(m);
    }
    if (kind === "ambush") {
      // dune ridge the rebels hide behind
      const ridgeMat = kit.pbr(createSandPBR(6, 3), { roughness: 0.95 });
      const ridge = mesh(kit.track(new THREE.SphereGeometry(1, 40, 20)), ridgeMat, true, true);
      ridge.scale.set(6.5, 1.25, 1.7);
      ridge.position.set(3.4, -0.15, -1.9);
      group.add(ridge);
      const sp = buildSpear3D(kit);
      sp.position.set(-2.6, 0, 1.2);
      sp.rotation.z = 1.2;
      sp.position.y = 0.05;
      group.add(sp);
    }
  }

  if (kind === "camp") {
    const temple = buildPylon(kit, stone, glyphStone);
    temple.position.set(-3, 0, -30);
    group.add(temple);
    const ob = buildObelisk(kit, glyphStone, 10);
    ob.position.set(7.5, 0, -14);
    group.add(ob);
    const ob2 = buildObelisk(kit, glyphStone, 10);
    ob2.position.set(-12, 0, -24);
    group.add(ob2);
    const t1 = buildPersianTent(kit, 1.0);
    t1.position.set(-4.6, 0, -3.4);
    t1.rotation.y = 0.5;
    group.add(t1);
    const t2 = buildPersianTent(kit, 1.15);
    t2.position.set(-9, 0, -8);
    t2.rotation.y = 0.3;
    group.add(t2);
    const t3 = buildPersianTent(kit, 0.9);
    t3.position.set(9.5, 0, -6.5);
    group.add(t3);
    const std = buildStandard(kit);
    std.position.set(2.3, 0, -1.6);
    group.add(std);
    const banner = std.getObjectByName("banner") as THREE.Mesh;
    const bpos = banner.geometry.attributes.position as THREE.BufferAttribute;
    const bbase = (bpos.array as Float32Array).slice();
    updaters.push((frame) => {
      const t = frame / 30;
      for (let i = 0; i < bpos.count; i++) {
        const x = bbase[i * 3] + 0.45;
        bpos.setZ(i, Math.sin(t * 4 + x * 5) * 0.09 * x);
      }
      bpos.needsUpdate = true;
    });
    addPalms([
      [6.2, -4.2, 7.5, 0.22],
      [-7.8, -1.2, 6.8, -0.2],
      [12, -12, 8.5, 0.15],
      [-14, -14, 8, -0.18],
      [3.5, -20, 7, 0.1],
    ]);
    addFarMesas();
    // stacked supplies
    const crateMat = kit.std({ color: "#8a6440", roughness: 0.85 });
    for (const [x, z, s] of [
      [-2.6, -1.2, 0.6],
      [-2.0, -1.5, 0.5],
      [-2.3, -1.3, 0.45],
    ]) {
      const c = mesh(kit.track(new THREE.BoxGeometry(s, s, s)), crateMat);
      c.position.set(x, s / 2, z);
      group.add(c);
    }
    const jar = mesh(kit.track(new THREE.SphereGeometry(0.3, 16, 12)), kit.std({ color: "#b0603a", roughness: 0.7 }));
    jar.scale.set(1, 1.3, 1);
    jar.position.set(-1.6, 0.38, -0.9);
    group.add(jar);
  }

  if (kind === "oracle") {
    // Temple of the Oracle on the Aghurmi rock, with the mudbrick village behind
    const hill = buildRock(kit, rockMat, 16, 6, 9, 3);
    hill.position.set(1, 0.6, -17);
    group.add(hill);
    const mud = kit.std({ color: "#b48a5e", roughness: 0.97 });
    const houses: Array<[number, number, number, number, number, number]> = [
      [-6, 4.6, -16, 3, 2.4, 3],
      [-2.5, 5.4, -18, 2.6, 2.8, 2.6],
      [5, 4.8, -17, 3.4, 2.2, 3],
      [8.5, 3.8, -15.5, 2.6, 2.4, 2.6],
      [1.6, 6.2, -20, 3, 3, 3],
    ];
    houses.forEach(([x, y, z, w, h, d]) => {
      const hs = buildMudbrickHouse(kit, mud, w, h, d);
      hs.position.set(x, y, z);
      group.add(hs);
    });
    // Temple facade (ground level, characters stand in front)
    const facade = mesh(kit.track(new THREE.BoxGeometry(11, 5.2, 1.4)), glyphStone);
    facade.position.set(0, 2.6, -6.2);
    group.add(facade);
    const cornice = mesh(kit.track(new THREE.BoxGeometry(11.6, 0.55, 1.9)), stone);
    cornice.position.set(0, 5.45, -6.1);
    group.add(cornice);
    const door = mesh(kit.track(new THREE.BoxGeometry(2.0, 3.4, 1.5)), kit.std({ color: "#1c120a", roughness: 1 }));
    door.position.set(0, 1.7, -6.18);
    group.add(door);
    const lintel = mesh(kit.track(new THREE.BoxGeometry(2.8, 0.5, 1.6)), stone);
    lintel.position.set(0, 3.65, -6.1);
    group.add(lintel);
    // sun disc above door
    const disc = mesh(kit.track(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 24)), kit.std({ color: "#e8b848", metalness: 0.9, roughness: 0.3 }));
    disc.rotation.x = Math.PI / 2;
    disc.position.set(0, 4.55, -5.4);
    group.add(disc);
    for (const s of [-1, 1]) {
      const col = mesh(kit.track(new THREE.CylinderGeometry(0.42, 0.48, 4.6, 16)), stone);
      col.position.set(s * 2.0, 2.3, -5.0);
      group.add(col);
      const cap = mesh(kit.track(new THREE.CylinderGeometry(0.7, 0.45, 0.5, 16)), stone);
      cap.position.set(s * 2.0, 4.85, -5.0);
      group.add(cap);
    }
    // forecourt stone path
    const path = mesh(kit.track(new THREE.BoxGeometry(2.6, 0.08, 7)), stone, false, true);
    path.position.set(0, 0.04, -1.8);
    group.add(path);
    addPalms([
      [-6.5, -3, 7.5, -0.2],
      [7.2, -2.5, 8, 0.2],
      [-9.5, -8, 6.5, -0.1],
      [10.5, -9, 7.2, 0.15],
      [4.8, 3.8, 6.4, 0.18],
    ]);
    addFarMesas();
    if (presetName === "golden") {
      // torches at the doorway glow at sunset
      for (const s of [-1, 1]) {
        const t = buildTorch3D(kit, true);
        t.position.set(s * 3.2, 0, -4.6);
        group.add(t);
      }
    }
  }

  if (kind === "oasis") {
    const water = mesh(
      kit.track(new THREE.CircleGeometry(4.2, 48)),
      kit.std({ color: "#4f9aa6", metalness: 0.1, roughness: 0.12, envMapIntensity: 1.6 }),
      false,
      true
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(3.5, 0.03, -6.5);
    group.add(water);
    const reedMat = kit.std({ color: "#6a8a3a", roughness: 0.8 });
    const r = rng(12);
    for (let i = 0; i < 40; i++) {
      const a = r() * Math.PI * 2;
      const reed = mesh(kit.track(new THREE.ConeGeometry(0.03, 0.9 + r() * 0.6, 4)), reedMat);
      reed.position.set(3.5 + Math.cos(a) * (4.2 + r() * 0.4), 0.5, -6.5 + Math.sin(a) * (4.2 + r() * 0.4));
      reed.rotation.z = (r() - 0.5) * 0.4;
      group.add(reed);
    }
    addPalms([
      [-2.8, -4.5, 7.5, -0.2],
      [7.8, -4.2, 8, 0.24],
      [1.2, -11.5, 7.2, 0.05],
      [-6.4, -9.5, 6.6, -0.15],
      [9.5, -11, 6.8, 0.1],
      [-5.2, 1.5, 6.2, -0.25],
    ]);
    addFarMesas();
    // seat rocks
    for (const [x, z] of [
      [-0.55, 0.15],
      [0.85, -0.15],
      [-1.9, -1.3],
      [2.0, -1.6],
      [0.2, -2.4],
    ]) {
      const seat = buildRock(kit, rockMat, 0.44, OASIS_SEAT_Y, 0.36, Math.round(x * 10 + 50), 0.35);
      seat.position.set(x, 0, z + 0.05);
      group.add(seat);
    }
    // spears stuck in sand, shields resting
    for (const [x, z, rz] of [
      [-2.9, 0.6, 0.12],
      [-3.1, 0.3, -0.08],
      [2.9, 0.4, 0.15],
    ]) {
      const sp = buildSpear3D(kit);
      sp.position.set(x, -0.15, z);
      sp.rotation.z = rz;
      group.add(sp);
    }
    const sh = buildShield3D(kit);
    sh.position.set(-2.4, 0.42, 0.9);
    sh.rotation.set(1.2, 0, 0.3);
    group.add(sh);

    // ---- the storm ----
    const wall = buildSandWall(kit);
    group.add(wall.mesh);
    const parts = buildSandParticles(kit);
    group.add(parts.points);
    const dayFog = new THREE.Color(preset.skyHorizon);
    const stormFog = new THREE.Color("#a8703c");
    const daySun = new THREE.Color(preset.sunColor);
    const stormSun = new THREE.Color("#c07a3a");
    const dayTop = new THREE.Color(preset.skyTop);
    updaters.push((frame, cam) => {
      const s = stormAmount(frame);
      const t = frame / 30;
      wall.mat.uniforms.uTime.value = t;
      // the wall rolls in from far behind the oasis (south wind) and swallows the camera
      const cp = new THREE.Vector3();
      cam.getWorldPosition(cp);
      // front of the arc sits at z = -dist (world); it passes the cameras (z ~ +2..+6) near full storm
      const dist = THREE.MathUtils.lerp(85, -12, Math.pow(s, 0.9));
      wall.mesh.position.set(0, 18, -dist - 60);
      wall.mesh.visible = s > 0.001 && s < 0.995;
      wall.mat.uniforms.uOpacity.value = THREE.MathUtils.clamp(s * 6, 0, 1);
      // fog thickens and turns ochre
      world.fogColor.copy(dayFog).lerp(stormFog, s);
      world.fogNear = THREE.MathUtils.lerp(preset.fogNear, 0.5, Math.pow(s, 0.7));
      world.fogFar = THREE.MathUtils.lerp(preset.fogFar, 9, Math.pow(s, 0.8));
      sky.mat.uniforms.uHaze.value.copy(stormFog);
      sky.mat.uniforms.uHazeAmt.value = Math.min(1, s * 1.4);
      sky.mat.uniforms.uTop.value.copy(dayTop);
      sun.color.copy(daySun).lerp(stormSun, s);
      sun.intensity = THREE.MathUtils.lerp(preset.sunIntensity, 0.6, s);
      hemi.intensity = THREE.MathUtils.lerp(preset.hemiIntensity, 0.85, s);
      hemi.color.set(preset.hemiSky).lerp(stormFog, s);
      // blowing sand
      parts.mat.opacity = THREE.MathUtils.clamp((s - 0.15) * 1.6, 0, 0.9);
      const pos = parts.points.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const bx = parts.base[i * 3];
        const speed = 9 + (i % 7);
        let x = ((bx + t * speed + 20) % 40) - 20;
        if (x < -20) x += 40;
        const zz = cp.z - 2.5 - (parts.base[i * 3 + 2] + 15) * 0.6;
        pos.setXYZ(i, cp.x + x, parts.base[i * 3 + 1] + Math.sin(t * 3 + i) * 0.15, zz);
      }
      pos.needsUpdate = true;
    });
  }

  if (kind === "buried") {
    addFarMesas();
    const r = rng(31);
    // a field of spear tips poking out of fresh sand, receding along the camera's view
    for (let i = 0; i < 26; i++) {
      const z = 0.4 - i * 0.55 - r() * 0.3;
      const spread = 0.6 + Math.abs(z) * 0.32;
      const x = 0.4 + (r() - 0.5) * 2 * spread;
      const sp = buildSpear3D(kit);
      sp.scale.set(2.2, 1, 2.2);
      sp.position.set(x, -0.85 - r() * 0.6, z);
      sp.rotation.set((r() - 0.5) * 0.5, r() * 3, (r() - 0.5) * 0.6);
      group.add(sp);
    }
    const helm = buildHelmet3D(kit);
    helm.position.set(0.9, -0.03, 1.2);
    helm.rotation.z = 0.25;
    helm.scale.setScalar(1.7);
    group.add(helm);
    const helm2 = buildHelmet3D(kit);
    helm2.position.set(-0.4, -0.05, -1.2);
    helm2.rotation.z = -0.4;
    helm2.scale.setScalar(1.6);
    group.add(helm2);
    const sh = buildShield3D(kit);
    sh.position.set(0.1, 0.04, 0.0);
    sh.rotation.set(0.25, 0, 0.18);
    group.add(sh);
    const bowl = mesh(
      kit.track(new THREE.SphereGeometry(0.16, 16, 8, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5)),
      kit.std({ color: "#b0603a", roughness: 0.7, side: THREE.DoubleSide })
    );
    bowl.position.set(1.4, 0.1, 0.85);
    bowl.rotation.z = 0.5;
    group.add(bowl);
    // sand drift mounds over buried men
    const moundMat = kit.pbr(createSandPBR(4, 4), { roughness: 0.95 });
    for (let i = 0; i < 12; i++) {
      const m = mesh(kit.track(new THREE.SphereGeometry(1, 20, 10)), moundMat, false, true);
      m.scale.set(0.9 + r() * 0.5, 0.28, 0.5 + r() * 0.3);
      m.position.set((r() - 0.5) * 12, -0.05, -r() * 16 + 1.5);
      group.add(m);
    }
  }

  if (kind === "dig") {
    addFarMesas();
    // ruined temple walls with carvings
    const wallA = mesh(kit.track(new THREE.BoxGeometry(6, 2.4, 0.9)), glyphStone);
    wallA.position.set(-1.6, 1.2, -4.2);
    group.add(wallA);
    const wallB = mesh(kit.track(new THREE.BoxGeometry(0.9, 1.6, 4)), glyphStone);
    wallB.position.set(4.2, 0.8, -3.2);
    group.add(wallB);
    for (const [x, z, h] of [
      [-4.5, -2.2, 1.2],
      [2.0, -6, 2.6],
      [-6, -6, 0.8],
    ]) {
      const drum = mesh(kit.track(new THREE.CylinderGeometry(0.55, 0.55, h, 18)), stone);
      drum.position.set(x, h / 2, z);
      group.add(drum);
    }
    // THE block: cartouche of the rebel pharaoh, lying in the trench
    const cart = kit.pbr(createSandstonePBR(1, 1, { cartouche: true, seed: 5, rows: 1 }), { roughness: 0.85 });
    // BoxGeometry face order: +x, -x, +y (top), -y, +z, -z  -> carving on the top face
    const block = new THREE.Mesh(kit.track(new THREE.BoxGeometry(1.1, 0.55, 0.9)), [stone, stone, cart, stone, stone, stone]);
    block.castShadow = true;
    block.receiveShadow = true;
    block.position.set(0.9, 0.27, 0.1);
    block.rotation.y = -0.15;
    group.add(block);
    // trench edge + modern dig gear
    const canvas = kit.std({ color: "#f0ece0", roughness: 0.9, side: THREE.DoubleSide });
    const poleMat = kit.std({ color: "#8a8f96", metalness: 0.7, roughness: 0.4 });
    for (const [x, z] of [
      [-3.6, -2.4],
      [-0.4, -2.4],
      [-3.6, 0.6],
      [-0.4, 0.6],
    ]) {
      const pole = mesh(kit.track(new THREE.CylinderGeometry(0.035, 0.035, 2.5, 8)), poleMat);
      pole.position.set(x, 1.25, z);
      group.add(pole);
    }
    const roof = mesh(kit.track(new THREE.BoxGeometry(3.6, 0.06, 3.4)), canvas);
    roof.position.set(-2.0, 2.52, -0.9);
    group.add(roof);
    const table = mesh(kit.track(new THREE.BoxGeometry(1.6, 0.05, 0.7)), kit.std({ color: "#d8d4cc", roughness: 0.6 }));
    table.position.set(-2.2, 0.76, -1.6);
    group.add(table);
    for (const [x, z] of [
      [-2.9, -1.85],
      [-1.5, -1.85],
      [-2.9, -1.35],
      [-1.5, -1.35],
    ]) {
      const leg = mesh(kit.track(new THREE.CylinderGeometry(0.02, 0.02, 0.76, 6)), poleMat);
      leg.position.set(x, 0.38, z);
      group.add(leg);
    }
    const laptop = mesh(kit.track(new THREE.BoxGeometry(0.4, 0.02, 0.28)), kit.std({ color: "#3a3e46", metalness: 0.6, roughness: 0.35 }));
    laptop.position.set(-2.4, 0.8, -1.6);
    group.add(laptop);
    const screen = mesh(kit.track(new THREE.BoxGeometry(0.4, 0.27, 0.015)), kit.std({ color: "#6ab0e8", emissive: "#3a7ab8", emissiveIntensity: 1.6 }));
    screen.position.set(-2.4, 0.94, -1.74);
    screen.rotation.x = -0.2;
    group.add(screen);
    const bucket = mesh(kit.track(new THREE.CylinderGeometry(0.17, 0.14, 0.3, 14)), kit.std({ color: "#2a62b8", roughness: 0.5 }));
    bucket.position.set(2.0, 0.15, 0.9);
    group.add(bucket);
    // survey string grid pegs
    const string = kit.std({ color: "#e8e0c8", roughness: 0.8 });
    const line = mesh(kit.track(new THREE.BoxGeometry(5, 0.01, 0.01)), string, false, false);
    line.position.set(1.2, 0.2, 1.4);
    group.add(line);
    addPalms([[8, -9, 7, 0.2]]);
  }

  if (kind === "rebel") {
    const wall = mesh(kit.track(new THREE.BoxGeometry(12, 5.5, 1.2)), glyphStone);
    wall.position.set(0, 2.75, -3.2);
    group.add(wall);
    const cart = kit.pbr(createSandstonePBR(1, 1, { cartouche: true, seed: 7, rows: 1 }), { roughness: 0.85 });
    const panel = mesh(kit.track(new THREE.BoxGeometry(1.4, 2.6, 0.2)), cart);
    panel.position.set(1.3, 2.6, -2.55);
    group.add(panel);
    for (const s of [-1, 1]) {
      const col = mesh(kit.track(new THREE.CylinderGeometry(0.45, 0.5, 5.2, 16)), stone);
      col.position.set(s * 3.4, 2.6, -2.2);
      group.add(col);
    }
    for (const [x, z] of [
      [-1.8, -1.2],
      [2.6, -1.0],
    ]) {
      const t = buildTorch3D(kit, true);
      t.position.set(x, 0, z);
      group.add(t);
    }
    addPalms([
      [-7, -6, 7, -0.2],
      [7.5, -5.5, 7.5, 0.2],
    ]);
    const flames: THREE.Object3D[] = [];
    group.traverse((o) => {
      if (o.name === "flame") flames.push(o);
    });
    updaters.push((frame) => {
      flames.forEach((f, i) => {
        const k = 1 + Math.sin(frame * 0.9 + i * 2) * 0.12 + Math.sin(frame * 2.3 + i) * 0.06;
        f.scale.set(1, k, 1);
      });
    });
  }

  if (kind === "palace") {
    // Persepolis-style terrace
    const floor = mesh(kit.track(new THREE.BoxGeometry(40, 0.6, 30)), stone, false, true);
    floor.position.set(0, -0.3 + 0.01, -6);
    (floor.material as THREE.MeshStandardMaterial).map!.repeat.set(10, 8);
    group.add(floor);
    for (let i = -3; i <= 3; i++) {
      for (const z of [-5.5, -11]) {
        if (Math.abs(i) < 1 && z === -5.5) continue;
        const c = buildColumn(kit, stone, z === -5.5 ? 8 : 9);
        c.position.set(i * 3.6, 0, z);
        group.add(c);
      }
    }
    // throne dais + step
    const dais = mesh(kit.track(new THREE.BoxGeometry(3.2, 0.3, 2)), stone);
    dais.position.set(-0.6, 0.15, -1.4);
    group.add(dais);
    const throne = mesh(kit.track(new THREE.BoxGeometry(1.0, 1.7, 0.7)), kit.std({ color: "#c89a3a", metalness: 0.25, roughness: 0.5 }));
    throne.position.set(-0.9, 1.15, -2.3);
    group.add(throne);
    const rug = mesh(kit.track(new THREE.PlaneGeometry(2.2, 6)), kit.std({ map: kit.track(stripeTexture("#8a2a2a", "#a83a30", 6)), roughness: 1 }), false, true);
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0.6, 0.012, 1.2);
    group.add(rug);
    addFarMesas();
    // a little cloud for the king to blame
    const cloudMat = kit.std({ color: "#f4f4f8", roughness: 1 });
    const cloud = new THREE.Group();
    for (const [x, y, s] of [
      [0, 0, 0.55],
      [0.5, 0.1, 0.45],
      [-0.5, 0.05, 0.42],
      [0.2, 0.35, 0.42],
      [-0.2, 0.3, 0.36],
    ]) {
      const b = mesh(kit.track(new THREE.SphereGeometry(s, 16, 12)), cloudMat, true, false);
      b.position.set(x, y, 0);
      cloud.add(b);
    }
    cloud.position.set(-0.9, 3.4, -1.8);
    cloud.name = "cloud";
    group.add(cloud);
    updaters.push((frame) => {
      cloud.position.y = 3.4 + Math.sin(frame / 18) * 0.08;
      cloud.position.x = -0.9 + Math.sin(frame / 40) * 0.12;
    });
  }

  if (kind === "hunt") {
    addFarMesas();
    const boneMat = kit.std({ color: "#e8dcc2", roughness: 0.7 });
    const r = rng(9);
    const spots: Array<[number, number, number]> = [
      [0.4, 1.1, 0.4],
      [-0.5, 1.5, 2.1],
      [0.9, 0.3, -0.8],
      [-1.4, 0.6, 1.0],
    ];
    spots.forEach(([x, z, ry], i) => {
      const b = buildBone3D(kit, boneMat, 0.32 + (i % 2) * 0.14);
      b.position.set(x, 0.03, z);
      b.rotation.y = ry;
      group.add(b);
    });
    const skull = mesh(kit.track(new THREE.SphereGeometry(0.12, 16, 12)), boneMat);
    skull.scale.set(1, 0.85, 1.15);
    skull.position.set(0.35, 0.06, -0.4);
    group.add(skull);
    for (let i = 0; i < 6; i++) {
      const a = buildArrowhead3D(kit);
      a.position.set(-0.2 + (r() - 0.5) * 1.6, 0.025, 1.0 + (r() - 0.5) * 1.0);
      a.rotation.y = r() * 6;
      group.add(a);
    }
    const flag = new THREE.Group();
    const fp = mesh(kit.track(new THREE.CylinderGeometry(0.01, 0.01, 0.6, 6)), kit.std({ color: "#c8c8c8" }));
    fp.position.y = 0.3;
    flag.add(fp);
    const ff = mesh(kit.track(new THREE.PlaneGeometry(0.16, 0.1)), kit.std({ color: "#ff5a28", side: THREE.DoubleSide }), true, false);
    ff.position.set(0.08, 0.55, 0);
    flag.add(ff);
    flag.position.set(1.3, 0, 0.9);
    group.add(flag);
    const jeep = new THREE.Group();
    const jeepBody = mesh(kit.track(new THREE.BoxGeometry(3.6, 1.2, 1.8)), kit.std({ color: "#d8d2c2", roughness: 0.5, metalness: 0.2 }));
    jeepBody.position.y = 1.0;
    jeep.add(jeepBody);
    const cab = mesh(kit.track(new THREE.BoxGeometry(1.8, 0.8, 1.7)), kit.std({ color: "#3a4048", roughness: 0.2, metalness: 0.4 }));
    cab.position.set(0.3, 1.95, 0);
    jeep.add(cab);
    const wheelGeo = kit.track(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 16));
    wheelGeo.rotateX(Math.PI / 2);
    const tyre = kit.std({ color: "#1e1e22", roughness: 0.9 });
    for (const [dx, dz] of [
      [-1.2, 0.9],
      [1.2, 0.9],
      [-1.2, -0.9],
      [1.2, -0.9],
    ]) {
      const w = mesh(wheelGeo, tyre);
      w.position.set(dx, 0.42, dz);
      jeep.add(w);
    }
    jeep.position.set(-6.5, 0, -7);
    jeep.rotation.y = 0.5;
    group.add(jeep);
  }

  return world;
}
