// Barangay San Isidro plaza: the two-storey barangay hall with its gable clock, the old stone well beside it,
// stilt houses, mango trees and a dirt road. Three looks for Part 6:
//   "faded" — the 1974 memory-world (overcast, colour drained, giant spiral painted across the clouds, clock 10:17)
//   "night" — present-day 10:17 pm (moonlight, lamp post, spiral glowing in the sky that can shatter)
//   "day"   — the next afternoon (warm sun, blue sky, the well capped with fresh cement + a rain puddle)
// 100% PBR surfaces, shadow-casting key light, hemisphere fill, practical lights. ZERO outlines.
import * as THREE from "three";
import {
  createPaintedWallPBR,
  createWoodPlankPBR,
  makeCanvas,
  mulberry32,
  PBRMapSet,
} from "../../pbrTextures";
import { BuiltEnvironment } from "../GarageEnv";

export type TownMode = "faded" | "night" | "day";

export const TOWN_WELL_POS = new THREE.Vector3(3.2, 0, -2.2);
export const TOWN_WELL_RIM_Y = 0.78;
export const HALL_FRONT_Z = -4.5;
export const HALL_CLOCK_POS = new THREE.Vector3(0, 5.35, HALL_FRONT_Z + 0.09);

export interface TownParts {
  setClock: (hours: number, minutes: number) => void;
  lid: THREE.Mesh;
  sky: { uShatter: { value: number }; uTime: { value: number }; uSpiral: { value: number } };
  cap?: THREE.Group;
}

function pbrMat(set: PBRMapSet, color: string, rough = 0.88): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map: set.map,
    roughnessMap: set.roughnessMap,
    normalMap: set.normalMap,
    roughness: rough,
    color,
  });
}

