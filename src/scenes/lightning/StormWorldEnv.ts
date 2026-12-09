// Detailed outdoor Blue Ridge storm world (ZERO environment outlines — 100% PBR + practical/flash lighting).
// Variants share a rolling meadow, layered blue mountain ridges, pine forest and a churning storm sky:
//   ridge — steel fire lookout tower on a rocky summit (strike 1, strike 6, finale)
//   road  — wet mountain road at night with a park-service pickup truck & headlights (strikes 2 & 5)
//   yard  — Roy's cabin front yard with porch light, picket fence & a utility pole transformer (strike 3)
//   river — trout creek with glossy water, boulders & ferns (strike 7)
import * as THREE from "three";
import {
  createAsphaltPBR,
  createGrassPBR,
  createRockPBR,
  createWoodPlankPBR,
  PBRMapSet,
} from "../pbrTextures";

export type StormVariant = "ridge" | "road" | "yard" | "river";

export interface StormWorld {
  group: THREE.Group;
  keyLightPos: THREE.Vector3;
  key: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  skyFlash: { value: number };
  /** Seat anchor inside the truck cab (road variant). */
  truckSeat?: THREE.Vector3;
  dispose: () => void;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pbrMat(set: PBRMapSet, extra: THREE.MeshStandardMaterialParameters = {}) {
  return new THREE.MeshStandardMaterial({
    map: set.map,
    roughnessMap: set.roughnessMap,
    normalMap: set.normalMap,
    roughness: 1,
    ...extra,
  });
}

/** Churning storm sky dome: fbm cloud layers, cold horizon glow, lightning flash uniform. */
function buildStormSky(night: boolean, flash: { value: number }): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uFlash: flash,
      uTop: { value: new THREE.Color(night ? "#0b111c" : "#2c3440") },
      uMid: { value: new THREE.Color(night ? "#1c2636" : "#4d5868") },
      uHorizon: { value: new THREE.Color(night ? "#36445a" : "#8c97a3") },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uFlash;
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      float fbm(vec2 p) {
        float v = 0.0; float a = 0.5;
        for (int i = 0; i < 6; i++) { v += a * noise(p); p *= 2.07; a *= 0.5; }
        return v;
      }
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.22, h));
        col = mix(col, uTop, smoothstep(0.2, 0.75, h));
        vec2 uv = vDir.xz / max(0.12, vDir.y + 0.18) * 1.6;
        float c = fbm(uv + vec2(3.1, 1.7));
        float c2 = fbm(uv * 2.3 - vec2(1.3, 4.2));
        float cloud = smoothstep(0.35, 0.8, c * 0.7 + c2 * 0.45);
        col = mix(col, col * 0.45, cloud * 0.85);
        col += vec3(0.08, 0.09, 0.12) * smoothstep(0.55, 0.9, c2) * (1.0 - cloud);
        col += vec3(0.75, 0.82, 1.15) * uFlash * (0.35 + 0.9 * (1.0 - cloud * 0.6));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(90, 32, 20), mat);
}

/** Rolling meadow terrain: flat stage around origin, hills rising beyond radius ~9 m. */
function buildTerrain(mat: THREE.Material, rand: () => number, flatR = 8): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(140, 140, 140, 140);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  const ph = [rand() * 6, rand() * 6, rand() * 6];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const rise = THREE.MathUtils.smoothstep(r, flatR, flatR + 18);
    const h =
      Math.sin(x * 0.11 + ph[0]) * 1.6 +
      Math.cos(z * 0.09 + ph[1]) * 1.4 +
      Math.sin((x + z) * 0.23 + ph[2]) * 0.5;
    pos.setY(i, rise * (h + 2.4) + Math.sin(x * 1.7) * Math.cos(z * 1.3) * 0.03);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.receiveShadow = true;
  return m;
}

/** Layered Blue Ridge silhouettes fading into storm haze. */
function buildMountains(group: THREE.Group, night: boolean, disposables: Array<{ dispose: () => void }>) {
  const colors = night ? ["#1a2433", "#141d2a", "#0f1621"] : ["#47566a", "#3a4759", "#2e394a"];
  const layers: Array<[number, number, number]> = [
    [-58, 14, 0],
    [-74, 20, 1],
    [-92, 26, 2],
  ];
  for (const [z, hgt, li] of layers) {
    const geo = new THREE.PlaneGeometry(220, hgt * 2, 220, 1);
    const pos = geo.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y > 0) {
        const x = pos.getX(i);
        const ridge =
          Math.sin(x * 0.045 + li * 2.1) * 0.35 + Math.sin(x * 0.11 + li) * 0.2 + Math.sin(x * 0.31 + li * 3.3) * 0.06 + 0.55;
        pos.setY(i, -hgt + hgt * 2 * ridge * 0.7);
      }
    }
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ color: colors[li], roughness: 1, fog: true });
    disposables.push(geo, mat);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(0, hgt * 0.35, z);
    group.add(m);
  }
}

