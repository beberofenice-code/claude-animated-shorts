// Detailed 3D Provincial "Bahay na Bato" at the edge of town (ZERO environment outlines, 100% PBR).
// Two moods from one set:
//   - "night": abandoned, cold moonlight, flickering sodium streetlamp, broken capiz panes, vines, fireflies
//   - "day":   sunny move-in day, clear cold river along the right bank, palms, mango trees, moving boxes
// Features: weathered lime-stucco ground floor with barred windows + low BASEMENT VENT GRATES,
// overhanging timber upper storey with sliding capiz-shell windows & ventanilla balusters,
// rusted corrugated hip roof, picket fence & gate, dirt road, banana plants, sky dome & distant hills.
import * as THREE from "three";
import {
  createCorrugatedRoofPBR,
  createDampConcretePBR,
  createGrassDirtPBR,
  createWaterNormalMap,
  createWeatheredStuccoPBR,
  createWoodPlankPBR,
} from "../pbrTextures";
import {
  buildBananaPlant,
  buildCanopyTree,
  buildCoconutPalm,
  Disposable,
  makeGlowSprite,
  makeKeyLight,
  makeRadialTexture,
  mulberry,
  sm,
} from "./envKit";
import { BuiltEnvironment } from "./GarageEnv";

export type HouseMood = "night" | "day";

export interface ProvincialHouseEnvironment extends BuiltEnvironment {
  update: (frame: number, fps: number) => void;
}

