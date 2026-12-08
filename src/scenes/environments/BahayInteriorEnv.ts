// Detailed 3D night-time interior of a modest provincial Filipino house ("bahay") for the psychological-horror
// Tagalog story "Ang Barangay na Nakalimot" (ZERO environment outlines, 100% PBR + practical lighting).
// Two variants share one shell: wood-plank floor, faded mint painted-concrete wainscot with a dark chair rail,
// woven bamboo sawali upper walls framed by dark studs, plank ceiling with exposed beams, a jalousie window in
// the back wall that looks out on a moonlit yard (dirt, bamboo fence, banana plant, full moon), a bare hanging
// incandescent bulb, calendar, framed picture, stand fan, and a rosary on a nail.
//   "nena_sala"    -> Aling Nena's living room: bangko bench, laundry-stacked table, wall altar with candle,
//                     transistor radio, buri banig mat, closed wooden door on the left wall.
//   "mela_kuwarto" -> Mela's bedroom: bed along the right wall (mattress top = BAHAY_BED_SEAT_Y), kulambo
//                     mosquito net, desk with glowing cellphone, round mirror, big open centered window, and an
//                     open doorway in the left wall leading to a fluorescent-lit kitchen alcove.
import * as THREE from "three";
import { PBRMapSet, createFabricPBR, createPaintedWallPBR, createWoodPlankPBR } from "../pbrTextures";
import {
  createBanigPBR,
  createCalendarTexture,
  createPortraitTexture,
  createSawaliPBR,
  createWornConcretePBR,
  createYardGroundPBR,
} from "../pbrTexturesBahay";
import { BuiltEnvironment } from "./GarageEnv";

export type BahayVariant = "nena_sala" | "mela_kuwarto";

/** Exact world Y of the bed mattress top in "mela_kuwarto" so seated characters perch cleanly on its edge. */
export const BAHAY_BED_SEAT_Y = 0.5;

// Room shell dimensions (meters). Camera lives inside the room at z 1.8..4.2 looking toward -z.
const HALF_W = 2.75;
const BACK_Z = -2.4;
const FRONT_Z = 4.6;
const CEIL_Y = 2.6;
const RAIL_Y = 1.1;

type Disposable = { dispose: () => void };

/** Plane geometry whose UVs are expressed in world meters so neighbouring wall pieces tile seamlessly. */
function uvPlane(w: number, h: number, u0: number, v0: number, tile: number): THREE.PlaneGeometry {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (u0 + uv.getX(i) * w) / tile, (v0 + uv.getY(i) * h) / tile);
  }
  return g;
}

function pbrMat(
  set: PBRMapSet,
  opts: { roughness?: number; metalness?: number; normalScale?: number; color?: string; envMapIntensity?: number } = {}
): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    map: set.map,
    roughnessMap: set.roughnessMap,
    normalMap: set.normalMap,
    normalScale: new THREE.Vector2(opts.normalScale ?? 0.8, opts.normalScale ?? 0.8),
    roughness: opts.roughness ?? 0.8,
    metalness: opts.metalness ?? 0.0,
    envMapIntensity: opts.envMapIntensity ?? 0.6,
  });
  if (opts.color) m.color.set(opts.color);
  m.shadowSide = THREE.DoubleSide;
  return m;
}

function pushSet(list: Disposable[], set: PBRMapSet) {
  list.push(set.map, set.roughnessMap, set.normalMap);
}

function box(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  cast = true,
  recv = true
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = recv;
  parent.add(m);
  return m;
}

function cyl(
  parent: THREE.Object3D,
  rTop: number,
  rBot: number,
  h: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  seg = 14,
  cast = true
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

interface WallOpening {
  u0: number;
  u1: number;
  v0: number;
  v1: number;
}

interface WallMats {
  painted: THREE.MeshStandardMaterial;
  sawali: THREE.MeshStandardMaterial;
  darkWood: THREE.MeshStandardMaterial;
}

/**
 * Build one interior wall face in a local frame (u along the wall, v up, local +z facing INTO the room):
 * painted-concrete wainscot (0..RAIL_Y), dark chair rail, woven sawali panels above, dark studs & top plate.
 * Openings (windows / doorways) are cut by splitting the face into pieces.
 */
function buildWallFace(parent: THREE.Group, uMin: number, uMax: number, openings: WallOpening[], mats: WallMats) {
  const sorted = [...openings].sort((a, b) => a.u0 - b.u0);

  const addPiece = (u0: number, u1: number, v0: number, v1: number) => {
    const w = u1 - u0;
    if (w <= 0.001 || v1 - v0 <= 0.001) return;
    // Lower painted concrete part
    const pv1 = Math.min(v1, RAIL_Y);
    if (pv1 > v0) {
      const h = pv1 - v0;
      const m = new THREE.Mesh(uvPlane(w, h, u0, v0, 1.5), mats.painted);
      m.position.set(u0 + w / 2, v0 + h / 2, 0);
      m.receiveShadow = true;
      m.castShadow = true;
      parent.add(m);
    }
    // Upper sawali part
    const sv0 = Math.max(v0, RAIL_Y);
    if (v1 > sv0) {
      const h = v1 - sv0;
      const m = new THREE.Mesh(uvPlane(w, h, u0, sv0, 0.8), mats.sawali);
      m.position.set(u0 + w / 2, sv0 + h / 2, 0);
      m.receiveShadow = true;
      m.castShadow = true;
      parent.add(m);
    }
    // Chair rail strip across this piece
    if (v0 < RAIL_Y && v1 > RAIL_Y) {
      box(parent, w, 0.085, 0.04, mats.darkWood, u0 + w / 2, RAIL_Y, 0.02, false, true);
    }
  };

  let cursor = uMin;
  for (const o of sorted) {
    addPiece(cursor, o.u0, 0, CEIL_Y);
    addPiece(o.u0, o.u1, 0, o.v0);
    addPiece(o.u0, o.u1, o.v1, CEIL_Y);
    cursor = o.u1;
  }
  addPiece(cursor, uMax, 0, CEIL_Y);

  // Dark wooden studs framing the sawali panels (skip those that would cross an opening)
  const studH = CEIL_Y - RAIL_Y;
  const inOpening = (u: number) => sorted.some((o) => u > o.u0 - 0.1 && u < o.u1 + 0.1 && o.v1 > RAIL_Y);
  for (let u = uMin + 0.55; u < uMax - 0.3; u += 1.15) {
    if (inOpening(u)) continue;
    box(parent, 0.075, studH, 0.045, mats.darkWood, u, RAIL_Y + studH / 2, 0.022, true, true);
  }
  // Top plate under the ceiling & baseboard
  box(parent, uMax - uMin, 0.12, 0.05, mats.darkWood, (uMin + uMax) / 2, CEIL_Y - 0.06, 0.025, false, true);
  box(parent, uMax - uMin, 0.1, 0.03, mats.darkWood, (uMin + uMax) / 2, 0.05, 0.015, false, true);
}

/** Night sky dome: near-black indigo zenith -> deep blue -> faint cool horizon, with a soft moon glow. */
function buildNightSkyDome(moonPos: THREE.Vector3): THREE.Mesh {
  const geo = new THREE.SphereGeometry(70, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uZenith: { value: new THREE.Color("#02030a") },
      uMid: { value: new THREE.Color("#070c1e") },
      uHorizon: { value: new THREE.Color("#111c3a") },
      uGround: { value: new THREE.Color("#07080c") },
      uMoonDir: { value: moonPos.clone().normalize() },
      uGlow: { value: new THREE.Color("#8ea4e6") },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uGround;
      uniform vec3 uMoonDir;
      uniform vec3 uGlow;
      varying vec3 vDir;
      void main() {
        float h = vDir.y;
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.18, h));
        col = mix(col, uZenith, smoothstep(0.15, 0.6, h));
        col = mix(uGround, col, smoothstep(-0.03, 0.01, h));
        float m = max(dot(normalize(vDir), uMoonDir), 0.0);
        col += uGlow * (0.4 * pow(m, 120.0) + 0.1 * pow(m, 16.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "night_sky";
  return mesh;
}

/** Scattered faint stars (tiny, below bloom threshold). */
function buildStars(): THREE.Points {
  const n = 160;
  const pos = new Float32Array(n * 3);
  let seed = 991;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < n; i++) {
    const az = rnd() * Math.PI * 2;
    const el = 0.06 + rnd() * 1.2;
    const r = 66;
    pos[i * 3] = Math.cos(el) * Math.sin(az) * r;
    pos[i * 3 + 1] = Math.sin(el) * r;
    pos[i * 3 + 2] = Math.cos(el) * Math.cos(az) * r;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({
    color: new THREE.Color(0.9, 0.95, 1.05),
    size: 2.0,
    sizeAttenuation: false,
    fog: false,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  return new THREE.Points(g, m);
}

/** Soft radial halo sprite texture (moon halo, candle glow). */
function makeHaloTexture(inner: string, outer: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, inner);
  g.addColorStop(0.35, outer);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Banana plant: ringed pseudo-stem + 4 big drooping leaf blades (ShapeGeometry, double sided). */
function buildBananaPlant(seedRot: number, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const stemMat = new THREE.MeshStandardMaterial({ color: "#4f5f2e", roughness: 0.85 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: "#3a6a33",
    roughness: 0.62,
    side: THREE.DoubleSide,
    emissive: "#0d1a0c",
    emissiveIntensity: 0.4,
  });
  leafMat.shadowSide = THREE.DoubleSide;
  const stem = cyl(g, 0.07 * scale, 0.11 * scale, 1.9 * scale, stemMat, 0, 0.95 * scale, 0, 10);
  stem.receiveShadow = true;

  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.bezierCurveTo(0.34, 0.25, 0.36, 1.1, 0.0, 1.65);
  leafShape.bezierCurveTo(-0.36, 1.1, -0.34, 0.25, 0, 0);
  const leafGeo = new THREE.ShapeGeometry(leafShape, 10);
  // Give the blade a gentle convex curl via vertex displacement so it catches moonlight as a 3D surface
  const p = leafGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    p.setZ(i, -0.18 * (y / 1.65) * (y / 1.65) + 0.25 * x * x);
  }
  leafGeo.computeVertexNormals();

  const leafSpecs: Array<[number, number, number]> = [
    [0, -62, 0.0],
    [95, -55, 0.08],
    [185, -66, -0.05],
    [275, -50, 0.1],
  ];
  for (let i = 0; i < leafSpecs.length; i++) {
    const [yaw, pitch, yOff] = leafSpecs[i];
    const pivot = new THREE.Group();
    pivot.position.set(0, (1.78 + yOff) * scale, 0);
    pivot.rotation.y = THREE.MathUtils.degToRad(yaw + seedRot);
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.scale.setScalar(scale * (0.95 + (i % 2) * 0.15));
    leaf.rotation.x = THREE.MathUtils.degToRad(pitch);
    leaf.castShadow = true;
    leaf.receiveShadow = true;
    pivot.add(leaf);
    g.add(pivot);
  }
  return g;
}

/** Electric stand fan: round base, pole, motor, blade disc behind a wire cage. */
function buildStandFan(): THREE.Group {
  const g = new THREE.Group();
  const plastic = new THREE.MeshStandardMaterial({ color: "#d8d4c6", roughness: 0.42, metalness: 0.05 });
  const dark = new THREE.MeshStandardMaterial({ color: "#2b2b2e", roughness: 0.5, metalness: 0.35 });
  const wire = new THREE.MeshStandardMaterial({ color: "#c9ccd2", roughness: 0.35, metalness: 0.8 });
  const blade = new THREE.MeshStandardMaterial({
    color: "#5aa0c8",
    roughness: 0.3,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
  });
  cyl(g, 0.2, 0.22, 0.04, plastic, 0, 0.02, 0, 24);
  cyl(g, 0.018, 0.022, 1.05, dark, 0, 0.56, 0, 10);
  const motor = cyl(g, 0.07, 0.07, 0.16, plastic, 0, 1.12, -0.05, 16);
  motor.rotation.x = Math.PI / 2;
  const head = new THREE.Group();
  head.position.set(0, 1.12, 0.05);
  head.rotation.y = THREE.MathUtils.degToRad(-25);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.008, 8, 36), wire);
  ring.castShadow = true;
  head.add(ring);
  const back = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.008, 8, 36), wire);
  back.position.z = -0.07;
  head.add(back);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI;
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.44, 5), wire);
    w.rotation.z = a;
    w.position.z = 0.01;
    head.add(w);
  }
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.19, 28), blade);
  disc.position.z = -0.03;
  head.add(disc);
  const hub = cyl(head, 0.03, 0.03, 0.04, plastic, 0, 0, -0.02, 12);
  hub.rotation.x = Math.PI / 2;
  g.add(head);
  return g;
}

