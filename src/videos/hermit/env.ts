// "The Man Who Lived Alone in the Forest for 27 Years" — detailed PBR 3D worlds (ZERO world outlines).
// Variants: lake (night cabins), road (1986 golden dusk + car), camp (day boulder camp),
// snow (winter blue night camp + snowfall), trail (day hiking trail), kitchen (camp kitchen interior night),
// jail (county jail cell).
import * as THREE from "three";
import {
  createCinderBlockPBR,
  createConcreteFloorPBR,
  createPaintedWallPBR,
  createWoodPlankPBR,
  PBRMapSet,
} from "../../scenes/pbrTextures";
import { BuiltEnvironment } from "../../scenes/environments/GarageEnv";

export type HermitScene = "lake" | "road" | "camp" | "snow" | "trail" | "kitchen" | "jail";

export interface HermitEnv extends BuiltEnvironment {
  /** Per-frame hook (snowfall, blinking sensor LED, flicker). */
  tick: (frame: number) => void;
}

// ---------------------------------------------------------------- deterministic helpers
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
}

function heightNormal(hb: Float32Array, S: number, k: number, rep: number) {
  const [c, ctx] = canvas(S, S);
  const img = ctx.createImageData(S, S);
  const at = (x: number, y: number) => hb[((y + S) % S) * S + ((x + S) % S)];
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * k;
      const dy = (at(x, y - 1) - at(x, y + 1)) * k;
      const il = 1 / Math.hypot(dx, dy, 1);
      const i = (y * S + x) * 4;
      img.data[i] = (dx * il * 0.5 + 0.5) * 255;
      img.data[i + 1] = (dy * il * 0.5 + 0.5) * 255;
      img.data[i + 2] = (il * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  return tex(c, false, rep, rep);
}

function tex(c: HTMLCanvasElement, color: boolean, rx: number, ry: number) {
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  return t;
}

/** Generic speckle PBR (forest floor, snow, rock, needles). */
function speckPBR(
  seed: number,
  base: string,
  speck: string[],
  count: number,
  rep: number,
  normalK = 1.6,
  roughBase = 200
): PBRMapSet {
  const S = 512;
  const r = rng(seed);
  const [c, ctx] = canvas(S, S);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, S, S);
  const hb = new Float32Array(S * S);
  // large mottling
  for (let i = 0; i < 60; i++) {
    const x = r() * S,
      y = r() * S,
      rad = 20 + r() * 70;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    const dark = r() < 0.5;
    g.addColorStop(0, dark ? "rgba(0,0,0,0.10)" : "rgba(255,255,255,0.08)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < count; i++) {
    const x = r() * S,
      y = r() * S;
    const len = 2 + r() * 9;
    const a = r() * Math.PI;
    ctx.strokeStyle = speck[Math.floor(r() * speck.length)];
    ctx.lineWidth = 1 + r() * 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
    const hx = Math.floor(x) % S,
      hy = Math.floor(y) % S;
    hb[hy * S + hx] += 0.6 + r();
  }
  // blur height a little
  for (let pass = 0; pass < 2; pass++)
    for (let i = S; i < S * S - S; i++) hb[i] = (hb[i] * 2 + hb[i - 1] + hb[i + 1] + hb[i - S] + hb[i + S]) / 6;
  const [rc, rctx] = canvas(S, S);
  rctx.fillStyle = `rgb(${roughBase},${roughBase},${roughBase})`;
  rctx.fillRect(0, 0, S, S);
  return { map: tex(c, true, rep, rep), roughnessMap: tex(rc, false, rep, rep), normalMap: heightNormal(hb, S, normalK, rep) };
}

function pbrMat(set: PBRMapSet, extra: THREE.MeshStandardMaterialParameters = {}) {
  return new THREE.MeshStandardMaterial({
    map: set.map,
    roughnessMap: set.roughnessMap,
    normalMap: set.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 1,
    ...extra,
  });
}

function sky(top: string, mid: string, hor: string, sunDir?: THREE.Vector3, sunCol?: string): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTop: { value: new THREE.Color(top) },
      uMid: { value: new THREE.Color(mid) },
      uHor: { value: new THREE.Color(hor) },
      uSun: { value: (sunDir ?? new THREE.Vector3(0, -1, 0)).clone().normalize() },
      uSunCol: { value: new THREE.Color(sunCol ?? "#000000") },
    },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: `uniform vec3 uTop,uMid,uHor,uSun,uSunCol; varying vec3 vP;
      void main(){ float h=clamp(vP.y,0.0,1.0);
        vec3 c=mix(uHor,uMid,smoothstep(0.0,0.18,h)); c=mix(c,uTop,smoothstep(0.15,0.7,h));
        float s=max(dot(normalize(vP),uSun),0.0);
        c+=uSunCol*(pow(s,600.0)*6.0+pow(s,18.0)*0.35);
        gl_FragColor=vec4(c,1.0);}`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(140, 32, 20), mat);
  m.renderOrder = -100;
  return m;
}

