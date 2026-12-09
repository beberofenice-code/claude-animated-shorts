// Detailed 3D "Crater" old-city environment: a town of flat-roofed plastered houses packed inside the bowl of an
// extinct volcano. ZERO world outlines: PBR basalt crater wall, plaster facades, dusty flagstone street, market
// stall, minaret, storm runoff streams, rising flood water and frame-driven rain.
import * as THREE from "three";
import { createDustyStreetPBR, createPaintedWallPBR, createVolcanicRockPBR, createWoodPlankPBR } from "../pbrTextures";
import {
  angNoise,
  buildSkyDome,
  createRain,
  createWaterSurface,
  fbm2,
  hash2,
  Weather,
  WEATHER_LOOKS,
} from "./volcanoShared";

export interface CraterCityState {
  weather: Weather;
  frame: number;
  camPos: THREE.Vector3;
  /** Flood water height in metres above the street (<= 0 hides it). */
  water: number;
  /** 0..1 runoff streams pouring down the crater wall. */
  streams: number;
  /** 0..1 rain density. */
  rain: number;
  /** 0..1 lightning flash. */
  lightning: number;
}

export interface CraterCityEnv {
  group: THREE.Group;
  keyLightPos: THREE.Vector3;
  setState: (s: CraterCityState) => void;
  dispose: () => void;
}

/** Crater profile from the bowl floor (s=0) up over the rim and down the outer flank (s=1). */
const PROFILE: Array<[number, number]> = [
  [54, -0.6],
  [58, 1.5],
  [63, 6],
  [69, 15],
  [75, 27],
  [80, 39],
  [84, 49],
  [88, 55],
  [93, 56],
  [101, 50],
  [116, 36],
  [138, 18],
  [165, 4],
  [190, -1],
];

