// Detailed 3D Dusk Canyon / Gold Outpost Environment with Foreground Glowing Gold Prop
// (ZERO environment outlines, 100% PBR + HDR Gold Bloom + Vivid Purple-to-Amber Dusk Sky + Long 3D Shadows).
import * as THREE from "three";
import { createCanyonDirtPBR, createWoodPlankPBR } from "../pbrTextures";
import { BuiltEnvironment } from "./GarageEnv";

/** Vivid dusk twilight sky dome (deep twilight indigo zenith -> rich dusk purple -> glowing coral-amber horizon). */
function buildDuskSkyDome(): THREE.Mesh {
  const skyGeo = new THREE.SphereGeometry(75, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color("#1f1d4d") },
      uMid: { value: new THREE.Color("#73427e") },
      uWarm: { value: new THREE.Color("#f08546") },
      uHorizon: { value: new THREE.Color("#ffdc86") },
    },
    vertexShader: /* glsl */ `
      varying vec3 vPos;
      void main() {
        vPos = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uWarm;
      uniform vec3 uHorizon;
      varying vec3 vPos;
      void main() {
        float h = clamp(vPos.y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uWarm, smoothstep(0.0, 0.10, h));
        col = mix(col, uMid, smoothstep(0.08, 0.28, h));
        col = mix(col, uZenith, smoothstep(0.24, 0.65, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(skyGeo, skyMat);
}

/**
 * Foreground 3D weathered iron-bound wooden treasure chest brimming with
 * faceted metallic gold nuggets, gold ingots, and bright HDR blooming gold highlights!
 */
function buildForegroundGoldCrate(woodMat: THREE.Material): THREE.Group {
  const crate = new THREE.Group();
  crate.name = "fg_gold_chest";

  const ironMat = new THREE.MeshStandardMaterial({
    color: "#2a2e36",
    metalness: 0.85,
    roughness: 0.34,
  });

  const w = 1.08;
  const h = 0.56;
  const d = 0.66;
  const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), woodMat);
  base.position.y = h * 0.5;
  base.castShadow = true;
  base.receiveShadow = true;
  crate.add(base);

  for (const sx of [-w * 0.5 + 0.03, w * 0.5 - 0.03]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.07, h + 0.03, d + 0.04), ironMat);
    strap.position.set(sx, h * 0.5, 0);
    crate.add(strap);
  }
  for (const sy of [0.1, h - 0.06]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.055, d + 0.04), ironMat);
    band.position.set(0, sy, 0);
    crate.add(band);
  }

  // Propped-open wooden lid angled away on the left so it never obscures midground characters!
  const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.065, d * 0.72), woodMat);
  lid.position.set(0, h + 0.11, -d * 0.45);
  lid.rotation.x = THREE.MathUtils.degToRad(-76);
  lid.castShadow = true;
  crate.add(lid);

  const goldCoreMat = new THREE.MeshStandardMaterial({
    color: "#ffd14a",
    metalness: 0.92,
    roughness: 0.16,
    emissive: "#ffa21c",
    emissiveIntensity: 1.85,
    envMapIntensity: 2.3,
  });
  const goldBrightMat = new THREE.MeshStandardMaterial({
    color: "#fff2a8",
    metalness: 0.85,
    roughness: 0.1,
    emissive: "#ffcf48",
    emissiveIntensity: 4.0,
  });

  const mound = new THREE.Mesh(new THREE.SphereGeometry(0.45, 18, 12), goldCoreMat);
  mound.scale.set(1.06, 0.42, 0.7);
  mound.position.set(0, h + 0.01, 0.02);
  crate.add(mound);

  const barGeo = new THREE.BoxGeometry(0.24, 0.085, 0.12);
  const barSpecs: Array<[number, number, number, number, number, number, boolean]> = [
    [-0.18, h + 0.15, 0.08, 0.25, 0.4, 0.18, true],
    [0.14, h + 0.18, 0.04, -0.18, -0.5, -0.22, true],
    [0.0, h + 0.22, -0.02, 0.12, 0.15, -0.15, true],
    [-0.28, h + 0.1, -0.05, 0.35, -0.2, 0.3, false],
    [0.27, h + 0.12, 0.12, -0.28, 0.7, 0.14, false],
  ];
  for (const [x, y, z, rx, ry, rz, bright] of barSpecs) {
    const bar = new THREE.Mesh(barGeo, bright ? goldBrightMat : goldCoreMat);
    bar.position.set(x, y, z);
    bar.rotation.set(rx, ry, rz);
    crate.add(bar);
  }

  const nugGeo = new THREE.DodecahedronGeometry(0.072, 0);
  const coinGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.014, 14);
  for (let i = 0; i < 24; i++) {
    const a = i * 2.39996;
    const rad = 0.05 + (i / 24) * 0.36;
    const nx = Math.cos(a) * rad * 1.15;
    const nz = Math.sin(a) * rad * 0.7;
    const ny = h + 0.12 + Math.max(0, 0.13 - rad * 0.3) + (i % 3) * 0.022;
    const isBright = i % 3 === 0;
    const mesh = new THREE.Mesh(i % 4 === 0 ? coinGeo : nugGeo, isBright ? goldBrightMat : goldCoreMat);
    mesh.position.set(nx, ny, nz);
    mesh.rotation.set(i * 0.7, i * 1.1, i * 0.4);
    mesh.scale.setScalar(0.72 + (i % 4) * 0.2);
    crate.add(mesh);
  }

  const goldLight = new THREE.PointLight("#ffba3c", 14, 6.0, 1.6);
  goldLight.position.set(0, h + 0.38, 0.15);
  crate.add(goldLight);

  return crate;
}

/** Build a hanging iron lantern with glowing warm HDR flame core. */
function buildHangingLantern(): THREE.Group {
  const g = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({ color: "#1d1f26", metalness: 0.8, roughness: 0.4 });
  const flameMat = new THREE.MeshStandardMaterial({
    color: "#fff6d8",
    emissive: "#ffa432",
    emissiveIntensity: 4.8,
  });
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.12, 6), ironMat);
  cap.position.y = 0.16;
  g.add(cap);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.085, 0.22, 6), flameMat);
  g.add(glass);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.05, 6), ironMat);
  base.position.y = -0.13;
  g.add(base);
  const pt = new THREE.PointLight("#ffa23c", 11, 9.0, 1.6);
  g.add(pt);
  return g;
}

export function buildDuskGoldMineEnvironment(): BuiltEnvironment {
  const group = new THREE.Group();
  group.name = "env_dusk_gold_mine";
  const disposables: Array<{ dispose: () => void }> = [];

  const dirtPBR = createCanyonDirtPBR(8, 8);
  const timberPBR = createWoodPlankPBR("#68462f", "#2e1a0f", 2, 2);
  disposables.push(
    dirtPBR.map,
    dirtPBR.roughnessMap,
    dirtPBR.normalMap,
    timberPBR.map,
    timberPBR.roughnessMap,
    timberPBR.normalMap
  );

  // 1. Vivid dusk twilight sky dome + glowing low sunset sun disc visible in open sky!
  const sky = buildDuskSkyDome();
  group.add(sky);

  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 24, 18),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(4.4, 3.0, 1.5) })
  );
  sunDisc.position.set(-2.4, 5.2, -38);
  group.add(sunDisc);

  // 2. Dusty ochre canyon ground plane (well-lit so long dusk 3D character shadows stand out!)
  const groundMat = new THREE.MeshStandardMaterial({
    map: dirtPBR.map,
    roughnessMap: dirtPBR.roughnessMap,
    normalMap: dirtPBR.normalMap,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughness: 0.88,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  const woodMat = new THREE.MeshStandardMaterial({
    map: timberPBR.map,
    roughnessMap: timberPBR.roughnessMap,
    normalMap: timberPBR.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.76,
  });

  // 3. Foreground 3D prop with GOLD BLOOM positioned cleanly in lower-left foreground (unobstructed trio!)
  const fgCrate = buildForegroundGoldCrate(woodMat);
  fgCrate.position.set(-0.74, -0.02, 2.72);
  fgCrate.rotation.y = THREE.MathUtils.degToRad(34);
  group.add(fgCrate);

  // 4. Timber Mine Outpost & Glowing Lanterns framed on the right-back + open sunset canyon vista on left-center!
  const mineGroup = new THREE.Group();
  mineGroup.position.set(2.35, 0, -5.6);
  mineGroup.rotation.y = THREE.MathUtils.degToRad(-24);

  for (const px of [-1.7, 1.7]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.2, 0.3), woodMat);
    post.position.set(px, 1.6, 0);
    post.castShadow = true;
    post.receiveShadow = true;
    mineGroup.add(post);

    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.95, 0.2), woodMat);
    brace.position.set(px - Math.sign(px) * 0.38, 2.72, 0);
    brace.rotation.z = Math.sign(px) * 0.72;
    mineGroup.add(brace);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.34, 0.38), woodMat);
  lintel.position.set(0, 3.24, 0);
  lintel.castShadow = true;
  mineGroup.add(lintel);

  const l1 = buildHangingLantern();
  l1.position.set(-1.2, 2.65, 0.24);
  mineGroup.add(l1);
  const l2 = buildHangingLantern();
  l2.position.set(1.2, 2.65, 0.24);
  mineGroup.add(l2);

  // Also a wooden lantern post on the left midground to balance glowing warm bokeh dots!
  const leftPostGroup = new THREE.Group();
  leftPostGroup.position.set(-2.55, 0, -4.4);
  const lPost = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.85, 0.22), woodMat);
  lPost.position.y = 1.42;
  lPost.castShadow = true;
  leftPostGroup.add(lPost);
  const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.16, 0.16), woodMat);
  lArm.position.set(0.35, 2.65, 0);
  leftPostGroup.add(lArm);
  const l3 = buildHangingLantern();
  l3.position.set(0.65, 2.38, 0);
  leftPostGroup.add(l3);
  group.add(leftPostGroup);

  // Distant layered rocky mesas & canyon cliffs (low enough to leave wide glowing dusk sky open above!)
  const rockMat = new THREE.MeshStandardMaterial({ color: "#603c42", roughness: 0.92 });
  const farRockMat = new THREE.MeshStandardMaterial({ color: "#4e334e", roughness: 0.94 });
  const cliffGeo = new THREE.DodecahedronGeometry(1.0, 1);
  const rockClusters: Array<[number, number, number, number, number, number, boolean]> = [
    [5.8, 2.2, -7.2, 3.8, 4.4, 3.2, false],
    [-6.6, 1.9, -8.5, 4.2, 3.8, 3.4, false],
    [-9.2, 2.4, -18.5, 7.2, 5.2, 5.2, true],
    [9.4, 2.6, -19.5, 8.2, 5.6, 5.5, true],
    [-0.8, 1.5, -24.5, 9.0, 3.2, 5.0, true],
  ];
  for (let i = 0; i < rockClusters.length; i++) {
    const [x, y, z, sx, sy, sz, far] = rockClusters[i];
    const m = new THREE.Mesh(cliffGeo, far ? farRockMat : rockMat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.rotation.set(0.08 * i, 0.55 * i, 0.06 * i);
    m.castShadow = !far;
    m.receiveShadow = true;
    group.add(m);
  }

  // Wooden barrels & mine rail tracks running diagonally from the mine outpost
  const barrelMat = new THREE.MeshStandardMaterial({ color: "#72492e", roughness: 0.78 });
  for (const [bx, bz] of [
    [-2.05, -2.55],
    [2.35, -2.9],
  ]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.84, 16), barrelMat);
    bar.position.set(bx, 0.42, bz);
    bar.castShadow = true;
    bar.receiveShadow = true;
    group.add(bar);
  }

  const railMat = new THREE.MeshStandardMaterial({ color: "#5c6068", metalness: 0.82, roughness: 0.36 });
  for (const rx of [-0.52, 0.52]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 8.5), railMat);
    rail.position.set(rx + 0.1, 0.03, -1.6);
    rail.receiveShadow = true;
    group.add(rail);
  }
  for (let t = 0; t < 11; t++) {
    const tie = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.04, 0.16), woodMat);
    tie.position.set(0.1, 0.015, -5.0 + t * 0.7);
    tie.receiveShadow = true;
    group.add(tie);
  }
  group.add(mineGroup);

  // 5. Dusk Lighting: Low golden sunset key light casting dramatic long 3D shadows toward foreground!
  const keyLightPos = new THREE.Vector3(-4.2, 3.2, -7.2);
  const duskSun = new THREE.DirectionalLight("#ffb05e", 3.8);
  duskSun.position.copy(keyLightPos);
  duskSun.target.position.set(0.3, 0.5, 0.8);
  duskSun.castShadow = true;
  duskSun.shadow.mapSize.set(2048, 2048);
  duskSun.shadow.camera.near = 0.5;
  duskSun.shadow.camera.far = 26;
  duskSun.shadow.camera.left = -7.5;
  duskSun.shadow.camera.right = 7.5;
  duskSun.shadow.camera.top = 7.5;
  duskSun.shadow.camera.bottom = -7.5;
  duskSun.shadow.bias = -0.0005;
  duskSun.shadow.normalBias = 0.025;
  duskSun.shadow.radius = 2.6;
  group.add(duskSun);
  group.add(duskSun.target);

  // Rich twilight purple-lavender sky vs warm ochre earth bounce
  const duskHemi = new THREE.HemisphereLight("#b894dc", "#63413c", 1.45);
  group.add(duskHemi);

  const warmBounce = new THREE.DirectionalLight("#ffd4a0", 1.25);
  warmBounce.position.set(3.5, 3.4, 6.2);
  group.add(warmBounce);

  return {
    group,
    keyLightPos,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
