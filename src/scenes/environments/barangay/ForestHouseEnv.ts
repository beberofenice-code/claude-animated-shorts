// Late-afternoon bamboo thicket behind the old well: damp leaf-littered floor, dense leaning bamboo culms,
// low amber sun raking through misty green-grey air, the old stone well in the foreground, and the
// DOORLESS cement-and-dark-wood house covered in carved spirals, a mossy inscription, a high half-open
// wooden window, and a stack of old logs beneath it. 100% PBR, ZERO environment outlines.
import * as THREE from "three";
import { createWoodPlankPBR, mulberry32 } from "../../pbrTextures";
import { BuiltEnvironment } from "../GarageEnv";
import { createBambooPBR, createForestFloorPBR, createSpiralConcretePBR } from "./barangayTextures";

export const HOUSE_CENTER = new THREE.Vector3(0, 0, -3.0);
export const HOUSE_HALF = 1.7;
export const HOUSE_H = 2.85;
export const HOUSE_FRONT_Z = HOUSE_CENTER.z + HOUSE_HALF; // -1.3
export const HOUSE_WINDOW_POS = new THREE.Vector3(1.0, 2.38, HOUSE_FRONT_Z + 0.02);
export const LOG_STACK_TOP_Y = 1.02;

function buildStoneWell(stoneMat: THREE.Material, woodMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const rand = mulberry32(31);
  const ringR = 0.62;
  for (let layer = 0; layer < 4; layer++) {
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (layer % 2) * (Math.PI / n);
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.18, 0.2), stoneMat);
      s.position.set(Math.cos(a) * ringR, 0.09 + layer * 0.19, Math.sin(a) * ringR);
      s.rotation.y = -a + Math.PI / 2;
      s.rotation.z = (rand() - 0.5) * 0.06;
      s.castShadow = true;
      s.receiveShadow = true;
      g.add(s);
    }
  }
  const dark = new THREE.Mesh(
    new THREE.CircleGeometry(ringR - 0.08, 28),
    new THREE.MeshStandardMaterial({ color: "#050506", roughness: 1 })
  );
  dark.rotation.x = -Math.PI / 2;
  dark.position.y = 0.6;
  g.add(dark);
  for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.25, 0.09), woodMat);
    post.position.set(sx * 0.7, 1.05, 0);
    post.castShadow = true;
    g.add(post);
  }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.5, 10), woodMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.y = 1.6;
  bar.castShadow = true;
  g.add(bar);
  return g;
}

