// Detailed 3D Night-Time Philippine Barangay Street with an Old Stone Well under a Full Moon
// (psychological-horror mood for "Ang Barangay na Nakalimot"; ZERO environment outlines, 100% PBR).
// Features: indigo gradient sky dome with HDR blooming full moon, ~300 stars and faint cloud wisps,
// packed dirt road with tire ruts, hero stacked-stone WELL with askew plank cover, carved wooden
// inscription ("HUWAG NINYONG HAYAANG / MAALALA NAMIN KAYO"), rusty yero roof, rope + tin bucket,
// barangay hall with warm lit window, concrete electric poles with sagging wires and a greenish
// fluorescent street lamp, nipa hut on bamboo stilts, far concrete house, leaning coconut palm,
// foreground banana plant and bamboo fence, and a cool moon key light casting long 3D shadows.
//
// World conventions: ground plane at y = 0; characters stand near (-0.6, 0, 0.3) and (0.5, 0, 0.4);
// cameras sit at z = 2..5 looking toward -z. Important dressing kept within about +/-2.5 m of x.
import * as THREE from "three";
import { PBRMapSet, createCanyonDirtPBR, createPaintedWallPBR, createWoodPlankPBR } from "../pbrTextures";
import {
  createBambooPolePBR,
  createBananaLeafTexture,
  createCarvedInscriptionPBR,
  createCloudWispTexture,
  createCorrugatedMetalPBR,
  createDirtRoadPBR,
  createPaintedSignTexture,
  createPalmFrondTexture,
  createSawaliPBR,
  createStackedStonePBR,
} from "../pbrTexturesBarangay";
import { BuiltEnvironment } from "./GarageEnv";

/** World center of the hero well (ring radius 0.62 m, ring top y = 0.85 m). */
export const BARANGAY_WELL_CENTER = new THREE.Vector3(0.95, 0, -1.35);
export const BARANGAY_WELL_RADIUS = 0.62;
export const BARANGAY_WELL_TOP_Y = 0.85;

type Disposable = { dispose: () => void };

function pushSet(disposables: Disposable[], set: PBRMapSet) {
  disposables.push(set.map, set.roughnessMap, set.normalMap);
}

/** Clone a PBR set with a different UV repeat (shares the canvas source, only tiling differs). */
function cloneSet(disposables: Disposable[], set: PBRMapSet, repX: number, repY: number): PBRMapSet {
  const cloneOne = (t: THREE.CanvasTexture) => {
    const c = t.clone() as THREE.CanvasTexture;
    c.repeat.set(repX, repY);
    c.needsUpdate = true;
    disposables.push(c);
    return c;
  };
  return { map: cloneOne(set.map), roughnessMap: cloneOne(set.roughnessMap), normalMap: cloneOne(set.normalMap) };
}

/** Rotate a PBR set's UVs by 90 deg so plank seams run along the geometry's long (v) axis. */
function rotatedSet(set: PBRMapSet): PBRMapSet {
  for (const t of [set.map, set.roughnessMap, set.normalMap]) {
    t.center.set(0.5, 0.5);
    t.rotation = Math.PI / 2;
  }
  return set;
}

function pbrMaterial(set: PBRMapSet, opts: THREE.MeshStandardMaterialParameters = {}, normalScale = 0.9) {
  return new THREE.MeshStandardMaterial({
    map: set.map,
    roughnessMap: set.roughnessMap,
    normalMap: set.normalMap,
    normalScale: new THREE.Vector2(normalScale, normalScale),
    roughness: 0.9,
    ...opts,
  });
}

function shadowed<T extends THREE.Mesh>(m: T, cast = true, receive = true): T {
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

/** Night sky dome: near-black indigo zenith -> deep blue -> faint cool grey-teal horizon + soft moon halo. */
function buildNightSkyDome(moonDir: THREE.Vector3): THREE.Mesh {
  const skyGeo = new THREE.SphereGeometry(80, 40, 28);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color("#03040b") },
      uDeep: { value: new THREE.Color("#0a1430") },
      uHorizon: { value: new THREE.Color("#25353f") },
      uGlow: { value: new THREE.Color("#8fa5d8") },
      uMoonDir: { value: moonDir.clone().normalize() },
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
      uniform vec3 uDeep;
      uniform vec3 uHorizon;
      uniform vec3 uGlow;
      uniform vec3 uMoonDir;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, -0.05, 1.0);
        vec3 col = mix(uHorizon, uDeep, smoothstep(0.0, 0.16, h));
        col = mix(col, uZenith, smoothstep(0.12, 0.6, h));
        // Soft broad halo around the moon (kept well under bloom threshold)
        float d = max(dot(normalize(vDir), uMoonDir), 0.0);
        float halo = pow(d, 60.0) * 0.12 + pow(d, 400.0) * 0.2;
        col += uGlow * halo;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(skyGeo, skyMat);
  mesh.name = "sky";
  mesh.renderOrder = -100;
  return mesh;
}

/** ~300 small stars with slightly varied brightness/tint on the upper hemisphere. */
function buildStars(count = 300): THREE.Points {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  let seed = 4242;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    const theta = rnd() * Math.PI * 2;
    const y = 0.06 + Math.pow(rnd(), 0.8) * 0.9; // avoid the horizon band
    const r = Math.sqrt(1 - y * y);
    const R = 72;
    positions[i * 3] = Math.cos(theta) * r * R;
    positions[i * 3 + 1] = y * R;
    positions[i * 3 + 2] = Math.sin(theta) * r * R;
    const b = 0.35 + rnd() * 0.75;
    const warm = rnd() > 0.7;
    colors[i * 3] = b * (warm ? 1.0 : 0.85);
    colors[i * 3 + 1] = b * (warm ? 0.92 : 0.9);
    colors[i * 3 + 2] = b * (warm ? 0.78 : 1.0);
    sizes[i] = 0.35 + rnd() * 0.5;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.42,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    fog: false,
  });
  const pts = new THREE.Points(geo, mat);
  pts.name = "stars";
  return pts;
}