// ---------------------------------------------------------------- props
function pineTree(r: () => number, needleMat: THREE.Material, barkMat: THREE.Material, snowMat?: THREE.Material) {
  const g = new THREE.Group();
  const h = 6 + r() * 7;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.24, h * 0.5, 8), barkMat);
  trunk.position.y = h * 0.25;
  trunk.castShadow = true;
  g.add(trunk);
  const tiers = 4 + Math.floor(r() * 2);
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    const rad = (1.0 - t * 0.72) * (1.1 + h * 0.09);
    const coneH = h * 0.36;
    const geo = new THREE.ConeGeometry(rad, coneH, 9, 1);
    // jitter rim vertices so silhouettes look organic
    const pos = geo.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      if (pos.getY(v) < 0) {
        pos.setX(v, pos.getX(v) * (0.85 + r() * 0.3));
        pos.setZ(v, pos.getZ(v) * (0.85 + r() * 0.3));
        pos.setY(v, pos.getY(v) - r() * 0.25);
      }
    }
    geo.computeVertexNormals();
    const cone = new THREE.Mesh(geo, needleMat);
    cone.position.y = h * 0.22 + t * h * 0.62 + coneH * 0.5;
    cone.rotation.y = r() * 6;
    cone.castShadow = true;
    cone.receiveShadow = true;
    g.add(cone);
    if (snowMat) {
      const cap = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.82, coneH * 0.42, 9, 1), snowMat);
      cap.position.y = cone.position.y + coneH * 0.22;
      cap.rotation.y = cone.rotation.y;
      g.add(cap);
    }
  }
  return g;
}

function boulder(r: () => number, mat: THREE.Material, size: number) {
  const geo = new THREE.IcosahedronGeometry(size, 3);
  const pos = geo.attributes.position;
  const ph = [r() * 6, r() * 6, r() * 6];
  for (let v = 0; v < pos.count; v++) {
    const x = pos.getX(v),
      y = pos.getY(v),
      z = pos.getZ(v);
    const n =
      1 +
      0.16 * Math.sin(x * 2.1 / size + ph[0]) * Math.cos(z * 1.7 / size + ph[1]) +
      0.08 * Math.sin(y * 4.3 / size + ph[2]);
    pos.setXYZ(v, x * n * 1.15, Math.max(y * n * 0.78, -size * 0.25), z * n);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function cabin(woodMat: THREE.Material, roofMat: THREE.Material, winMat: THREE.Material, trimMat: THREE.Material) {
  const g = new THREE.Group();
  const W = 4.2,
    D = 3.6,
    H = 2.6;
  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), woodMat);
  body.position.y = H / 2;
  body.castShadow = body.receiveShadow = true;
  g.add(body);
  // gable roof (triangular prism)
  const shape = new THREE.Shape();
  shape.moveTo(-W / 2 - 0.35, 0);
  shape.lineTo(0, 1.6);
  shape.lineTo(W / 2 + 0.35, 0);
  shape.lineTo(-W / 2 - 0.35, 0);
  const roofGeo = new THREE.ExtrudeGeometry(shape, { depth: D + 0.6, bevelEnabled: false });
  roofGeo.translate(0, 0, -(D + 0.6) / 2);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.y = H;
  roof.castShadow = roof.receiveShadow = true;
  g.add(roof);
  // windows + door on +z face
  for (const wx of [-1.25, 1.25]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.75), winMat);
    w.position.set(wx, 1.45, D / 2 + 0.012);
    g.add(w);
    for (const [sx, sy, sw, sh] of [
      [0, 0.42, 1.0, 0.09],
      [0, -0.42, 1.0, 0.09],
      [-0.47, 0, 0.09, 0.85],
      [0.47, 0, 0.09, 0.85],
      [0, 0, 0.05, 0.8],
    ]) {
      const t = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, 0.06), trimMat);
      t.position.set(wx + sx, 1.45 + sy, D / 2 + 0.03);
      g.add(t);
    }
  }
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.9, 0.06), trimMat);
  door.position.set(0, 0.95, D / 2 + 0.03);
  g.add(door);
  // porch deck + step
  const deck = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, 0.16, 1.3), woodMat);
  deck.position.set(0, 0.08, D / 2 + 0.65);
  deck.receiveShadow = deck.castShadow = true;
  g.add(deck);
  // chimney stub (stone)
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.6, 0.5), trimMat);
  chim.position.set(W * 0.28, H + 1.1, -0.4);
  chim.castShadow = true;
  g.add(chim);
  return g;
}

