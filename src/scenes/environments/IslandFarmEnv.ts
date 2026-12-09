// Detailed 3D San Juan Island Farm Environment, 1859 (ZERO environment outlines, 100% PBR + bright daylight).
// Features: meadow grass PBR ground, mounded potato patch with leafy rows, split-rail fence, log cabin with
// stone chimney, Douglas-fir treeline, distant blue strait + mountains, a 3D pink pig (hero prop), and a
// small wooden grave cross variant for the epilogue.
import * as THREE from "three";
import { createCanyonDirtPBR, createMeadowGrassPBR, createWoodPlankPBR } from "../pbrTextures";
import { BuiltEnvironment } from "./GarageEnv";

export interface FarmEnvironment extends BuiltEnvironment {
  /** Hero 3D pig (pink, no outlines). Toggle `visible` or animate `rotation` for the shot beat. */
  pig: THREE.Group;
  /** Small dirt mound + wooden cross shown only in the epilogue. */
  grave: THREE.Group;
}

function buildDaySkyDome(): THREE.Mesh {
  const skyGeo = new THREE.SphereGeometry(78, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color("#2b63c4") },
      uMid: { value: new THREE.Color("#6fa6e6") },
      uLow: { value: new THREE.Color("#b9d9f2") },
      uHorizon: { value: new THREE.Color("#e9f2f7") },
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
      uniform vec3 uLow;
      uniform vec3 uHorizon;
      varying vec3 vPos;
      void main() {
        float h = clamp(vPos.y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uLow, smoothstep(0.0, 0.08, h));
        col = mix(col, uMid, smoothstep(0.06, 0.26, h));
        col = mix(col, uZenith, smoothstep(0.22, 0.7, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(skyGeo, skyMat);
}

/** Soft white cumulus cloud puffs (flat-ish sphere clusters far away). */
function buildClouds(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1.0, emissive: "#dfe9f3", emissiveIntensity: 0.35 });
  const puff = new THREE.SphereGeometry(1, 14, 10);
  const specs: Array<[number, number, number, number]> = [
    [-24, 16, -52, 5.5],
    [-18, 17.5, -54, 4.2],
    [-13, 16, -53, 3.6],
    [14, 19, -56, 6.0],
    [20, 20, -57, 4.6],
    [9, 18, -55, 3.4],
    [34, 15, -50, 4.0],
  ];
  for (const [x, y, z, s] of specs) {
    const m = new THREE.Mesh(puff, mat);
    m.position.set(x, y, z);
    m.scale.set(s * 1.5, s * 0.62, s);
    g.add(m);
  }
  return g;
}

function buildFir(h: number, trunkMat: THREE.Material, leafMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * h * 0.25, 0.16 * h * 0.25, h * 0.35, 8), trunkMat);
  trunk.position.y = h * 0.17;
  trunk.castShadow = true;
  g.add(trunk);
  const tiers = 4;
  for (let i = 0; i < tiers; i++) {
    const r = (h * 0.26) * (1 - i * 0.18);
    const ch = h * 0.32;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, ch, 9), leafMat);
    cone.position.y = h * 0.28 + i * h * 0.19;
    cone.castShadow = true;
    cone.receiveShadow = true;
    g.add(cone);
  }
  return g;
}

/** Chunky 3D pink farm pig: barrel body, head, snout disc, floppy ears, 4 stubby legs, curly tail. */
function buildPig(): THREE.Group {
  const pig = new THREE.Group();
  pig.name = "hero_pig";
  const skin = new THREE.MeshStandardMaterial({ color: "#eaa6a9", roughness: 0.62 });
  const snoutMat = new THREE.MeshStandardMaterial({ color: "#d8838c", roughness: 0.58 });
  const dark = new THREE.MeshStandardMaterial({ color: "#3a2226", roughness: 0.6 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 22, 16), skin);
  body.scale.set(1.45, 0.92, 0.95);
  body.position.y = 0.42;
  body.castShadow = true;
  body.receiveShadow = true;
  pig.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 14), skin);
  head.position.set(0.58, 0.5, 0);
  head.scale.set(1.05, 0.95, 0.98);
  head.castShadow = true;
  pig.add(head);

  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.1, 16), snoutMat);
  snout.rotation.z = -Math.PI / 2;
  snout.position.set(0.82, 0.45, 0);
  pig.add(snout);
  for (const sz of [-0.035, 0.035]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), dark);
    nostril.position.set(0.875, 0.455, sz);
    pig.add(nostril);
  }
  for (const sz of [-0.12, 0.12]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), dark);
    eye.position.set(0.74, 0.6, sz);
    pig.add(eye);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.2, 10), skin);
    ear.position.set(0.56, 0.72, sz * 1.25);
    ear.rotation.set(sz > 0 ? 0.55 : -0.55, 0, -0.35);
    ear.castShadow = true;
    pig.add(ear);
  }
  const legGeo = new THREE.CylinderGeometry(0.06, 0.07, 0.3, 10);
  for (const [lx, lz] of [
    [-0.32, -0.16],
    [-0.32, 0.16],
    [0.3, -0.16],
    [0.3, 0.16],
  ]) {
    const leg = new THREE.Mesh(legGeo, skin);
    leg.position.set(lx, 0.15, lz);
    leg.castShadow = true;
    pig.add(leg);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.07, 0.05, 10), dark);
    hoof.position.set(lx, 0.025, lz);
    pig.add(hoof);
  }
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 16, Math.PI * 1.6), skin);
  tail.position.set(-0.55, 0.52, 0);
  tail.rotation.y = Math.PI / 2;
  pig.add(tail);
  return pig;
}