/** Capiz-shell window grid texture (pearly translucent squares inside a dark wooden lattice). */
function makeCapizTexture(broken: boolean, night: boolean): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#3a2a1c";
  g.fillRect(0, 0, 256, 256);
  const rand = mulberry(broken ? 77 : 33);
  const n = 8;
  const cell = 256 / n;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const missing = broken && rand() < 0.28;
      if (missing) {
        g.fillStyle = "#07080a";
      } else {
        const l = night ? 34 + rand() * 18 : 205 + rand() * 35;
        g.fillStyle = night ? `rgb(${l * 0.85},${l * 0.9},${l})` : `rgb(${l},${l * 0.97},${l * 0.9})`;
      }
      g.fillRect(x * cell + 3, y * cell + 3, cell - 6, cell - 6);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function makeSkyDome(top: string, horizon: string, bottom: string): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTop: { value: new THREE.Color(top) },
      uHor: { value: new THREE.Color(horizon) },
      uBot: { value: new THREE.Color(bottom) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uBot;
      varying vec3 vDir;
      void main() {
        float h = vDir.y;
        vec3 col = h > 0.0 ? mix(uHor, uTop, pow(clamp(h * 1.6, 0.0, 1.0), 0.7)) : mix(uHor, uBot, clamp(-h * 4.0, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), mat);
  dome.renderOrder = -100;
  return dome;
}

export function buildProvincialHouseEnvironment(mood: HouseMood): ProvincialHouseEnvironment {
  const night = mood === "night";
  const group = new THREE.Group();
  group.name = `env_provincial_house_${mood}`;
  const disposables: Disposable[] = [];
  const track = <T extends Disposable>(d: T): T => {
    disposables.push(d);
    return d;
  };
  const rand = mulberry(night ? 1201 : 1202);

  // ---------- PBR material library ----------
  const grass = createGrassDirtPBR(night ? "#3f5a26" : "#5a7f2e", "#6f5a3e", 14, 14);
  const road = createGrassDirtPBR("#6a5538", "#7d6646", 12, 2);
  const stucco = createWeatheredStuccoPBR(night ? "#b9ae96" : "#d8ccb0", 3, 1);
  const siding = createWoodPlankPBR(night ? "#5a4030" : "#7a5638", "#2c1a10", 3, 2);
  const roofPBR = createCorrugatedRoofPBR(5, 3);
  const stepPBR = createDampConcretePBR(2, 1);
  const waterNormal = track(createWaterNormalMap(4, 14));
  [grass, road, stucco, siding, roofPBR, stepPBR].forEach((s) => track(s.map) && track(s.roughnessMap) && track(s.normalMap));

  const pbr = (set: typeof grass, opts: THREE.MeshStandardMaterialParameters = {}) =>
    track(
      new THREE.MeshStandardMaterial({
        map: set.map,
        roughnessMap: set.roughnessMap,
        normalMap: set.normalMap,
        ...opts,
      })
    );

  const grassMat = pbr(grass, { roughness: 0.95, normalScale: new THREE.Vector2(1.1, 1.1) });
  const roadMat = pbr(road, { roughness: 0.97 });
  const stuccoMat = pbr(stucco, { roughness: 0.92, normalScale: new THREE.Vector2(0.9, 0.9) });
  const sidingMat = pbr(siding, { roughness: 0.78, normalScale: new THREE.Vector2(1.0, 1.0) });
  const roofMat = pbr(roofPBR, { roughness: 0.62, metalness: 0.45, normalScale: new THREE.Vector2(1.4, 1.4), side: THREE.DoubleSide });
  const stepMat = pbr(stepPBR, { roughness: 0.9 });
  const darkWood = track(new THREE.MeshStandardMaterial({ color: night ? "#2a1c14" : "#3e2a1c", roughness: 0.7 }));
  const trimStone = track(new THREE.MeshStandardMaterial({ color: night ? "#8c8474" : "#bdb29a", roughness: 0.88 }));
  const voidMat = track(new THREE.MeshStandardMaterial({ color: "#050506", roughness: 1.0 }));
  const ironMat = track(new THREE.MeshStandardMaterial({ color: "#26231f", metalness: 0.7, roughness: 0.55 }));

  // ---------- Ground, road, path ----------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), grassMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(40, 2.3), roadMat);
  roadMesh.rotation.x = -Math.PI / 2;
  roadMesh.position.set(-14.6, 0.006, 1.05);
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  // Stepping-stone path from the gate to the front steps
  for (let i = 0; i < 5; i++) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.04, 14), stepMat);
    st.position.set((rand() - 0.5) * 0.18, 0.02, -0.75 - i * 0.42);
    st.scale.set(1.3, 1, 0.8);
    st.receiveShadow = true;
    group.add(st);
  }

  // ---------- House ----------
  const house = new THREE.Group();
  house.name = "bahay_na_bato";

  // Ground floor stucco block
  const gf = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.7, 5.0), stuccoMat);
  gf.position.set(0, 1.35, -5.7);
  house.add(gf);

  // Plinth / water table
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(6.56, 0.32, 5.16), trimStone);
  plinth.position.set(0, 0.16, -5.7);
  house.add(plinth);

  // Beam band between storeys
  const band = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.24, 5.9), darkWood);
  band.position.set(0, 2.78, -5.58);
  house.add(band);

  // Corbels under the overhang
  for (let i = 0; i < 7; i++) {
    const cb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.5), darkWood);
    cb.position.set(-3.0 + i, 2.52, -3.0);
    house.add(cb);
  }

  // Upper timber storey (overhangs the stucco front)
  const uf = new THREE.Mesh(new THREE.BoxGeometry(7.0, 2.5, 5.7), sidingMat);
  uf.position.set(0, 4.15, -5.6);
  house.add(uf);

  // Corner posts on upper storey
  for (const px of [-3.5, 3.5]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.5, 0.16), darkWood);
    post.position.set(px, 4.15, -2.76);
    house.add(post);
  }

  // Rusted corrugated hip roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 4, 1, true), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(4.25 * Math.SQRT2, 2.05, 3.45 * Math.SQRT2);
  roof.position.set(0, 5.4 + 1.025, -5.6);
  house.add(roof);
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.16, 7.0), darkWood);
  fascia.position.set(0, 5.36, -5.6);
  house.add(fascia);

  // Upper capiz windows (4 bays) + ventanillas
  const capizOk = track(makeCapizTexture(false, night));
  const capizBroken = track(makeCapizTexture(true, night));
  const capizMatOk = track(
    new THREE.MeshStandardMaterial({
      map: capizOk,
      roughness: 0.5,
      emissive: night ? "#000000" : "#2a2418",
      emissiveMap: capizOk,
      emissiveIntensity: night ? 0 : 0.25,
    })
  );
  const capizMatBroken = track(new THREE.MeshStandardMaterial({ map: capizBroken, roughness: 0.55 }));
  const bays = [-2.55, -0.85, 0.85, 2.55];
  bays.forEach((bx, i) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.5, 0.12), darkWood);
    frame.position.set(bx, 4.1, -2.72);
    house.add(frame);
    // Two sliding capiz panels; at night one bay is slid half open onto a black void
    const open = night && (i === 1 || i === 3);
    const paneMat = night && i % 2 === 0 ? capizMatBroken : capizMatOk;
    const p1 = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.32), paneMat);
    p1.position.set(bx - 0.32 + (open ? 0.18 : 0), 4.1, -2.64);
    house.add(p1);
    const p2 = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.32), paneMat);
    p2.position.set(bx + 0.32, 4.1, open ? -2.6 : -2.645);
    house.add(p2);
    if (open) {
      const gap = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 1.3), voidMat);
      gap.position.set(bx - 0.46, 4.1, -2.655);
      house.add(gap);
    }
    // Ventanilla with turned balusters
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.08, 0.22), darkWood);
    sill.position.set(bx, 3.3, -2.66);
    house.add(sill);
    const vent = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.42), voidMat);
    vent.position.set(bx, 3.05, -2.7);
    house.add(vent);
    for (let k = 0; k < 7; k++) {
      const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.42, 6), darkWood);
      bal.position.set(bx - 0.6 + k * 0.2, 3.05, -2.66);
      house.add(bal);
    }
  });

  // Ground-floor arched main door
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.45, 0.14), trimStone);
  doorFrame.position.set(0, 1.22, -3.17);
  house.add(doorFrame);
  const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.34, 2.1, 0.1), darkWood);
  doorLeaf.position.set(0, 1.05, -3.1);
  house.add(doorLeaf);
  for (const dx of [-0.34, 0.34]) {
    for (const dy of [0.55, 1.45]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.66, 0.03), darkWood);
      panel.position.set(dx, dy, -3.04);
      house.add(panel);
    }
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 14), ironMat);
  ring.position.set(0.12, 1.08, -3.02);
  house.add(ring);
  const lunette = new THREE.Mesh(new THREE.CircleGeometry(0.67, 24, 0, Math.PI), voidMat);
  lunette.position.set(0, 2.1, -3.09);
  house.add(lunette);

  // Ground-floor barred windows
  for (const wx of [-2.1, 2.1]) {
    const wf = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.36, 0.12), trimStone);
    wf.position.set(wx, 1.5, -3.17);
    house.add(wf);
    const wv = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.16), voidMat);
    wv.position.set(wx, 1.5, -3.105);
    house.add(wv);
    for (let k = 0; k < 6; k++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.16, 6), ironMat);
      bar.position.set(wx - 0.36 + k * 0.144, 1.5, -3.08);
      house.add(bar);
    }
  }

  // BASEMENT VENT GRATES at ground level (the scream "mula sa ilalim")
  for (const vx of [-2.7, -1.25, 1.25, 2.7]) {
    const vf = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.3, 0.1), trimStone);
    vf.position.set(vx, 0.26, -3.13);
    house.add(vf);
    const vv = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.2), voidMat);
    vv.position.set(vx, 0.26, -3.075);
    house.add(vv);
    for (let k = 0; k < 5; k++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.2, 0.02), ironMat);
      bar.position.set(vx - 0.2 + k * 0.1, 0.26, -3.06);
      house.add(bar);
    }
  }

  // Front steps
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(2.0 - i * 0.2, 0.16, 0.36), stepMat);
    s.position.set(0, 0.08 + i * 0.16, -2.2 - i * 0.3);
    house.add(s);
  }

  // Overgrown vines creeping up the facade (night is wilder)
  const vineMat = track(new THREE.MeshStandardMaterial({ color: night ? "#1f3318" : "#355c24", roughness: 0.85, flatShading: true }));
  const vineCount = night ? 34 : 14;
  for (let i = 0; i < vineCount; i++) {
    const v = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16 + rand() * 0.22, 0), vineMat);
    const side = rand() < 0.6 ? -1 : 1;
    v.position.set(side * (2.9 + rand() * 0.5), rand() * (night ? 3.4 : 1.6), -3.1 + rand() * 0.15);
    v.scale.set(1, 1.3, 0.45);
    house.add(v);
  }
  sm(house);
  group.add(house);

  // ---------- Fence & gate ----------
  const fenceMat = track(new THREE.MeshStandardMaterial({ color: night ? "#5d5446" : "#8c7a5e", roughness: 0.9 }));
  const picketGeo = new THREE.BoxGeometry(0.07, 1.05, 0.04);
  const xs: number[] = [];
  for (let x = -8; x <= 4.6; x += 0.17) if (Math.abs(x) > 0.95) xs.push(x);
  const pickets = new THREE.InstancedMesh(picketGeo, fenceMat, xs.length);
  const m4 = new THREE.Matrix4();
  xs.forEach((x, i) => {
    const tilt = night ? (rand() - 0.5) * 0.12 : (rand() - 0.5) * 0.03;
    const h = 1 - (night && rand() < 0.12 ? 0.35 : 0);
    m4.compose(new THREE.Vector3(x, 0.52 * h, -0.4), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, tilt)), new THREE.Vector3(1, h, 1));
    pickets.setMatrixAt(i, m4);
  });
  pickets.castShadow = true;
  pickets.receiveShadow = true;
  group.add(pickets);
  for (const ry of [0.3, 0.82]) {
    for (const sx of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(sx < 0 ? 7.1 : 3.7, 0.06, 0.05), fenceMat);
      rail.position.set(sx < 0 ? -4.5 : 2.8, ry, -0.43);
      sm(rail);
      group.add(rail);
    }
  }
  for (const gx of [-0.98, 0.98]) {
    const gp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.4, 0.16), fenceMat);
    gp.position.set(gx, 0.7, -0.4);
    sm(gp);
    group.add(gp);
  }
  // Swung-open gate leaf
  const gate = new THREE.Group();
  gate.position.set(0.92, 0, -0.4);
  gate.rotation.y = night ? -1.95 : -1.7;
  for (let k = 0; k < 5; k++) {
    const gpk = new THREE.Mesh(picketGeo, fenceMat);
    gpk.position.set(-0.12 - k * 0.17, 0.52, 0);
    gate.add(gpk);
  }
  const gr = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.06, 0.05), fenceMat);
  gr.position.set(-0.45, 0.6, -0.02);
  gate.add(gr);
  sm(gate);
  group.add(gate);

  // ---------- Vegetation ----------
  const leafHex = night ? "#1c3418" : "#2f5e22";
  const trees: Array<[THREE.Group, number, number, number]> = [
    [buildCanopyTree(11, 5.6, 2.6, leafHex), -5.6, -4.2, 0],
    [buildCanopyTree(29, 5.0, 2.3, leafHex), 5.0, -7.5, 1.2],
    [buildCanopyTree(41, 4.6, 2.0, leafHex), -9.5, -12, 0.4],
    [buildCoconutPalm(5, 8.2, 0.42), -7.2, -9.5, 0.3],
    [buildCoconutPalm(9, 7.4, -0.38), 7.2, -1.6, 2.6],
    [buildCoconutPalm(13, 9.0, 0.3), 3.6, -11, 1.0],
    [buildCoconutPalm(17, 7.8, 0.5), 9.5, -9, -0.6],
    [buildBananaPlant(3, 2.5), -3.7, -1.5, 0],
    [buildBananaPlant(7, 2.2), 3.9, -1.4, 1.4],
    [buildBananaPlant(19, 2.0), -4.6, -2.4, 0.8],
  ];
  for (const [t, x, z, ry] of trees) {
    t.position.set(x, 0, z);
    t.rotation.y = ry;
    if (night) {
      t.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
        if (m && m.color && (m.color.g > m.color.r)) m.color.multiplyScalar(0.6);
      });
    }
    group.add(t);
  }
  // Grass tufts / shrubs along fence line
  const shrubMat = track(new THREE.MeshStandardMaterial({ color: night ? "#20361a" : "#3d6b28", roughness: 0.9, flatShading: true }));
  for (let i = 0; i < 26; i++) {
    const sx = (rand() < 0.5 ? -1 : 1) * (1.3 + rand() * 6.5);
    const sh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22 + rand() * 0.25, 0), shrubMat);
    sh.position.set(sx, 0.12, -0.7 - rand() * 0.6);
    sh.scale.set(1.4, 0.8, 1);
    sm(sh);
    group.add(sh);
  }

  // Distant hills
  const hillMat = track(new THREE.MeshStandardMaterial({ color: night ? "#0d1712" : "#4b6e4a", roughness: 1.0, flatShading: true }));
  for (let i = 0; i < 6; i++) {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(10 + rand() * 8, 6 + rand() * 6, 7), hillMat);
    hill.position.set(-40 + i * 16 + rand() * 6, 2, -55 - rand() * 10);
    group.add(hill);
  }

  // ---------- River (right bank) ----------
  const waterMat = track(
    new THREE.MeshPhysicalMaterial({
      color: night ? "#0c1c22" : "#3f9aa3",
      roughness: 0.05,
      metalness: 0.0,
      normalMap: waterNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.6,
      transparent: true,
      opacity: 0.92,
    })
  );
  const river = new THREE.Mesh(new THREE.PlaneGeometry(9, 70), waterMat);
  river.rotation.x = -Math.PI / 2;
  river.position.set(10.6, 0.03, -10);
  river.receiveShadow = true;
  group.add(river);
  // Pebbly riverbed glimpse + bank rocks
  const bed = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 70),
    track(new THREE.MeshStandardMaterial({ color: night ? "#151a16" : "#6d7c64", roughness: 1 }))
  );
  bed.rotation.x = -Math.PI / 2;
  bed.position.set(10.6, -0.12, -10);
  group.add(bed);
  const rockMat = track(new THREE.MeshStandardMaterial({ color: night ? "#3a3c3a" : "#8a8a80", roughness: 0.75, flatShading: true }));
  for (let i = 0; i < 40; i++) {
    const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12 + rand() * 0.32, 0), rockMat);
    rk.position.set(6.0 + rand() * 0.7, 0.05, -40 + rand() * 60);
    rk.scale.set(1.2, 0.6, 1);
    rk.rotation.y = rand() * 3;
    sm(rk);
    group.add(rk);
  }

  // ---------- Day props: moving boxes on the front steps ----------
  if (!night) {
    const boxMat = track(new THREE.MeshStandardMaterial({ color: "#b08452", roughness: 0.82 }));
    const tapeMat = track(new THREE.MeshStandardMaterial({ color: "#d8c48e", roughness: 0.4 }));
    const boxes: Array<[number, number, number, number, number]> = [
      [1.55, 0.0, -1.6, 0.6, 0.2],
      [1.95, 0.0, -1.2, 0.5, -0.3],
      [1.6, 0.46, -1.55, 0.44, 0.5],
      [-1.7, 0.0, -1.5, 0.55, -0.15],
    ];
    for (const [bx, by, bz, s, ry] of boxes) {
      const b = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.8, s * 0.8), boxMat);
      body.position.y = s * 0.4;
      b.add(body);
      const tape = new THREE.Mesh(new THREE.BoxGeometry(s * 1.01, 0.02, 0.08), tapeMat);
      tape.position.y = s * 0.8 + 0.005;
      b.add(tape);
      b.position.set(bx, by, bz);
      b.rotation.y = ry;
      sm(b);
      group.add(b);
    }
  }

  // ---------- Sky ----------
  const dome = night ? makeSkyDome("#03060f", "#16223a", "#05070a") : makeSkyDome("#3f86d6", "#cfe4f2", "#8aa070");
  track(dome.geometry);
  track(dome.material as THREE.Material);
  group.add(dome);

  const glowTex = track(makeRadialTexture());

  // ---------- Lighting ----------
  let keyLightPos: THREE.Vector3;
  let lampLight: THREE.PointLight | null = null;
  let lampGlow: THREE.Sprite | null = null;
  const fireflies: THREE.Sprite[] = [];

  if (night) {
    keyLightPos = new THREE.Vector3(-7.5, 11.5, 7.5);
    const moon = makeKeyLight("#9db5f2", 1.55, keyLightPos, new THREE.Vector3(0, 1, -3), 9, 40);
    group.add(moon, moon.target);
    group.add(new THREE.HemisphereLight("#3d5a92", "#0b120c", 0.62));

    // Full moon (HDR bloom) behind the roofline
    const moonDisc = new THREE.Mesh(
      new THREE.SphereGeometry(1.6, 24, 16),
      track(new THREE.MeshBasicMaterial({ color: new THREE.Color("#e6eeff").multiplyScalar(2.6), fog: false }))
    );
    moonDisc.position.set(-9, 19, -55);
    group.add(moonDisc);
    const halo = makeGlowSprite("#9fb8ff", 1.6, 18, glowTex);
    (halo.material as THREE.SpriteMaterial).fog = false;
    halo.position.copy(moonDisc.position);
    track(halo.material);
    group.add(halo);

    // Wooden streetlamp with flickering sodium bulb
    const poleMat = track(new THREE.MeshStandardMaterial({ color: "#3b3026", roughness: 0.9 }));
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 4.4, 8), poleMat);
    pole.position.set(-2.7, 2.2, 0.0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.07, 0.07), poleMat);
    arm.position.set(-2.3, 4.2, 0.0);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 14, 1, true), ironMat);
    shade.position.set(-1.9, 4.08, 0.0);
    sm(pole);
    sm(arm);
    group.add(pole, arm, shade);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 12, 8),
      track(new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffc27a").multiplyScalar(4.5) }))
    );
    bulb.position.set(-1.9, 4.0, 0.0);
    group.add(bulb);
    lampGlow = makeGlowSprite("#ffb35a", 1.4, 1.6, glowTex);
    track(lampGlow.material);
    lampGlow.position.copy(bulb.position);
    group.add(lampGlow);
    lampLight = new THREE.PointLight("#ffae5c", 26, 13, 1.5);
    lampLight.position.set(-1.9, 3.9, 0.1);
    group.add(lampLight);

    // Fireflies drifting near the shrubs (tiny HDR bloom pricks)
    for (let i = 0; i < 16; i++) {
      const ff = makeGlowSprite("#d6ff7a", 3.0, 0.09, glowTex);
      track(ff.material);
      ff.position.set((rand() - 0.5) * 12, 0.4 + rand() * 1.4, -1.2 - rand() * 2.5);
      ff.userData.seed = rand() * 10;
      ff.userData.base = ff.position.clone();
      fireflies.push(ff);
      group.add(ff);
    }
  } else {
    keyLightPos = new THREE.Vector3(8, 12, 9);
    const sun = makeKeyLight("#fff0d4", 3.3, keyLightPos, new THREE.Vector3(0, 1, -3), 10, 40);
    group.add(sun, sun.target);
    group.add(new THREE.HemisphereLight("#bfdcff", "#5b6b3c", 1.35));
    const bounce = new THREE.PointLight("#ffe2b0", 6, 12, 1.5);
    bounce.position.set(0, 1.6, 2.5);
    group.add(bounce);
  }

  const update = (frame: number, fps: number) => {
    const t = frame / fps;
    waterNormal.offset.set(t * 0.015, -t * 0.12);
    if (lampLight && lampGlow) {
      // Deterministic sodium-lamp flicker with occasional dips
      const f = 0.86 + 0.1 * Math.sin(t * 23.0) * Math.sin(t * 7.3) + (Math.sin(t * 3.1) > 0.97 ? -0.45 : 0);
      lampLight.intensity = 26 * f;
      (lampGlow.material as THREE.SpriteMaterial).opacity = Math.max(0.3, f);
    }
    fireflies.forEach((ff) => {
      const s = ff.userData.seed as number;
      const b = ff.userData.base as THREE.Vector3;
      ff.position.set(b.x + Math.sin(t * 0.6 + s) * 0.3, b.y + Math.sin(t * 0.9 + s * 2) * 0.15, b.z + Math.cos(t * 0.5 + s) * 0.25);
      (ff.material as THREE.SpriteMaterial).opacity = Math.max(0, Math.sin(t * 2.2 + s * 3));
    });
  };

  return {
    group,
    keyLightPos,
    update,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