function profileAt(s: number): [number, number] {
  const f = Math.max(0, Math.min(0.99999, s)) * (PROFILE.length - 1);
  const i = Math.floor(f);
  const t = f - i;
  const a = PROFILE[i];
  const b = PROFILE[i + 1];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

/** Displaced crater-wall surface point. */
function wallPoint(theta: number, s: number, out = new THREE.Vector3()): THREE.Vector3 {
  const [r0, y0] = profileAt(s);
  const ridge = Math.sin(Math.PI * Math.min(1, s * 1.6));
  const y =
    y0 * (1 + 0.45 * angNoise(theta, 0.0)) +
    (fbm2(theta * 7.0 + 3, s * 6.0) - 0.5) * 9 * ridge +
    Math.max(0, angNoise(theta * 2.0, 5.0)) * 12 * ridge;
  const r = r0 + 6 * angNoise(theta + 0.7, 2.0) + (fbm2(theta * 11.0, s * 8.0 + 9) - 0.5) * 6;
  return out.set(Math.cos(theta) * r, y, Math.sin(theta) * r);
}

function buildCraterWall(mat: THREE.Material): THREE.Mesh {
  const NA = 220;
  const NS = 48;
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const v = new THREE.Vector3();
  const low = new THREE.Color("#d9c2a0");
  const mid = new THREE.Color("#a88c78");
  const high = new THREE.Color("#8a7468");
  const c = new THREE.Color();
  for (let j = 0; j <= NS; j++) {
    const s = j / NS;
    for (let i = 0; i <= NA; i++) {
      const th = (i / NA) * Math.PI * 2;
      wallPoint(th, s, v);
      pos.push(v.x, v.y, v.z);
      uv.push((i / NA) * 60, s * 18);
      const h = Math.max(0, Math.min(1, v.y / 30));
      c.copy(low).lerp(mid, Math.min(1, h * 2)).lerp(high, Math.max(0, h * 2 - 1));
      const n = 0.86 + hash2(i * 0.37, j * 1.3) * 0.18;
      col.push(c.r * n, c.g * n, c.b * n);
    }
  }
  const row = NA + 1;
  for (let j = 0; j < NS; j++) {
    for (let i = 0; i < NA; i++) {
      const a = j * row + i;
      const b = a + 1;
      const d = a + row;
      const e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "crater_wall";
  mesh.receiveShadow = true;
  return mesh;
}

/** Thin bright ribbons of storm runoff following the displaced wall from high up down to the floor. */
function buildRunoffStreams(mat: THREE.Material): THREE.Mesh {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const thetas = [0.25, 0.8, 1.35, 1.95, 2.45, 3.05, 3.6, 4.2, 4.75, 5.3, 5.85, 4.45, 1.62, 2.75, 3.32];
  const p = new THREE.Vector3();
  const q = new THREE.Vector3();
  let base = 0;
  thetas.forEach((th0, k) => {
    const N = 40;
    const sTop = 0.42 + hash2(k, 3) * 0.12;
    for (let n = 0; n <= N; n++) {
      const s = sTop * (1 - n / N);
      const wob = Math.sin(n * 0.5 + k) * 0.006;
      const th = th0 + wob;
      wallPoint(th, s, p);
      const inward = new THREE.Vector3(-p.x, 0, -p.z).normalize();
      p.addScaledVector(inward, 0.9).y += 0.35;
      const tang = new THREE.Vector3(-Math.sin(th), 0, Math.cos(th));
      const w = 0.7 + (n / N) * 1.6;
      q.copy(p).addScaledVector(tang, -w);
      pos.push(q.x, q.y, q.z);
      q.copy(p).addScaledVector(tang, w);
      pos.push(q.x, q.y, q.z);
      uv.push(0, (n / N) * 6, 1, (n / N) * 6);
      if (n < N) {
        const a = base + n * 2;
        idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    base += (N + 1) * 2;
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "runoff_streams";
  return mesh;
}

function makeStreamTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "rgba(205,196,178,0.0)";
  g.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 40; i++) {
    const x = 6 + hash2(i, 1) * 52;
    const y = hash2(i, 2) * 256;
    const len = 30 + hash2(i, 3) * 90;
    const grad = g.createLinearGradient(0, y, 0, y + len);
    grad.addColorStop(0, "rgba(240,236,226,0)");
    grad.addColorStop(0.5, "rgba(240,236,226,0.95)");
    grad.addColorStop(1, "rgba(240,236,226,0)");
    g.fillStyle = grad;
    g.fillRect(x, y, 2 + hash2(i, 4) * 5, len);
  }
  const mid = g.createLinearGradient(0, 0, 64, 0);
  mid.addColorStop(0, "rgba(170,150,120,0)");
  mid.addColorStop(0.5, "rgba(170,150,120,0.75)");
  mid.addColorStop(1, "rgba(170,150,120,0)");
  g.globalCompositeOperation = "destination-over";
  g.fillStyle = mid;
  g.fillRect(0, 0, 64, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Facade texture with a grid of dark shuttered windows (for the distant instanced houses). */
function makeFacadeTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f1ece2";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 30; i++) {
    g.fillStyle = `rgba(0,0,0,${0.03 + hash2(i, 9) * 0.05})`;
    g.fillRect(hash2(i, 1) * 256, hash2(i, 2) * 256, 40 + hash2(i, 3) * 80, 30 + hash2(i, 4) * 60);
  }
  const shutters = ["#2f6f73", "#3a5f8a", "#6e4a2e", "#2a2420"];
  for (let r = 0; r < 3; r++) {
    for (let k = 0; k < 3; k++) {
      if (hash2(r * 3 + k, 7) < 0.18) continue;
      const x = 26 + k * 78;
      const y = 28 + r * 78;
      g.fillStyle = "#1c1714";
      g.fillRect(x, y, 34, 44);
      g.fillStyle = shutters[Math.floor(hash2(r, k) * shutters.length)];
      g.fillRect(x - 7, y, 7, 44);
      g.fillRect(x + 34, y, 7, 44);
      g.fillStyle = "rgba(255,255,255,0.35)";
      g.fillRect(x - 3, y + 44, 42, 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeAwningTexture(a: string, b: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d")!;
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? a : b;
    g.fillRect(i * 16, 0, 16, 128);
  }
  g.fillStyle = "rgba(0,0,0,0.12)";
  for (let y = 0; y < 128; y += 4) g.fillRect(0, y, 128, 1);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface HouseMats {
  plaster: THREE.Material[];
  windowDark: THREE.Material;
  shutters: THREE.Material[];
  wood: THREE.Material;
  sill: THREE.Material;
}

/** Detailed street-front house: plaster body, parapet, sills, shuttered windows, door and optional roshan bay. */
function buildStreetHouse(
  w: number,
  d: number,
  h: number,
  faceSign: 1 | -1,
  seed: number,
  mats: HouseMats
): THREE.Group {
  const g = new THREE.Group();
  const plaster = mats.plaster[Math.floor(hash2(seed, 1) * mats.plaster.length)];
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), plaster);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Parapet with crenel-like steps
  const pH = 0.55;
  const pT = 0.22;
  for (const [px, pz, pw, pd] of [
    [0, d / 2 - pT / 2, w, pT],
    [0, -d / 2 + pT / 2, w, pT],
    [w / 2 - pT / 2, 0, pT, d],
    [-w / 2 + pT / 2, 0, pT, d],
  ] as Array<[number, number, number, number]>) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(pw, pH, pd), plaster);
    p.position.set(px, h + pH / 2, pz);
    p.castShadow = true;
    g.add(p);
  }
  // Moulded band between floors
  const floors = Math.max(2, Math.floor(h / 3.1));
  for (let f = 1; f < floors; f++) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, d * 0.98), mats.sill);
    band.position.set((faceSign * w) / 2 + faceSign * 0.05, f * (h / floors), 0);
    g.add(band);
  }

  // Facing windows (house faces +x or -x toward the street)
  const fx = (faceSign * w) / 2;
  const nWin = Math.max(1, Math.floor(d / 2.1));
  const shutterMat = mats.shutters[Math.floor(hash2(seed, 2) * mats.shutters.length)];
  for (let f = 0; f < floors; f++) {
    for (let k = 0; k < nWin; k++) {
      const z = -d / 2 + (d / nWin) * (k + 0.5);
      const y = f * (h / floors) + (h / floors) * 0.55;
      if (f === 0 && k === Math.floor(nWin / 2)) {
        // Door
        const door = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.15, 1.15), mats.wood);
        door.position.set(fx + faceSign * 0.02, 1.075, z);
        g.add(door);
        const step = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 1.5), mats.sill);
        step.position.set(fx + faceSign * 0.2, 0.08, z);
        step.receiveShadow = true;
        g.add(step);
        continue;
      }
      if (hash2(seed + f, k) < 0.15) continue;
      const roshan = f >= 1 && hash2(seed * 3 + f, k * 2) > 0.72;
      if (roshan) {
        const bay = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.65, 1.35), mats.wood);
        bay.position.set(fx + faceSign * 0.31, y, z);
        bay.castShadow = true;
        g.add(bay);
        for (let l = 0; l < 4; l++) {
          const slat = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.3, 0.05), mats.windowDark);
          slat.position.set(fx + faceSign * 0.63, y, z - 0.45 + l * 0.3);
          g.add(slat);
        }
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.12, 1.5), mats.sill);
        cap.position.set(fx + faceSign * 0.35, y + 0.88, z);
        g.add(cap);
        continue;
      }
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 0.78), mats.windowDark);
      win.position.set(fx + faceSign * 0.01, y, z);
      g.add(win);
      for (const side of [-1, 1]) {
        const sh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.15, 0.36), shutterMat);
        sh.position.set(fx + faceSign * 0.12, y, z + side * 0.6);
        sh.rotation.y = side * faceSign * 0.35;
        sh.castShadow = true;
        g.add(sh);
      }
      const sill = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.96), mats.sill);
      sill.position.set(fx + faceSign * 0.1, y - 0.62, z);
      g.add(sill);
    }
  }
  return g;
}