function buildGrave(woodMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  g.name = "pig_grave";
  const mound = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 18, 12),
    new THREE.MeshStandardMaterial({ color: "#5a3d28", roughness: 0.95 })
  );
  mound.scale.set(1.5, 0.32, 0.8);
  mound.position.y = 0.0;
  mound.receiveShadow = true;
  mound.castShadow = true;
  g.add(mound);
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.95, 0.06), woodMat);
  post.position.set(-0.45, 0.42, 0);
  post.castShadow = true;
  g.add(post);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.06), woodMat);
  bar.position.set(-0.45, 0.66, 0);
  bar.castShadow = true;
  g.add(bar);
  // A few picked wildflowers laid on the mound
  const petal = new THREE.MeshStandardMaterial({ color: "#f3e35a", roughness: 0.8 });
  for (let i = 0; i < 5; i++) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), petal);
    f.position.set(-0.1 + i * 0.09, 0.15 + (i % 2) * 0.02, -0.05 + (i % 3) * 0.05);
    g.add(f);
  }
  return g;
}

export function buildIslandFarmEnvironment(): FarmEnvironment {
  const group = new THREE.Group();
  group.name = "env_island_farm";
  const disposables: Array<{ dispose: () => void }> = [];

  const grassPBR = createMeadowGrassPBR(14, 14);
  const dirtPBR = createCanyonDirtPBR(3, 2);
  const logPBR = createWoodPlankPBR("#8a5f3c", "#3f2614", 2, 2);
  const railPBR = createWoodPlankPBR("#9c8663", "#4a3a26", 1, 1);
  for (const p of [grassPBR, dirtPBR, logPBR, railPBR]) disposables.push(p.map, p.roughnessMap, p.normalMap);

  // 1. Bright noon sky dome + sun disc + cumulus clouds
  group.add(buildDaySkyDome());
  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(2.0, 20, 14),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(5.5, 5.0, 4.0) })
  );
  sunDisc.position.set(-22, 30, -42);
  group.add(sunDisc);
  group.add(buildClouds());

  // 2. Meadow grass ground (receives crisp noon 3D character shadows)
  const grassMat = new THREE.MeshStandardMaterial({
    map: grassPBR.map,
    roughnessMap: grassPBR.roughnessMap,
    normalMap: grassPBR.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.94,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), grassMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // 3. Potato patch: dark tilled dirt rectangle with mounded ridges & leafy plants (left/center midground)
  const dirtMat = new THREE.MeshStandardMaterial({
    map: dirtPBR.map,
    roughnessMap: dirtPBR.roughnessMap,
    normalMap: dirtPBR.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughness: 0.92,
    color: "#8a6a50",
  });
  const patch = new THREE.Group();
  patch.position.set(-1.2, 0, -1.9);
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.6), dirtMat);
  bed.rotation.x = -Math.PI / 2;
  bed.position.y = 0.012;
  bed.receiveShadow = true;
  patch.add(bed);
  const ridgeMat = new THREE.MeshStandardMaterial({ color: "#5c4028", roughness: 0.96 });
  const leafMat = new THREE.MeshStandardMaterial({ color: "#3f7a2c", roughness: 0.82 });
  const leafLight = new THREE.MeshStandardMaterial({ color: "#6ea544", roughness: 0.8 });
  const leafGeo = new THREE.SphereGeometry(0.14, 9, 7);
  for (let r = 0; r < 5; r++) {
    const z = -1.4 + r * 0.72;
    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 5.0, 10), ridgeMat);
    ridge.rotation.z = Math.PI / 2;
    ridge.position.set(0, 0.06, z);
    ridge.scale.set(1, 1, 0.55);
    ridge.receiveShadow = true;
    ridge.castShadow = true;
    patch.add(ridge);
    for (let i = 0; i < 9; i++) {
      // Skip the plants right where the pig is rooting (chewed gap!)
      if ((r === 2 && (i === 5 || i === 6)) || (r === 4 && i >= 5 && i <= 7)) continue;
      const x = -2.2 + i * 0.55 + ((r * 7 + i * 3) % 5) * 0.02;
      for (let k = 0; k < 3; k++) {
        const leaf = new THREE.Mesh(leafGeo, k === 1 ? leafLight : leafMat);
        leaf.position.set(x + (k - 1) * 0.09, 0.2 + (k % 2) * 0.05, z + (k - 1) * 0.06);
        leaf.scale.set(1.1, 0.75, 1.0);
        leaf.castShadow = true;
        patch.add(leaf);
      }
    }
  }
  group.add(patch);

  // 4. Split-rail fence along the back and the right side (weathered grey-brown rails, zero outlines)
  const railMat = new THREE.MeshStandardMaterial({
    map: railPBR.map,
    roughnessMap: railPBR.roughnessMap,
    normalMap: railPBR.normalMap,
    roughness: 0.86,
  });
  const addFenceRun = (x0: number, z0: number, x1: number, z1: number, posts: number) => {
    for (let i = 0; i < posts; i++) {
      const t = i / (posts - 1);
      const px = x0 + (x1 - x0) * t;
      const pz = z0 + (z1 - z0) * t;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25, 0.14), railMat);
      post.position.set(px, 0.6, pz);
      post.rotation.y = (i % 3) * 0.08;
      post.castShadow = true;
      post.receiveShadow = true;
      group.add(post);
    }
    const len = Math.hypot(x1 - x0, z1 - z0);
    const ang = Math.atan2(z1 - z0, x1 - x0);
    for (const ry of [0.42, 0.88]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.1, 0.09), railMat);
      rail.position.set((x0 + x1) / 2, ry, (z0 + z1) / 2);
      rail.rotation.y = -ang;
      rail.castShadow = true;
      rail.receiveShadow = true;
      group.add(rail);
    }
  };
  addFenceRun(-9.0, -5.2, 9.0, -5.2, 10);
  addFenceRun(3.1, -5.2, 3.1, 1.6, 5);
  // A foreground fence post + rails on the far right for OTS framing
  addFenceRun(1.9, 2.3, 4.6, 3.9, 3);

  // 5. Log cabin with stone chimney, door & window (back-right beyond the fence)
  const logMat = new THREE.MeshStandardMaterial({
    map: logPBR.map,
    roughnessMap: logPBR.roughnessMap,
    normalMap: logPBR.normalMap,
    roughness: 0.84,
  });
  const cabin = new THREE.Group();
  cabin.position.set(5.2, 0, -9.4);
  cabin.rotation.y = THREE.MathUtils.degToRad(-28);
  const walls = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.6, 4.0), logMat);
  walls.position.y = 1.3;
  walls.castShadow = true;
  walls.receiveShadow = true;
  cabin.add(walls);
  // Stacked log rings along the front wall for realism
  const logGeo = new THREE.CylinderGeometry(0.17, 0.17, 5.3, 10);
  for (let i = 0; i < 7; i++) {
    const log = new THREE.Mesh(logGeo, logMat);
    log.rotation.z = Math.PI / 2;
    log.position.set(0, 0.2 + i * 0.36, 2.02);
    log.castShadow = true;
    cabin.add(log);
  }
  const roofMat = new THREE.MeshStandardMaterial({ color: "#4a3a2c", roughness: 0.9 });
  for (const s of [-1, 1]) {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.14, 2.6), roofMat);
    slope.position.set(0, 3.2, s * 1.05);
    slope.rotation.x = s * -0.62;
    slope.castShadow = true;
    cabin.add(slope);
  }
  const gable = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.5, 4), logMat);
  gable.rotation.y = Math.PI / 4;
  gable.scale.set(1.0, 1.0, 1.25);
  gable.position.y = 3.3;
  cabin.add(gable);
  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 1.6, 0.6),
    new THREE.MeshStandardMaterial({ color: "#6f6a62", roughness: 0.95 })
  );
  chimney.position.set(1.6, 3.4, -0.6);
  chimney.castShadow = true;
  cabin.add(chimney);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.9, 0.08), new THREE.MeshStandardMaterial({ color: "#3b2416", roughness: 0.8 }));
  door.position.set(-0.9, 0.95, 2.22);
  cabin.add(door);
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 0.08), new THREE.MeshStandardMaterial({ color: "#20324a", roughness: 0.2, metalness: 0.2 }));
  win.position.set(1.1, 1.55, 2.22);
  cabin.add(win);
  group.add(cabin);

  // Hay bales, a water barrel and a wheelbarrow near the fence line for cozy farm detail
  const hayMat = new THREE.MeshStandardMaterial({ color: "#c8a654", roughness: 0.95 });
  for (const [hx, hz, ry] of [
    [-5.4, -4.2, 0.3],
    [-4.6, -4.4, -0.2],
    [-5.0, -4.3, 0.1],
  ]) {
    const bale = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.6), hayMat);
    bale.position.set(hx, hz === -4.3 ? 0.83 : 0.28, hz);
    bale.rotation.y = ry;
    bale.castShadow = true;
    bale.receiveShadow = true;
    group.add(bale);
  }
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.31, 0.9, 16),
    new THREE.MeshStandardMaterial({ color: "#6d4a2f", roughness: 0.8 })
  );
  barrel.position.set(2.5, 0.45, -4.6);
  barrel.castShadow = true;
  barrel.receiveShadow = true;
  group.add(barrel);

  // 6. Douglas-fir treeline + far blue strait + mountains (open sky kept wide above)
  const trunkMat = new THREE.MeshStandardMaterial({ color: "#4a3324", roughness: 0.9 });
  const firMat = new THREE.MeshStandardMaterial({ color: "#1f4a2a", roughness: 0.9 });
  const firFar = new THREE.MeshStandardMaterial({ color: "#2b4f44", roughness: 0.95 });
  const firSpecs: Array<[number, number, number, boolean]> = [
    [-12.5, -12, 6.5, false],
    [-9.5, -14, 7.5, false],
    [-6.0, -15, 6.0, false],
    [-3.0, -16, 7.2, true],
    [0.5, -17, 6.4, true],
    [9.5, -16, 7.0, true],
    [12.5, -14, 6.2, false],
    [16, -12, 5.6, false],
    [-16, -10, 5.8, false],
  ];
  for (const [x, z, h, far] of firSpecs) {
    const fir = buildFir(h, trunkMat, far ? firFar : firMat);
    fir.position.set(x, 0, z);
    group.add(fir);
  }
  const seaMat = new THREE.MeshStandardMaterial({ color: "#2f6ea6", roughness: 0.28, metalness: 0.05 });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(140, 60), seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, -0.02, -52);
  group.add(sea);
  const mtnMat = new THREE.MeshStandardMaterial({ color: "#6d85b0", roughness: 1.0 });
  const mtnGeo = new THREE.ConeGeometry(1, 1, 5);
  for (const [x, w, h] of [
    [-30, 22, 7],
    [-10, 18, 5.5],
    [12, 26, 8],
    [34, 20, 6],
  ]) {
    const m = new THREE.Mesh(mtnGeo, mtnMat);
    m.position.set(x, h * 0.5 - 0.5, -70);
    m.scale.set(w, h, 10);
    group.add(m);
  }

  // 7. Hero pig rooting in the potato patch + epilogue grave at the same spot
  const pig = buildPig();
  pig.position.set(-0.15, 0, -0.5);
  pig.scale.setScalar(0.88);
  pig.rotation.y = THREE.MathUtils.degToRad(-150);
  group.add(pig);

  const grave = buildGrave(railMat);
  grave.position.set(0.05, 0.0, -0.5);
  grave.visible = false;
  group.add(grave);

  // 8. Lighting: high noon sun behind-left so crisp shadows fall toward camera, bright sky fill
  const keyLightPos = new THREE.Vector3(-5.5, 9.5, -6.5);
  const sun = new THREE.DirectionalLight("#fff3dc", 3.4);
  sun.position.copy(keyLightPos);
  sun.target.position.set(0.2, 0.4, 0.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 34;
  sun.shadow.camera.left = -8;
  sun.shadow.camera.right = 8;
  sun.shadow.camera.top = 8;
  sun.shadow.camera.bottom = -8;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 2.2;
  group.add(sun);
  group.add(sun.target);

  const hemi = new THREE.HemisphereLight("#bddcff", "#4f6b35", 1.35);
  group.add(hemi);
  const fill = new THREE.DirectionalLight("#dbe8ff", 0.75);
  fill.position.set(4.5, 3.0, 7.0);
  group.add(fill);

  return {
    group,
    keyLightPos,
    pig,
    grave,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
