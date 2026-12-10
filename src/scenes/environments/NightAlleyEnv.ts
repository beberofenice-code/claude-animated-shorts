// Detailed 3D Filipino night alley ("eskinita") for "Ang Lalaking May Dalang Itim na Plastik".
// ZERO environment outlines: PBR plaster/cinder/concrete/wood, corrugated GI roof eaves, three
// concrete utility poles with street lamps (two flickering, the second one steady and bright),
// sagging overhead wires, a trash-schedule sign, water drum, potted plants, laundry line, a dark
// vacant lot at the far end, drizzle streaks, a wet/dry floor switch, and the 3D black bag that is
// left on the wet concrete (vibrates + glows from a phone inside).
import * as THREE from "three";
import {
  createCinderBlockPBR,
  createConcreteFloorPBR,
  createPaintedWallPBR,
  createWoodPlankPBR,
  PBRMapSet,
} from "../pbrTextures";

export const ALLEY_HALF_W = 1.65;
/** Lamp heads (world positions) of the three alley poles. Pole 2 is the only steady bright one. */
export const POLE_LAMPS: THREE.Vector3[] = [
  new THREE.Vector3(0.55, 5.05, -3.5),
  new THREE.Vector3(-0.55, 5.05, -13.2),
  new THREE.Vector3(0.55, 5.05, -23.0),
];
/** Where the man sets the bag down: right under pole 2. */
export const BAG_SPOT = new THREE.Vector3(-0.42, 0, -13.05);

export interface NightAlleyEnv {
  group: THREE.Group;
  /** Per-frame update: lamp flicker, rain, wetness, bag vibration/glow. */
  update: (frame: number, cam: THREE.Camera, opts: AlleyFrameOpts) => void;
  /** 0..~1.4 perceived lamp light at a world position (used to dim the unlit character cards). */
  lightAt: (p: THREE.Vector3) => number;
  /** Current lamp intensities (0..1) [pole1, pole2, pole3, corner]. */
  lampLevels: number[];
  dispose: () => void;
}

export interface AlleyFrameOpts {
  wet: boolean;
  rain: boolean;
  /** Show the 3D bag on the ground. */
  bagDown: boolean;
  /** 0..1 vibration amount of the bag. */
  bagBuzz: number;
  /** 0..1 phone glow inside the bag. */
  bagGlow: number;
  /** Force pole 3 off (the far end goes dark). */
  pole3Off?: boolean;
  /** Multiplier on the steady bright pole 2 (0 = out). Default 1. */
  pole2Level?: number;
  /** 0..1 knot untie: the bag's knot ears loosen and spread open. */
  bagUntie?: number;
}

function rand32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic lamp flicker: mostly on, with short stutters and brief drop-outs. */
function flicker(frame: number, seed: number): number {
  const block = Math.floor(frame / 5);
  const r = rand32(block * 7919 + seed * 104729)();
  const slow = 0.88 + 0.12 * Math.sin(frame * 0.21 + seed);
  if (r < 0.04) return 0.5; // brief dip (never a full blackout: no strobing)
  if (r < 0.1) return 0.7 + 0.2 * r; // stutter
  return slow;
}

function std(map: PBRMapSet, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  return new THREE.MeshStandardMaterial({
    map: map.map,
    roughnessMap: map.roughnessMap,
    normalMap: map.normalMap,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.92,
    ...extra,
  });
}