/** Hero prop: round stacked-stone well with plank cover, carved inscription, roof, rope and bucket. */
function buildWell(
  disposables: Disposable[],
  stoneMat: THREE.MeshStandardMaterial,
  darkWoodMat: THREE.MeshStandardMaterial,
  yeroRustMat: THREE.MeshStandardMaterial
): THREE.Group {
  const well = new THREE.Group();
  well.name = "well";

  const R = BARANGAY_WELL_RADIUS;
  const H = BARANGAY_WELL_TOP_Y;

  // Outer stacked-stone ring (slightly wider at the base)
  const ring = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(R, R + 0.05, H, 40, 1, true), stoneMat));
  ring.position.y = H * 0.5;
  well.add(ring);

  // Flat coping stones + dark inner shaft
  const copingMat = new THREE.MeshStandardMaterial({ color: "#5c5d58", roughness: 0.92 });
  const coping = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(R + 0.02, R + 0.02, 0.06, 40), copingMat));
  coping.position.y = H - 0.03;
  well.add(coping);
  const innerMat = new THREE.MeshStandardMaterial({ color: "#0a0b0c", roughness: 1.0, side: THREE.BackSide });
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.16, R - 0.16, H + 0.4, 32, 1, true), innerMat);
  inner.position.y = H - 0.2;
  well.add(inner);
  const shaftFloor = new THREE.Mesh(
    new THREE.CircleGeometry(R - 0.16, 32),
    new THREE.MeshStandardMaterial({ color: "#050607", roughness: 1 })
  );
  shaftFloor.rotation.x = -Math.PI / 2;
  shaftFloor.position.y = 0.02;
  well.add(shaftFloor);

  // Heavy old plank cover (6 separate boards, a little askew, one slightly lifted)
  const cover = new THREE.Group();
  cover.name = "well_cover";
  cover.position.y = H + 0.012;
  cover.rotation.y = THREE.MathUtils.degToRad(14);
  const boardT = 0.045;
  const boardW = 0.215;
  const nBoards = 6;
  for (let i = 0; i < nBoards; i++) {
    const x = (i - (nBoards - 1) / 2) * (boardW + 0.012);
    const halfLen = Math.sqrt(Math.max(0.05, (R + 0.08) ** 2 - x * x));
    const b = shadowed(new THREE.Mesh(new THREE.BoxGeometry(boardW, boardT, halfLen * 2 + 0.06), darkWoodMat));
    b.position.set(x, boardT * 0.5, (i % 2 === 0 ? 0.015 : -0.02) * (i - 2));
    b.rotation.y = (i - 2.5) * 0.012;
    if (i === nBoards - 1) {
      // Last board slid outward & slightly cocked, as if someone peeked inside
      b.position.x += 0.06;
      b.position.y += 0.012;
      b.rotation.z = 0.05;
    }
    cover.add(b);
  }
  // Two cross battens underneath-side visible at the ends
  for (const z of [-0.42, 0.42]) {
    const batten = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.035, 0.07), darkWoodMat));
    batten.position.set(0, boardT + 0.017, z);
    cover.add(batten);
  }
  well.add(cover);

  // Carved inscription board: propped on the cover and leaning back ~50 deg so cameras
  // at eye height (y 0.8..1.7) can read it; bottom edge rests at y ~0.89 on the planks.
  const inscriptionPBR = createCarvedInscriptionPBR(["HUWAG NINYONG HAYAANG", "MAALALA NAMIN KAYO"]);
  pushSet(disposables, inscriptionPBR);
  const inscMat = new THREE.MeshStandardMaterial({
    map: inscriptionPBR.map,
    roughnessMap: inscriptionPBR.roughnessMap,
    normalMap: inscriptionPBR.normalMap,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughness: 0.82,
  });
  const inscW = 0.9;
  const inscH = 0.28;
  const inscT = 0.022;
  const insc = shadowed(new THREE.Mesh(new THREE.BoxGeometry(inscW, inscH, inscT), inscMat));
  insc.name = "well_inscription";
  const tilt = THREE.MathUtils.degToRad(-38); // lean back away from the camera (+z)
  insc.rotation.set(tilt, THREE.MathUtils.degToRad(4), 0);
  // bottom edge of the leaned board sits on the plank tops (y = H + 0.012 + boardT + 0.035 batten)
  const restY = H + 0.012 + boardT + 0.006;
  insc.position.set(0.02, restY + (inscH * 0.5) * Math.cos(tilt) + 0.005, 0.1 - (inscH * 0.5) * Math.sin(-tilt));
  well.add(insc);
  // Small stone wedge propping the board from behind
  const wedge = shadowed(
    new THREE.Mesh(new THREE.DodecahedronGeometry(0.07, 0), new THREE.MeshStandardMaterial({ color: "#55564f", roughness: 0.95 }))
  );
  wedge.scale.set(1.3, 0.8, 1.0);
  wedge.position.set(0.0, restY + 0.05, -0.03);
  well.add(wedge);

  // Two weathered posts holding a small pitched yero roof
  const postX = 0.78;
  for (const sx of [-postX, postX]) {
    const post = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.1, 0.12), darkWoodMat));
    post.position.set(sx, 1.05, 0);
    post.rotation.y = sx > 0 ? 0.04 : -0.03;
    well.add(post);
    // Angled knee braces
    const brace = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.06), darkWoodMat));
    brace.position.set(sx - Math.sign(sx) * 0.18, 1.86, 0);
    brace.rotation.z = Math.sign(sx) * 0.7;
    well.add(brace);
  }
  // Crossbeam between the posts (windlass bar)
  const beam = shadowed(new THREE.Mesh(new THREE.BoxGeometry(postX * 2 + 0.2, 0.1, 0.1), darkWoodMat));
  beam.position.set(0, 2.0, 0);
  well.add(beam);
  const ridgeBeam = shadowed(new THREE.Mesh(new THREE.BoxGeometry(postX * 2 + 0.3, 0.08, 0.08), darkWoodMat));
  ridgeBeam.position.set(0, 2.41, 0);
  well.add(ridgeBeam);
  // Rafters from ridge down to eaves each side
  for (const sz of [-1, 1]) {
    for (const sx of [-postX, 0, postX]) {
      const rafter = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.8), darkWoodMat));
      rafter.position.set(sx, 2.27, sz * 0.36);
      rafter.rotation.x = -sz * 0.47;
      well.add(rafter);
    }
  }
  // Two rusty corrugated roof planes (ridge y 2.45 -> eaves ~2.1)
  const roofPitch = 0.47; // rad
  const roofLen = 0.72;
  for (const sz of [-1, 1]) {
    const roof = shadowed(new THREE.Mesh(new THREE.BoxGeometry(postX * 2 + 0.5, 0.025, roofLen), yeroRustMat));
    roof.position.set(0, 2.45 - (roofLen * 0.5) * Math.sin(roofPitch), sz * (roofLen * 0.5) * Math.cos(roofPitch));
    roof.rotation.x = -sz * roofPitch;
    well.add(roof);
  }

  // Thick frayed rope hanging from the crossbeam to the bucket handle
  const ropeMat = new THREE.MeshStandardMaterial({ color: "#8a6a44", roughness: 0.98 });
  const ropeTop = 1.95;
  const bucketY = 1.25;
  const bucketH = 0.27;
  const handleTop = bucketY + bucketH * 0.5 + 0.12;
  const ropeLen = ropeTop - handleTop;
  const rope = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, ropeLen, 10), ropeMat));
  rope.position.set(0.32, (ropeTop + handleTop) * 0.5, 0.0);
  rope.rotation.z = 0.02;
  well.add(rope);
  // Rope wraps around the beam
  const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.13, 16), ropeMat);
  coil.rotation.z = Math.PI / 2;
  coil.position.set(0.32, 2.0, 0);
  well.add(coil);
  // Rusty tin bucket
  const tinMat = new THREE.MeshStandardMaterial({ color: "#4e4a44", metalness: 0.7, roughness: 0.45 });
  const bucket = new THREE.Group();
  bucket.name = "well_bucket";
  bucket.position.set(0.32, bucketY, 0.0);
  const bucketBody = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.115, bucketH, 20, 1, true), tinMat));
  bucketBody.material = new THREE.MeshStandardMaterial({ color: "#4e4a44", metalness: 0.7, roughness: 0.45, side: THREE.DoubleSide });
  bucket.add(bucketBody);
  const bucketBottom = new THREE.Mesh(new THREE.CircleGeometry(0.115, 20), tinMat);
  bucketBottom.rotation.x = Math.PI / 2;
  bucketBottom.position.y = -bucketH * 0.5;
  bucket.add(bucketBottom);
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(0.13, 20),
    new THREE.MeshStandardMaterial({ color: "#0b1016", roughness: 0.08, metalness: 0.3 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = bucketH * 0.5 - 0.06;
  bucket.add(water);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.012, 8, 28), tinMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = bucketH * 0.5;
  bucket.add(rim);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.009, 8, 24, Math.PI), tinMat);
  handle.position.y = bucketH * 0.5;
  bucket.add(handle);
  // Rust blotches
  const rustMat = new THREE.MeshStandardMaterial({ color: "#3a2214", roughness: 0.98 });
  for (let k = 0; k < 3; k++) {
    const blot = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), rustMat);
    blot.scale.set(1.2, 1.8, 0.12);
    const a = k * 2.1 + 0.4;
    blot.position.set(Math.cos(a) * 0.135, -0.03 + k * 0.04, Math.sin(a) * 0.135);
    blot.lookAt(0, blot.position.y, 0);
    bucket.add(blot);
  }
  well.add(bucket);

  // Hanging kerosene lantern ("gasera") under the roof: warm practical lighting the inscription & bucket
  const lamp = new THREE.Group();
  lamp.name = "well_lamp";
  lamp.position.set(-0.52, 1.72, 0.12);
  const lampTin = new THREE.MeshStandardMaterial({ color: "#4a4440", metalness: 0.6, roughness: 0.5 });
  const hookWire = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.22, 6), lampTin);
  hookWire.position.y = 0.2;
  lamp.add(hookWire);
  const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.06, 12), lampTin);
  lampCap.position.y = 0.095;
  lamp.add(lampCap);
  const lampGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.055, 0.13, 12),
    new THREE.MeshStandardMaterial({ color: "#fff1cc", emissive: "#ffb257", emissiveIntensity: 3.2, roughness: 0.25 })
  );
  lamp.add(lampGlass);
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.05, 12), lampTin);
  lampBase.position.y = -0.09;
  lamp.add(lampBase);
  const lampLight = new THREE.PointLight("#ffb062", 4.2, 5.0, 1.8);
  lampLight.name = "well_lamp_light";
  lampLight.position.y = -0.02;
  lamp.add(lampLight);
  well.add(lamp);

  // Loose stones around the base
  const looseMat = new THREE.MeshStandardMaterial({ color: "#5a5b55", roughness: 0.96 });
  const looseGeo = new THREE.DodecahedronGeometry(0.09, 1);
  const stoneSpots: Array<[number, number, number, number]> = [
    [0.78, 0.35, 0.9, 0.4],
    [-0.74, 0.5, 0.75, 1.3],
    [0.3, 0.86, 1.1, 2.2],
    [-0.42, -0.78, 0.65, 0.9],
    [0.95, -0.2, 0.8, 2.9],
    [0.56, 0.62, 0.55, 1.7],
  ];
  for (const [x, z, s, ry] of stoneSpots) {
    const st = shadowed(new THREE.Mesh(looseGeo, looseMat));
    st.scale.set(s * 1.2, s * 0.72, s);
    st.position.set(x, 0.09 * s * 0.72, z);
    st.rotation.set(0.2, ry, 0.1);
    well.add(st);
  }
  // Damp dark earth patch around the well
  const dampMat = new THREE.MeshStandardMaterial({
    color: "#1d1a16",
    roughness: 0.6,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const damp = new THREE.Mesh(new THREE.CircleGeometry(1.15, 40), dampMat);
  damp.rotation.x = -Math.PI / 2;
  damp.position.y = 0.006;
  damp.receiveShadow = true;
  well.add(damp);

  return well;
}

/** Window: dark frame + warm emissive pane (blooms) + mullion cross; faces +z in local space. */
function buildLitWindow(w: number, h: number, emissiveHex = "#ffb45a", intensity = 3.0, lit = true): THREE.Group {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: "#2a2520", roughness: 0.8 });
  const paneMat = lit
    ? new THREE.MeshStandardMaterial({ color: "#ffd9a0", emissive: emissiveHex, emissiveIntensity: intensity, roughness: 0.3 })
    : new THREE.MeshStandardMaterial({ color: "#0b0f16", roughness: 0.2, metalness: 0.3 });
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), paneMat);
  pane.position.z = 0.012;
  g.add(pane);
  const ft = 0.06;
  for (const [x, y, bw, bh] of [
    [0, h * 0.5 + ft * 0.5, w + ft * 2, ft],
    [0, -h * 0.5 - ft * 0.5, w + ft * 2, ft],
    [-w * 0.5 - ft * 0.5, 0, ft, h],
    [w * 0.5 + ft * 0.5, 0, ft, h],
  ]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.08), frameMat);
    f.position.set(x, y, 0.03);
    g.add(f);
  }
  const mulV = new THREE.Mesh(new THREE.BoxGeometry(0.035, h, 0.03), frameMat);
  mulV.position.z = 0.03;
  g.add(mulV);
  const mulH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.035, 0.03), frameMat);
  mulH.position.z = 0.03;
  g.add(mulH);
  // Jalousie slats hint
  const slatMat = new THREE.MeshStandardMaterial({ color: "#8a6a3a", roughness: 0.7, transparent: true, opacity: 0.45 });
  const slats = Math.floor(h / 0.09);
  for (let i = 0; i < slats; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(w, 0.012, 0.01), slatMat);
    s.position.set(0, -h * 0.5 + (i + 0.5) * (h / slats), 0.02);
    g.add(s);
  }
  return g;
}

