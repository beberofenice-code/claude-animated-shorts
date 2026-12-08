// Detailed 3D Night Barangay Street + Old Well exterior (ZERO environment outlines, 100% PBR + practical lighting).
// Features: sodium-orange concrete lamppost (HDR bloom + shadow-casting spot), the barangay hall facade with its
// glowing fluorescent window and signboard, cracked asphalt road + packed dirt, an old stone well (balon) with a
// wooden roof, bucket and rope, coconut palms, dark hedges, a distant hut, cool shadow-casting moonlight, and a
// night-sky dome whose clouds twist into a faint spiral: the story's recurring mark.
import * as THREE from "three";
import { createCanyonDirtPBR, createCinderBlockPBR, createConcreteFloorPBR, createPaintedWallPBR, createWoodPlankPBR } from "../pbrTextures";
import { BuiltEnvironment } from "./GarageEnv";

export interface StreetEnvironment extends BuiltEnvironment {
  /** Sodium lamppost power 0..1 (used for the flicker when the old tanod vanishes). */
  setLampPower: (power: number) => void;
}

/** World position of the lamppost base and the old well so characters can be staged against them. */
export const STREET_LAMP_POS: [number, number, number] = [1.9, 0, -0.9];
export const STREET_WELL_POS: [number, number, number] = [-2.4, 0, -0.4];

function buildSpiralNightSky(): { mesh: THREE.Mesh; material: THREE.ShaderMaterial } {
  const geo = new THREE.SphereGeometry(70, 48, 32);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color("#040716") },
      uMid: { value: new THREE.Color("#0c1736") },
      uHorizon: { value: new THREE.Color("#22314f") },
      uCloud: { value: new THREE.Color("#5b6c93") },
      uSpiralDir: { value: new THREE.Vector3(-0.25, 0.5, -0.85).normalize() },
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
      uniform vec3 uCloud;
      uniform vec3 uSpiralDir;
      varying vec3 vDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.22, h));
        col = mix(col, uZenith, smoothstep(0.18, 0.7, h));

        // Local frame around the spiral direction
        vec3 c = uSpiralDir;
        vec3 t1 = normalize(cross(c, vec3(0.0, 1.0, 0.0)));
        vec3 t2 = cross(t1, c);
        float u = dot(d, t1);
        float v = dot(d, t2);
        float r = length(vec2(u, v));
        float th = atan(v, u);
        float arms = 0.5 + 0.5 * cos(th * 2.0 - 10.5 * log(r * 9.0 + 0.35));
        float fall = smoothstep(0.78, 0.12, r) * smoothstep(0.015, 0.09, r);
        float grain = 0.72 + 0.28 * noise(vec2(th * 3.0, r * 40.0));
        float spiral = pow(arms, 2.6) * fall * grain * step(0.0, d.y + 0.02);
        // Soft generic cloud wisps elsewhere
        float wisp = noise(d.xz * 6.0 + d.y * 2.0) * noise(d.xz * 13.0) * smoothstep(0.0, 0.3, h) * 0.22;
        col += uCloud * (spiral * 0.75 + wisp);

        // Scattered stars
        vec2 sp = d.xz / max(0.08, d.y) * 18.0;
        float star = step(0.9975, hash(floor(sp))) * smoothstep(0.1, 0.4, h) * (1.0 - spiral);
        col += vec3(0.75, 0.82, 1.0) * star * 0.9;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  return { mesh, material: mat };
}

function makeSignTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 112;
  const g = c.getContext("2d")!;
  g.fillStyle = "#1e3b7a";
  g.fillRect(0, 0, 512, 112);
  g.fillStyle = "#f4f1e6";
  g.font = "900 54px 'DejaVu Sans', 'Liberation Sans', Arial, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("BARANGAY HALL", 256, 58);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildBarangayStreetEnvironment(): StreetEnvironment {
  const group = new THREE.Group();
  group.name = "env_barangay_street";
  const disposables: Array<{ dispose: () => void }> = [];

  const dirtPBR = createCanyonDirtPBR(8, 8);
  const roadPBR = createConcreteFloorPBR(8, 2);
  const facadePBR = createPaintedWallPBR("#b3a884", 3, 2);
  const stonePBR = createCinderBlockPBR("#7a756b", 3, 2);
  const woodPBR = createWoodPlankPBR("#5a3f2a", "#2b1a10", 2, 2);
  for (const set of [dirtPBR, roadPBR, facadePBR, stonePBR, woodPBR]) {
    disposables.push(set.map, set.roughnessMap, set.normalMap);
  }

  // 1. Sky dome
  const sky = buildSpiralNightSky();
  disposables.push(sky.material);
  group.add(sky.mesh);

  // 2. Packed dirt ground + cracked asphalt road + curb
  const dirtMat = new THREE.MeshStandardMaterial({
    map: dirtPBR.map,
    roughnessMap: dirtPBR.roughnessMap,
    normalMap: dirtPBR.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    color: "#5e5a4c",
    roughness: 0.95,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), dirtMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  const roadMat = new THREE.MeshStandardMaterial({
    map: roadPBR.map,
    roughnessMap: roadPBR.roughnessMap,
    normalMap: roadPBR.normalMap,
    color: "#44474c",
    roughness: 0.7,
  });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(90, 5.2), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.012, 3.6);
  road.receiveShadow = true;
  group.add(road);
  const curb = new THREE.Mesh(
    new THREE.BoxGeometry(90, 0.12, 0.28),
    new THREE.MeshStandardMaterial({ color: "#8d8a80", roughness: 0.85 })
  );
  curb.position.set(0, 0.06, 1.05);
  curb.receiveShadow = true;
  curb.castShadow = true;
  group.add(curb);

  // 3. Barangay hall facade (behind the lamppost) with glowing fluorescent window, door and signboard
  const facadeMat = new THREE.MeshStandardMaterial({
    map: facadePBR.map,
    roughnessMap: facadePBR.roughnessMap,
    normalMap: facadePBR.normalMap,
    roughness: 0.88,
  });
  const building = new THREE.Group();
  building.position.set(0.6, 0, -4.3);
  const body = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.2, 4.0), facadeMat);
  body.position.y = 1.6;
  body.castShadow = true;
  body.receiveShadow = true;
  building.add(body);
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(7.0, 0.16, 4.8),
    new THREE.MeshStandardMaterial({ color: "#5c3a2c", roughness: 0.6, metalness: 0.35 })
  );
  roof.position.set(0, 3.28, 0.2);
  roof.castShadow = true;
  building.add(roof);
  for (let i = 0; i < 8; i++) {
    const rib = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.06, 4.8),
      new THREE.MeshStandardMaterial({ color: "#3f271d", roughness: 0.7, metalness: 0.3 })
    );
    rib.position.set(-3.2 + i * 0.9, 3.38, 0.2);
    building.add(rib);
  }
  const winGlow = new THREE.MeshStandardMaterial({
    color: "#e8fff3",
    emissive: "#bfffdc",
    emissiveIntensity: 2.6,
    roughness: 0.3,
  });
  const facadeWin = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.3), winGlow);
  facadeWin.position.set(-1.4, 1.75, 2.005);
  building.add(facadeWin);
  const louverMat = new THREE.MeshStandardMaterial({ color: "#2a2a28", roughness: 0.6 });
  for (let i = 0; i < 6; i++) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.05, 0.05), louverMat);
    l.position.set(-1.4, 1.2 + i * 0.22, 2.03);
    building.add(l);
  }
  const frameMat = new THREE.MeshStandardMaterial({ color: "#2f2318", roughness: 0.7 });
  for (const [bx, by, bw, bh] of [
    [-1.4, 2.45, 1.66, 0.1],
    [-1.4, 1.05, 1.66, 0.1],
    [-2.18, 1.75, 0.1, 1.5],
    [-0.62, 1.75, 0.1, 1.5],
  ]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.1), frameMat);
    f.position.set(bx, by, 2.03);
    building.add(f);
  }
  const doorMat = new THREE.MeshStandardMaterial({
    map: woodPBR.map,
    roughnessMap: woodPBR.roughnessMap,
    normalMap: woodPBR.normalMap,
    roughness: 0.6,
  });
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.96, 2.1, 0.08), doorMat);
  door.position.set(1.3, 1.05, 2.02);
  building.add(door);
  const signTex = makeSignTexture();
  disposables.push(signTex);
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.48),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.7 })
  );
  sign.position.set(0.2, 2.72, 2.012);
  building.add(sign);
  const porchBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 12, 10),
    new THREE.MeshStandardMaterial({ color: "#fff1cf", emissive: "#ffc477", emissiveIntensity: 3.2 })
  );
  porchBulb.position.set(1.3, 2.35, 2.12);
  building.add(porchBulb);
  const porchPt = new THREE.PointLight("#ffbe74", 5.5, 6, 1.7);
  porchPt.position.set(1.3, 2.3, 2.3);
  building.add(porchPt);
  // Low concrete step + planter hedges along the facade
  const step = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 0.16, 0.7),
    new THREE.MeshStandardMaterial({ color: "#8d8a80", roughness: 0.85 })
  );
  step.position.set(1.3, 0.08, 2.35);
  step.receiveShadow = true;
  building.add(step);
  group.add(building);

  const hedgeMat = new THREE.MeshStandardMaterial({ color: "#16271b", roughness: 0.98 });
  for (const [hx, hz, hs] of [
    [-2.4, -1.9, 1.1],
    [-3.3, -1.7, 0.9],
    [3.6, -1.9, 1.0],
    [4.5, -1.6, 0.8],
    [-0.35, 2.35, 0.75],
    [-1.1, 2.6, 0.6],
    [5.5, 1.6, 0.9],
  ]) {
    const hedge = new THREE.Mesh(new THREE.SphereGeometry(hs, 14, 10), hedgeMat);
    hedge.scale.set(1.3, 0.75, 1.0);
    hedge.position.set(hx, hs * 0.55, hz);
    hedge.castShadow = true;
    hedge.receiveShadow = true;
    group.add(hedge);
  }

  // 4. Concrete lamppost with sodium lamp head
  const poleMat = new THREE.MeshStandardMaterial({ color: "#8a8a82", roughness: 0.85 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.12, 5.0, 12), poleMat);
  pole.position.set(STREET_LAMP_POS[0], 2.5, STREET_LAMP_POS[2]);
  pole.castShadow = true;
  pole.receiveShadow = true;
  group.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.07, 0.07), poleMat);
  arm.position.set(STREET_LAMP_POS[0] - 0.4, 4.85, STREET_LAMP_POS[2]);
  arm.rotation.z = 0.18;
  group.add(arm);
  const lampHead = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.12, 0.24),
    new THREE.MeshStandardMaterial({ color: "#3b3b3b", roughness: 0.5, metalness: 0.4 })
  );
  lampHead.position.set(STREET_LAMP_POS[0] - 0.8, 4.78, STREET_LAMP_POS[2]);
  group.add(lampHead);
  const lampMat = new THREE.MeshStandardMaterial({
    color: "#ffe3b0",
    emissive: "#ffac3c",
    emissiveIntensity: 5.5,
    roughness: 0.25,
  });
  const lampBulb = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.18), lampMat);
  lampBulb.position.set(STREET_LAMP_POS[0] - 0.8, 4.7, STREET_LAMP_POS[2]);
  group.add(lampBulb);

  const lampSpot = new THREE.SpotLight("#ffa63a", 55, 15, 0.82, 0.55, 1.4);
  lampSpot.position.set(STREET_LAMP_POS[0] - 0.8, 4.68, STREET_LAMP_POS[2]);
  lampSpot.target.position.set(STREET_LAMP_POS[0] - 0.9, 0, STREET_LAMP_POS[2] + 0.4);
  lampSpot.castShadow = true;
  lampSpot.shadow.mapSize.set(1024, 1024);
  lampSpot.shadow.bias = -0.0005;
  lampSpot.shadow.normalBias = 0.02;
  group.add(lampSpot);
  group.add(lampSpot.target);
  // Warm pool of light on the ground under the lamp
  const poolCanvas = document.createElement("canvas");
  poolCanvas.width = 256;
  poolCanvas.height = 256;
  const pctx = poolCanvas.getContext("2d")!;
  const pg = pctx.createRadialGradient(128, 128, 10, 128, 128, 126);
  pg.addColorStop(0, "rgba(255, 176, 80, 0.45)");
  pg.addColorStop(0.5, "rgba(255, 160, 70, 0.18)");
  pg.addColorStop(1, "rgba(255, 150, 60, 0)");
  pctx.fillStyle = pg;
  pctx.fillRect(0, 0, 256, 256);
  const poolTex = new THREE.CanvasTexture(poolCanvas);
  poolTex.colorSpace = THREE.SRGBColorSpace;
  disposables.push(poolTex);
  const poolMat = new THREE.MeshBasicMaterial({
    map: poolTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), poolMat);
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(STREET_LAMP_POS[0] - 0.9, 0.02, STREET_LAMP_POS[2] + 0.4);
  group.add(pool);

  // 5. Old stone well (balon) with wooden roof, crossbar, rope and bucket
  const stoneMat = new THREE.MeshStandardMaterial({
    map: stonePBR.map,
    roughnessMap: stonePBR.roughnessMap,
    normalMap: stonePBR.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    color: "#8f8a7e",
    roughness: 0.92,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodPBR.map,
    roughnessMap: woodPBR.roughnessMap,
    normalMap: woodPBR.normalMap,
    roughness: 0.7,
  });
  const well = new THREE.Group();
  well.position.set(STREET_WELL_POS[0], 0, STREET_WELL_POS[2]);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.72, 0.95, 24), stoneMat);
  ring.position.y = 0.475;
  ring.castShadow = true;
  ring.receiveShadow = true;
  well.add(ring);
  const hole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.5, 0.1, 24),
    new THREE.MeshStandardMaterial({ color: "#040405", roughness: 1 })
  );
  hole.position.y = 0.93;
  well.add(hole);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.07, 10, 28), stoneMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.95;
  rim.castShadow = true;
  well.add(rim);
  for (const px of [-0.58, 0.58]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.95, 0.09), woodMat);
    post.position.set(px, 0.975, 0);
    post.castShadow = true;
    well.add(post);
  }
  const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.3, 10), woodMat);
  crossbar.rotation.z = Math.PI / 2;
  crossbar.position.y = 1.72;
  crossbar.castShadow = true;
  well.add(crossbar);
  for (const s of [-1, 1]) {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 0.75), woodMat);
    slope.position.set(0, 2.12, s * 0.3);
    slope.rotation.x = s * 0.62;
    slope.castShadow = true;
    well.add(slope);
  }
  const rope = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.9, 6),
    new THREE.MeshStandardMaterial({ color: "#8b7a55", roughness: 0.95 })
  );
  rope.position.set(0.1, 1.28, 0.05);
  well.add(rope);
  const bucket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.11, 0.22, 14),
    new THREE.MeshStandardMaterial({ color: "#4a4038", roughness: 0.75, metalness: 0.35 })
  );
  bucket.position.set(0.1, 0.9, 0.05);
  bucket.castShadow = true;
  well.add(bucket);
  group.add(well);

  // 6. Coconut palms, a far nipa hut, a second distant lamppost glow
  const trunkMat = new THREE.MeshStandardMaterial({ color: "#3b2f24", roughness: 0.95 });
  const frondMat = new THREE.MeshStandardMaterial({ color: "#17301f", roughness: 0.95, side: THREE.DoubleSide });
  const buildPalm = (x: number, z: number, h: number, lean: number) => {
    const palm = new THREE.Group();
    palm.position.set(x, 0, z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.2, h, 9), trunkMat);
    trunk.position.y = h / 2;
    trunk.rotation.z = lean;
    trunk.castShadow = true;
    palm.add(trunk);
    const crownX = Math.sin(-lean) * h;
    for (let i = 0; i < 9; i++) {
      const frond = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 2.6), frondMat);
      const a = (i / 9) * Math.PI * 2;
      frond.position.set(crownX + Math.cos(a) * 1.0, h - 0.4, Math.sin(a) * 1.0);
      frond.rotation.set(Math.PI / 2 - 0.55, -a, 0, "YXZ");
      frond.castShadow = true;
      palm.add(frond);
    }
    group.add(palm);
  };
  buildPalm(-5.2, -6.0, 6.0, 0.12);
  buildPalm(4.8, -7.5, 6.8, -0.1);
  buildPalm(-7.5, 1.5, 5.6, 0.2);
  buildPalm(7.0, -2.5, 6.2, -0.16);
  buildPalm(-4.4, -2.6, 5.2, 0.06);

  const hut = new THREE.Group();
  hut.position.set(8.0, 0, -9.5);
  const hutBody = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 2.0, 2.6),
    new THREE.MeshStandardMaterial({ color: "#5a4a36", roughness: 0.95 })
  );
  hutBody.position.y = 1.4;
  hut.add(hutBody);
  const hutRoof = new THREE.Mesh(
    new THREE.ConeGeometry(2.6, 1.6, 4),
    new THREE.MeshStandardMaterial({ color: "#3d3224", roughness: 0.98 })
  );
  hutRoof.position.y = 3.2;
  hutRoof.rotation.y = Math.PI / 4;
  hut.add(hutRoof);
  group.add(hut);

  // 7. Lighting: cool moon key (shadow-casting), night hemisphere fill
  const keyLightPos = new THREE.Vector3(-6.5, 8.5, 4.5);
  const moon = new THREE.DirectionalLight("#8ea6ec", 2.1);
  moon.position.copy(keyLightPos);
  moon.target.position.set(-0.5, 0.0, -0.5);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.camera.near = 1;
  moon.shadow.camera.far = 30;
  moon.shadow.camera.left = -9;
  moon.shadow.camera.right = 9;
  moon.shadow.camera.top = 9;
  moon.shadow.camera.bottom = -9;
  moon.shadow.bias = -0.0004;
  moon.shadow.normalBias = 0.03;
  moon.shadow.radius = 2.4;
  group.add(moon);
  group.add(moon.target);

  const hemi = new THREE.HemisphereLight("#35507f", "#1a1712", 0.85);
  group.add(hemi);

  const setLampPower = (power: number) => {
    const p = Math.max(0, Math.min(1, power));
    lampMat.emissiveIntensity = 5.5 * p;
    lampSpot.intensity = 55 * p;
    poolMat.opacity = p;
  };

  return {
    group,
    keyLightPos,
    setLampPower,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