function buildMinaret(mat: THREE.Material, accent: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, y: number, m = mat) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.y = y;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
  };
  add(new THREE.BoxGeometry(4.2, 6, 4.2), 3);
  add(new THREE.CylinderGeometry(1.55, 1.75, 12, 8), 12);
  add(new THREE.CylinderGeometry(2.25, 2.05, 0.6, 8), 18.3, accent);
  add(new THREE.CylinderGeometry(1.25, 1.4, 6.5, 8), 21.8);
  add(new THREE.CylinderGeometry(1.8, 1.6, 0.5, 8), 25.3, accent);
  add(new THREE.CylinderGeometry(0.95, 1.05, 3.2, 8), 27.1);
  add(new THREE.SphereGeometry(1.0, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), 28.7);
  add(new THREE.ConeGeometry(0.18, 1.6, 8), 30.4, accent);
  // Arched window recesses
  const dark = new THREE.MeshStandardMaterial({ color: "#2b2420", roughness: 0.9 });
  for (let i = 0; i < 8; i += 2) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.4, 0.12), dark);
    win.position.set(Math.cos(a) * 1.5, 14.2, Math.sin(a) * 1.5);
    win.rotation.y = -a + Math.PI / 2;
    g.add(win);
  }
  return g;
}

function buildDomeMosque(mat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(9, 6, 9), mat);
  base.position.y = 3;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 1.4, 24), mat);
  drum.position.y = 6.7;
  g.add(drum);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3.4, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat);
  dome.position.y = 7.4;
  dome.castShadow = true;
  g.add(dome);
  return g;
}