/** Barangay hall: pale painted concrete block building with yero roof, lit window, door and sign. */
function buildBarangayHall(
  disposables: Disposable[],
  wallMat: THREE.MeshStandardMaterial,
  yeroDarkMat: THREE.MeshStandardMaterial
): THREE.Group {
  const hall = new THREE.Group();
  hall.name = "barangay_hall";
  const W = 6;
  const H = 3.2;
  const D = 4;

  const body = shadowed(new THREE.Mesh(new THREE.BoxGeometry(W, H, D), wallMat));
  body.position.y = H * 0.5;
  hall.add(body);

  // Grey concrete plinth & corner columns
  const concMat = new THREE.MeshStandardMaterial({ color: "#6c6a62", roughness: 0.95 });
  const plinth = shadowed(new THREE.Mesh(new THREE.BoxGeometry(W + 0.1, 0.35, D + 0.1), concMat));
  plinth.position.y = 0.175;
  hall.add(plinth);
  for (const sx of [-W * 0.5, W * 0.5]) {
    const col = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.28, H + 0.1, 0.28), concMat));
    col.position.set(sx, H * 0.5, D * 0.5);
    hall.add(col);
  }

  // Pitched dark yero roof with overhang (ridge along x)
  const pitch = 0.26;
  const halfD = D * 0.5 + 0.45;
  const slope = halfD / Math.cos(pitch);
  const ridgeY = H + 0.05 + halfD * Math.tan(pitch);
  for (const sz of [-1, 1]) {
    const roof = shadowed(new THREE.Mesh(new THREE.BoxGeometry(W + 0.9, 0.04, slope), yeroDarkMat));
    roof.position.set(0, ridgeY - (halfD * 0.5) * Math.tan(pitch), sz * halfD * 0.5);
    roof.rotation.x = -sz * pitch;
    hall.add(roof);
  }
  // Ridge cap
  const ridgeCap = new THREE.Mesh(new THREE.BoxGeometry(W + 0.95, 0.06, 0.16), yeroDarkMat);
  ridgeCap.position.set(0, ridgeY + 0.01, 0);
  hall.add(ridgeCap);
  // Front fascia board
  const fasciaMat = new THREE.MeshStandardMaterial({ color: "#3a3330", roughness: 0.85 });
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(W + 0.9, 0.18, 0.05), fasciaMat);
  fascia.position.set(0, H + 0.02, D * 0.5 + 0.45);
  hall.add(fascia);

  // Front face (z = D/2) dressing: lit window right, door + sign center-left, dark windows far left
  const frontZ = D * 0.5 + 0.002;
  const litWin = buildLitWindow(0.95, 0.85, "#ffb45a", 3.0, true);
  litWin.position.set(2.1, 1.75, frontZ);
  hall.add(litWin);
  const hallLight = new THREE.PointLight("#ffb45a", 9, 7.5, 1.7);
  hallLight.name = "hall_window_light";
  hallLight.position.set(2.1, 1.7, frontZ + 0.5);
  hall.add(hallLight);

  const darkWin1 = buildLitWindow(0.95, 0.85, "#000", 0, false);
  darkWin1.position.set(-1.3, 1.75, frontZ);
  hall.add(darkWin1);
  const darkWin2 = buildLitWindow(0.95, 0.85, "#000", 0, false);
  darkWin2.position.set(-2.5, 1.75, frontZ);
  hall.add(darkWin2);

  // Door (recessed dark) + steps
  const doorMat = new THREE.MeshStandardMaterial({ color: "#1c1a18", roughness: 0.75 });
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.15, 0.06), doorMat);
  door.position.set(0.4, 0.35 + 1.075, frontZ - 0.02);
  hall.add(door);
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.16, 2.3, 0.08), new THREE.MeshStandardMaterial({ color: "#8d867a", roughness: 0.9 }));
  doorFrame.position.set(0.4, 0.35 + 1.15, frontZ - 0.05);
  hall.add(doorFrame);
  for (let s = 0; s < 2; s++) {
    const step = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.7 - s * 0.3, 0.17, 0.5 - s * 0.15), concMat));
    step.position.set(0.4, 0.085 + s * 0.17, frontZ + 0.3 - s * 0.12);
    hall.add(step);
  }
  // Dark sign board above the door
  const signTex = createPaintedSignTexture("BARANGAY HALL");
  disposables.push(signTex);
  const sign = shadowed(
    new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.48, 0.06), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.8 }))
  );
  sign.name = "hall_sign";
  sign.position.set(0.4, 2.78, frontZ + 0.04);
  hall.add(sign);

  // Grime / water-stain streaks under the roofline
  const grimeMat = new THREE.MeshStandardMaterial({ color: "#3b3a36", roughness: 1, transparent: true, opacity: 0.35, depthWrite: false });
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(0.18 + (i % 3) * 0.08, 0.9 + (i % 2) * 0.5), grimeMat);
    g.position.set(-2.7 + i * 1.05, H - 0.5 - (i % 2) * 0.2, frontZ + 0.004);
    hall.add(g);
  }

  return hall;
}

