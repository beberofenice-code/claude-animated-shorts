// Detailed 3D Night Barangay Hall interior (ZERO environment outlines, 100% PBR + practical lighting).
// Features: pale institutional green plaster walls, worn tiled concrete floor, humming fluorescent tube
// fixtures (HDR bloom, flicker + blackout control), a bare hanging bulb, long wooden table with the dusty
// wooden photo box, tall wooden records cabinet with a door hanging ajar, bulletin board of pinned notices,
// wall clock, flag stand, stacked white monobloc chairs, a louvered jalousie window glowing sodium-orange from
// the lamppost outside, and the wooden entry door that the knocks come from.
import * as THREE from "three";
import { createConcreteFloorPBR, createPaintedWallPBR, createWoodPlankPBR } from "../pbrTextures";
import { BuiltEnvironment } from "./GarageEnv";

export interface HallEnvironment extends BuiltEnvironment {
  /** Drive fluorescent / bulb power 0..1 (0 = blackout: only the sodium window glow and faint moon fill remain). */
  setPower: (power: number) => void;
  /** Swing the entry door open (0 = shut, 1 = fully open onto the dark street). */
  setDoorOpen: (open01: number) => void;
}

/** Table top world Y (props and hands line up with it). */
export const HALL_TABLE_TOP_Y = 0.76;
/** World position of the dusty wooden photo box on the table. */
export const HALL_BOX_POS: [number, number, number] = [0.5, HALL_TABLE_TOP_Y, -1.05];

function makeFlagTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 160;
  const g = c.getContext("2d")!;
  g.fillStyle = "#1c3f9a";
  g.fillRect(0, 0, 256, 80);
  g.fillStyle = "#b8202c";
  g.fillRect(0, 80, 256, 80);
  g.fillStyle = "#f2f0ea";
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(118, 80);
  g.lineTo(0, 160);
  g.closePath();
  g.fill();
  g.fillStyle = "#e8c23a";
  g.beginPath();
  g.arc(42, 80, 14, 0, Math.PI * 2);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeNoticeTexture(seed: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 170;
  const g = c.getContext("2d")!;
  g.fillStyle = seed % 3 === 0 ? "#f4efe0" : seed % 3 === 1 ? "#fbf7ea" : "#efe9d2";
  g.fillRect(0, 0, 128, 170);
  g.fillStyle = "#2a2a30";
  g.fillRect(14, 16, 100, 10);
  g.fillStyle = "#6a6a72";
  for (let i = 0; i < 9; i++) {
    const w = 60 + ((seed * 37 + i * 53) % 44);
    g.fillRect(14, 40 + i * 13, w, 4);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildBarangayHallEnvironment(): HallEnvironment {
  const group = new THREE.Group();
  group.name = "env_barangay_hall";
  const disposables: Array<{ dispose: () => void }> = [];

  const wallPBR = createPaintedWallPBR("#9a9f78", 3, 2);
  const floorPBR = createConcreteFloorPBR(5, 5);
  const tableWood = createWoodPlankPBR("#6a4a30", "#36200f", 2, 2);
  const cabinetWood = createWoodPlankPBR("#4f3623", "#2a170c", 2, 3);
  for (const set of [wallPBR, floorPBR, tableWood, cabinetWood]) {
    disposables.push(set.map, set.roughnessMap, set.normalMap);
  }

  // 1. Worn tiled concrete floor
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorPBR.map,
    roughnessMap: floorPBR.roughnessMap,
    normalMap: floorPBR.normalMap,
    normalScale: new THREE.Vector2(0.7, 0.7),
    color: "#b3a991",
    roughness: 0.58,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Faint tile grout grid (thin dark strips, zero outlines: it is floor geometry under PBR lighting)
  const groutMat = new THREE.MeshStandardMaterial({ color: "#1c1a16", roughness: 1.0 });
  for (let i = -5; i <= 5; i++) {
    const gx = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.004, 12), groutMat);
    gx.position.set(i * 0.6 + 0.3, 0.002, 0);
    group.add(gx);
    const gz = new THREE.Mesh(new THREE.BoxGeometry(12, 0.004, 0.012), groutMat);
    gz.position.set(0, 0.002, i * 0.6 + 0.3);
    group.add(gz);
  }

  // 2. Pale institutional green plaster walls, ceiling, baseboards
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallPBR.map,
    roughnessMap: wallPBR.roughnessMap,
    normalMap: wallPBR.normalMap,
    normalScale: new THREE.Vector2(0.6, 0.6),
    roughness: 0.88,
  });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 3.4), wallMat);
  backWall.position.set(0.2, 1.7, -3.2);
  backWall.receiveShadow = true;
  group.add(backWall);
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 3.4), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-2.8, 1.7, 0.6);
  leftWall.receiveShadow = true;
  group.add(leftWall);
  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 3.4), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(3.2, 1.7, 0.6);
  rightWall.receiveShadow = true;
  group.add(rightWall);
  const frontWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 3.4), wallMat);
  frontWall.rotation.y = Math.PI;
  frontWall.position.set(0.2, 1.7, 5.2);
  group.add(frontWall);
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 12),
    new THREE.MeshStandardMaterial({ color: "#a9a89a", roughness: 0.95 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0.2, 3.3, 0.6);
  group.add(ceiling);

  const trimMat = new THREE.MeshStandardMaterial({ color: "#3d3426", roughness: 0.7 });
  const baseBack = new THREE.Mesh(new THREE.BoxGeometry(12, 0.16, 0.04), trimMat);
  baseBack.position.set(0.2, 0.08, -3.18);
  group.add(baseBack);
  const baseLeft = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 12), trimMat);
  baseLeft.position.set(-2.78, 0.08, 0.6);
  group.add(baseLeft);
  const baseRight = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 12), trimMat);
  baseRight.position.set(3.18, 0.08, 0.6);
  group.add(baseRight);
  // Dado band (darker lower half typical of old municipal rooms)
  const dadoMat = new THREE.MeshStandardMaterial({ color: "#6f7a52", roughness: 0.9 });
  const dadoBack = new THREE.Mesh(new THREE.BoxGeometry(12, 1.05, 0.02), dadoMat);
  dadoBack.position.set(0.2, 0.68, -3.19);
  dadoBack.receiveShadow = true;
  group.add(dadoBack);
  const dadoLeft = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.05, 12), dadoMat);
  dadoLeft.position.set(-2.79, 0.68, 0.6);
  dadoLeft.receiveShadow = true;
  group.add(dadoLeft);

  // 3. Wooden entry door (back-right) with frame; swings open onto darkness
  const doorGroup = new THREE.Group();
  doorGroup.position.set(2.68, 0, -3.14); // hinge on the right jamb (swings open away from the doorway's left side)
  const doorMat = new THREE.MeshStandardMaterial({
    map: cabinetWood.map,
    roughnessMap: cabinetWood.roughnessMap,
    normalMap: cabinetWood.normalMap,
    roughness: 0.62,
  });
  const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.96, 2.1, 0.06), doorMat);
  doorLeaf.position.set(-0.48, 1.05, 0);
  doorLeaf.castShadow = true;
  doorLeaf.receiveShadow = true;
  doorGroup.add(doorLeaf);
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.035, 12, 10),
    new THREE.MeshStandardMaterial({ color: "#c9a24a", metalness: 0.85, roughness: 0.3 })
  );
  knob.position.set(-0.86, 1.02, 0.05);
  doorGroup.add(knob);
  group.add(doorGroup);
  const frameMat = new THREE.MeshStandardMaterial({ color: "#2f2318", roughness: 0.7 });
  for (const [fx, fy, fw, fh] of [
    [1.68, 1.1, 0.08, 2.2],
    [2.72, 1.1, 0.08, 2.2],
    [2.2, 2.16, 1.12, 0.1],
  ]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.12), frameMat);
    f.position.set(fx, fy, -3.14);
    group.add(f);
  }
  // Pitch-dark doorway void behind the door (night outside, no light)
  const doorway = new THREE.Mesh(
    new THREE.PlaneGeometry(0.98, 2.12),
    new THREE.MeshStandardMaterial({ color: "#05060a", roughness: 1 })
  );
  doorway.position.set(2.2, 1.06, -3.21);
  group.add(doorway);

  // 4. Jalousie window on the right wall glowing sodium-orange from the lamppost outside
  const winGroup = new THREE.Group();
  winGroup.position.set(3.17, 1.7, -0.6);
  winGroup.rotation.y = -Math.PI / 2;
  const winGlow = new THREE.MeshStandardMaterial({
    color: "#ffd9a6",
    emissive: "#ff9a3c",
    emissiveIntensity: 2.4,
    roughness: 0.3,
  });
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.4), winGlow);
  winGroup.add(pane);
  const louverMat = new THREE.MeshStandardMaterial({ color: "#2b2a26", roughness: 0.6, metalness: 0.2 });
  for (let i = 0; i < 7; i++) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.05, 0.06), louverMat);
    l.position.set(0, -0.6 + i * 0.2, 0.04);
    l.rotation.x = 0.5;
    winGroup.add(l);
  }
  for (const [bx, by, bw, bh] of [
    [0, 0.74, 1.46, 0.09],
    [0, -0.74, 1.46, 0.09],
    [-0.69, 0, 0.09, 1.56],
    [0.69, 0, 0.09, 1.56],
  ]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.12), frameMat);
    f.position.set(bx, by, 0.04);
    winGroup.add(f);
  }
  group.add(winGroup);

  // 5. Long wooden table + the dusty wooden photo box
  const tableMat = new THREE.MeshStandardMaterial({
    map: tableWood.map,
    roughnessMap: tableWood.roughnessMap,
    normalMap: tableWood.normalMap,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.55,
  });
  const table = new THREE.Group();
  table.position.set(0.95, 0, -1.1);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.06, 0.86), tableMat);
  top.position.y = HALL_TABLE_TOP_Y - 0.03;
  top.castShadow = true;
  top.receiveShadow = true;
  table.add(top);
  const apron = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 0.72), tableMat);
  apron.position.y = HALL_TABLE_TOP_Y - 0.11;
  apron.castShadow = true;
  table.add(apron);
  for (const sx of [-0.88, 0.88]) {
    for (const sz of [-0.36, 0.36]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, HALL_TABLE_TOP_Y - 0.06, 0.07), tableMat);
      leg.position.set(sx, (HALL_TABLE_TOP_Y - 0.06) / 2, sz);
      leg.castShadow = true;
      leg.receiveShadow = true;
      table.add(leg);
    }
  }
  group.add(table);

  const boxMat = new THREE.MeshStandardMaterial({
    map: cabinetWood.map,
    roughnessMap: cabinetWood.roughnessMap,
    normalMap: cabinetWood.normalMap,
    color: "#8c7a66",
    roughness: 0.8,
  });
  const box = new THREE.Group();
  box.position.set(HALL_BOX_POS[0], HALL_BOX_POS[1], HALL_BOX_POS[2]);
  const boxBody = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.26, 0.4), boxMat);
  boxBody.position.y = 0.13;
  boxBody.castShadow = true;
  boxBody.receiveShadow = true;
  box.add(boxBody);
  const boxInner = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.2, 0.34),
    new THREE.MeshStandardMaterial({ color: "#1a1410", roughness: 1 })
  );
  boxInner.position.y = 0.17;
  box.add(boxInner);
  // Stack of old photographs inside
  for (let i = 0; i < 6; i++) {
    const ph = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.006, 0.22),
      new THREE.MeshStandardMaterial({ color: i % 2 ? "#d9c9a3" : "#c4b08a", roughness: 0.85 })
    );
    ph.position.set(-0.02 + (i % 3) * 0.015, 0.12 + i * 0.008, 0.01 - (i % 2) * 0.02);
    ph.rotation.y = (i - 2.5) * 0.08;
    box.add(ph);
  }
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.03, 0.42), boxMat);
  lid.position.set(0, 0.27, -0.2);
  lid.rotation.x = THREE.MathUtils.degToRad(-108);
  lid.castShadow = true;
  box.add(lid);
  // Dust film on the lid top
  const dust = new THREE.Mesh(
    new THREE.PlaneGeometry(0.54, 0.38),
    new THREE.MeshStandardMaterial({ color: "#b9ad96", roughness: 1, transparent: true, opacity: 0.55 })
  );
  dust.position.set(0, 0.272, -0.2);
  dust.rotation.x = THREE.MathUtils.degToRad(-108) - Math.PI / 2;
  box.add(dust);
  group.add(box);

  // 6. Tall records cabinet (back-left corner) with one door hanging ajar
  const cabMat = new THREE.MeshStandardMaterial({
    map: cabinetWood.map,
    roughnessMap: cabinetWood.roughnessMap,
    normalMap: cabinetWood.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.6,
  });
  const cabinet = new THREE.Group();
  cabinet.position.set(-2.15, 0, -2.6);
  const cabBody = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 0.5), cabMat);
  cabBody.position.y = 1.0;
  cabBody.castShadow = true;
  cabBody.receiveShadow = true;
  cabinet.add(cabBody);
  const cabVoid = new THREE.Mesh(
    new THREE.PlaneGeometry(1.0, 1.9),
    new THREE.MeshStandardMaterial({ color: "#120e0a", roughness: 1 })
  );
  cabVoid.position.set(0, 1.0, 0.252);
  cabinet.add(cabVoid);
  // Shelves with folders inside
  for (let i = 0; i < 3; i++) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.03, 0.44), cabMat);
    shelf.position.set(0, 0.45 + i * 0.55, 0.02);
    cabinet.add(shelf);
    for (let k = 0; k < 5; k++) {
      const folder = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.3, 0.28),
        new THREE.MeshStandardMaterial({ color: ["#b58f55", "#8a6b3f", "#c9b48a"][k % 3], roughness: 0.9 })
      );
      folder.position.set(-0.4 + k * 0.17, 0.62 + i * 0.55, 0.05);
      folder.rotation.z = (k % 2) * 0.08;
      cabinet.add(folder);
    }
  }
  const cabDoorClosed = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.9, 0.04), cabMat);
  cabDoorClosed.position.set(0.27, 1.0, 0.27);
  cabDoorClosed.castShadow = true;
  cabinet.add(cabDoorClosed);
  const cabDoorAjar = new THREE.Group();
  cabDoorAjar.position.set(-0.54, 1.0, 0.27);
  cabDoorAjar.rotation.y = THREE.MathUtils.degToRad(-38);
  const ajarLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.9, 0.04), cabMat);
  ajarLeaf.position.x = 0.26;
  ajarLeaf.castShadow = true;
  cabDoorAjar.add(ajarLeaf);
  cabinet.add(cabDoorAjar);
  const brassMat = new THREE.MeshStandardMaterial({ color: "#c9a24a", metalness: 0.85, roughness: 0.32 });
  for (const kx of [0.06, 0.48]) {
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), brassMat);
    k.position.set(kx, 1.0, 0.3);
    cabinet.add(k);
  }
  group.add(cabinet);

  // 7. Bulletin board with pinned notices, wall clock, framed portrait, flag stand
  const cork = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 1.05, 0.04),
    new THREE.MeshStandardMaterial({ color: "#a2733f", roughness: 0.95 })
  );
  cork.position.set(-0.6, 1.95, -3.17);
  group.add(cork);
  const corkFrame = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.13, 0.03), frameMat);
  corkFrame.position.set(-0.6, 1.95, -3.18);
  group.add(corkFrame);
  for (let i = 0; i < 7; i++) {
    const tex = makeNoticeTexture(i);
    disposables.push(tex);
    const note = new THREE.Mesh(
      new THREE.PlaneGeometry(0.21, 0.28),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 })
    );
    note.position.set(-1.32 + (i % 4) * 0.42 + (i > 3 ? 0.2 : 0), 2.15 - Math.floor(i / 4) * 0.42, -3.145);
    note.rotation.z = ((i * 7) % 5 - 2) * 0.05;
    group.add(note);
    const pin = new THREE.Mesh(
      new THREE.SphereGeometry(0.012, 8, 6),
      new THREE.MeshStandardMaterial({ color: ["#d23a3a", "#2a6ad2", "#e0b23a"][i % 3], roughness: 0.4 })
    );
    pin.position.set(note.position.x, note.position.y + 0.125, -3.13);
    group.add(pin);
  }
  const clock = new THREE.Group();
  clock.position.set(0.95, 2.55, -3.16);
  const clockRim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 0.05, 28),
    new THREE.MeshStandardMaterial({ color: "#2b2b2e", roughness: 0.5 })
  );
  clockRim.rotation.x = Math.PI / 2;
  clock.add(clockRim);
  const clockFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.17, 28),
    new THREE.MeshStandardMaterial({ color: "#efece2", roughness: 0.6 })
  );
  clockFace.position.z = 0.03;
  clock.add(clockFace);
  const handMat = new THREE.MeshStandardMaterial({ color: "#1a1a1e", roughness: 0.6 });
  const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.1, 0.006), handMat);
  hourHand.position.set(0.02, 0.04, 0.035);
  hourHand.rotation.z = -0.5;
  clock.add(hourHand);
  const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.15, 0.006), handMat);
  minHand.position.set(-0.03, -0.06, 0.036);
  minHand.rotation.z = 2.6;
  clock.add(minHand);
  group.add(clock);

  const portrait = new THREE.Group();
  portrait.position.set(-2.05, 2.35, -3.16);
  const pFrame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.04), frameMat);
  portrait.add(pFrame);
  const pArt = new THREE.Mesh(
    new THREE.PlaneGeometry(0.38, 0.48),
    new THREE.MeshStandardMaterial({ color: "#7a6a54", roughness: 0.8 })
  );
  pArt.position.z = 0.025;
  portrait.add(pArt);
  group.add(portrait);

  const flagTex = makeFlagTexture();
  disposables.push(flagTex);
  const flagPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.022, 2.3, 10),
    new THREE.MeshStandardMaterial({ color: "#b8a36a", metalness: 0.6, roughness: 0.4 })
  );
  flagPole.position.set(2.55, 1.15, -2.7);
  flagPole.castShadow = true;
  group.add(flagPole);
  const flagBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.2, 0.05, 16),
    new THREE.MeshStandardMaterial({ color: "#3a3a3e", metalness: 0.5, roughness: 0.5 })
  );
  flagBase.position.set(2.55, 0.025, -2.7);
  group.add(flagBase);
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.62),
    new THREE.MeshStandardMaterial({ map: flagTex, roughness: 0.85, side: THREE.DoubleSide })
  );
  flag.position.set(2.55, 1.95, -2.56);
  flag.rotation.y = 0.35;
  flag.rotation.z = -0.08;
  flag.castShadow = true;
  group.add(flag);

  // 8. White monobloc chairs: a stack along the left wall, one by the door, one near the foreground
  const chairMat = new THREE.MeshStandardMaterial({ color: "#e4e4da", roughness: 0.42, metalness: 0.02 });
  const buildChair = (): THREE.Group => {
    const ch = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.44), chairMat);
    seat.position.y = 0.45;
    seat.castShadow = true;
    seat.receiveShadow = true;
    ch.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.035), chairMat);
    back.position.set(0, 0.68, -0.2);
    back.rotation.x = -0.12;
    back.castShadow = true;
    ch.add(back);
    for (const sx of [-0.2, 0.2]) {
      for (const sz of [-0.19, 0.19]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.016, 0.45, 8), chairMat);
        leg.position.set(sx, 0.225, sz);
        leg.rotation.z = sx > 0 ? -0.06 : 0.06;
        leg.rotation.x = sz > 0 ? 0.06 : -0.06;
        leg.castShadow = true;
        ch.add(leg);
      }
    }
    return ch;
  };
  for (let i = 0; i < 4; i++) {
    const ch = buildChair();
    ch.position.set(-2.35, i * 0.085, 0.7);
    ch.rotation.y = Math.PI / 2;
    group.add(ch);
  }
  const chairDoor = buildChair();
  chairDoor.position.set(2.5, 0, -1.9);
  chairDoor.rotation.y = -0.6;
  group.add(chairDoor);
  const chairFg = buildChair();
  chairFg.position.set(1.55, 0, 1.75);
  chairFg.rotation.y = 2.5;
  group.add(chairFg);

  // 9. Fluorescent tube fixtures + bare hanging bulb (practical lights with HDR bloom)
  const fixtureMat = new THREE.MeshStandardMaterial({ color: "#d9d9d2", roughness: 0.5, metalness: 0.3 });
  const tubeMat = new THREE.MeshStandardMaterial({
    color: "#f2fff8",
    emissive: "#cfffe4",
    emissiveIntensity: 3.0,
    roughness: 0.4,
  });
  const tubes: THREE.Mesh[] = [];
  for (const fz of [-0.9, 1.6]) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.07, 0.22), fixtureMat);
    housing.position.set(0.2, 3.26, fz);
    group.add(housing);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.22, 12), tubeMat);
    tube.rotation.z = Math.PI / 2;
    tube.position.set(0.2, 3.2, fz);
    group.add(tube);
    tubes.push(tube);
  }
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, 0.95, 6),
    new THREE.MeshStandardMaterial({ color: "#1a1a1a", roughness: 0.8 })
  );
  cord.position.set(0.15, 2.82, -0.3);
  group.add(cord);
  const bulbMat = new THREE.MeshStandardMaterial({
    color: "#fff1cf",
    emissive: "#ffc477",
    emissiveIntensity: 3.6,
    roughness: 0.2,
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), bulbMat);
  bulb.position.set(0.15, 2.3, -0.3);
  group.add(bulb);
  const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.07, 10), fixtureMat);
  socket.position.set(0.15, 2.37, -0.3);
  group.add(socket);

  // 10. Lighting: cool fluorescent key (shadow-casting), hemisphere fill, warm bulb, sodium window spill
  const keyLightPos = new THREE.Vector3(1.4, 3.1, 1.9);
  const key = new THREE.DirectionalLight("#d8f0e6", 2.3);
  key.position.copy(keyLightPos);
  key.target.position.set(0.0, 0.7, -0.8);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 14;
  key.shadow.camera.left = -4.5;
  key.shadow.camera.right = 4.5;
  key.shadow.camera.top = 4.5;
  key.shadow.camera.bottom = -4.5;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 2.6;
  group.add(key);
  group.add(key.target);

  const hemi = new THREE.HemisphereLight("#9cb8a8", "#2e2a22", 0.95);
  group.add(hemi);

  const bulbPt = new THREE.PointLight("#ffbe74", 6.0, 7, 1.7);
  bulbPt.position.set(0.15, 2.28, -0.3);
  group.add(bulbPt);

  const windowPt = new THREE.PointLight("#ff9a3c", 11, 9, 1.5);
  windowPt.position.set(2.85, 1.7, -0.6);
  group.add(windowPt);

  // Faint cool moon spill through the window so a blackout never goes fully black
  const moonFill = new THREE.PointLight("#6f86b8", 2.2, 10, 1.6);
  moonFill.position.set(2.6, 2.4, 0.4);
  group.add(moonFill);

  const setPower = (power: number) => {
    const p = Math.max(0, Math.min(1, power));
    for (const t of tubes) {
      (t.material as THREE.MeshStandardMaterial).emissiveIntensity = 3.0 * p;
    }
    bulbMat.emissiveIntensity = 3.6 * p;
    key.intensity = 2.3 * p;
    hemi.intensity = 0.22 + 0.73 * p;
    bulbPt.intensity = 6.0 * p;
    windowPt.intensity = 11 + (1 - p) * 4;
  };

  const setDoorOpen = (open01: number) => {
    doorGroup.rotation.y = THREE.MathUtils.degToRad(96) * Math.max(0, Math.min(1, open01));
  };

  return {
    group,
    keyLightPos,
    setPower,
    setDoorOpen,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