/** Conifer: bark trunk + stacked needle cones (PBR matte, no outlines). */
function buildPine(trunkMat: THREE.Material, needleMat: THREE.Material, h: number): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.07 * h, 0.1 * h, h * 0.4, 8), trunkMat);
  trunk.position.y = h * 0.2;
  trunk.castShadow = true;
  g.add(trunk);
  for (let i = 0; i < 4; i++) {
    const r = h * (0.34 - i * 0.065);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h * 0.36, 10), needleMat);
    cone.position.y = h * (0.32 + i * 0.17);
    cone.rotation.y = i * 0.7;
    cone.castShadow = true;
    cone.receiveShadow = true;
    g.add(cone);
  }
  return g;
}

/** Steel lattice fire lookout tower with glazed cab & pyramid roof — notably WITHOUT a lightning rod. */
function buildLookoutTower(steel: THREE.Material, wood: THREE.Material, glass: THREE.Material, roofMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const H = 7.2;
  const baseHalf = 1.9;
  const topHalf = 1.15;
  const legGeo = new THREE.CylinderGeometry(0.06, 0.08, 1, 8);
  const corners: Array<[number, number]> = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  const legPt = (cx: number, cz: number, y: number) => {
    const half = baseHalf + (topHalf - baseHalf) * (y / H);
    return new THREE.Vector3(cx * half, y, cz * half);
  };
  const strut = (a: THREE.Vector3, b: THREE.Vector3, r = 1) => {
    const m = new THREE.Mesh(legGeo, steel);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    m.position.copy(mid);
    m.scale.set(r, a.distanceTo(b), r);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    m.castShadow = true;
    g.add(m);
  };
  for (const [cx, cz] of corners) strut(legPt(cx, cz, 0), legPt(cx, cz, H), 1.4);
  // X bracing per level
  const levels = [0, 1.8, 3.6, 5.4, H];
  for (let l = 0; l < levels.length - 1; l++) {
    for (let k = 0; k < 4; k++) {
      const [ax, az] = corners[k];
      const [bx, bz] = corners[(k + 1) % 4];
      strut(legPt(ax, az, levels[l]), legPt(bx, bz, levels[l + 1]), 0.55);
      strut(legPt(bx, bz, levels[l]), legPt(ax, az, levels[l + 1]), 0.55);
      strut(legPt(ax, az, levels[l + 1]), legPt(bx, bz, levels[l + 1]), 0.7);
    }
  }
  // Cab
  const cab = new THREE.Group();
  cab.position.y = H;
  const floor = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.12, 2.8), wood);
  floor.castShadow = true;
  floor.receiveShadow = true;
  cab.add(floor);
  const lower = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.9, 2.5), wood);
  lower.position.y = 0.5;
  lower.castShadow = true;
  cab.add(lower);
  const win = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.95, 2.46), glass);
  win.position.y = 1.42;
  cab.add(win);
  for (const [cx, cz] of corners) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.0, 0.09), wood);
    post.position.set(cx * 1.23, 1.42, cz * 1.23);
    cab.add(post);
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.25, 0.85, 4), roofMat);
  roof.position.y = 2.3;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  cab.add(roof);
  // Catwalk railing
  for (const [cx, cz] of corners) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 0.05), steel);
    p.position.set(cx * 1.38, 0.5, cz * 1.38);
    cab.add(p);
  }
  for (let k = 0; k < 4; k++) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.05, 0.05), steel);
    rail.position.y = 0.92;
    const ang = (k * Math.PI) / 2;
    rail.position.x = Math.sin(ang) * 1.38;
    rail.position.z = Math.cos(ang) * 1.38;
    rail.rotation.y = ang;
    cab.add(rail);
  }
  g.add(cab);
  // Zig-zag stairs (wood treads)
  for (let i = 0; i < 16; i++) {
    const tread = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.28), wood);
    const y = 0.3 + i * 0.43;
    const half = baseHalf + (topHalf - baseHalf) * (y / H);
    tread.position.set((i % 8 < 4 ? -0.3 : 0.3) + (i % 4) * 0.08, y, half + 0.25);
    tread.castShadow = true;
    g.add(tread);
  }
  return g;
}