/** Nipa hut on bamboo stilts with woven sawali walls, yero roof, bamboo ladder & warm glowing window. */
function buildNipaHut(
  sawaliMat: THREE.MeshStandardMaterial,
  bambooMat: THREE.MeshStandardMaterial,
  yeroMat: THREE.MeshStandardMaterial,
  darkWoodMat: THREE.MeshStandardMaterial
): THREE.Group {
  const hut = new THREE.Group();
  hut.name = "nipa_hut";
  const W = 2.7;
  const D = 2.3;
  const floorY = 1.25;
  const wallH = 1.75;

  // Stilts (3x3 grid)
  for (let ix = -1; ix <= 1; ix++) {
    for (let iz = -1; iz <= 1; iz++) {
      const stilt = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, floorY, 12), bambooMat));
      stilt.position.set(ix * (W * 0.5 - 0.15), floorY * 0.5, iz * (D * 0.5 - 0.15));
      hut.add(stilt);
    }
  }
  // Floor platform (split bamboo floor edge boards)
  const platform = shadowed(new THREE.Mesh(new THREE.BoxGeometry(W + 0.2, 0.1, D + 0.2), darkWoodMat));
  platform.position.y = floorY;
  hut.add(platform);
  // Walls
  const walls = shadowed(new THREE.Mesh(new THREE.BoxGeometry(W, wallH, D), sawaliMat));
  walls.position.y = floorY + 0.05 + wallH * 0.5;
  hut.add(walls);
  // Bamboo corner posts & wall frame
  for (const sx of [-W * 0.5, W * 0.5]) {
    for (const sz of [-D * 0.5, D * 0.5]) {
      const post = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, wallH + 0.2, 10), bambooMat));
      post.position.set(sx, floorY + 0.05 + wallH * 0.5, sz);
      hut.add(post);
    }
  }
  const railMat = bambooMat;
  for (const sz of [-D * 0.5, D * 0.5]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, W, 10), railMat);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, floorY + 0.05 + wallH * 0.55, sz + Math.sign(sz) * 0.02);
    hut.add(rail);
  }
  // Pitched yero roof, ridge along x, generous overhang
  const pitch = 0.62;
  const halfD = D * 0.5 + 0.55;
  const slope = halfD / Math.cos(pitch);
  const eaveY = floorY + 0.05 + wallH + 0.05;
  const ridgeY = eaveY + halfD * Math.tan(pitch);
  for (const sz of [-1, 1]) {
    const roof = shadowed(new THREE.Mesh(new THREE.BoxGeometry(W + 0.9, 0.03, slope), yeroMat));
    roof.position.set(0, (eaveY + ridgeY) * 0.5, sz * halfD * 0.5);
    roof.rotation.x = -sz * pitch;
    hut.add(roof);
  }
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(W + 0.95, 0.06, 0.14), yeroMat);
  ridge.position.y = ridgeY + 0.01;
  hut.add(ridge);
  // Gable triangles (sawali)
  for (const sx of [-1, 1]) {
    const tri = new THREE.Shape();
    tri.moveTo(-halfD + 0.5, 0);
    tri.lineTo(halfD - 0.5, 0);
    tri.lineTo(0, ridgeY - eaveY - 0.02);
    tri.closePath();
    const gable = shadowed(new THREE.Mesh(new THREE.ShapeGeometry(tri), sawaliMat));
    gable.position.set(sx * (W * 0.5 - 0.005), eaveY, 0);
    gable.rotation.y = sx * Math.PI * 0.5;
    hut.add(gable);
  }
  // Windows: front (+z) and left (-x, faces the road)
  const winFront = buildLitWindow(0.7, 0.6, "#ffae4e", 3.0, true);
  winFront.position.set(-0.55, floorY + 0.05 + wallH * 0.55, D * 0.5 + 0.002);
  hut.add(winFront);
  const winLeft = buildLitWindow(0.7, 0.6, "#ffae4e", 3.0, true);
  winLeft.position.set(-W * 0.5 - 0.002, floorY + 0.05 + wallH * 0.55, 0.2);
  winLeft.rotation.y = -Math.PI / 2;
  hut.add(winLeft);
  const hutLight = new THREE.PointLight("#ffae4e", 7, 6.5, 1.8);
  hutLight.name = "hut_window_light";
  hutLight.position.set(-W * 0.5 - 0.45, floorY + 0.05 + wallH * 0.55, 0.35);
  hut.add(hutLight);
  // Awning props (bamboo stick holding open the front window shutter)
  const shutter = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.03, 0.5), sawaliMat));
  shutter.position.set(-0.55, floorY + 0.05 + wallH * 0.55 + 0.42, D * 0.5 + 0.25);
  shutter.rotation.x = 0.35;
  hut.add(shutter);

  // Door opening (dark) on the front + bamboo ladder down to the ground
  const doorMat = new THREE.MeshStandardMaterial({ color: "#120f0b", roughness: 1 });
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.35), doorMat);
  door.position.set(0.7, floorY + 0.05 + 0.7, D * 0.5 + 0.004);
  hut.add(door);
  const ladder = new THREE.Group();
  ladder.name = "hut_ladder";
  const ladderLen = Math.hypot(floorY, 0.9);
  const ladderAng = Math.atan2(0.9, floorY);
  for (const sx of [-0.2, 0.2]) {
    const rail = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, ladderLen, 10), bambooMat));
    rail.position.set(sx, 0, 0);
    ladder.add(rail);
  }
  for (let i = 0; i < 5; i++) {
    const rung = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.44, 8), bambooMat));
    rung.rotation.z = Math.PI / 2;
    rung.position.set(0, -ladderLen * 0.5 + (i + 0.5) * (ladderLen / 5), 0.03);
    ladder.add(rung);
  }
  ladder.rotation.x = ladderAng;
  ladder.position.set(0.7, floorY * 0.5, D * 0.5 + 0.45);
  hut.add(ladder);

  // Clay pots & firewood under the hut
  const potMat = new THREE.MeshStandardMaterial({ color: "#6e4a34", roughness: 0.9 });
  for (const [px, pz, s] of [
    [-0.6, 0.3, 0.2],
    [-0.3, 0.55, 0.16],
  ]) {
    const pot = shadowed(new THREE.Mesh(new THREE.SphereGeometry(s, 14, 10), potMat));
    pot.scale.set(1, 1.15, 1);
    pot.position.set(px, s * 1.1, pz);
    hut.add(pot);
  }
  for (let i = 0; i < 6; i++) {
    const log = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.7, 8), darkWoodMat));
    log.rotation.z = Math.PI / 2;
    log.rotation.y = (i % 2) * 0.15;
    log.position.set(0.5 + (i % 3) * 0.1, 0.05 + Math.floor(i / 3) * 0.09, -0.3 + (i % 3) * 0.04);
    hut.add(log);
  }
  return hut;
}

