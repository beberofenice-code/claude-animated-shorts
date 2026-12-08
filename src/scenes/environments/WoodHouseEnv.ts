// Detailed 3D Dim Wooden Provincial House Interior at Dusk/Night (ZERO environment outlines, 100% PBR).
// Features: aged vertical plank walls, hardwood floor, old framed family photo (scratched face + spiral
// mark), wooden dining table with a glass of water whose surface swirls into a spiral, shelf with jars,
// small altar candle, single bare bulb practical, curtained window onto the night.
import * as THREE from "three";
import { createPaintedWallPBR, createWoodPlankPBR } from "../pbrTextures";
import { BuiltEnvironment } from "./GarageEnv";
import { buildBareBulb, makeCanvasTexture } from "./common";

export interface WoodHouseEnvironment extends BuiltEnvironment {
  /** World position of the framed photo centre (on the left wall, faces +X). */
  photoPos: THREE.Vector3;
  /** World position of the glass of water on the table. */
  glassPos: THREE.Vector3;
  /** Redraw the water-surface spiral: phase 0 = still water, 1 = full deep spiral. */
  setSpiral: (phase: number, rot: number) => void;
  /** The 3D glass + water on the table (toggle visibility while Mela holds her own glass). */
  glassGroup: THREE.Group;
}

export const HOUSE_TABLE_TOP_Y = 0.76;