/** Park-service pickup truck with open driver window (driver side faces +z), glowing headlights & taillights. */
function buildPickup(): { group: THREE.Group; seat: THREE.Vector3; mats: THREE.Material[] } {
  const g = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({ color: "#4f7a4a", metalness: 0.35, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 });
  const cream = new THREE.MeshPhysicalMaterial({ color: "#e5dcc6", metalness: 0.2, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.1 });
  const chrome = new THREE.MeshStandardMaterial({ color: "#d3dae2", metalness: 0.95, roughness: 0.15 });
  const rubber = new THREE.MeshStandardMaterial({ color: "#16171a", roughness: 0.85 });
  const glass = new THREE.MeshPhysicalMaterial({ color: "#1a2430", roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.55 });
  const interior = new THREE.MeshStandardMaterial({ color: "#3a2e26", roughness: 0.8 });
  const head = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 5.6, 4.4), toneMapped: false });
  const tail = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 0.4, 0.3), toneMapped: false });
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    return m;
  };
  // Front at -x. Lower body
  add(new THREE.BoxGeometry(5.0, 0.55, 1.9), paint, 0, 0.72, 0);
  // Hood
  add(new THREE.BoxGeometry(1.75, 0.32, 1.84), paint, -1.62, 1.12, 0);
  // Bed walls
  add(new THREE.BoxGeometry(1.75, 0.45, 0.08), paint, 1.62, 1.2, 0.91);
  add(new THREE.BoxGeometry(1.75, 0.45, 0.08), paint, 1.62, 1.2, -0.91);
  add(new THREE.BoxGeometry(0.08, 0.45, 1.9), paint, 2.47, 1.2, 0);
  // Cab: back wall, roof, pillars, door panel, far side glass
  add(new THREE.BoxGeometry(0.08, 0.95, 1.84), paint, 0.72, 1.5, 0);
  add(new THREE.BoxGeometry(1.55, 0.08, 1.84), cream, -0.03, 1.98, 0);
  add(new THREE.BoxGeometry(0.08, 0.8, 0.08), paint, -0.76, 1.56, 0.9).rotation.z = -0.25;
  add(new THREE.BoxGeometry(0.08, 0.8, 0.08), paint, -0.76, 1.56, -0.9).rotation.z = -0.25;
  add(new THREE.BoxGeometry(0.1, 0.8, 0.08), paint, 0.66, 1.56, 0.9);
  add(new THREE.BoxGeometry(1.42, 0.36, 0.08), paint, -0.04, 1.18, 0.93);
  add(new THREE.BoxGeometry(1.42, 0.62, 0.02), glass, -0.04, 1.64, -0.9);
  const ws = add(new THREE.BoxGeometry(0.02, 0.78, 1.76), glass, -0.8, 1.6, 0);
  ws.rotation.z = -0.25;
  ws.castShadow = false;
  // Interior bench seat + dash + steering wheel
  add(new THREE.BoxGeometry(0.42, 0.14, 1.7), interior, 0.38, 0.98, 0);
  add(new THREE.BoxGeometry(0.14, 0.5, 1.7), interior, 0.58, 1.25, 0);
  add(new THREE.BoxGeometry(0.3, 0.2, 1.76), interior, -0.6, 1.26, 0);
  const wheel = add(new THREE.TorusGeometry(0.17, 0.022, 8, 20), rubber, -0.38, 1.38, 0.42);
  wheel.rotation.y = Math.PI / 2;
  wheel.rotation.x = 0.5;
  // Grille, bumpers
  add(new THREE.BoxGeometry(0.06, 0.4, 1.4), chrome, -2.5, 0.98, 0);
  add(new THREE.BoxGeometry(0.16, 0.16, 2.0), chrome, -2.55, 0.52, 0);
  add(new THREE.BoxGeometry(0.16, 0.16, 2.0), chrome, 2.55, 0.52, 0);
  // Headlights & taillights (HDR emissive — selective bloom)
  for (const z of [-0.68, 0.68]) {
    const hl = add(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 18), head, -2.52, 1.0, z);
    hl.rotation.z = Math.PI / 2;
    hl.castShadow = false;
    add(new THREE.BoxGeometry(0.05, 0.16, 0.22), tail, 2.53, 1.05, z * 1.15).castShadow = false;
  }
  // Wheels
  const tireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 24);
  const hubGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.32, 16);
  for (const x of [-1.55, 1.55]) {
    for (const z of [-0.88, 0.88]) {
      const t = add(tireGeo, rubber, x, 0.42, z);
      t.rotation.x = Math.PI / 2;
      const h = add(hubGeo, chrome, x, 0.42, z);
      h.rotation.x = Math.PI / 2;
    }
  }
  // Roof light bar (park service)
  add(new THREE.BoxGeometry(0.22, 0.1, 1.1), new THREE.MeshStandardMaterial({ color: "#d8b24a", emissive: "#d89a2a", emissiveIntensity: 0.6 }), 0.0, 2.07, 0);
  // Headlight beams
  for (const z of [-0.68, 0.68]) {
    const sp = new THREE.SpotLight("#ffe6b8", 40, 26, 0.42, 0.6, 1.4);
    sp.position.set(-2.6, 1.0, z);
    sp.target.position.set(-14, 0, z * 1.5);
    g.add(sp, sp.target);
  }
  // Warm cab dome light so the driver reads at night
  const dome = new THREE.PointLight("#ffd29a", 3, 3.0, 1.6);
  dome.position.set(0.1, 1.7, 0.4);
  g.add(dome);
  return { group: g, seat: new THREE.Vector3(0.3, 1.0, 0.18), mats: [paint, cream, chrome, rubber, glass, interior, head, tail] };
}

