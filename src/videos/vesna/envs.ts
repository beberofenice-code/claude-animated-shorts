// "The Woman Who Fell From the Sky" — detailed PBR 3D sets (ZERO world outlines).
// sky (DC-9 cruise / break-up / falling cabin section), cabin + galley, snowy forest mountainside,
// hospital room, 1970s airline office.
import * as THREE from "three";
import {
  createConcreteFloorPBR,
  createFabricPBR,
  createPaintedWallPBR,
  createWoodPlankPBR,
  PBRMapSet,
} from "../../scenes/pbrTextures";

export interface VesnaEnv {
  group: THREE.Group;
  keyLightPos: THREE.Vector3;
  /** Per-frame animation hook (shot id lets one set play several modes). */
  update: (frame: number, shotId: number) => void;
  dispose: () => void;
  /** Named anchors for characters/cameras. */
  anchors: Record<string, THREE.Object3D>;
}

type Disp = { dispose: () => void };

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const std = (color: string, roughness = 0.7, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

function pbrMat(set: PBRMapSet, d: Disp[], extra: THREE.MeshStandardMaterialParameters = {}) {
  d.push(set.map, set.roughnessMap, set.normalMap);
  return new THREE.MeshStandardMaterial({
    map: set.map,
    roughnessMap: set.roughnessMap,
    normalMap: set.normalMap,
    normalScale: new THREE.Vector2(0.6, 0.6),
    roughness: 0.8,
    ...extra,
  });
}

function box(
  parent: THREE.Object3D,
  w: number,
  h: number,
  dpt: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  shadows = true
) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, dpt), mat);
  m.position.set(x, y, z);
  m.castShadow = shadows;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function rbox(parent: THREE.Object3D, w: number, h: number, dpt: number, r: number, mat: THREE.Material, x: number, y: number, z: number) {
  // Rounded box via extruded rounded rect (soft PBR edges catch light instead of ink lines)
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  const g = new THREE.ExtrudeGeometry(s, { depth: dpt - r * 2, bevelEnabled: true, bevelSize: r * 0.6, bevelThickness: r, bevelSegments: 3, curveSegments: 6 });
  g.translate(0, 0, -(dpt - r * 2) / 2);
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Gradient equirect → PMREM env map. */
export function makeEnvMap(gl: THREE.WebGLRenderer, stops: Array<[number, string]>, sun?: [number, number, string]) {
  const pmrem = new THREE.PMREMGenerator(gl);
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  for (const [t, col] of stops) g.addColorStop(t, col);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);
  if (sun) {
    const sg = ctx.createRadialGradient(sun[0], sun[1], 4, sun[0], sun[1], 70);
    sg.addColorStop(0, sun[2]);
    sg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, 512, 256);
  }
  const eq = new THREE.CanvasTexture(c);
  eq.mapping = THREE.EquirectangularReflectionMapping;
  eq.colorSpace = THREE.SRGBColorSpace;
  const rt = pmrem.fromEquirectangular(eq);
  eq.dispose();
  pmrem.dispose();
  return rt.texture;
}

/** Big gradient sky dome (unlit, fog-free) with optional soft sun disc. */
function skyDome(top: string, horizon: string, below: string, sunDir?: THREE.Vector3, sunCol = "#fff2d6", radius = 800) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTop: { value: new THREE.Color(top) },
      uHor: { value: new THREE.Color(horizon) },
      uBel: { value: new THREE.Color(below) },
      uSun: { value: (sunDir ?? new THREE.Vector3(0, -1, 0)).clone().normalize() },
      uSunCol: { value: new THREE.Color(sunCol) },
      uSunOn: { value: sunDir ? 1 : 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uBel; uniform vec3 uSun; uniform vec3 uSunCol; uniform float uSunOn;
      varying vec3 vDir;
      void main() {
        float y = vDir.y;
        vec3 c = y > 0.0 ? mix(uHor, uTop, pow(clamp(y, 0.0, 1.0), 0.55)) : mix(uHor, uBel, pow(clamp(-y, 0.0, 1.0), 0.4));
        float s = max(dot(normalize(vDir), uSun), 0.0);
        c += uSunOn * (uSunCol * pow(s, 900.0) * 2.4 + uSunCol * pow(s, 12.0) * 0.18);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 16), mat);
  m.frustumCulled = false;
  m.renderOrder = -100;
  return m;
}

function softSpriteTex(inner = "rgba(255,255,255,1)", outer = "rgba(255,255,255,0)") {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, 6, 64, 64, 62);
  gr.addColorStop(0, inner);
  gr.addColorStop(1, outer);
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Puffy lit cloud clump made of squashed icospheres (real 3D, receives sun). */
function cloudClump(r: () => number, mat: THREE.Material, scale: number) {
  const g = new THREE.Group();
  const n = 5 + Math.floor(r() * 5);
  for (let i = 0; i < n; i++) {
    const s = scale * (0.45 + r() * 0.6);
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 2), mat);
    m.scale.y = 0.55;
    m.position.set((r() - 0.5) * scale * 2.6, (r() - 0.3) * scale * 0.5, (r() - 0.5) * scale * 1.6);
    m.receiveShadow = false;
    g.add(m);
  }
  return g;
}

// ---------------------------------------------------------------------------------------------
// Airliner pieces
// ---------------------------------------------------------------------------------------------
const FUS_R = 1.67;

interface PlaneParts {
  root: THREE.Group;
  nose: THREE.Group;
  mid: THREE.Group;
  rear: THREE.Group;
}