function car80s(paint: string) {
  const g = new THREE.Group();
  const paintMat = new THREE.MeshPhysicalMaterial({ color: paint, roughness: 0.38, metalness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25 });
  const chrome = new THREE.MeshStandardMaterial({ color: "#c9ced6", metalness: 0.9, roughness: 0.22 });
  const glass = new THREE.MeshPhysicalMaterial({ color: "#1c2632", roughness: 0.08, metalness: 0.2, transmission: 0, opacity: 0.92 });
  const tire = new THREE.MeshStandardMaterial({ color: "#16171a", roughness: 0.85 });
  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.62, 4.6), paintMat);
  lower.position.y = 0.62;
  lower.castShadow = lower.receiveShadow = true;
  g.add(lower);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.55, 2.3), paintMat);
  cab.position.set(0, 1.2, -0.25);
  cab.castShadow = true;
  g.add(cab);
  for (const [w, h, d, x, y, z] of [
    [1.5, 0.44, 0.04, 0, 1.2, 0.91],
    [1.5, 0.44, 0.04, 0, 1.2, -1.41],
    [0.04, 0.42, 2.1, 0.81, 1.2, -0.25],
    [0.04, 0.42, 2.1, -0.81, 1.2, -0.25],
  ] as const) {
    const gl = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glass);
    gl.position.set(x, y, z);
    g.add(gl);
  }
  for (const z of [2.31, -2.31]) {
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.16, 0.12), chrome);
    bumper.position.set(0, 0.42, z);
    g.add(bumper);
  }
  const headMat = new THREE.MeshStandardMaterial({ color: "#fff4d0", emissive: "#ffe9b0", emissiveIntensity: 0.4 });
  for (const x of [-0.6, 0.6]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.04), headMat);
    hl.position.set(x, 0.72, 2.31);
    g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.04), new THREE.MeshStandardMaterial({ color: "#a3161c", roughness: 0.3 }));
    tl.position.set(x, 0.74, -2.31);
    g.add(tl);
  }
  for (const [x, z] of [
    [0.86, 1.45],
    [-0.86, 1.45],
    [0.86, -1.45],
    [-0.86, -1.45],
  ]) {
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 18), tire);
    wh.rotation.z = Math.PI / 2;
    wh.position.set(x, 0.34, z);
    wh.castShadow = true;
    g.add(wh);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.26, 14), chrome);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(x, 0.34, z);
    g.add(hub);
  }
  return g;
}

function propaneTank(mat: THREE.Material, brass: THREE.Material) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.3, 6, 16), mat);
  body.position.y = 0.32;
  body.castShadow = body.receiveShadow = true;
  g.add(body);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.12, 14, 1, true), mat);
  collar.position.y = 0.64;
  g.add(collar);
  const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 8), brass);
  valve.position.y = 0.66;
  g.add(valve);
  return g;
}

function crate(mat: THREE.Material, w = 0.6, h = 0.45, d = 0.45) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.y = h / 2;
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** Hidden tarp camp tucked between boulders: blue tarp lean-to, propane tanks, bins, camp stove. */
function hermitCamp(r: () => number, mats: Record<string, THREE.Material>, winter: boolean) {
  const g = new THREE.Group();
  // A-frame blue tarp shelter (extruded prism) + ridge pole
  const shape = new THREE.Shape();
  shape.moveTo(-1.2, 0);
  shape.lineTo(0, 1.6);
  shape.lineTo(1.2, 0);
  shape.lineTo(1.12, 0);
  shape.lineTo(0, 1.5);
  shape.lineTo(-1.12, 0);
  shape.lineTo(-1.2, 0);
  const tent = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 2.6, bevelEnabled: false }), mats.tarp);
  tent.position.set(0, 0, -1.3);
  tent.castShadow = tent.receiveShadow = true;
  g.add(tent);
  const back = new THREE.Mesh(new THREE.ShapeGeometry(shape), mats.tarpDark);
  back.position.set(0, 0, -1.29);
  g.add(back);
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.4, 8), mats.bark);
  ridge.rotation.x = Math.PI / 2;
  ridge.position.set(0, 1.62, 0);
  ridge.castShadow = true;
  g.add(ridge);
  // propane tanks
  for (let i = 0; i < (winter ? 7 : 4); i++) {
    const t = propaneTank(mats.tank, mats.brass);
    t.position.set(1.7 + (i % 3) * 0.4, 0, -0.6 + Math.floor(i / 3) * 0.42);
    t.rotation.y = r() * 3;
    g.add(t);
  }
  // plastic storage bins / crates
  for (let i = 0; i < (winter ? 6 : 3); i++) {
    const c = crate(i % 2 ? mats.bin : mats.crateWood, 0.62, 0.42, 0.44);
    c.position.set(-1.8 - (i % 2) * 0.66, (Math.floor(i / 2) % 3) * 0.42, -0.5 + (i % 3) * 0.1);
    c.position.y += 0.21;
    c.rotation.y = (r() - 0.5) * 0.3;
    g.add(c);
  }
  // camp stove with blue propane flame (HDR emissive)
  const stove = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.32), mats.stove);
  stove.position.set(0.95, 0.42, 1.05);
  stove.castShadow = true;
  g.add(stove);
  const legT = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.35, 0.4), mats.crateWood);
  legT.position.set(0.95, 0.175, 1.05);
  legT.castShadow = legT.receiveShadow = true;
  g.add(legT);
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.07, 0.12, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.6, 1.5, 4.2), transparent: true, opacity: 0.9 })
  );
  flame.position.set(0.85, 0.55, 1.05);
  flame.name = "stove_flame";
  g.add(flame);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.14, 14), mats.steel);
  pot.position.set(0.85, 0.63, 1.05);
  pot.castShadow = true;
  g.add(pot);
  // tidy stack of paperbacks + a bucket
  const book = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.14), mats.book);
  book.position.set(-0.9, 0.09, 1.2);
  g.add(book);
  return g;
}