/** Rosary hanging from a nail: a teardrop loop of tiny dark beads + a small cross. */
function buildRosary(): THREE.Group {
  const g = new THREE.Group();
  const bead = new THREE.MeshStandardMaterial({ color: "#2a1b14", roughness: 0.3, metalness: 0.1 });
  const metal = new THREE.MeshStandardMaterial({ color: "#c9b27a", roughness: 0.3, metalness: 0.85 });
  const nail = cyl(g, 0.004, 0.004, 0.04, metal, 0, 0, -0.01, 6, false);
  nail.rotation.x = Math.PI / 2;
  const beadGeo = new THREE.SphereGeometry(0.0095, 8, 6);
  const n = 30;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    // Teardrop: two strands hanging from the nail and meeting at the bottom
    const side = t < 0.5 ? -1 : 1;
    const s = t < 0.5 ? t * 2 : (t - 0.5) * 2;
    const x = side * Math.sin(s * Math.PI) * 0.055;
    const y = -s * 0.3;
    const m = new THREE.Mesh(beadGeo, bead);
    m.position.set(x, y, 0.012);
    g.add(m);
  }
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(beadGeo, bead);
    m.position.set(0, -0.3 - i * 0.024, 0.012);
    g.add(m);
  }
  box(g, 0.012, 0.05, 0.006, metal, 0, -0.45, 0.012, false, false);
  box(g, 0.03, 0.01, 0.006, metal, 0, -0.435, 0.012, false, false);
  return g;
}

/** Small framed picture (dark wood frame + sepia portrait print). */
function buildFramedPicture(w: number, h: number, portraitTex: THREE.Texture, frameMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  box(g, w, h, 0.03, frameMat, 0, 0, 0, false, true);
  const art = new THREE.Mesh(
    new THREE.PlaneGeometry(w - 0.06, h - 0.06),
    new THREE.MeshStandardMaterial({ map: portraitTex, roughness: 0.55, metalness: 0.0 })
  );
  art.position.z = 0.017;
  g.add(art);
  return g;
}

