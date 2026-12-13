// Detailed 3D Filipino Ancestral Living Room (Sala) — ZERO environment outlines, 100% PBR.
// Features: polished narra hardwood planks, cream plaster walls + wood wainscoting, glowing capiz-shell
// window with warm volumetric sunbeam, Lola's wooden rocking chair (tumba-tumba, seat Y = 0.56m),
// carved wooden Filipino sofa + woven cushions, coffee table, framed vintage portrait, capiz chandelier,
// and an old wooden keepsake chest (baul). Supports "warm_day" | "night_warm" | "tense_night" lighting moods.
import * as THREE from "three";
import { createFabricPBR, createPaintedWallPBR, createWoodPlankPBR } from "../pbrTextures";
import { BuiltEnvironment } from "./GarageEnv";

export const SALA_ROCKER_SEAT_Y = 0.56;
export const SALA_ROCKER_POS = new THREE.Vector3(-0.78, 0, -0.35);

export type SalaMood = "warm_day" | "night_warm" | "tense_night";

function createSunbeamMaterial(colorHex: string, opacity: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float edgeX = smoothstep(0.0, 0.25, vUv.x) * (1.0 - smoothstep(0.75, 1.0, vUv.x));
        float alongY = pow(1.0 - vUv.y, 1.1) * smoothstep(0.0, 0.14, vUv.y);
        float rays = 0.8 + 0.2 * sin(vUv.x * 18.85);
        float a = edgeX * alongY * rays * uOpacity;
        gl_FragColor = vec4(uColor * a, a);
      }
    `,
  });
}

function createFramedPortraitTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext("2d")!;
  // Warm sepia vintage family portrait backdrop
  const g = ctx.createLinearGradient(0, 0, 0, 320);
  g.addColorStop(0, "#7c654d");
  g.addColorStop(1, "#4a3828");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 320);

  // Soft sepia silhouettes of young Lolo & Lola
  ctx.fillStyle = "#d9c5a6";
  ctx.beginPath();
  ctx.ellipse(96, 138, 28, 34, 0, 0, Math.PI * 2);
  ctx.ellipse(162, 146, 26, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5c4532";
  ctx.beginPath();
  ctx.roundRect(62, 174, 68, 120, 22);
  ctx.roundRect(130, 180, 64, 114, 22);
  ctx.fill();

  // Inner mat border
  ctx.strokeStyle = "#e8dcc4";
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 232, 296);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildAncestralSalaEnvironment(mood: SalaMood = "warm_day"): BuiltEnvironment {
  const group = new THREE.Group();
  group.name = `env_ancestral_sala_${mood}`;
  const disposables: Array<{ dispose: () => void }> = [];

  const wallHex = mood === "warm_day" ? "#ead8be" : mood === "night_warm" ? "#b89c7c" : "#8b665c";
  const wallPBR = createPaintedWallPBR(wallHex, 3, 2);
  const floorWood = createWoodPlankPBR("#6e4326", "#3d2211", 5, 5);
  const darkNarra = createWoodPlankPBR("#4f2c18", "#2b160b", 2, 2);
  const cushionFabric = createFabricPBR("#8f4a32", "#5e2d1d", 3, 3);
  const rugFabric = createFabricPBR("#b88d58", "#7a562d", 4, 4);
  const portraitTex = createFramedPortraitTexture();

  disposables.push(
    wallPBR.map, wallPBR.roughnessMap, wallPBR.normalMap,
    floorWood.map, floorWood.roughnessMap, floorWood.normalMap,
    darkNarra.map, darkNarra.roughnessMap, darkNarra.normalMap,
    cushionFabric.map, cushionFabric.roughnessMap, cushionFabric.normalMap,
    rugFabric.map, rugFabric.roughnessMap, rugFabric.normalMap,
    portraitTex
  );

  // 1. Polished Narra Hardwood Floor + Woven Banig/Sala Rug
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorWood.map,
    roughnessMap: floorWood.roughnessMap,
    normalMap: floorWood.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.48,
    metalness: 0.04,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.018, 2.3),
    new THREE.MeshStandardMaterial({
      map: rugFabric.map,
      roughnessMap: rugFabric.roughnessMap,
      normalMap: rugFabric.normalMap,
      roughness: 0.92,
    })
  );
  rug.position.set(0.1, 0.009, 0.15);
  rug.receiveShadow = true;
  group.add(rug);

  // 2. Ancestral Plaster Walls + Narra Wood Wainscoting + Exposed Ceiling Beams
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallPBR.map,
    roughnessMap: wallPBR.roughnessMap,
    normalMap: wallPBR.normalMap,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: 0.84,
  });
  const narraMat = new THREE.MeshStandardMaterial({
    map: darkNarra.map,
    roughnessMap: darkNarra.roughnessMap,
    normalMap: darkNarra.normalMap,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.54,
  });

  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 4.8), wallMat);
  backWall.position.set(0, 2.4, -3.2);
  backWall.receiveShadow = true;
  group.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.8), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-2.65, 2.4, 0.5);
  leftWall.receiveShadow = true;
  group.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.8), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(3.4, 2.4, 0.5);
  rightWall.receiveShadow = true;
  group.add(rightWall);

  // Wood wainscoting panels along lower 1.05m of walls
  const wainBack = new THREE.Mesh(new THREE.BoxGeometry(12, 1.05, 0.05), narraMat);
  wainBack.position.set(0, 0.525, -3.17);
  wainBack.receiveShadow = true;
  group.add(wainBack);

  const wainLeft = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.05, 10), narraMat);
  wainLeft.position.set(-2.62, 0.525, 0.5);
  wainLeft.receiveShadow = true;
  group.add(wainLeft);

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 10),
    new THREE.MeshStandardMaterial({ color: "#3d2618", roughness: 0.88 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0.3, 4.2, 0.5);
  group.add(ceiling);

  // Ceiling timber beams
  for (const bz of [-2.2, -0.6, 1.0]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.16, 0.18), narraMat);
    beam.position.set(0.3, 4.12, bz);
    group.add(beam);
  }

  // 3. Glowing Capiz-Shell Sliding Window on Left Wall + Volumetric Sunbeam
  const winGroup = new THREE.Group();
  winGroup.position.set(-2.58, 2.15, -0.65);
  winGroup.rotation.y = Math.PI / 2;

  const paneColor = mood === "warm_day" ? "#fff0c4" : mood === "night_warm" ? "#4a6699" : "#3a4566";
  const paneEmissive = mood === "warm_day" ? 1.55 : 0.45;
  const capizMat = new THREE.MeshStandardMaterial({
    color: paneColor,
    emissive: new THREE.Color(paneColor),
    emissiveIntensity: paneEmissive,
    roughness: 0.25,
  });
  const winPane = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.65), capizMat);
  winGroup.add(winPane);

  // Outer frame + capiz grid mullions
  const frameBars: Array<[number, number, number, number]> = [
    [0, 0.84, 1.84, 0.08],
    [0, -0.84, 1.84, 0.08],
    [-0.88, 0, 0.08, 1.76],
    [0.88, 0, 0.08, 1.76],
    [0, 0, 0.05, 1.68],
    [-0.44, 0, 0.03, 1.68],
    [0.44, 0, 0.03, 1.68],
    [0, 0.4, 1.72, 0.03],
    [0, 0, 1.72, 0.03],
    [0, -0.4, 1.72, 0.03],
  ];
  for (const [fx, fy, fw, fh] of frameBars) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.07), narraMat);
    bar.position.set(fx, fy, 0.03);
    winGroup.add(bar);
  }
  group.add(winGroup);

  if (mood === "warm_day") {
    const beamMat = createSunbeamMaterial("#ffd782", 0.36);
    disposables.push(beamMat);
    const sunbeam = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 4.4), beamMat);
    sunbeam.position.set(-1.15, 1.65, -0.55);
    sunbeam.rotation.z = -0.62;
    sunbeam.rotation.y = 0.22;
    group.add(sunbeam);
  }

  // 4. Lola's Wooden Rocking Chair (Tumba-Tumba) at (-0.78, 0, -0.35), Seat Y = 0.56m
  const rocker = new THREE.Group();
  rocker.position.copy(SALA_ROCKER_POS);
  rocker.rotation.y = 0.35;

  // Curved rocker runners
  for (const sx of [-0.32, 0.32]) {
    const runner = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.06, 1.02), narraMat);
    runner.position.set(sx, 0.035, 0);
    runner.castShadow = true;
    runner.receiveShadow = true;
    rocker.add(runner);
    // Legs
    for (const sz of [-0.26, 0.24]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.48, 10), narraMat);
      leg.position.set(sx, 0.28, sz);
      leg.castShadow = true;
      rocker.add(leg);
    }
    // Armrests
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.62), narraMat);
    arm.position.set(sx, 0.72, -0.02);
    arm.castShadow = true;
    rocker.add(arm);
    const armPost = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.22, 8), narraMat);
    armPost.position.set(sx, 0.61, 0.22);
    rocker.add(armPost);
  }
  // Seat slab (top at y = 0.56)
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.065, 0.58), narraMat);
  seat.position.set(0, 0.525, 0);
  seat.castShadow = true;
  seat.receiveShadow = true;
  rocker.add(seat);

  // Slatted high backrest
  for (const sx of [-0.3, 0.3]) {
    const stile = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.76, 10), narraMat);
    stile.position.set(sx, 0.9, -0.28);
    stile.rotation.x = -0.14;
    stile.castShadow = true;
    rocker.add(stile);
  }
  for (let i = 0; i < 4; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 0.028), narraMat);
    slat.position.set(0, 0.7 + i * 0.16, -0.29 - i * 0.022);
    slat.rotation.x = -0.14;
    rocker.add(slat);
  }
  group.add(rocker);

  // 5. Carved Wooden Filipino Sala Sofa (Background Right)
  const sofa = new THREE.Group();
  sofa.position.set(0.85, 0, -2.15);
  const cushionMat = new THREE.MeshStandardMaterial({
    map: cushionFabric.map,
    roughnessMap: cushionFabric.roughnessMap,
    normalMap: cushionFabric.normalMap,
    roughness: 0.88,
  });
  const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.82), narraMat);
  sofaBase.position.set(0, 0.34, 0);
  sofaBase.castShadow = true;
  sofaBase.receiveShadow = true;
  sofa.add(sofaBase);
  for (const sx of [-0.95, 0.95]) {
    for (const sz of [-0.32, 0.32]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.08), narraMat);
      leg.position.set(sx, 0.17, sz);
      leg.castShadow = true;
      sofa.add(leg);
    }
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.32, 0.84), narraMat);
    arm.position.set(sx, 0.56, 0);
    arm.castShadow = true;
    sofa.add(arm);
  }
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.58, 0.1), narraMat);
  sofaBack.position.set(0, 0.72, -0.36);
  sofaBack.castShadow = true;
  sofa.add(sofaBack);
  const seatCush = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.14, 0.7), cushionMat);
  seatCush.position.set(0, 0.48, 0.02);
  seatCush.castShadow = true;
  seatCush.receiveShadow = true;
  sofa.add(seatCush);
  const backCush = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.42, 0.14), cushionMat);
  backCush.position.set(0, 0.74, -0.24);
  backCush.castShadow = true;
  sofa.add(backCush);
  group.add(sofa);

  // 6. Low Wooden Coffee Table (Center-Back) + Vintage Porcelain Mug
  const table = new THREE.Group();
  table.position.set(0.65, 0, -1.05);
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 0.62), narraMat);
  tableTop.position.set(0, 0.44, 0);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  table.add(tableTop);
  for (const tx of [-0.48, 0.48]) {
    for (const tz of [-0.24, 0.24]) {
      const tleg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.06), narraMat);
      tleg.position.set(tx, 0.22, tz);
      tleg.castShadow = true;
      table.add(tleg);
    }
  }
  group.add(table);

  // 7. Old Wooden Keepsake Chest (Baul) against Back-Left Wall
  const baul = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.52, 0.48), narraMat);
  baul.position.set(-1.55, 0.26, -2.75);
  baul.castShadow = true;
  baul.receiveShadow = true;
  group.add(baul);
  const brassLatch = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.09, 0.03),
    new THREE.MeshStandardMaterial({ color: "#d6ad4e", metalness: 0.82, roughness: 0.28 })
  );
  brassLatch.position.set(-1.55, 0.36, -2.5);
  group.add(brassLatch);

  // 8. Framed Vintage Portrait of Lolo & Lola on Back Wall
  const frameOuter = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.92, 0.05), narraMat);
  frameOuter.position.set(0.85, 2.08, -3.16);
  frameOuter.castShadow = true;
  group.add(frameOuter);
  const portraitMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.78),
    new THREE.MeshStandardMaterial({ map: portraitTex, roughness: 0.55 })
  );
  portraitMesh.position.set(0.85, 2.08, -3.13);
  group.add(portraitMesh);

  // 9. Overhead Warm Capiz Pendant Lamp
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 1.0, 8),
    new THREE.MeshStandardMaterial({ color: "#2b2018", roughness: 0.8 })
  );
  cord.position.set(0.25, 3.7, -0.3);
  group.add(cord);
  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.34, 0.28, 12, 1, true),
    new THREE.MeshStandardMaterial({
      color: "#fff2d2",
      emissive: new THREE.Color(mood === "tense_night" ? "#ff9860" : "#ffd68a"),
      emissiveIntensity: mood === "warm_day" ? 1.25 : 1.75,
      side: THREE.DoubleSide,
      roughness: 0.35,
    })
  );
  shade.position.set(0.25, 3.16, -0.3);
  group.add(shade);

  // 10. Potted Indoor Palm (Foreground Right Depth Prop for Bokeh OTS)
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.16, 0.38, 14),
    new THREE.MeshStandardMaterial({ color: "#9c5334", roughness: 0.78 })
  );
  pot.position.set(2.15, 0.19, -2.35);
  pot.castShadow = true;
  group.add(pot);
  const leafMat = new THREE.MeshStandardMaterial({ color: "#3d6e36", roughness: 0.62 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.72, 6), leafMat);
    frond.position.set(2.15 + Math.cos(a) * 0.16, 0.68, -2.35 + Math.sin(a) * 0.16);
    frond.rotation.z = -Math.cos(a) * 0.55;
    frond.rotation.x = Math.sin(a) * 0.55;
    group.add(frond);
  }

  // 11. Lighting Rig (Mood-matched realistic shadows + warm Filipino domestic glow)
  const keyPos = mood === "warm_day" ? new THREE.Vector3(-2.6, 3.2, 1.4) : new THREE.Vector3(0.4, 3.1, 1.5);
  const keyColor = mood === "warm_day" ? "#ffe6ba" : mood === "night_warm" ? "#ffcf8a" : "#ff9b72";
  const keyInt = mood === "warm_day" ? 2.5 : mood === "night_warm" ? 1.85 : 1.65;

  const keyLight = new THREE.DirectionalLight(keyColor, keyInt);
  keyLight.position.copy(keyPos);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 14;
  keyLight.shadow.camera.left = -4.5;
  keyLight.shadow.camera.right = 4.5;
  keyLight.shadow.camera.top = 4.5;
  keyLight.shadow.camera.bottom = -4.5;
  keyLight.shadow.bias = -0.0005;
  group.add(keyLight);

  const hemi = new THREE.HemisphereLight(
    mood === "warm_day" ? "#fff0d8" : "#6a789c",
    mood === "tense_night" ? "#3b1c1c" : "#4a3322",
    mood === "warm_day" ? 0.92 : 0.58
  );
  group.add(hemi);

  const lampLight = new THREE.PointLight(
    mood === "tense_night" ? "#ff7d54" : "#ffcc78",
    mood === "warm_day" ? 1.4 : 2.6,
    9.5,
    1.5
  );
  lampLight.position.set(0.25, 2.95, -0.3);
  group.add(lampLight);

  if (mood === "night_warm" || mood === "tense_night") {
    const windowCool = new THREE.PointLight("#5a82c8", 0.95, 7.5, 1.6);
    windowCool.position.set(-2.1, 2.1, -0.65);
    group.add(windowCool);
  }

  return {
    group,
    keyLightPos: keyPos,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