/** Small log cabin with porch, glowing windows and a porch lamp. */
function buildCabin(logMat: THREE.Material, roofMat: THREE.Material, mats: THREE.Material[]): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.6, 3.6), logMat);
  body.position.y = 1.3;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);
  for (const s of [-1, 1]) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.12, 2.5), roofMat);
    slab.position.set(0, 3.1, s * 0.95);
    slab.rotation.x = s * 0.62;
    slab.castShadow = true;
    g.add(slab);
  }
  const winMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.6, 0.8), toneMapped: false });
  mats.push(winMat);
  for (const x of [-1.5, 1.5]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.8), winMat);
    w.position.set(x, 1.5, 1.81);
    g.add(w);
  }
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.9, 0.06), roofMat);
  door.position.set(0, 0.95, 1.82);
  g.add(door);
  const porch = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.18, 1.4), logMat);
  porch.position.set(0, 0.09, 2.4);
  porch.receiveShadow = true;
  g.add(porch);
  const lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.6, 1.8), toneMapped: false });
  mats.push(lampMat);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), lampMat);
  lamp.position.set(0.8, 2.15, 1.9);
  g.add(lamp);
  const pl = new THREE.PointLight("#ffb766", 9, 9, 1.6);
  pl.position.set(0.8, 2.05, 2.2);
  g.add(pl);
  return g;
}

/** Wooden utility pole with crossarm, insulators and a cylindrical transformer can. */
function buildUtilityPole(woodMat: THREE.Material, steel: THREE.Material, porcelain: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 8.5, 12), woodMat);
  pole.position.y = 4.25;
  pole.castShadow = true;
  g.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 0.12), woodMat);
  arm.position.y = 7.9;
  arm.castShadow = true;
  g.add(arm);
  for (const x of [-0.85, 0, 0.85]) {
    const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.2, 10), porcelain);
    ins.position.set(x, 8.06, 0);
    g.add(ins);
  }
  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.9, 18), steel);
  can.position.set(0, 6.4, 0.42);
  can.castShadow = true;
  g.add(can);
  return g;
}