export function buildBahayInteriorEnvironment(variant: BahayVariant): BuiltEnvironment {
  const group = new THREE.Group();
  group.name = `env_bahay_${variant}`;
  const disposables: Disposable[] = [];

  // ---------------------------------------------------------------- textures / materials
  const floorWood = createWoodPlankPBR("#6a4a2f", "#2e1b0f", 1, 1);
  const ceilWood = createWoodPlankPBR("#4a3321", "#1f130a", 1, 1);
  const darkWoodPBR = createWoodPlankPBR("#3a2617", "#1a0f08", 2, 2);
  const painted = createPaintedWallPBR("#6f7c6c", 1, 1);
  const sawali = createSawaliPBR(1, 1);
  const yard = createYardGroundPBR(1, 1);
  pushSet(disposables, floorWood);
  pushSet(disposables, ceilWood);
  pushSet(disposables, darkWoodPBR);
  pushSet(disposables, painted);
  pushSet(disposables, sawali);
  pushSet(disposables, yard);

  const floorMat = pbrMat(floorWood, { roughness: 0.58, normalScale: 0.85, envMapIntensity: 0.9 });
  const ceilMat = pbrMat(ceilWood, { roughness: 0.82, normalScale: 0.7, envMapIntensity: 0.3 });
  const paintedMat = pbrMat(painted, { roughness: 0.84, normalScale: 0.55, envMapIntensity: 0.4 });
  const sawaliMat = pbrMat(sawali, { roughness: 0.78, normalScale: 1.0, envMapIntensity: 0.45 });
  const darkWood = new THREE.MeshStandardMaterial({
    color: "#3a2718",
    roughness: 0.62,
    normalMap: darkWoodPBR.normalMap,
    normalScale: new THREE.Vector2(0.6, 0.6),
    roughnessMap: darkWoodPBR.roughnessMap,
    envMapIntensity: 0.5,
  });
  darkWood.shadowSide = THREE.DoubleSide;
  const midWood = new THREE.MeshStandardMaterial({
    map: darkWoodPBR.map,
    roughnessMap: darkWoodPBR.roughnessMap,
    normalMap: darkWoodPBR.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    color: "#c9a27a",
    roughness: 0.6,
    envMapIntensity: 0.6,
  });
  midWood.shadowSide = THREE.DoubleSide;
  const yardMat = pbrMat(yard, { roughness: 0.92, normalScale: 0.9, envMapIntensity: 0.2 });
  const wallMats: WallMats = { painted: paintedMat, sawali: sawaliMat, darkWood };

  // ---------------------------------------------------------------- 1. floor & ceiling
  const roomDepth = FRONT_Z - BACK_Z;
  const floor = new THREE.Mesh(uvPlane(HALF_W * 2, roomDepth, 0, 0, 1.35), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, (BACK_Z + FRONT_Z) / 2);
  floor.receiveShadow = true;
  floor.name = "floor";
  group.add(floor);

  const ceiling = new THREE.Mesh(uvPlane(HALF_W * 2, roomDepth, 0, 0, 1.7), ceilMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, CEIL_Y, (BACK_Z + FRONT_Z) / 2);
  ceiling.receiveShadow = true;
  group.add(ceiling);

  for (const bz of [-1.65, -0.45, 0.75, 1.95]) {
    box(group, HALF_W * 2, 0.2, 0.15, darkWood, 0, CEIL_Y - 0.1, bz, true, true);
  }
  // Ridge beam along the room axis
  box(group, 0.16, 0.16, roomDepth, darkWood, 0.0, CEIL_Y - 0.22, (BACK_Z + FRONT_Z) / 2, true, true);

  // ---------------------------------------------------------------- 2. window spec per variant (back wall)
  const win =
    variant === "mela_kuwarto"
      ? { x0: -0.65, x1: 0.65, y0: 1.0, y1: 2.05, slats: false }
      : { x0: -0.78, x1: 0.34, y0: 1.15, y1: 2.0, slats: true };

  // ---------------------------------------------------------------- 3. walls
  // Back wall (u = world x), interior face at z = BACK_Z
  const backWall = new THREE.Group();
  backWall.position.set(0, 0, BACK_Z);
  buildWallFace(backWall, -HALF_W, HALF_W, [{ u0: win.x0, u1: win.x1, v0: win.y0, v1: win.y1 }], wallMats);
  group.add(backWall);

  // Left wall (x = -HALF_W, u = -z world): doorway in the bedroom variant
  const leftWall = new THREE.Group();
  leftWall.position.set(-HALF_W, 0, 0);
  leftWall.rotation.y = Math.PI / 2;
  const doorwayZ0 = -1.95;
  const doorwayZ1 = -0.7;
  const doorwayH = 2.05;
  buildWallFace(
    leftWall,
    -FRONT_Z,
    -BACK_Z,
    variant === "mela_kuwarto" ? [{ u0: -doorwayZ1, u1: -doorwayZ0, v0: 0, v1: doorwayH }] : [],
    wallMats
  );
  group.add(leftWall);

  // Right wall (x = +HALF_W, u = z world)
  const rightWall = new THREE.Group();
  rightWall.position.set(HALF_W, 0, 0);
  rightWall.rotation.y = -Math.PI / 2;
  buildWallFace(rightWall, BACK_Z, FRONT_Z, [], wallMats);
  group.add(rightWall);

  // Corner posts
  for (const sx of [-1, 1]) {
    box(group, 0.1, CEIL_Y, 0.1, darkWood, sx * (HALF_W - 0.05), CEIL_Y / 2, BACK_Z + 0.05, true, true);
  }

  // ---------------------------------------------------------------- 4. window frame, sill, slats
  const winW = win.x1 - win.x0;
  const winH = win.y1 - win.y0;
  const winCx = (win.x0 + win.x1) / 2;
  const winCy = (win.y0 + win.y1) / 2;
  const fr = 0.09;
  const winGroup = new THREE.Group();
  winGroup.name = "window";
  winGroup.position.set(winCx, winCy, BACK_Z);
  box(winGroup, winW + fr * 2, fr, 0.14, darkWood, 0, winH / 2 + fr / 2, 0);
  box(winGroup, winW + fr * 2, fr, 0.14, darkWood, 0, -winH / 2 - fr / 2, 0);
  box(winGroup, fr, winH, 0.14, darkWood, -winW / 2 - fr / 2, 0, 0);
  box(winGroup, fr, winH, 0.14, darkWood, winW / 2 + fr / 2, 0, 0);
  // Interior sill ledge
  box(winGroup, winW + fr * 2 + 0.1, 0.035, 0.2, midWood, 0, -winH / 2 - fr - 0.018, 0.06);
  if (win.slats) {
    // Center mullion dividing the two jalousie columns
    box(winGroup, 0.05, winH, 0.07, darkWood, 0, 0, 0.0);
    // Partly open horizontal jalousie boards: tilted thin wooden slats in two columns
    const slatMat = new THREE.MeshStandardMaterial({
      map: darkWoodPBR.map,
      roughnessMap: darkWoodPBR.roughnessMap,
      normalMap: darkWoodPBR.normalMap,
      color: "#8e7050",
      roughness: 0.62,
    });
    slatMat.shadowSide = THREE.DoubleSide;
    const colW = winW / 2 - 0.05;
    const pitch = 0.125;
    const count = Math.floor((winH - 0.06) / pitch);
    for (let i = 0; i < count; i++) {
      const y = -winH / 2 + 0.07 + i * pitch;
      for (const sx of [-1, 1]) {
        const s = box(winGroup, colW - 0.015, 0.135, 0.012, slatMat, sx * (colW / 2 + 0.03), y, 0);
        s.rotation.x = THREE.MathUtils.degToRad(-48);
      }
    }
  } else {
    // Fully open 3-pane window: two thin side mullions keep the center pane clear + a gathered pale curtain
    for (const mx of [-0.32, 0.32]) {
      box(winGroup, 0.035, winH, 0.06, darkWood, mx, 0, 0.0);
    }
    const curtainMat = new THREE.MeshStandardMaterial({ color: "#d8d2c2", roughness: 0.9, side: THREE.DoubleSide });
    const curtain = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, winH + 0.2, 10), curtainMat);
    curtain.scale.set(0.9, 1, 0.5);
    curtain.position.set(winW / 2 + 0.2, 0.02, 0.09);
    curtain.castShadow = true;
    curtain.receiveShadow = true;
    winGroup.add(curtain);
    const rod = cyl(winGroup, 0.012, 0.012, winW + 0.55, darkWood, 0.1, winH / 2 + fr + 0.1, 0.1, 8);
    rod.rotation.z = Math.PI / 2;
  }
  group.add(winGroup);

  // ---------------------------------------------------------------- 5. yard outside the back wall
  const yardW = 24;
  const yardD = 12.5;
  const yardGround = new THREE.Mesh(uvPlane(yardW, yardD, 0, 0, 2.0), yardMat);
  yardGround.rotation.x = -Math.PI / 2;
  yardGround.position.set(0, -0.004, BACK_Z - 0.05 - yardD / 2);
  yardGround.receiveShadow = true;
  yardGround.name = "yard_ground";
  group.add(yardGround);

  // Exterior face of the back wall (so nothing reads as a paper-thin edge when seen through the window)
  const extWallMat = new THREE.MeshStandardMaterial({ color: "#3a3d36", roughness: 0.95 });
  const extWall = new THREE.Mesh(new THREE.PlaneGeometry(HALF_W * 2 + 0.4, CEIL_Y + 0.3), extWallMat);
  extWall.rotation.y = Math.PI;
  extWall.position.set(0, (CEIL_Y + 0.3) / 2, BACK_Z - 0.16);
  group.add(extWall);
  // Window reveal (wall thickness) boxes so the opening has depth
  const revealMat = new THREE.MeshStandardMaterial({ color: "#55604f", roughness: 0.9 });
  box(group, winW + fr * 2, 0.06, 0.18, revealMat, winCx, win.y1 + fr - 0.03, BACK_Z - 0.09, false, true);
  box(group, winW + fr * 2, 0.06, 0.18, revealMat, winCx, win.y0 - fr + 0.03, BACK_Z - 0.09, false, true);
  box(group, 0.06, winH + fr * 2, 0.18, revealMat, win.x0 - fr + 0.03, winCy, BACK_Z - 0.09, false, true);
  box(group, 0.06, winH + fr * 2, 0.18, revealMat, win.x1 + fr - 0.03, winCy, BACK_Z - 0.09, false, true);

  // Bamboo fence at z ~ -7 (instanced poles + two horizontal rails + thick posts)
  const bambooMat = new THREE.MeshStandardMaterial({ color: "#8c7d47", roughness: 0.7, envMapIntensity: 0.3 });
  const fenceZ = -7.0;
  const poleGeo = new THREE.CylinderGeometry(0.028, 0.032, 1.7, 7);
  const poleCount = 110;
  const poles = new THREE.InstancedMesh(poleGeo, bambooMat, poleCount);
  poles.castShadow = true;
  poles.receiveShadow = true;
  const tmp = new THREE.Object3D();
  let fs = 4242;
  const frnd = () => {
    fs = (fs * 16807) % 2147483647;
    return fs / 2147483647;
  };
  for (let i = 0; i < poleCount; i++) {
    const x = -6.6 + i * 0.12;
    const h = 0.92 + frnd() * 0.12;
    tmp.position.set(x, 0.85 * h, fenceZ + (frnd() - 0.5) * 0.03);
    tmp.rotation.set((frnd() - 0.5) * 0.05, 0, (frnd() - 0.5) * 0.06);
    tmp.scale.set(1, h, 1);
    tmp.updateMatrix();
    poles.setMatrixAt(i, tmp.matrix);
  }
  group.add(poles);
  for (const ry of [0.45, 1.25]) {
    box(group, 13.4, 0.05, 0.05, bambooMat, 0, ry, fenceZ + 0.05, true, true);
  }
  for (let x = -5.9; x <= 6.6; x += 2.2) {
    cyl(group, 0.05, 0.055, 1.85, bambooMat, x, 0.92, fenceZ + 0.08, 8);
  }

  // Banana plants + dark shrubs for yard depth
  const banana = buildBananaPlant(20, 1.0);
  banana.position.set(-1.6, 0, -5.5);
  group.add(banana);
  const banana2 = buildBananaPlant(140, 0.85);
  banana2.position.set(2.6, 0, -6.3);
  group.add(banana2);
  const shrubMat = new THREE.MeshStandardMaterial({ color: "#1f2e1c", roughness: 0.95 });
  for (const [sx, sz, sr] of [
    [-3.4, -4.6, 0.6],
    [3.6, -4.2, 0.5],
    [-4.6, -6.2, 0.75],
    [1.1, -6.5, 0.42],
  ]) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(sr, 12, 9), shrubMat);
    s.position.set(sx, sr * 0.7, sz);
    s.scale.set(1.3, 0.8, 1.1);
    s.castShadow = true;
    s.receiveShadow = true;
    group.add(s);
  }
  // Neighbor's house silhouette beyond the fence with one faint warm window
  const neighborMat = new THREE.MeshStandardMaterial({ color: "#15161a", roughness: 0.95 });
  box(group, 5.0, 2.6, 3.0, neighborMat, -4.2, 1.3, -11.0, false, false);
  const roofN = new THREE.Mesh(new THREE.ConeGeometry(3.8, 1.3, 4), neighborMat);
  roofN.rotation.y = Math.PI / 4;
  roofN.position.set(-4.2, 3.2, -11.0);
  group.add(roofN);
  const neighborWin = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.4),
    new THREE.MeshStandardMaterial({ color: "#ffd9a0", emissive: "#ff9a40", emissiveIntensity: 2.6 })
  );
  neighborWin.position.set(-3.2, 1.3, -9.49);
  group.add(neighborWin);

  // Night sky dome, stars, full moon disc + halo
  const moonPos = new THREE.Vector3(-0.6, 5.3, -45);
  group.add(buildNightSkyDome(moonPos));
  const stars = buildStars();
  group.add(stars);
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 24, 16),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.3, 2.7), fog: false })
  );
  moon.position.copy(moonPos);
  moon.name = "moon";
  group.add(moon);
  const haloTex = makeHaloTexture("rgba(190,205,255,0.34)", "rgba(120,140,220,0.07)");
  disposables.push(haloTex);
  const haloMat = new THREE.SpriteMaterial({
    map: haloTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(4.5, 4.5, 1);
  halo.position.copy(moonPos);
  group.add(halo);

  // ---------------------------------------------------------------- 6. hanging bare bulb (warm practical)
  const bulbGroup = new THREE.Group();
  bulbGroup.name = "bulb";
  bulbGroup.position.set(0.0, 2.3, -0.5);
  const cordMat = new THREE.MeshStandardMaterial({ color: "#1b1a18", roughness: 0.8 });
  cyl(bulbGroup, 0.005, 0.005, CEIL_Y - 2.3 + 0.02, cordMat, 0, (CEIL_Y - 2.3) / 2 + 0.03, 0, 6, false);
  const shadeMat = new THREE.MeshStandardMaterial({
    color: "#2e2a26",
    roughness: 0.55,
    metalness: 0.4,
    side: THREE.DoubleSide,
  });
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.09, 24, 1, true), shadeMat);
  shade.position.y = 0.1;
  bulbGroup.add(shade);
  cyl(bulbGroup, 0.016, 0.018, 0.05, cordMat, 0, 0.045, 0, 10, false);
  const bulbMat = new THREE.MeshStandardMaterial({
    color: "#fff1d4",
    emissive: "#ffb86c",
    emissiveIntensity: 4,
    roughness: 0.2,
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.036, 18, 14), bulbMat);
  bulb.scale.set(1, 1.3, 1);
  bulb.position.y = -0.02;
  bulbGroup.add(bulb);
  const bulbLight = new THREE.PointLight("#ffb070", 9, 8, 2);
  bulbLight.name = "bulb_light";
  bulbLight.position.set(0, -0.08, 0);
  bulbGroup.add(bulbLight);
  group.add(bulbGroup);

  // ---------------------------------------------------------------- 7. shared dressing: calendar, picture, fan, rosary
  const calendarTex = createCalendarTexture();
  const portraitTex = createPortraitTexture(1, "#7a5a3c");
  const portraitTex2 = createPortraitTexture(2, "#4f4a62");
  disposables.push(calendarTex, portraitTex, portraitTex2);

  const calendar = new THREE.Group();
  calendar.name = "calendar";
  const calPaper = new THREE.Mesh(
    new THREE.PlaneGeometry(0.3, 0.42),
    new THREE.MeshStandardMaterial({ map: calendarTex, roughness: 0.85 })
  );
  calPaper.castShadow = true;
  calendar.add(calPaper);
  box(calendar, 0.32, 0.02, 0.012, darkWood, 0, 0.215, 0.004, false, false);
  const calPos = variant === "mela_kuwarto" ? [2.15, 1.72] : [1.35, 1.78];
  calendar.position.set(calPos[0], calPos[1], BACK_Z + 0.012);
  group.add(calendar);

  const picture = buildFramedPicture(0.3, 0.36, portraitTex, darkWood);
  picture.name = "framed_picture";
  if (variant === "mela_kuwarto") picture.position.set(-1.05, 1.78, BACK_Z + 0.02);
  else picture.position.set(0.82, 1.9, BACK_Z + 0.02);
  group.add(picture);

  const fan = buildStandFan();
  fan.name = "stand_fan";
  if (variant === "mela_kuwarto") {
    fan.position.set(2.32, 0, 0.35);
    fan.rotation.y = THREE.MathUtils.degToRad(-120);
  } else {
    fan.position.set(-2.3, 0, -1.9);
    fan.rotation.y = THREE.MathUtils.degToRad(40);
  }
  group.add(fan);

  const rosary = buildRosary();
  rosary.name = "rosary";
  rosary.position.set(win.x1 + fr + 0.14, win.y1 - 0.02, BACK_Z + 0.01);
  group.add(rosary);

  // ---------------------------------------------------------------- 8. variant dressing
  if (variant === "nena_sala") {
    buildNenaSala(group, disposables, { darkWood, midWood, darkWoodPBR, portraitTex2 });
  } else {
    buildMelaKuwarto(group, disposables, { darkWood, midWood, darkWoodPBR, paintedMat, doorwayZ0, doorwayZ1, doorwayH });
  }

  // ---------------------------------------------------------------- 9. lighting
  // Warm shadow-casting key from upper-front-left: the main character shadow caster
  const keyLightPos = new THREE.Vector3(-2.6, 3.2, 2.4);
  const keyLight = new THREE.DirectionalLight("#ffc890", 1.6);
  keyLight.name = "key_light";
  keyLight.position.copy(keyLightPos);
  keyLight.target.position.set(0.1, 0.8, -0.3);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 16;
  keyLight.shadow.camera.left = -5.0;
  keyLight.shadow.camera.right = 5.0;
  keyLight.shadow.camera.top = 5.0;
  keyLight.shadow.camera.bottom = -5.0;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.02;
  keyLight.shadow.radius = 2.6;
  group.add(keyLight);
  group.add(keyLight.target);

  // Cool full-moon light streaming in through the window: a soft blue slab across the floor
  const moonLight = new THREE.DirectionalLight("#8fa6ff", 1.1);
  moonLight.name = "moon_light";
  moonLight.position.set(-1.5, 4.5, -8);
  moonLight.target.position.set(0.2, 0.6, 0.2);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(2048, 2048);
  moonLight.shadow.camera.near = 0.5;
  moonLight.shadow.camera.far = 22;
  moonLight.shadow.camera.left = -6.5;
  moonLight.shadow.camera.right = 6.5;
  moonLight.shadow.camera.top = 6.5;
  moonLight.shadow.camera.bottom = -6.5;
  moonLight.shadow.bias = -0.0005;
  moonLight.shadow.normalBias = 0.02;
  moonLight.shadow.radius = 2.2;
  group.add(moonLight);
  group.add(moonLight.target);

  const hemi = new THREE.HemisphereLight("#2a2e3c", "#1a120a", 0.75);
  hemi.name = "hemi_fill";
  group.add(hemi);

  return {
    group,
    keyLightPos,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
      group.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
    },
  };
}

