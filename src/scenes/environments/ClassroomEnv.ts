// Detailed 3D Provincial Public-School Classroom in Bright Daylight (ZERO environment outlines, 100% PBR).
// Features: cream painted walls, worn concrete floor, green chalkboard with chalk writing, armchair desks,
// teacher's desk with books & globe, jalousie louver windows pouring warm daylight shafts, ceiling fan.
import * as THREE from "three";
import { createConcreteFloorPBR, createPaintedWallPBR, createWoodPlankPBR } from "../pbrTextures";
import { BuiltEnvironment } from "./GarageEnv";
import { makeCanvasTexture } from "./common";

function buildArmchairDesk(woodMat: THREE.Material, metalMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.04, 0.42), woodMat);
  seat.position.y = 0.46;
  seat.castShadow = true;
  seat.receiveShadow = true;
  g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.34, 0.035), woodMat);
  back.position.set(0, 0.74, -0.2);
  back.castShadow = true;
  g.add(back);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.5), woodMat);
  arm.position.set(0.3, 0.72, 0.06);
  arm.castShadow = true;
  g.add(arm);
  for (const [x, z] of [
    [-0.19, -0.18],
    [0.19, -0.18],
    [-0.19, 0.18],
    [0.44, 0.22],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.46, 8), metalMat);
    leg.position.set(x, 0.23, z);
    g.add(leg);
  }
  return g;
}

