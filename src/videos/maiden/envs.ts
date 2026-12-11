// Detailed PBR 3D worlds for "Her Most Famous Customer" (the Edinburgh Maiden short).
// ZERO outlines on any 3D surface: PBR albedo/roughness/normal maps, shadow-casting sun/moon key,
// hemisphere fill, warm practical point lights. Characters are 2D cards added by MaidenShort.tsx.
import * as THREE from "three";
import { createFabricPBR, createWoodPlankPBR } from "../../scenes/pbrTextures";
import { ashlarPBR, cobblePBR, flagstonePBR, grassPBR, ledgerPageTexture, slatePBR } from "./textures";

export type SceneId = "mile" | "halifax" | "court" | "kirk";

export interface MaidenEnv {
  group: THREE.Group;
  /** World position of the key light (used by the 2D card shadow proxies). */
  keyLightPos: THREE.Vector3;
  /** Per-frame animation (blade drops, explosion, fire flicker, hammer drop, shadow follow). */
  update: (frame: number, shotId: number, focus: THREE.Vector3) => void;
  background: THREE.Color;
  fog: THREE.Fog;
  envPreset: "day" | "night" | "interior";
}

// ---------------------------------------------------------------- helpers
type Mat = THREE.Material;
const S = (c: string, rough = 0.85, metal = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal });
function pbrMat(set: { map: THREE.Texture; roughnessMap: THREE.Texture; normalMap: THREE.Texture }, tint = "#ffffff", ns = 0.9) {
  return new THREE.MeshStandardMaterial({
    color: tint,
    map: set.map,
    roughnessMap: set.roughnessMap,
    normalMap: set.normalMap,
    normalScale: new THREE.Vector2(ns, ns),
    roughness: 1,
    metalness: 0,
  });
}
function box(parent: THREE.Object3D, w: number, h: number, d: number, m: Mat, x: number, y: number, z: number, ry = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  mesh.rotation.y = ry;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function cyl(parent: THREE.Object3D, rt: number, rb: number, h: number, m: Mat, x: number, y: number, z: number, seg = 16) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
/** Box with UVs scaled to world size so tiled PBR textures keep a constant texel density. */
function worldUVBox(w: number, h: number, d: number, scale = 0.25) {
  const g = new THREE.BoxGeometry(w, h, d);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const nor = g.attributes.normal as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i));
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (nx > 0.5) uv.setXY(i, z * scale, y * scale);
    else if (ny > 0.5) uv.setXY(i, x * scale, z * scale);
    else uv.setXY(i, x * scale, y * scale);
  }
  return g;
}
function gableRoof(w: number, d: number, rise: number, m: Mat) {
  // Triangular prism running along z (ridge along z), centred at origin, base at y=0
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2 - 0.25, 0);
  shape.lineTo(0, rise);
  shape.lineTo(w / 2 + 0.25, 0);
  shape.lineTo(-w / 2 - 0.25, 0);
  const g = new THREE.ExtrudeGeometry(shape, { depth: d + 0.4, bevelEnabled: false });
  g.translate(0, 0, -(d + 0.4) / 2);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.5, uv.getY(i) * 0.5);
  const mesh = new THREE.Mesh(g, m);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function skyDome(top: string, mid: string, horizon: string, radius = 140, stars = false) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTop: { value: new THREE.Color(top) },
      uMid: { value: new THREE.Color(mid) },
      uHor: { value: new THREE.Color(horizon) },
      uStars: { value: stars ? 1 : 0 },
      uDim: { value: 1 },
    },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
    fragmentShader: `
      uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHor; uniform float uStars; uniform float uDim; varying vec3 vP;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      void main(){
        float h = clamp(vP.y, -0.2, 1.0);
        vec3 c = mix(uHor, uMid, smoothstep(0.0, 0.22, h));
        c = mix(c, uTop, smoothstep(0.2, 0.8, h));
        if (uStars > 0.5) {
          vec2 g = floor(vec2(atan(vP.z, vP.x) * 180.0, h * 260.0));
          float s = step(0.996, h21(g)) * smoothstep(0.08, 0.3, h);
          c += vec3(s) * 1.6;
        }
        gl_FragColor = vec4(c * uDim, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 20), mat);
  mesh.renderOrder = -100;
  return { mesh, mat };
}

function makeSun(color: string, intensity: number, offset: THREE.Vector3, ext = 12) {
  const sun = new THREE.DirectionalLight(color, intensity);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 80;
  sun.shadow.camera.left = -ext;
  sun.shadow.camera.right = ext;
  sun.shadow.camera.top = ext;
  sun.shadow.camera.bottom = -ext;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 2.5;
  const follow = (focus: THREE.Vector3, keyOut: THREE.Vector3) => {
    sun.target.position.copy(focus);
    sun.position.copy(focus).add(offset);
    sun.target.updateMatrixWorld();
    keyOut.copy(sun.position);
  };
  return { sun, follow };
}

// ---------------------------------------------------------------- shared props
/** The Maiden / gibbet: two oak uprights, top beam, iron blade with a lead weight, rope and neck block. */
export function buildBladeFrame(height = 3.0, width = 0.84) {
  const g = new THREE.Group();
  const oak = pbrMat(createWoodPlankPBR("#7a5636", "#3f2a18", 0.6, 2), "#e8d8c4");
  const darkOak = pbrMat(createWoodPlankPBR("#5b3f27", "#2c1c10", 0.6, 2), "#d8c8b4");
  const iron = new THREE.MeshStandardMaterial({ color: "#5d6068", roughness: 0.38, metalness: 0.8, envMapIntensity: 1.3 });
  const steel = new THREE.MeshStandardMaterial({ color: "#c9ced6", roughness: 0.18, metalness: 1.0, envMapIntensity: 1.6 });
  const lead = new THREE.MeshStandardMaterial({ color: "#a4a9b2", roughness: 0.38, metalness: 0.55, envMapIntensity: 1.4 });
  const rope = new THREE.MeshStandardMaterial({ color: "#b49a6a", roughness: 0.95 });
  const ux = width / 2 + 0.08;
  for (const sx of [-ux, ux]) {
    const up = new THREE.Mesh(new THREE.BoxGeometry(0.16, height, 0.18), oak);
    up.position.set(sx, height / 2, 0);
    up.castShadow = up.receiveShadow = true;
    g.add(up);
    // groove strip (darker inner face where the blade runs)
    box(g, 0.03, height - 0.3, 0.06, darkOak, sx - Math.sign(sx) * 0.085, height / 2, 0);
    // back raking brace
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.11, height * 0.62, 0.11), darkOak);
    br.position.set(sx, height * 0.28, -0.5);
    br.rotation.x = 0.55;
    br.castShadow = br.receiveShadow = true;
    g.add(br);
  }
  box(g, width + 0.5, 0.2, 0.26, oak, 0, height + 0.08, 0);
  // pulley block on top
  const pul = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 18), iron);
  pul.rotation.x = Math.PI / 2;
  pul.position.set(0, height + 0.3, 0);
  pul.castShadow = true;
  g.add(pul);
  box(g, 0.05, 0.22, 0.12, iron, -0.07, height + 0.22, 0);
  box(g, 0.05, 0.22, 0.12, iron, 0.07, height + 0.22, 0);
  // neck block (lower beam with notch)
  box(g, width * 0.36, 0.3, 0.32, darkOak, -width * 0.32, 0.15, 0);
  box(g, width * 0.36, 0.3, 0.32, darkOak, width * 0.32, 0.15, 0);
  box(g, width + 0.5, 0.12, 0.4, oak, 0, 0.06, 0);
  // blade assembly
  const blade = new THREE.Group();
  const leadW = width - 0.02;
  box(blade, leadW, 0.38, 0.16, lead, 0, 0.42, 0);
  box(blade, leadW + 0.04, 0.04, 0.18, iron, 0, 0.62, 0);
  box(blade, leadW + 0.04, 0.04, 0.18, iron, 0, 0.22, 0);
  box(blade, leadW, 0.18, 0.04, iron, 0, 0.11, 0);
  const edge = box(blade, leadW, 0.07, 0.022, steel, 0, -0.01, 0);
  edge.castShadow = true;
  // rivets
  for (const rx of [-0.3, -0.1, 0.1, 0.3]) {
    const rv = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), iron);
    rv.position.set(rx * (width / 0.84), 0.42, 0.085);
    blade.add(rv);
  }
  g.add(blade);
  // rope from blade top over pulley down to a peg
  const ropeA = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 6), rope);
  const ropeB = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 6), rope);
  g.add(ropeA, ropeB);
  const peg = box(g, 0.05, 0.05, 0.2, iron, ux + 0.1, height * 0.45, 0.05);
  peg.castShadow = false;
  const top = height + 0.3;
  const restY = 0.3; // blade bottom when dropped
  const upY = height - 0.95;
  const setBlade = (t: number) => {
    // t: 1 = raised, 0 = dropped
    const y = restY + (upY - restY) * t;
    blade.position.y = y;
    const bladeTop = y + 0.64;
    const lenA = Math.max(0.05, top - bladeTop);
    ropeA.scale.y = lenA;
    ropeA.position.set(0, bladeTop + lenA / 2, 0.02);
    // rope B from pulley edge down to the peg
    const px = ux + 0.1, py = height * 0.45;
    const dx = px - 0.11, dy = top - py;
    const len = Math.hypot(dx, dy);
    ropeB.scale.y = len;
    ropeB.position.set((0.11 + px) / 2, (top + py) / 2, 0.02);
    ropeB.rotation.z = Math.atan2(dx, dy);
  };
  setBlade(1);
  return { group: g, setBlade, blade };
}

/** Timber scaffold platform with railings and side stairs. Top surface at y = h. */
function buildScaffold(h = 1.4, w = 3.4, d = 3.0) {
  const g = new THREE.Group();
  const plank = pbrMat(createWoodPlankPBR("#86603c", "#3d2816", 1.5, 1.5), "#f0e0cc");
  const post = pbrMat(createWoodPlankPBR("#6b4a2c", "#2f1f12", 0.5, 2), "#e0d0bc");
  box(g, w, 0.12, d, plank, 0, h - 0.06, 0);
  for (const sx of [-w / 2 + 0.12, w / 2 - 0.12]) for (const sz of [-d / 2 + 0.12, d / 2 - 0.12, 0]) box(g, 0.16, h - 0.12, 0.16, post, sx, (h - 0.12) / 2, sz);
  // skirt boards
  box(g, w, 0.32, 0.05, plank, 0, h - 0.28, d / 2);
  box(g, 0.05, 0.32, d, plank, -w / 2, h - 0.28, 0);
  box(g, 0.05, 0.32, d, plank, w / 2, h - 0.28, 0);
  // back rail
  for (const sx of [-w / 2 + 0.1, 0, w / 2 - 0.1]) box(g, 0.08, 0.95, 0.08, post, sx, h + 0.47, -d / 2 + 0.06);
  box(g, w, 0.08, 0.08, post, 0, h + 0.92, -d / 2 + 0.06);
  // stairs down the +x side toward +z
  const steps = 5;
  for (let i = 0; i < steps; i++) {
    const sy = h - (i + 1) * (h / (steps + 0.4));
    box(g, 0.95, 0.08, 0.32, plank, w / 2 - 0.62, sy, d / 2 + 0.18 + i * 0.3);
  }
  box(g, 0.06, 0.6, 1.7, post, w / 2 - 0.12, h * 0.45, d / 2 + 0.85).rotation.x = -0.72;
  box(g, 0.06, 0.6, 1.7, post, w / 2 - 1.12, h * 0.45, d / 2 + 0.85).rotation.x = -0.72;
  return g;
}

/** Stone tenement, local front facing +z, base at y=0, x centred. */
function buildTenement(w: number, h: number, d: number, stone: string, seed: number, opts: { shop?: boolean; lit?: boolean } = {}) {
  const g = new THREE.Group();
  const wall = pbrMat(ashlarPBR(stone, 1, 1, seed), "#ffffff", 1.0);
  const m = new THREE.Mesh(worldUVBox(w, h, d, 0.22), wall);
  m.position.set(0, h / 2, -d / 2);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  const roof = gableRoof(d, w, Math.min(3.2, d * 0.42), pbrMat(slatePBR("#545a66", 3, 3)));
  roof.rotation.y = Math.PI / 2;
  roof.position.set(0, h, -d / 2);
  g.add(roof);
  const frame = S("#3b2a1c", 0.8);
  const sill = S("#b8ad9a", 0.9);
  const glass = new THREE.MeshStandardMaterial({ color: "#1d2733", roughness: 0.12, metalness: 0.5, envMapIntensity: 1.4 });
  const litGlass = new THREE.MeshStandardMaterial({ color: "#2a1d10", emissive: "#ffb766", emissiveIntensity: 2.6, roughness: 0.3 });
  const floors = Math.max(2, Math.floor((h - 1) / 2.6));
  const cols = Math.max(1, Math.floor(w / 1.9));
  const rand = (k: number) => {
    const x = Math.sin(seed * 91.7 + k * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  };
  for (let f = 0; f < floors; f++) {
    for (let c = 0; c < cols; c++) {
      const x = -w / 2 + (c + 0.5) * (w / cols);
      const y = 1.6 + f * 2.6 + (f === 0 && opts.shop ? 0 : 0);
      if (f === 0 && c === Math.floor(cols / 2)) {
        // door
        box(g, 1.0, 2.1, 0.12, S("#4a2e1a", 0.75), x, 1.05, 0.02);
        box(g, 1.3, 0.16, 0.2, sill, x, 2.18, 0.06);
        box(g, 1.2, 0.12, 0.4, sill, x, 0.06, 0.2);
        continue;
      }
      const isLit = opts.lit && rand(f * 10 + c) > 0.55;
      box(g, 0.82, 1.24, 0.06, isLit ? litGlass : glass, x, y + 0.2, 0.0);
      box(g, 0.96, 0.08, 0.12, frame, x, y + 0.84, 0.04);
      box(g, 0.96, 0.08, 0.12, frame, x, y - 0.44, 0.04);
      box(g, 0.08, 1.3, 0.12, frame, x - 0.45, y + 0.2, 0.04);
      box(g, 0.08, 1.3, 0.12, frame, x + 0.45, y + 0.2, 0.04);
      box(g, 0.06, 1.24, 0.08, frame, x, y + 0.2, 0.04);
      box(g, 0.82, 0.05, 0.08, frame, x, y + 0.2, 0.04);
      box(g, 1.08, 0.1, 0.22, sill, x, y - 0.52, 0.1);
    }
  }
  // string course + plinth
  box(g, w + 0.08, 0.18, 0.14, sill, 0, 2.95, 0.05);
  box(g, w + 0.06, 0.45, 0.12, S("#6e665c", 0.95), 0, 0.22, 0.04);
  // chimneys
  const chimMat = pbrMat(ashlarPBR(stone, 0.5, 0.5, seed + 4));
  for (const cx of [-w / 2 + 0.6, w / 2 - 0.6]) {
    box(g, 0.7, 1.6, 0.9, chimMat, cx, h + 1.2, -d / 2);
    cyl(g, 0.1, 0.12, 0.4, S("#8c4a32", 0.9), cx - 0.15, h + 2.2, -d / 2);
    cyl(g, 0.1, 0.12, 0.4, S("#8c4a32", 0.9), cx + 0.15, h + 2.2, -d / 2);
  }
  return g;
}

function buildTree(scale = 1, leaf = "#4d7a34", bare = false) {
  const g = new THREE.Group();
  const bark = S("#4b3626", 0.95);
  const trunk = cyl(g, 0.14 * scale, 0.26 * scale, 3.2 * scale, bark, 0, 1.6 * scale, 0, 10);
  trunk.rotation.z = 0.05;
  for (const [ax, ay, az, len] of [[0.6, 2.6, 0.2, 1.4], [-0.5, 2.9, -0.2, 1.3], [0.1, 3.1, 0.5, 1.1]]) {
    const b = cyl(g, 0.05 * scale, 0.1 * scale, len * scale, bark, ax * scale * 0.5, ay * scale, az * scale * 0.5, 8);
    b.rotation.z = -ax * 0.9;
    b.rotation.x = az * 0.9;
  }
  if (!bare) {
    const lm = new THREE.MeshStandardMaterial({ color: leaf, roughness: 0.9, flatShading: false });
    const pts = [[0, 3.8, 0, 1.5], [0.9, 3.4, 0.3, 1.1], [-0.9, 3.5, -0.2, 1.15], [0.2, 4.4, -0.4, 1.0], [-0.3, 3.2, 0.8, 0.95]];
    for (const [x, y, z, r] of pts) {
      const s = new THREE.Mesh(new THREE.IcosahedronGeometry(r * scale, 2), lm);
      s.position.set(x * scale, y * scale, z * scale);
      s.castShadow = s.receiveShadow = true;
      g.add(s);
    }
  }
  return g;
}

// ---------------------------------------------------------------- MILE (Edinburgh, day)
export const MILE = {
  platformH: 1.4,
  maiden: new THREE.Vector3(0, 0, -4),
  bench: new THREE.Vector3(-2.6, 0, 6),
  spike: new THREE.Vector3(0, 14.05, -21.6),
};

export function buildMile(): MaidenEnv {
  const group = new THREE.Group();
  const keyLightPos = new THREE.Vector3();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(16, 110), pbrMat(cobblePBR("#857b6f", 8, 55), "#ffffff", 1.1));
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = -10;
  ground.receiveShadow = true;
  group.add(ground);
  // gutter kerbs
  for (const sx of [-4.7, 4.7]) box(group, 0.5, 0.12, 110, S("#6f675d", 0.9), sx, 0.06, -10);

  const stones = ["#cdbfa6", "#bfb19c", "#d4c6ab", "#b8aa94", "#c8b89d", "#d8cbb2"];
  let k = 0;
  for (const side of [-1, 1]) {
    let z = 26;
    while (z > -19) {
      const w = 5 + ((k * 37) % 4);
      const h = 10 + ((k * 53) % 6);
      const t = buildTenement(w, h, 9, stones[k % stones.length], 3 + k, { lit: false });
      t.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      t.position.set(side * 5.0, 0, z - w / 2);
      group.add(t);
      z -= w;
      k++;
    }
  }
  // Tolbooth at the far end: tall gabled facade + steeple + spike on the apex
  const tol = new THREE.Group();
  const tolStone = pbrMat(ashlarPBR("#8f8576", 1, 1, 91));
  const tw = 8.6, th = 11.6;
  const tolWall = new THREE.Mesh(worldUVBox(tw, th, 8, 0.22), tolStone);
  tolWall.position.set(0, th / 2, -24);
  tolWall.castShadow = tolWall.receiveShadow = true;
  tol.add(tolWall);
  // gable front
  const gShape = new THREE.Shape();
  gShape.moveTo(-tw / 2, 0);
  gShape.lineTo(0, 2.5);
  gShape.lineTo(tw / 2, 0);
  gShape.lineTo(-tw / 2, 0);
  const gable = new THREE.Mesh(new THREE.ExtrudeGeometry(gShape, { depth: 8, bevelEnabled: false }), tolStone);
  gable.position.set(0, th, -28);
  gable.castShadow = true;
  tol.add(gable);
  const roofT = gableRoof(tw, 8, 2.5, pbrMat(slatePBR("#4b4f59", 3, 3)));
  roofT.position.set(0, th + 0.02, -24);
  roofT.rotation.y = 0;
  roofT.scale.set(1.0, 1.02, 1.0);
  tol.add(roofT);
  // steeple
  box(tol, 2.2, 5.2, 2.2, tolStone, 0, th + 2.6, -26.5);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.5, 4.6, 8), pbrMat(slatePBR("#3f434c", 2, 2)));
  spire.position.set(0, th + 7.5, -26.5);
  spire.castShadow = true;
  tol.add(spire);
  const tolFrame = S("#2f2217", 0.8);
  const tolGlass = new THREE.MeshStandardMaterial({ color: "#151b24", roughness: 0.15, metalness: 0.5 });
  for (const [x, y] of [[-2.4, 3.2], [2.4, 3.2], [-2.4, 6.6], [2.4, 6.6], [0, 6.6], [0, 9.4]]) {
    box(tol, 1.0, 1.6, 0.08, tolGlass, x, y, -19.98);
    // iron bars of the jail
    for (const bx of [-0.3, 0, 0.3]) box(tol, 0.05, 1.6, 0.06, tolFrame, x + bx, y, -19.9);
  }
  box(tol, 1.5, 2.6, 0.14, S("#3a2617", 0.75), 0, 1.3, -19.96);
  // the spike (iron pole) on the gable apex, with a crow
  const ironDark = new THREE.MeshStandardMaterial({ color: "#26272b", roughness: 0.5, metalness: 0.8 });
  const spikePole = cyl(tol, 0.03, 0.05, 1.6, ironDark, 0, th + 2.5 + 0.0, -20.3, 8);
  spikePole.position.y = th + 2.5 - 0.1 + 0.8 - 0.1;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.25, 8), ironDark);
  tip.position.set(0, th + 2.5 + 1.6 - 0.1, -20.3);
  tol.add(tip);
  const crowMat = new THREE.MeshStandardMaterial({ color: "#121216", roughness: 0.55, metalness: 0.1 });
  const crow = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), crowMat);
  body.scale.set(1.3, 0.85, 0.8);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), crowMat);
  head.position.set(0.17, 0.1, 0);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 6), S("#2c2a26", 0.6));
  beak.rotation.z = -Math.PI / 2;
  beak.position.set(0.29, 0.09, 0);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.12), crowMat);
  tail.position.set(-0.22, -0.04, 0);
  tail.rotation.z = 0.3;
  crow.add(body, head, beak, tail);
  const lump = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), crowMat);
  lump.position.set(0, th + 2.5 + 0.75, -20.3);
  lump.castShadow = true;
  tol.add(lump);
  crow.position.set(0.0, th + 2.5 + 1.12, -20.28);
  crow.rotation.y = -0.6;
  crow.scale.setScalar(1.8);
  crow.traverse((o) => ((o as THREE.Mesh).castShadow = true));
  tol.add(crow);
  group.add(tol);

  // Mercat cross: octagonal drum + column + unicorn-ish finial
  const cross = new THREE.Group();
  const mstone = pbrMat(ashlarPBR("#a99c88", 0.6, 0.6, 44));
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 1.6, 8), mstone);
  drum.position.y = 0.8;
  drum.castShadow = drum.receiveShadow = true;
  cross.add(drum);
  cyl(cross, 0.18, 0.22, 4.2, mstone, 0, 3.7, 0, 12);
  const fin = new THREE.Mesh(new THREE.SphereGeometry(0.35, 14, 10), new THREE.MeshStandardMaterial({ color: "#c9a645", metalness: 0.9, roughness: 0.3 }));
  fin.position.y = 6.0;
  fin.castShadow = true;
  cross.add(fin);
  cross.position.set(2.9, 0, 9.5);
  group.add(cross);

  // Scaffold + Maiden
  const scaffold = buildScaffold(MILE.platformH);
  scaffold.position.copy(MILE.maiden);
  group.add(scaffold);
  const maiden = buildBladeFrame(3.0, 0.84);
  maiden.group.position.set(MILE.maiden.x, MILE.platformH, MILE.maiden.z - 0.5);
  group.add(maiden.group);

  // Workbench (explanation beat) with walnut, spoon-tap insert and falling hammer
  const bench = new THREE.Group();
  const benchWood = pbrMat(createWoodPlankPBR("#8a6440", "#3b2614", 1, 1), "#f2e2cc");
  box(bench, 1.7, 0.1, 0.85, benchWood, 0, 0.86, 0);
  for (const sx of [-0.75, 0.75]) for (const sz of [-0.34, 0.34]) box(bench, 0.09, 0.82, 0.09, benchWood, sx, 0.41, sz);
  const nutMat = new THREE.MeshStandardMaterial({ color: "#8b6236", roughness: 0.8, normalScale: new THREE.Vector2(1, 1) });
  const walnut = new THREE.Mesh(new THREE.IcosahedronGeometry(0.055, 2), nutMat);
  walnut.position.set(0.15, 0.96, 0.05);
  walnut.scale.set(1, 0.85, 0.9);
  walnut.castShadow = true;
  bench.add(walnut);
  const shards: THREE.Mesh[] = [];
  for (let i = 0; i < 9; i++) {
    const s = new THREE.Mesh(new THREE.TetrahedronGeometry(0.022 + (i % 3) * 0.008), nutMat);
    s.visible = false;
    s.castShadow = true;
    bench.add(s);
    shards.push(s);
  }
  const hammer = new THREE.Group();
  const hHead = box(hammer, 0.2, 0.09, 0.09, new THREE.MeshStandardMaterial({ color: "#b8bcc4", metalness: 0.85, roughness: 0.28, envMapIntensity: 1.5 }), 0, 0, 0);
  hHead.castShadow = true;
  const handle = box(hammer, 0.04, 0.42, 0.04, S("#9a6b3c", 0.7), 0.0, 0.23, 0);
  handle.castShadow = true;
  hammer.position.set(0.15, 2.2, 0.05);
  bench.add(hammer);
  // a few props on the bench
  box(bench, 0.3, 0.16, 0.22, benchWood, -0.55, 0.99, -0.1);
  cyl(bench, 0.09, 0.08, 0.2, S("#7d4b2c", 0.6), -0.2, 1.01, -0.25);
  bench.position.copy(MILE.bench);
  bench.rotation.y = 0.25;
  group.add(bench);

  // Barrels and crates for foreground framing
  const barrelMat = pbrMat(createWoodPlankPBR("#7a5232", "#33200f", 2, 1), "#efdcc4");
  const hoop = S("#2c2c30", 0.5, 0.7);
  const barrel = (x: number, z: number) => {
    const b = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.95, 20), barrelMat);
    body.position.y = 0.48;
    body.castShadow = body.receiveShadow = true;
    b.add(body);
    for (const y of [0.15, 0.8]) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.018, 6, 24), hoop);
      r.rotation.x = Math.PI / 2;
      r.position.y = y;
      b.add(r);
    }
    b.position.set(x, 0, z);
    group.add(b);
  };
  barrel(-3.9, -1.2);
  barrel(-3.5, -0.4);
  barrel(3.8, 4.0);
  box(group, 0.8, 0.6, 0.7, benchWood, 3.6, 0.3, 2.9);
  box(group, 0.6, 0.5, 0.6, benchWood, 3.5, 0.85, 3.0, 0.3);
  // timber pile (oak beams) beside the scaffold for the construction beat
  for (let i = 0; i < 5; i++) box(group, 0.2, 0.2, 3.2, benchWood, -2.6 + (i % 3) * 0.22, 0.1 + Math.floor(i / 3) * 0.2, -2.0 + (i % 2) * 0.1);

  // Lighting
  const sky = skyDome("#3f7fcf", "#7fb0e2", "#cfe0ef");
  group.add(sky.mesh);
  const { sun, follow } = makeSun("#fff0d8", 4.2, new THREE.Vector3(-6, 20, 9), 9);
  group.add(sun, sun.target);
  group.add(new THREE.HemisphereLight("#d6e6ff", "#8a7660", 2.0));
  const bounce = new THREE.PointLight("#ffd9a8", 6, 14, 1.8);
  bounce.position.set(0, 3, 4);
  group.add(bounce);

  return {
    group,
    keyLightPos,
    background: new THREE.Color("#cfe0ef"),
    fog: new THREE.Fog("#c9d8e6", 28, 120),
    envPreset: "day",
    update: (frame, shotId, focus) => {
      follow(focus, keyLightPos);
      // Blade: raised except for the drop (shot 23) and the job/insert beats
      let t = 1;
      const drop = (f0: number) => {
        const d = frame - f0;
        if (d < 0) return 1;
        const fall = Math.min(1, (d / 7) ** 2);
        return 1 - fall;
      };
      if (shotId === 23) t = drop(1396);
      maiden.setBlade(t);
      // Hammer drop (shot 27) and nut crunch at 1678
      const hitF = 1678;
      const df = frame - (hitF - 10);
      let hy = 2.2;
      if (shotId === 27 || shotId === 28) {
        if (df < 0) hy = 1.55 + Math.sin(frame * 0.2) * 0.01;
        else hy = Math.max(1.005, 1.55 - 0.545 * Math.min(1, (df / 10) ** 2));
      }
      hammer.position.y = hy;
      hammer.visible = shotId === 27;
      const crushed = frame >= hitF && (shotId === 27 || shotId === 28);
      walnut.visible = !crushed;
      shards.forEach((s, i) => {
        s.visible = crushed;
        if (crushed) {
          const tt = Math.min(1, (frame - hitF) / 9);
          const a = (i / shards.length) * Math.PI * 2;
          const r = 0.05 + 0.22 * (1 - (1 - tt) ** 2) * (0.6 + (i % 3) * 0.25);
          s.position.set(0.15 + Math.cos(a) * r, 0.93 + Math.sin(tt * Math.PI) * 0.08 * ((i % 2) + 0.5), 0.05 + Math.sin(a) * r);
          s.rotation.set(i, i * 2 + tt * 4, i * 0.5);
        }
      });
      // 18 months on the spike: light and sky cycle through seasons in shot 25
      const skyMat = sky.mat;
      if (shotId === 25) {
        const u = (frame - 1471) / 97;
        const c = 0.5 + 0.5 * Math.cos(u * Math.PI * 4);
        skyMat.uniforms.uDim.value = 0.45 + 0.55 * c;
        sun.intensity = 0.8 + 2.8 * c;
      } else {
        skyMat.uniforms.uDim.value = 1;
        sun.intensity = 4.2;
      }
    },
  };
}

// ---------------------------------------------------------------- HALIFAX (hillside gibbet + brook, day)
export const HALIFAX = { plinthH: 1.2, brookZ: 9 };

export function buildHalifax(): MaidenEnv {
  const group = new THREE.Group();
  const keyLightPos = new THREE.Vector3();
  const geo = new THREE.PlaneGeometry(240, 240, 120, 120);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i); // plane local: y -> -z
    const z = -y;
    const r = Math.hypot(x, z);
    let hgt = 0;
    if (r > 16) hgt += ((r - 16) / 40) ** 1.6 * 6 * (0.6 + 0.4 * Math.sin(x * 0.05) * Math.cos(z * 0.04));
    // brook channel dip
    const dz = Math.abs(z - HALIFAX.brookZ);
    if (dz < 2.0 && Math.abs(x) < 60) hgt -= 0.35 * (1 - dz / 2.0) ** 1.5;
    pos.setZ(i, hgt);
  }
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, pbrMat(grassPBR("#6b9443", 60, 60), "#ffffff", 0.8));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);
  // brook water
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 2.6),
    new THREE.MeshStandardMaterial({ color: "#3e6f86", roughness: 0.06, metalness: 0.25, envMapIntensity: 1.6, transparent: true, opacity: 0.92 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.12, HALIFAX.brookZ);
  water.receiveShadow = true;
  group.add(water);
  const rock = new THREE.MeshStandardMaterial({ color: "#8a8680", roughness: 0.9 });
  const moss = new THREE.MeshStandardMaterial({ color: "#5f6f45", roughness: 0.95 });
  for (let i = 0; i < 70; i++) {
    const x = -40 + i * 1.15 + Math.sin(i * 3.1) * 0.4;
    for (const side of [-1, 1]) {
      const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16 + ((i * 7) % 5) * 0.04, 0), i % 3 ? rock : moss);
      r.position.set(x, -0.08, HALIFAX.brookZ + side * (1.25 + Math.sin(i) * 0.15));
      r.scale.y = 0.6;
      r.rotation.set(i, i * 2, 0);
      r.castShadow = r.receiveShadow = true;
      group.add(r);
    }
  }
  // stepping stones
  for (const [x, z] of [[0.2, HALIFAX.brookZ - 0.7], [-0.15, HALIFAX.brookZ], [0.25, HALIFAX.brookZ + 0.7]]) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.22, 9), rock);
    s.position.set(x, -0.04, z);
    s.castShadow = s.receiveShadow = true;
    group.add(s);
  }
  // Gibbet on a stone plinth with steps
  const plinthMat = pbrMat(ashlarPBR("#9d9483", 1, 1, 23));
  const plinth = new THREE.Mesh(worldUVBox(3.4, HALIFAX.plinthH, 3.4, 0.3), plinthMat);
  plinth.position.set(0, HALIFAX.plinthH / 2, 0);
  plinth.castShadow = plinth.receiveShadow = true;
  group.add(plinth);
  for (let i = 0; i < 3; i++) {
    const st = new THREE.Mesh(worldUVBox(1.4, HALIFAX.plinthH * (1 - (i + 1) / 4), 0.4, 0.3), plinthMat);
    st.position.set(0.9, (HALIFAX.plinthH * (1 - (i + 1) / 4)) / 2, 1.9 + i * 0.4);
    st.castShadow = st.receiveShadow = true;
    group.add(st);
  }
  const gib = buildBladeFrame(4.2, 0.9);
  gib.group.position.set(0, HALIFAX.plinthH, -0.3);
  group.add(gib.group);
  // dry-stone wall, trees, sheep, cottages
  const wallMat = pbrMat(ashlarPBR("#8d877b", 1, 1, 61));
  for (let i = -8; i <= 8; i++) {
    const seg = new THREE.Mesh(worldUVBox(4, 1.1, 0.6, 0.35), wallMat);
    seg.position.set(i * 4, 0.55, -13 + Math.sin(i * 0.7) * 0.6);
    seg.rotation.y = Math.sin(i) * 0.08;
    seg.castShadow = seg.receiveShadow = true;
    group.add(seg);
  }
  for (const [x, z, s] of [[-7, -6, 1.1], [8, -9, 1.3], [-12, 4, 1.0], [11, 3, 0.9], [-5, 16, 1.2], [7, 17, 1.0], [-18, -20, 1.4], [16, -22, 1.5]]) {
    const t = buildTree(s);
    t.position.set(x, 0, z);
    group.add(t);
  }
  const wool = new THREE.MeshStandardMaterial({ color: "#eeeae0", roughness: 1 });
  const face = S("#2a2523", 0.8);
  for (const [x, z, ry] of [[-6, -2, 0.4], [-4.5, -3.2, 2], [6.5, -1, -0.8], [5.2, 5.5, 1.2], [-8, 6.5, 2.5]]) {
    const sh = new THREE.Group();
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), wool);
    b.scale.set(1.35, 0.9, 0.95);
    b.position.y = 0.55;
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), face);
    h.scale.set(1.3, 1, 0.9);
    h.position.set(0.6, 0.66, 0);
    sh.add(b, h);
    for (const [lx, lz] of [[0.3, 0.2], [0.3, -0.2], [-0.3, 0.2], [-0.3, -0.2]]) cyl(sh, 0.04, 0.04, 0.3, face, lx, 0.15, lz, 6);
    sh.traverse((o) => ((o as THREE.Mesh).castShadow = true));
    sh.position.set(x, 0, z);
    sh.rotation.y = ry;
    group.add(sh);
  }
  for (const [x, z, ry] of [[-16, -30, 0.3], [-9, -34, -0.2], [12, -32, 0.1], [20, -27, -0.4]]) {
    const c = buildTenement(6, 5, 5, "#a89c86", Math.round(x + z));
    c.position.set(x, 0, z);
    c.rotation.y = ry;
    group.add(c);
  }
  const sky = skyDome("#3a78cb", "#86b4e2", "#dde8ee", 180);
  group.add(sky.mesh);
  const { sun, follow } = makeSun("#fff2dc", 3.8, new THREE.Vector3(-10, 15, 9), 10);
  group.add(sun, sun.target);
  group.add(new THREE.HemisphereLight("#d4e6ff", "#4f6a35", 1.2));
  return {
    group,
    keyLightPos,
    background: new THREE.Color("#dde8ee"),
    fog: new THREE.Fog("#d2e0ea", 30, 150),
    envPreset: "day",
    update: (frame, shotId, focus) => {
      follow(focus, keyLightPos);
      let t = 1;
      // Lacy yanks his head out: the blade drops onto an empty block at 513 (shot 9)
      if (shotId === 9) {
        const d = frame - 512;
        t = d < 0 ? 1 : 1 - Math.min(1, (d / 7) ** 2);
      }
      if (shotId === 13) {
        const d = frame - 735;
        t = d < 0 ? 1 : 1 - Math.min(1, (d / 7) ** 2);
      }
      if (shotId === 10 || shotId === 11 || shotId === 12) t = shotId === 12 ? 1 : 0;
      gib.setBlade(t);
      (water.material as THREE.MeshStandardMaterial).roughness = 0.06 + 0.02 * Math.sin(frame * 0.3);
    },
  };
}

// ---------------------------------------------------------------- COURT (great hall interior)
export const COURT = { daisH: 0.45, throne: new THREE.Vector3(0, 0.45, -5.4), table: new THREE.Vector3(3.2, 0, -1.4) };

export function buildCourt(): MaidenEnv {
  const group = new THREE.Group();
  const keyLightPos = new THREE.Vector3(-9, 7, 1);
  const W = 14, D = 18, H = 7.5;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), pbrMat(flagstonePBR("#8b7f6e", 4, 5)));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);
  const wallMat = pbrMat(ashlarPBR("#b3a690", 1, 1, 71));
  const wb = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(worldUVBox(w, h, d, 0.25), wallMat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    group.add(m);
    return m;
  };
  wb(W, H, 0.5, 0, H / 2, -D / 2 + 0.75); // back wall z=-8.25
  wb(W, H, 0.5, 0, H / 2, D / 2);
  // right wall
  wb(0.5, H, D, W / 2, H / 2, 0);
  // left wall with window openings (built from segments)
  const winZ = [-4.5, 0.5, 5.5];
  const lx = -W / 2;
  wb(0.5, 1.6, D, lx, 0.8, 0);
  wb(0.5, 1.9, D, lx, H - 0.95, 0);
  let zc = -D / 2;
  for (const wz of winZ) {
    const len = wz - 0.8 - zc;
    if (len > 0) wb(0.5, H - 3.5, len, lx, 1.6 + (H - 3.5) / 2, zc + len / 2);
    zc = wz + 0.8;
  }
  wb(0.5, H - 3.5, D / 2 - zc, lx, 1.6 + (H - 3.5) / 2, zc + (D / 2 - zc) / 2);
  const winGlow = new THREE.MeshStandardMaterial({ color: "#fff4dc", emissive: "#fff0d0", emissiveIntensity: 2.4 });
  const leadCame = S("#26262a", 0.6, 0.4);
  for (const wz of winZ) {
    box(group, 0.08, 4.0, 1.6, winGlow, lx - 0.15, 3.6, wz).castShadow = false;
    for (let i = -2; i <= 2; i++) box(group, 0.05, 4.0, 0.04, leadCame, lx - 0.05, 3.6, wz + i * 0.32).castShadow = false;
    for (let j = 0; j < 6; j++) box(group, 0.05, 0.04, 1.6, leadCame, lx - 0.05, 1.8 + j * 0.72, wz).castShadow = false;
  }
  // ceiling + beams
  const beamMat = pbrMat(createWoodPlankPBR("#5c3f26", "#28180c", 3, 1), "#e8d6c0");
  box(group, W, 0.3, D, beamMat, 0, H + 0.15, 0);
  for (let i = -3; i <= 3; i++) box(group, W, 0.38, 0.32, beamMat, 0, H - 0.2, i * 2.6);
  // dais + throne
  const daisMat = pbrMat(flagstonePBR("#7e7262", 1, 1));
  box(group, 5.2, COURT.daisH, 3.4, daisMat, 0, COURT.daisH / 2, -6.3);
  const carpet = pbrMat(createFabricPBR("#8d1d24", "#5c1015", 2, 6), "#ffffff");
  box(group, 1.8, 0.03, 9, carpet, 0, 0.015, -1.0);
  box(group, 1.8, 0.03, 3.3, carpet, 0, COURT.daisH + 0.015, -6.2);
  const throneWood = pbrMat(createWoodPlankPBR("#6a3f22", "#2a170a", 1, 1), "#f0d8c0");
  const velvet = pbrMat(createFabricPBR("#9a1f2a", "#601218", 2, 2));
  const gold = new THREE.MeshStandardMaterial({ color: "#d1a43c", metalness: 0.95, roughness: 0.28 });
  const thr = new THREE.Group();
  box(thr, 1.2, 0.5, 0.9, throneWood, 0, 0.25, 0);
  box(thr, 1.0, 0.1, 0.8, velvet, 0, 0.53, 0.02);
  box(thr, 1.2, 2.2, 0.16, throneWood, 0, 1.1, -0.42);
  box(thr, 0.9, 1.5, 0.05, velvet, 0, 1.3, -0.33);
  for (const sx of [-0.56, 0.56]) {
    box(thr, 0.12, 0.42, 0.85, throneWood, sx, 0.72, 0);
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), gold);
    k.position.set(sx, 2.28, -0.42);
    thr.add(k);
  }
  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.4, 4), gold);
  crest.position.set(0, 2.42, -0.42);
  thr.add(crest);
  thr.traverse((o) => ((o as THREE.Mesh).castShadow = true));
  thr.position.copy(COURT.throne);
  group.add(thr);
  // tapestries
  const tapA = pbrMat(createFabricPBR("#2d4a7a", "#1b2c4c", 3, 4));
  const tapB = pbrMat(createFabricPBR("#7a2230", "#4a121c", 3, 4));
  for (const [x, m] of [[-4.2, tapA], [4.2, tapB]] as Array<[number, Mat]>) {
    box(group, 2.2, 3.8, 0.05, m, x, 3.6, -7.95);
    box(group, 2.4, 0.12, 0.12, gold, x, 5.55, -7.9);
    box(group, 2.2, 0.1, 0.06, gold, x, 1.75, -7.92);
  }
  // judges' bench
  const table = new THREE.Group();
  box(table, 3.6, 0.12, 1.1, throneWood, 0, 0.92, 0);
  box(table, 3.62, 0.7, 1.12, pbrMat(createFabricPBR("#7b1a22", "#4c0f14", 3, 1)), 0, 0.52, 0);
  // ledger book (open) + inkwell + quill + candle
  const page = new THREE.MeshBasicMaterial({ map: ledgerPageTexture(), color: "#d9ceb6" });
  const cover = S("#4a2216", 0.7);
  const book = new THREE.Group();
  box(book, 0.62, 0.03, 0.44, cover, 0, 0.0, 0);
  const pg = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.4), page);
  pg.rotation.x = -Math.PI / 2;
  pg.position.y = 0.03;
  book.add(pg);
  book.position.set(-0.4, 0.99, 0.1);
  book.rotation.y = 0.18;
  table.add(book);
  cyl(table, 0.05, 0.06, 0.09, S("#1c1c22", 0.3, 0.3), 0.3, 1.03, -0.1);
  const flameMat = new THREE.MeshStandardMaterial({ color: "#ffcf6e", emissive: "#ffb347", emissiveIntensity: 6 });
  const candle = (parent: THREE.Object3D, x: number, y: number, z: number) => {
    cyl(parent, 0.035, 0.035, 0.28, S("#efe6d2", 0.6), x, y + 0.14, z, 10);
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), flameMat);
    f.scale.set(1, 1.8, 1);
    f.position.set(x, y + 0.33, z);
    parent.add(f);
  };
  candle(table, 1.2, 0.98, -0.2);
  candle(table, 1.35, 0.98, 0.05);
  table.traverse((o) => ((o as THREE.Mesh).castShadow = true));
  table.position.copy(COURT.table);
  table.rotation.y = -Math.PI / 2 + 0.25;
  group.add(table);
  // candelabra stands near the dais
  const iron = S("#2a2a2e", 0.45, 0.8);
  const stands: THREE.PointLight[] = [];
  for (const [x, z] of [[-2.9, -5.2], [2.9, -5.2], [-5.4, 2.5], [5.4, 2.5]]) {
    const st = new THREE.Group();
    cyl(st, 0.04, 0.12, 1.9, iron, 0, 0.95, 0, 10);
    box(st, 0.6, 0.04, 0.04, iron, 0, 1.9, 0);
    for (const cx of [-0.28, 0, 0.28]) candle(st, cx, 1.92, 0);
    st.position.set(x, 0, z);
    group.add(st);
    const pl = new THREE.PointLight("#ffb057", 9, 9, 1.6);
    pl.position.set(x, 2.4, z);
    group.add(pl);
    stands.push(pl);
  }
  // window shafts (soft additive light beams)
  const beamMatL = new THREE.MeshBasicMaterial({ color: "#fff1d4", transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  for (const wz of winZ) {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(6.5, 3.8, 1.5), beamMatL);
    sh.position.set(lx + 2.6, 2.2, wz + 0.3);
    sh.rotation.z = -0.55;
    group.add(sh);
  }
  const sun = new THREE.DirectionalLight("#fff1d8", 2.6);
  sun.position.copy(keyLightPos);
  sun.target.position.set(1, 0, -1.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 0.5, far: 30 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 2.5;
  group.add(sun, sun.target);
  group.add(new THREE.HemisphereLight("#ffeedd", "#5a4636", 1.4));
  return {
    group,
    keyLightPos,
    background: new THREE.Color("#1c140e"),
    fog: new THREE.Fog("#3a2a1c", 14, 40),
    envPreset: "interior",
    update: (frame) => {
      stands.forEach((pl, i) => (pl.intensity = 9 + Math.sin(frame * 0.7 + i * 1.7) * 0.8 + Math.sin(frame * 1.9 + i) * 0.5));
    },
  };
}

// ---------------------------------------------------------------- KIRK O' FIELD (night garden, explosion)
export const KIRK = { body: new THREE.Vector3(2.0, 0, 0.6), house: new THREE.Vector3(0, 0, -10), hedge: new THREE.Vector3(-2.6, 0, -1.6), blastF: 1045 };

export function buildKirk(): MaidenEnv {
  const group = new THREE.Group();
  const keyLightPos = new THREE.Vector3();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), pbrMat(grassPBR("#41613a", 50, 50, 5), "#ffffff", 0.8));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);
  // gravel path
  const path = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 10), pbrMat(cobblePBR("#8c8478", 2, 12)));
  path.rotation.x = -Math.PI / 2;
  path.position.set(-0.6, 0.01, -3.5);
  path.receiveShadow = true;
  group.add(path);
  // intact house
  const intact = buildTenement(9, 7, 6, "#a39580", 501, { lit: true });
  intact.position.copy(KIRK.house);
  group.add(intact);
  // ruin version
  const ruin = new THREE.Group();
  const rstone = pbrMat(ashlarPBR("#7d7263", 1, 1, 502));
  const rubbleMat = pbrMat(ashlarPBR("#6c6255", 1, 1, 503));
  const jag = [[-4.2, 2.6], [-3.0, 4.2], [-1.8, 1.4], [-0.6, 3.1], [0.6, 0.9], [1.8, 2.2], [3.0, 3.6], [4.2, 1.6]];
  for (const [x, h] of jag) {
    const m = new THREE.Mesh(worldUVBox(1.2, h, 0.5, 0.3), rstone);
    m.position.set(KIRK.house.x + x, h / 2, KIRK.house.z);
    m.castShadow = m.receiveShadow = true;
    ruin.add(m);
  }
  for (const sx of [-4.4, 4.4]) {
    const m = new THREE.Mesh(worldUVBox(0.5, 3.4, 5.5, 0.3), rstone);
    m.position.set(KIRK.house.x + sx, 1.7, KIRK.house.z - 3);
    m.castShadow = m.receiveShadow = true;
    ruin.add(m);
  }
  for (let i = 0; i < 26; i++) {
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25 + (i % 4) * 0.12, 0), rubbleMat);
    r.position.set(KIRK.house.x - 4.5 + (i * 0.37) % 9, 0.15, KIRK.house.z + 0.6 + ((i * 1.7) % 2.6));
    r.rotation.set(i, i * 1.3, i * 0.7);
    r.castShadow = r.receiveShadow = true;
    ruin.add(r);
  }
  const beamMat = S("#2a1c12", 0.9);
  for (let i = 0; i < 6; i++) {
    const b = box(ruin, 0.18, 0.18, 3.2, beamMat, KIRK.house.x - 3 + i * 1.2, 0.6 + (i % 2) * 0.4, KIRK.house.z - 0.4);
    b.rotation.set(0.4 * ((i % 3) - 1), i * 0.6, 0.5);
  }
  // fires
  const fireMat = new THREE.MeshStandardMaterial({ color: "#ff9a3c", emissive: "#ff7a1a", emissiveIntensity: 5, transparent: true, opacity: 0.95 });
  const fires: THREE.Mesh[] = [];
  for (const [x, z, s] of [[-2.8, 0.8, 1.0], [0.4, 0.6, 1.4], [2.6, 1.1, 0.9], [-0.9, -1.5, 1.2]]) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.35 * s, 1.1 * s, 10), fireMat);
    f.position.set(KIRK.house.x + x, 0.5 * s, KIRK.house.z + z);
    ruin.add(f);
    fires.push(f);
  }
  const fireLight = new THREE.PointLight("#ff8a3a", 30, 22, 1.6);
  fireLight.position.set(KIRK.house.x, 2.2, KIRK.house.z + 2);
  ruin.add(fireLight);
  // smoke puffs
  const smokeMat = new THREE.MeshStandardMaterial({ color: "#4a4650", roughness: 1, transparent: true, opacity: 0.55, depthWrite: false });
  const smoke: THREE.Mesh[] = [];
  for (let i = 0; i < 16; i++) {
    const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 1), smokeMat);
    ruin.add(p);
    smoke.push(p);
  }
  group.add(ruin);
  // explosion fireball + debris
  const boomMat = new THREE.MeshStandardMaterial({ color: "#ffd27a", emissive: "#ffae3a", emissiveIntensity: 9, transparent: true, opacity: 1, depthWrite: false });
  const boom = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), boomMat);
  boom.position.set(KIRK.house.x, 3.5, KIRK.house.z);
  group.add(boom);
  const boomLight = new THREE.PointLight("#ffb050", 0, 60, 1.4);
  boomLight.position.set(KIRK.house.x, 4, KIRK.house.z + 3);
  group.add(boomLight);
  const debris: THREE.Mesh[] = [];
  for (let i = 0; i < 22; i++) {
    const d = box(group, 0.25 + (i % 3) * 0.1, 0.18, 0.3, rubbleMat, 0, -5, 0);
    debris.push(d);
  }
  // garden: hedges, tree, wall, sheet-covered body, lantern lights
  const hedgeMat = new THREE.MeshStandardMaterial({ color: "#3f6436", roughness: 0.95 });
  const hedge = (x: number, z: number, w: number, d: number) => {
    const g = new THREE.Mesh(new THREE.BoxGeometry(w, 1.25, d, 6, 3, 2), hedgeMat);
    const p = g.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + Math.sin(i * 3.1) * 0.05, p.getY(i) + Math.sin(i * 1.7) * 0.05, p.getZ(i) + Math.cos(i * 2.3) * 0.05);
    g.geometry.computeVertexNormals();
    g.position.set(x, 0.62, z);
    g.castShadow = g.receiveShadow = true;
    group.add(g);
  };
  hedge(KIRK.hedge.x, KIRK.hedge.z, 3.0, 0.9);
  hedge(-5.2, 2.5, 0.9, 6);
  hedge(4.8, -3.5, 3, 0.9);
  const tree = buildTree(1.25, "#2f4628");
  tree.position.set(3.4, 0, -0.6);
  group.add(tree);
  const wallMat = pbrMat(ashlarPBR("#7a7062", 1, 1, 66));
  for (const [x, z, ry, len] of [[0, 6.5, 0, 16], [-8.5, -2, Math.PI / 2, 18], [8.5, -2, Math.PI / 2, 18]] as Array<[number, number, number, number]>) {
    const w = new THREE.Mesh(worldUVBox(len, 1.8, 0.5, 0.3), wallMat);
    w.position.set(x, 0.9, z);
    w.rotation.y = ry;
    w.castShadow = w.receiveShadow = true;
    group.add(w);
  }
  const sheet = new THREE.Group();
  const sheetMat = new THREE.MeshStandardMaterial({ color: "#e9e4d8", roughness: 0.92 });
  const sb = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.3, 6, 14), sheetMat);
  sb.rotation.z = Math.PI / 2;
  sb.scale.set(1, 0.62, 0.8);
  sb.position.y = 0.14;
  sheet.add(sb);
  const drape = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.02, 0.95), sheetMat);
  drape.position.y = 0.02;
  sheet.add(drape);
  const slipper = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), S("#6a2a2a", 0.8));
  slipper.scale.set(1.6, 0.7, 0.9);
  slipper.position.set(1.0, 0.07, 0.12);
  sheet.add(slipper);
  sheet.traverse((o) => ((o as THREE.Mesh).castShadow = (o as THREE.Mesh).receiveShadow = true));
  sheet.position.copy(KIRK.body);
  sheet.rotation.y = 0.3;
  group.add(sheet);
  const lanternA = new THREE.PointLight("#ffbe6a", 7, 7, 1.7);
  lanternA.position.set(KIRK.body.x - 1.0, 1.2, KIRK.body.z + 1.2);
  const lanternB = new THREE.PointLight("#ffbe6a", 6, 7, 1.7);
  lanternB.position.set(KIRK.body.x + 1.1, 1.2, KIRK.body.z + 1.1);
  group.add(lanternA, lanternB);
  // sky, moon, moonlight
  const sky = skyDome("#070b1e", "#122042", "#2c3a5e", 150, true);
  group.add(sky.mesh);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(4, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.2, 2.0), fog: false }));
  moon.position.set(-40, 55, -100);
  moon.lookAt(0, 0, 0);
  group.add(moon);
  const { sun, follow } = makeSun("#a9c0ff", 2.4, new THREE.Vector3(-6, 12, 5), 10);
  group.add(sun, sun.target);
  group.add(new THREE.HemisphereLight("#5470b0", "#1e261e", 1.6));
  return {
    group,
    keyLightPos,
    background: new THREE.Color("#2c3a5e"),
    fog: new THREE.Fog("#1e2a48", 18, 80),
    envPreset: "night",
    update: (frame, shotId, focus) => {
      follow(focus, keyLightPos);
      const exploded = frame >= KIRK.blastF;
      intact.visible = !exploded;
      ruin.visible = exploded;
      const d = frame - KIRK.blastF;
      const boomOn = d >= 0 && d < 34;
      boom.visible = boomOn;
      if (boomOn) {
        const s = 1.5 + 9 * (1 - Math.exp(-d / 5));
        boom.scale.setScalar(s);
        boomMat.opacity = Math.max(0, 1 - d / 34);
        boomMat.emissiveIntensity = 9 * Math.max(0.1, 1 - d / 20);
      }
      boomLight.intensity = boomOn ? 260 * Math.exp(-d / 8) : 0;
      debris.forEach((b, i) => {
        if (d < 0 || d > 40) {
          b.visible = false;
          return;
        }
        b.visible = true;
        const a = (i / debris.length) * Math.PI * 2 + i;
        const v = 6 + (i % 5) * 1.6;
        const tt = d / 30;
        b.position.set(KIRK.house.x + Math.cos(a) * v * tt * 1.4, 3 + v * 1.4 * tt - 9.8 * tt * tt * 1.5, KIRK.house.z + Math.abs(Math.sin(a)) * v * tt);
        b.rotation.set(d * 0.3 + i, d * 0.2, i);
      });
      fires.forEach((f, i) => {
        const fl = 1 + Math.sin(frame * 0.9 + i * 2) * 0.12 + Math.sin(frame * 2.3 + i) * 0.06;
        f.scale.set(1 / fl, fl, 1 / fl);
      });
      fireLight.intensity = exploded ? 30 + Math.sin(frame * 0.8) * 4 : 0;
      smoke.forEach((p, i) => {
        const life = 60;
        const age = ((frame - KIRK.blastF) * 0.6 + i * (life / smoke.length)) % life;
        const u = age / life;
        p.position.set(KIRK.house.x - 2.5 + (i % 5) * 1.2 + Math.sin(u * 3 + i) * 0.5, 1 + u * 9, KIRK.house.z + 0.5 + Math.cos(i) * 0.6 - u * 2);
        p.scale.setScalar(0.6 + u * 1.8);
        (p.material as THREE.MeshStandardMaterial).opacity = 0.55;
      });
      lanternA.intensity = shotId >= 17 && shotId !== 18 ? 7 + Math.sin(frame * 1.3) * 0.6 : 0;
      lanternB.intensity = lanternA.intensity * 0.85;
    },
  };
}

export function buildEnv(id: SceneId): MaidenEnv {
  if (id === "mile") return buildMile();
  if (id === "halifax") return buildHalifax();
  if (id === "court") return buildCourt();
  return buildKirk();
}

/** PMREM reflection environment per lighting preset. */
export function makeEnvMap(gl: THREE.WebGLRenderer, preset: "day" | "night" | "interior"): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(gl);
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 0, 256);
  if (preset === "day") {
    grad.addColorStop(0, "#4a86d0");
    grad.addColorStop(0.48, "#cfe0ef");
    grad.addColorStop(0.52, "#8c8070");
    grad.addColorStop(1, "#4a4238");
  } else if (preset === "night") {
    grad.addColorStop(0, "#070b1e");
    grad.addColorStop(0.48, "#2c3a5e");
    grad.addColorStop(0.52, "#161c18");
    grad.addColorStop(1, "#0a0c0a");
  } else {
    grad.addColorStop(0, "#2a1e14");
    grad.addColorStop(0.5, "#6a4a2c");
    grad.addColorStop(1, "#1a120c");
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 256);
  if (preset !== "night") {
    const s = g.createRadialGradient(120, 80, 4, 120, 80, 70);
    s.addColorStop(0, "rgba(255,244,220,1)");
    s.addColorStop(1, "rgba(255,244,220,0)");
    g.fillStyle = s;
    g.fillRect(0, 0, 512, 256);
  }
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  const rt = pmrem.fromEquirectangular(t);
  t.dispose();
  pmrem.dispose();
  return rt.texture;
}