/** DC-9-style twinjet exterior (T-tail, rear engines, low wing) split into three breakable sections. */
function buildPlane(d: Disp[]): PlaneParts {
  const skin = new THREE.MeshPhysicalMaterial({ color: "#eef0f2", roughness: 0.32, metalness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25 });
  const belly = new THREE.MeshStandardMaterial({ color: "#aab2bc", roughness: 0.35, metalness: 0.6 });
  const stripe = new THREE.MeshStandardMaterial({ color: "#1c3f8f", roughness: 0.4, metalness: 0.2 });
  const red = new THREE.MeshStandardMaterial({ color: "#c42a2a", roughness: 0.4, metalness: 0.2 });
  const glass = new THREE.MeshStandardMaterial({ color: "#1b2733", roughness: 0.12, metalness: 0.8 });
  const win = new THREE.MeshStandardMaterial({ color: "#26323f", roughness: 0.15, metalness: 0.6 });
  const engMat = new THREE.MeshStandardMaterial({ color: "#c9ced5", roughness: 0.3, metalness: 0.75 });
  d.push(skin, belly, stripe, red, glass, win, engMat);

  const root = new THREE.Group();
  const nose = new THREE.Group();
  const mid = new THREE.Group();
  const rear = new THREE.Group();
  root.add(nose, mid, rear);

  const fus = (len: number, z: number, parent: THREE.Group) => {
    const g = new THREE.CylinderGeometry(FUS_R, FUS_R, len, 40, 1, true);
    g.rotateX(Math.PI / 2);
    const m = new THREE.Mesh(g, skin);
    m.position.z = z;
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    // cheatline stripe + belly band
    const sg = new THREE.CylinderGeometry(FUS_R + 0.012, FUS_R + 0.012, len, 40, 1, true, Math.PI * 0.42, Math.PI * 0.16);
    sg.rotateX(Math.PI / 2);
    const s1 = new THREE.Mesh(sg, stripe);
    s1.position.z = z;
    parent.add(s1);
    const s2 = s1.clone();
    s2.scale.x = -1;
    parent.add(s2);
    const bg = new THREE.CylinderGeometry(FUS_R + 0.006, FUS_R + 0.006, len, 40, 1, true, Math.PI * 0.78, Math.PI * 0.44);
    bg.rotateX(Math.PI / 2);
    const b = new THREE.Mesh(bg, belly);
    b.position.z = z;
    parent.add(b);
    // windows row
    for (let wz = z - len / 2 + 0.4; wz < z + len / 2 - 0.3; wz += 0.52) {
      for (const sx of [-1, 1]) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.22), win);
        w.position.set(sx * (FUS_R + 0.005), 0.36, wz);
        parent.add(w);
      }
    }
  };
  // nose section z -15..-5
  fus(8.0, -9.0, nose);
  const cone = new THREE.Mesh(new THREE.SphereGeometry(FUS_R, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), skin);
  cone.rotation.x = -Math.PI / 2;
  cone.scale.set(1, 2.3, 1);
  cone.position.z = -13.0;
  cone.castShadow = true;
  nose.add(cone);
  for (const sx of [-1, 1]) {
    const cw = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.32, 0.9), glass);
    cw.position.set(sx * 0.72, 0.95, -13.4);
    cw.rotation.y = sx * 0.5;
    cw.rotation.x = -0.35;
    nose.add(cw);
  }
  // middle section z -5..-1 (the chunk she fell in)
  fus(4.0, -3.0, mid);
  // rear section z -1..+12
  fus(10.0, 4.0, rear);
  const tailCone = new THREE.Mesh(new THREE.CylinderGeometry(FUS_R, 0.35, 4.2, 40, 1, true), skin);
  tailCone.rotation.x = Math.PI / 2;
  tailCone.position.set(0, 0.35, 11.1);
  tailCone.castShadow = true;
  rear.add(tailCone);
  // wings (attached to rear section)
  for (const sx of [-1, 1]) {
    const ws = new THREE.Shape();
    ws.moveTo(0, 0);
    ws.lineTo(13.5, 3.2);
    ws.lineTo(13.5, 4.6);
    ws.lineTo(0, 5.6);
    ws.closePath();
    const wg = new THREE.ExtrudeGeometry(ws, { depth: 0.28, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 });
    wg.rotateX(Math.PI / 2);
    const wm = new THREE.Mesh(wg, skin);
    wm.scale.x = sx;
    wm.position.set(sx * 0.9, -0.9, -0.6);
    wm.rotation.z = sx * 0.06;
    wm.castShadow = true;
    rear.add(wm);
  }
  // rear engines
  for (const sx of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.55, 3.6, 28), engMat);
    e.rotation.x = Math.PI / 2;
    e.position.set(sx * 2.55, 0.7, 7.8);
    e.castShadow = true;
    rear.add(e);
    const intake = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.07, 10, 28), engMat);
    intake.position.set(sx * 2.55, 0.7, 6.0);
    rear.add(intake);
    const dark = new THREE.Mesh(new THREE.CircleGeometry(0.55, 24), glass);
    dark.position.set(sx * 2.55, 0.7, 6.01);
    dark.rotation.y = Math.PI;
    rear.add(dark);
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.22, 1.6), skin);
    pylon.position.set(sx * 1.7, 0.6, 7.8);
    rear.add(pylon);
  }
  // T-tail
  const fin = new THREE.Shape();
  fin.moveTo(0, 0);
  fin.lineTo(3.4, 0);
  fin.lineTo(4.6, 4.6);
  fin.lineTo(2.9, 4.6);
  fin.closePath();
  const fg = new THREE.ExtrudeGeometry(fin, { depth: 0.22, bevelEnabled: false });
  fg.rotateY(-Math.PI / 2);
  const finM = new THREE.Mesh(fg, skin);
  finM.position.set(0.11, 1.4, 8.6);
  finM.castShadow = true;
  rear.add(finM);
  const finStripe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.9, 1.8), red);
  finStripe.position.set(0, 4.3, 12.6);
  finStripe.rotation.x = -0.28;
  rear.add(finStripe);
  const stab = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.16, 1.7), skin);
  stab.position.set(0, 6.0, 13.2);
  stab.castShadow = true;
  rear.add(stab);
  root.rotation.x = 0.02;
  return { root, nose, mid, rear };
}

/** Jagged torn-metal ring for a broken fuselage end. */
function tornRing(r: () => number, mat: THREE.Material, z: number, dir: 1 | -1) {
  const g = new THREE.Group();
  const n = 26;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const len = 0.15 + r() * 0.55;
    const tri = new THREE.BufferGeometry();
    const a0 = a - Math.PI / n;
    const a1 = a + Math.PI / n;
    const rr = FUS_R + 0.004;
    const tipA = a + (r() - 0.5) * 0.12;
    const v = new Float32Array([
      Math.sin(a0) * rr, Math.cos(a0) * rr, 0,
      Math.sin(a1) * rr, Math.cos(a1) * rr, 0,
      Math.sin(tipA) * (rr + (r() - 0.3) * 0.25), Math.cos(tipA) * (rr + (r() - 0.3) * 0.25), dir * len,
    ]);
    tri.setAttribute("position", new THREE.BufferAttribute(v, 3));
    tri.computeVertexNormals();
    const m = new THREE.Mesh(tri, mat);
    m.position.z = z;
    m.castShadow = true;
    g.add(m);
  }
  return g;
}

/** Detailed cabin section with seats, bins, floor, cart — open, torn at both ends. Floor at local y = 0. */
function buildCabinChunk(d: Disp[], r: () => number, len = 4.2) {
  const g = new THREE.Group();
  const axisY = 0.72;
  const wallTex = createPaintedWallPBR("#e6e0d2", 2, 2);
  const wallMat = pbrMat(wallTex, d, { side: THREE.DoubleSide, roughness: 0.75 });
  const shellOut = new THREE.MeshStandardMaterial({ color: "#d9dde2", roughness: 0.35, metalness: 0.55, side: THREE.DoubleSide });
  const torn = new THREE.MeshStandardMaterial({ color: "#6f747b", roughness: 0.45, metalness: 0.8, side: THREE.DoubleSide });
  const carpet = pbrMat(createFabricPBR("#7a3a2a", "#5a2a1e", 3, 4), d, { roughness: 0.95 });
  const seatFab = pbrMat(createFabricPBR("#c8742e", "#8e4c1a", 2, 2), d, { roughness: 0.9 });
  const seatFrame = std("#3b3a3d", 0.5, 0.6);
  const binMat = std("#efe9dc", 0.55);
  const cartMat = new THREE.MeshStandardMaterial({ color: "#d4d9df", roughness: 0.38, metalness: 0.45 });
  const winGlow = new THREE.MeshStandardMaterial({ color: "#d8ecff", emissive: "#bfe0ff", emissiveIntensity: 1.6, roughness: 0.2 });
  d.push(shellOut, torn, seatFrame, binMat, cartMat, winGlow);

  const inner = new THREE.CylinderGeometry(FUS_R - 0.06, FUS_R - 0.06, len, 40, 1, true);
  inner.rotateX(Math.PI / 2);
  const innerM = new THREE.Mesh(inner, wallMat);
  innerM.position.y = axisY;
  innerM.receiveShadow = true;
  g.add(innerM);
  const outer = new THREE.CylinderGeometry(FUS_R, FUS_R, len, 40, 1, true);
  outer.rotateX(Math.PI / 2);
  const outerM = new THREE.Mesh(outer, shellOut);
  outerM.position.y = axisY;
  outerM.castShadow = true;
  g.add(outerM);
  const fl = box(g, 3.0, 0.06, len, carpet, 0, -0.03, 0);
  fl.castShadow = false;
  // torn ends
  const front = tornRing(r, torn, len / 2, 1);
  front.position.y = axisY;
  g.add(front);
  const back = tornRing(r, torn, -len / 2, -1);
  back.position.y = axisY;
  g.add(back);
  // windows glowing with sky
  for (let wz = -len / 2 + 0.35; wz < len / 2 - 0.2; wz += 0.52) {
    for (const sx of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.3), winGlow);
      w.position.set(sx * (FUS_R - 0.09), axisY + 0.36, wz);
      w.rotation.y = -sx * Math.PI / 2;
      g.add(w);
    }
  }
  // overhead bins
  for (const sx of [-1, 1]) {
    const b = box(g, 0.62, 0.36, len - 0.1, binMat, sx * 1.05, 1.86, 0);
    b.rotation.z = sx * 0.32;
  }
  // seats rows (face +z)
  for (let z = -len / 2 + 0.55; z < len / 2 - 0.4; z += 0.86) {
    for (const sx of [-1, 1]) {
      for (const k of [0, 1]) {
        const x = sx * (0.62 + k * 0.5);
        const seat = new THREE.Group();
        seat.position.set(x, 0, z);
        rbox(seat, 0.46, 0.12, 0.46, 0.04, seatFab, 0, 0.42, 0.02);
        rbox(seat, 0.46, 0.7, 0.12, 0.04, seatFab, 0, 0.8, -0.22).rotation.x = -0.12;
        box(seat, 0.04, 0.36, 0.4, seatFrame, -0.22, 0.2, 0);
        box(seat, 0.04, 0.36, 0.4, seatFrame, 0.22, 0.2, 0);
        rbox(seat, 0.42, 0.14, 0.1, 0.03, std("#efe6d4", 0.9), 0, 1.13, -0.26);
        g.add(seat);
      }
    }
  }
  // catering trolley
  const cart = new THREE.Group();
  rbox(cart, 0.32, 1.0, 0.78, 0.03, cartMat, 0, 0.52, 0);
  box(cart, 0.34, 0.04, 0.8, std("#8b929b", 0.4, 0.4), 0, 1.04, 0);
  for (const dz of [-0.3, 0.3]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 12), seatFrame);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(0, 0.02, dz);
    cart.add(wheel);
  }
  box(cart, 0.04, 0.12, 0.5, std("#b23a2a", 0.5), 0.17, 0.82, 0);
  g.add(cart);
  return { g, cart, axisY };
}