/** Corrugated galvanized-iron sheet (sine-displaced plane), rusty. */
function corrugated(w: number, d: number, mat: THREE.Material): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(w, d, Math.max(8, Math.round(w * 22)), 1);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setZ(i, Math.sin(x * Math.PI * 2 * 7.5) * 0.018);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function makeSignTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 340;
  const g = c.getContext("2d")!;
  g.fillStyle = "#e9e4d2";
  g.fillRect(0, 0, 512, 340);
  g.fillStyle = "#1f5a33";
  g.fillRect(0, 0, 512, 92);
  g.fillStyle = "#f4f1e4";
  g.font = "900 50px 'DejaVu Sans', Arial, sans-serif";
  g.textAlign = "center";
  g.fillText("HAKOT NG BASURA", 256, 64);
  g.fillStyle = "#1c1c1c";
  g.font = "900 58px 'DejaVu Sans', Arial, sans-serif";
  g.fillText("MARTES", 256, 162);
  g.font = "700 34px 'DejaVu Sans', Arial, sans-serif";
  g.fillText("at", 256, 204);
  g.font = "900 58px 'DejaVu Sans', Arial, sans-serif";
  g.fillText("BIYERNES", 256, 262);
  g.font = "700 30px 'DejaVu Sans', Arial, sans-serif";
  g.fillStyle = "#8a2a22";
  g.fillText("6:00 NG UMAGA LAMANG", 256, 316);
  // rust streaks
  for (let i = 0; i < 9; i++) {
    const x = 20 + i * 57;
    const gr = g.createLinearGradient(x, 0, x, 340);
    gr.addColorStop(0, "rgba(120,60,20,0.25)");
    gr.addColorStop(1, "rgba(120,60,20,0)");
    g.fillStyle = gr;
    g.fillRect(x, 0, 5, 340);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Soft radial glow texture for the phone light seen through the bag plastic. */
function makeGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, 256, 256);
  const gr = g.createRadialGradient(128, 150, 2, 128, 150, 46);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(0.45, "rgba(150,150,150,0.6)");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 256);
  // the phone screen itself, a soft bright rectangle pressed against the plastic
  g.filter = "blur(4px)";
  g.fillStyle = "#ffffff";
  g.fillRect(116, 132, 24, 40);
  g.filter = "none";
  const t = new THREE.CanvasTexture(c);
  return t;
}

export function buildBag(): {
  group: THREE.Group;
  body: THREE.Mesh;
  mat: THREE.MeshPhysicalMaterial;
  light: THREE.PointLight;
  ears: THREE.Mesh[];
  neck: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.name = "black_bag_3d";
  const glowTex = makeGlowTexture();
  const mat = new THREE.MeshPhysicalMaterial({
    color: "#0e0e12",
    roughness: 0.42,
    metalness: 0.0,
    clearcoat: 0.6,
    clearcoatRoughness: 0.25,
    envMapIntensity: 1.1,
    emissive: new THREE.Color("#8fd8ff"),
    emissiveMap: glowTex,
    emissiveIntensity: 0,
  });
  // Lumpy heavy body: a sphere sagging onto the ground with wrinkles
  const geo = new THREE.SphereGeometry(0.23, 48, 32);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const r = rand32(77);
  const bumps: Array<[THREE.Vector3, number]> = [];
  for (let i = 0; i < 14; i++) {
    bumps.push([new THREE.Vector3(r() - 0.5, r() - 0.3, r() - 0.5).normalize(), 0.012 + r() * 0.02]);
  }
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = v.clone().normalize();
    let d = 0;
    for (const [b, a] of bumps) d += a * Math.pow(Math.max(0, n.dot(b)), 6);
    // fine wrinkles
    d += 0.007 * Math.sin(n.x * 38 + n.y * 21) * Math.sin(n.z * 33 - n.y * 17);
    d += 0.005 * Math.sin(n.x * 71 - n.z * 45 + n.y * 13) * Math.cos(n.y * 52 + n.x * 9);
    // vertical folds pulled toward the knot
    const ang = Math.atan2(n.z, n.x);
    d -= 0.012 * Math.max(0, n.y) * Math.pow(Math.abs(Math.sin(ang * 4.0 + n.y * 2.0)), 6);
    v.addScaledVector(n, d);
    // sag: widen bottom, flatten on ground, pinch top toward the neck
    if (v.y < 0) {
      v.x *= 1.0 + -v.y * 0.9;
      v.z *= 1.0 + -v.y * 0.9;
    } else {
      const pinch = 1.0 - Math.pow(v.y / 0.23, 2) * 0.55;
      v.x *= pinch;
      v.z *= pinch;
    }
    v.y = Math.max(v.y * 0.92, -0.13);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const body = new THREE.Mesh(geo, mat);
  body.position.y = 0.13;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);
  // Neck + knot ears
  // neck tapers up into the knot (plain plastic: the phone glow never shows through the knot)
  const neckMat = new THREE.MeshPhysicalMaterial({ color: "#0e0e12", roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.25, envMapIntensity: 1.1 });
  const neck = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.1, 14, 1, true), neckMat);
  neck.position.y = 0.38;
  neck.rotation.x = Math.PI;
  neck.castShadow = true;
  group.add(neck);
  const ears: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 10), mat);
    ears.push(ear);
    ear.scale.set(0.32, 0.62, 0.16);
    ear.position.set(s * 0.03, 0.45, 0);
    ear.rotation.z = -s * 0.6;
    ear.castShadow = true;
    group.add(ear);
  }
  const light = new THREE.PointLight("#cfeeff", 0, 2.4, 2);
  light.position.set(0.0, 0.04, 0.42);
  group.add(light);
  group.position.copy(BAG_SPOT);
  group.rotation.y = 0.5;
  group.visible = false;
  return { group, body, mat, light, ears, neck };
}

