// Detailed 3D Tawila-style rainwater tanks: a plastered round cistern sunk into the volcanic floor of a basalt
// ravine, an upper terrace tank, a stepped feed channel, a waterfall inlet and the funnel-over-bucket analogy prop.
// ZERO world outlines: all PBR (basalt cliffs, lime/ash plaster, packed earth, galvanised metal, wood).
import * as THREE from "three";
import { createDustyStreetPBR, createPaintedWallPBR, createVolcanicRockPBR, createWoodPlankPBR } from "../pbrTextures";
import { buildSkyDome, createRain, createWaterSurface, fbm2, hash2, Weather, WEATHER_LOOKS } from "./volcanoShared";

export const TANK_CENTER = new THREE.Vector3(0, 0, -8);
export const TANK_R = 5.2;
export const TANK_DEPTH = 5;
export const PARAPET_H = 0.6;
export const FUNNEL_POS = new THREE.Vector3(-1.75, 0, 0.9);

export interface TanksState {
  weather: Weather;
  frame: number;
  camPos: THREE.Vector3;
  /** Water surface height inside the main tank (y). Below -TANK_DEPTH hides it. */
  water: number;
  /** Mud / debris surface height (y). Below -TANK_DEPTH hides it; above PARAPET_H shows the burying mound. */
  mud: number;
  /** 0..1 inflow through the channel + waterfall. */
  inflow: number;
  rain: number;
  lightning: number;
  /** Show excavation props (dirt piles, wheelbarrow, picks). */
  dig: boolean;
  /** Show the funnel-over-bucket analogy prop. */
  funnel: boolean;
}

export interface TanksEnv {
  group: THREE.Group;
  keyLightPos: THREE.Vector3;
  setState: (s: TanksState) => void;
  dispose: () => void;
}

function makeCliff(width: number, height: number, seed: number, mat: THREE.Material): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(width, height, 90, 50);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const u = x / width + 0.5;
    const v = y / height + 0.5;
    const crest = 1 + 0.32 * Math.sin(u * 7.3 + seed) + 0.18 * Math.sin(u * 19.1 + seed * 2) + (fbm2(u * 9, seed) - 0.5) * 0.5;
    const ny = -height / 2 + v * height * crest;
    const bulge = (fbm2(u * 6 + seed, v * 4) - 0.5) * 6.5 + (fbm2(u * 22, v * 16 + seed) - 0.5) * 1.6;
    const toe = Math.max(0, 1 - v * 3) * 3.5;
    p.setXYZ(i, x, ny, bulge + toe);
  }
  geo.computeVertexNormals();
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (width / 12), uv.getY(i) * (height / 12));
  const m = new THREE.Mesh(geo, mat);
  m.receiveShadow = true;
  m.castShadow = true;
  return m;
}

function makeStreamTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "rgba(150,190,196,0.55)";
  g.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 46; i++) {
    const x = hash2(i, 1) * 64;
    const y = hash2(i, 2) * 256;
    const len = 30 + hash2(i, 3) * 90;
    const grad = g.createLinearGradient(0, y, 0, y + len);
    grad.addColorStop(0, "rgba(255,255,255,0)");
    grad.addColorStop(0.5, "rgba(255,255,255,0.95)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(x, y, 2 + hash2(i, 4) * 5, len);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** An open U-shaped plastered trough between two points. */
function buildTrough(a: THREE.Vector3, b: THREE.Vector3, mat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const len = a.distanceTo(b);
  const W = 0.9;
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.18, len), mat);
  floor.position.y = -0.1;
  floor.receiveShadow = true;
  floor.castShadow = true;
  g.add(floor);
  for (const s of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.45, len), mat);
    wall.position.set((s * (W + 0.16)) / 2, 0.12, 0);
    wall.castShadow = true;
    wall.receiveShadow = true;
    g.add(wall);
  }
  g.position.copy(a).add(b).multiplyScalar(0.5);
  g.lookAt(b);
  return g;
}