// ---------------------------------------------------------------------------------------------
// SKY
// ---------------------------------------------------------------------------------------------
export const SKY_MODES: Record<number, "fall" | "cruise" | "explode"> = { 1: "fall", 2: "fall", 6: "cruise", 7: "explode", 8: "fall", 9: "fall" };

export function buildSkyEnv(): VesnaEnv {
  const group = new THREE.Group();
  const d: Disp[] = [];
  const r = rng(72);
  const sunDir = new THREE.Vector3(-0.55, 0.42, -0.72).normalize();
  group.add(skyDome("#2f6fd0", "#b9d6f2", "#e6eef7", sunDir));

  const sun = new THREE.DirectionalLight("#fff1d8", 3.4);
  const keyLightPos = sunDir.clone().multiplyScalar(40);
  sun.position.copy(keyLightPos);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -18;
  sun.shadow.camera.right = 18;
  sun.shadow.camera.top = 18;
  sun.shadow.camera.bottom = -18;
  sun.shadow.camera.far = 120;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  group.add(sun, sun.target);
  group.add(new THREE.HemisphereLight("#a9cdf5", "#f2f2ee", 1.1));

  // cloud sea far below
  const cloudMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, emissive: "#8fa8c8", emissiveIntensity: 0.18 });
  d.push(cloudMat);
  const sea = new THREE.Group();
  for (let i = 0; i < 70; i++) {
    const c = cloudClump(r, cloudMat, 6 + r() * 9);
    c.position.set((r() - 0.5) * 420, -70 + r() * 8, (r() - 0.5) * 420);
    sea.add(c);
  }
  group.add(sea);
  const seaFloor = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), std("#f4f7fb", 1, 0, { emissive: "#9fb5d0", emissiveIntensity: 0.25 }));
  seaFloor.rotation.x = -Math.PI / 2;
  seaFloor.position.y = -72;
  group.add(seaFloor);

  // passing mid-level clouds (rush upward in fall mode, drift backward in cruise)
  const wispTex = softSpriteTex("rgba(255,255,255,0.95)", "rgba(255,255,255,0)");
  d.push(wispTex);
  const wispMat = new THREE.SpriteMaterial({ map: wispTex, depthWrite: false, fog: false, opacity: 0.85 });
  const wisps: Array<{ s: THREE.Sprite; base: THREE.Vector3; sp: number }> = [];
  for (let i = 0; i < 46; i++) {
    const s = new THREE.Sprite(wispMat);
    const sc = 3 + r() * 9;
    s.scale.set(sc * 1.6, sc, 1);
    const base = new THREE.Vector3((r() - 0.5) * 60, (r() - 0.5) * 80, (r() - 0.5) * 60 - 10);
    // keep the camera corridor around the chunk clear
    if (Math.abs(base.x) < 7 && Math.abs(base.z) < 9) base.x += base.x < 0 ? -9 : 9;
    s.position.copy(base);
    group.add(s);
    wisps.push({ s, base, sp: 0.8 + r() * 0.8 });
  }
  // fast speed streak lines (fall mode)
  const streakMat = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.35, depthWrite: false, fog: false });
  d.push(streakMat);
  const streaks: Array<{ m: THREE.Mesh; base: THREE.Vector3 }> = [];
  for (let i = 0; i < 40; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.025, 2.6 + r() * 3, 0.025), streakMat);
    let x = (r() - 0.5) * 16;
    let z = (r() - 0.5) * 16;
    if (Math.abs(x) < 2.4 && Math.abs(z) < 3.6) x += x < 0 ? -3 : 3;
    const base = new THREE.Vector3(x, (r() - 0.5) * 30, z);
    m.position.copy(base);
    group.add(m);
    streaks.push({ m, base });
  }

  const plane = buildPlane(d);
  group.add(plane.root);

  // falling cabin chunk with interior
  const chunk = buildCabinChunk(d, r, 4.2);
  const fallRoot = new THREE.Group();
  fallRoot.add(chunk.g);
  chunk.cart.position.set(0.05, 0, 1.45);
  chunk.cart.rotation.y = 0.55;
  group.add(fallRoot);
  const vesnaSeat = new THREE.Object3D();
  vesnaSeat.position.set(0.62, 0.46, 1.1);
  chunk.g.add(vesnaSeat);

  // explosion: fireball + smoke + debris
  const fireMat = new THREE.MeshStandardMaterial({ color: "#ffb347", emissive: "#ff7a1a", emissiveIntensity: 6, roughness: 1, transparent: true });
  const smokeMat = new THREE.MeshStandardMaterial({ color: "#3a3836", roughness: 1, transparent: true, opacity: 0.85 });
  d.push(fireMat, smokeMat);
  const fire = new THREE.Group();
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), i < 4 ? fireMat : smokeMat);
    m.position.set((r() - 0.5) * 1.6, (r() - 0.5) * 1.2, (r() - 0.5) * 1.6);
    fire.add(m);
  }
  fire.position.set(0, -0.4, -5);
  group.add(fire);
  const debris: Array<{ m: THREE.Mesh; v: THREE.Vector3; w: THREE.Vector3 }> = [];
  const debMat = std("#cfd3d8", 0.4, 0.7);
  d.push(debMat);
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.1 + r() * 0.5, 0.04, 0.1 + r() * 0.4), debMat);
    m.castShadow = true;
    group.add(m);
    debris.push({ m, v: new THREE.Vector3((r() - 0.5) * 0.5, (r() - 0.2) * 0.35, (r() - 0.5) * 0.5), w: new THREE.Vector3(r(), r(), r()).multiplyScalar(0.4) });
  }
  const boomLight = new THREE.PointLight("#ff8a3a", 0, 40, 1.6);
  boomLight.position.set(0, 0, -5);
  group.add(boomLight);

  const BOOM = 415;

  const update = (frame: number, shotId: number) => {
    const mode = SKY_MODES[shotId] ?? "fall";
    const t = frame / 30;
    plane.root.visible = mode !== "fall";
    fallRoot.visible = mode === "fall";
    fire.visible = mode === "explode" && frame >= BOOM;
    boomLight.intensity = 0;
    for (const dbr of debris) dbr.m.visible = mode === "explode" && frame >= BOOM;
    for (const st of streaks) st.m.visible = mode === "fall" && shotId !== 2;

    // wisps
    for (const w of wisps) {
      const p = w.base.clone();
      if (mode === "fall") {
        p.y = ((w.base.y + t * 38 * w.sp + 40) % 80) - 40;
      } else {
        p.z = ((w.base.z + t * 30 * w.sp + 40) % 80) - 40;
        p.y = w.base.y * 0.25 - 6;
      }
      w.s.position.copy(p);
    }
    for (const st of streaks) {
      st.m.position.set(st.base.x, ((st.base.y + t * 55 + 15) % 30) - 15, st.base.z);
    }
    // cloud sea rises slowly as she falls (fall shots), fixed in cruise
    sea.position.y = mode === "fall" ? Math.min(30, (frame - 0) * 0.02) : 0;
    sea.position.z = mode === "fall" ? 0 : -((t * 30) % 60);

    // chunk tumble (gentle in close shots, stronger in wide)
    if (mode === "fall") {
      const wide = shotId === 2;
      fallRoot.rotation.set(Math.sin(t * 0.9) * (wide ? 0.5 : 0.05), t * (wide ? 0.35 : 0.0), Math.sin(t * 1.3) * (wide ? 0.6 : 0.04) + (wide ? t * 0.25 : 0));
    }

    // plane break-up
    plane.nose.position.set(0, 0, 0);
    plane.nose.rotation.set(0, 0, 0);
    plane.mid.position.set(0, 0, 0);
    plane.mid.rotation.set(0, 0, 0);
    plane.rear.position.set(0, 0, 0);
    plane.rear.rotation.set(0, 0, 0);
    if (mode === "explode" && frame >= BOOM) {
      const k = (frame - BOOM) / 30;
      const e = 1 - Math.exp(-k * 2.2);
      plane.nose.position.set(-0.4 * e, -2.2 * k * k - 0.6 * e, -1.6 * e);
      plane.nose.rotation.set(-0.6 * e, 0.15 * e, 0.4 * e);
      plane.mid.position.set(0.3 * e, -1.2 * k * k, 0.2 * e);
      plane.mid.rotation.set(0.3 * e, -0.2 * e, -0.5 * e);
      plane.rear.position.set(0.2 * e, 0.4 * e - 0.8 * k * k, 1.6 * e);
      plane.rear.rotation.set(0.35 * e, 0.05 * e, 0.12 * e);
      const fk = Math.min(1, k * 3);
      fire.scale.setScalar(0.4 + fk * 1.3);
      fireMat.opacity = Math.max(0, 1 - k * 1.1);
      smokeMat.opacity = 0.75 * Math.min(1, k * 2.5);
      fireMat.emissiveIntensity = 7 * Math.max(0, 1 - k * 1.2) + 0.5;
      boomLight.intensity = 260 * Math.max(0, 1 - k * 1.5);
      for (const dbr of debris) {
        const f = frame - BOOM;
        dbr.m.position.set(dbr.v.x * f, -5 + dbr.v.y * f - 0.004 * f * f, -5 + dbr.v.z * f);
        dbr.m.rotation.set(dbr.w.x * f, dbr.w.y * f, dbr.w.z * f);
      }
    }
  };

  return {
    group,
    keyLightPos,
    update,
    anchors: { vesnaSeat, chunk: chunk.g, cart: chunk.cart },
    dispose: () => d.forEach((x) => x.dispose()),
  };
}