// ====================================================================== variant: Aling Nena's sala
function buildNenaSala(
  group: THREE.Group,
  disposables: Disposable[],
  m: { darkWood: THREE.Material; midWood: THREE.Material; darkWoodPBR: PBRMapSet; portraitTex2: THREE.Texture }
) {
  const sala = new THREE.Group();
  sala.name = "sala_dressing";

  const tableWood = new THREE.MeshStandardMaterial({
    map: m.darkWoodPBR.map,
    roughnessMap: m.darkWoodPBR.roughnessMap,
    normalMap: m.darkWoodPBR.normalMap,
    normalScale: new THREE.Vector2(0.8, 0.8),
    color: "#b08860",
    roughness: 0.55,
    envMapIntensity: 0.7,
  });
  tableWood.shadowSide = THREE.DoubleSide;

  // --- Long wooden bangko bench along the right wall (runs along z)
  const bench = new THREE.Group();
  bench.name = "bangko";
  bench.position.set(1.75, 0, -1.55);
  box(bench, 0.36, 0.045, 1.55, tableWood, 0, 0.44, 0);
  for (const bz of [-0.64, 0.64]) {
    box(bench, 0.3, 0.42, 0.05, tableWood, 0, 0.21, bz);
  }
  box(bench, 0.06, 0.05, 1.3, tableWood, 0, 0.2, 0);
  sala.add(bench);

  // --- Sturdy wooden table stacked with folded laundry (top at y = 0.78)
  const table = new THREE.Group();
  table.name = "laundry_table";
  table.position.set(0.95, 0, -1.3);
  box(table, 1.0, 0.04, 0.65, tableWood, 0, 0.76, 0);
  box(table, 0.92, 0.09, 0.57, tableWood, 0, 0.7, 0);
  for (const sx of [-0.44, 0.44]) {
    for (const sz of [-0.26, 0.26]) {
      box(table, 0.06, 0.74, 0.06, tableWood, sx, 0.37, sz);
    }
  }
  const fabricTints: Array<[string, string]> = [
    ["#8a6f5a", "#5c4738"],
    ["#5f6e7f", "#3d4856"],
    ["#7d6a84", "#524458"],
    ["#6f7f66", "#48553f"],
  ];
  const fabricMats = fabricTints.map(([a, b]) => {
    const set = createFabricPBR(a, b, 6, 6);
    pushSet(disposables, set);
    const mat = pbrMat(set, { roughness: 0.9, normalScale: 0.5, envMapIntensity: 0.3 });
    return mat;
  });
  // Stack 1: 5 folded pieces, slightly offset / rotated
  const stackA: Array<[number, number, number, number]> = [
    [0.34, 0.052, 0.27, 0],
    [0.33, 0.048, 0.26, 3],
    [0.35, 0.05, 0.25, -2],
    [0.32, 0.046, 0.27, 4],
    [0.3, 0.044, 0.24, -3],
  ];
  let yAcc = 0.78;
  stackA.forEach(([w, h, d, rot], i) => {
    const b = box(table, w, h, d, fabricMats[i % fabricMats.length], -0.22, yAcc + h / 2, -0.06);
    b.rotation.y = THREE.MathUtils.degToRad(rot);
    yAcc += h;
  });
  // Stack 2: 3 pieces
  yAcc = 0.78;
  const stackB: Array<[number, number, number, number]> = [
    [0.3, 0.05, 0.24, 6],
    [0.31, 0.046, 0.23, -4],
    [0.28, 0.05, 0.22, 2],
  ];
  stackB.forEach(([w, h, d, rot], i) => {
    const b = box(table, w, h, d, fabricMats[(i + 2) % fabricMats.length], 0.2, yAcc + h / 2, -0.1);
    b.rotation.y = THREE.MathUtils.degToRad(rot);
    yAcc += h;
  });
  // One shirt draped over the front edge: a flat piece on the top + a hanging flap down the front face
  const shirtMat = fabricMats[1];
  box(table, 0.3, 0.018, 0.2, shirtMat, 0.16, 0.789, 0.235);
  const flap = box(table, 0.3, 0.34, 0.018, shirtMat, 0.16, 0.615, 0.335);
  flap.rotation.x = THREE.MathUtils.degToRad(4);
  const fold = cyl(table, 0.018, 0.018, 0.3, shirtMat, 0.16, 0.79, 0.33, 10);
  fold.rotation.z = Math.PI / 2;
  sala.add(table);

  // Plastic laundry basin on the floor beside the table
  const basinMat = new THREE.MeshStandardMaterial({ color: "#274a86", roughness: 0.32, metalness: 0.05 });
  const basin = cyl(sala, 0.27, 0.22, 0.15, basinMat, 0.3, 0.075, -1.98, 24);
  basin.name = "basin";

  // --- Wall altar shelf with santo picture, lit candle, plastic flowers
  const altar = new THREE.Group();
  altar.name = "altar";
  altar.position.set(-1.9, 1.55, BACK_Z);
  box(altar, 0.56, 0.03, 0.24, m.midWood, 0, 0, 0.12);
  for (const bx of [-0.2, 0.2]) {
    const br = box(altar, 0.03, 0.16, 0.16, m.darkWood, bx, -0.095, 0.08);
    br.rotation.x = 0;
  }
  const santo = buildFramedPicture(0.22, 0.28, m.portraitTex2, m.darkWood);
  santo.position.set(0.12, 0.16, 0.05);
  santo.rotation.x = THREE.MathUtils.degToRad(-6);
  altar.add(santo);
  const waxMat = new THREE.MeshStandardMaterial({
    color: "#fff0d0",
    emissive: "#ff9a40",
    emissiveIntensity: 1.1,
    roughness: 0.5,
  });
  cyl(altar, 0.02, 0.022, 0.17, waxMat, -0.14, 0.1, 0.1, 12);
  const holder = cyl(altar, 0.045, 0.05, 0.015, new THREE.MeshStandardMaterial({ color: "#c7a24e", metalness: 0.85, roughness: 0.3 }), -0.14, 0.022, 0.1, 16);
  holder.name = "candle_holder";
  const flameMat = new THREE.MeshStandardMaterial({
    color: "#fff6dc",
    emissive: "#ffcf6a",
    emissiveIntensity: 5,
    roughness: 0.3,
  });
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 10), flameMat);
  flame.scale.set(1, 1.9, 1);
  flame.position.set(-0.14, 0.215, 0.1);
  flame.name = "candle_flame";
  altar.add(flame);
  const candleLight = new THREE.PointLight("#ffa040", 3, 4, 2);
  candleLight.name = "candle_light";
  candleLight.position.set(-0.14, 0.25, 0.14);
  altar.add(candleLight);
  // Small vase with plastic flowers
  const vaseMat = new THREE.MeshStandardMaterial({ color: "#7b3f2a", roughness: 0.45 });
  cyl(altar, 0.03, 0.022, 0.1, vaseMat, -0.02, 0.065, 0.13, 12);
  const petalCols = ["#c23a6a", "#e2b43a", "#c23a6a"];
  for (let i = 0; i < 3; i++) {
    const p = new THREE.Mesh(
      new THREE.SphereGeometry(0.02, 8, 6),
      new THREE.MeshStandardMaterial({ color: petalCols[i], roughness: 0.6 })
    );
    p.position.set(-0.02 + (i - 1) * 0.03, 0.14 + (i % 2) * 0.02, 0.13 + (i - 1) * 0.01);
    altar.add(p);
  }
  sala.add(altar);

  // --- Side table with transistor radio
  const side = new THREE.Group();
  side.name = "side_table";
  side.position.set(-1.25, 0, -2.1);
  box(side, 0.46, 0.035, 0.42, tableWood, 0, 0.6, 0);
  for (const sx of [-0.19, 0.19]) {
    for (const sz of [-0.17, 0.17]) {
      box(side, 0.045, 0.6, 0.045, tableWood, sx, 0.3, sz);
    }
  }
  const radio = new THREE.Group();
  radio.name = "radio";
  radio.position.set(0, 0.62, 0.02);
  radio.rotation.y = THREE.MathUtils.degToRad(18);
  const radioMat = new THREE.MeshStandardMaterial({ color: "#6b4a2c", roughness: 0.45, metalness: 0.1 });
  const grilleMat = new THREE.MeshStandardMaterial({ color: "#d9cfae", roughness: 0.8 });
  const dialMat = new THREE.MeshStandardMaterial({ color: "#e8d9a2", emissive: "#ffb24a", emissiveIntensity: 1.6, roughness: 0.4 });
  box(radio, 0.3, 0.18, 0.1, radioMat, 0, 0.09, 0);
  box(radio, 0.16, 0.13, 0.012, grilleMat, -0.06, 0.09, 0.052, false, false);
  box(radio, 0.08, 0.05, 0.012, dialMat, 0.09, 0.11, 0.052, false, false);
  cyl(radio, 0.02, 0.02, 0.014, grilleMat, 0.09, 0.045, 0.052, 12, false).rotation.x = Math.PI / 2;
  const antenna = cyl(radio, 0.003, 0.003, 0.36, new THREE.MeshStandardMaterial({ color: "#c0c4cc", metalness: 0.9, roughness: 0.3 }), 0.12, 0.32, -0.03, 6, false);
  antenna.rotation.z = THREE.MathUtils.degToRad(-18);
  side.add(radio);
  sala.add(side);

  // --- Woven buri banig mat on the floor where the characters stand
  const banigSet = createBanigPBR(1, 1);
  pushSet(disposables, banigSet);
  const banigMat = pbrMat(banigSet, { roughness: 0.9, normalScale: 0.9, envMapIntensity: 0.3 });
  banigMat.polygonOffset = true;
  banigMat.polygonOffsetFactor = -1;
  const banig = new THREE.Mesh(uvPlane(2.1, 1.5, 0, 0, 0.5), banigMat);
  banig.rotation.x = -Math.PI / 2;
  banig.rotation.z = THREE.MathUtils.degToRad(4);
  banig.position.set(0.05, 0.004, 0.15);
  banig.receiveShadow = true;
  banig.name = "banig";
  sala.add(banig);

  // --- Closed wooden door on the left wall (z -0.9..0.0)
  const door = new THREE.Group();
  door.name = "door";
  door.position.set(-HALF_W, 0, -0.45);
  door.rotation.y = Math.PI / 2;
  const doorMat = new THREE.MeshStandardMaterial({
    map: m.darkWoodPBR.map,
    roughnessMap: m.darkWoodPBR.roughnessMap,
    normalMap: m.darkWoodPBR.normalMap,
    color: "#a07a52",
    roughness: 0.58,
  });
  box(door, 0.9, 2.05, 0.04, doorMat, 0, 1.025, 0.03);
  for (const py of [0.55, 1.45]) {
    box(door, 0.62, 0.62, 0.03, doorMat, 0, py, 0.055);
  }
  box(door, 1.04, 0.08, 0.1, m.darkWood, 0, 2.09, 0.03);
  box(door, 0.08, 2.1, 0.1, m.darkWood, -0.49, 1.05, 0.03);
  box(door, 0.08, 2.1, 0.1, m.darkWood, 0.49, 1.05, 0.03);
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.03, 12, 10),
    new THREE.MeshStandardMaterial({ color: "#c9a24e", metalness: 0.9, roughness: 0.25 })
  );
  knob.position.set(0.36, 1.0, 0.09);
  door.add(knob);
  sala.add(door);

  // Pair of tsinelas (slippers) by the door
  const slipMat = new THREE.MeshStandardMaterial({ color: "#2b5a9a", roughness: 0.6 });
  for (const dz of [-0.6, -0.46]) {
    const s = box(sala, 0.1, 0.02, 0.26, slipMat, -2.45, 0.01, dz, false, true);
    s.rotation.y = THREE.MathUtils.degToRad(12);
  }

  group.add(sala);
}

