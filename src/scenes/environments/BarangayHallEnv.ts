// Detailed 3D Old Barangay Hall at Night (ZERO environment outlines, 100% PBR + cold moonlight through the window).
// Matches the story illustration: weathered plank walls, big wall clock stopped at 12:15, dark spiral stain
// seeping through the plaster, limp Philippine flag on a pole, bulletin board, long wooden desk with the
// dusty residents' ledger, doorway on the right (where the double appears), and a window on the left that
// looks out onto the REAL moonlit well, palms and church (the exterior set is built outside the wall).
import * as THREE from "three";
import { createConcreteFloorPBR, createPaintedWallPBR, createWoodPlankPBR } from "../pbrTextures";
import { BuiltEnvironment } from "./GarageEnv";
import {
  buildBareBulb,
  buildChurchSilhouette,
  buildFlagOnPole,
  buildMoon,
  buildNightSkyDome,
  buildPalmTree,
  buildVillageHouse,
  buildWallClock,
  createPaperTexture,
  createSpiralStainTexture,
  makeCanvasTexture,
} from "./common";
import { buildStoneWell } from "./WellNightEnv";

export interface BarangayHallEnvironment extends BuiltEnvironment {
  /** Set the wall clock time (hours as float; 12.25 = 12:15). */
  setClockTime: (hours: number) => void;
  /** Bulb flicker 0..1 multiplier. */
  setBulb: (k: number) => void;
  /** Clock face world position. */
  clockPos: THREE.Vector3;
  /** Ledger page world position (open book on the desk). */
  ledgerPos: THREE.Vector3;
  /** Doorway floor position (where the double stands). */
  doorPos: THREE.Vector3;
  /** Spiral stain centre on the back wall. */
  stainPos: THREE.Vector3;
}

export const HALL_DESK_TOP_Y = 0.78;

