// Mang Tomas's sari-sari store (morning): mint plaster walls, wooden counter with glass candy jars,
// packed product shelves, hanging snack sachet strips, a bare practical bulb, and the old wall calendar
// with today's date spiralled in red ink. 100% PBR, ZERO environment outlines.
import * as THREE from "three";
import { createConcreteFloorPBR, createPaintedWallPBR, createWoodPlankPBR } from "../../pbrTextures";
import { BuiltEnvironment } from "../GarageEnv";
import { createCalendarTexture, createShelfGoodsTexture } from "./barangayTextures";

export const STORE_CALENDAR_POS = new THREE.Vector3(-2.37, 1.62, -0.95);

export function buildStoreEnvironment(): BuiltEnvironment {
  const group = new THREE.Group();
  group.name = "env_sari_sari_store";
  const disp: Array<{ dispose: () => void }> = [];

  const wall = createPaintedWallPBR("#6f9f8a", 3, 2);
  const floor = createConcreteFloorPBR(4, 4);
  const wood = createWoodPlankPBR("#7a5236", "#3c2414", 2, 2);
  const darkWood = createWoodPlankPBR("#4e3322", "#24160c", 2, 2);
  for (const s of [wall, floor, wood, darkWood]) disp.push(s.map, s.roughnessMap, s.normalMap);

  const wallMat = new THREE.MeshStandardMaterial({
    map: wall.map,
    roughnessMap: wall.roughnessMap,
    normalMap: wall.normalMap,
    roughness: 0.88,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    map: floor.map,
    roughnessMap: floor.roughnessMap,
    normalMap: floor.normalMap,
    roughness: 0.7,
    color: "#b8b0a0",
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: wood.map,
    roughnessMap: wood.roughnessMap,
    normalMap: wood.normalMap,
    roughness: 0.62,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    map: darkWood.map,
    roughnessMap: darkWood.roughnessMap,
    normalMap: darkWood.normalMap,
    roughness: 0.7,
  });

  const fl = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), floorMat);
  fl.rotation.x = -Math.PI / 2;
  fl.receiveShadow = true;
  group.add(fl);

  const back = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), wallMat);
  back.position.set(0, 2, -2.2);
  back.receiveShadow = true;
  group.add(back);
  const left = new THREE.Mesh(new THREE.PlaneGeometry(10, 4), wallMat);
  left.rotation.y = Math.PI / 2;
  left.position.set(-2.4, 2, 1);
  left.receiveShadow = true;
  group.add(left);
  // Right wall with bright open doorway (morning street outside)
  const rightA = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 4), wallMat);
  rightA.rotation.y = -Math.PI / 2;
  rightA.position.set(2.6, 2, -1.1);
  rightA.receiveShadow = true;
  group.add(rightA);
  const rightB = new THREE.Mesh(new THREE.PlaneGeometry(5, 4), wallMat);
  rightB.rotation.y = -Math.PI / 2;
  rightB.position.set(2.6, 2, 3.6);
  group.add(rightB);
  const lintel = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.6), wallMat);
  lintel.rotation.y = -Math.PI / 2;
  lintel.position.set(2.6, 3.2, 0.7);
  group.add(lintel);
  const outside = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 2.4),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, 2.15, 1.75) })
  );
  outside.rotation.y = -Math.PI / 2;
  outside.position.set(2.75, 1.2, 0.7);
  group.add(outside);

  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), darkWoodMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, 3.3, 0.5);
  group.add(ceil);
  for (let i = 0; i < 6; i++) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.14, 0.12), darkWoodMat);
    beam.position.set(0, 3.2, -2 + i * 1.1);
    beam.castShadow = true;
    group.add(beam);
  }

  // Counter with glass top display
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.96, 0.62), woodMat);
  counter.position.set(0.1, 0.48, -0.78);
  counter.castShadow = true;
  counter.receiveShadow = true;
  group.add(counter);
  const counterTop = new THREE.Mesh(
    new THREE.BoxGeometry(3.5, 0.05, 0.7),
    new THREE.MeshStandardMaterial({ color: "#3a2a1e", roughness: 0.35 })
  );
  counterTop.position.set(0.1, 0.985, -0.78);
  counterTop.receiveShadow = true;
  group.add(counterTop);
  // Painted counter front panels
  const panelMat = new THREE.MeshStandardMaterial({ color: "#c8473a", roughness: 0.66 });
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.02), panelMat);
    p.position.set(-1.1 + i * 0.8, 0.5, -0.46);
    group.add(p);
  }

  // Glass candy jars on the counter
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: "#e8f2f0",
    roughness: 0.05,
    transmission: 0.0,
    transparent: true,
    opacity: 0.35,
    clearcoat: 1,
    envMapIntensity: 1.6,
  });
  const lidMat = new THREE.MeshStandardMaterial({ color: "#d63a2c", roughness: 0.4, metalness: 0.2 });
  const candyCols = ["#f2c230", "#e0412f", "#5fb34a", "#f07fb4", "#f5f0e6"];
  const jarXs = [-1.3, -0.95, -0.6, 1.2];
  jarXs.forEach((jx, i) => {
    const jar = new THREE.Group();
    jar.position.set(jx, 1.01, -0.7);
    const fill = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.2, 20),
      new THREE.MeshStandardMaterial({ color: candyCols[i % candyCols.length], roughness: 0.45 })
    );
    fill.position.y = 0.11;
    jar.add(fill);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.3, 24), glassMat);
    body.position.y = 0.15;
    jar.add(body);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 20), lidMat);
    lid.position.y = 0.33;
    jar.add(lid);
    jar.traverse((o) => ((o as THREE.Mesh).castShadow = true));
    group.add(jar);
  });

  // Back shelves packed with goods
  const goodsTexes = [createShelfGoodsTexture(3), createShelfGoodsTexture(7), createShelfGoodsTexture(12)];
  goodsTexes.forEach((t) => disp.push(t));
  for (let s = 0; s < 4; s++) {
    const y = 0.55 + s * 0.52;
    const board = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.04, 0.42), woodMat);
    board.position.set(0.2, y, -1.95);
    board.receiveShadow = true;
    board.castShadow = true;
    group.add(board);
    const goods = new THREE.Mesh(
      new THREE.BoxGeometry(3.5, 0.36, 0.3),
      [
        new THREE.MeshStandardMaterial({ color: "#555" }),
        new THREE.MeshStandardMaterial({ color: "#555" }),
        new THREE.MeshStandardMaterial({ color: "#777" }),
        new THREE.MeshStandardMaterial({ color: "#333" }),
        new THREE.MeshStandardMaterial({ map: goodsTexes[s % 3], roughness: 0.5 }),
        new THREE.MeshStandardMaterial({ color: "#555" }),
      ]
    );
    goods.position.set(0.2, y + 0.2, -1.98);
    goods.receiveShadow = true;
    group.add(goods);
    // A few round cans in front for depth
    for (let k = 0; k < 7; k++) {
      const can = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.13, 14),
        new THREE.MeshStandardMaterial({
          color: ["#c92f2f", "#e7c43a", "#2b6db5", "#dddddd"][(k + s) % 4],
          metalness: 0.55,
          roughness: 0.3,
        })
      );
      can.position.set(-1.3 + k * 0.48 + (s % 2) * 0.2, y + 0.085, -1.78);
      can.castShadow = true;
      group.add(can);
    }
  }
  for (const px of [-1.6, 2.0]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.2, 0.42), woodMat);
    post.position.set(px, 1.1, -1.95);
    group.add(post);
  }

  // Hanging snack sachet strips (on the right, clear of faces)
  const sachetCols = ["#f2b630", "#d8392b", "#2f7fc1", "#3f9d4c", "#e86a2b"];
  for (let i = 0; i < 5; i++) {
    for (let k = 0; k < 6; k++) {
      const sc = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.13, 0.008),
        new THREE.MeshStandardMaterial({ color: sachetCols[(i + k) % 5], roughness: 0.3, metalness: 0.25 })
      );
      sc.position.set(1.35 + i * 0.15, 2.55 - k * 0.14, -0.55);
      sc.rotation.y = 0.2 * Math.sin(i * 3 + k);
      group.add(sc);
    }
  }
  const wire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.005, 0.005, 1.0, 6),
    new THREE.MeshStandardMaterial({ color: "#444", metalness: 0.8, roughness: 0.4 })
  );
  wire.rotation.z = Math.PI / 2;
  wire.position.set(1.65, 2.64, -0.55);
  group.add(wire);

  // Old wall calendar (behind the store)
  const calTex = createCalendarTexture();
  disp.push(calTex);
  const cal = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.59),
    new THREE.MeshStandardMaterial({ map: calTex, roughness: 0.85 })
  );
  cal.position.copy(STORE_CALENDAR_POS);
  cal.rotation.y = Math.PI / 2;
  cal.rotation.x = 0.03;
  cal.receiveShadow = true;
  group.add(cal);
  const nail = new THREE.Mesh(
    new THREE.SphereGeometry(0.012, 8, 6),
    new THREE.MeshStandardMaterial({ color: "#888", metalness: 0.9, roughness: 0.3 })
  );
  nail.position.set(STORE_CALENDAR_POS.x + 0.01, STORE_CALENDAR_POS.y + 0.32, STORE_CALENDAR_POS.z);
  group.add(nail);

  // Rice sacks stacked in the front-left corner (foreground depth for the calendar insert)
  const sackMat = new THREE.MeshStandardMaterial({ color: "#d9ccb0", roughness: 0.95 });
  for (const [sx, sy, sz] of [
    [-2.05, 0.2, -0.2],
    [-1.75, 0.2, -0.25],
    [-1.92, 0.55, -0.22],
  ]) {
    const sack = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.22, 6, 12), sackMat);
    sack.rotation.z = Math.PI / 2;
    sack.position.set(sx, sy, sz);
    sack.scale.set(1, 1, 1.4);
    sack.castShadow = true;
    sack.receiveShadow = true;
    group.add(sack);
  }

  // Bare practical bulb over the counter (HDR bloom)
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, 0.9, 6),
    new THREE.MeshStandardMaterial({ color: "#222" })
  );
  cord.position.set(-0.4, 2.85, -0.95);
  group.add(cord);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 16, 12),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(6.0, 4.6, 2.6) })
  );
  bulb.position.set(-0.4, 2.36, -0.95);
  group.add(bulb);
  const bulbLight = new THREE.PointLight("#ffc77a", 9, 7, 1.6);
  bulbLight.position.copy(bulb.position);
  group.add(bulbLight);

  // Morning key light from the doorway side
  const keyLightPos = new THREE.Vector3(4.6, 3.6, 2.4);
  const sun = new THREE.DirectionalLight("#fff0d6", 3.2);
  sun.position.copy(keyLightPos);
  sun.target.position.set(-0.4, 0.6, -0.8);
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
  group.add(new THREE.HemisphereLight("#cfe3da", "#4a3c2c", 1.35));
  const fill = new THREE.DirectionalLight("#bcd6ff", 0.55);
  fill.position.set(-3, 2.5, 4);
  group.add(fill);

  return { group, keyLightPos, dispose: () => disp.forEach((d) => d.dispose()) };
}