function buildWheelbarrow(wood: THREE.Material, metal: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.32, 0.95), metal);
  tray.position.set(0, 0.55, 0);
  tray.castShadow = true;
  g.add(tray);
  const dirt = new THREE.Mesh(
    new THREE.SphereGeometry(0.4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: "#6b5038", roughness: 1 })
  );
  dirt.scale.set(0.85, 0.45, 1.1);
  dirt.position.set(0, 0.7, 0);
  g.add(dirt);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 10, 20), metal);
  wheel.rotation.y = Math.PI / 2;
  wheel.position.set(0, 0.22, 0.62);
  wheel.castShadow = true;
  g.add(wheel);
  for (const s of [-1, 1]) {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 1.5), wood);
    handle.position.set(s * 0.28, 0.48, -0.3);
    handle.rotation.x = -0.25;
    handle.castShadow = true;
    g.add(handle);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.4, 0.05), wood);
    leg.position.set(s * 0.28, 0.2, -0.35);
    g.add(leg);
  }
  return g;
}

function buildFunnelProp(metal: THREE.Material, wood: THREE.Material, waterMat: THREE.Material): {
  group: THREE.Group;
  stream: THREE.Mesh;
} {
  const g = new THREE.Group();
  // Wooden bucket with iron hoops
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.25, 0.5, 24, 1, true), wood);
  bucket.material = wood;
  bucket.position.y = 0.25;
  bucket.castShadow = true;
  bucket.receiveShadow = true;
  g.add(bucket);
  const bucketIn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.29, 0.24, 0.49, 24, 1, true),
    new THREE.MeshStandardMaterial({ color: "#3a2618", roughness: 0.9, side: THREE.BackSide })
  );
  bucketIn.position.y = 0.25;
  g.add(bucketIn);
  const bucketWater = new THREE.Mesh(new THREE.CircleGeometry(0.285, 24), waterMat);
  bucketWater.rotation.x = -Math.PI / 2;
  bucketWater.position.y = 0.38;
  g.add(bucketWater);
  for (const y of [0.08, 0.42]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(y < 0.2 ? 0.258 : 0.293, 0.014, 8, 32), metal);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = y;
    g.add(hoop);
  }
  // Galvanised funnel above the bucket
  const prof = [
    new THREE.Vector2(0.045, 0.0),
    new THREE.Vector2(0.05, 0.22),
    new THREE.Vector2(0.12, 0.36),
    new THREE.Vector2(0.52, 0.86),
    new THREE.Vector2(0.55, 0.9),
  ];
  const funnel = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), metal);
  funnel.position.y = 0.62;
  funnel.castShadow = true;
  g.add(funnel);
  const funnelWater = new THREE.Mesh(new THREE.CircleGeometry(0.38, 32), waterMat);
  funnelWater.rotation.x = -Math.PI / 2;
  funnelWater.position.y = 0.62 + 0.66;
  g.add(funnelWater);
  // Simple wooden tripod holding the funnel rim
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.7, 8), wood);
    leg.position.set(Math.cos(a) * 0.62, 0.8, Math.sin(a) * 0.62);
    leg.rotation.set(Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12);
    leg.castShadow = true;
    g.add(leg);
  }
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.26, 10), waterMat);
  stream.position.y = 0.5;
  g.add(stream);
  return { group: g, stream };
}