/** Simple far concrete house with one lit window. */
function buildFarHouse(wallMat: THREE.MeshStandardMaterial, yeroMat: THREE.MeshStandardMaterial): THREE.Group {
  const h = new THREE.Group();
  h.name = "far_house";
  const W = 4.2;
  const H = 2.8;
  const D = 3.6;
  const body = shadowed(new THREE.Mesh(new THREE.BoxGeometry(W, H, D), wallMat));
  body.position.y = H * 0.5;
  h.add(body);
  const pitch = 0.3;
  const halfD = D * 0.5 + 0.4;
  const slope = halfD / Math.cos(pitch);
  const ridgeY = H + halfD * Math.tan(pitch);
  for (const sz of [-1, 1]) {
    const roof = shadowed(new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, 0.04, slope), yeroMat));
    roof.position.set(0, (H + ridgeY) * 0.5, sz * halfD * 0.5);
    roof.rotation.x = -sz * pitch;
    h.add(roof);
  }
  const win = buildLitWindow(0.8, 0.75, "#ffb060", 2.8, true);
  win.position.set(0.9, 1.6, D * 0.5 + 0.002);
  h.add(win);
  const pt = new THREE.PointLight("#ffb060", 5, 6, 1.8);
  pt.name = "far_house_light";
  pt.position.set(0.9, 1.6, D * 0.5 + 0.5);
  h.add(pt);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.0, 0.05), new THREE.MeshStandardMaterial({ color: "#1a1714", roughness: 0.8 }));
  door.position.set(-0.9, 1.0, D * 0.5 + 0.01);
  h.add(door);
  return h;
}

/** Concrete electric pole with crossarm, insulators and optional fluorescent street lamp (lamp arm points -x). */
function buildElectricPole(withLamp: boolean): THREE.Group {
  const g = new THREE.Group();
  g.name = withLamp ? "electric_pole" : "electric_pole_far";
  const concMat = new THREE.MeshStandardMaterial({ color: "#7a7872", roughness: 0.92 });
  const steelMat = new THREE.MeshStandardMaterial({ color: "#3c4044", metalness: 0.65, roughness: 0.5 });
  const poleH = 7.2;
  const pole = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, poleH, 14), concMat));
  pole.position.y = poleH * 0.5;
  g.add(pole);
  // Crossarm + insulators
  const arm = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.1), steelMat));
  arm.position.y = poleH - 0.35;
  g.add(arm);
  const insMat = new THREE.MeshStandardMaterial({ color: "#b9bcc4", roughness: 0.35 });
  for (const ix of [-0.6, 0, 0.6]) {
    const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.16, 10), insMat);
    ins.position.set(ix, poleH - 0.22, 0);
    g.add(ins);
  }
  // Transformer-ish grey box & posted flyers
  const box = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.36), steelMat));
  box.position.set(0.28, poleH - 1.4, 0);
  g.add(box);
  const flyerMat = new THREE.MeshStandardMaterial({ color: "#c9c0a8", roughness: 0.95 });
  for (let i = 0; i < 3; i++) {
    const flyer = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.3), flyerMat);
    flyer.position.set(Math.sin(i * 1.3) * 0.14, 1.55 + i * 0.36, Math.cos(i * 1.3) * 0.14);
    flyer.lookAt(flyer.position.x * 3, flyer.position.y, flyer.position.z * 3);
    g.add(flyer);
  }

  if (withLamp) {
    // Lamp arm toward -x, metal hood, cool greenish-white fluorescent tube (blooms) + SpotLight
    const armLen = 0.9;
    const lampY = 3.9;
    const lampArm = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, armLen, 8), steelMat));
    lampArm.rotation.z = Math.PI / 2;
    lampArm.position.set(-armLen * 0.5, lampY + 0.14, 0);
    g.add(lampArm);
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.95, 8), steelMat);
    strut.position.set(-armLen * 0.45, lampY + 0.5, 0);
    strut.rotation.z = -0.9;
    g.add(strut);
    const hood = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 1.3), steelMat));
    hood.position.set(-armLen, lampY + 0.1, 0);
    g.add(hood);
    const tube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 1.2, 10),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 2.0, 1.8) })
    );
    tube.rotation.x = Math.PI / 2;
    tube.position.set(-armLen, lampY + 0.04, 0);
    tube.name = "streetlamp_tube";
    g.add(tube);
    const diffuser = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.03, 1.22),
      new THREE.MeshStandardMaterial({ color: "#d8f0e4", emissive: "#bfe6d2", emissiveIntensity: 1.2, roughness: 0.4, transparent: true, opacity: 0.7 })
    );
    diffuser.position.set(-armLen, lampY + 0.02, 0);
    g.add(diffuser);
    const spot = new THREE.SpotLight("#cfe8d8", 18, 10, 0.7, 0.5, 1.2);
    spot.name = "streetlamp_light";
    spot.position.set(-armLen, lampY, 0);
    spot.target.position.set(-armLen - 1.0, 0, 2.6);
    g.add(spot);
    g.add(spot.target);
  }
  return g;
}