export function buildForestHouseEnvironment(): BuiltEnvironment {
  const group = new THREE.Group();
  group.name = "env_forest_doorless_house";
  const disp: Array<{ dispose: () => void }> = [];
  const rand = mulberry32(1974);

  const floor = createForestFloorPBR(10, 10);
  const bamboo = createBambooPBR(77);
  const front = createSpiralConcretePBR({ seed: 11, text: ["DITO INIIWAN ANG MGA", "HINDI NA KILALA"] });
  const side = createSpiralConcretePBR({ seed: 23 });
  const dark = createWoodPlankPBR("#3b2a1e", "#160e08", 1, 3);
  const logWood = createWoodPlankPBR("#6b5038", "#2e2016", 1, 1);
  for (const s of [floor, bamboo, front, side, dark, logWood]) disp.push(s.map, s.roughnessMap, s.normalMap);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(70, 70),
    new THREE.MeshStandardMaterial({
      map: floor.map,
      roughnessMap: floor.roughnessMap,
      normalMap: floor.normalMap,
      roughness: 0.95,
    })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // ---------- Doorless house ----------
  const frontMat = new THREE.MeshStandardMaterial({
    map: front.map,
    roughnessMap: front.roughnessMap,
    normalMap: front.normalMap,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughness: 0.92,
  });
  const sideMat = new THREE.MeshStandardMaterial({
    map: side.map,
    roughnessMap: side.roughnessMap,
    normalMap: side.normalMap,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughness: 0.92,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    map: dark.map,
    roughnessMap: dark.roughnessMap,
    normalMap: dark.normalMap,
    roughness: 0.75,
  });
  const house = new THREE.Group();
  house.position.copy(HOUSE_CENTER);
  const W = HOUSE_HALF * 2;
  const shell = new THREE.Mesh(new THREE.BoxGeometry(W, HOUSE_H, W), [sideMat, sideMat, darkMat, darkMat, frontMat, sideMat]);
  shell.position.y = HOUSE_H / 2;
  shell.castShadow = true;
  shell.receiveShadow = true;
  house.add(shell);
  // Dark timber corner posts, sill and top beams
  for (const [x, z] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, HOUSE_H + 0.1, 0.2), darkMat);
    p.position.set(x * HOUSE_HALF, (HOUSE_H + 0.1) / 2, z * HOUSE_HALF);
    p.castShadow = true;
    house.add(p);
  }
  for (const z of [-1, 1]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, 0.18, 0.22), darkMat);
    b.position.set(0, HOUSE_H, z * HOUSE_HALF);
    b.castShadow = true;
    house.add(b);
  }
  for (const x of [-1, 1]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, W + 0.3), darkMat);
    b.position.set(x * HOUSE_HALF, HOUSE_H, 0);
    house.add(b);
  }
  // Low hipped roof of weathered dark planks
  const roof = new THREE.Mesh(new THREE.ConeGeometry(W * 0.86, 1.0, 4, 1), darkMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = HOUSE_H + 0.55;
  roof.castShadow = true;
  house.add(roof);
  group.add(house);

  // High half-open wooden window on the front wall
  const winGroup = new THREE.Group();
  winGroup.position.copy(HOUSE_WINDOW_POS);
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.5, 0.08), darkMat);
  winGroup.add(winFrame);
  const winHole = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.36),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.08, 0.13, 0.13) })
  );
  winHole.position.z = 0.045;
  winGroup.add(winHole);
  // Pale glow line in the gap (faint light from the well inside)
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.07, 0.34),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 1.6, 1.6) })
  );
  glow.position.set(0.02, 0, 0.05);
  winGroup.add(glow);
  const shutterL = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.36, 0.03), darkMat);
  shutterL.position.set(-0.11, 0, 0.07);
  winGroup.add(shutterL);
  const shutterR = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.36, 0.03), darkMat);
  shutterR.position.set(0.17, 0, 0.11);
  shutterR.rotation.y = -0.55;
  winGroup.add(shutterR);
  group.add(winGroup);

  // Stack of old logs beneath the window
  const logMat = new THREE.MeshStandardMaterial({
    map: logWood.map,
    roughnessMap: logWood.roughnessMap,
    normalMap: logWood.normalMap,
    roughness: 0.85,
  });
  const endMat = new THREE.MeshStandardMaterial({ color: "#a58560", roughness: 0.9 });
  const logRows = [5, 4, 3, 2];
  const r0 = 0.13;
  logRows.forEach((count, row) => {
    for (let i = 0; i < count; i++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(r0, r0 * 1.05, 1.0, 14), [logMat, endMat, endMat]);
      log.rotation.x = Math.PI / 2;
      log.position.set(
        HOUSE_WINDOW_POS.x - ((count - 1) * r0 * 2) / 2 + i * r0 * 2 + (rand() - 0.5) * 0.02,
        r0 + row * r0 * 1.75,
        HOUSE_FRONT_Z + 0.55
      );
      log.rotation.z = (rand() - 0.5) * 0.1;
      log.castShadow = true;
      log.receiveShadow = true;
      group.add(log);
    }
  });

  // ---------- Old stone well (foreground) ----------
  const stoneMat = new THREE.MeshStandardMaterial({
    color: "#7b766a",
    roughness: 0.9,
    normalMap: side.normalMap,
  });
  const well = buildStoneWell(stoneMat, darkMat);
  well.position.set(-2.3, 0, 3.4);
  group.add(well);

  // ---------- Dense leaning bamboo culms ----------
  const bambooMat = new THREE.MeshStandardMaterial({
    map: bamboo.map,
    roughnessMap: bamboo.roughnessMap,
    normalMap: bamboo.normalMap,
    roughness: 0.55,
  });
  const leafMat = new THREE.MeshStandardMaterial({ color: "#3f5a2a", roughness: 0.8, side: THREE.DoubleSide });
  const clumps: Array<[number, number, number]> = [];
  for (let i = 0; i < 26; i++) {
    const a = rand() * Math.PI * 2;
    const rr = 5.2 + rand() * 9;
    const x = Math.cos(a) * rr;
    const z = -3 + Math.sin(a) * rr;
    // keep the camera corridor in front of the house open
    if (z > 0.5 && Math.abs(x) < 3.6) continue;
    clumps.push([x, z, 5 + Math.floor(rand() * 6)]);
  }
  clumps.push([-3.6, -0.4, 7], [3.9, -0.9, 8], [-4.2, -5.2, 9], [3.4, -6.4, 8], [0.5, -7.5, 9], [-5.5, 3.2, 6], [5.6, 2.4, 6]);
  for (const [cx, cz, n] of clumps) {
    for (let k = 0; k < n; k++) {
      const r = 0.045 + rand() * 0.035;
      const hgt = 7 + rand() * 5;
      const culm = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r, hgt, 10), bambooMat);
      culm.position.set(cx + (rand() - 0.5) * 0.7, hgt / 2, cz + (rand() - 0.5) * 0.7);
      culm.rotation.z = (rand() - 0.5) * 0.18;
      culm.rotation.x = (rand() - 0.5) * 0.18;
      culm.castShadow = true;
      group.add(culm);
    }
    // canopy leaf mass
    const canopy = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 + rand(), 0), leafMat);
    canopy.position.set(cx, 8 + rand() * 2.5, cz);
    canopy.scale.set(1.3, 0.7, 1.3);
    canopy.castShadow = true;
    group.add(canopy);
  }
  // Low undergrowth tufts
  const grassMat = new THREE.MeshStandardMaterial({ color: "#4d6630", roughness: 0.9, side: THREE.DoubleSide });
  for (let i = 0; i < 70; i++) {
    const x = (rand() - 0.5) * 14;
    const z = -8 + rand() * 13;
    if (Math.abs(x) < HOUSE_HALF + 0.6 && z > -5 && z < -0.6) continue;
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.12 + rand() * 0.12, 0.3 + rand() * 0.35, 5), grassMat);
    tuft.position.set(x, 0.15, z);
    tuft.receiveShadow = true;
    group.add(tuft);
  }

  // Misty late-afternoon sky dome (bright haze glowing through the culms)
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {},
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `varying vec3 vP;
      void main(){
        float h = clamp(vP.y, 0.0, 1.0);
        vec3 low = vec3(1.05, 0.98, 0.78);
        vec3 high = vec3(0.42, 0.52, 0.5);
        vec3 c = mix(low, high, pow(h, 0.55));
        float sun = pow(max(dot(vP, normalize(vec3(-0.85, 0.25, 0.2))), 0.0), 24.0);
        gl_FragColor = vec4(c + vec3(1.6, 1.0, 0.5) * sun, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), skyMat);
  group.add(sky);

  // ---------- Lighting: low amber sun raking through the thicket + cold misty fill ----------
  const keyLightPos = new THREE.Vector3(-6.5, 4.2, 1.5);
  const sun = new THREE.DirectionalLight("#ffb56a", 3.6);
  sun.position.copy(keyLightPos);
  sun.target.position.set(0.2, 0.6, -1.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 30;
  sun.shadow.camera.left = -8;
  sun.shadow.camera.right = 8;
  sun.shadow.camera.top = 8;
  sun.shadow.camera.bottom = -8;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 3;
  group.add(sun, sun.target);
  group.add(new THREE.HemisphereLight("#b4c8bc", "#3a3624", 1.9));
  const cool = new THREE.DirectionalLight("#b0cad6", 1.1);
  cool.position.set(4, 3, 6);
  group.add(cool);

  return { group, keyLightPos, dispose: () => disp.forEach((d) => d.dispose()) };
}