export function buildNightAlleyEnvironment(): NightAlleyEnv {
  const group = new THREE.Group();
  group.name = "env_night_alley";
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(x: T) => {
    disposables.push(x);
    return x;
  };
  const trackSet = (s: PBRMapSet) => {
    track(s.map);
    track(s.roughnessMap);
    track(s.normalMap);
    return s;
  };

  // ---------- textures & materials ----------
  const concrete = trackSet(createConcreteFloorPBR(3, 30));
  const cinder = trackSet(createCinderBlockPBR("#4a4c4f", 2, 1));
  const wood = trackSet(createWoodPlankPBR("#5c3f2a", "#2c1c12", 1, 2));
  const wallColors = ["#8b8678", "#9b7f62", "#6d8580", "#9c6a5e", "#77748c", "#a39a7a"];
  const wallMats = wallColors.map((c) => std(trackSet(createPaintedWallPBR(c, 1.5, 1.2))));

  const floorMat = std(concrete, { roughness: 0.92, metalness: 0.0, envMapIntensity: 0.6 });
  floorMat.color.set("#c9c9c9");
  const cinderMat = std(cinder);
  const woodMat = std(wood, { roughness: 0.8 });
  const giMat = new THREE.MeshStandardMaterial({ color: "#6e6a64", metalness: 0.55, roughness: 0.48, side: THREE.DoubleSide });
  const rustMat = new THREE.MeshStandardMaterial({ color: "#6a3e26", metalness: 0.3, roughness: 0.7, side: THREE.DoubleSide });
  const poleMat = new THREE.MeshStandardMaterial({ color: "#7d7b76", roughness: 0.85 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: "#26282c", metalness: 0.6, roughness: 0.45 });
  const wireMat = new THREE.MeshStandardMaterial({ color: "#0d0d0f", roughness: 0.6 });
  const glassDark = new THREE.MeshStandardMaterial({ color: "#0d1420", roughness: 0.08, metalness: 0.2, envMapIntensity: 1.6 });
  const warmWin = new THREE.MeshStandardMaterial({ color: "#ffd9a0", emissive: "#ffb766", emissiveIntensity: 1.35 });
  const tvWin = new THREE.MeshStandardMaterial({ color: "#a8c4ff", emissive: "#7fa4ff", emissiveIntensity: 0.9 });
  const grilleMat = new THREE.MeshStandardMaterial({ color: "#1b1c1f", metalness: 0.7, roughness: 0.4 });
  for (const m of [giMat, rustMat, poleMat, darkMetal, wireMat, glassDark, warmWin, tvWin, grilleMat]) track(m);

  // ---------- ground ----------
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ALLEY_HALF_W * 2, 52), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -17);
  floor.receiveShadow = true;
  group.add(floor);
  // cross street at the corner (kanto)
  const asphaltMat = new THREE.MeshStandardMaterial({ color: "#2b2c30", roughness: 0.9 });
  track(asphaltMat);
  const street = new THREE.Mesh(new THREE.PlaneGeometry(40, 9), asphaltMat);
  street.rotation.x = -Math.PI / 2;
  street.position.set(0, -0.01, 8.7);
  street.receiveShadow = true;
  group.add(street);
  // side drain canal (kanal) along the right wall with a steel grate strip
  const canal = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 32), darkMetal);
  canal.position.set(ALLEY_HALF_W - 0.16, 0.005, -12);
  canal.receiveShadow = true;
  group.add(canal);
  // puddles (only visible when wet): near-mirror dark patches
  const puddleMat = new THREE.MeshPhysicalMaterial({
    color: "#0b0d12",
    roughness: 0.04,
    metalness: 0.0,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.2,
    transparent: true,
    opacity: 0.82,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  track(puddleMat);
  const puddles = new THREE.Group();
  const pr = rand32(5);
  for (let i = 0; i < 26; i++) {
    const p = new THREE.Mesh(new THREE.CircleGeometry(1, 28), puddleMat);
    p.rotation.x = -Math.PI / 2;
    p.scale.set(0.35 + pr() * 0.8, 0.2 + pr() * 0.5, 1);
    p.rotation.z = pr() * Math.PI;
    p.position.set((pr() - 0.5) * 2.4, 0.004, 2 - pr() * 30);
    p.receiveShadow = true;
    puddles.add(p);
  }
  group.add(puddles);

  // ---------- houses on both sides ----------
  const r = rand32(2024);
  const buildSide = (side: -1 | 1) => {
    let z = 3.6;
    let k = side > 0 ? 0 : 3;
    while (z > -27.5) {
      const len = 3.2 + r() * 2.2;
      const h = 2.9 + r() * 2.6;
      const zc = z - len / 2;
      const wallMat = wallMats[k % wallMats.length];
      k++;
      const facade = new THREE.Mesh(new THREE.BoxGeometry(0.3, h, len - 0.02), wallMat);
      facade.position.set(side * (ALLEY_HALF_W + 0.15), h / 2, zc);
      facade.castShadow = true;
      facade.receiveShadow = true;
      group.add(facade);
      // plinth / skirt
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, len - 0.02), cinderMat);
      plinth.position.set(side * (ALLEY_HALF_W - 0.02), 0.21, zc);
      plinth.receiveShadow = true;
      group.add(plinth);
      // door (recessed wood), near one end
      const dz = zc + (r() - 0.5) * (len - 1.6);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.05, 0.86), woodMat);
      door.position.set(side * (ALLEY_HALF_W - 0.0), 1.03, dz);
      door.castShadow = true;
      door.receiveShadow = true;
      group.add(door);
      const frameM = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.15, 1.0), darkMetal);
      frameM.position.set(side * (ALLEY_HALF_W + 0.01), 1.07, dz);
      group.add(frameM);
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 1.0), cinderMat);
      step.position.set(side * (ALLEY_HALF_W - 0.17), 0.06, dz);
      step.castShadow = true;
      step.receiveShadow = true;
      group.add(step);
      // windows (ground + upper), some lit warm, one TV-blue
      const wz = dz + (dz < zc ? 1.35 : -1.35);
      const rows = h > 4.2 ? [1.55, 3.35] : [1.55];
      for (const wy of rows) {
        const lit = r();
        const winMat = lit < 0.32 ? warmWin : lit < 0.4 ? tvWin : glassDark;
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.82, 0.95), winMat);
        win.position.set(side * (ALLEY_HALF_W + 0.0), wy, wz);
        group.add(win);
        // window grille bars
        for (let b = -2; b <= 2; b++) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.86, 0.022), grilleMat);
          bar.position.set(side * (ALLEY_HALF_W - 0.04), wy, wz + b * 0.19);
          bar.castShadow = true;
          group.add(bar);
        }
        const sill = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 1.08), cinderMat);
        sill.position.set(side * (ALLEY_HALF_W - 0.05), wy - 0.45, wz);
        sill.castShadow = true;
        group.add(sill);
      }
      // corrugated GI roof eave overhanging the alley
      const eave = corrugated(len + 0.1, 0.85, r() > 0.5 ? giMat : rustMat);
      eave.rotation.x = -Math.PI / 2;
      eave.rotation.y = 0;
      const eg = new THREE.Group();
      eg.add(eave);
      eave.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
      eg.rotation.z = side * -0.32;
      eg.position.set(side * (ALLEY_HALF_W - 0.32), h + 0.05, zc);
      group.add(eg);
      // gutter
      const gutter = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, len), darkMetal);
      gutter.position.set(side * (ALLEY_HALF_W - 0.72), h - 0.08, zc);
      group.add(gutter);
      z -= len;
    }
    // far end: low hollow-block fence of the empty lot (no houses, no lights)
    const fence = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.5, 14), cinderMat);
    fence.position.set(side * (ALLEY_HALF_W + 0.1), 0.75, z - 7);
    fence.castShadow = true;
    fence.receiveShadow = true;
    group.add(fence);
  };
  buildSide(-1);
  buildSide(1);

  // tall grass + a dead tree in the empty lot (silhouettes in the dark)
  const grassMat = new THREE.MeshStandardMaterial({ color: "#2a3a22", roughness: 1 });
  track(grassMat);
  const gr = rand32(9);
  for (let i = 0; i < 70; i++) {
    const g = new THREE.Mesh(new THREE.ConeGeometry(0.06 + gr() * 0.06, 0.5 + gr() * 0.9, 5), grassMat);
    g.position.set((gr() - 0.5) * 3.0, 0.3, -28.5 - gr() * 12);
    g.rotation.z = (gr() - 0.5) * 0.5;
    group.add(g);
  }

  // ---------- corner street: opposite store with lit window + awning ----------
  const store = new THREE.Mesh(new THREE.BoxGeometry(9, 4.2, 0.3), wallMats[4]);
  store.position.set(0, 2.1, 13.3);
  store.receiveShadow = true;
  group.add(store);
  const storeWin = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.3, 0.05), warmWin);
  storeWin.position.set(-0.6, 1.5, 13.13);
  group.add(storeWin);
  for (let b = -6; b <= 6; b++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.025, 1.4, 0.03), grilleMat);
    bar.position.set(-0.6 + b * 0.19, 1.5, 13.08);
    group.add(bar);
  }
  const awning = corrugated(4, 1.2, rustMat);
  awning.rotation.set(-Math.PI / 2 + 0.35, 0, 0);
  awning.position.set(-0.6, 2.55, 12.6);
  group.add(awning);
  // side buildings framing the alley mouth on the street
  for (const s of [-1, 1]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(8, 5, 0.3), wallMats[s > 0 ? 1 : 2]);
    b.position.set(s * (ALLEY_HALF_W + 4.15), 2.5, 4.05);
    b.receiveShadow = true;
    group.add(b);
  }

  // ---------- utility poles, lamps, wires ----------
  const lampLights: THREE.SpotLight[] = [];
  const lampLensMats: THREE.MeshStandardMaterial[] = [];
  const poleBases: THREE.Vector3[] = [];
  POLE_LAMPS.forEach((lp, i) => {
    const side = lp.x > 0 ? 1 : -1;
    const base = new THREE.Vector3(side * (ALLEY_HALF_W - 0.18), 0, lp.z);
    poleBases.push(base);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 7.6, 14), poleMat);
    pole.position.set(base.x, 3.8, base.z);
    pole.castShadow = true;
    pole.receiveShadow = true;
    group.add(pole);
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.5), darkMetal);
    cross.position.set(base.x, 7.0, base.z);
    group.add(cross);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.15, 8), darkMetal);
    arm.rotation.z = Math.PI / 2 - side * 0.12;
    arm.position.set((base.x + lp.x) / 2, lp.y + 0.12, lp.z);
    group.add(arm);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.2), darkMetal);
    head.position.set(lp.x, lp.y + 0.06, lp.z);
    head.castShadow = true;
    group.add(head);
    const lensMat = new THREE.MeshStandardMaterial({
      color: "#fff2d6",
      emissive: i === 1 ? "#fff0cf" : "#ffc27a",
      emissiveIntensity: 4,
    });
    track(lensMat);
    lampLensMats.push(lensMat);
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.15), lensMat);
    lens.position.set(lp.x, lp.y - 0.015, lp.z);
    group.add(lens);

    const spot = new THREE.SpotLight(i === 1 ? "#ffe7c2" : "#ffb768", i === 1 ? 140 : 85, 17, 0.98, 0.55, 2);
    spot.position.copy(lp);
    spot.target.position.set(lp.x * 0.4, 0, lp.z);
    spot.castShadow = true;
    spot.shadow.mapSize.set(1024, 1024);
    spot.shadow.bias = -0.0006;
    spot.shadow.normalBias = 0.02;
    spot.shadow.camera.near = 0.5;
    spot.shadow.camera.far = 14;
    group.add(spot, spot.target);
    lampLights.push(spot);
  });

  // corner street lamp (lights the alley mouth & the store)
  const cornerLamp = new THREE.PointLight("#ffbf7a", 40, 16, 2);
  cornerLamp.position.set(-2.6, 4.6, 6.2);
  group.add(cornerLamp);
  const cornerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 7.2, 12), poleMat);
  cornerPole.position.set(-2.9, 3.6, 6.0);
  cornerPole.castShadow = true;
  group.add(cornerPole);
  const cornerLens = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), lampLensMats[0].clone());
  (cornerLens.material as THREE.MeshStandardMaterial).emissiveIntensity = 3.2;
  track(cornerLens.material as THREE.Material);
  cornerLens.position.copy(cornerLamp.position);
  group.add(cornerLens);
  // warm window spill near the corner
  const spill = new THREE.PointLight("#ffb46a", 6, 6, 2);
  spill.position.set(-0.6, 1.6, 12.2);
  group.add(spill);

  // sagging wires between poles and to the houses
  const addWire = (a: THREE.Vector3, b: THREE.Vector3, sag: number, rad = 0.012) => {
    const mid = a.clone().add(b).multiplyScalar(0.5);
    mid.y -= sag;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const w = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, rad, 5, false), wireMat);
    w.castShadow = true;
    group.add(w);
  };
  const tops = poleBases.map((b) => new THREE.Vector3(b.x, 7.0, b.z));
  for (let i = 0; i < tops.length - 1; i++) {
    for (const dz of [-0.6, 0, 0.6]) {
      addWire(tops[i].clone().add(new THREE.Vector3(0, 0, dz)), tops[i + 1].clone().add(new THREE.Vector3(0, 0, dz)), 0.9 + Math.abs(dz) * 0.4);
    }
  }
  addWire(new THREE.Vector3(-2.9, 6.8, 6.0), tops[0], 1.0);
  addWire(new THREE.Vector3(-2.9, 6.6, 6.0), tops[0].clone().add(new THREE.Vector3(0, -0.3, 0.5)), 1.2);
  // service drops into the houses
  for (const [ti, tz, side] of [
    [0, -6.5, -1],
    [0, -1.0, 1],
    [1, -10.5, 1],
    [1, -16.4, -1],
    [2, -20.0, -1],
  ] as Array<[number, number, number]>) {
    addWire(tops[ti], new THREE.Vector3(side * (ALLEY_HALF_W + 0.02), 3.6, tz), 0.5, 0.008);
  }

  // ---------- props ----------
  // trash-schedule sign on the left wall near pole 1 (unlit face so it stays readable)
  const signTex = track(makeSignTexture());
  const signMat = new THREE.MeshBasicMaterial({ map: signTex, color: new THREE.Color(0.62, 0.6, 0.56) });
  track(signMat);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.56), signMat);
  sign.rotation.y = Math.PI / 2;
  sign.position.set(-ALLEY_HALF_W + 0.025, 1.78, -4.6);
  group.add(sign);
  const signPlate = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.6, 0.88), darkMetal);
  signPlate.position.set(-ALLEY_HALF_W + 0.0, 1.78, -4.6);
  group.add(signPlate);
  // blue water drum + pail
  const drumMat = new THREE.MeshStandardMaterial({ color: "#1f4f9a", roughness: 0.45 });
  track(drumMat);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.27, 0.9, 22), drumMat);
  drum.position.set(1.28, 0.45, -8.2);
  drum.castShadow = true;
  drum.receiveShadow = true;
  group.add(drum);
  const pailMat = new THREE.MeshStandardMaterial({ color: "#c43a2c", roughness: 0.5 });
  track(pailMat);
  const pail = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.3, 16), pailMat);
  pail.position.set(1.3, 0.15, -7.6);
  pail.castShadow = true;
  group.add(pail);
  // potted plants (paint-can pots)
  const potMat = new THREE.MeshStandardMaterial({ color: "#8a8f96", metalness: 0.5, roughness: 0.5 });
  const leafMat = new THREE.MeshStandardMaterial({ color: "#2f5a2a", roughness: 0.85 });
  track(potMat);
  track(leafMat);
  const pots: Array<[number, number]> = [
    [-1.34, -1.6],
    [-1.36, -2.1],
    [1.32, -11.2],
    [-1.35, -17.5],
    [1.3, -19.6],
  ];
  for (const [px, pz] of pots) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.28, 14), potMat);
    pot.position.set(px, 0.14, pz);
    pot.castShadow = true;
    group.add(pot);
    for (let l = 0; l < 6; l++) {
      const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09 + l * 0.01, 0), leafMat);
      const a = (l / 6) * Math.PI * 2;
      leaf.position.set(px + Math.cos(a) * 0.08, 0.36 + (l % 3) * 0.07, pz + Math.sin(a) * 0.08);
      leaf.castShadow = true;
      group.add(leaf);
    }
  }
  // trash bin under the sign
  const binMat = new THREE.MeshStandardMaterial({ color: "#2f5c3a", roughness: 0.55 });
  track(binMat);
  const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.7, 18), binMat);
  bin.position.set(-1.3, 0.35, -5.3);
  bin.castShadow = true;
  bin.receiveShadow = true;
  group.add(bin);
  // laundry line across the alley with a few hanging clothes
  addWire(new THREE.Vector3(-ALLEY_HALF_W, 2.7, -7.2), new THREE.Vector3(ALLEY_HALF_W, 2.7, -7.6), 0.12, 0.006);
  const clothColors = ["#b8b2a4", "#7b2f35", "#38506e", "#c9b16a"];
  clothColors.forEach((c, i) => {
    const cm = new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, side: THREE.DoubleSide });
    track(cm);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.55 + (i % 2) * 0.15), cm);
    const x = -1.1 + i * 0.66;
    cloth.position.set(x, 2.66 - 0.32 - 0.05 * Math.cos((x / ALLEY_HALF_W) * 1.5), -7.2 - ((x + ALLEY_HALF_W) / (2 * ALLEY_HALF_W)) * 0.4);
    cloth.rotation.y = 0.12;
    cloth.castShadow = true;
    group.add(cloth);
  });
  // parked bicycle silhouette against the right wall
  const bike = new THREE.Group();
  const tireM = new THREE.MeshStandardMaterial({ color: "#121214", roughness: 0.8 });
  const bikeM = new THREE.MeshStandardMaterial({ color: "#7a1f1f", metalness: 0.4, roughness: 0.4 });
  track(tireM);
  track(bikeM);
  for (const dz of [-0.52, 0.52]) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.025, 8, 28), tireM);
    t.rotation.y = Math.PI / 2;
    t.position.set(0, 0.33, dz);
    t.castShadow = true;
    bike.add(t);
  }
  const bar1 = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.0, 6), bikeM);
  bar1.rotation.x = Math.PI / 2;
  bar1.position.set(0, 0.62, 0);
  bike.add(bar1);
  const bar2 = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 6), bikeM);
  bar2.position.set(0, 0.5, 0.1);
  bar2.rotation.x = 0.4;
  bike.add(bar2);
  bike.position.set(1.42, 0, -15.8);
  group.add(bike);

  // fake volumetric light cone under the bright pole 2 (visible in the drizzle)
  const coneMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uOpacity: { value: 0.0 }, uColor: { value: new THREE.Color("#ffe4b8") } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform float uOpacity; uniform vec3 uColor; varying vec2 vUv;
      void main(){ float edge = sin(vUv.x * 3.14159 * 2.0) * 0.5 + 0.5; float a = pow(vUv.y, 1.6) * uOpacity * (0.55 + 0.45 * edge);
      gl_FragColor = vec4(uColor * a, a); }`,
  });
  track(coneMat);
  const coneGeo = new THREE.ConeGeometry(1.9, 5.0, 32, 1, true);
  const cone = new THREE.Mesh(coneGeo, coneMat);
  cone.position.set(POLE_LAMPS[1].x * 0.7, POLE_LAMPS[1].y - 2.5, POLE_LAMPS[1].z);
  cone.renderOrder = 5;
  group.add(cone);

  // ---------- moon / sky fill ----------
  const hemi = new THREE.HemisphereLight("#3a4a70", "#14161c", 1.7);
  group.add(hemi);
  const moon = new THREE.DirectionalLight("#8a9fd0", 0.7);
  moon.position.set(6, 14, 4);
  group.add(moon);

  // ---------- rain (drizzle streaks) ----------
  const RAIN_N = 1900;
  const rainPos = new Float32Array(RAIN_N * 6);
  const rainSeed = new Float32Array(RAIN_N * 4);
  const rr = rand32(31);
  for (let i = 0; i < RAIN_N; i++) {
    rainSeed[i * 4] = (rr() - 0.5) * 2 * (ALLEY_HALF_W + 0.4);
    rainSeed[i * 4 + 1] = 4 - rr() * 34;
    rainSeed[i * 4 + 2] = rr() * 7.5;
    rainSeed[i * 4 + 3] = 0.85 + rr() * 0.3;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: "#aab9d4", transparent: true, opacity: 0.2, depthWrite: false });
  track(rainGeo);
  track(rainMat);
  const rain = new THREE.LineSegments(rainGeo, rainMat);
  rain.frustumCulled = false;
  rain.visible = false;
  group.add(rain);

  // ---------- the bag ----------
  const bag = buildBag();
  group.add(bag.group);
  track(bag.mat);
  track(bag.body.geometry);

  const lampLevels = [1, 1, 1, 1];
  const baseIntensity = lampLights.map((l) => l.intensity);

  const lightAt = (p: THREE.Vector3) => {
    let s = 0.32;
    POLE_LAMPS.forEach((lp, i) => {
      const d = Math.hypot(p.x - lp.x, p.z - lp.z);
      s += lampLevels[i] * (i === 1 ? 1.0 : 0.7) * Math.exp(-(d * d) / (2 * 2.6 * 2.6));
    });
    const dc = Math.hypot(p.x - cornerLamp.position.x, p.z - cornerLamp.position.z);
    s += 0.6 * Math.exp(-(dc * dc) / (2 * 3.2 * 3.2));
    return s;
  };

  const update = (frame: number, cam: THREE.Camera, o: AlleyFrameOpts) => {
    // lamp flicker: 1 & 3 stutter, 2 steady
    lampLevels[0] = flicker(frame, 1);
    lampLevels[1] = o.pole2Level ?? 1.0;
    lampLevels[2] = o.pole3Off ? 0.0 : flicker(frame + 11, 3);
    lampLevels[3] = 1.0;
    lampLights.forEach((l, i) => {
      l.intensity = baseIntensity[i] * lampLevels[i];
      lampLensMats[i].emissiveIntensity = 0.25 + 4.0 * lampLevels[i];
    });

    // wet floor
    floorMat.roughness = o.wet ? 0.34 : 0.92;
    floorMat.color.set(o.wet ? "#9a9a9c" : "#c9c9c9");
    floorMat.envMapIntensity = o.wet ? 1.5 : 0.6;
    puddles.visible = o.wet;
    coneMat.uniforms.uOpacity.value = o.rain ? 0.11 : 0.045;

    // rain streaks fall deterministically by frame
    rain.visible = o.rain;
    if (o.rain) {
      const t = frame / 30;
      const camPos = new THREE.Vector3();
      cam.getWorldPosition(camPos);
      for (let i = 0; i < RAIN_N; i++) {
        const x = rainSeed[i * 4];
        const z = rainSeed[i * 4 + 1];
        const sp = rainSeed[i * 4 + 3];
        let y = rainSeed[i * 4 + 2] - t * 6.5 * sp;
        y = ((y % 7.5) + 7.5) % 7.5;
        const len = 0.14 * sp;
        rainPos[i * 6] = x;
        rainPos[i * 6 + 1] = y;
        rainPos[i * 6 + 2] = z;
        rainPos[i * 6 + 3] = x + 0.035;
        rainPos[i * 6 + 4] = y + len;
        rainPos[i * 6 + 5] = z;
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    // the bag
    bag.group.visible = o.bagDown;
    if (o.bagDown) {
      const b = o.bagBuzz;
      const j = (k: number) => Math.sin(frame * k) * b;
      bag.group.position.set(BAG_SPOT.x + j(9.1) * 0.006, BAG_SPOT.y + Math.abs(j(13.7)) * 0.004, BAG_SPOT.z + j(7.3) * 0.005);
      bag.group.rotation.set(j(11.3) * 0.03, 0.5 + j(5.9) * 0.04, j(8.7) * 0.03);
      bag.mat.emissiveIntensity = 1.1 * o.bagGlow;
      bag.light.intensity = 0.55 * o.bagGlow;
      const u = o.bagUntie ?? 0;
      bag.ears.forEach((ear, i) => {
        const sgn = i === 0 ? -1 : 1;
        ear.rotation.z = -sgn * (0.6 + 0.9 * u);
        ear.position.set(sgn * (0.03 + 0.05 * u), 0.45 - 0.05 * u, 0);
        ear.scale.set(0.32 + 0.25 * u, 0.62, 0.16 + 0.1 * u);
      });
      bag.neck.scale.set(1 + 0.4 * u, 1 - 0.35 * u, 1 + 0.4 * u);
    }
  };

  return {
    group,
    update,
    lightAt,
    lampLevels,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