// ---------------------------------------------------------------------------------------------
// CABIN + GALLEY (aisle along z, galley at +z)
// ---------------------------------------------------------------------------------------------
export function buildCabinEnv(): VesnaEnv {
  const group = new THREE.Group();
  const d: Disp[] = [];
  const r = rng(11);
  const L = 14;
  const zc = -4.5; // cabin center
  const axisY = 0.72;
  const wallMat = pbrMat(createPaintedWallPBR("#e9e3d5", 6, 2), d, { side: THREE.BackSide, roughness: 0.72 });
  const carpet = pbrMat(createFabricPBR("#7a3a2a", "#58281c", 6, 14), d, { roughness: 0.95 });
  const seatFab = pbrMat(createFabricPBR("#c8742e", "#8e4c1a", 2, 2), d, { roughness: 0.9 });
  const seatFab2 = pbrMat(createFabricPBR("#9a4a24", "#6e3215", 2, 2), d, { roughness: 0.9 });
  const seatFrame = std("#3b3a3d", 0.5, 0.6);
  const binMat = std("#f1ebde", 0.5);
  const winGlow = new THREE.MeshStandardMaterial({ color: "#e9f4ff", emissive: "#cfe7ff", emissiveIntensity: 2.2, roughness: 0.2 });
  const lightStrip = new THREE.MeshStandardMaterial({ color: "#fff6e4", emissive: "#ffe9c4", emissiveIntensity: 2.4 });
  const steel = new THREE.MeshStandardMaterial({ color: "#c3c9d1", roughness: 0.26, metalness: 0.85 });
  const laminate = pbrMat(createWoodPlankPBR("#c9b48e", "#a48c64", 2, 2), d, { roughness: 0.55 });
  d.push(seatFrame, binMat, winGlow, lightStrip, steel);

  const shell = new THREE.CylinderGeometry(FUS_R, FUS_R, L + 4, 48, 1, true);
  shell.rotateX(Math.PI / 2);
  const shellM = new THREE.Mesh(shell, wallMat);
  shellM.position.set(0, axisY, zc + 2);
  shellM.receiveShadow = true;
  group.add(shellM);
  const fl = box(group, 3.2, 0.06, L + 4, carpet, 0, -0.03, zc + 2, false);
  fl.receiveShadow = true;
  // aisle runner
  box(group, 0.62, 0.012, L, std("#5e2a1f", 0.95), 0, 0.006, zc, false);

  // windows + light strips + bins
  for (let z = zc - L / 2; z < 0.2; z += 0.52) {
    for (const sx of [-1, 1]) {
      const fr = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.035, 8, 20), std("#d8d2c4", 0.5));
      fr.scale.set(0.8, 1.15, 1);
      fr.position.set(sx * (FUS_R - 0.06), axisY + 0.36, z);
      fr.rotation.y = Math.PI / 2;
      group.add(fr);
      const w = new THREE.Mesh(new THREE.CircleGeometry(0.14, 20), winGlow);
      w.scale.set(0.8, 1.15, 1);
      w.position.set(sx * (FUS_R - 0.075), axisY + 0.36, z);
      w.rotation.y = -sx * Math.PI / 2;
      group.add(w);
    }
  }
  for (const sx of [-1, 1]) {
    const b = rbox(group, 0.66, 0.4, L - 0.4, 0.05, binMat, sx * 1.04, 1.86, zc);
    b.rotation.z = sx * 0.3;
    const ls = box(group, 0.08, 0.03, L - 0.4, lightStrip, sx * 0.66, 2.06, zc, false);
    ls.castShadow = false;
  }
  // seats (passengers face +z, toward the galley)
  const seatSlots: THREE.Object3D[] = [];
  for (let z = -1.3; z > zc - L / 2 + 0.6; z -= 0.86) {
    for (const sx of [-1, 1]) {
      for (const k of [0, 1]) {
        const x = sx * (0.66 + k * 0.5);
        const seat = new THREE.Group();
        seat.position.set(x, 0, z);
        const fab = (Math.round(z / 0.86) + k) % 3 === 0 ? seatFab2 : seatFab;
        rbox(seat, 0.47, 0.13, 0.47, 0.04, fab, 0, 0.42, 0.02);
        const back = rbox(seat, 0.47, 0.74, 0.13, 0.04, fab, 0, 0.82, -0.23);
        back.rotation.x = -0.1;
        box(seat, 0.04, 0.37, 0.42, seatFrame, -0.23, 0.2, 0);
        box(seat, 0.04, 0.37, 0.42, seatFrame, 0.23, 0.2, 0);
        rbox(seat, 0.43, 0.15, 0.1, 0.03, std("#f2ead8", 0.9), 0, 1.17, -0.28);
        box(seat, 0.06, 0.05, 0.4, seatFrame, sx * -0.25, 0.62, 0.0);
        group.add(seat);
        const slot = new THREE.Object3D();
        slot.position.set(x, 0.46, z + 0.06);
        group.add(slot);
        seatSlots.push(slot);
      }
    }
  }

  // GALLEY (z 0.3 .. 3.4): steel counters, ovens, cabinets, curtain
  const gal = new THREE.Group();
  group.add(gal);
  const backWall = box(gal, 3.4, 2.4, 0.1, pbrMat(createPaintedWallPBR("#ddd6c6", 2, 2), d), 0, 1.2, 3.45);
  backWall.castShadow = false;
  for (const sx of [-1, 1]) {
    rbox(gal, 1.1, 1.0, 0.62, 0.02, steel, sx * 0.95, 0.5, 3.05);
    box(gal, 1.12, 0.04, 0.66, laminate, sx * 0.95, 1.02, 3.05);
    // oven doors / drawers
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        const dr = rbox(gal, 0.46, 0.4, 0.04, 0.012, std("#d6dbe1", 0.3, 0.8), sx * 0.95 + (j - 0.5) * 0.5, 0.28 + i * 0.44, 2.73);
        dr.castShadow = false;
      }
    }
    // upper cabinets
    rbox(gal, 1.1, 0.5, 0.4, 0.02, steel, sx * 0.95, 1.75, 3.2);
    // coffee pots on counter
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.22, 16), std("#3d2b22", 0.2, 0.3));
    pot.position.set(sx * 0.7, 1.15, 2.95);
    pot.castShadow = true;
    gal.add(pot);
    // curtains (fabric folds) at galley entrance sides
    for (let i = 0; i < 5; i++) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 10), pbrMat(createFabricPBR("#2c4f8f", "#1e3a6a", 1, 2), d));
      c.position.set(sx * (1.15 + i * 0.07), 1.05, 0.35 + Math.sin(i) * 0.03);
      c.castShadow = true;
      gal.add(c);
    }
  }
  // the galley trolley (foreground prop)
  const cart = new THREE.Group();
  rbox(cart, 0.32, 1.0, 0.78, 0.03, steel, 0, 0.52, 0);
  box(cart, 0.34, 0.04, 0.8, std("#2f3237", 0.4, 0.5), 0, 1.04, 0);
  for (let i = 0; i < 3; i++) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.08, 12), std("#f7f2e8", 0.4));
    cup.position.set((i - 1) * 0.08, 1.1, 0.2);
    cart.add(cup);
  }
  cart.position.set(0.95, 0, 1.25);
  cart.rotation.y = 1.4;
  group.add(cart);
  // egg carton on counter
  const carton = rbox(gal, 0.3, 0.07, 0.16, 0.015, std("#c8b593", 0.95), -0.7, 1.08, 2.95);
  carton.castShadow = true;

  // lights: window sun from the right side, warm ceiling fill, galley practicals
  const keyLightPos = new THREE.Vector3(6, 4.2, -3);
  const sun = new THREE.DirectionalLight("#fff0d4", 2.6);
  sun.position.copy(keyLightPos);
  sun.target.position.set(0, 0.6, -1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -8;
  sun.shadow.camera.right = 8;
  sun.shadow.camera.top = 8;
  sun.shadow.camera.bottom = -8;
  sun.shadow.camera.far = 30;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  group.add(sun, sun.target);
  group.add(new THREE.HemisphereLight("#fff4e2", "#6b4636", 1.25));
  for (let z = 2.6; z > zc - L / 2; z -= 2.6) {
    const p = new THREE.PointLight("#ffe2b0", 4.5, 4.5, 1.6);
    p.position.set(0, 1.95, z);
    group.add(p);
  }
  void r;

  return {
    group,
    keyLightPos,
    update: () => {},
    anchors: Object.fromEntries(seatSlots.map((s, i) => [`seat${i}`, s])),
    dispose: () => d.forEach((x) => x.dispose()),
  };
}