export function buildTawilaTanksEnvironment(): TanksEnv {
  const group = new THREE.Group();
  group.name = "env_tawila_tanks";
  const disposables: Array<{ dispose: () => void }> = [];

  const rockPBR = createVolcanicRockPBR(1, 1, 5521);
  const groundPBR = createDustyStreetPBR(1, 1, "#a58c6c");
  const plasterPBR = createPaintedWallPBR("#e9e1cf", 1, 1);
  const woodPBR = createWoodPlankPBR("#7a5636", "#3a2414", 1, 1);
  for (const p of [rockPBR, groundPBR, plasterPBR, woodPBR]) disposables.push(p.map, p.roughnessMap, p.normalMap);

  const sky = buildSkyDome();
  group.add(sky.mesh);

  const rockMat = new THREE.MeshStandardMaterial({
    map: rockPBR.map,
    roughnessMap: rockPBR.roughnessMap,
    normalMap: rockPBR.normalMap,
    normalScale: new THREE.Vector2(1.5, 1.5),
    color: "#b8a294",
    roughness: 0.95,
    side: THREE.DoubleSide,
  });
  const plasterMat = new THREE.MeshStandardMaterial({
    color: "#efe6d2",
    normalMap: plasterPBR.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.82,
  });
  for (const t of [plasterPBR.map, plasterPBR.roughnessMap, plasterPBR.normalMap]) t.repeat.set(8, 2);
  const plasterInner = plasterMat.clone();
  plasterInner.side = THREE.BackSide;
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodPBR.map,
    roughnessMap: woodPBR.roughnessMap,
    normalMap: woodPBR.normalMap,
    roughness: 0.8,
  });
  const metalMat = new THREE.MeshStandardMaterial({ color: "#d4d9de", metalness: 0.55, roughness: 0.3, envMapIntensity: 1.4 });

  // Ground with a round hole for the sunk cistern
  for (const t of [groundPBR.map, groundPBR.roughnessMap, groundPBR.normalMap]) t.repeat.set(0.18, 0.18);
  const shape = new THREE.Shape();
  shape.moveTo(-90, -90);
  shape.lineTo(90, -90);
  shape.lineTo(90, 90);
  shape.lineTo(-90, 90);
  shape.lineTo(-90, -90);
  const hole = new THREE.Path();
  hole.absarc(TANK_CENTER.x, -TANK_CENTER.z, TANK_R, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const groundGeo = new THREE.ShapeGeometry(shape, 64);
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundPBR.map,
    roughnessMap: groundPBR.roughnessMap,
    normalMap: groundPBR.normalMap,
    roughness: 0.93,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Main cistern: plastered inner wall, floor, parapet, stairs
  const tank = new THREE.Group();
  tank.position.copy(TANK_CENTER);
  const inner = new THREE.Mesh(
    new THREE.CylinderGeometry(TANK_R, TANK_R, TANK_DEPTH + PARAPET_H, 72, 4, true),
    plasterInner
  );
  inner.position.y = (PARAPET_H - TANK_DEPTH) / 2;
  inner.receiveShadow = true;
  tank.add(inner);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(TANK_R, 64), plasterMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -TANK_DEPTH;
  floor.receiveShadow = true;
  tank.add(floor);
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(TANK_R + 0.38, TANK_R + 0.42, PARAPET_H, 72, 1, true), plasterMat);
  outer.position.y = PARAPET_H / 2;
  outer.castShadow = true;
  outer.receiveShadow = true;
  tank.add(outer);
  const cap = new THREE.Mesh(new THREE.RingGeometry(TANK_R, TANK_R + 0.38, 72), plasterMat);
  cap.rotation.x = -Math.PI / 2;
  cap.position.y = PARAPET_H;
  cap.receiveShadow = true;
  tank.add(cap);
  // Waterline stain rings inside the tank
  for (const [y, op] of [
    [-1.2, 0.18],
    [-2.6, 0.14],
  ] as Array<[number, number]>) {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(TANK_R - 0.01, TANK_R - 0.01, 0.35, 72, 1, true),
      new THREE.MeshStandardMaterial({ color: "#6f6250", transparent: true, opacity: op, side: THREE.BackSide, depthWrite: false })
    );
    band.position.y = y;
    tank.add(band);
  }
  for (let i = 0; i < 16; i++) {
    const a = THREE.MathUtils.degToRad(196 + i * 7.5);
    const y = PARAPET_H - 0.35 - i * 0.33;
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.33, 0.75), plasterMat);
    step.position.set(Math.cos(a) * (TANK_R - 0.47), y - 0.165, Math.sin(a) * (TANK_R - 0.47));
    step.rotation.y = -a;
    step.castShadow = true;
    step.receiveShadow = true;
    tank.add(step);
  }
  group.add(tank);

  // Tank water + mud
  const tankWater = createWaterSurface(TANK_R - 0.02, "#4d7c80", 1, true);
  tankWater.mesh.position.copy(TANK_CENTER);
  group.add(tankWater.mesh);
  disposables.push(tankWater);
  const mudMat = new THREE.MeshStandardMaterial({ color: "#6e553e", roughness: 0.96 });
  const mudGeo = new THREE.CircleGeometry(TANK_R - 0.02, 48, 0, Math.PI * 2);
  {
    const p = mudGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      p.setZ(i, (fbm2(p.getX(i) * 0.6 + 4, p.getY(i) * 0.6) - 0.5) * 0.7);
    }
    mudGeo.computeVertexNormals();
  }
  const mud = new THREE.Mesh(mudGeo, mudMat);
  mud.rotation.x = -Math.PI / 2;
  mud.position.copy(TANK_CENTER);
  mud.receiveShadow = true;
  group.add(mud);
  // Burying mound over the parapet (unit height, scaled per frame)
  const moundG = new THREE.CircleGeometry(TANK_R + 4.2, 64);
  {
    const p = moundG.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const r = Math.hypot(p.getX(i), p.getY(i));
      const fall = THREE.MathUtils.smoothstep(r, TANK_R + 4.2, TANK_R + 0.2);
      p.setZ(i, fall * (0.85 + (fbm2(p.getX(i) * 0.5, p.getY(i) * 0.5) - 0.5) * 0.5));
    }
    moundG.computeVertexNormals();
  }
  const mound = new THREE.Mesh(moundG, mudMat);
  mound.rotation.x = -Math.PI / 2;
  mound.position.copy(TANK_CENTER);
  mound.castShadow = true;
  mound.receiveShadow = true;
  group.add(mound);
  const debris = new THREE.Group();
  const debrisGeo = new THREE.DodecahedronGeometry(1, 0);
  for (let i = 0; i < 22; i++) {
    const a = hash2(i, 1) * Math.PI * 2;
    const r = Math.sqrt(hash2(i, 2)) * (TANK_R + 1.5);
    const s = 0.25 + hash2(i, 3) * 0.6;
    const rock = new THREE.Mesh(debrisGeo, rockMat);
    rock.position.set(TANK_CENTER.x + Math.cos(a) * r, 0, TANK_CENTER.z + Math.sin(a) * r);
    rock.scale.set(s, s * 0.7, s);
    rock.rotation.set(i, i * 2, i * 0.5);
    rock.castShadow = true;
    debris.add(rock);
  }
  group.add(debris);

  // Upper terrace with plastered retaining wall, staircase, upper tank, and feed channel
  const terraceH = 4.5;
  const terraceRock = rockMat.clone();
  for (const k of ["map", "roughnessMap", "normalMap"] as const) {
    const t = (rockMat[k] as THREE.Texture).clone();
    t.repeat.set(6, 1);
    t.needsUpdate = true;
    terraceRock[k] = t;
    disposables.push(t);
  }
  const terrace = new THREE.Mesh(new THREE.BoxGeometry(46, terraceH, 26), terraceRock);
  terrace.position.set(0, terraceH / 2, -30);
  terrace.receiveShadow = true;
  terrace.castShadow = true;
  group.add(terrace);
  const retain = new THREE.Mesh(new THREE.BoxGeometry(30, terraceH + 0.5, 0.6), plasterMat);
  retain.position.set(0, (terraceH + 0.5) / 2, -16.8);
  retain.castShadow = true;
  retain.receiveShadow = true;
  group.add(retain);
  for (let i = 0; i < 12; i++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(2.2, (i + 1) * (terraceH / 12), 0.42), plasterMat);
    st.position.set(-6.5, ((i + 1) * (terraceH / 12)) / 2, -16.3 + (11 - i) * 0.42);
    st.castShadow = true;
    st.receiveShadow = true;
    group.add(st);
  }
  const upperTank = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.7, 0.7, 48, 1, true), plasterMat);
  upperTank.position.set(5.5, terraceH + 0.35, -23);
  upperTank.castShadow = true;
  group.add(upperTank);
  const upperCap = new THREE.Mesh(new THREE.RingGeometry(3.3, 3.6, 48), plasterMat);
  upperCap.rotation.x = -Math.PI / 2;
  upperCap.position.set(5.5, terraceH + 0.7, -23);
  group.add(upperCap);
  const chanA = new THREE.Vector3(4.2, terraceH + 0.1, -17.2);
  const chanB = new THREE.Vector3(2.6, PARAPET_H + 0.12, -12.9);
  const trough = buildTrough(chanA, chanB, plasterMat);
  group.add(trough);

  // Inflow water: channel sheet + waterfall into the tank
  const streamTex = makeStreamTexture();
  disposables.push(streamTex);
  const flowMat = new THREE.MeshStandardMaterial({
    map: streamTex,
    color: "#ffffff",
    emissive: new THREE.Color("#5f7f84"),
    emissiveMap: streamTex,
    transparent: true,
    opacity: 0,
    roughness: 0.15,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const chanLen = chanA.distanceTo(chanB);
  const chanWater = new THREE.Mesh(new THREE.PlaneGeometry(0.85, chanLen), flowMat);
  {
    const holder = new THREE.Group();
    holder.position.copy(chanA).add(chanB).multiplyScalar(0.5);
    holder.position.y += 0.06;
    holder.lookAt(chanB.clone().setY(chanB.y + 0.06));
    chanWater.rotation.x = -Math.PI / 2;
    holder.add(chanWater);
    group.add(holder);
  }
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1), flowMat);
  const fallDir = new THREE.Vector3(chanB.x - TANK_CENTER.x, 0, chanB.z - TANK_CENTER.z).normalize();
  fall.position.set(TANK_CENTER.x + fallDir.x * (TANK_R - 0.3), 0, TANK_CENTER.z + fallDir.z * (TANK_R - 0.3));
  fall.lookAt(TANK_CENTER.x, 0, TANK_CENTER.z);
  group.add(fall);

  // Ravine cliffs
  const cliffL = makeCliff(110, 30, 1.3, rockMat);
  cliffL.rotation.y = Math.PI / 2;
  cliffL.position.set(-19, 13, -20);
  group.add(cliffL);
  const cliffR = makeCliff(110, 34, 4.1, rockMat);
  cliffR.rotation.y = -Math.PI / 2;
  cliffR.position.set(19, 15, -20);
  group.add(cliffR);
  const cliffB = makeCliff(90, 46, 7.7, rockMat);
  cliffB.position.set(0, 24, -46);
  group.add(cliffB);

  // Boulders
  const bGeo = new THREE.DodecahedronGeometry(1, 1);
  for (const [x, z, s] of [
    [-8.5, 2.5, 1.3],
    [9.0, 0.5, 1.6],
    [-11, -9, 2.2],
    [11.5, -11, 2.6],
    [7.5, 6.5, 1.1],
    [-6.8, -14, 1.4],
  ] as Array<[number, number, number]>) {
    const b = new THREE.Mesh(bGeo, rockMat);
    b.position.set(x, s * 0.45, z);
    b.scale.set(s, s * 0.75, s * 0.9);
    b.rotation.set(x, z, s);
    b.castShadow = true;
    b.receiveShadow = true;
    group.add(b);
  }

  // Excavation props
  const dig = new THREE.Group();
  const dirtMat = new THREE.MeshStandardMaterial({ color: "#7a5c40", roughness: 1 });
  for (const [x, z, r, h] of [
    [5.6, -2.2, 1.5, 1.1],
    [-5.8, -3.0, 1.2, 0.8],
    [7.4, -6.5, 1.8, 1.3],
  ] as Array<[number, number, number, number]>) {
    const pile = new THREE.Mesh(new THREE.ConeGeometry(r, h, 18, 3), dirtMat);
    pile.position.set(x, h / 2, z);
    pile.castShadow = true;
    pile.receiveShadow = true;
    dig.add(pile);
  }
  const barrow = buildWheelbarrow(woodMat, metalMat);
  barrow.position.set(3.55, 0, 0.2);
  barrow.rotation.y = 2.6;
  dig.add(barrow);
  for (let i = 0; i < 3; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 2.6), woodMat);
    plank.position.set(-3.6 + i * 0.32, 0.03, -1.2);
    plank.rotation.y = 0.4;
    plank.receiveShadow = true;
    dig.add(plank);
  }
  group.add(dig);

  // Funnel analogy prop
  const funnelWaterMat = new THREE.MeshStandardMaterial({
    color: "#8fc3cc",
    emissive: new THREE.Color("#3f6f78"),
    roughness: 0.08,
    metalness: 0,
  });
  const funnel = buildFunnelProp(metalMat, woodMat, funnelWaterMat);
  funnel.group.position.copy(FUNNEL_POS);
  group.add(funnel.group);

  const rain = createRain(2400);
  group.add(rain.lines);

  // Lights
  const sun = new THREE.DirectionalLight("#fff0d6", 3.1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 140;
  sun.shadow.camera.left = -16;
  sun.shadow.camera.right = 16;
  sun.shadow.camera.top = 16;
  sun.shadow.camera.bottom = -16;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 2.2;
  group.add(sun);
  group.add(sun.target);
  const hemi = new THREE.HemisphereLight("#a9c8ec", "#b99a74", 1.15);
  group.add(hemi);
  const keyLightPos = new THREE.Vector3();

  const setState = (s: TanksState) => {
    const look = WEATHER_LOOKS[s.weather];
    sky.setColors(look.skyTop, look.skyHorizon);
    const dir = new THREE.Vector3(...look.sunDir).normalize();
    sun.target.position.set(0, 0, -4);
    sun.position.copy(sun.target.position).addScaledVector(dir, 60);
    keyLightPos.copy(sun.position);
    sun.color.set(look.sunColor);
    sun.intensity = look.sunIntensity;
    hemi.color.set(look.hemiSky);
    hemi.groundColor.set(look.hemiGround);
    hemi.intensity = look.hemiIntensity + s.lightning * 4.5;

    tankWater.mesh.visible = s.water > -TANK_DEPTH + 0.02 && s.mud < s.water;
    tankWater.mesh.position.y = Math.min(s.water, PARAPET_H - 0.12);
    tankWater.update(s.frame);
    mud.visible = s.mud > -TANK_DEPTH + 0.02;
    mud.position.y = Math.min(s.mud, PARAPET_H);
    const over = s.mud - PARAPET_H;
    mound.visible = over > 0.01;
    mound.scale.set(1, 1, Math.max(0.01, over * 1.2));
    debris.visible = over > 0.3;
    debris.children.forEach((c, i) => {
      c.position.y = Math.max(0, over * 0.8) * (0.6 + hash2(i, 9) * 0.4) + 0.05;
    });

    flowMat.opacity = 0.9 * s.inflow;
    chanWater.visible = fall.visible = s.inflow > 0.01;
    streamTex.offset.y = s.frame * 0.06;
    const fallTop = PARAPET_H + 0.1;
    const fallBot = Math.max(-TANK_DEPTH, Math.min(s.water, PARAPET_H - 0.12));
    fall.scale.y = Math.max(0.01, fallTop - fallBot);
    fall.position.y = (fallTop + fallBot) / 2;

    dig.visible = s.dig;
    funnel.group.visible = s.funnel;
    funnel.stream.scale.y = 1 + Math.sin(s.frame * 0.9) * 0.05;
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
