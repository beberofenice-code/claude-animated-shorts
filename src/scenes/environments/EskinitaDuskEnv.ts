// Detailed 3D Dusk Filipino Side-Street ("Eskinita") Environment (ZERO environment outlines, 100% PBR).
// Features: shuttered corner karinderya with rusty roll-up door + hanging "SARADO NGAYONG ARAW" sign,
// weathered two-storey shophouses with corrugated "yero" roofs, concrete electric post with sagging wires
// and a warm sodium street lamp, a narrow cinderblock alley strung with glowing bulbs that leads to the
// small glowing kainan at the far end, puddled asphalt, plastic crates, a bench, drums and potted plants,
// all under a vivid indigo-to-amber dusk sky with long low-sun 3D shadows.
import * as THREE from "three";
import {
  createCinderBlockPBR,
  createConcreteFloorPBR,
  createCorrugatedSheetPBR,
  createPaintedWallPBR,
  createRustedMetalPBR,
  createSignTexture,
  createWoodPlankPBR,
} from "../pbrTextures";
import { BuiltEnvironment } from "./GarageEnv";

/** World X of the shuttered favourite karinderya roll-up door center. */
export const ESKINITA_SHUTTER_X = -1.2;
/** World X of the narrow alley center (leads toward the hidden kainan). */
export const ESKINITA_ALLEY_X = 2.5;
/** World Z of the glowing kainan facade at the far end of the alley. */
export const ESKINITA_KAINAN_Z = -9.2;
/** Raised sidewalk / alley floor height (road is at y = 0). */
export const ESKINITA_SIDEWALK_Y = 0.12;

function buildDuskSky(): THREE.Mesh {
  const geo = new THREE.SphereGeometry(70, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color("#141738") },
      uMid: { value: new THREE.Color("#4a3a74") },
      uHor: { value: new THREE.Color("#d7824f") },
      uGlow: { value: new THREE.Color("#ffc67c") },
    },
    vertexShader: /* glsl */ `
      varying vec3 vP;
      void main() {
        vP = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop, uMid, uHor, uGlow;
      varying vec3 vP;
      void main() {
        vec3 d = normalize(vP);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 c = mix(uHor, uMid, smoothstep(0.0, 0.22, h));
        c = mix(c, uTop, smoothstep(0.18, 0.7, h));
        float sun = pow(max(0.0, dot(d, normalize(vec3(-0.78, 0.07, -0.6)))), 22.0);
        c += uGlow * sun * 0.95;
        // Faint cloud streaks near the horizon
        float streak = smoothstep(0.02, 0.09, h) * (1.0 - smoothstep(0.09, 0.2, h));
        c += vec3(0.08, 0.05, 0.06) * streak * (0.5 + 0.5 * sin(d.x * 9.0 + d.z * 4.0));
        gl_FragColor = vec4(c, 1.0);
      }
    `,
  });
  const m = new THREE.Mesh(geo, mat);
  m.name = "dusk_sky";
  return m;
}