export function buildStormWorld(variant: StormVariant): StormWorld {
  const group = new THREE.Group();
  group.name = `env_storm_${variant}`;
  const disposables: Array<{ dispose: () => void }> = [];
  const rand = mulberry32(variant.length * 977 + 13);
  const night = variant === "road" || variant === "yard";
  const skyFlash = { value: 0 };

  const grass = createGrassPBR(26, 26);
  const rock = createRockPBR("#6c6b66", 1.5, 1.5);
  const plank = createWoodPlankPBR("#6a4a32", "#3a2618", 2, 2);
  const bark = createRockPBR("#4a3628", 1, 3);
  [grass, rock, plank, bark].forEach((s) => disposables.push(s.map, s.roughnessMap, s.normalMap));

  const grassMat = pbrMat(grass, { color: night ? "#9ab08a" : "#c8d8b0", normalScale: new THREE.Vector2(1.2, 1.2) });
  const rockMat = pbrMat(rock, { normalScale: new THREE.Vector2(1.4, 1.4) });
  const woodMat = pbrMat(plank, { roughness: 0.85 });
  const barkMat = pbrMat(bark, { color: "#8a6a50" });
  const needleMat = new THREE.MeshStandardMaterial({ color: night ? "#1c3324" : "#2a4a30", roughness: 0.92 });
  const steel = new THREE.MeshStandardMaterial({ color: "#7d848c", metalness: 0.8, roughness: 0.42 });
  disposables.push(grassMat, rockMat, woodMat, barkMat, needleMat, steel);

  group.add(buildStormSky(night, skyFlash));
  group.add(buildTerrain(grassMat, rand));
  buildMountains(group, night, disposables);

  // Pine forest ring (kept clear of the central stage)
  for (let i = 0; i < 46; i++) {
    const a = rand() * Math.PI * 2;
    const r = 9 + rand() * 18;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r - 4;
    // Keep the camera side of the stage open (wide shots sit at z = +4..+8)
    if (z > -3.5 && Math.abs(x) < 11) continue;
    const tree = buildPine(barkMat, needleMat, 4 + rand() * 4.5);
    tree.position.set(x, 0, z);
    group.add(tree);
  }
  // Boulders
  const boulderGeo = new THREE.DodecahedronGeometry(1, 1);
  disposables.push(boulderGeo);
  const boulders: Array<[number, number, number, number]> =
    variant === "river"
      ? [[-2.6, 0.2, -1.5, 0.8], [2.9, 0.15, -1.2, 0.6], [-0.9, 0.05, -3.4, 0.7], [1.3, 0.05, -4.6, 1.1], [-4.4, 0.2, -0.4, 1.0], [3.8, 0.2, 0.6, 0.7]]
      : variant === "ridge"
      ? [[3.2, 0.2, -1.6, 1.0], [4.2, 0.1, 0.8, 0.6], [-4.6, 0.3, 0.4, 1.1], [1.8, 0.05, -5.8, 1.4], [-0.6, 0.0, 2.6, 0.35]]
      : [[4.6, 0.2, -3.6, 0.9], [-5.2, 0.2, -2.6, 0.8]];
  for (const [x, y, z, s] of boulders) {
    const b = new THREE.Mesh(boulderGeo, rockMat);
    b.position.set(x, y, z);
    b.scale.set(s * 1.3, s * 0.8, s);
    b.rotation.set(rand(), rand() * 3, rand());
    b.castShadow = true;
    b.receiveShadow = true;
    group.add(b);
  }

  let truckSeat: THREE.Vector3 | undefined;

  if (variant === "ridge") {
    const glass = new THREE.MeshPhysicalMaterial({ color: "#9fb3c4", roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.45 });
    const roofMat = new THREE.MeshStandardMaterial({ color: "#5b2a22", roughness: 0.7 });
    disposables.push(glass, roofMat);
    const tower = buildLookoutTower(steel, woodMat, glass, roofMat);
    tower.position.set(-2.4, 0, -4.2);
    tower.rotation.y = 0.35;
    group.add(tower);
    // Warm lantern glow inside the cab
    const cabLight = new THREE.PointLight("#ffbd73", 6, 6, 1.6);
    cabLight.position.set(-2.4, 8.5, -4.2);
    group.add(cabLight);
  } else if (variant === "road") {
    const asphalt = createAsphaltPBR(1, 30);
    disposables.push(asphalt.map, asphalt.roughnessMap, asphalt.normalMap);
    const roadMat = pbrMat(asphalt, { roughness: 0.6, metalness: 0.05, envMapIntensity: 1.4 });
    const lineMat = new THREE.MeshStandardMaterial({ color: "#d9b43c", roughness: 0.5 });
    disposables.push(roadMat, lineMat);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(120, 6.4), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.012, -0.4);
    road.receiveShadow = true;
    group.add(road);
    for (let x = -60; x < 60; x += 3) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.12), lineMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(x, 0.02, -0.4);
      dash.receiveShadow = true;
      group.add(dash);
    }
    // Guardrail on the far (cliff) side
    for (let x = -30; x < 30; x += 2.5) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.7, 0.1), woodMat);
      post.position.set(x, 0.35, -3.9);
      post.castShadow = true;
      group.add(post);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(60, 0.22, 0.05), steel);
    rail.position.set(0, 0.6, -3.84);
    rail.castShadow = true;
    group.add(rail);
    const truck = buildPickup();
    truck.group.position.set(0.3, 0, -0.1);
    group.add(truck.group);
    truck.mats.forEach((m) => disposables.push(m));
    truckSeat = truck.seat.clone().add(truck.group.position);
  } else if (variant === "yard") {
    const roofMat = new THREE.MeshStandardMaterial({ color: "#3a2b25", roughness: 0.8 });
    const porcelain = new THREE.MeshStandardMaterial({ color: "#e8e4dc", roughness: 0.3 });
    const fenceMat = new THREE.MeshStandardMaterial({ color: "#d9d2c2", roughness: 0.7 });
    const wireMat = new THREE.LineBasicMaterial({ color: "#111111" });
    disposables.push(roofMat, porcelain, fenceMat, wireMat);
    const mats: THREE.Material[] = [];
    const cabin = buildCabin(woodMat, roofMat, mats);
    mats.forEach((m) => disposables.push(m));
    cabin.position.set(1.8, 0, -5.2);
    group.add(cabin);
    const pole = buildUtilityPole(barkMat, steel, porcelain);
    pole.position.set(-2.6, 0, -2.4);
    group.add(pole);
    const wireGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-2.6, 7.6, -2.4),
      new THREE.Vector3(-0.4, 5.6, -3.6),
      new THREE.Vector3(0.6, 3.0, -3.45),
    ]);
    disposables.push(wireGeo);
    group.add(new THREE.Line(wireGeo, wireMat));
    // Picket fence along the front of the yard
    for (let x = -6; x <= 6; x += 0.32) {
      if (Math.abs(x) < 0.9) continue;
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.04), fenceMat);
      p.position.set(x, 0.45, 2.8);
      p.castShadow = true;
      group.add(p);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(12, 0.08, 0.04), fenceMat);
    rail.position.set(0, 0.6, 2.78);
    group.add(rail);
  } else if (variant === "river") {
    const water = new THREE.MeshPhysicalMaterial({
      color: "#1d3038",
      roughness: 0.06,
      metalness: 0.1,
      transmission: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.6,
    });
    const bedMat = new THREE.MeshStandardMaterial({ color: "#3a3428", roughness: 0.95 });
    disposables.push(water, bedMat);
    const geo = new THREE.PlaneGeometry(80, 4.6, 160, 12);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, Math.sin(x * 2.1 + z * 3.3) * 0.012 + Math.sin(x * 5.3 - z * 1.7) * 0.006);
    }
    geo.computeVertexNormals();
    disposables.push(geo);
    const creek = new THREE.Mesh(geo, water);
    creek.position.set(0, 0.06, -2.9);
    creek.receiveShadow = true;
    group.add(creek);
    const bed = new THREE.Mesh(new THREE.PlaneGeometry(80, 4.8), bedMat);
    bed.rotation.x = -Math.PI / 2;
    bed.position.set(0, 0.02, -2.9);
    group.add(bed);
    // Ferns along the bank
    const fernMat = new THREE.MeshStandardMaterial({ color: "#3f6a34", roughness: 0.8, side: THREE.DoubleSide });
    disposables.push(fernMat);
    for (let i = 0; i < 26; i++) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 5, 1, true), fernMat);
      f.position.set(-7 + rand() * 14, 0.25, -0.4 + rand() * 0.5 + (rand() > 0.5 ? 0 : -5.2));
      f.rotation.z = (rand() - 0.5) * 0.5;
      f.castShadow = true;
      group.add(f);
    }
  }

  // Storm lighting: cool overcast/moon key with shadows, hemisphere fill, warm practicals live in props.
  const keyLightPos = new THREE.Vector3(-4.5, 9.5, 5.5);
  const key = new THREE.DirectionalLight(night ? "#9fb4dc" : "#c9d4e2", night ? 2.6 : 2.4);
  key.position.copy(keyLightPos);
  key.target.position.set(0, 0.5, -1);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 30;
  key.shadow.camera.left = -9;
  key.shadow.camera.right = 9;
  key.shadow.camera.top = 9;
  key.shadow.camera.bottom = -9;
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.03;
  key.shadow.radius = 2.4;
  group.add(key, key.target);
  const hemi = new THREE.HemisphereLight(night ? "#4a5f86" : "#9aabc4", night ? "#1b2218" : "#3a4430", night ? 1.6 : 1.3);
  group.add(hemi);

  return {
    group,
    keyLightPos,
    key,
    hemi,
    skyFlash,
    truckSeat,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