// ---------------------------------------------------------------------------------------------
// SNOWY FOREST MOUNTAINSIDE (flat clearing at origin, slope rises toward -z)
// ---------------------------------------------------------------------------------------------
export function forestHeight(x: number, z: number) {
  const up = Math.max(0, -z - 2.5);
  const slope = up * 0.5 + Math.max(0, up - 10) * 0.25;
  const n = Math.sin(x * 0.35) * 0.35 + Math.cos(z * 0.27 + x * 0.12) * 0.3;
  return slope + n * Math.min(1, up / 3 + 0.25) + (z > 4 ? -(z - 4) * 0.18 : 0);
}

export function buildForestEnv(): VesnaEnv {
  const group = new THREE.Group();
  const d: Disp[] = [];
  const r = rng(1972);
  const sunDir = new THREE.Vector3(0.75, 0.28, -0.6).normalize();
  group.add(skyDome("#5d7fae", "#e8d9cc", "#d9dfe8", sunDir, "#ffd9a8"));

  const snowSet = createPaintedWallPBR("#f2f5fa", 24, 24);
  const snowMat = pbrMat(snowSet, d, { roughness: 0.92, normalScale: new THREE.Vector2(0.35, 0.35) });
  const tg = new THREE.PlaneGeometry(160, 160, 160, 160);
  tg.rotateX(-Math.PI / 2);
  const pos = tg.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, forestHeight(x, z));
  }
  tg.computeVertexNormals();
  const terrain = new THREE.Mesh(tg, snowMat);
  terrain.receiveShadow = true;
  group.add(terrain);

  // distant snowy mountains
  const rockMat = std("#7b8597", 0.9);
  const capMat = std("#f4f6fb", 0.85);
  d.push(rockMat, capMat);
  for (let i = 0; i < 9; i++) {
    const h = 30 + r() * 40;
    const rad = 30 + r() * 30;
    const m = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 7), rockMat);
    const ang = -Math.PI / 2 + (i - 4) * 0.33;
    m.position.set(Math.cos(ang) * 120, h / 2 + 5, Math.sin(ang) * 120);
    m.rotation.y = r() * 3;
    group.add(m);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.45, h * 0.45, 7), capMat);
    cap.position.set(m.position.x, h + 5 - h * 0.225 + 0.3, m.position.z);
    cap.rotation.y = m.rotation.y;
    group.add(cap);
  }

  // pine trees (snow-laden tiers)
  const needle = std("#24402f", 0.85);
  const needle2 = std("#1e3628", 0.85);
  const bark = std("#4a3426", 0.9);
  const snowCap = std("#f6f8fc", 0.8);
  d.push(needle, needle2, bark, snowCap);
  const makeTree = (scale: number) => {
    const t = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 1.6, 8), bark);
    trunk.position.y = 0.8;
    trunk.castShadow = true;
    t.add(trunk);
    const tiers = 4;
    for (let i = 0; i < tiers; i++) {
      const rr = 1.25 - i * 0.24;
      const y = 1.1 + i * 0.85;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(rr, 1.35, 9), i % 2 ? needle2 : needle);
      cone.position.y = y;
      cone.castShadow = true;
      cone.receiveShadow = true;
      t.add(cone);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(rr * 0.82, 0.5, 9), snowCap);
      cap.position.y = y + 0.38;
      cap.castShadow = true;
      t.add(cap);
    }
    t.scale.setScalar(scale);
    return t;
  };
  const corridor: Array<{ t: THREE.Group; x: number; z: number }> = [];
  for (let i = 0; i < 260; i++) {
    const x = (r() - 0.5) * 90;
    const z = -r() * 70 + 12;
    // clearing + camera lanes + slide corridor
    if (Math.hypot(x, z) < 5.5) continue;
    if (z > -3 && Math.abs(x - 2) < 4 && z < 14) continue;
    if (Math.abs(x) < 1.9 && z < 0) continue;
    if (x > 1.8 && x < 12 && z < -2 && z > -16) continue;
    const t = makeTree(0.9 + r() * 0.9);
    t.position.set(x, forestHeight(x, z) - 0.1, z);
    t.rotation.y = r() * 6;
    group.add(t);
    if (Math.abs(x) < 4.5 && z < -2 && z > -22) corridor.push({ t, x, z });
  }
  // a few trees right along the slide corridor (they bend in shot 18)
  for (let z = -4; z > -20; z -= 2.6) {
    for (const sx of [-1]) {
      const x = sx * (2.3 + r() * 0.6);
      const t = makeTree(1.0 + r() * 0.4);
      t.position.set(x, forestHeight(x, z) - 0.1, z);
      group.add(t);
      corridor.push({ t, x, z });
    }
  }

  // the wreck (static, in the clearing)
  const wreck = buildCabinChunk(d, r, 3.6);
  wreck.g.position.set(0, 0.0, -0.6);
  wreck.g.rotation.set(0, 0.0, 0.08);
  wreck.cart.position.set(-0.3, 0, 0.9);
  wreck.cart.rotation.y = 0.5;
  group.add(wreck.g);
  // snow drift piled against the wreck
  const drift = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), snowMat);
  drift.scale.set(2.6, 0.55, 3.2);
  drift.position.set(0, -0.5, -0.6);
  drift.receiveShadow = true;
  group.add(drift);
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.6 + r() * 0.5, 16, 10), snowMat);
    s.scale.y = 0.4;
    s.position.set((r() - 0.5) * 5, 0.0, 1.2 + r() * 1.5);
    s.receiveShadow = true;
    group.add(s);
  }
  const vesnaSeat = new THREE.Object3D();
  vesnaSeat.position.set(0.62, 0.45, 0.62);
  wreck.g.add(vesnaSeat);

  // sliding / falling copy of the chunk
  const slider = buildCabinChunk(d, r, 3.6);
  group.add(slider.g);

  // snow burst particles
  const puffTex = softSpriteTex("rgba(255,255,255,0.95)", "rgba(255,255,255,0)");
  d.push(puffTex);
  const puffMat = new THREE.SpriteMaterial({ map: puffTex, depthWrite: false, opacity: 0.9 });
  const puffs: Array<{ s: THREE.Sprite; v: THREE.Vector3 }> = [];
  for (let i = 0; i < 40; i++) {
    const s = new THREE.Sprite(puffMat);
    s.visible = false;
    group.add(s);
    const a = r() * Math.PI * 2;
    puffs.push({ s, v: new THREE.Vector3(Math.cos(a) * (0.08 + r() * 0.15), 0.05 + r() * 0.16, Math.sin(a) * (0.08 + r() * 0.15)) });
  }
  // falling snowflakes everywhere
  const flakeMat = new THREE.PointsMaterial({ color: "#ffffff", size: 0.05, transparent: true, opacity: 0.85, depthWrite: false });
  const fg = new THREE.BufferGeometry();
  const fpos = new Float32Array(900 * 3);
  for (let i = 0; i < 900; i++) {
    fpos[i * 3] = (r() - 0.5) * 24;
    fpos[i * 3 + 1] = r() * 10;
    fpos[i * 3 + 2] = (r() - 0.5) * 24;
  }
  fg.setAttribute("position", new THREE.BufferAttribute(fpos, 3));
  const flakes = new THREE.Points(fg, flakeMat);
  group.add(flakes);
  d.push(flakeMat, fg);

  // light: low winter sun + cold sky fill
  const keyLightPos = sunDir.clone().multiplyScalar(30);
  const sun = new THREE.DirectionalLight("#ffd6a6", 3.2);
  sun.position.copy(keyLightPos);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -16;
  sun.shadow.camera.right = 16;
  sun.shadow.camera.top = 16;
  sun.shadow.camera.bottom = -16;
  sun.shadow.camera.far = 80;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.04;
  group.add(sun, sun.target);
  group.add(new THREE.HemisphereLight("#a9c1e8", "#e9e5e0", 1.35));
  const interior = new THREE.PointLight("#ffe7c2", 2.0, 4, 1.8);
  interior.position.set(0, 1.4, 0.4);
  group.add(interior);

  const IMPACT = 586;
  const update = (frame: number, shotId: number) => {
    // flakes drift
    const arr = fg.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < 900; i++) {
      const y0 = fpos[i * 3 + 1];
      arr.setY(i, ((y0 - frame * 0.03) % 10 + 10) % 10);
    }
    arr.needsUpdate = true;

    // falling-in impact (shot 10)
    const wreckFinal = new THREE.Vector3(0, 0, -0.6);
    slider.g.visible = false;
    wreck.g.visible = true;
    for (const p of puffs) p.s.visible = false;
    if (shotId === 10) {
      if (frame < IMPACT) {
        wreck.g.visible = false;
        slider.g.visible = true;
        const k = IMPACT - frame;
        slider.g.position.set(wreckFinal.x + k * 0.5, wreckFinal.y + k * 2.4, wreckFinal.z - k * 1.6);
        slider.g.rotation.set(-0.35 - k * 0.02, 0.2, 0.25 + k * 0.03);
      }
      const f = frame - IMPACT;
      if (f >= 0 && f < 40) {
        puffs.forEach((p, i) => {
          p.s.visible = true;
          const sc = 0.6 + f * 0.09 + (i % 5) * 0.2;
          p.s.scale.set(sc, sc, 1);
          p.s.position.set(p.v.x * f * 1.2, 0.3 + p.v.y * f - 0.002 * f * f, -0.6 + p.v.z * f * 1.2);
          (p.s.material as THREE.SpriteMaterial).opacity = Math.max(0, 0.95 - f / 40);
        });
      }
    }
    // slide down the slope (shot 18): trees bend as it passes
    let sliderZ = 99;
    if (shotId === 18) {
      slider.g.visible = true;
      const u = (frame - 1118) / 62;
      sliderZ = -19 + u * 13;
      const x = 0;
      const y = forestHeight(x, sliderZ) + 0.05;
      slider.g.position.set(x, y, sliderZ);
      const ahead = forestHeight(x, sliderZ + 1);
      slider.g.rotation.set(Math.atan2(y - ahead, 1), 0, Math.sin(frame * 0.2) * 0.04);
      if (frame % 2 === 0) {
        /* noop: deterministic */
      }
      puffs.forEach((p, i) => {
        const age = (frame + i * 3) % 24;
        p.s.visible = true;
        const sc = 0.5 + age * 0.07;
        p.s.scale.set(sc, sc, 1);
        p.s.position.set((i % 2 ? 1 : -1) * (1.4 + age * 0.06), y + 0.2 + age * 0.05, sliderZ + 1.6 - age * 0.12);
        (p.s.material as THREE.SpriteMaterial).opacity = 0.7 * (1 - age / 24);
      });
    }
    for (const c of corridor) {
      const dz = c.z - sliderZ;
      const near = Math.max(0, 1 - Math.abs(dz) / 3.5) * Math.max(0, 1 - (Math.abs(c.x) - 1.5) / 3);
      c.t.rotation.z = -Math.sign(c.x) * -near * 0.45;
      c.t.rotation.x = near * 0.25;
    }
  };

  return {
    group,
    keyLightPos,
    update,
    anchors: { vesnaSeat, wreck: wreck.g },
    dispose: () => d.forEach((x) => x.dispose()),
  };
}

