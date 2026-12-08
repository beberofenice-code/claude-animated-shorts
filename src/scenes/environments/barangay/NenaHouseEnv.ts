// Aling Nena's old wooden house: plank walls, capiz shell window glowing with daylight, bright open doorway
// with a fresh line of salt across the threshold, a candle-lit side table with framed old photos, and a heavy
// narra cabinet. 100% PBR, ZERO environment outlines.
import * as THREE from "three";
import { createWoodPlankPBR } from "../../pbrTextures";
import { BuiltEnvironment } from "../GarageEnv";
import { createCapizTexture } from "./barangayTextures";
import { mulberry32 } from "../../pbrTextures";

export function buildNenaHouseEnvironment(): BuiltEnvironment {
  const group = new THREE.Group();
  group.name = "env_nena_house";
  const disp: Array<{ dispose: () => void }> = [];
  const rand = mulberry32(8080);

  const wallWood = createWoodPlankPBR("#7d5a3c", "#3a2414", 3, 2);
  const floorWood = createWoodPlankPBR("#5c3d28", "#2a1a10", 4, 4);
  const darkWood = createWoodPlankPBR("#3e2819", "#1c110a", 1, 2);
  for (const s of [wallWood, floorWood, darkWood]) disp.push(s.map, s.roughnessMap, s.normalMap);
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallWood.map,
    roughnessMap: wallWood.roughnessMap,
    normalMap: wallWood.normalMap,
    roughness: 0.8,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorWood.map,
    roughnessMap: floorWood.roughnessMap,
    normalMap: floorWood.normalMap,
    roughness: 0.55,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    map: darkWood.map,
    roughnessMap: darkWood.roughnessMap,
    normalMap: darkWood.normalMap,
    roughness: 0.6,
  });

  const fl = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), floorMat);
  fl.rotation.x = -Math.PI / 2;
  fl.receiveShadow = true;
  group.add(fl);

  // Back wall split around the doorway (doorway centred at x = -0.9, 1.0 wide, 2.1 tall)
  const backZ = -2.0;
  const addWall = (w: number, h: number, x: number, y: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat);
    m.position.set(x, y, backZ);
    m.receiveShadow = true;
    group.add(m);
  };
  addWall(2.6, 3.6, -2.7, 1.8);
  addWall(4.6, 3.6, 1.9, 1.8);
  addWall(1.0, 1.5, -0.9, 2.85);
  // Bright outdoor daylight beyond the open door
  const outside = new THREE.Mesh(
    new THREE.PlaneGeometry(1.0, 2.1),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.3, 1.9) })
  );
  outside.position.set(-0.9, 1.05, backZ - 0.25);
  group.add(outside);
  for (const dx of [-0.53, 0.53]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.15, 0.14), darkMat);
    jamb.position.set(-0.9 + dx, 1.07, backZ + 0.02);
    jamb.castShadow = true;
    group.add(jamb);
  }
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.1, 0.14), darkMat);
  head.position.set(-0.9, 2.15, backZ + 0.02);
  group.add(head);
  const threshold = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.05, 0.2), darkMat);
  threshold.position.set(-0.9, 0.025, backZ + 0.05);
  threshold.receiveShadow = true;
  group.add(threshold);

  // Line of coarse salt across the threshold
  const saltMat = new THREE.MeshStandardMaterial({ color: "#f4f4ee", roughness: 0.55 });
  const saltGeo = new THREE.BoxGeometry(0.018, 0.012, 0.018);
  for (let i = 0; i < 260; i++) {
    const g = new THREE.Mesh(saltGeo, saltMat);
    g.position.set(-1.38 + rand() * 0.96, 0.006 + rand() * 0.008, backZ + 0.24 + (rand() - 0.5) * 0.08);
    g.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    g.receiveShadow = true;
    group.add(g);
  }

  // Side walls
  const left = new THREE.Mesh(new THREE.PlaneGeometry(10, 3.6), wallMat);
  left.rotation.y = Math.PI / 2;
  left.position.set(-3.0, 1.8, 2);
  left.receiveShadow = true;
  group.add(left);
  const right = new THREE.Mesh(new THREE.PlaneGeometry(10, 3.6), wallMat);
  right.rotation.y = -Math.PI / 2;
  right.position.set(3.2, 1.8, 2);
  right.receiveShadow = true;
  group.add(right);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), darkMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, 3.4, 1);
  group.add(ceil);

  // Capiz window on the back wall (emissive daylight through shells)
  const capiz = createCapizTexture();
  disp.push(capiz);
  const win = new THREE.Mesh(
    new THREE.PlaneGeometry(1.0, 1.25),
    new THREE.MeshBasicMaterial({ map: capiz, color: new THREE.Color(1.55, 1.45, 1.2) })
  );
  win.position.set(1.15, 1.75, backZ + 0.01);
  group.add(win);
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.37, 0.06), darkMat);
  winFrame.position.set(1.15, 1.75, backZ - 0.02);
  group.add(winFrame);

  // Candle-lit side table with framed old photos
  const table = new THREE.Group();
  table.position.set(2.35, 0, -1.3);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 0.5), darkMat);
  top.position.y = 0.82;
  top.castShadow = true;
  top.receiveShadow = true;
  table.add(top);
  for (const [lx, lz] of [
    [-0.44, -0.2],
    [0.44, -0.2],
    [-0.44, 0.2],
    [0.44, 0.2],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.8, 0.05), darkMat);
    leg.position.set(lx, 0.4, lz);
    leg.castShadow = true;
    table.add(leg);
  }
  const lace = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.005, 0.42),
    new THREE.MeshStandardMaterial({ color: "#efe8d8", roughness: 0.9 })
  );
  lace.position.y = 0.855;
  table.add(lace);
  const frameMat = new THREE.MeshStandardMaterial({ color: "#8a6a32", metalness: 0.6, roughness: 0.35 });
  const photoMat = new THREE.MeshStandardMaterial({ color: "#a88f6a", roughness: 0.8 });
  for (const [fx, s] of [
    [-0.25, 1.0],
    [0.1, 0.8],
  ]) {
    const fr = new THREE.Mesh(new THREE.BoxGeometry(0.2 * s, 0.26 * s, 0.02), frameMat);
    fr.position.set(fx, 0.86 + 0.13 * s, -0.12);
    fr.rotation.x = -0.15;
    fr.castShadow = true;
    table.add(fr);
    const ph = new THREE.Mesh(new THREE.PlaneGeometry(0.15 * s, 0.2 * s), photoMat);
    ph.position.set(fx, 0.86 + 0.13 * s, -0.108);
    ph.rotation.x = -0.15;
    table.add(ph);
  }
  const waxMat = new THREE.MeshStandardMaterial({ color: "#f1e9d6", roughness: 0.6 });
  const flameMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(5.5, 3.4, 1.2) });
  for (const [cx, ch] of [
    [0.3, 0.2],
    [0.38, 0.14],
    [-0.38, 0.17],
  ]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, ch, 12), waxMat);
    c.position.set(cx, 0.86 + ch / 2, 0.05);
    c.castShadow = true;
    table.add(c);
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), flameMat);
    f.scale.y = 1.8;
    f.position.set(cx, 0.86 + ch + 0.03, 0.05);
    table.add(f);
  }
  const candleLight = new THREE.PointLight("#ffa648", 5.5, 5, 1.6);
  candleLight.position.set(0.1, 1.2, 0.1);
  table.add(candleLight);
  group.add(table);

  // Heavy old cabinet on the left
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.9, 0.5), darkMat);
  cab.position.set(-2.45, 0.95, -1.6);
  cab.castShadow = true;
  cab.receiveShadow = true;
  group.add(cab);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: "#20262a",
    roughness: 0.08,
    clearcoat: 1,
    transparent: true,
    opacity: 0.7,
  });
  for (const gx of [-0.25, 0.25]) {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.9), glassMat);
    g.position.set(-2.45 + gx, 1.3, -1.34);
    group.add(g);
  }
  // Woven banig mat on the floor
  const banig = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.01, 1.2),
    new THREE.MeshStandardMaterial({ color: "#a37e4c", roughness: 0.95 })
  );
  banig.position.set(0.4, 0.005, 0.6);
  banig.receiveShadow = true;
  group.add(banig);

  // Daylight key through the doorway/window + warm candle interior
  const keyLightPos = new THREE.Vector3(-1.6, 3.4, -5.5);
  const sun = new THREE.DirectionalLight("#fff1d8", 2.6);
  sun.position.copy(keyLightPos);
  sun.target.position.set(0, 0.5, 0.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 16;
  sun.shadow.camera.left = -4;
  sun.shadow.camera.right = 4;
  sun.shadow.camera.top = 4;
  sun.shadow.camera.bottom = -4;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 2.4;
  group.add(sun, sun.target);
  group.add(new THREE.HemisphereLight("#e8d8c0", "#3a2818", 1.15));
  const door = new THREE.PointLight("#fff2dc", 6, 6, 1.5);
  door.position.set(-0.9, 1.3, -1.6);
  group.add(door);

  return { group, keyLightPos, dispose: () => disp.forEach((d) => d.dispose()) };
}