// ---------------------------------------------------------------- builders
export function buildHermitEnvironment(scene: HermitScene): HermitEnv {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const r = rng(
    { lake: 11, road: 22, camp: 33, snow: 33, trail: 55, kitchen: 66, jail: 77 }[scene]
  );
  const ticks: Array<(f: number) => void> = [];

  const isNight = scene === "lake" || scene === "snow";
  const winter = scene === "snow";

  const wood = createWoodPlankPBR("#7a5236", "#3f2717", 2, 2);
  const woodMat = pbrMat(wood);
  const darkWoodMat = pbrMat(createWoodPlankPBR("#4b3324", "#24170f", 1, 1));
  const mats: Record<string, THREE.Material> = {
    tarp: new THREE.MeshStandardMaterial({ color: winter ? "#3d6aa8" : "#3f78bf", roughness: 0.62, side: THREE.DoubleSide }),
    tarpDark: new THREE.MeshStandardMaterial({ color: "#21416d", roughness: 0.8, side: THREE.DoubleSide }),
    tank: new THREE.MeshStandardMaterial({ color: "#e9ebee", roughness: 0.35, metalness: 0.3 }),
    brass: new THREE.MeshStandardMaterial({ color: "#c49a42", metalness: 0.85, roughness: 0.3 }),
    bin: new THREE.MeshStandardMaterial({ color: "#5d6b4c", roughness: 0.55 }),
    crateWood: woodMat,
    stove: new THREE.MeshStandardMaterial({ color: "#3b6e3d", roughness: 0.45, metalness: 0.4 }),
    steel: new THREE.MeshStandardMaterial({ color: "#9aa3ad", metalness: 0.85, roughness: 0.3 }),
    book: new THREE.MeshStandardMaterial({ color: "#a8452f", roughness: 0.7 }),
  };

  let keyLightPos = new THREE.Vector3(6, 9, 5);

  if (scene === "kitchen" || scene === "jail") {
    buildInterior(scene, group, r, mats, ticks);
    keyLightPos = scene === "kitchen" ? new THREE.Vector3(1.0, 2.9, 0.6) : new THREE.Vector3(-2.2, 3.6, -2.4);
  } else {
    // ---------------- outdoor forest worlds
    const groundSet = winter
      ? speckPBR(5, "#e6edf5", ["#cfd9e6", "#ffffff", "#bfcadb"], 3000, 10, 0.9, 150)
      : scene === "road"
      ? speckPBR(6, "#6b5a3e", ["#3d2f1e", "#8a7350", "#57643a", "#a0825a"], 9000, 10, 1.8)
      : speckPBR(7, "#56603a", ["#6a6238", "#4a5530", "#76673f", "#5e6c3a"], 6000, 10, 1.4);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220, 60, 60), pbrMat(groundSet, { roughness: winter ? 0.8 : 1 }));
    const gp = ground.geometry.attributes.position;
    for (let v = 0; v < gp.count; v++) {
      const x = gp.getX(v),
        y = gp.getY(v);
      const d = Math.hypot(x, y);
      gp.setZ(v, d > 14 ? Math.sin(x * 0.11) * Math.cos(y * 0.09) * 1.2 * Math.min(1, (d - 14) / 20) : 0);
    }
    ground.geometry.computeVertexNormals();
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    group.add(ground);

    const needle = new THREE.MeshStandardMaterial({
      color: isNight ? "#2c4a3a" : scene === "road" ? "#3d5a2e" : "#3e6b3a",
      roughness: 0.92,
      flatShading: true,
    });
    const needle2 = new THREE.MeshStandardMaterial({ color: isNight ? "#24402f" : "#2f5a33", roughness: 0.92, flatShading: true });
    const bark = pbrMat(speckPBR(8, "#5a4030", ["#3a281c", "#6e5440"], 4000, 2));
    mats.bark = bark;
    const snowMat = winter ? new THREE.MeshStandardMaterial({ color: "#eef3fa", roughness: 0.7, flatShading: true }) : undefined;
    const rockMat = pbrMat(speckPBR(9, winter ? "#8d8f94" : "#8b8a80", ["#6d6c66", "#a3a196", "#5b6a46", "#77766c"], 9000, 2, 2.4, 225));

    // tree scatter, keeping a clearing around origin (plus a lake/road gap)
    const clearR = scene === "trail" ? 3.2 : 6.5;
    let placed = 0;
    for (let i = 0; i < 400 && placed < 150; i++) {
      const x = (r() - 0.5) * 110,
        z = (r() - 0.5) * 110;
      if (Math.hypot(x, z) < clearR) continue;
      if (z > 0 && z < 18 && Math.abs(x) < 7) continue; // sight-line corridor: never between a camera and the action
      if (scene === "lake" && z < -3) continue; // lake region
      if (scene === "road" && Math.abs(x) < 3.2) continue; // dirt road
      if (scene === "trail" && Math.abs(x - Math.sin(z * 0.15) * 1.2) < 1.6) continue; // trail
      const t = pineTree(r, r() < 0.5 ? needle : needle2, bark, snowMat);
      t.position.set(x, 0, z);
      t.scale.setScalar(0.8 + r() * 0.5);
      group.add(t);
      placed++;
    }
    // ferns / shrubs
    if (!winter) {
      const fernMat = new THREE.MeshStandardMaterial({ color: isNight ? "#2c4a2e" : "#57803b", roughness: 0.9, flatShading: true });
      for (let i = 0; i < 70; i++) {
        const x = (r() - 0.5) * 40,
          z = (r() - 0.5) * 40;
        if (Math.hypot(x, z) < 2.2) continue;
        if (scene === "lake" && z < -2.5) continue;
        if (scene === "road" && Math.abs(x) < 3) continue;
        if (scene === "trail" && Math.abs(x - Math.sin(z * 0.15) * 1.2) < 1.2) continue;
        const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35 + r() * 0.35, 1), fernMat);
        b.scale.y = 0.55;
        b.position.set(x, 0.12, z);
        b.castShadow = b.receiveShadow = true;
        group.add(b);
      }
    }

    if (scene === "camp" || scene === "snow") {
      // the hiding place: a ring of glacial erratic boulders
      for (const [x, z, s] of [
        [-3.4, -1.8, 1.8],
        [3.3, -2.4, 2.1],
        [-1.0, -3.9, 2.3],
        [1.9, -4.4, 1.6],
        [-4.6, 1.4, 1.3],
        [4.4, 1.0, 1.4],
        [-6.2, -4.2, 2.6],
        [6.6, -3.0, 2.4],
      ] as const) {
        const b = boulder(r, rockMat, s);
        b.position.set(x, s * 0.35, z);
        b.rotation.y = r() * 6;
        group.add(b);
        if (snowMat) {
          const cap = new THREE.Mesh(new THREE.SphereGeometry(s * 0.95, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.32), snowMat);
          cap.position.set(x, s * 0.35 + s * 0.42, z);
          cap.scale.set(1.12, 0.6, 1.0);
          group.add(cap);
        }
      }
      const camp = hermitCamp(r, mats, winter);
      camp.position.set(0, 0, -1.2);
      group.add(camp);
      const flame = camp.getObjectByName("stove_flame") as THREE.Mesh;
      ticks.push((f) => {
        flame.scale.set(1 + Math.sin(f * 1.7) * 0.08, 1 + Math.sin(f * 2.3) * 0.18, 1);
      });
      if (winter) {
        // snow drifts over the stockpile + snowfall
        const flakes = 900;
        const geo = new THREE.BufferGeometry();
        const base = new Float32Array(flakes * 3);
        for (let i = 0; i < flakes; i++) {
          base[i * 3] = (r() - 0.5) * 18;
          base[i * 3 + 1] = r() * 9;
          base[i * 3 + 2] = (r() - 0.5) * 18 + 2;
        }
        const live = new Float32Array(base);
        geo.setAttribute("position", new THREE.BufferAttribute(live, 3));
        const pts = new THREE.Points(
          geo,
          new THREE.PointsMaterial({ color: "#f4f8ff", size: 0.045, sizeAttenuation: true, transparent: true, opacity: 0.9, depthWrite: false })
        );
        group.add(pts);
        disposables.push(geo);
        ticks.push((f) => {
          for (let i = 0; i < flakes; i++) {
            const y0 = base[i * 3 + 1] - f * 0.012 * (0.7 + (i % 5) * 0.12);
            live[i * 3 + 1] = ((y0 % 9) + 9) % 9;
            live[i * 3] = base[i * 3] + Math.sin(f * 0.04 + i) * 0.15;
          }
          geo.attributes.position.needsUpdate = true;
        });
      }
    }

    if (scene === "trail") {
      // winding dirt hiking trail ribbon (x = sin(z * 0.15) * 1.2)
      const segs = 120,
        z0 = -60,
        z1 = 20,
        half = 0.6;
      const pos: number[] = [];
      const uv: number[] = [];
      const idx: number[] = [];
      for (let i = 0; i <= segs; i++) {
        const z = z0 + ((z1 - z0) * i) / segs;
        const x = Math.sin(z * 0.15) * 1.2;
        pos.push(x - half, 0.02, z, x + half, 0.02, z);
        uv.push(0, i * 0.25, 1, i * 0.25);
        if (i < segs) {
          const k = i * 2;
          idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
        }
      }
      const tg = new THREE.BufferGeometry();
      tg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      tg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      tg.setIndex(idx);
      tg.computeVertexNormals();
      const tset = speckPBR(15, "#8a7354", ["#6b5a40", "#a08b68", "#5a4a36"], 6000, 1, 1.8);
      const trailMesh = new THREE.Mesh(tg, pbrMat(tset));
      trailMesh.receiveShadow = true;
      group.add(trailMesh);
      // edge stones
      for (let i = 0; i < 40; i++) {
        const z = -30 + i * 1.3 + r() * 0.5;
        const side = i % 2 ? 1 : -1;
        const st = boulder(r, rockMat, 0.12 + r() * 0.12);
        st.position.set(Math.sin(z * 0.15) * 1.2 + side * (0.7 + r() * 0.2), 0.03, z);
        group.add(st);
      }
    }

    if (scene === "lake") {
      // lake + row of summer cabins along the shore, warm windows glowing (HDR)
      const water = new THREE.Mesh(
        new THREE.PlaneGeometry(200, 120),
        new THREE.MeshStandardMaterial({ color: "#10223a", roughness: 0.06, metalness: 0.6, envMapIntensity: 1.4 })
      );
      water.rotation.x = -Math.PI / 2;
      water.position.set(0, 0.02, -64);
      group.add(water);
      const shore = new THREE.Mesh(new THREE.PlaneGeometry(200, 2.5), pbrMat(speckPBR(12, "#6f6656", ["#4e473b", "#8a8170"], 5000, 20)));
      shore.rotation.x = -Math.PI / 2;
      shore.position.set(0, 0.025, -3.6);
      shore.receiveShadow = true;
      group.add(shore);
      const winMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.6, 0.62) });
      const roofMat = pbrMat(speckPBR(13, "#3d3f45", ["#2b2c30", "#55575c"], 4000, 3, 1.2));
      const trim = new THREE.MeshStandardMaterial({ color: "#e8dfcc", roughness: 0.7 });
      for (const [x, z, ry] of [
        [-4.5, -1.2, 0.25],
        [4.8, -1.6, -0.3],
        [13, -1.0, -0.15],
        [-13.5, -0.8, 0.2],
      ] as const) {
        const c = cabin(woodMat, roofMat, winMat, trim);
        c.position.set(x, 0, z);
        c.rotation.y = ry; // porches face the forest path (+z); lake glints behind
        group.add(c);
        const pl = new THREE.PointLight("#ffb46a", 16, 12, 1.6);
        pl.position.set(x, 1.6, z + 2.6);
        group.add(pl);
      }
      // dock
      const dock = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 6), woodMat);
      dock.position.set(1.0, 0.25, -7);
      dock.castShadow = dock.receiveShadow = true;
      group.add(dock);
      // moon
      const moon = new THREE.Mesh(new THREE.SphereGeometry(3.2, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.3, 2.5), fog: false }));
      moon.position.set(-30, 34, -110);
      group.add(moon);
    }

    if (scene === "road") {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 200), pbrMat(speckPBR(14, "#8a7656", ["#6b5a40", "#a08b68", "#544632"], 8000, 1, 2)));
      (road.material as THREE.MeshStandardMaterial).map!.repeat.set(1, 30);
      road.rotation.x = -Math.PI / 2;
      road.position.y = 0.015;
      road.receiveShadow = true;
      group.add(road);
      const car = car80s("#7b2f26");
      car.position.set(0.4, 0, 0.2);
      car.rotation.y = 0.12;
      group.add(car);
      // open driver door (left)
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 1.05), new THREE.MeshPhysicalMaterial({ color: "#7b2f26", roughness: 0.4, metalness: 0.35 }));
      door.position.set(-0.75, 0.85, 0.95);
      door.rotation.y = -0.9;
      door.castShadow = true;
      group.add(door);
    }
  }

  // ---------------- lighting & sky per scene
  const addSun = (col: string, inten: number, pos: THREE.Vector3, ext = 9) => {
    const sun = new THREE.DirectionalLight(col, inten);
    sun.position.copy(pos);
    sun.target.position.set(0, 0, 0);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 0.5;
    sun.shadow.camera.far = 60;
    sun.shadow.camera.left = -ext;
    sun.shadow.camera.right = ext;
    sun.shadow.camera.top = ext;
    sun.shadow.camera.bottom = -ext;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    sun.shadow.radius = 3;
    group.add(sun, sun.target);
    keyLightPos = pos.clone();
  };

  if (scene === "lake") {
    group.add(sky("#071022", "#13284a", "#2c4466", new THREE.Vector3(-0.26, 0.3, -0.92), "#8fa8d0"));
    addSun("#9db8ff", 2.2, new THREE.Vector3(-6, 9, -10), 12);
    group.add(new THREE.HemisphereLight("#4a6aa0", "#2a2c22", 1.7));
  } else if (scene === "road") {
    const sd = new THREE.Vector3(-0.2, 0.12, -1);
    group.add(sky("#6d8fc8", "#f0a76c", "#ffd08a", sd, "#ffcf9e"));
    addSun("#ffb36b", 3.4, new THREE.Vector3(-3, 3.2, -14), 10);
    group.add(new THREE.HemisphereLight("#9ab0e0", "#6a5038", 1.7));
  } else if (scene === "camp" || scene === "trail") {
    group.add(sky("#3e7fd2", "#7fb0e4", "#b8d0ec", new THREE.Vector3(0.5, 0.75, 0.4), "#fff2d8"));
    addSun("#fff0d6", 3.0, new THREE.Vector3(7, 11, 6), 10);
    group.add(new THREE.HemisphereLight("#a8c8ee", "#4a4a30", 1.15));
  } else if (scene === "snow") {
    group.add(sky("#0b1530", "#22365e", "#4d6488", undefined, undefined));
    addSun("#b8ccff", 1.7, new THREE.Vector3(-5, 10, 6), 10);
    group.add(new THREE.HemisphereLight("#5878b0", "#3a4258", 1.2));
    const lamp = new THREE.PointLight("#ffb060", 5, 7, 1.6);
    lamp.position.set(0.9, 1.3, 0.2);
    group.add(lamp);
  }

  group.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      disposables.push(m.geometry);
      const mm = m.material as THREE.Material | THREE.Material[];
      if (Array.isArray(mm)) mm.forEach((x) => disposables.push(x));
      else disposables.push(mm);
    }
  });

  return {
    group,
    keyLightPos,
    tick: (f) => ticks.forEach((t) => t(f)),
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

function buildInterior(
  scene: "kitchen" | "jail",
  group: THREE.Group,
  r: () => number,
  mats: Record<string, THREE.Material>,
  ticks: Array<(f: number) => void>
) {
  if (scene === "kitchen") {
    // Camp kitchen: 8 x 6 m, plank floor, painted walls, steel prep tables, shelves of cans, fridge, window with moonlight.
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), pbrMat(createWoodPlankPBR("#8a6a48", "#4a3420", 4, 3)));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);
    const wallMat = pbrMat(createPaintedWallPBR("#b9c3a6", 3, 2));
    const mk = (w: number, h: number, x: number, y: number, z: number, ry: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat);
      m.position.set(x, y, z);
      m.rotation.y = ry;
      m.receiveShadow = true;
      group.add(m);
    };
    mk(8, 3, 0, 1.5, -3, 0);
    mk(6, 3, -4, 1.5, 0, Math.PI / 2);
    mk(6, 3, 4, 1.5, 0, -Math.PI / 2);
    mk(8, 3, 0, 1.5, 3, Math.PI);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), new THREE.MeshStandardMaterial({ color: "#d9d4c4", roughness: 0.9 }));
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = 3;
    group.add(ceil);
    // wainscot
    const wain = new THREE.Mesh(new THREE.BoxGeometry(8, 1.0, 0.05), pbrMat(createWoodPlankPBR("#6e4c32", "#3a2516", 4, 1)));
    wain.position.set(0, 0.5, -2.97);
    group.add(wain);
    // counters along back wall
    const steel = mats.steel;
    for (let i = 0; i < 3; i++) {
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.7), steel);
      top.position.set(-2.4 + i * 1.7, 0.92, -2.55);
      top.castShadow = top.receiveShadow = true;
      group.add(top);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.88, 0.66), new THREE.MeshStandardMaterial({ color: "#7c8a6c", roughness: 0.6 }));
      cab.position.set(-2.4 + i * 1.7, 0.45, -2.55);
      cab.castShadow = cab.receiveShadow = true;
      group.add(cab);
    }
    // shelves of cans/jars
    const canCols = ["#c8352c", "#e0b23c", "#3b78b4", "#3f8a4a", "#e9e4d6"];
    for (let s = 0; s < 3; s++) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 0.35), mats.crateWood);
      shelf.position.set(-1.6, 1.55 + s * 0.42, -2.8);
      shelf.castShadow = shelf.receiveShadow = true;
      group.add(shelf);
      for (let k = 0; k < 13; k++) {
        const can = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.055, 0.15, 12),
          new THREE.MeshStandardMaterial({ color: canCols[Math.floor(r() * canCols.length)], roughness: 0.4, metalness: 0.3 })
        );
        can.position.set(-3.0 + k * 0.22 + r() * 0.03, 1.65 + s * 0.42, -2.78);
        can.castShadow = true;
        group.add(can);
      }
    }
    // fridge
    const fridge = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.9, 0.75), new THREE.MeshStandardMaterial({ color: "#e6e8ea", roughness: 0.3, metalness: 0.2 }));
    fridge.position.set(2.9, 0.95, -2.5);
    fridge.castShadow = fridge.receiveShadow = true;
    group.add(fridge);
    // window with moonlight on the right wall
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.0), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 0.55, 1.1) }));
    win.position.set(3.98, 1.8, 0.4);
    win.rotation.y = -Math.PI / 2;
    group.add(win);
    const moonBeam = new THREE.SpotLight("#7f9cff", 30, 12, 0.5, 0.6, 1.4);
    moonBeam.position.set(4.8, 2.6, 0.4);
    moonBeam.target.position.set(0.5, 0, 0.6);
    moonBeam.castShadow = true;
    moonBeam.shadow.mapSize.set(1024, 1024);
    group.add(moonBeam, moonBeam.target);
    // center prep table
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.06, 0.9), steel);
    tableTop.position.set(-0.6, 0.9, 0.2);
    tableTop.castShadow = tableTop.receiveShadow = true;
    group.add(tableTop);
    for (const [x, z] of [
      [-1.4, -0.15],
      [0.2, -0.15],
      [-1.4, 0.55],
      [0.2, 0.55],
    ]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 8), steel);
      leg.position.set(x, 0.45, z);
      leg.castShadow = true;
      group.add(leg);
    }
    // the motion sensor: white housing with a red LED, on the back wall corner (HDR LED blinks)
    const sensor = new THREE.Group();
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.1), new THREE.MeshStandardMaterial({ color: "#f2f2ee", roughness: 0.35 }));
    sensor.add(housing);
    const lens = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: "#e8e4dc", roughness: 0.15 })
    );
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, -0.02, 0.05);
    sensor.add(lens);
    const ledMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.02, 0.02) });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), ledMat);
    led.position.set(0.05, 0.07, 0.052);
    sensor.add(led);
    sensor.position.set(1.4, 2.35, -2.93);
    sensor.rotation.x = -0.35;
    sensor.name = "motion_sensor";
    group.add(sensor);
    const alarmLight = new THREE.PointLight("#ff2a1a", 0, 6, 1.5);
    alarmLight.position.set(1.4, 2.2, -2.6);
    group.add(alarmLight);
    // lighting: dim night ambience + a single warm work bulb
    group.add(new THREE.HemisphereLight("#4a5c8a", "#2a2218", 0.8));
    const bulb = new THREE.PointLight("#ffc98a", 9, 9, 1.4);
    bulb.position.set(-0.6, 2.75, 0.4);
    bulb.castShadow = true;
    bulb.shadow.mapSize.set(1024, 1024);
    bulb.shadow.bias = -0.002;
    group.add(bulb);
    const bulbMesh = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3.2, 2) }));
    bulbMesh.position.copy(bulb.position);
    group.add(bulbMesh);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.25, 6), new THREE.MeshStandardMaterial({ color: "#222" }));
    cord.position.set(-0.6, 2.88, 0.4);
    group.add(cord);
    ticks.push((f) => {
      // sensors trip at frame 1004 ("They go off"): LED + red pulsing alarm light
      const tripped = f >= 1004;
      const on = tripped ? Math.floor(f / 4) % 2 === 0 : Math.floor(f / 30) % 2 === 0 && f % 30 < 4;
      ledMat.color.setRGB(on ? 6 : 0.25, on ? 0.4 : 0.02, on ? 0.3 : 0.02);
      alarmLight.intensity = tripped ? (on ? 7 : 2) : 0;
    });
  } else {
    // Jail cell: cinder block walls, steel bunk, barred front, high window with a hard daylight beam.
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), pbrMat(createConcreteFloorPBR(2, 2)));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);
    const block = pbrMat(createCinderBlockPBR("#9aa1a6", 3, 2));
    const mk = (w: number, h: number, x: number, y: number, z: number, ry: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), block);
      m.position.set(x, y, z);
      m.rotation.y = ry;
      m.receiveShadow = true;
      group.add(m);
    };
    mk(4, 3.2, 0, 1.6, -1.8, 0);
    mk(3.6, 3.2, -2, 1.6, 0, Math.PI / 2);
    mk(3.6, 3.2, 2, 1.6, 0, -Math.PI / 2);
    // bars along the front (z = 1.8): the camera shoots through them sometimes
    const barMat = new THREE.MeshStandardMaterial({ color: "#3d434b", metalness: 0.8, roughness: 0.35 });
    for (let i = 0; i < 15; i++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 3.2, 10), barMat);
      bar.position.set(-1.9 + i * 0.27, 1.6, 1.8);
      bar.castShadow = true;
      group.add(bar);
    }
    for (const y of [0.15, 2.2, 3.1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(4, 0.06, 0.06), barMat);
      rail.position.set(0, y, 1.8);
      group.add(rail);
    }
    // bunk
    const bunk = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.08, 0.8), barMat);
    bunk.position.set(-0.6, 0.5, -1.35);
    bunk.castShadow = bunk.receiveShadow = true;
    group.add(bunk);
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 0.72), new THREE.MeshStandardMaterial({ color: "#c7b48c", roughness: 0.95 }));
    mattress.position.set(-0.6, 0.6, -1.35);
    mattress.castShadow = mattress.receiveShadow = true;
    group.add(mattress);
    // high window
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.4, 2.2) }));
    win.position.set(0.7, 2.7, -1.79);
    group.add(win);
    const beam = new THREE.SpotLight("#fff1d6", 60, 10, 0.35, 0.4, 1.2);
    beam.position.set(0.9, 3.4, -2.6);
    beam.target.position.set(-0.2, 0, 0.6);
    beam.castShadow = true;
    beam.shadow.mapSize.set(1024, 1024);
    group.add(beam, beam.target);
    group.add(new THREE.HemisphereLight("#9fb3c8", "#4a4640", 1.0));
    const bounce = new THREE.PointLight("#c8d4e8", 3, 8, 1.5);
    bounce.position.set(0, 2.4, 2.6);
    group.add(bounce);
  }
}