// ---------------------------------------------------------------------------------------------
// HOSPITAL ROOM (1970s ward, bed front edge z ≈ 0.10, seat y = 0.62)
// ---------------------------------------------------------------------------------------------
export const HOSPITAL_SEAT_Y = 0.62;

export function buildHospitalEnv(): VesnaEnv {
  const group = new THREE.Group();
  const d: Disp[] = [];
  const wall = pbrMat(createPaintedWallPBR("#bcd3c4", 3, 2), d, { roughness: 0.85 });
  const wallLow = pbrMat(createPaintedWallPBR("#7fa595", 3, 1), d, { roughness: 0.6 });
  const floorMat = pbrMat(createConcreteFloorPBR(5, 5), d, { color: "#cfc8b8", roughness: 0.45 });
  const sheet = pbrMat(createFabricPBR("#f2f4f6", "#d5dbe3", 4, 4), d, { roughness: 0.9 });
  const blanket = pbrMat(createFabricPBR("#c9d4e6", "#9fb0cc", 3, 3), d, { roughness: 0.9 });
  const metal = std("#e8ecef", 0.35, 0.5);
  const chrome = std("#c9ced4", 0.2, 0.9);
  d.push(metal, chrome);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);
  const back = box(group, 12, 4, 0.1, wall, 0, 2, -3.1, false);
  back.receiveShadow = true;
  box(group, 12, 1.1, 0.12, wallLow, 0, 0.55, -3.04, false);
  const left = box(group, 0.1, 4, 12, wall, -2.6, 2, 0.5, false);
  left.receiveShadow = true;
  box(group, 0.12, 1.1, 12, wallLow, -2.54, 0.55, 0.5, false);
  const right = box(group, 0.1, 4, 12, wall, 3.6, 2, 0.5, false);
  right.receiveShadow = true;

  // window on back wall (winter daylight)
  const winGlow = new THREE.MeshStandardMaterial({ color: "#eaf2ff", emissive: "#dfeaff", emissiveIntensity: 2.4 });
  d.push(winGlow);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.4), winGlow);
  win.position.set(-1.0, 2.0, -3.04);
  group.add(win);
  for (const [w, h, x, y] of [[1.86, 0.08, -1.0, 2.72], [1.86, 0.08, -1.0, 1.28], [0.08, 1.5, -1.9, 2.0], [0.08, 1.5, -0.1, 2.0], [0.05, 1.4, -1.0, 2.0], [1.7, 0.05, -1.0, 2.0]] as const) {
    box(group, w, h, 0.08, std("#eef1ee", 0.5), x, y, -3.0);
  }

  // bed: steel frame, mattress top y = 0.62, front edge world z ≈ 0.10
  const bed = new THREE.Group();
  bed.position.set(0.05, 0, -0.82);
  box(bed, 2.1, 0.08, 1.86, metal, 0, 0.36, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 10), chrome);
    leg.position.set(sx * 1.0, 0.18, sz * 0.88);
    leg.castShadow = true;
    bed.add(leg);
  }
  // tubular head/foot rails
  for (const sx of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.025, 8, 24, Math.PI), chrome);
    rail.position.set(sx * 1.06, 0.62, 0);
    rail.rotation.y = Math.PI / 2;
    rail.castShadow = true;
    bed.add(rail);
  }
  const mattress = rbox(bed, 2.04, 0.22, 1.82, 0.05, sheet, 0, 0.5, 0.01);
  mattress.castShadow = true;
  rbox(bed, 2.06, 0.08, 1.2, 0.03, blanket, 0, 0.6, -0.25);
  const pillow = new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 12), sheet);
  pillow.scale.set(1.2, 0.33, 0.7);
  pillow.position.set(-0.6, 0.72, -0.35);
  pillow.castShadow = true;
  bed.add(pillow);
  group.add(bed);

  // IV stand + bag, bedside cabinet with flowers, curtain rail
  const iv = new THREE.Group();
  iv.position.set(1.55, 0, -0.9);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.9, 8), chrome);
  pole.position.y = 0.95;
  pole.castShadow = true;
  iv.add(pole);
  const bag = rbox(iv, 0.16, 0.24, 0.05, 0.02, new THREE.MeshPhysicalMaterial({ color: "#e8f6ff", roughness: 0.1, transmission: 0.5, thickness: 0.02 }), 0.08, 1.75, 0);
  bag.castShadow = true;
  group.add(iv);
  const cab = rbox(group, 0.5, 0.7, 0.45, 0.03, std("#e4e1d8", 0.5), -1.55, 0.35, -1.1);
  cab.castShadow = true;
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.22, 14), new THREE.MeshPhysicalMaterial({ color: "#9cc7e0", roughness: 0.05, transmission: 0.6, thickness: 0.05 }));
  vase.position.set(-1.55, 0.81, -1.1);
  group.add(vase);
  for (let i = 0; i < 5; i++) {
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), std(i % 2 ? "#e5484d" : "#f2c14e", 0.7));
    fl.position.set(-1.55 + Math.cos(i * 1.3) * 0.07, 1.0 + (i % 3) * 0.03, -1.1 + Math.sin(i * 1.3) * 0.07);
    group.add(fl);
  }
  const curtainMat = pbrMat(createFabricPBR("#e2d8b8", "#c9bc96", 2, 3), d);
  for (let i = 0; i < 9; i++) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 10), curtainMat);
    c.position.set(2.4 + Math.sin(i * 0.9) * 0.05, 1.35, -2.0 + i * 0.13);
    c.castShadow = true;
    group.add(c);
  }
  // ceiling lamp
  const lampMat = new THREE.MeshStandardMaterial({ color: "#fffaf0", emissive: "#fff2d8", emissiveIntensity: 3.2 });
  d.push(lampMat);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.06, 24), lampMat);
  lamp.position.set(0.3, 3.4, 0.2);
  group.add(lamp);

  const keyLightPos = new THREE.Vector3(-3.5, 4.2, -4.5);
  const sun = new THREE.DirectionalLight("#e9f0ff", 2.4);
  sun.position.copy(keyLightPos);
  sun.target.position.set(0.4, 0.5, 0.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -5;
  sun.shadow.camera.right = 5;
  sun.shadow.camera.top = 5;
  sun.shadow.camera.bottom = -5;
  sun.shadow.camera.far = 16;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  group.add(sun, sun.target);
  group.add(new THREE.HemisphereLight("#f1f6f2", "#8a9a88", 1.35));
  const warm = new THREE.PointLight("#ffe0b0", 8, 7, 1.5);
  warm.position.set(0.3, 3.1, 0.6);
  group.add(warm);

  return { group, keyLightPos, update: () => {}, anchors: {}, dispose: () => d.forEach((x) => x.dispose()) };
}