/** Sagging wire between two world points (TubeGeometry along a CatmullRom curve). */
function buildWire(a: THREE.Vector3, b: THREE.Vector3, sag: number, mat: THREE.Material): THREE.Mesh {
  const mid = a.clone().lerp(b, 0.5);
  mid.y -= sag;
  const q1 = a.clone().lerp(b, 0.25);
  q1.y -= sag * 0.72;
  const q3 = a.clone().lerp(b, 0.75);
  q3.y -= sag * 0.72;
  const curve = new THREE.CatmullRomCurve3([a, q1, mid, q3, b]);
  const geo = new THREE.TubeGeometry(curve, 24, 0.014, 6, false);
  return new THREE.Mesh(geo, mat);
}

/** Leaning coconut palm: bent tube trunk + drooping frond planes (alpha cutout, casts shadows). */
function buildCoconutPalm(frondTex: THREE.CanvasTexture, leanDir: THREE.Vector2, height = 4.4): THREE.Group {
  const palm = new THREE.Group();
  palm.name = "coconut_palm";
  const pts: THREE.Vector3[] = [];
  const segs = 6;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const bend = t * t * 1.3;
    pts.push(new THREE.Vector3(leanDir.x * bend, t * height, leanDir.y * bend));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const trunkMat = new THREE.MeshStandardMaterial({ color: "#6a5e4e", roughness: 0.95 });
  const trunk = shadowed(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.15, 10, false), trunkMat));
  palm.add(trunk);
  // Ring scars
  const ringMat = new THREE.MeshStandardMaterial({ color: "#4a4034", roughness: 1 });
  for (let i = 1; i < 14; i++) {
    const t = i / 14;
    const p = curve.getPointAt(t);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.018, 6, 16), ringMat);
    ring.position.copy(p);
    const tan = curve.getTangentAt(t);
    ring.lookAt(p.clone().add(tan));
    palm.add(ring);
  }
  const top = curve.getPointAt(1);
  const crown = new THREE.Group();
  crown.position.copy(top);
  const frondMat = new THREE.MeshStandardMaterial({
    map: frondTex,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.75,
    color: "#9fb8a0",
  });
  const depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: frondTex, alphaTest: 0.5 });
  const nFronds = 8;
  for (let i = 0; i < nFronds; i++) {
    const a = (i / nFronds) * Math.PI * 2 + 0.3;
    const len = 2.3 + (i % 3) * 0.2;
    const frond = new THREE.Mesh(new THREE.PlaneGeometry(0.62, len), frondMat);
    frond.customDepthMaterial = depthMat;
    frond.castShadow = true;
    // Pivot at the base: geometry centred, so shift so base at origin, then rotate
    frond.geometry.translate(0, len * 0.5, 0);
    const holder = new THREE.Group();
    holder.rotation.y = a;
    holder.rotation.z = -(Math.PI * 0.5 - 0.22 - (i % 2) * 0.3); // droop
    holder.rotation.x = 0.0;
    holder.add(frond);
    frond.rotation.y = Math.PI * 0.5; // blade faces sideways-outward
    frond.rotation.x = 0.25 * ((i % 2) * 2 - 1);
    crown.add(holder);
  }
  // Coconut cluster
  const nutMat = new THREE.MeshStandardMaterial({ color: "#5f6a3c", roughness: 0.8 });
  for (let i = 0; i < 5; i++) {
    const nut = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), nutMat));
    nut.position.set(Math.cos(i * 1.25) * 0.16, -0.12 - (i % 2) * 0.1, Math.sin(i * 1.25) * 0.16);
    crown.add(nut);
  }
  palm.add(crown);
  return palm;
}

/** Banana plant: short pseudostem + big drooping leaf planes (alpha cutout). */
function buildBananaPlant(leafTex: THREE.CanvasTexture): THREE.Group {
  const plant = new THREE.Group();
  plant.name = "banana_plant";
  const stemMat = new THREE.MeshStandardMaterial({ color: "#5f6f3a", roughness: 0.85 });
  const stem = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 1.7, 12), stemMat));
  stem.position.y = 0.85;
  stem.rotation.z = 0.06;
  // Sheath ridges on the pseudostem
  const sheathMat = new THREE.MeshStandardMaterial({ color: "#4e5c30", roughness: 0.9 });
  for (let i = 0; i < 4; i++) {
    const sheath = new THREE.Mesh(new THREE.CylinderGeometry(0.1 + i * 0.012, 0.125 + i * 0.012, 0.42, 12, 1, true), sheathMat);
    sheath.position.y = 0.3 + i * 0.3;
    sheath.rotation.y = i * 0.8;
    plant.add(sheath);
  }
  plant.add(stem);
  const leafMat = new THREE.MeshStandardMaterial({
    map: leafTex,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.6,
    color: "#b8c8b0",
  });
  const depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafTex, alphaTest: 0.5 });
  // yaw, droop (rad), length. Leaves fan toward +x / -z / +z (away from the acting area at x < 1);
  // the short -x blade only reaches over an OTS camera placed near (1.5, 1.3, 2.9).
  const leafSpecs: Array<[number, number, number]> = [
    [2.92, 1.6, 0.8],
    [2.92, 2.3, 0.9],
    [0.2, 1.05, 1.8],
    [0.95, 1.3, 1.7],
    [1.6, 1.15, 1.9],
    [-0.5, 1.35, 1.6],
    [-1.2, 1.0, 1.5],
  ];
  for (const [yaw, droop, len] of leafSpecs) {
    const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.62, len), leafMat);
    leaf.geometry.translate(0, len * 0.5, 0);
    leaf.customDepthMaterial = depthMat;
    leaf.castShadow = true;
    const holder = new THREE.Group();
    holder.position.y = 1.7;
    holder.rotation.y = yaw;
    holder.rotation.z = -droop;
    holder.add(leaf);
    leaf.rotation.y = Math.PI * 0.5;
    plant.add(holder);
  }
  return plant;
}