function drawPhoto(ctx: CanvasRenderingContext2D) {
  const w = 512;
  const h = 400;
  const gr = ctx.createLinearGradient(0, 0, w, h);
  gr.addColorStop(0, "#d9c8a4");
  gr.addColorStop(1, "#a8926c");
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, w, h);
  // sepia backdrop: house wall + doorway
  ctx.fillStyle = "#8c7a5c";
  ctx.fillRect(30, 30, w - 60, h - 60);
  ctx.fillStyle = "#5a4a36";
  ctx.fillRect(300, 60, 110, 230);
  // three figures: father, child (middle, face scratched), mother
  const figs: Array<[number, number, number, string]> = [
    [150, 150, 46, "#4a3a2c"],
    [256, 190, 34, "#5c4634"],
    [360, 150, 44, "#3e3028"],
  ];
  for (const [x, y, r, col] of figs) {
    ctx.fillStyle = "#e6d2b4";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3a2d22";
    ctx.beginPath();
    ctx.arc(x, y - r * 0.35, r * 0.95, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = col;
    ctx.fillRect(x - r * 1.3, y + r * 0.9, r * 2.6, h - (y + r * 0.9) - 30);
    // simple faces
    ctx.fillStyle = "#2a2018";
    ctx.beginPath();
    ctx.arc(x - r * 0.35, y, 3, 0, Math.PI * 2);
    ctx.arc(x + r * 0.35, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Scratched-out face on the middle child: violent crosshatch gouges down to white paper
  ctx.strokeStyle = "#f5efe2";
  ctx.lineWidth = 4;
  for (let i = 0; i < 22; i++) {
    ctx.beginPath();
    ctx.moveTo(256 - 36 + (i * 37) % 72, 190 - 44);
    ctx.lineTo(256 - 30 + (i * 23) % 60, 190 + 46);
    ctx.stroke();
  }
  ctx.strokeStyle = "#1c1612";
  ctx.lineWidth = 2;
  for (let i = 0; i < 10; i++) {
    ctx.beginPath();
    ctx.moveTo(256 - 40, 190 - 40 + i * 9);
    ctx.lineTo(256 + 40, 190 - 34 + i * 9);
    ctx.stroke();
  }
  // Small spiral mark in the lower-right corner
  ctx.strokeStyle = "rgba(30,20,14,0.9)";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let a = 0; a < Math.PI * 6; a += 0.1) {
    const r = 1 + (a / (Math.PI * 6)) * 26;
    const x = 450 + Math.cos(a) * r;
    const y = 340 + Math.sin(a) * r;
    if (a === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // foxing / age
  ctx.fillStyle = "rgba(120,80,40,0.18)";
  for (const [x, y, r] of [
    [60, 330, 40],
    [470, 60, 50],
    [200, 360, 30],
  ]) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function buildWoodHouseEnvironment(): WoodHouseEnvironment {
  const group = new THREE.Group();
  group.name = "env_wood_house";
  const disposables: Array<{ dispose: () => void }> = [];

  const wallPBR = createWoodPlankPBR("#5b4532", "#2e2015", 3, 2);
  const floorPBR = createWoodPlankPBR("#6e5238", "#3a2718", 5, 5);
  const furnPBR = createWoodPlankPBR("#7a5636", "#3d2816", 2, 2);
  const plasterPBR = createPaintedWallPBR("#6d6150", 2, 2);
  disposables.push(
    wallPBR.map, wallPBR.roughnessMap, wallPBR.normalMap,
    floorPBR.map, floorPBR.roughnessMap, floorPBR.normalMap,
    furnPBR.map, furnPBR.roughnessMap, furnPBR.normalMap,
    plasterPBR.map, plasterPBR.roughnessMap, plasterPBR.normalMap
  );

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 12),
    new THREE.MeshStandardMaterial({
      map: floorPBR.map,
      roughnessMap: floorPBR.roughnessMap,
      normalMap: floorPBR.normalMap,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughness: 0.68,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({
    map: wallPBR.map,
    roughnessMap: wallPBR.roughnessMap,
    normalMap: wallPBR.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.86,
  });
  // vertical planks: rotate texture by rotating the wall UV via geometry rotation
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 3.4), wallMat);
  backWall.position.set(0.5, 1.7, -3.0);
  backWall.receiveShadow = true;
  group.add(backWall);
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 3.4), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-2.4, 1.7, 1.0);
  leftWall.receiveShadow = true;
  group.add(leftWall);
  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 3.4), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(3.6, 1.7, 1.0);
  rightWall.receiveShadow = true;
  group.add(rightWall);
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 10),
    new THREE.MeshStandardMaterial({ map: plasterPBR.map, roughnessMap: plasterPBR.roughnessMap, normalMap: plasterPBR.normalMap, roughness: 0.95, color: "#4a4034" })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0.5, 3.2, 1.0);
  group.add(ceiling);
  const rafterMat = new THREE.MeshStandardMaterial({ color: "#3a2a1c", roughness: 0.9 });
  for (let i = 0; i < 6; i++) {
    const rafter = new THREE.Mesh(new THREE.BoxGeometry(12, 0.12, 0.1), rafterMat);
    rafter.position.set(0.5, 3.14, -2.6 + i * 1.3);
    group.add(rafter);
  }

  // Window on back wall with thin curtain and night outside
  const winGroup = new THREE.Group();
  winGroup.position.set(1.7, 1.75, -2.97);
  const nightPane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 1.2),
    new THREE.MeshStandardMaterial({ color: "#0b1326", emissive: "#1a2a55", emissiveIntensity: 1.1, roughness: 0.3 })
  );
  winGroup.add(nightPane);
  const frameMat = new THREE.MeshStandardMaterial({ color: "#3b2a1a", roughness: 0.7 });
  for (const [x, y, w, h] of [
    [0, 0.62, 1.22, 0.08],
    [0, -0.62, 1.22, 0.08],
    [-0.58, 0, 0.08, 1.3],
    [0.58, 0, 0.08, 1.3],
    [0, 0, 0.05, 1.2],
  ]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.07), frameMat);
    f.position.set(x, y, 0.03);
    winGroup.add(f);
  }
  const curtain = new THREE.Mesh(
    new THREE.PlaneGeometry(0.55, 1.3, 6, 1),
    new THREE.MeshStandardMaterial({ color: "#9c8c6a", roughness: 0.95, side: THREE.DoubleSide })
  );
  const cp = curtain.geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cp.count; i++) cp.setZ(i, Math.sin(cp.getX(i) * 22) * 0.03);
  curtain.geometry.computeVertexNormals();
  curtain.position.set(-0.45, 0, 0.09);
  winGroup.add(curtain);
  group.add(winGroup);

  // Framed old family photo on the LEFT wall (faces +X toward the room)
  const photoTex = makeCanvasTexture(1024, 800, (ctx) => {
    ctx.scale(2, 2);
    drawPhoto(ctx);
  });
  disposables.push(photoTex);
  const photoGroup = new THREE.Group();
  const photoPos = new THREE.Vector3(-2.36, 1.52, -0.6);
  photoGroup.position.copy(photoPos);
  photoGroup.rotation.y = Math.PI / 2;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.62, 0.035), new THREE.MeshStandardMaterial({ color: "#2b1d12", roughness: 0.55 }));
  frame.castShadow = true;
  photoGroup.add(frame);
  const photo = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.515), new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.75 }));
  photo.position.z = 0.02;
  photoGroup.add(photo);
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.66, 0.515),
    new THREE.MeshPhysicalMaterial({ color: "#ffffff", transparent: true, opacity: 0.08, roughness: 0.05, clearcoat: 1 })
  );
  glass.position.z = 0.024;
  photoGroup.add(glass);
  group.add(photoGroup);

  // Dining table + two chairs
  const furnMat = new THREE.MeshStandardMaterial({
    map: furnPBR.map,
    roughnessMap: furnPBR.roughnessMap,
    normalMap: furnPBR.normalMap,
    roughness: 0.58,
  });
  const table = new THREE.Group();
  table.position.set(0.7, 0, 0.2);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 0.9), furnMat);
  top.position.y = HOUSE_TABLE_TOP_Y - 0.025;
  top.castShadow = true;
  top.receiveShadow = true;
  table.add(top);
  for (const [x, z] of [
    [-0.66, -0.36],
    [0.66, -0.36],
    [-0.66, 0.36],
    [0.66, 0.36],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, HOUSE_TABLE_TOP_Y - 0.05, 0.07), furnMat);
    leg.position.set(x, (HOUSE_TABLE_TOP_Y - 0.05) / 2, z);
    leg.castShadow = true;
    table.add(leg);
  }
  group.add(table);
  for (const [x, z, ry] of [
    [1.65, 0.2, -Math.PI / 2],
    [0.7, 1.0, Math.PI],
  ]) {
    const chair = new THREE.Group();
    chair.position.set(x, 0, z);
    chair.rotation.y = ry;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.42), furnMat);
    seat.position.y = 0.45;
    seat.castShadow = true;
    chair.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.04), furnMat);
    back.position.set(0, 0.72, -0.19);
    back.castShadow = true;
    chair.add(back);
    for (const [lx, lz] of [
      [-0.18, -0.18],
      [0.18, -0.18],
      [-0.18, 0.18],
      [0.18, 0.18],
    ]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.45, 0.04), furnMat);
      leg.position.set(lx, 0.225, lz);
      chair.add(leg);
    }
    group.add(chair);
  }

  // Glass of water on the table with an animated spiral water surface
  const glassPos = new THREE.Vector3(0.45, HOUSE_TABLE_TOP_Y, 0.1);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: "#dce9f2",
    transparent: true,
    opacity: 0.28,
    roughness: 0.04,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    metalness: 0.05,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const tumbler = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.038, 0.13, 28, 1, true), glassMat);
  tumbler.position.set(glassPos.x, glassPos.y + 0.065, glassPos.z);
  tumbler.castShadow = true;
  const glassGroup = new THREE.Group();
  glassGroup.name = "glass_of_water";
  group.add(glassGroup);
  glassGroup.add(tumbler);
  const glassBottom = new THREE.Mesh(new THREE.CircleGeometry(0.038, 28), glassMat);
  glassBottom.rotation.x = -Math.PI / 2;
  glassBottom.position.set(glassPos.x, glassPos.y + 0.004, glassPos.z);
  glassGroup.add(glassBottom);
  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(0.041, 0.037, 0.095, 28),
    new THREE.MeshPhysicalMaterial({ color: "#6f9fc4", transparent: true, opacity: 0.5, roughness: 0.05, metalness: 0.1 })
  );
  water.position.set(glassPos.x, glassPos.y + 0.0525, glassPos.z);
  glassGroup.add(water);

  const spiralCanvas = document.createElement("canvas");
  spiralCanvas.width = 256;
  spiralCanvas.height = 256;
  const sctx = spiralCanvas.getContext("2d")!;
  const spiralTex = new THREE.CanvasTexture(spiralCanvas);
  spiralTex.colorSpace = THREE.SRGBColorSpace;
  disposables.push(spiralTex);
  const surface = new THREE.Mesh(
    new THREE.CircleGeometry(0.041, 32),
    new THREE.MeshStandardMaterial({ map: spiralTex, roughness: 0.1, metalness: 0.15, emissive: "#2a4a70", emissiveIntensity: 0.35 })
  );
  surface.renderOrder = 3;
  surface.rotation.x = -Math.PI / 2;
  surface.position.set(glassPos.x, glassPos.y + 0.1005, glassPos.z);
  glassGroup.add(surface);

  const setSpiral = (phase: number, rot: number) => {
    const p = Math.max(0, Math.min(1, phase));
    sctx.clearRect(0, 0, 256, 256);
    const gr = sctx.createRadialGradient(128, 128, 4, 128, 128, 128);
    gr.addColorStop(0, `rgba(${Math.round(90 - 70 * p)}, ${Math.round(140 - 110 * p)}, ${Math.round(190 - 130 * p)}, 0.92)`);
    gr.addColorStop(1, "rgba(150,195,230,0.9)");
    sctx.fillStyle = gr;
    sctx.beginPath();
    sctx.arc(128, 128, 128, 0, Math.PI * 2);
    sctx.fill();
    if (p > 0.01) {
      sctx.strokeStyle = `rgba(10, 20, 40, ${(0.25 + 0.65 * p).toFixed(3)})`;
      sctx.lineWidth = 5 + 6 * p;
      sctx.lineCap = "round";
      sctx.beginPath();
      const turns = Math.PI * 2 * (1 + 5 * p);
      for (let a = 0; a < turns; a += 0.1) {
        const r = 2 + (a / turns) * 118;
        const x = 128 + Math.cos(a + rot) * r;
        const y = 128 + Math.sin(a + rot) * r;
        if (a === 0) sctx.moveTo(x, y);
        else sctx.lineTo(x, y);
      }
      sctx.stroke();
      // glossy highlight arc
      sctx.strokeStyle = "rgba(255,255,255,0.35)";
      sctx.lineWidth = 6;
      sctx.beginPath();
      sctx.arc(100, 96, 70, Math.PI * 1.1, Math.PI * 1.6);
      sctx.stroke();
    } else {
      sctx.fillStyle = "rgba(255,255,255,0.22)";
      sctx.beginPath();
      sctx.ellipse(96, 92, 40, 22, -0.5, 0, Math.PI * 2);
      sctx.fill();
    }
    spiralTex.needsUpdate = true;
  };
  setSpiral(0, 0);

  // Shelf with jars + small altar with a candle
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.05, 0.3), furnMat);
  shelf.position.set(-0.9, 1.95, -2.84);
  shelf.castShadow = true;
  group.add(shelf);
  const jarMat = new THREE.MeshPhysicalMaterial({ color: "#c9b48a", roughness: 0.3, transparent: true, opacity: 0.8 });
  for (let i = 0; i < 4; i++) {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.22 + (i % 2) * 0.06, 14), jarMat);
    jar.position.set(-1.5 + i * 0.4, 2.09 + (i % 2) * 0.03, -2.84);
    jar.castShadow = true;
    group.add(jar);
  }
  const altar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.3), furnMat);
  altar.position.set(2.8, 1.4, -2.84);
  group.add(altar);
  const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 10), new THREE.MeshStandardMaterial({ color: "#f1e7cf" }));
  candle.position.set(2.8, 1.51, -2.84);
  group.add(candle);
  const flame = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 10, 8),
    new THREE.MeshStandardMaterial({ color: "#fff3c8", emissive: "#ffa030", emissiveIntensity: 6 })
  );
  flame.scale.set(1, 1.7, 1);
  flame.position.set(2.8, 1.62, -2.84);
  group.add(flame);
  const candleLight = new THREE.PointLight("#ff9a3a", 3.2, 3.5, 1.8);
  candleLight.position.set(2.8, 1.7, -2.7);
  group.add(candleLight);

  // Bare bulb hanging over the table
  const bulb = buildBareBulb("#ffc27a", 9.5, 7.5);
  bulb.position.set(0.7, 2.35, 0.2);
  group.add(bulb);

  // Lighting: warm overhead key (shadow-casting) + dim brown hemisphere + cool night window spill
  const keyLightPos = new THREE.Vector3(1.2, 3.1, 1.8);
  const key = new THREE.DirectionalLight("#ffc080", 1.5);
  key.position.copy(keyLightPos);
  key.target.position.set(-0.2, 0.3, -0.6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 14;
  key.shadow.camera.left = -4;
  key.shadow.camera.right = 4;
  key.shadow.camera.top = 4;
  key.shadow.camera.bottom = -4;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 2.6;
  group.add(key);
  group.add(key.target);
  group.add(new THREE.HemisphereLight("#5a4634", "#120d08", 0.95));
  const windowSpill = new THREE.PointLight("#3a5aa8", 4.5, 6, 1.6);
  windowSpill.position.set(1.7, 1.8, -2.6);
  group.add(windowSpill);

  return {
    group,
    keyLightPos,
    photoPos,
    glassPos,
    setSpiral,
    glassGroup,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