// ---------------------------------------------------------------------------------------------
// 1970s AIRLINE OFFICE (desk at origin, window with apron + passing jet on back wall z = -2.4)
// ---------------------------------------------------------------------------------------------
export function buildOfficeEnv(): VesnaEnv {
  const group = new THREE.Group();
  const d: Disp[] = [];
  const r = rng(85);
  const panel = pbrMat(createWoodPlankPBR("#8a5f3c", "#5e3c22", 6, 1), d, { roughness: 0.55 });
  const wallUp = pbrMat(createPaintedWallPBR("#e7d9b5", 3, 2), d, { roughness: 0.85 });
  const carpet = pbrMat(createFabricPBR("#6b6f3a", "#4e5229", 6, 6), d, { roughness: 0.95 });
  const deskWood = pbrMat(createWoodPlankPBR("#6e4429", "#40240f", 2, 1), d, { roughness: 0.45 });
  const metalCab = std("#8a9a8c", 0.45, 0.45);
  const paper = std("#f5f1e6", 0.9);
  d.push(metalCab, paper);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), carpet);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);
  // back wall with big window opening (x -0.6..2.2, y 1.0..2.4)
  const wz = -2.4;
  box(group, 12, 1.0, 0.12, panel, 0, 0.5, wz, false);
  box(group, 12, 0.8, 0.12, wallUp, 0, 2.8, wz, false);
  box(group, 5.4, 1.4, 0.12, wallUp, -3.3, 1.7, wz, false);
  box(group, 3.8, 1.4, 0.12, wallUp, 4.1, 1.7, wz, false);
  for (const [w, h, x, y] of [[2.9, 0.08, 0.8, 2.4], [2.9, 0.1, 0.8, 1.0], [0.08, 1.4, -0.6, 1.7], [0.08, 1.4, 2.2, 1.7], [0.06, 1.4, 0.8, 1.7]] as const) {
    box(group, w, h, 0.14, std("#3a2b20", 0.5), x, y, wz + 0.02);
  }
  const side = box(group, 0.12, 3.2, 10, panel, -3.4, 1.6, 1.5, false);
  side.receiveShadow = true;
  box(group, 0.12, 3.2, 10, wallUp, 4.0, 1.6, 1.5, false);

  // outside: apron, sky, control tower, passing jet
  const sunDir = new THREE.Vector3(-0.4, 0.5, 0.75).normalize();
  group.add(skyDome("#4f86d6", "#cfe0f2", "#9ea7ae", undefined, "#fff", 400));
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), std("#8f969c", 0.8));
  apron.rotation.x = -Math.PI / 2;
  apron.position.set(0, -0.02, -110);
  group.add(apron);
  const tower = new THREE.Group();
  tower.add(box(new THREE.Group(), 1, 1, 1, paper, 0, 0, 0));
  const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.0, 14, 12), std("#e5e1d7", 0.7));
  tw.position.set(-14, 7, -60);
  group.add(tw);
  const cabT = new THREE.Mesh(new THREE.CylinderGeometry(3, 2.2, 3, 12), std("#38536e", 0.2, 0.6));
  cabT.position.set(-14, 15.5, -60);
  group.add(cabT);
  for (let i = 0; i < 4; i++) {
    const h = box(group, 14 + r() * 10, 5 + r() * 4, 8, std("#cfc6b6", 0.8), 25 + i * 22, 3, -80 - r() * 10, false);
    h.castShadow = false;
  }
  const jet = buildPlane(d).root;
  jet.scale.setScalar(1.0);
  group.add(jet);

  // desk + props
  const desk = new THREE.Group();
  desk.position.set(0, 0, -0.25);
  box(desk, 1.7, 0.06, 0.8, deskWood, 0, 0.75, 0);
  box(desk, 1.66, 0.68, 0.05, deskWood, 0, 0.38, 0.36);
  box(desk, 0.05, 0.72, 0.76, deskWood, -0.82, 0.36, 0);
  box(desk, 0.05, 0.72, 0.76, deskWood, 0.82, 0.36, 0);
  // paper stacks (the desk job)
  for (let s = 0; s < 3; s++) {
    const n = 10 + Math.floor(r() * 12);
    for (let i = 0; i < n; i++) {
      const p = box(desk, 0.3, 0.012, 0.22, paper, -0.55 + s * 0.24 + (r() - 0.5) * 0.02, 0.785 + i * 0.013, 0.1 + (r() - 0.5) * 0.02);
      p.rotation.y = (r() - 0.5) * 0.12;
    }
  }
  // typewriter
  const tyM = std("#3f5b4b", 0.35, 0.3);
  d.push(tyM);
  rbox(desk, 0.42, 0.12, 0.3, 0.03, tyM, 0.45, 0.84, 0.05);
  const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.46, 12), std("#1c1c1c", 0.4));
  roller.rotation.z = Math.PI / 2;
  roller.position.set(0.45, 0.93, -0.06);
  desk.add(roller);
  box(desk, 0.24, 0.16, 0.01, paper, 0.45, 1.0, -0.08);
  // rotary phone
  const phone = rbox(desk, 0.2, 0.09, 0.2, 0.04, std("#b8302c", 0.35), 0.0, 0.83, 0.2);
  phone.castShadow = true;
  // desk lamp
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.16, 18, 1, true), new THREE.MeshStandardMaterial({ color: "#2f5d3a", roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide }));
  lampShade.position.set(-0.72, 1.12, -0.15);
  desk.add(lampShade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), new THREE.MeshStandardMaterial({ color: "#fff", emissive: "#ffd28a", emissiveIntensity: 6 }));
  bulb.position.set(-0.72, 1.06, -0.15);
  desk.add(bulb);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 8), std("#c9ced4", 0.2, 0.9));
  stem.position.set(-0.72, 0.94, -0.18);
  desk.add(stem);
  group.add(desk);
  // chair behind desk
  const chair = new THREE.Group();
  chair.position.set(0, 0, -0.82);
  rbox(chair, 0.5, 0.08, 0.46, 0.03, std("#4d2f22", 0.6), 0, 0.46, 0);
  rbox(chair, 0.5, 0.62, 0.08, 0.03, std("#4d2f22", 0.6), 0, 0.84, -0.22);
  group.add(chair);
  // filing cabinets, poster frame, coat stand, model plane
  for (let i = 0; i < 2; i++) {
    const fc = rbox(group, 0.5, 1.3, 0.6, 0.02, metalCab, -2.9, 0.65, -1.2 + i * 0.55);
    fc.castShadow = true;
    for (let k = 0; k < 3; k++) box(group, 0.02, 0.05, 0.2, std("#d5d8db", 0.2, 0.9), -2.64, 0.3 + k * 0.4, -1.2 + i * 0.55);
  }
  const poster = new THREE.Group();
  poster.position.set(-2.1, 1.75, wz + 0.08);
  box(poster, 0.9, 0.62, 0.03, std("#2a2018", 0.5), 0, 0, 0);
  const posterArt = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.52), std("#2f6fb8", 0.7));
  posterArt.position.z = 0.02;
  poster.add(posterArt);
  const posterSun = new THREE.Mesh(new THREE.CircleGeometry(0.12, 20), std("#f1c24b", 0.6));
  posterSun.position.set(0.2, 0.08, 0.025);
  poster.add(posterSun);
  group.add(poster);
  const modelPlane = buildPlane(d).root;
  modelPlane.scale.setScalar(0.03);
  modelPlane.position.set(2.6, 1.32, -1.6);
  modelPlane.rotation.y = 0.9;
  group.add(modelPlane);
  const plinth = rbox(group, 0.4, 0.9, 0.4, 0.02, deskWood, 2.6, 0.45, -1.6);
  plinth.castShadow = true;

  // lights
  const keyLightPos = new THREE.Vector3(1.0, 4.2, -6.0);
  const sun = new THREE.DirectionalLight("#fff0d2", 2.8);
  sun.position.copy(keyLightPos);
  sun.target.position.set(0, 0.6, 0.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -6;
  sun.shadow.camera.right = 6;
  sun.shadow.camera.top = 6;
  sun.shadow.camera.bottom = -6;
  sun.shadow.camera.far = 30;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  group.add(sun, sun.target);
  const outside = new THREE.DirectionalLight("#fff4e0", 1.6);
  outside.position.copy(sunDir.clone().multiplyScalar(-50).add(new THREE.Vector3(0, 60, 0)));
  group.add(outside);
  group.add(new THREE.HemisphereLight("#fff1d6", "#5a4a30", 1.2));
  const lampPt = new THREE.PointLight("#ffcf86", 3.5, 3.5, 1.8);
  lampPt.position.set(-0.72, 1.0, -0.4);
  group.add(lampPt);
  const ceil = new THREE.PointLight("#ffe8c4", 7, 8, 1.5);
  ceil.position.set(0.2, 3.0, 1.2);
  group.add(ceil);

  const update = (frame: number) => {
    // jet crosses the window right-to-left during the final shot, climbing
    const u = (frame - 1395) / 105;
    jet.visible = u > -0.05 && u < 1.1;
    jet.position.set(64 - u * 70, 4 + u * 6, -95);
    jet.rotation.set(0, Math.PI / 2, 0.1);
  };

  return { group, keyLightPos, update, anchors: {}, dispose: () => d.forEach((x) => x.dispose()) };
}