/** Bamboo fence section: vertical poles lashed to two horizontal rails. */
function buildBambooFence(bambooMat: THREE.MeshStandardMaterial, width = 1.6): THREE.Group {
  const fence = new THREE.Group();
  fence.name = "bamboo_fence";
  const n = Math.round(width / 0.13);
  for (let i = 0; i < n; i++) {
    const h = 1.15 + ((i * 7) % 5) * 0.03;
    const pole = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, h, 10), bambooMat));
    pole.position.set(-width * 0.5 + (i + 0.5) * (width / n), h * 0.5, 0);
    pole.rotation.z = ((i % 3) - 1) * 0.02;
    fence.add(pole);
  }
  for (const y of [0.4, 0.95]) {
    const rail = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, width + 0.1, 10), bambooMat));
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, y, 0.05);
    fence.add(rail);
  }
  const postMat = new THREE.MeshStandardMaterial({ color: "#4a3a28", roughness: 0.9 });
  for (const sx of [-width * 0.5 - 0.05, width * 0.5 + 0.05]) {
    const post = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.35, 0.09), postMat));
    post.position.set(sx, 0.675, 0.03);
    fence.add(post);
  }
  return fence;
}

export function buildBarangayNightEnvironment(): BuiltEnvironment {
  const group = new THREE.Group();
  group.name = "env_barangay_night";
  const disposables: Disposable[] = [];

  // ---- Procedural PBR sets ----
  const roadPBR = createDirtRoadPBR(8, 8);
  const stonePBR = createStackedStonePBR(3, 1);
  const darkWoodPBR = createWoodPlankPBR("#4a3424", "#1e120a", 1, 1);
  const yeroRustPBR = createCorrugatedMetalPBR("#5f6468", 0.55, 3, 1);
  const yeroDarkPBR = createCorrugatedMetalPBR("#2e3236", 0.12, 8, 1);
  const sawaliPBR = createSawaliPBR(3, 2);
  const bambooPBR = createBambooPolePBR("#b09a5c", 1, 3);
  const hallWallPBR = createPaintedWallPBR("#b9b4a4", 3, 2);
  const farWallPBR = createPaintedWallPBR("#8e9aa0", 2, 1);
  const dirtPatchPBR = createCanyonDirtPBR(4, 4);
  for (const s of [roadPBR, stonePBR, darkWoodPBR, yeroRustPBR, yeroDarkPBR, sawaliPBR, bambooPBR, hallWallPBR, farWallPBR, dirtPatchPBR]) {
    pushSet(disposables, s);
  }
  const frondTex = createPalmFrondTexture();
  const leafTex = createBananaLeafTexture();
  disposables.push(frondTex, leafTex);

  // ---- Materials ----
  const roadMat = pbrMaterial(roadPBR, { roughness: 0.9 }, 1.0);
  const stoneMat = pbrMaterial(stonePBR, { roughness: 0.93 }, 1.1);
  const darkWoodMat = pbrMaterial(rotatedSet(cloneSet(disposables, darkWoodPBR, 1, 0.34)), { roughness: 0.84 }, 0.9);
  const yeroRustMat = pbrMaterial(yeroRustPBR, { roughness: 0.55, metalness: 0.5 }, 1.0);
  const yeroDarkMat = pbrMaterial(yeroDarkPBR, { roughness: 0.5, metalness: 0.55 }, 0.9);
  const sawaliMat = pbrMaterial(sawaliPBR, { roughness: 0.9 }, 1.0);
  const bambooMat = pbrMaterial(bambooPBR, { roughness: 0.7 }, 0.8);
  const hallWallMat = pbrMaterial(hallWallPBR, { roughness: 0.88 }, 0.6);
  const farWallMat = pbrMaterial(farWallPBR, { roughness: 0.9 }, 0.6);
  const wireMat = new THREE.MeshStandardMaterial({ color: "#121316", roughness: 0.6, metalness: 0.3 });
  disposables.push(roadMat, stoneMat, darkWoodMat, yeroRustMat, yeroDarkMat, sawaliMat, bambooMat, hallWallMat, farWallMat, wireMat);

  // 1. Sky: gradient dome, HDR full moon, stars, cloud wisps, distant tree-line silhouettes
  const moonPos = new THREE.Vector3(3.2, 10.6, -32);
  const sky = buildNightSkyDome(moonPos);
  group.add(sky);

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 32, 24),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.5, 2.9), fog: false })
  );
  moon.name = "moon";
  moon.position.copy(moonPos);
  group.add(moon);
  // Faint maria texture overlay (slightly darker patches) as a transparent shell
  const mariaMat = new THREE.MeshBasicMaterial({ color: "#5d6a86", transparent: true, opacity: 0.22, fog: false });
  for (const [ox, oy, s] of [
    [-0.45, 0.35, 0.55],
    [0.3, -0.2, 0.42],
    [0.55, 0.5, 0.3],
  ]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(s, 16, 12), mariaMat);
    m.position.set(moonPos.x + ox, moonPos.y + oy, moonPos.z + 1.42);
    m.scale.set(1, 0.85, 0.15);
    group.add(m);
  }

  group.add(buildStars(300));

  const cloudTexA = createCloudWispTexture(14807);
  const cloudTexB = createCloudWispTexture(15001);
  disposables.push(cloudTexA, cloudTexB);
  const cloudSpecs: Array<[THREE.CanvasTexture, number, number, number, number, number]> = [
    [cloudTexA, -6, 14.5, -44, 26, 6.5],
    [cloudTexB, 9, 11.0, -40, 20, 5],
    [cloudTexA, 1, 17.5, -46, 30, 7],
  ];
  for (const [tex, x, y, z, w, h] of cloudSpecs) {
    const cloud = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.55, depthWrite: false, fog: false })
    );
    cloud.position.set(x, y, z);
    cloud.lookAt(0, 1.2, 4);
    cloud.renderOrder = -50;
    group.add(cloud);
  }

  // Distant dark tree-line / coconut silhouettes that hide the ground-plane edge against the sky
  const silMat = new THREE.MeshStandardMaterial({ color: "#070a0e", roughness: 1 });
  const silGeo = new THREE.SphereGeometry(1, 10, 8);
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * Math.PI * 2 + Math.sin(i) * 0.05;
    const r = 25 + ((i * 13) % 7) * 1.3;
    const sx = 2.2 + ((i * 5) % 4) * 0.9;
    const sy = 2.2 + ((i * 3) % 5) * 0.8;
    const m = new THREE.Mesh(silGeo, silMat);
    m.position.set(Math.cos(a) * r, sy * 0.6, Math.sin(a) * r);
    m.scale.set(sx, sy, sx);
    group.add(m);
  }

  // 2. Ground: packed dirt road
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), roadMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.name = "ground";
  group.add(ground);
  // Grassy verge patches (slightly raised dark-green mounds along the roadsides, far from the acting area)
  const grassMat = new THREE.MeshStandardMaterial({ color: "#182616", roughness: 1 });
  for (const [gx, gz, gs] of [
    [-3.4, -3.0, 1.6],
    [3.6, -3.6, 1.4],
    [-4.2, -0.4, 1.3],
    [4.4, 0.6, 1.5],
    [-3.0, 2.8, 1.1],
    [3.2, 3.6, 1.2],
  ]) {
    const patch = new THREE.Mesh(new THREE.CircleGeometry(gs, 24), grassMat);
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(gx, 0.004, gz);
    patch.receiveShadow = true;
    group.add(patch);
  }
  // Dusty lighter patch in front of the hall (canyon dirt reused, desaturated by tint)
  const dustMat = pbrMaterial(dirtPatchPBR, { roughness: 0.95, color: "#8a8f96", transparent: true, opacity: 0.5, depthWrite: false }, 0.6);
  disposables.push(dustMat);
  const dust = new THREE.Mesh(new THREE.CircleGeometry(3.2, 32), dustMat);
  dust.rotation.x = -Math.PI / 2;
  dust.position.set(-1.4, 0.003, -5.2);
  dust.receiveShadow = true;
  group.add(dust);

  // 3. The WELL (hero prop)
  const well = buildWell(disposables, stoneMat, darkWoodMat, yeroRustMat);
  well.position.copy(BARANGAY_WELL_CENTER);
  well.rotation.y = THREE.MathUtils.degToRad(-6);
  group.add(well);

  // 4. Barangay hall (back-left), electric poles, wires, street lamp
  const hall = buildBarangayHall(disposables, hallWallMat, yeroDarkMat);
  hall.position.set(-2.7, 0, -7.9);
  hall.rotation.y = THREE.MathUtils.degToRad(4);
  group.add(hall);

  const pole1 = buildElectricPole(true);
  pole1.position.set(2.45, 0, -4.6);
  group.add(pole1);
  const pole2 = buildElectricPole(false);
  pole2.position.set(-2.4, 0, -9.6);
  group.add(pole2);
  const armY = 7.2 - 0.22 + 0.08;
  for (const ix of [-0.6, 0, 0.6]) {
    const a = new THREE.Vector3(pole1.position.x + ix, armY, pole1.position.z);
    const b = new THREE.Vector3(pole2.position.x + ix, armY, pole2.position.z);
    group.add(buildWire(a, b, 0.75 + Math.abs(ix) * 0.2, wireMat));
  }
  // Service drop from pole 1 to the hall roof and to the hut
  group.add(
    buildWire(new THREE.Vector3(pole1.position.x, armY - 0.6, pole1.position.z), new THREE.Vector3(-0.6, 3.6, -5.6), 0.5, wireMat)
  );
  group.add(
    buildWire(new THREE.Vector3(pole1.position.x, armY - 0.9, pole1.position.z), new THREE.Vector3(2.4, 3.7, -6.4), 0.3, wireMat)
  );

  // 5. Houses & vegetation
  const hut = buildNipaHut(sawaliMat, bambooMat, yeroRustMat, darkWoodMat);
  hut.position.set(3.35, 0, -6.6);
  hut.rotation.y = THREE.MathUtils.degToRad(22);
  group.add(hut);

  const farHouse = buildFarHouse(farWallMat, yeroDarkMat);
  farHouse.position.set(-5.5, 0, -12);
  farHouse.rotation.y = THREE.MathUtils.degToRad(-12);
  group.add(farHouse);
  // Another dark far house on the right for depth
  const farHouse2 = buildFarHouse(farWallMat, yeroDarkMat);
  farHouse2.name = "far_house_right";
  farHouse2.position.set(6.2, 0, -13.5);
  farHouse2.rotation.y = THREE.MathUtils.degToRad(28);
  group.add(farHouse2);

  const palm = buildCoconutPalm(frondTex, new THREE.Vector2(0.9, 0.35), 4.3);
  palm.position.set(-2.6, 0, -4.2);
  group.add(palm);
  const palm2 = buildCoconutPalm(frondTex, new THREE.Vector2(-0.5, 0.4), 5.2);
  palm2.name = "coconut_palm_far";
  palm2.position.set(4.6, 0, -9.8);
  group.add(palm2);

  const banana = buildBananaPlant(leafTex);
  banana.position.set(1.55, 0, 1.15);
  banana.rotation.y = 0;
  group.add(banana);

  const fence = buildBambooFence(bambooMat, 1.6);
  fence.position.set(-1.9, 0, 1.4);
  fence.rotation.y = THREE.MathUtils.degToRad(-28);
  group.add(fence);
  // Second fence run along the hall's yard for continuity
  const fence2 = buildBambooFence(bambooMat, 2.4);
  fence2.name = "bamboo_fence_yard";
  fence2.position.set(-3.6, 0, -5.4);
  fence2.rotation.y = THREE.MathUtils.degToRad(12);
  group.add(fence2);

  // Scattered small roadside props: plastic chair, sack, tricycle-tire
  const chairMat = new THREE.MeshStandardMaterial({ color: "#c8cbd0", roughness: 0.4 });
  const chair = new THREE.Group();
  chair.name = "plastic_chair";
  const seat = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.42), chairMat));
  seat.position.y = 0.44;
  chair.add(seat);
  const back = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.04), chairMat));
  back.position.set(0, 0.67, -0.19);
  back.rotation.x = -0.1;
  chair.add(back);
  for (const sx of [-0.18, 0.18]) {
    for (const sz of [-0.18, 0.18]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 8), chairMat);
      leg.position.set(sx, 0.22, sz);
      chair.add(leg);
    }
  }
  chair.position.set(-1.35, 0, -5.0);
  chair.rotation.y = 0.6;
  group.add(chair);

  const tire = shadowed(
    new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.09, 10, 24), new THREE.MeshStandardMaterial({ color: "#15171a", roughness: 0.9 }))
  );
  tire.position.set(2.75, 0.09, -3.9);
  tire.rotation.x = Math.PI / 2;
  group.add(tire);

  // 6. Lighting
  const keyLightPos = new THREE.Vector3(-4.0, 8.0, -3.0);
  const moonLight = new THREE.DirectionalLight("#9db4ff", 2.6);
  moonLight.name = "moon_light";
  moonLight.position.copy(keyLightPos);
  moonLight.target.position.set(0.3, 0.6, 0.2);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(2048, 2048);
  moonLight.shadow.camera.near = 0.5;
  moonLight.shadow.camera.far = 30;
  moonLight.shadow.camera.left = -9;
  moonLight.shadow.camera.right = 9;
  moonLight.shadow.camera.top = 9;
  moonLight.shadow.camera.bottom = -9;
  moonLight.shadow.bias = -0.0005;
  moonLight.shadow.normalBias = 0.025;
  moonLight.shadow.radius = 2.4;
  group.add(moonLight);
  group.add(moonLight.target);

  const hemi = new THREE.HemisphereLight("#1b2a4a", "#121410", 0.95);
  hemi.name = "hemi_fill";
  group.add(hemi);

  // Soft cool "moon bounce" from the camera side so camera-facing surfaces (well front, hall facade) read
  const moonBounce = new THREE.DirectionalLight("#5f74a8", 0.55);
  moonBounce.name = "moon_bounce";
  moonBounce.position.set(2.5, 3.5, 7.0);
  group.add(moonBounce);

  // Faint cool back-fill from the moon's side of the sky so roof edges separate from the dark sky
  const skyFill = new THREE.DirectionalLight("#3a4a78", 0.35);
  skyFill.name = "sky_fill";
  skyFill.position.set(5, 6, -12);
  group.add(skyFill);

  return {
    group,
    keyLightPos,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