/** Market stall: posts, striped awning, counter, spice cones, clay pots and crates. */
function buildMarketStall(wood: THREE.Material, awningTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const W = 1.9;
  const D = 1.15;
  for (const [x, z, hgt] of [
    [-W / 2, -D / 2, 2.35],
    [W / 2, -D / 2, 2.35],
    [-W / 2, D / 2, 2.0],
    [W / 2, D / 2, 2.0],
  ] as Array<[number, number, number]>) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, hgt, 0.08), wood);
    post.position.set(x, hgt / 2, z);
    post.castShadow = true;
    g.add(post);
  }
  const awning = new THREE.Mesh(
    new THREE.PlaneGeometry(W + 0.4, D + 0.55),
    new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.85, side: THREE.DoubleSide })
  );
  awning.rotation.x = -Math.PI / 2 + 0.3;
  awning.position.set(0, 2.2, 0.05);
  awning.castShadow = true;
  awning.receiveShadow = true;
  g.add(awning);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(W, 0.85, D * 0.75), wood);
  counter.position.set(0, 0.425, 0.08);
  counter.castShadow = true;
  counter.receiveShadow = true;
  g.add(counter);
  const spice = ["#d4562b", "#e7a42c", "#8a3a22", "#c9b24a", "#6e8a3a"];
  for (let i = 0; i < 5; i++) {
    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.12, 0.1, 16),
      new THREE.MeshStandardMaterial({ color: "#8a5a3a", roughness: 0.7 })
    );
    bowl.position.set(-0.72 + i * 0.36, 0.9, 0.2);
    g.add(bowl);
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.15, 0.22, 16),
      new THREE.MeshStandardMaterial({ color: spice[i], roughness: 0.95 })
    );
    cone.position.set(-0.72 + i * 0.36, 1.05, 0.2);
    cone.castShadow = true;
    g.add(cone);
  }
  const clay = new THREE.MeshStandardMaterial({ color: "#b06a42", roughness: 0.8 });
  const potProfile = [
    new THREE.Vector2(0.0, 0),
    new THREE.Vector2(0.16, 0.02),
    new THREE.Vector2(0.26, 0.2),
    new THREE.Vector2(0.24, 0.42),
    new THREE.Vector2(0.12, 0.56),
    new THREE.Vector2(0.14, 0.64),
  ];
  for (const [x, z, s] of [
    [W / 2 + 0.35, 0.45, 1.0],
    [W / 2 + 0.55, -0.1, 0.8],
    [-W / 2 - 0.35, 0.5, 0.9],
  ] as Array<[number, number, number]>) {
    const pot = new THREE.Mesh(new THREE.LatheGeometry(potProfile, 20), clay);
    pot.scale.setScalar(s);
    pot.position.set(x, 0, z);
    pot.castShadow = true;
    pot.receiveShadow = true;
    g.add(pot);
  }
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.45), wood);
  crate.position.set(-W / 2 - 0.2, 0.21, -0.35);
  crate.rotation.y = 0.3;
  crate.castShadow = true;
  g.add(crate);
  return g;
}