function signTexture(): THREE.CanvasTexture {
  const [c, g] = makeCanvas(1024, 160);
  g.fillStyle = "#e9e1cc";
  g.fillRect(0, 0, 1024, 160);
  g.strokeStyle = "#2a3a5c";
  g.lineWidth = 10;
  g.strokeRect(8, 8, 1008, 144);
  g.fillStyle = "#24365c";
  g.font = '900 78px "DejaVu Sans", Arial, sans-serif';
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("BARANGAY SAN ISIDRO", 512, 84);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function clockFaceTexture(): THREE.CanvasTexture {
  const S = 512;
  const [c, g] = makeCanvas(S, S);
  g.fillStyle = "#f2ecda";
  g.beginPath();
  g.arc(S / 2, S / 2, S / 2 - 4, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#2b2620";
  g.lineWidth = 22;
  g.stroke();
  g.fillStyle = "#2b2620";
  g.font = '700 58px "DejaVu Serif", Georgia, serif';
  g.textAlign = "center";
  g.textBaseline = "middle";
  const roman = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    g.save();
    g.translate(S / 2 + Math.cos(a) * 180, S / 2 + Math.sin(a) * 180);
    g.font = i % 3 === 0 ? '800 56px "DejaVu Serif", Georgia, serif' : '700 40px "DejaVu Serif", Georgia, serif';
    g.fillText(roman[i], 0, 0);
    g.restore();
  }
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const r0 = i % 5 === 0 ? 214 : 224;
    g.lineWidth = i % 5 === 0 ? 7 : 3;
    g.beginPath();
    g.moveTo(S / 2 + Math.cos(a) * r0, S / 2 + Math.sin(a) * r0);
    g.lineTo(S / 2 + Math.cos(a) * 236, S / 2 + Math.sin(a) * 236);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const SKY_FRAG = `uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uSpiralCol; uniform float uSpiral;
  uniform float uShatter; uniform float uTime; uniform float uClouds; varying vec3 vP;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
  void main(){
    vec3 d = normalize(vP);
    float h = clamp(d.y, 0.0, 1.0);
    vec3 c = mix(uHorizon, uTop, pow(h, 0.6));
    vec2 sp = d.xz / max(0.15, d.y + 0.35);
    float cl = noise(sp * 1.3 + uTime * 0.02) * 0.6 + noise(sp * 3.1) * 0.4;
    c = mix(c, uHorizon * 1.08, smoothstep(0.55, 0.85, cl) * uClouds * smoothstep(0.02, 0.25, h));
    // Giant spiral centred high over the barangay hall
    vec3 ctr = normalize(vec3(0.0, 0.8, -0.6));
    float r = acos(clamp(dot(d, ctr), -1.0, 1.0));
    vec3 ax = normalize(cross(ctr, vec3(0.0, 1.0, 0.0)));
    vec3 ay = cross(ax, ctr);
    float th = atan(dot(d, ay), dot(d, ax));
    float arms = sin(th * 2.0 - r * 11.0 + uTime * 0.6);
    float band = smoothstep(0.55, 0.95, arms) * smoothstep(1.25, 0.15, r);
    // Shatter: the spiral breaks into drifting shards along cracks, then fades away
    vec2 cell = floor(vec2(th * 3.2, r * 9.0));
    float shard = hash(cell);
    float alive = 1.0 - smoothstep(shard * 0.7, shard * 0.7 + 0.25, uShatter);
    vec2 fc = fract(vec2(th * 3.2, r * 9.0));
    float crack = (1.0 - smoothstep(0.0, 0.06, min(min(fc.x, 1.0 - fc.x), min(fc.y, 1.0 - fc.y))))
      * smoothstep(0.0, 0.15, uShatter) * (1.0 - smoothstep(0.6, 1.0, uShatter)) * smoothstep(1.25, 0.2, r);
    c = mix(c, uSpiralCol, band * uSpiral * alive);
    c += vec3(1.6, 2.2, 2.2) * crack * uSpiral;
    gl_FragColor = vec4(c, 1.0);
  }`;

export function buildTownEnvironment(mode: TownMode): BuiltEnvironment & { parts: TownParts } {
  const group = new THREE.Group();
  group.name = `env_town_${mode}`;
  const disp: Array<{ dispose: () => void }> = [];
  const rand = mulberry32(1974 + (mode === "night" ? 1 : mode === "day" ? 2 : 0));
  const track = <T extends { dispose: () => void }>(x: T) => (disp.push(x), x);

  // ---------- Ground: packed dirt yard + cracked concrete plaza ----------
  // Light packed earth + pale weathered concrete (the garage/canyon presets are far too dark for daylight)
  const dirt = createPaintedWallPBR("#b09c7c", 14, 14);
  const plaza = createPaintedWallPBR("#c2bdb2", 5, 4);
  const wall = createPaintedWallPBR(mode === "faded" ? "#cfc6ae" : "#e4dcc2", 3, 2);
  const trim = createPaintedWallPBR("#3e5a7a", 2, 1);
  const wood = createWoodPlankPBR("#7a5536", "#43301e", 3, 2);
  for (const s of [dirt, plaza, wall, trim, wood]) disp.push(s.map, s.roughnessMap, s.normalMap);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), pbrMat(dirt, "#ffffff", 0.96));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);
  const plazaM = new THREE.Mesh(new THREE.PlaneGeometry(12, 9), pbrMat(plaza, "#ffffff", 0.9));
  plazaM.rotation.x = -Math.PI / 2;
  plazaM.position.set(0, 0.006, -0.3);
  plazaM.receiveShadow = true;
  group.add(plazaM);

  // ---------- Barangay hall ----------
  const hall = new THREE.Group();
  const HW = 8;
  const HH = 4.6;
  const HD = 5;
  hall.position.set(0, 0, HALL_FRONT_Z - HD / 2);
  const wallMat = pbrMat(wall, "#ffffff", 0.85);
  const body = new THREE.Mesh(new THREE.BoxGeometry(HW, HH, HD), wallMat);
  body.position.y = HH / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  hall.add(body);
  // Gable front + roof
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-HW / 2 - 0.2, 0);
  gableShape.lineTo(HW / 2 + 0.2, 0);
  gableShape.lineTo(0, 1.9);
  gableShape.closePath();
  const gable = new THREE.Mesh(new THREE.ExtrudeGeometry(gableShape, { depth: HD, bevelEnabled: false }), wallMat);
  gable.position.set(0, HH, -HD / 2);
  gable.castShadow = true;
  hall.add(gable);
  const roofMat = new THREE.MeshStandardMaterial({ color: mode === "faded" ? "#6e6a62" : "#8a3c2a", roughness: 0.7, metalness: 0.25 });
  const slope = Math.hypot(HW / 2 + 0.5, 1.9);
  for (const s of [-1, 1]) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(slope, 0.1, HD + 0.8), roofMat);
    roof.position.set((s * (HW / 2 + 0.5)) / 2, HH + 0.98, 0);
    roof.rotation.z = -s * Math.atan2(1.9, HW / 2 + 0.5);
    roof.castShadow = true;
    hall.add(roof);
  }
  const trimMat = pbrMat(trim, "#ffffff", 0.7);
  const band = new THREE.Mesh(new THREE.BoxGeometry(HW + 0.12, 0.22, 0.14), trimMat);
  band.position.set(0, 2.35, HD / 2 + 0.05);
  hall.add(band);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(HW + 0.16, 0.4, HD + 0.16), trimMat);
  plinth.position.y = 0.2;
  plinth.receiveShadow = true;
  hall.add(plinth);
  // Windows (2 storeys) + door + steps
  const glassMat = new THREE.MeshStandardMaterial({
    color: "#1c2228",
    roughness: 0.18,
    metalness: 0.4,
    emissive: new THREE.Color(mode === "night" ? "#000000" : "#000000"),
  });
  const frameMat = pbrMat(wood, "#ffffff", 0.8);
  const addWindow = (x: number, y: number, w: number, h: number) => {
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassMat);
    gl.position.set(x, y, HD / 2 + 0.012);
    hall.add(gl);
    for (const [fx, fy, fw, fh] of [
      [x, y + h / 2, w + 0.16, 0.08],
      [x, y - h / 2, w + 0.22, 0.1],
      [x - w / 2, y, 0.08, h],
      [x + w / 2, y, 0.08, h],
      [x, y, 0.05, h],
    ]) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.08), frameMat);
      f.position.set(fx, fy, HD / 2 + 0.04);
      f.castShadow = true;
      hall.add(f);
    }
  };
  for (const x of [-3.0, -1.6, 1.6, 3.0]) {
    addWindow(x, 1.45, 0.9, 1.2);
    addWindow(x, 3.45, 0.9, 1.1);
  }
  addWindow(0, 3.45, 1.2, 1.1);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.0, 0.08), frameMat);
  door.position.set(0, 1.4, HD / 2 + 0.03);
  hall.add(door);
  for (let i = 0; i < 3; i++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(2.4 - i * 0.3, 0.14, 0.5 - i * 0.12), trimMat);
    st.position.set(0, 0.07 + i * 0.14, HD / 2 + 0.25 - i * 0.06);
    st.receiveShadow = true;
    st.castShadow = true;
    hall.add(st);
  }
  // Sign board
  const signTex = track(signTexture());
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 0.72),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6, emissive: new THREE.Color("#ffffff"), emissiveMap: signTex, emissiveIntensity: mode === "night" ? 0.12 : 0.25 })
  );
  sign.position.set(0, 2.72, HD / 2 + 0.06);
  hall.add(sign);
  group.add(hall);

  // Gable clock with movable hands
  const clockTex = track(clockFaceTexture());
  const clock = new THREE.Group();
  clock.position.copy(HALL_CLOCK_POS);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.1, 40), new THREE.MeshStandardMaterial({ color: "#2e2a24", roughness: 0.5, metalness: 0.6 }));
  rim.rotation.x = Math.PI / 2;
  clock.add(rim);
  const face = new THREE.Mesh(
    new THREE.CircleGeometry(0.6, 48),
    new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.55, emissive: new THREE.Color("#ffffff"), emissiveMap: clockTex, emissiveIntensity: mode === "night" ? 0.55 : 0.18 })
  );
  face.position.z = 0.055;
  clock.add(face);
  const handMat = new THREE.MeshStandardMaterial({ color: "#16140f", roughness: 0.4, metalness: 0.5 });
  const mkHand = (len: number, w: number, z: number) => {
    const pivot = new THREE.Group();
    const h = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.02), handMat);
    h.position.y = len / 2 - 0.06;
    pivot.add(h);
    pivot.position.z = z;
    clock.add(pivot);
    return pivot;
  };
  const hourHand = mkHand(0.36, 0.06, 0.075);
  const minuteHand = mkHand(0.52, 0.04, 0.09);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 16), handMat);
  hub.rotation.x = Math.PI / 2;
  hub.position.z = 0.1;
  clock.add(hub);
  group.add(clock);
  const setClock = (hours: number, minutes: number) => {
    minuteHand.rotation.z = -(minutes / 60) * Math.PI * 2;
    hourHand.rotation.z = -(((hours % 12) + minutes / 60) / 12) * Math.PI * 2;
  };
  setClock(10, 17);

  // ---------- Old stone well beside the hall ----------
  const stoneMat = new THREE.MeshStandardMaterial({ color: mode === "faded" ? "#a8a49a" : "#a09888", roughness: 0.9, flatShading: true });
  const well = new THREE.Group();
  well.position.copy(TOWN_WELL_POS);
  const ringR = 0.6;
  for (let layer = 0; layer < 4; layer++) {
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (layer % 2) * (Math.PI / n);
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.2), stoneMat);
      s.position.set(Math.cos(a) * ringR, 0.09 + layer * 0.19, Math.sin(a) * ringR);
      s.rotation.y = -a + Math.PI / 2;
      s.rotation.z = (rand() - 0.5) * 0.06;
      s.castShadow = true;
      s.receiveShadow = true;
      well.add(s);
    }
  }
  const hole = new THREE.Mesh(new THREE.CircleGeometry(ringR - 0.1, 32), new THREE.MeshBasicMaterial({ color: "#050506" }));
  hole.rotation.x = -Math.PI / 2;
  hole.position.y = 0.7;
  well.add(hole);
  // Heavy wooden lid (carved warning spiral painted on by texture of planks)
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(ringR + 0.06, ringR + 0.06, 0.09, 32), pbrMat(wood, "#b08a64", 0.85));
  lid.position.y = TOWN_WELL_RIM_Y + 0.045;
  lid.castShadow = true;
  lid.receiveShadow = true;
  well.add(lid);
  let cap: THREE.Group | undefined;
  if (mode === "day") {
    // Sealed for good: rough fresh-cement dome poured over the mouth and the lid, with a rain puddle on top
    cap = new THREE.Group();
    const cementMat = pbrMat(plaza, "#e8e4dc", 0.95);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(ringR + 0.14, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), cementMat);
    dome.scale.y = 0.32;
    dome.position.y = TOWN_WELL_RIM_Y - 0.02;
    dome.castShadow = true;
    dome.receiveShadow = true;
    cap.add(dome);
    for (let i = 0; i < 9; i++) {
      const a = rand() * Math.PI * 2;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.08 + rand() * 0.07), stoneMat);
      rock.position.set(Math.cos(a) * (ringR + 0.05), TOWN_WELL_RIM_Y + 0.02, Math.sin(a) * (ringR + 0.05));
      rock.castShadow = true;
      cap.add(rock);
    }
    well.add(cap);
    lid.visible = false;
  }
  group.add(well);

  // ---------- Stilt houses lining the road ----------
  const houseWall = pbrMat(wood, "#d8c09c", 0.85);
  const nipaMat = new THREE.MeshStandardMaterial({ color: mode === "faded" ? "#857c68" : "#9a7e4e", roughness: 0.95 });
  const postMat = pbrMat(wood, "#6a4a30", 0.9);
  const houses: Array<[number, number, number]> = [
    [-8.2, -3.2, 0.25],
    [-8.6, 3.8, -0.2],
    [8.8, 2.6, 0.3],
    [-3.5, 10.5, Math.PI],
    [4.5, 11.0, Math.PI + 0.1],
    [9.5, -6.5, -0.4],
  ];
  for (const [x, z, ry] of houses) {
    const h = new THREE.Group();
    h.position.set(x, 0, z);
    h.rotation.y = ry;
    const bodyH = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.3, 3), houseWall);
    bodyH.position.y = 2.25;
    bodyH.castShadow = true;
    bodyH.receiveShadow = true;
    h.add(bodyH);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.8, 1.8, 4), nipaMat);
    roof.position.y = 4.3;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    h.add(roof);
    for (const px of [-1.4, 1.4])
      for (const pz of [-1.3, 1.3]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 1.1, 8), postMat);
        p.position.set(px, 0.55, pz);
        p.castShadow = true;
        h.add(p);
      }
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.8), new THREE.MeshStandardMaterial({
      color: "#1d1a16",
      emissive: new THREE.Color(mode === "night" ? "#ffb060" : "#000000"),
      emissiveIntensity: mode === "night" && rand() > 0.4 ? 1.6 : 0,
    }));
    win.position.set(0, 2.4, 1.51);
    h.add(win);
    group.add(h);
  }

  // ---------- Mango trees ----------
  const barkMat = new THREE.MeshStandardMaterial({ color: "#4a3a2a", roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ color: mode === "faded" ? "#6a7060" : "#3f6a2e", roughness: 0.85, flatShading: true });
  const trees: Array<[number, number]> = [[-6.2, -6.8], [6.4, -7.5], [-5.6, 6.5], [7.2, 7.0], [-12, -1], [12.5, -2.5]];
  for (const [x, z] of trees) {
    const t = new THREE.Group();
    t.position.set(x, 0, z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 3.0, 8), barkMat);
    trunk.position.y = 1.5;
    trunk.castShadow = true;
    t.add(trunk);
    for (let i = 0; i < 4; i++) {
      const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2 + rand() * 0.6, 1), leafMat);
      blob.position.set((rand() - 0.5) * 1.8, 3.4 + rand() * 1.0, (rand() - 0.5) * 1.8);
      blob.castShadow = true;
      blob.receiveShadow = true;
      t.add(blob);
    }
    group.add(t);
  }

  // ---------- Lamp post by the well ----------
  const lamp = new THREE.Group();
  lamp.position.set(TOWN_WELL_POS.x + 1.6, 0, TOWN_WELL_POS.z - 0.8);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.6, 8), new THREE.MeshStandardMaterial({ color: "#2a2c2e", roughness: 0.5, metalness: 0.6 }));
  pole.position.y = 1.8;
  pole.castShadow = true;
  lamp.add(pole);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 16, 12),
    new THREE.MeshBasicMaterial({ color: mode === "night" ? new THREE.Color(4.0, 2.6, 1.2) : new THREE.Color("#c8c4b8") })
  );
  bulb.position.set(-0.3, 3.55, 0);
  lamp.add(bulb);
  group.add(lamp);

  // ---------- Sky dome ----------
  const skyCfg = {
    faded: { top: "#9a9a94", hor: "#d8d2c2", spiral: "#5a564e", amt: 0.85, clouds: 1.0 },
    night: { top: "#060a18", hor: "#1c2440", spiral: "#7fd8d0", amt: 0.8, clouds: 0.35 },
    day: { top: "#4f86c8", hor: "#cfe0ee", spiral: "#ffffff", amt: 0.0, clouds: 0.7 },
  }[mode];
  const skyUniforms = {
    uTop: { value: new THREE.Color(skyCfg.top) },
    uHorizon: { value: new THREE.Color(skyCfg.hor) },
    uSpiralCol: { value: new THREE.Color(skyCfg.spiral) },
    uSpiral: { value: skyCfg.amt },
    uShatter: { value: 0 },
    uTime: { value: 0 },
    uClouds: { value: skyCfg.clouds },
  };
  const skyMat = track(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: skyUniforms,
      vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: SKY_FRAG,
    })
  );
  const sky = new THREE.Mesh(new THREE.SphereGeometry(70, 48, 24), skyMat);
  group.add(sky);

  // ---------- Lighting ----------
  let keyLightPos: THREE.Vector3;
  const key = new THREE.DirectionalLight();
  if (mode === "faded") {
    keyLightPos = new THREE.Vector3(-5, 10, 7);
    key.color.set("#f0ece2");
    key.intensity = 2.0;
    group.add(new THREE.HemisphereLight("#dcd8cc", "#5c584e", 1.7));
  } else if (mode === "night") {
    keyLightPos = new THREE.Vector3(7, 10, 5);
    key.color.set("#9ab8e8");
    key.intensity = 1.5;
    group.add(new THREE.HemisphereLight("#34426a", "#0e0e14", 0.75));
    const lampLight = new THREE.PointLight("#ffbe6a", 18, 12, 1.6);
    lampLight.position.set(lamp.position.x - 0.3, 3.4, lamp.position.z);
    lampLight.castShadow = false;
    group.add(lampLight);
    const hallWash = new THREE.SpotLight("#ffd29a", 30, 16, 0.7, 0.6, 1.4);
    hallWash.position.set(0, 3.2, 3.5);
    hallWash.target.position.set(0, 3.5, HALL_FRONT_Z);
    group.add(hallWash, hallWash.target);
  } else {
    keyLightPos = new THREE.Vector3(-8, 6.5, 6);
    key.color.set("#ffdcae");
    key.intensity = 3.1;
    group.add(new THREE.HemisphereLight("#c2d8f2", "#6a5a40", 1.5));
  }
  key.position.copy(keyLightPos);
  key.target.position.set(1.5, 0, -2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 40;
  key.shadow.camera.left = -11;
  key.shadow.camera.right = 11;
  key.shadow.camera.top = 11;
  key.shadow.camera.bottom = -11;
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.03;
  key.shadow.radius = mode === "faded" ? 6 : 3;
  group.add(key, key.target);

  return {
    group,
    keyLightPos,
    dispose: () => disp.forEach((d) => d.dispose()),
    parts: { setClock, lid, sky: skyUniforms, cap },
  };
}