export function buildClassroomEnvironment(): BuiltEnvironment {
  const group = new THREE.Group();
  group.name = "env_classroom";
  const disposables: Array<{ dispose: () => void }> = [];

  const floorPBR = createConcreteFloorPBR(5, 5);
  const wallPBR = createPaintedWallPBR("#e9e2cc", 3, 2);
  const lowerPBR = createPaintedWallPBR("#b9a67a", 3, 1);
  const woodPBR = createWoodPlankPBR("#9a6b42", "#5a3a22", 2, 2);
  disposables.push(
    floorPBR.map, floorPBR.roughnessMap, floorPBR.normalMap,
    wallPBR.map, wallPBR.roughnessMap, wallPBR.normalMap,
    lowerPBR.map, lowerPBR.roughnessMap, lowerPBR.normalMap,
    woodPBR.map, woodPBR.roughnessMap, woodPBR.normalMap
  );

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 12),
    new THREE.MeshStandardMaterial({
      map: floorPBR.map,
      roughnessMap: floorPBR.roughnessMap,
      normalMap: floorPBR.normalMap,
      roughness: 0.7,
      color: "#b8b2a6",
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({
    map: wallPBR.map,
    roughnessMap: wallPBR.roughnessMap,
    normalMap: wallPBR.normalMap,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: 0.88,
  });
  const lowerMat = new THREE.MeshStandardMaterial({
    map: lowerPBR.map,
    roughnessMap: lowerPBR.roughnessMap,
    normalMap: lowerPBR.normalMap,
    roughness: 0.8,
  });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 3.6), wallMat);
  backWall.position.set(0, 1.8, -3.2);
  backWall.receiveShadow = true;
  group.add(backWall);
  const backLower = new THREE.Mesh(new THREE.BoxGeometry(12, 1.05, 0.03), lowerMat);
  backLower.position.set(0, 0.525, -3.19);
  group.add(backLower);
  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 3.6), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(3.6, 1.8, 1);
  rightWall.receiveShadow = true;
  group.add(rightWall);
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(12, 10), new THREE.MeshStandardMaterial({ color: "#d9d4c4", roughness: 0.9 }));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 3.4, 1);
  group.add(ceiling);

  // Left wall with three jalousie (louver) windows letting bright daylight in
  const leftWallMat = wallMat;
  const leftGroup = new THREE.Group();
  leftGroup.position.set(-3.0, 0, 0);
  leftGroup.rotation.y = Math.PI / 2;
  const lowerBand = new THREE.Mesh(new THREE.BoxGeometry(10, 1.0, 0.04), lowerMat);
  lowerBand.position.set(-1, 0.5, 0);
  leftGroup.add(lowerBand);
  const upperBand = new THREE.Mesh(new THREE.BoxGeometry(10, 0.7, 0.04), leftWallMat);
  upperBand.position.set(-1, 3.05, 0);
  leftGroup.add(upperBand);
  const frameMat = new THREE.MeshStandardMaterial({ color: "#5c6b74", roughness: 0.5, metalness: 0.4 });
  const paneMat = new THREE.MeshStandardMaterial({ color: "#f4f8ff", emissive: "#dfeeff", emissiveIntensity: 2.6, roughness: 0.2 });
  const louverMat = new THREE.MeshPhysicalMaterial({ color: "#cfe0ee", transparent: true, opacity: 0.55, roughness: 0.1, clearcoat: 1 });
  for (let i = 0; i < 3; i++) {
    const cx = -3.6 + i * 2.4;
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.7, 0.08), leftWallMat);
    pillar.position.set(cx + 1.2, 1.85, 0);
    leftGroup.add(pillar);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.7), paneMat);
    pane.position.set(cx, 1.85, -0.02);
    leftGroup.add(pane);
    for (let k = 0; k < 7; k++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.05, 0.16), louverMat);
      slat.position.set(cx, 1.05 + k * 0.24, 0.03);
      slat.rotation.x = -0.5;
      leftGroup.add(slat);
    }
    const sill = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.08, 0.2), frameMat);
    sill.position.set(cx, 0.98, 0.05);
    leftGroup.add(sill);
    const head = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.08, 0.14), frameMat);
    head.position.set(cx, 2.72, 0.04);
    leftGroup.add(head);
  }
  const endPillar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.7, 0.08), leftWallMat);
  endPillar.position.set(-5.6, 1.85, 0);
  leftGroup.add(endPillar);
  group.add(leftGroup);

  // Warm daylight shafts slicing in from the louvers
  const beamTex = makeCanvasTexture(64, 256, (ctx) => {
    const gr = ctx.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, "rgba(255,244,214,0.34)");
    gr.addColorStop(1, "rgba(255,244,214,0)");
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, 64, 256);
  });
  const beamMat = new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  for (const [z, rot] of [
    [-2.4, 0.1],
    [0.0, 0.14],
    [2.4, 0.18],
  ]) {
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 4.6), beamMat);
    beam.position.set(-1.2, 1.5, z);
    beam.rotation.z = THREE.MathUtils.degToRad(56);
    beam.rotation.y = rot;
    beam.renderOrder = 5;
    group.add(beam);
  }

  // Chalkboard with chalk lesson writing
  const boardTex = makeCanvasTexture(1024, 384, (ctx) => {
    ctx.fillStyle = "#2f4f3c";
    ctx.fillRect(0, 0, 1024, 384);
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    for (let i = 0; i < 30; i++) ctx.fillRect((i * 131) % 1024, (i * 77) % 384, 80, 6);
    ctx.fillStyle = "#e8e6d8";
    ctx.font = "bold 54px 'DejaVu Sans', sans-serif";
    ctx.fillText("ARALING PANLIPUNAN", 60, 90);
    ctx.font = "40px 'DejaVu Sans', sans-serif";
    ctx.fillText("Kasaysayan ng Barangay", 60, 170);
    ctx.fillText("1. Pangalan ng mga unang residente", 60, 240);
    ctx.fillText("2. Ang lumang balon", 60, 310);
  });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.28), new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.92 }));
  board.position.set(-0.3, 1.85, -3.16);
  group.add(board);
  const boardFrameMat = new THREE.MeshStandardMaterial({ color: "#6b4a2c", roughness: 0.7 });
  const bf1 = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.06, 0.05), boardFrameMat);
  bf1.position.set(-0.3, 2.52, -3.14);
  group.add(bf1);
  const bf2 = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.08, 0.1), boardFrameMat);
  bf2.position.set(-0.3, 1.18, -3.12);
  group.add(bf2);

  // Desks (3 columns x 3 rows) with worn wood + metal legs
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodPBR.map,
    roughnessMap: woodPBR.roughnessMap,
    normalMap: woodPBR.normalMap,
    roughness: 0.62,
  });
  const metalMat = new THREE.MeshStandardMaterial({ color: "#3b3f46", metalness: 0.75, roughness: 0.4 });
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const d = buildArmchairDesk(woodMat, metalMat);
      d.position.set(-1.7 + c * 1.05, 0, -0.1 + r * 1.0);
      d.rotation.y = (c - 1) * 0.04 + r * 0.02;
      group.add(d);
    }
  }

  // Teacher's desk, books, globe
  const tdesk = new THREE.Group();
  tdesk.position.set(1.65, 0, -2.0);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.7), woodMat);
  top.position.y = 0.78;
  top.castShadow = true;
  top.receiveShadow = true;
  tdesk.add(top);
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.72, 0.6), woodMat);
  body.position.y = 0.38;
  body.castShadow = true;
  tdesk.add(body);
  const bookCols = ["#8a2e2e", "#2e4a8a", "#3f6b3a", "#c6a24a"];
  for (let i = 0; i < 4; i++) {
    const book = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.3), new THREE.MeshStandardMaterial({ color: bookCols[i], roughness: 0.7 }));
    book.position.set(-0.35 + (i % 2) * 0.05, 0.83 + i * 0.04, -0.1);
    book.rotation.y = i * 0.1;
    book.castShadow = true;
    tdesk.add(book);
  }
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), new THREE.MeshStandardMaterial({ color: "#3d7bb5", roughness: 0.45 }));
  globe.position.set(0.42, 0.98, -0.1);
  globe.castShadow = true;
  tdesk.add(globe);
  const globeStand = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.07, 0.14, 12), metalMat);
  globeStand.position.set(0.42, 0.88, -0.1);
  tdesk.add(globeStand);
  group.add(tdesk);

  // Ceiling fan
  const fan = new THREE.Group();
  fan.position.set(-0.2, 3.3, 0.3);
  const fanMat = new THREE.MeshStandardMaterial({ color: "#d8d2c0", roughness: 0.6 });
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 16), fanMat);
  fan.add(hub);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.015, 0.14), fanMat);
    blade.position.set(0.44, -0.02, 0);
    const piv = new THREE.Group();
    piv.rotation.y = (i / 4) * Math.PI * 2;
    piv.add(blade);
    fan.add(piv);
  }
  group.add(fan);

  // Lighting: bright window sun key (crisp shadows) + sky/ground hemisphere + warm bounce
  const keyLightPos = new THREE.Vector3(-6.0, 5.2, -1.2);
  const sun = new THREE.DirectionalLight("#fff2d8", 3.0);
  sun.position.copy(keyLightPos);
  sun.target.position.set(0.5, 0.4, 0.3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 20;
  sun.shadow.camera.left = -5;
  sun.shadow.camera.right = 5;
  sun.shadow.camera.top = 5;
  sun.shadow.camera.bottom = -5;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 2.2;
  group.add(sun);
  group.add(sun.target);
  group.add(new THREE.HemisphereLight("#c4d9ee", "#8c7c62", 1.45));
  const bounce = new THREE.DirectionalLight("#ffe9c8", 0.7);
  bounce.position.set(4, 2.5, 5);
  group.add(bounce);

  return { group, keyLightPos, dispose: () => disposables.forEach((d) => d.dispose()) };
}