export function buildCraterCityEnvironment(): CraterCityEnv {
  const group = new THREE.Group();
  group.name = "env_crater_city";
  const disposables: Array<{ dispose: () => void }> = [];

  const rockPBR = createVolcanicRockPBR(46, 7);
  const streetPBR = createDustyStreetPBR(1, 1);
  const woodPBR = createWoodPlankPBR("#6a4a30", "#2e1c10", 1, 1);
  const plasterHex = ["#efe7d8", "#e6cfa6", "#dfc0a8", "#e9e2cf", "#d8ddd2"];
  const plasterPBRs = plasterHex.map((h) => createPaintedWallPBR(h, 2, 2));
  for (const p of [rockPBR, streetPBR, woodPBR, ...plasterPBRs]) disposables.push(p.map, p.roughnessMap, p.normalMap);

  // Sky
  const sky = buildSkyDome();
  group.add(sky.mesh);

  // Crater wall (dark oxidised basalt)
  const rockMat = new THREE.MeshStandardMaterial({
    map: rockPBR.map,
    roughnessMap: rockPBR.roughnessMap,
    normalMap: rockPBR.normalMap,
    normalScale: new THREE.Vector2(1.4, 1.4),
    vertexColors: true,
    roughness: 0.95,
    side: THREE.DoubleSide,
  });
  group.add(buildCraterWall(rockMat));

  // Street / bowl floor
  for (const t of [streetPBR.map, streetPBR.roughnessMap, streetPBR.normalMap]) t.repeat.set(120, 120);
  const groundMat = new THREE.MeshStandardMaterial({
    map: streetPBR.map,
    roughnessMap: streetPBR.roughnessMap,
    normalMap: streetPBR.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughness: 0.92,
  });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(700, 96), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Dark volcanic plain beyond the crater (hides street tiling in aerials)
  const plainMat = new THREE.MeshStandardMaterial({ color: "#5d4c42", roughness: 0.97 });
  const plain = new THREE.Mesh(new THREE.RingGeometry(120, 1500, 96, 1), plainMat);
  plain.rotation.x = -Math.PI / 2;
  plain.position.y = 0.05;
  group.add(plain);

  // Materials for houses
  const plasterMats = plasterPBRs.map(
    (p) =>
      new THREE.MeshStandardMaterial({
        map: p.map,
        roughnessMap: p.roughnessMap,
        normalMap: p.normalMap,
        normalScale: new THREE.Vector2(0.8, 0.8),
        roughness: 0.9,
      })
  );
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodPBR.map,
    roughnessMap: woodPBR.roughnessMap,
    normalMap: woodPBR.normalMap,
    roughness: 0.75,
  });
  const mats: HouseMats = {
    plaster: plasterMats,
    windowDark: new THREE.MeshStandardMaterial({ color: "#1f1916", roughness: 0.55 }),
    shutters: ["#2f6f73", "#3a5f8a", "#7a4a2a", "#4e7a4a"].map(
      (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 })
    ),
    wood: woodMat,
    sill: new THREE.MeshStandardMaterial({ color: "#f6f0e4", roughness: 0.85 }),
  };

  // Street-front houses on both sides (x = ±4.4), z from +10 down to -50
  const HALF = 4.4;
  for (const side of [-1, 1] as const) {
    let z = 10;
    let k = 0;
    while (z > -52) {
      const seed = k * 7 + (side > 0 ? 101 : 3);
      const d = 4.2 + hash2(seed, 11) * 3.2;
      const w = 6 + hash2(seed, 12) * 3;
      const h = 6 + hash2(seed, 13) * 5.5;
      const house = buildStreetHouse(w, d, h, side > 0 ? -1 : 1, seed, mats);
      house.position.set(side * (HALF + w / 2), 0, z - d / 2);
      group.add(house);
      z -= d + (hash2(seed, 14) < 0.2 ? 1.6 : 0.05);
      k++;
    }
  }

  // Distant packed city (instanced, with window-grid facades)
  const facadeTex = makeFacadeTexture();
  disposables.push(facadeTex);
  const facadeMat = new THREE.MeshStandardMaterial({ map: facadeTex, roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: "#e8dfcc", roughness: 0.95 });
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  boxGeo.translate(0, 0.5, 0);
  const spots: Array<[number, number, number, number, number, number]> = [];
  for (let gx = -56; gx <= 56; gx += 6.4) {
    for (let gz = -56; gz <= 56; gz += 6.4) {
      const jx = gx + (hash2(gx, gz) - 0.5) * 2.4;
      const jz = gz + (hash2(gz, gx) - 0.5) * 2.4;
      const r = Math.hypot(jx, jz);
      if (r > 56) continue;
      if (Math.abs(jx) < 12.5 && jz > -54 && jz < 13) continue;
      if (Math.hypot(jx + 18, jz + 34) < 6) continue;
      if (Math.hypot(jx - 20, jz + 24) < 7) continue;
      const w = 4.4 + hash2(jx, 1) * 2.4;
      const d = 4.4 + hash2(jz, 2) * 2.4;
      const edge = Math.max(0, (r - 40) / 16);
      const h = 4.5 + hash2(jx, jz) * 6.5 + edge * 4;
      spots.push([jx, jz, w, d, h, (hash2(jx, jz + 5) - 0.5) * 0.2]);
    }
  }
  const city = new THREE.InstancedMesh(
    boxGeo,
    [facadeMat, facadeMat, roofMat, roofMat, facadeMat, facadeMat],
    spots.length
  );
  const m4 = new THREE.Matrix4();
  const tint = new THREE.Color();
  const tints = ["#ffffff", "#f1dcb4", "#ebcab6", "#f4f0e6", "#e2e8dc"];
  spots.forEach(([x, z, w, d, h, rot], i) => {
    m4.compose(
      new THREE.Vector3(x, 0, z),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot),
      new THREE.Vector3(w, h, d)
    );
    city.setMatrixAt(i, m4);
    city.setColorAt(i, tint.set(tints[Math.floor(hash2(x, z + 9) * tints.length)]));
  });
  city.castShadow = true;
  city.receiveShadow = true;
  group.add(city);

  // Landmarks
  const minaret = buildMinaret(plasterMats[0], mats.sill);
  minaret.position.set(-18, 0, -34);
  group.add(minaret);
  const mosque = buildDomeMosque(plasterMats[3]);
  mosque.position.set(20, 0, -24);
  group.add(mosque);

  // Market stall in the street + extra street clutter
  const awningTex = makeAwningTexture("#c8452f", "#efe2c4");
  disposables.push(awningTex);
  const stall = buildMarketStall(woodMat, awningTex);
  stall.position.set(-2.95, 0, -1.6);
  stall.rotation.y = Math.PI / 2;
  group.add(stall);
  const awningTex2 = makeAwningTexture("#2f6f73", "#efe2c4");
  disposables.push(awningTex2);
  const stall2 = buildMarketStall(woodMat, awningTex2);
  stall2.position.set(3.0, 0, -7.5);
  stall2.rotation.y = -Math.PI / 2;
  group.add(stall2);

  // Runoff streams on the wall
  const streamTex = makeStreamTexture();
  disposables.push(streamTex);
  const streamMat = new THREE.MeshStandardMaterial({
    map: streamTex,
    color: "#ffffff",
    emissive: new THREE.Color("#9a9488"),
    emissiveMap: streamTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    roughness: 0.2,
    side: THREE.DoubleSide,
  });
  const streams = buildRunoffStreams(streamMat);
  group.add(streams);

  // Flood water
  const water = createWaterSurface(130, "#7a5a3a", 1, true);
  water.mesh.visible = false;
  group.add(water.mesh);
  disposables.push(water);

  // Rain
  const rain = createRain(2600);
  group.add(rain.lines);

  // Lights
  const sun = new THREE.DirectionalLight("#fff0d6", 3.1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 140;
  sun.shadow.camera.left = -18;
  sun.shadow.camera.right = 18;
  sun.shadow.camera.top = 18;
  sun.shadow.camera.bottom = -18;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 2.2;
  group.add(sun);
  group.add(sun.target);
  const hemi = new THREE.HemisphereLight("#a9c8ec", "#b99a74", 1.15);
  group.add(hemi);
  const keyLightPos = new THREE.Vector3();

  const setState = (s: CraterCityState) => {
    const look = WEATHER_LOOKS[s.weather];
    sky.setColors(look.skyTop, look.skyHorizon);
    const dir = new THREE.Vector3(...look.sunDir).normalize();
    sun.target.position.set(0, 0, -2);
    sun.position.copy(sun.target.position).addScaledVector(dir, 60);
    keyLightPos.copy(sun.position);
    sun.color.set(look.sunColor);
    sun.intensity = look.sunIntensity;
    hemi.color.set(look.hemiSky);
    hemi.groundColor.set(look.hemiGround);
    hemi.intensity = look.hemiIntensity + s.lightning * 4.5;
    groundMat.roughness = s.weather === "storm" ? 0.45 : 0.92;
    streamMat.opacity = 0.85 * s.streams;
    streams.visible = s.streams > 0.01;
    streamTex.offset.y = -s.frame * 0.03;
    water.mesh.visible = s.water > 0.005;
    water.mesh.position.y = s.water;
    water.update(s.frame);
    rain.update(s.camPos, s.frame, s.rain);
  };

  return {
    group,
    keyLightPos,
    setState,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