export function buildBarangayHallEnvironment(): BarangayHallEnvironment {
  const group = new THREE.Group();
  group.name = "env_barangay_hall";
  const disposables: Array<{ dispose: () => void }> = [];

  const wallPBR = createWoodPlankPBR("#6a5a46", "#2f261c", 4, 2);
  const floorPBR = createConcreteFloorPBR(5, 5);
  const deskPBR = createWoodPlankPBR("#5c4330", "#2c1c10", 2, 2);
  const plasterPBR = createPaintedWallPBR("#8d8574", 3, 2);
  disposables.push(
    wallPBR.map, wallPBR.roughnessMap, wallPBR.normalMap,
    floorPBR.map, floorPBR.roughnessMap, floorPBR.normalMap,
    deskPBR.map, deskPBR.roughnessMap, deskPBR.normalMap,
    plasterPBR.map, plasterPBR.roughnessMap, plasterPBR.normalMap
  );

  // ---- Exterior (visible through the left window): sky, moon, ground, well, palms, church ----
  group.add(buildNightSkyDome(80));
  group.add(buildMoon(2.2, [-26, 17, -30]));
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 120),
    new THREE.MeshStandardMaterial({ color: "#3b4452", roughness: 0.95 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  group.add(ground);
  const well = buildStoneWell(1.1);
  well.position.set(-8.5, 0, -5.5);
  well.rotation.y = 0.6;
  group.add(well);
  for (const [x, z, h, lean, seed] of [
    [-10, -11, 7.5, 0.12, 7],
    [-15, -4, 8.5, -0.1, 8],
    [-7.5, -16, 9, 0.06, 9],
  ]) {
    const palm = buildPalmTree(h, lean, seed);
    palm.position.set(x, 0, z);
    group.add(palm);
  }
  const church = buildChurchSilhouette();
  church.position.set(-24, 0, -22);
  church.rotation.y = 0.9;
  group.add(church);
  for (const [x, z] of [
    [-18, -14],
    [-12, -24],
  ]) {
    const house = buildVillageHouse(4, 2.6, 4, true);
    house.position.set(x, 0, z);
    house.rotation.y = 0.4;
    group.add(house);
  }

  // ---- Interior shell ----
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 9),
    new THREE.MeshStandardMaterial({
      map: floorPBR.map,
      roughnessMap: floorPBR.roughnessMap,
      normalMap: floorPBR.normalMap,
      roughness: 0.74,
      color: "#8a8478",
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0.5, 0, 0);
  floor.receiveShadow = true;
  group.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({
    map: wallPBR.map,
    roughnessMap: wallPBR.roughnessMap,
    normalMap: wallPBR.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.88,
  });
  const plasterMat = new THREE.MeshStandardMaterial({
    map: plasterPBR.map,
    roughnessMap: plasterPBR.roughnessMap,
    normalMap: plasterPBR.normalMap,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.92,
    color: "#b4a98f",
  });

  // Back wall: plaster upper (where the clock & spiral stain live) over plank wainscot
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(9.2, 3.6, 0.1), plasterMat);
  backWall.position.set(0.5, 1.8, -3.15);
  backWall.receiveShadow = true;
  group.add(backWall);
  const backWainscot = new THREE.Mesh(new THREE.BoxGeometry(9.2, 1.1, 0.06), wallMat);
  backWainscot.position.set(0.5, 0.55, -3.08);
  backWainscot.receiveShadow = true;
  group.add(backWainscot);

  // Right wall with doorway opening (x = 3.6), dark corridor beyond
  const rightMatPlank = wallMat;
  // Door opening: z from -0.85 to 0.35, y 0..2.3
  const rwA = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.6, 2.35), rightMatPlank);
  rwA.position.set(3.6, 1.8, -2.025);
  rwA.receiveShadow = true;
  group.add(rwA);
  const rwB = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.6, 2.85), rightMatPlank);
  rwB.position.set(3.6, 1.8, 1.775);
  rwB.receiveShadow = true;
  group.add(rwB);
  const rwTop = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.3, 1.2), rightMatPlank);
  rwTop.position.set(3.6, 2.95, -0.25);
  group.add(rwTop);
  const doorPos = new THREE.Vector3(3.62, 0, -0.25);
  const corridor = new THREE.Mesh(
    new THREE.BoxGeometry(3, 3.6, 1.3),
    new THREE.MeshStandardMaterial({ color: "#07070a", roughness: 1, side: THREE.BackSide })
  );
  corridor.position.set(5.15, 1.8, -0.25);
  group.add(corridor);
  // Faint cold spill deep in the corridor so the figure in the doorway reads as a silhouette
  const corridorLight = new THREE.PointLight("#4a5a90", 3.5, 4.5, 1.5);
  corridorLight.position.set(4.9, 1.9, -0.25);
  group.add(corridorLight);
  const doorFrameMat = new THREE.MeshStandardMaterial({ color: "#3a2a1a", roughness: 0.7 });
  for (const [z, h, y] of [
    [-0.85, 2.3, 1.15],
    [0.35, 2.3, 1.15],
  ]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.14, h, 0.1), doorFrameMat);
    jamb.position.set(3.58, y, z);
    group.add(jamb);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 1.3), doorFrameMat);
  lintel.position.set(3.58, 2.3, -0.25);
  group.add(lintel);

  // Left wall with a large window (opening x = -2.6, z from -1.95 to -0.05, y 1.05..2.55)
  const leftMat = wallMat;
  const lwBack = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.6, 1.3), leftMat);
  lwBack.position.set(-2.6, 1.8, -2.6);
  lwBack.receiveShadow = true;
  group.add(lwBack);
  const lwFront = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.6, 4.2), leftMat);
  lwFront.position.set(-2.6, 1.8, 2.05);
  lwFront.receiveShadow = true;
  group.add(lwFront);
  const lwBelow = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.05, 1.9), leftMat);
  lwBelow.position.set(-2.6, 0.525, -1.0);
  group.add(lwBelow);
  const lwAbove = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.05, 1.9), leftMat);
  lwAbove.position.set(-2.6, 3.075, -1.0);
  group.add(lwAbove);
  const winFrameMat = new THREE.MeshStandardMaterial({ color: "#4a3826", roughness: 0.65 });
  for (const [y, h, z, d] of [
    [1.05, 0.08, -1.0, 2.0],
    [2.55, 0.08, -1.0, 2.0],
    [1.8, 1.5, -1.95, 0.08],
    [1.8, 1.5, -0.05, 0.08],
    [1.8, 1.5, -1.0, 0.05],
  ]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.16, h, d), winFrameMat);
    f.position.set(-2.6, y, z);
    group.add(f);
  }
  const winMid = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 1.9), winFrameMat);
  winMid.position.set(-2.6, 1.8, -1.0);
  group.add(winMid);
  const paneMat = new THREE.MeshPhysicalMaterial({ color: "#c9d8ee", transparent: true, opacity: 0.1, roughness: 0.06, clearcoat: 1 });
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.5), paneMat);
  pane.rotation.y = Math.PI / 2;
  pane.position.set(-2.6, 1.8, -1.0);
  group.add(pane);

  // Ceiling: dark corrugated roof underside with timber rafters
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(9.2, 9),
    new THREE.MeshStandardMaterial({ color: "#2a2520", roughness: 0.8, metalness: 0.2 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0.5, 3.6, 0);
  group.add(ceiling);
  const rafterMat = new THREE.MeshStandardMaterial({ color: "#3b2d20", roughness: 0.9 });
  for (let i = 0; i < 7; i++) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.16, 0.12), rafterMat);
    r.position.set(0.5, 3.5, -3.0 + i * 1.0);
    group.add(r);
  }
  const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 9), rafterMat);
  ridgeBeam.position.set(0.5, 3.48, 0);
  group.add(ridgeBeam);

  // ---- Wall clock stopped at 12:15 (upper right of the back wall) ----
  const clock = buildWallClock(0.46);
  const clockPos = new THREE.Vector3(1.35, 2.45, -3.09);
  clock.group.position.copy(clockPos);
  group.add(clock.group);

  // ---- Dark spiral stain seeping through the plaster (left of the clock) ----
  const stainTex = createSpiralStainTexture(512, 0.6);
  disposables.push(stainTex);
  const stainPos = new THREE.Vector3(-0.35, 2.05, -3.095);
  const stain = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.75),
    new THREE.MeshStandardMaterial({ map: stainTex, transparent: true, roughness: 0.95, depthWrite: false })
  );
  stain.position.copy(stainPos);
  stain.renderOrder = 2;
  group.add(stain);
  // damp seep streaks under it
  const seep = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 1.3),
    new THREE.MeshStandardMaterial({ color: "#5a4b3a", transparent: true, opacity: 0.28, roughness: 1, depthWrite: false })
  );
  seep.position.set(-0.45, 1.25, -3.094);
  group.add(seep);

  // ---- Flag on pole leaning near the window / back-left corner ----
  const flag = buildFlagOnPole();
  flag.position.set(-1.9, 0, -2.75);
  flag.rotation.y = 0.4;
  group.add(flag);

  // ---- Bulletin board with pinned notices (right of the clock, near the door) ----
  const boardTex = createPaperTexture(512, 384, [
    { text: "PAUNAWA", x: 40, y: 70, size: 34, color: "#3a2a1a" },
    { text: "Talaan ng mga Residente", x: 40, y: 125, size: 22 },
    { text: "Kurapyo: 9:00 PM", x: 40, y: 175, size: 22 },
    { text: "Bawal lumapit sa lumang balon", x: 40, y: 225, size: 22, color: "#7a1e1e" },
  ]);
  disposables.push(boardTex);
  const corkMat = new THREE.MeshStandardMaterial({ color: "#8a6a44", roughness: 0.95 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 0.04), corkMat);
  board.position.set(2.75, 1.75, -3.08);
  group.add(board);
  const notice = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.38), new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.9 }));
  notice.position.set(2.55, 1.85, -3.055);
  notice.rotation.z = 0.04;
  group.add(notice);
  const notice2 = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.34), new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.9 }));
  notice2.position.set(3.05, 1.62, -3.055);
  notice2.rotation.z = -0.07;
  group.add(notice2);

  // ---- Long wooden desk with the dusty residents' ledger, documents, chair ----
  const deskMat = new THREE.MeshStandardMaterial({
    map: deskPBR.map,
    roughnessMap: deskPBR.roughnessMap,
    normalMap: deskPBR.normalMap,
    roughness: 0.6,
  });
  const desk = new THREE.Group();
  desk.position.set(0.55, 0, -1.25);
  const dtop = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 0.95), deskMat);
  dtop.position.y = HALL_DESK_TOP_Y - 0.03;
  dtop.castShadow = true;
  dtop.receiveShadow = true;
  desk.add(dtop);
  const apron = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.18, 0.85), deskMat);
  apron.position.y = HALL_DESK_TOP_Y - 0.15;
  apron.castShadow = true;
  desk.add(apron);
  for (const [x, z] of [
    [-1.2, -0.4],
    [1.2, -0.4],
    [-1.2, 0.4],
    [1.2, 0.4],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, HALL_DESK_TOP_Y - 0.06, 0.09), deskMat);
    leg.position.set(x, (HALL_DESK_TOP_Y - 0.06) / 2, z);
    leg.castShadow = true;
    desk.add(leg);
  }
  group.add(desk);
  // chairs behind the desk
  for (const cx of [-0.1, 1.15]) {
    const chair = new THREE.Group();
    chair.position.set(cx, 0, -2.0);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.05, 0.44), deskMat);
    seat.position.y = 0.46;
    seat.castShadow = true;
    chair.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.55, 0.05), deskMat);
    back.position.set(0, 0.76, -0.2);
    back.castShadow = true;
    chair.add(back);
    for (const [lx, lz] of [
      [-0.19, -0.19],
      [0.19, -0.19],
      [-0.19, 0.19],
      [0.19, 0.19],
    ]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.46, 0.045), deskMat);
      leg.position.set(lx, 0.23, lz);
      chair.add(leg);
    }
    group.add(chair);
  }

  // Ledger: thick open book, left page = faded roll of names (some struck through), right page = the missing list
  const ledgerPos = new THREE.Vector3(0.35, HALL_DESK_TOP_Y + 0.07, -1.05);
  const ledger = new THREE.Group();
  ledger.position.copy(ledgerPos);
  ledger.rotation.y = -0.12;
  const coverMat = new THREE.MeshStandardMaterial({ color: "#2e1f14", roughness: 0.8 });
  const block = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.09, 0.52), new THREE.MeshStandardMaterial({ color: "#d8cbaa", roughness: 0.95 }));
  block.position.y = -0.03;
  block.castShadow = true;
  block.receiveShadow = true;
  ledger.add(block);
  const cover = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.02, 0.56), coverMat);
  cover.position.y = -0.085;
  ledger.add(cover);
  const leftPageTex = createPaperTexture(512, 700, [
    { text: "TALAAN NG MGA RESIDENTE", x: 36, y: 64, size: 30, color: "#4a3626" },
    { text: "1951  —  Brgy. San Isidro", x: 36, y: 110, size: 22, color: "#6a5240" },
    { text: "Ruben Dalisay", x: 36, y: 190, size: 30 },
    { text: "Nena Caballero", x: 36, y: 250, size: 30 },
    { text: "Elias Ramos", x: 36, y: 310, size: 30 },
    { text: "Teodoro Magbanua", x: 36, y: 370, size: 30, strike: true },
    { text: "Lucia Magbanua", x: 36, y: 430, size: 30, strike: true },
    { text: "Benjie Magbanua", x: 36, y: 490, size: 30, strike: true },
    { text: "Dolores Ramos", x: 36, y: 550, size: 30 },
    { text: "Carding Villanueva", x: 36, y: 610, size: 30 },
  ]);
  const rightPageTex = createPaperTexture(512, 700, [
    { text: "MGA HINDI NA MATAGPUAN", x: 36, y: 64, size: 30, color: "#4a3626" },
    { text: "Teodoro M.      1987", x: 36, y: 140, size: 26, color: "#6a5240" },
    { text: "Lucia M.        1987", x: 36, y: 190, size: 26, color: "#6a5240" },
    { text: "Benjie M.       1987", x: 36, y: 240, size: 26, color: "#6a5240" },
    { text: "JUNJUN", x: 36, y: 330, size: 52, color: "#2a1c12" },
    { text: "MELA", x: 36, y: 420, size: 58, color: "#1a1008" },
    { text: "ANG UNANG MAKAAALALA", x: 36, y: 560, size: 32, color: "#5a1a1a", font: "bold 32px 'DejaVu Serif', 'Liberation Serif', serif" },
    { text: "ANG SUSUNOD NA", x: 36, y: 610, size: 32, color: "#5a1a1a", font: "bold 32px 'DejaVu Serif', 'Liberation Serif', serif" },
    { text: "MAKAKALIMOT.", x: 36, y: 660, size: 32, color: "#5a1a1a", font: "bold 32px 'DejaVu Serif', 'Liberation Serif', serif" },
  ], [430, 250, 48]);
  disposables.push(leftPageTex, rightPageTex);
  const pageL = new THREE.Mesh(new THREE.PlaneGeometry(0.37, 0.5), new THREE.MeshStandardMaterial({ map: leftPageTex, roughness: 0.92 }));
  pageL.rotation.x = -Math.PI / 2;
  pageL.position.set(-0.2, 0.016, 0);
  pageL.rotation.z = 0.02;
  ledger.add(pageL);
  const pageR = new THREE.Mesh(new THREE.PlaneGeometry(0.37, 0.5), new THREE.MeshStandardMaterial({ map: rightPageTex, roughness: 0.92 }));
  pageR.rotation.x = -Math.PI / 2;
  pageR.position.set(0.2, 0.018, 0);
  ledger.add(pageR);
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.52), coverMat);
  spine.position.y = 0.01;
  ledger.add(spine);
  group.add(ledger);

  // Scattered dusty document stacks and an old kerosene lamp on the desk
  const stackMat = new THREE.MeshStandardMaterial({ color: "#cdbf9c", roughness: 0.95 });
  for (const [x, z, h, ry] of [
    [-0.75, -1.4, 0.12, 0.2],
    [1.55, -1.5, 0.2, -0.3],
    [1.25, -1.05, 0.07, 0.5],
  ]) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.34, h, 0.26), stackMat);
    st.position.set(x, HALL_DESK_TOP_Y + h / 2, z);
    st.rotation.y = ry;
    st.castShadow = true;
    st.receiveShadow = true;
    group.add(st);
  }
  const dustTex = makeCanvasTexture(128, 128, (ctx) => {
    const gr = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, "rgba(200,190,160,0.25)");
    gr.addColorStop(1, "rgba(200,190,160,0)");
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, 128, 128);
  });
  disposables.push(dustTex);

  // ---- Lighting ----
  // Cold moonlight pours through the left window (key light, crisp long shadows across the floor)
  const keyLightPos = new THREE.Vector3(-8.5, 6.5, -3.5);
  const moon = new THREE.DirectionalLight("#a8bcf2", 2.6);
  moon.position.copy(keyLightPos);
  moon.target.position.set(0.6, 0.5, -0.4);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.camera.near = 0.5;
  moon.shadow.camera.far = 30;
  moon.shadow.camera.left = -6;
  moon.shadow.camera.right = 6;
  moon.shadow.camera.top = 6;
  moon.shadow.camera.bottom = -6;
  moon.shadow.bias = -0.0005;
  moon.shadow.normalBias = 0.025;
  moon.shadow.radius = 2.4;
  group.add(moon);
  group.add(moon.target);

  // Moonbeam shafts through the window
  const beamTex = makeCanvasTexture(64, 256, (ctx) => {
    const gr = ctx.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, "rgba(170,195,255,0.30)");
    gr.addColorStop(1, "rgba(170,195,255,0)");
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, 64, 256);
  });
  disposables.push(beamTex);
  const beamMat = new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  for (const [z, rot] of [
    [-1.55, 0.08],
    [-1.0, 0.12],
    [-0.45, 0.16],
  ]) {
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 4.2), beamMat);
    beam.position.set(-1.1, 1.45, z);
    beam.rotation.z = THREE.MathUtils.degToRad(54);
    beam.rotation.y = rot;
    beam.renderOrder = 5;
    group.add(beam);
  }
  const floorMoonPatch = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 1.7),
    new THREE.MeshBasicMaterial({ map: dustTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: "#7f94d8" })
  );
  floorMoonPatch.rotation.x = -Math.PI / 2;
  floorMoonPatch.position.set(-0.4, 0.02, -0.6);
  group.add(floorMoonPatch);

  group.add(new THREE.HemisphereLight("#33405f", "#0e0b08", 0.95));

  // Single weak amber bulb hanging over the desk (flickers)
  const bulb = buildBareBulb("#ffb86a", 6.5, 7.0);
  bulb.position.set(0.55, 2.55, -1.1);
  group.add(bulb);
  const bulbLight = bulb.children.find((c) => (c as THREE.Light).isLight) as THREE.PointLight;
  const bulbMesh = bulb.children[0] as THREE.Mesh;
  const bulbMat = bulbMesh.material as THREE.MeshStandardMaterial;
  const setBulb = (k: number) => {
    bulbLight.intensity = 6.5 * k;
    bulbMat.emissiveIntensity = 5.5 * Math.max(0.15, k);
  };

  return {
    group,
    keyLightPos,
    setClockTime: clock.setTime,
    setBulb,
    clockPos,
    ledgerPos,
    doorPos,
    stainPos,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