// ====================================================================== variant: Mela's kuwarto (+ kitchen alcove)
function buildMelaKuwarto(
  group: THREE.Group,
  disposables: Disposable[],
  m: {
    darkWood: THREE.Material;
    midWood: THREE.Material;
    darkWoodPBR: PBRMapSet;
    paintedMat: THREE.MeshStandardMaterial;
    doorwayZ0: number;
    doorwayZ1: number;
    doorwayH: number;
  }
) {
  const room = new THREE.Group();
  room.name = "kuwarto_dressing";

  const bedWood = new THREE.MeshStandardMaterial({
    map: m.darkWoodPBR.map,
    roughnessMap: m.darkWoodPBR.roughnessMap,
    normalMap: m.darkWoodPBR.normalMap,
    normalScale: new THREE.Vector2(0.8, 0.8),
    color: "#a8805a",
    roughness: 0.58,
    envMapIntensity: 0.7,
  });
  bedWood.shadowSide = THREE.DoubleSide;

  // --- Bed along the right wall: 1.0 m wide (x 0.85..1.85) x 2.0 m long (z -2.2..-0.2), mattress top y = 0.5
  const bed = new THREE.Group();
  bed.name = "bed";
  bed.position.set(1.35, 0, -1.2);
  const sheetSet = createFabricPBR("#b9cde4", "#9db5d3", 5, 5);
  const pillowSet = createFabricPBR("#e8ecf1", "#cfd6e0", 4, 4);
  const blanketSet = createFabricPBR("#7a5e74", "#574052", 5, 5);
  pushSet(disposables, sheetSet);
  pushSet(disposables, pillowSet);
  pushSet(disposables, blanketSet);
  const sheetMat = pbrMat(sheetSet, { roughness: 0.9, normalScale: 0.55, envMapIntensity: 0.35 });
  const pillowMat = pbrMat(pillowSet, { roughness: 0.92, normalScale: 0.5, envMapIntensity: 0.3 });
  const blanketMat = pbrMat(blanketSet, { roughness: 0.92, normalScale: 0.8, envMapIntensity: 0.3 });

  for (const sx of [-0.46, 0.46]) {
    for (const sz of [-0.96, 0.96]) {
      box(bed, 0.08, 0.3, 0.08, bedWood, sx, 0.15, sz);
    }
  }
  box(bed, 1.0, 0.14, 2.0, bedWood, 0, 0.3, 0); // side rails / frame box (y 0.23..0.37)
  const mattress = box(bed, 0.98, 0.15, 1.96, sheetMat, 0, BAHAY_BED_SEAT_Y - 0.075, 0); // top exactly at 0.5
  mattress.name = "mattress";
  // Headboard against the back wall end (z = -1.0 local -> world -2.2)
  box(bed, 1.04, 0.95, 0.06, bedWood, 0, 0.6, -1.0);
  box(bed, 1.1, 0.07, 0.1, bedWood, 0, 1.08, -1.0);
  box(bed, 1.04, 0.42, 0.05, bedWood, 0, 0.36, 1.0); // footboard
  // Pillow at the head, folded blanket at the foot
  const pillowGeo = new THREE.SphereGeometry(0.3, 18, 12);
  pillowGeo.scale(1.2, 0.36, 0.75);
  const pillow = new THREE.Mesh(pillowGeo, pillowMat);
  pillow.position.set(0.02, BAHAY_BED_SEAT_Y + 0.07, -0.72);
  pillow.rotation.y = THREE.MathUtils.degToRad(6);
  pillow.castShadow = true;
  pillow.receiveShadow = true;
  bed.add(pillow);
  box(bed, 0.86, 0.11, 0.46, blanketMat, 0.02, BAHAY_BED_SEAT_Y + 0.055, 0.66);
  const blanketRoll = cyl(bed, 0.06, 0.06, 0.86, blanketMat, 0.02, BAHAY_BED_SEAT_Y + 0.11, 0.45, 12);
  blanketRoll.rotation.z = Math.PI / 2;
  room.add(bed);

  // --- Kulambo mosquito net hung from a ceiling hook: translucent white box canopy, front tucked open
  const netMat = new THREE.MeshStandardMaterial({
    color: "#f4f6ff",
    roughness: 0.95,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const net = new THREE.Group();
  net.name = "kulambo";
  const nx0 = 0.82;
  const nx1 = 1.92;
  const nz0 = -2.28;
  const nz1 = -0.1;
  const nyTop = 1.98;
  const nyBot = 1.22;
  const nh = nyTop - nyBot;
  const mkNet = (w: number, h: number, x: number, y: number, z: number, rotY: number) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), netMat);
    p.position.set(x, y, z);
    p.rotation.y = rotY;
    p.renderOrder = 6;
    net.add(p);
    return p;
  };
  mkNet(nx1 - nx0, nz1 - nz0, (nx0 + nx1) / 2, nyTop, (nz0 + nz1) / 2, 0).rotation.x = -Math.PI / 2; // canopy top
  mkNet(nz1 - nz0, nh, nx1, nyBot + nh / 2, (nz0 + nz1) / 2, Math.PI / 2); // against right wall side
  mkNet(nx1 - nx0, nh, (nx0 + nx1) / 2, nyBot + nh / 2, nz0, 0); // head end
  mkNet(nx1 - nx0, nh, (nx0 + nx1) / 2, nyBot + nh / 2, nz1, 0); // foot end
  // Front panel: pulled back and gathered into a vertical roll at the head-end corner
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, nh + 0.3, 10), netMat);
  roll.position.set(nx0 + 0.02, nyBot + nh / 2 - 0.08, nz0 + 0.08);
  roll.renderOrder = 6;
  net.add(roll);
  // Gathered hem bundle along the bottom edges (the net is hoisted up for the night)
  const hemMat = new THREE.MeshStandardMaterial({ color: "#eef0f8", roughness: 0.95, transparent: true, opacity: 0.5, depthWrite: false });
  const hem1 = cyl(net, 0.05, 0.05, nz1 - nz0, hemMat, nx1, nyBot, (nz0 + nz1) / 2, 10, false);
  hem1.rotation.x = Math.PI / 2;
  const hem2 = cyl(net, 0.05, 0.05, nx1 - nx0, hemMat, (nx0 + nx1) / 2, nyBot, nz0, 10, false);
  hem2.rotation.z = Math.PI / 2;
  const hem3 = cyl(net, 0.05, 0.05, nx1 - nx0, hemMat, (nx0 + nx1) / 2, nyBot, nz1, 10, false);
  hem3.rotation.z = Math.PI / 2;
  // Strings from a ceiling hook to the 4 canopy corners
  const stringMat = new THREE.MeshStandardMaterial({ color: "#d9d4c4", roughness: 0.9 });
  const hook = new THREE.Vector3(1.37, CEIL_Y - 0.02, -1.19);
  for (const [cx, cz] of [
    [nx0, nz0],
    [nx1, nz0],
    [nx0, nz1],
    [nx1, nz1],
  ]) {
    const a = new THREE.Vector3(cx, nyTop, cz);
    const d = a.clone().sub(hook);
    const len = d.length();
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, len, 5), stringMat);
    s.position.copy(hook).add(d.multiplyScalar(0.5));
    s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    net.add(s);
  }
  cyl(net, 0.012, 0.012, 0.05, m.darkWood, hook.x, hook.y, hook.z, 8, false);
  room.add(net);

  // --- Small desk at (-1.9, 0, -1.9) against the back wall with a glowing cellphone, notebook, stool
  const deskWood = bedWood;
  const desk = new THREE.Group();
  desk.name = "desk";
  desk.position.set(-1.9, 0, -1.95);
  box(desk, 0.9, 0.035, 0.5, deskWood, 0, 0.74, 0);
  box(desk, 0.86, 0.1, 0.46, deskWood, 0, 0.67, 0);
  for (const sx of [-0.41, 0.41]) {
    for (const sz of [-0.21, 0.21]) {
      box(desk, 0.05, 0.72, 0.05, deskWood, sx, 0.36, sz);
    }
  }
  const phone = new THREE.Group();
  phone.name = "cellphone";
  phone.position.set(0.12, 0.762, 0.08);
  phone.rotation.y = THREE.MathUtils.degToRad(-22);
  box(phone, 0.072, 0.009, 0.148, new THREE.MeshStandardMaterial({ color: "#15161a", roughness: 0.35, metalness: 0.5 }), 0, 0, 0, false, false);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.064, 0.136),
    new THREE.MeshStandardMaterial({ color: "#dff4ff", emissive: "#bfe6ff", emissiveIntensity: 3, roughness: 0.2 })
  );
  screen.rotation.x = -Math.PI / 2;
  screen.position.y = 0.0052;
  screen.name = "phone_screen";
  phone.add(screen);
  const phoneLight = new THREE.PointLight("#bfe0ff", 0.9, 1.4, 2);
  phoneLight.name = "phone_light";
  phoneLight.position.set(0, 0.08, 0);
  phone.add(phoneLight);
  desk.add(phone);
  // Notebook + pen + a small bottle
  box(desk, 0.22, 0.02, 0.3, new THREE.MeshStandardMaterial({ color: "#8a2d3b", roughness: 0.7 }), -0.22, 0.768, 0.02, false, true);
  const pen = cyl(desk, 0.004, 0.004, 0.15, new THREE.MeshStandardMaterial({ color: "#2244aa", roughness: 0.4 }), -0.2, 0.782, 0.05, 6, false);
  pen.rotation.z = Math.PI / 2;
  pen.rotation.y = THREE.MathUtils.degToRad(30);
  cyl(desk, 0.03, 0.03, 0.17, new THREE.MeshStandardMaterial({ color: "#5aa0c8", roughness: 0.15, transparent: true, opacity: 0.7 }), 0.34, 0.842, -0.12, 12);
  // Wooden stool
  box(desk, 0.32, 0.03, 0.32, deskWood, 0.02, 0.45, 0.52);
  for (const sx of [-0.12, 0.12]) {
    for (const sz of [-0.12, 0.12]) {
      box(desk, 0.035, 0.44, 0.035, deskWood, 0.02 + sx, 0.22, 0.52 + sz);
    }
  }
  room.add(desk);

  // --- Round wall mirror above the desk
  const mirror = new THREE.Group();
  mirror.name = "mirror";
  mirror.position.set(-1.85, 1.62, BACK_Z + 0.03);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.025, 10, 40), m.darkWood);
  ring.castShadow = true;
  mirror.add(ring);
  const glass = new THREE.Mesh(
    new THREE.CircleGeometry(0.25, 40),
    new THREE.MeshStandardMaterial({ color: "#aab4c4", metalness: 1.0, roughness: 0.06, envMapIntensity: 2.0 })
  );
  glass.position.z = -0.005;
  mirror.add(glass);
  room.add(mirror);

  // Cool "moonlight in the yard" practical so a figure standing outside reads through the open window
  const yardMoon = new THREE.PointLight("#9fb6ff", 4, 7, 2);
  yardMoon.name = "yard_moonlight";
  yardMoon.position.set(-0.6, 2.6, -4.6);
  room.add(yardMoon);

  // --- Doorway in the left wall (no door): dark wood jambs + lintel + a tied-back curtain at the back jamb
  const dw = new THREE.Group();
  dw.name = "doorway";
  dw.position.set(-HALF_W, 0, 0);
  const jz0 = m.doorwayZ0;
  const jz1 = m.doorwayZ1;
  const jh = m.doorwayH;
  box(dw, 0.2, jh + 0.02, 0.09, m.darkWood, 0, (jh + 0.02) / 2, jz0 - 0.045);
  box(dw, 0.2, jh + 0.02, 0.09, m.darkWood, 0, (jh + 0.02) / 2, jz1 + 0.045);
  box(dw, 0.2, 0.1, jz1 - jz0 + 0.18, m.darkWood, 0, jh + 0.05, (jz0 + jz1) / 2);
  box(dw, 0.2, 0.025, jz1 - jz0, m.darkWood, 0, 0.012, (jz0 + jz1) / 2, false, true); // threshold
  const curtainMat = new THREE.MeshStandardMaterial({ color: "#45333a", roughness: 0.94, side: THREE.DoubleSide });
  const curtain = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, jh - 0.25, 10), curtainMat);
  curtain.scale.set(0.5, 1, 1);
  curtain.position.set(0.1, (jh - 0.25) / 2 + 0.1, jz0 + 0.12);
  curtain.castShadow = true;
  curtain.receiveShadow = true;
  dw.add(curtain);
  const crod = cyl(dw, 0.01, 0.01, jz1 - jz0 + 0.3, m.darkWood, 0.1, jh - 0.03, (jz0 + jz1) / 2, 8, false);
  crod.rotation.x = Math.PI / 2;
  room.add(dw);

  // --- Kitchen alcove beyond the doorway: x -4.4..-2.75, z -2.6..-0.6, ceiling 2.4
  const kitchen = new THREE.Group();
  kitchen.name = "kitchen";
  const kx0 = -4.4;
  const kx1 = -HALF_W;
  const kz0 = -2.6;
  const kz1 = -0.6;
  const kCeil = 2.4;
  const concrete = createWornConcretePBR("#6a6a63", 1, 1);
  const concreteDark = createWornConcretePBR("#55564f", 1, 1);
  pushSet(disposables, concrete);
  pushSet(disposables, concreteDark);
  const concMat = pbrMat(concrete, { roughness: 0.86, normalScale: 0.8, envMapIntensity: 0.3 });
  const concFloorMat = pbrMat(concreteDark, { roughness: 0.8, normalScale: 0.9, envMapIntensity: 0.4 });

  const kFloor = new THREE.Mesh(uvPlane(kx1 - kx0, kz1 - kz0, 0, 0, 1.5), concFloorMat);
  kFloor.rotation.x = -Math.PI / 2;
  kFloor.position.set((kx0 + kx1) / 2, 0.0, (kz0 + kz1) / 2);
  kFloor.receiveShadow = true;
  kitchen.add(kFloor);
  // Far wall (x = kx0, faces +x), back wall (z = kz0, faces +z), near wall (z = kz1, faces -z), ceiling
  const kFar = new THREE.Mesh(uvPlane(kz1 - kz0, kCeil, 0, 0, 1.5), concMat);
  kFar.rotation.y = Math.PI / 2;
  kFar.position.set(kx0, kCeil / 2, (kz0 + kz1) / 2);
  kFar.receiveShadow = true;
  kitchen.add(kFar);
  const kBack = new THREE.Mesh(uvPlane(kx1 - kx0, kCeil, 0, 0, 1.5), concMat);
  kBack.position.set((kx0 + kx1) / 2, kCeil / 2, kz0);
  kBack.receiveShadow = true;
  kitchen.add(kBack);
  const kNear = new THREE.Mesh(uvPlane(kx1 - kx0, kCeil, 0, 0, 1.5), concMat);
  kNear.rotation.y = Math.PI;
  kNear.position.set((kx0 + kx1) / 2, kCeil / 2, kz1);
  kNear.receiveShadow = true;
  kitchen.add(kNear);
  const kCeilMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(kx1 - kx0, kz1 - kz0),
    new THREE.MeshStandardMaterial({ color: "#3a3c38", roughness: 0.95 })
  );
  kCeilMesh.rotation.x = Math.PI / 2;
  kCeilMesh.position.set((kx0 + kx1) / 2, kCeil, (kz0 + kz1) / 2);
  kitchen.add(kCeilMesh);
  // Inner face of the shared wall (x = kx1) seen from inside the kitchen, split around the doorway
  const sharedMat = concMat;
  const addShared = (z0: number, z1: number, y0: number, y1: number) => {
    if (z1 - z0 < 0.01 || y1 - y0 < 0.01) return;
    const p = new THREE.Mesh(uvPlane(z1 - z0, y1 - y0, 0, y0, 1.5), sharedMat);
    p.rotation.y = -Math.PI / 2;
    p.position.set(kx1 - 0.001, (y0 + y1) / 2, (z0 + z1) / 2);
    p.receiveShadow = true;
    kitchen.add(p);
  };
  addShared(kz0, jz0, 0, kCeil);
  addShared(jz1, kz1, 0, kCeil);
  addShared(jz0, jz1, jh, kCeil);

  // Concrete sink counter along the far wall
  const counter = new THREE.Group();
  counter.position.set(kx0 + 0.3, 0, -1.9);
  box(counter, 0.6, 0.85, 1.2, concMat, 0, 0.425, 0);
  const steel = new THREE.MeshStandardMaterial({ color: "#9aa3ad", metalness: 0.9, roughness: 0.3, envMapIntensity: 1.2 });
  // Sink basin recess
  box(counter, 0.42, 0.02, 0.42, new THREE.MeshStandardMaterial({ color: "#2a2c2c", roughness: 0.4, metalness: 0.6 }), 0.02, 0.84, -0.3, false, true);
  box(counter, 0.42, 0.012, 0.03, steel, 0.02, 0.855, -0.1, false, false);
  box(counter, 0.42, 0.012, 0.03, steel, 0.02, 0.855, -0.5, false, false);
  const faucet = cyl(counter, 0.012, 0.012, 0.22, steel, -0.22, 0.96, -0.3, 8);
  faucet.name = "faucet";
  const spout = cyl(counter, 0.01, 0.01, 0.2, steel, -0.13, 1.06, -0.3, 8, false);
  spout.rotation.z = Math.PI / 2;
  // Two-burner stove with a pot
  const stove = new THREE.Group();
  stove.position.set(0.02, 0.85, 0.3);
  const enamel = new THREE.MeshStandardMaterial({ color: "#20242a", roughness: 0.35, metalness: 0.5 });
  box(stove, 0.5, 0.1, 0.34, enamel, 0, 0.05, 0);
  for (const bx of [-0.13, 0.13]) {
    const burner = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 8, 24), steel);
    burner.rotation.x = Math.PI / 2;
    burner.position.set(bx, 0.108, 0.02);
    stove.add(burner);
  }
  const knobMat = new THREE.MeshStandardMaterial({ color: "#cfd3d8", roughness: 0.4, metalness: 0.6 });
  for (const bx of [-0.13, 0.13]) {
    const k = cyl(stove, 0.02, 0.02, 0.02, knobMat, bx, 0.03, 0.18, 10, false);
    k.rotation.x = Math.PI / 2;
  }
  const potMat = new THREE.MeshStandardMaterial({ color: "#8c9196", metalness: 0.85, roughness: 0.4, envMapIntensity: 1.1 });
  const pot = cyl(stove, 0.12, 0.11, 0.16, potMat, 0.13, 0.2, 0.02, 20);
  pot.name = "pot";
  cyl(stove, 0.125, 0.125, 0.015, potMat, 0.13, 0.285, 0.02, 20, false);
  cyl(stove, 0.015, 0.015, 0.03, new THREE.MeshStandardMaterial({ color: "#222" }), 0.13, 0.305, 0.02, 8, false);
  const kettleHandle = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.008, 6, 16, Math.PI), potMat);
  kettleHandle.position.set(0.13, 0.24, -0.1);
  kettleHandle.rotation.y = Math.PI / 2;
  stove.add(kettleHandle);
  counter.add(stove);
  kitchen.add(counter);

  // Wall shelves with plates, glasses & a tin can
  const shelfMat = m.midWood;
  const plateMat = new THREE.MeshStandardMaterial({ color: "#eef0ea", roughness: 0.3, envMapIntensity: 0.8 });
  for (const sy of [1.45, 1.85]) {
    box(kitchen, 0.26, 0.03, 1.2, shelfMat, kx0 + 0.14, sy, -1.9);
    for (const bz of [-2.35, -1.95, -1.55]) {
      const br = box(kitchen, 0.2, 0.03, 0.04, m.darkWood, kx0 + 0.11, sy - 0.08, bz, false, true);
      br.rotation.z = THREE.MathUtils.degToRad(35);
    }
  }
  for (let i = 0; i < 5; i++) {
    const plate = cyl(kitchen, 0.11, 0.11, 0.01, plateMat, kx0 + 0.18, 1.57, -2.4 + i * 0.1, 24, false);
    plate.rotation.z = Math.PI / 2;
    plate.rotation.y = THREE.MathUtils.degToRad(90);
  }
  for (let i = 0; i < 3; i++) {
    cyl(kitchen, 0.035, 0.03, 0.11, new THREE.MeshStandardMaterial({ color: "#cfe3ea", roughness: 0.1, transparent: true, opacity: 0.6 }), kx0 + 0.14, 1.92, -1.75 + i * 0.1, 12, false);
  }
  cyl(kitchen, 0.05, 0.05, 0.14, new THREE.MeshStandardMaterial({ color: "#c43a2a", roughness: 0.5, metalness: 0.3 }), kx0 + 0.14, 1.94, -1.4, 14, false);
  cyl(kitchen, 0.05, 0.05, 0.14, new THREE.MeshStandardMaterial({ color: "#2d6ab0", roughness: 0.5, metalness: 0.3 }), kx0 + 0.14, 1.54, -1.45, 14, false);

  // Clay palayok pot and a blue plastic water container on the floor
  const clay = new THREE.MeshStandardMaterial({ color: "#6b3f2a", roughness: 0.85 });
  const palayok = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), clay);
  palayok.scale.set(1, 0.8, 1);
  palayok.position.set(kx0 + 0.3, 0.14, -0.95);
  palayok.castShadow = true;
  palayok.receiveShadow = true;
  kitchen.add(palayok);
  box(kitchen, 0.28, 0.42, 0.28, new THREE.MeshStandardMaterial({ color: "#2457a8", roughness: 0.3 }), kx0 + 0.95, 0.21, -2.4);
  // Rice sack leaning in the corner
  const sack = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.6, 12), new THREE.MeshStandardMaterial({ color: "#c9bd9c", roughness: 0.95 }));
  sack.position.set(kx0 + 0.32, 0.3, kz1 + 0.35);
  sack.rotation.z = THREE.MathUtils.degToRad(8);
  sack.castShadow = true;
  sack.receiveShadow = true;
  kitchen.add(sack);

  // Warm-greenish fluorescent tube practical + kitchen point light
  const tubeHousing = box(kitchen, 0.09, 0.04, 1.25, new THREE.MeshStandardMaterial({ color: "#d8d8d0", roughness: 0.6 }), -3.55, kCeil - 0.03, -1.6, false, false);
  tubeHousing.name = "fluorescent_housing";
  const tube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.016, 1.2, 10),
    new THREE.MeshStandardMaterial({ color: "#f2fff4", emissive: "#d2ffe0", emissiveIntensity: 3, roughness: 0.3 })
  );
  tube.rotation.x = Math.PI / 2;
  tube.position.set(-3.55, kCeil - 0.07, -1.6);
  tube.name = "fluorescent_tube";
  kitchen.add(tube);
  const kitchenLight = new THREE.PointLight("#d9ffe6", 5, 5, 2);
  kitchenLight.name = "kitchen_light";
  kitchenLight.position.set(-3.5, 2.15, -1.5);
  kitchen.add(kitchenLight);

  room.add(kitchen);
  group.add(room);
}