export function buildEskinitaDuskEnvironment(): BuiltEnvironment {
  const group = new THREE.Group();
  group.name = "env_eskinita_dusk";
  const disposables: Array<{ dispose: () => void }> = [];
  const pushPBR = (s: { map: THREE.Texture; roughnessMap: THREE.Texture; normalMap: THREE.Texture }) =>
    disposables.push(s.map, s.roughnessMap, s.normalMap);

  const asphalt = createConcreteFloorPBR(6, 3);
  const pavement = createConcreteFloorPBR(5, 2);
  const cinder = createCinderBlockPBR("#4b4a4f", 3, 2);
  const cinderAlley = createCinderBlockPBR("#3f3e45", 4, 2);
  const wallYellow = createPaintedWallPBR("#c9a75e", 3, 2);
  const wallTeal = createPaintedWallPBR("#6f9d93", 3, 2);
  const wallGrey = createPaintedWallPBR("#8d8c84", 3, 2);
  const wallMint = createPaintedWallPBR("#8fc3ad", 2, 2);
  const rust = createRustedMetalPBR("#7a8791", "#6a371b", 1, 1, 7731);
  const rustGate = createRustedMetalPBR("#3f4a52", "#5a2e16", 1, 1, 919);
  const yero = createCorrugatedSheetPBR("#8d9aa3", 3, 1);
  const wood = createWoodPlankPBR("#6c4830", "#3d2516", 2, 2);
  [asphalt, pavement, cinder, cinderAlley, wallYellow, wallTeal, wallGrey, wallMint, rust, rustGate, yero, wood].forEach(
    pushPBR
  );

  const mkStd = (
    pbr: { map: THREE.Texture; roughnessMap: THREE.Texture; normalMap: THREE.Texture },
    extra: Partial<THREE.MeshStandardMaterialParameters> = {},
    normal = 0.7
  ) =>
    new THREE.MeshStandardMaterial({
      map: pbr.map,
      roughnessMap: pbr.roughnessMap,
      normalMap: pbr.normalMap,
      normalScale: new THREE.Vector2(normal, normal),
      roughness: 0.8,
      ...extra,
    });

  // 0. Dusk sky dome
  group.add(buildDuskSky());

  // 1. Asphalt road (y = 0) + raised concrete sidewalk + curb
  const roadMat = mkStd(asphalt, { color: "#4f5256", roughness: 0.78 }, 0.9);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(70, 30), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, 8);
  road.receiveShadow = true;
  group.add(road);

  // Faded road paint line
  const paintLine = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 0.14),
    new THREE.MeshStandardMaterial({ color: "#c8b56a", roughness: 0.9 })
  );
  paintLine.rotation.x = -Math.PI / 2;
  paintLine.position.set(-4, 0.003, 4.6);
  group.add(paintLine);

  // Puddles reflecting the warm lamps & sky
  const puddleMat = new THREE.MeshPhysicalMaterial({
    color: "#1c222c",
    roughness: 0.04,
    metalness: 0.25,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.2,
    transparent: true,
    opacity: 0.86,
  });
  for (const [px, pz, sx, sz] of [
    [-1.6, 2.4, 2.4, 1.1],
    [2.2, 3.6, 1.6, 0.8],
    [-5.0, 1.9, 1.3, 0.7],
  ]) {
    const geo = new THREE.CircleGeometry(0.5, 28);
    geo.scale(sx, sz, 1);
    const puddle = new THREE.Mesh(geo, puddleMat);
    puddle.rotation.x = -Math.PI / 2;
    puddle.position.set(px, 0.006, pz);
    group.add(puddle);
  }

  const paveMat = mkStd(pavement, { color: "#9d9b95", roughness: 0.86 }, 0.6);
  const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(26, ESKINITA_SIDEWALK_Y, 3.1), paveMat);
  sidewalk.position.set(0, ESKINITA_SIDEWALK_Y / 2, -0.65);
  sidewalk.receiveShadow = true;
  sidewalk.castShadow = true;
  group.add(sidewalk);

  // 2. Shophouse row (facades at z = -2.2, ground floor height 3.2, second storey to 6.0)
  const yellowMat = mkStd(wallYellow, { roughness: 0.88 }, 0.5);
  const tealMat = mkStd(wallTeal, { roughness: 0.88 }, 0.5);
  const greyMat = mkStd(wallGrey, { roughness: 0.9 }, 0.5);
  const cinderMat = mkStd(cinder, { roughness: 0.92 }, 0.8);
  const yeroMat = mkStd(yero, { color: "#9aa5ad", roughness: 0.55, metalness: 0.45 }, 1.1);
  const woodMat = mkStd(wood, { roughness: 0.65 }, 0.8);
  const darkMetal = new THREE.MeshStandardMaterial({ color: "#2a2d33", roughness: 0.5, metalness: 0.6 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: "#8a8a86", roughness: 0.9 });
  const glassDark = new THREE.MeshPhysicalMaterial({
    color: "#1a2433",
    roughness: 0.08,
    metalness: 0.2,
    clearcoat: 0.8,
    envMapIntensity: 1.6,
  });
  const litWindowMat = new THREE.MeshStandardMaterial({
    color: "#ffe6b8",
    emissive: "#ffb85c",
    emissiveIntensity: 2.6,
    roughness: 0.3,
  });

  const facadeZ = -2.2;
  const addBlock = (cx: number, w: number, y0: number, y1: number, depth: number, mat: THREE.Material) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, y1 - y0, depth), mat);
    b.position.set(cx, (y0 + y1) / 2, facadeZ - depth / 2);
    b.castShadow = true;
    b.receiveShadow = true;
    group.add(b);
    return b;
  };
  const addRoof = (cx: number, w: number, yTop: number, depth: number, tilt = 0.14) => {
    const r = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.05, depth + 0.6), yeroMat);
    r.position.set(cx, yTop, facadeZ - depth / 2 + 0.1);
    r.rotation.x = tilt;
    r.castShadow = true;
    r.receiveShadow = true;
    group.add(r);
  };
  const addWindow = (x: number, y: number, w: number, h: number, lit: boolean, z = facadeZ + 0.02) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.08), darkMetal);
    frame.position.set(x, y, z);
    group.add(frame);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lit ? litWindowMat : glassDark);
    pane.position.set(x, y, z + 0.045);
    group.add(pane);
    // Window grille bars
    for (let i = -1; i <= 1; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.02, h, 0.02), darkMetal);
      bar.position.set(x + (i * w) / 3, y, z + 0.06);
      group.add(bar);
    }
  };

  // Unit B (far left): teal sari-sari store with wooden door & barred window
  addBlock(-4.9, 4.0, 0, 3.2, 5, tealMat);
  addBlock(-4.9, 4.0, 3.2, 5.9, 5, greyMat);
  addRoof(-4.9, 4.0, 5.95, 5);
  addWindow(-5.8, 1.7, 1.0, 0.9, true);
  addWindow(-4.3, 4.5, 0.9, 1.0, false);
  const woodDoor = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.1, 0.08), woodMat);
  woodDoor.position.set(-3.9, ESKINITA_SIDEWALK_Y + 1.05, facadeZ + 0.04);
  woodDoor.castShadow = true;
  group.add(woodDoor);

  // Unit A: the favourite karinderya (yellow, shuttered!)
  addBlock(ESKINITA_SHUTTER_X, 3.0, 0, 3.2, 5, yellowMat);
  addBlock(ESKINITA_SHUTTER_X, 3.0, 3.2, 6.0, 5, yellowMat);
  addRoof(ESKINITA_SHUTTER_X, 3.0, 6.05, 5, 0.1);
  addWindow(ESKINITA_SHUTTER_X - 0.7, 4.6, 0.9, 1.0, false);
  addWindow(ESKINITA_SHUTTER_X + 0.7, 4.6, 0.9, 1.0, true);

  // Rusty roll-up shutter (recessed) with horizontal slat grooves
  const shutterMat = mkStd(rust, { roughness: 0.7, metalness: 0.55 }, 1.0);
  const shutter = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.3, 0.06), shutterMat);
  shutter.position.set(ESKINITA_SHUTTER_X, ESKINITA_SIDEWALK_Y + 1.15, facadeZ + 0.06);
  shutter.receiveShadow = true;
  shutter.castShadow = true;
  group.add(shutter);
  const grooveMat = new THREE.MeshStandardMaterial({ color: "#2b2a2c", roughness: 0.8, metalness: 0.4 });
  for (let i = 0; i < 17; i++) {
    const g = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.016, 0.02), grooveMat);
    g.position.set(ESKINITA_SHUTTER_X, ESKINITA_SIDEWALK_Y + 0.14 + i * 0.13, facadeZ + 0.095);
    group.add(g);
  }
  // Shutter housing box + faded signboard above
  const housing = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.26, 0.3), shutterMat);
  housing.position.set(ESKINITA_SHUTTER_X, ESKINITA_SIDEWALK_Y + 2.42, facadeZ + 0.15);
  housing.castShadow = true;
  group.add(housing);
  const boardTex = createSignTexture(["LUTONG BAHAY", "KARINDERYA"], {
    width: 1024,
    height: 256,
    bg: "#d8402f",
    fg: "#fff3d6",
    border: "#f6e2a8",
    fontPx: 92,
    worn: true,
  });
  disposables.push(boardTex);
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(2.7, 0.62, 0.06),
    new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.75 })
  );
  board.position.set(ESKINITA_SHUTTER_X, ESKINITA_SIDEWALK_Y + 2.92, facadeZ + 0.05);
  board.castShadow = true;
  group.add(board);

  // Corrugated awning over the shutter
  const awning = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.04, 1.1), yeroMat);
  awning.position.set(ESKINITA_SHUTTER_X, ESKINITA_SIDEWALK_Y + 2.62, facadeZ + 0.62);
  awning.rotation.x = 0.22;
  awning.castShadow = true;
  awning.receiveShadow = true;
  group.add(awning);
  for (const ax of [-1.3, 1.3]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.15, 8), darkMetal);
    strut.position.set(ESKINITA_SHUTTER_X + ax, ESKINITA_SIDEWALK_Y + 2.66, facadeZ + 0.62);
    strut.rotation.x = Math.PI / 2 - 0.22;
    group.add(strut);
  }

  // Hanging "SARADO NGAYONG ARAW" sign on a chain (slightly tilted)
  const saradoTex = createSignTexture(["SARADO", "NGAYONG ARAW"], {
    width: 512,
    height: 320,
    bg: "#f3ead6",
    fg: "#1d1a17",
    border: "#b4322a",
    fontPx: 70,
    worn: true,
  });
  disposables.push(saradoTex);
  const sarado = new THREE.Group();
  sarado.position.set(ESKINITA_SHUTTER_X + 0.1, ESKINITA_SIDEWALK_Y + 1.62, facadeZ + 0.16);
  sarado.rotation.z = -0.06;
  const saradoBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.46, 0.02),
    new THREE.MeshStandardMaterial({ map: saradoTex, roughness: 0.8 })
  );
  saradoBoard.castShadow = true;
  sarado.add(saradoBoard);
  for (const cx of [-0.28, 0.28]) {
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.5, 6), darkMetal);
    chain.position.set(cx, 0.48, 0);
    sarado.add(chain);
  }
  group.add(sarado);

  // Unit C: narrow gate house between karinderya and alley (x 0.3..1.6)
  addBlock(0.95, 1.3, 0, 3.2, 5, cinderMat);
  addBlock(0.95, 1.3, 3.2, 5.4, 5, greyMat);
  addRoof(0.95, 1.3, 5.45, 5);
  const gate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.2, 0.05), mkStd(rustGate, { metalness: 0.6, roughness: 0.6 }, 1.0));
  gate.position.set(0.95, ESKINITA_SIDEWALK_Y + 1.1, facadeZ + 0.03);
  gate.castShadow = true;
  group.add(gate);
  addWindow(0.95, 4.3, 0.7, 0.8, true);

  // Unit D (right of alley): cinderblock house with yero roof & lit window
  addBlock(5.6, 4.4, 0, 3.4, 5, cinderMat);
  addBlock(5.6, 4.4, 3.4, 5.6, 5, tealMat);
  addRoof(5.6, 4.4, 5.65, 5);
  addWindow(4.6, 1.9, 1.1, 0.9, false);
  addWindow(6.3, 4.5, 0.9, 0.9, true);
  addWindow(4.6, 4.5, 0.9, 0.9, false);

  // 3. The Alley (x 1.6..3.4) to the kainan: raised floor, cinderblock walls, pipes, string lights
  const alleyFloor = new THREE.Mesh(new THREE.BoxGeometry(1.8, ESKINITA_SIDEWALK_Y, 7.6), paveMat);
  alleyFloor.position.set(ESKINITA_ALLEY_X, ESKINITA_SIDEWALK_Y / 2, facadeZ - 3.8 + 0.3);
  alleyFloor.receiveShadow = true;
  group.add(alleyFloor);

  const alleyWallMat = mkStd(cinderAlley, { roughness: 0.92 }, 0.9);
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 3.6), alleyWallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(1.6, 1.8 + ESKINITA_SIDEWALK_Y, facadeZ - 3.7 + 0.3);
  leftWall.receiveShadow = true;
  group.add(leftWall);
  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 3.6), alleyWallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(3.4, 1.8 + ESKINITA_SIDEWALK_Y, facadeZ - 3.7 + 0.3);
  rightWall.receiveShadow = true;
  group.add(rightWall);

  const pvcMat = new THREE.MeshStandardMaterial({ color: "#c9c3b4", roughness: 0.6 });
  for (const [px, pz] of [
    [1.66, -4.2],
    [3.34, -6.3],
    [1.66, -7.8],
  ]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.4, 10), pvcMat);
    pipe.position.set(px, 1.8, pz);
    pipe.castShadow = true;
    group.add(pipe);
  }

  // Zig-zag string lights (warm HDR bulbs -> bokeh dots)
  const bulbMat = new THREE.MeshStandardMaterial({
    color: "#fff1d0",
    emissive: "#ffcf7a",
    emissiveIntensity: 5.0,
    roughness: 0.3,
  });
  const wireMat = new THREE.MeshStandardMaterial({ color: "#111111", roughness: 0.9 });
  let prev: THREE.Vector3 | null = null;
  for (let i = 0; i < 11; i++) {
    const z = facadeZ - 0.6 - i * 0.62;
    const x = i % 2 === 0 ? 1.78 : 3.22;
    const p = new THREE.Vector3(x, 2.7 + ESKINITA_SIDEWALK_Y + Math.sin(i * 1.3) * 0.05, z);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), bulbMat);
    bulb.position.copy(p);
    group.add(bulb);
    if (prev) {
      const mid = prev.clone().add(p).multiplyScalar(0.5);
      mid.y -= 0.12;
      const curve = new THREE.CatmullRomCurve3([prev, mid, p]);
      const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.006, 5, false), wireMat);
      group.add(wire);
    }
    prev = p;
  }

  // 4. The small kainan at the end of the alley (mint facade, glowing door & window, lit sign)
  const kainanZ = ESKINITA_KAINAN_Z;
  const mintMat = mkStd(wallMint, { roughness: 0.85 }, 0.5);
  const kainanWall = new THREE.Mesh(new THREE.BoxGeometry(1.8, 3.2, 0.4), mintMat);
  kainanWall.position.set(ESKINITA_ALLEY_X, 1.6 + ESKINITA_SIDEWALK_Y, kainanZ - 0.2);
  kainanWall.receiveShadow = true;
  group.add(kainanWall);
  const doorGlowMat = new THREE.MeshStandardMaterial({
    color: "#fff0d2",
    emissive: "#ffd39a",
    emissiveIntensity: 1.7,
    roughness: 0.4,
  });
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 2.0), doorGlowMat);
  door.position.set(ESKINITA_ALLEY_X, ESKINITA_SIDEWALK_Y + 1.0, kainanZ + 0.012);
  group.add(door);
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.02, 2.1, 0.05), woodMat);
  doorFrame.position.set(ESKINITA_ALLEY_X, ESKINITA_SIDEWALK_Y + 1.05, kainanZ - 0.02);
  group.add(doorFrame);
  const kWin = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.5), doorGlowMat);
  kWin.position.set(ESKINITA_ALLEY_X + 0.62, ESKINITA_SIDEWALK_Y + 1.5, kainanZ + 0.012);
  group.add(kWin);
  const kainanSignTex = createSignTexture(["KAINAN"], {
    width: 512,
    height: 192,
    bg: "#fff2c6",
    fg: "#b8301f",
    border: "#b8301f",
    fontPx: 110,
  });
  disposables.push(kainanSignTex);
  const kainanSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.46, 0.06),
    new THREE.MeshStandardMaterial({
      map: kainanSignTex,
      emissiveMap: kainanSignTex,
      emissive: "#ffffff",
      emissiveIntensity: 1.25,
      roughness: 0.5,
    })
  );
  kainanSign.position.set(ESKINITA_ALLEY_X, ESKINITA_SIDEWALK_Y + 2.5, kainanZ + 0.05);
  group.add(kainanSign);
  const porchBulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), bulbMat);
  porchBulb.position.set(ESKINITA_ALLEY_X, ESKINITA_SIDEWALK_Y + 2.2, kainanZ + 0.25);
  group.add(porchBulb);

  // 5. Concrete electric post with crossarm, sagging wires & warm sodium street lamp
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 6.8, 14), concreteMat);
  post.position.set(2.9, 3.4, 1.3);
  post.castShadow = true;
  post.receiveShadow = true;
  group.add(post);
  const crossarm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.1), concreteMat);
  crossarm.position.set(2.9, 6.1, 1.3);
  group.add(crossarm);
  const insulatorMat = new THREE.MeshStandardMaterial({ color: "#d8d2c0", roughness: 0.5 });
  for (const ix of [-0.6, 0, 0.6]) {
    const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.14, 8), insulatorMat);
    ins.position.set(2.9 + ix, 6.22, 1.3);
    group.add(ins);
    const wA = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-14, 6.3 + ix * 0.1, 1.2 + ix * 0.1),
      new THREE.Vector3(-5, 5.75 + ix * 0.1, 1.25 + ix * 0.1),
      new THREE.Vector3(2.9 + ix, 6.28, 1.3),
      new THREE.Vector3(10, 5.9 + ix * 0.1, 1.35 + ix * 0.1),
      new THREE.Vector3(18, 6.4 + ix * 0.1, 1.4 + ix * 0.1),
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(wA, 40, 0.012, 5, false), wireMat));
  }
  const transformer = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.55, 14), darkMetal);
  transformer.position.set(3.18, 5.3, 1.3);
  transformer.castShadow = true;
  group.add(transformer);
  // Lamp arm over the road
  const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 8), darkMetal);
  lampArm.position.set(2.9, 4.25, 1.85);
  lampArm.rotation.x = Math.PI / 2 - 0.18;
  group.add(lampArm);
  const lampHead = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.26), darkMetal);
  lampHead.position.set(2.9, 4.3, 2.4);
  lampHead.castShadow = true;
  group.add(lampHead);
  const sodiumMat = new THREE.MeshStandardMaterial({
    color: "#ffe2b0",
    emissive: "#ffa94a",
    emissiveIntensity: 6.0,
    roughness: 0.3,
  });
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 12), sodiumMat);
  lampBulb.scale.set(1.6, 0.6, 1.0);
  lampBulb.position.set(2.9, 4.21, 2.4);
  group.add(lampBulb);

  // 6. Street clutter: bench, plastic crates, drum, potted plants, trash bin
  const bench = new THREE.Group();
  bench.position.set(-5.0, ESKINITA_SIDEWALK_Y, -1.75);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.4), woodMat);
  seat.position.y = 0.46;
  seat.castShadow = true;
  seat.receiveShadow = true;
  bench.add(seat);
  for (const bx of [-0.62, 0.62]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.36), woodMat);
    leg.position.set(bx, 0.22, 0);
    leg.castShadow = true;
    bench.add(leg);
  }
  group.add(bench);

  const crateColors = ["#b8322a", "#2850a0", "#2e8b57"];
  for (let i = 0; i < 3; i++) {
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.3, 0.36),
      new THREE.MeshPhysicalMaterial({ color: crateColors[i], roughness: 0.45, clearcoat: 0.3 })
    );
    crate.position.set(0.3 + (i === 2 ? 0.04 : 0), ESKINITA_SIDEWALK_Y + 0.15 + i * 0.3, -1.7 + (i === 2 ? -0.02 : 0));
    crate.rotation.y = i * 0.12;
    crate.castShadow = true;
    crate.receiveShadow = true;
    group.add(crate);
  }

  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.29, 0.29, 0.88, 20),
    new THREE.MeshStandardMaterial({ color: "#274d8c", roughness: 0.55, metalness: 0.35 })
  );
  drum.position.set(4.1, ESKINITA_SIDEWALK_Y + 0.44, -1.7);
  drum.castShadow = true;
  drum.receiveShadow = true;
  group.add(drum);

  const potMat = new THREE.MeshStandardMaterial({ color: "#a65a37", roughness: 0.85 });
  const leafMat = new THREE.MeshStandardMaterial({ color: "#3f7a36", roughness: 0.75 });
  for (const [px, pz, s] of [
    [1.35, -1.95, 1.0],
    [3.62, -1.95, 1.15],
    [-2.95, -1.85, 0.9],
  ]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.17 * s, 0.13 * s, 0.3 * s, 14), potMat);
    pot.position.set(px, ESKINITA_SIDEWALK_Y + 0.15 * s, pz);
    pot.castShadow = true;
    group.add(pot);
    const leaves = new THREE.Mesh(new THREE.SphereGeometry(0.3 * s, 14, 10), leafMat);
    leaves.scale.set(1.0, 1.25, 1.0);
    leaves.position.set(px, ESKINITA_SIDEWALK_Y + 0.62 * s, pz);
    leaves.castShadow = true;
    group.add(leaves);
  }

  const bin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.17, 0.6, 16),
    new THREE.MeshStandardMaterial({ color: "#4f7a3c", roughness: 0.6 })
  );
  bin.position.set(-2.55, ESKINITA_SIDEWALK_Y + 0.3, -1.75);
  bin.castShadow = true;
  group.add(bin);

  // 7. Distant skyline silhouettes with scattered lit windows (visible above the roofline)
  const farMat = new THREE.MeshStandardMaterial({ color: "#2a2740", roughness: 0.95 });
  const farWin = new THREE.MeshStandardMaterial({ color: "#ffd9a0", emissive: "#ffb866", emissiveIntensity: 2.2 });
  for (const [fx, fz, fw, fh] of [
    [-9, -16, 5, 9],
    [-2, -18, 6, 12],
    [6, -17, 5, 8],
    [12, -15, 4, 10],
  ]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 4), farMat);
    b.position.set(fx, fh / 2, fz);
    group.add(b);
    for (let i = 0; i < 6; i++) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.5), farWin);
      w.position.set(fx - fw / 2 + 0.6 + (i % 3) * (fw / 3), 3 + Math.floor(i / 3) * 2.6 + (fx % 2), fz + 2.01);
      group.add(w);
    }
  }

  // 8. Lighting: low golden dusk key from the left-front (long shadows), indigo sky fill, warm practicals
  const keyLightPos = new THREE.Vector3(-7.5, 4.2, 6.5);
  const sun = new THREE.DirectionalLight("#ffb478", 2.7);
  sun.position.copy(keyLightPos);
  sun.target.position.set(0.5, 0.4, -1.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 32;
  sun.shadow.camera.left = -9;
  sun.shadow.camera.right = 9;
  sun.shadow.camera.top = 9;
  sun.shadow.camera.bottom = -9;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 2.4;
  group.add(sun);
  group.add(sun.target);

  const hemi = new THREE.HemisphereLight("#5c66b0", "#3a2a26", 1.3);
  group.add(hemi);

  const blueFill = new THREE.DirectionalLight("#6b7fd4", 0.55);
  blueFill.position.set(4, 3, 10);
  group.add(blueFill);

  const sodium = new THREE.PointLight("#ffa64a", 26, 15, 1.5);
  sodium.position.set(2.9, 4.05, 2.4);
  group.add(sodium);

  const kainanGlow = new THREE.PointLight("#ffc27c", 14, 7.5, 1.6);
  kainanGlow.position.set(ESKINITA_ALLEY_X, ESKINITA_SIDEWALK_Y + 1.4, kainanZ + 0.7);
  group.add(kainanGlow);

  const stringGlow = new THREE.PointLight("#ffbb70", 8, 6.5, 1.6);
  stringGlow.position.set(ESKINITA_ALLEY_X, 2.4, -5.6);
  group.add(stringGlow);

  // Second street lamp (left) so the road & sidewalk in front of the shuttered karinderya read clearly
  const sodium2 = new THREE.PointLight("#ffa858", 20, 13, 1.5);
  sodium2.position.set(-4.4, 4.0, 2.2);
  group.add(sodium2);
  const lamp2Arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 8), darkMetal);
  lamp2Arm.position.set(-4.4, 4.25, 1.75);
  lamp2Arm.rotation.x = Math.PI / 2 - 0.18;
  group.add(lamp2Arm);
  const lamp2Head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.26), darkMetal);
  lamp2Head.position.set(-4.4, 4.3, 2.2);
  group.add(lamp2Head);
  const lamp2Bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 12), sodiumMat);
  lamp2Bulb.scale.set(1.6, 0.6, 1.0);
  lamp2Bulb.position.set(-4.4, 4.21, 2.2);
  group.add(lamp2Bulb);
  const post2 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 6.8, 14), concreteMat);
  post2.position.set(-4.4, 3.4, 1.3);
  post2.castShadow = true;
  group.add(post2);

  const litWindowGlow = new THREE.PointLight("#ffb866", 5, 5, 1.8);
  litWindowGlow.position.set(-5.8, 1.7, -1.6);
  group.add(litWindowGlow);

  return {
    group,
    keyLightPos,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
