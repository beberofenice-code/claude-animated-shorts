// Detailed 3D Moody Blue Room with Warm Golden Window Light Beam (ZERO environment outlines, 100% PBR).
// Features: detailed wooden 3D bed with draped quilted duvet & plush pillows (front mattress edge at z = 0.16,
// seat height y = 0.62m so seated characters perch cleanly with Z-folded bent knees 100% unobstructed!),
// rich twilight-blue plaster walls, hardwood planks, bedside nightstand + glowing lamp, recessed glowing
// golden window visibly slicing a warm volumetric sunbeam across the moody blue room!
import * as THREE from "three";
import { createFabricPBR, createPaintedWallPBR, createWoodPlankPBR } from "../pbrTextures";
import { BuiltEnvironment } from "./GarageEnv";

/** Exact world Y of the front bed mattress edge so sitting characters perch seamlessly on it. */
export const ROOM_BED_SEAT_Y = 0.62;

/** Soft translucent volumetric window light-beam shader (warm golden shaft with subtle dust-mote rays). */
function createSunbeamMaterial(color = "#ffd87c", opacity = 0.44): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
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
        float edgeX = smoothstep(0.0, 0.24, vUv.x) * (1.0 - smoothstep(0.76, 1.0, vUv.x));
        float alongY = pow(1.0 - vUv.y, 1.15) * smoothstep(0.0, 0.12, vUv.y);
        // Subtle window muntin ray striations inside golden shaft
        float rays = 0.78 + 0.22 * sin(vUv.x * 15.708);
        float a = edgeX * alongY * rays * uOpacity;
        gl_FragColor = vec4(uColor * a, a);
      }
    `,
  });
}

export interface MoodyRoomOptions {
  /** Midnight variant: cold moonlit window & moonbeam, bedside lamp off, sleeping partner under the duvet. */
  night?: boolean;
}

export function buildMoodyRoomEnvironment(opts: MoodyRoomOptions = {}): BuiltEnvironment {
  const night = Boolean(opts.night);
  const group = new THREE.Group();
  group.name = "env_moody_blue_room";
  const disposables: Array<{ dispose: () => void }> = [];

  // Rich twilight sapphire-blue walls so the moody blue atmosphere reads unmistakably!
  const wallPBR = createPaintedWallPBR(night ? "#1d3766" : "#284b88", 3, 2);
  const floorWood = createWoodPlankPBR("#5e4332", "#2e1d13", 4, 4);
  const bedWood = createWoodPlankPBR("#764f38", "#3b2214", 2, 2);
  const duvetPBR = night ? createFabricPBR("#6b4a6e", "#4a3050", 3, 3) : createFabricPBR("#345a94", "#223d69", 3, 3);
  const sheetPBR = createFabricPBR("#e2ebf8", "#c2d2ea", 4, 4);
  disposables.push(
    wallPBR.map,
    wallPBR.roughnessMap,
    wallPBR.normalMap,
    floorWood.map,
    floorWood.roughnessMap,
    floorWood.normalMap,
    bedWood.map,
    bedWood.roughnessMap,
    bedWood.normalMap,
    duvetPBR.map,
    duvetPBR.roughnessMap,
    duvetPBR.normalMap,
    sheetPBR.map,
    sheetPBR.roughnessMap,
    sheetPBR.normalMap
  );

  // 1. Hardwood floor + bedside woven rug
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorWood.map,
    roughnessMap: floorWood.roughnessMap,
    normalMap: floorWood.normalMap,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.62,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.018, 1.8),
    new THREE.MeshStandardMaterial({ color: "#283f66", roughness: 0.94 })
  );
  rug.position.set(0.15, 0.009, 1.05);
  rug.receiveShadow = true;
  group.add(rug);

  // 2. Moody sapphire-blue plaster room shell + baseboards
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallPBR.map,
    roughnessMap: wallPBR.roughnessMap,
    normalMap: wallPBR.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.86,
  });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(11, 4.8), wallMat);
  backWall.position.set(0, 2.4, -3.1);
  backWall.receiveShadow = true;
  group.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.8), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-2.35, 2.4, 0.5);
  leftWall.receiveShadow = true;
  group.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.8), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(3.8, 2.4, 0.5);
  rightWall.receiveShadow = true;
  group.add(rightWall);

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 10),
    new THREE.MeshStandardMaterial({ color: "#15294c", roughness: 0.92 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0.5, 4.1, 0.5);
  group.add(ceiling);

  const trimMat = new THREE.MeshStandardMaterial({ color: "#7f9ec8", roughness: 0.65 });
  const baseBack = new THREE.Mesh(new THREE.BoxGeometry(11, 0.14, 0.04), trimMat);
  baseBack.position.set(0, 0.07, -3.08);
  group.add(baseBack);
  const baseLeft = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 10), trimMat);
  baseLeft.position.set(-2.33, 0.07, 0.5);
  group.add(baseLeft);

  // 3. Detailed 3D Bed (front edge sits cleanly at z = 0.16m so character seated at z = 0.28m has
  //    Z-folded bent knees & dangling shins 100% visible over the front mattress edge!)
  const bed = new THREE.Group();
  bed.position.set(0.08, 0, -0.82);
  const woodMat = new THREE.MeshStandardMaterial({
    map: bedWood.map,
    roughnessMap: bedWood.roughnessMap,
    normalMap: bedWood.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.6,
  });
  const sheetMat = new THREE.MeshStandardMaterial({
    map: sheetPBR.map,
    roughnessMap: sheetPBR.roughnessMap,
    normalMap: sheetPBR.normalMap,
    roughness: 0.86,
  });
  const duvetMat = new THREE.MeshStandardMaterial({
    map: duvetPBR.map,
    roughnessMap: duvetPBR.roughnessMap,
    normalMap: duvetPBR.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughness: 0.88,
  });

  const frameBox = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.24, 1.9), woodMat);
  frameBox.position.set(0, 0.3, 0);
  frameBox.castShadow = true;
  frameBox.receiveShadow = true;
  bed.add(frameBox);

  for (const sx of [-1.04, 1.04]) {
    for (const sz of [-0.88, 0.88]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.32, 0.11), woodMat);
      leg.position.set(sx, 0.16, sz);
      leg.castShadow = true;
      bed.add(leg);
    }
  }

  const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.34, 1.24, 0.12), woodMat);
  headboard.position.set(0, 0.88, -0.92);
  headboard.castShadow = true;
  headboard.receiveShadow = true;
  bed.add(headboard);

  const hbTrim = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.09, 0.16), woodMat);
  hbTrim.position.set(0, 1.5, -0.92);
  hbTrim.castShadow = true;
  bed.add(hbTrim);

  // Thick mattress (top surface y = 0.62m, front edge at local z = +0.92 -> world z = +0.10!)
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.24, 1.82), sheetMat);
  mattress.position.set(0, 0.5, 0.01);
  mattress.castShadow = true;
  mattress.receiveShadow = true;
  bed.add(mattress);

  const duvet = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 1.32), duvetMat);
  duvet.position.set(0, 0.57, 0.26);
  duvet.castShadow = true;
  duvet.receiveShadow = true;
  bed.add(duvet);

  const frontDrape = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 2.2, 14), duvetMat);
  frontDrape.rotation.z = Math.PI / 2;
  frontDrape.position.set(0, 0.57, 0.92);
  frontDrape.castShadow = true;
  frontDrape.receiveShadow = true;
  bed.add(frontDrape);

  const pillowGeo = new THREE.SphereGeometry(0.42, 20, 14);
  pillowGeo.scale(1.18, 0.36, 0.72);
  for (const px of [-0.52, 0.52]) {
    const pillow = new THREE.Mesh(pillowGeo, sheetMat);
    pillow.position.set(px, 0.76, -0.58);
    pillow.rotation.x = 0.36;
    pillow.castShadow = true;
    pillow.receiveShadow = true;
    bed.add(pillow);
  }
  if (night) {
    // Sleeping partner: a long body-shaped lump under the duvet on the far half of the bed
    const lumpGeo = new THREE.CapsuleGeometry(0.2, 1.05, 6, 14);
    lumpGeo.rotateX(Math.PI / 2);
    lumpGeo.scale(1.25, 0.62, 1);
    const lump = new THREE.Mesh(lumpGeo, duvetMat);
    lump.position.set(0.5, 0.68, 0.02);
    lump.rotation.y = 0.06;
    lump.castShadow = true;
    lump.receiveShadow = true;
    bed.add(lump);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), duvetMat);
    shoulder.scale.set(1.3, 0.75, 1);
    shoulder.position.set(0.52, 0.7, -0.5);
    shoulder.castShadow = true;
    bed.add(shoulder);
  }
  group.add(bed);

  // 4. Bedside nightstand + warm glowing lamp (soft right-background bokeh depth)
  const nightstand = new THREE.Group();
  nightstand.position.set(1.62, 0, -1.25);
  const nsBody = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.62, 0.52), woodMat);
  nsBody.position.y = 0.36;
  nsBody.castShadow = true;
  nsBody.receiveShadow = true;
  nightstand.add(nsBody);

  const lampBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.11, 0.24, 16),
    new THREE.MeshStandardMaterial({ color: "#c29850", metalness: 0.75, roughness: 0.28 })
  );
  lampBase.position.y = 0.79;
  nightstand.add(lampBase);

  const lampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.22, 0.24, 20, 1, true),
    new THREE.MeshStandardMaterial({
      color: "#fff0d2",
      emissive: "#ffb85c",
      emissiveIntensity: night ? 0.0 : 2.8,
      roughness: 0.85,
      side: THREE.DoubleSide,
    })
  );
  lampShade.position.y = 0.98;
  nightstand.add(lampShade);
  group.add(nightstand);

  // Framed pictures on moody blue back wall
  const frameMat = new THREE.MeshStandardMaterial({ color: "#231c1a", roughness: 0.5 });
  const artPalette = ["#4b76b0", "#c88d58", "#355a8c"];
  for (let i = 0; i < 3; i++) {
    const fg = new THREE.Group();
    fg.position.set(-0.95 + i * 1.1, 2.2 + (i === 1 ? 0.12 : 0), -3.06);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.78, 0.04), frameMat);
    fg.add(frame);
    const art = new THREE.Mesh(
      new THREE.PlaneGeometry(0.52, 0.66),
      new THREE.MeshStandardMaterial({ color: artPalette[i], roughness: 0.75 })
    );
    art.position.z = 0.025;
    fg.add(art);
    group.add(fg);
  }

  // 5. Recessed Left Window (partially visible on upper-left wall!) with Glowing Golden Sky + Sunbeam Shafts
  const winGroup = new THREE.Group();
  winGroup.position.set(-2.31, 2.08, -1.05);
  winGroup.rotation.y = Math.PI / 2;

  const winGlowMat = new THREE.MeshStandardMaterial({
    color: night ? "#9fb6ea" : "#fff7de",
    emissive: night ? "#86a6ff" : "#ffc966",
    emissiveIntensity: night ? 1.9 : 4.5,
    roughness: 0.2,
  });
  const winPane = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 1.85), winGlowMat);
  winGroup.add(winPane);

  const muntinMat = new THREE.MeshStandardMaterial({ color: "#1d2c48", roughness: 0.55 });
  const barV = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.88, 0.08), muntinMat);
  barV.position.z = 0.04;
  winGroup.add(barV);
  const barH = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.07, 0.08), muntinMat);
  barH.position.z = 0.04;
  winGroup.add(barH);

  for (const [bx, by, bw, bh] of [
    [0, 0.96, 1.7, 0.1],
    [0, -0.96, 1.7, 0.1],
    [-0.8, 0, 0.1, 2.0],
    [0.8, 0, 0.1, 2.0],
  ]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.14), muntinMat);
    f.position.set(bx, by, 0.05);
    winGroup.add(f);
  }
  group.add(winGroup);

  // Vivid diagonal volumetric golden window sunbeam slicing across the moody blue room & character!
  const beamMat = night ? createSunbeamMaterial("#8fb0ff", 0.17) : createSunbeamMaterial();
  disposables.push(beamMat);
  for (const [zOff, rotY] of [
    [-0.55, 18],
    [-0.18, 22],
    [0.18, 26],
  ]) {
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 4.9), beamMat);
    beam.position.set(-0.62, 1.48, -0.3 + zOff);
    beam.rotation.z = THREE.MathUtils.degToRad(52);
    beam.rotation.y = THREE.MathUtils.degToRad(rotY);
    beam.renderOrder = 5;
    group.add(beam);
  }

  // Warm sunlit floor & bed splash patch where golden window beam lands!
  const patchCanvas = document.createElement("canvas");
  patchCanvas.width = 256;
  patchCanvas.height = 256;
  const pctx = patchCanvas.getContext("2d")!;
  const pg = pctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  pg.addColorStop(0, night ? "rgba(150, 180, 255, 0.28)" : "rgba(255, 218, 134, 0.55)");
  pg.addColorStop(0.55, night ? "rgba(120, 150, 240, 0.1)" : "rgba(255, 190, 92, 0.22)");
  pg.addColorStop(1, "rgba(255, 186, 92, 0)");
  pctx.fillStyle = pg;
  pctx.fillRect(0, 0, 256, 256);
  const patchTex = new THREE.CanvasTexture(patchCanvas);
  patchTex.colorSpace = THREE.SRGBColorSpace;
  disposables.push(patchTex);

  const floorSunPatch = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.85),
    new THREE.MeshBasicMaterial({
      map: patchTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  floorSunPatch.rotation.x = -Math.PI / 2;
  floorSunPatch.position.set(0.32, 0.025, 0.85);
  group.add(floorSunPatch);

  // 6. Lighting: Golden Window Sunbeam vs Luminous Moody Blue Room Fill!
  const keyLightPos = new THREE.Vector3(-4.0, 3.3, 0.6);
  const windowSun = new THREE.DirectionalLight(night ? "#8eaaf2" : "#ffc36e", night ? 1.55 : 3.6);
  windowSun.position.copy(keyLightPos);
  windowSun.target.position.set(0.4, 0.4, 0.0);
  windowSun.castShadow = true;
  windowSun.shadow.mapSize.set(2048, 2048);
  windowSun.shadow.camera.near = 0.5;
  windowSun.shadow.camera.far = 14;
  windowSun.shadow.camera.left = -4.0;
  windowSun.shadow.camera.right = 4.0;
  windowSun.shadow.camera.top = 4.0;
  windowSun.shadow.camera.bottom = -4.0;
  windowSun.shadow.bias = -0.0004;
  windowSun.shadow.normalBias = 0.02;
  windowSun.shadow.radius = 2.8;
  group.add(windowSun);
  group.add(windowSun.target);

  // Rich sapphire-blue moody interior ambient hemisphere!
  const moodyBlueHemi = new THREE.HemisphereLight(night ? "#2c4f96" : "#4a84e0", night ? "#0a1226" : "#13274f", night ? 0.85 : 1.75);
  group.add(moodyBlueHemi);

  // Moody blue wall-wash lights so walls & bedding radiate atmospheric deep blue
  const blueWash1 = new THREE.PointLight("#2f6ad4", night ? 6 : 16, 12, 1.4);
  blueWash1.position.set(1.6, 2.7, -1.6);
  group.add(blueWash1);

  const blueWash2 = new THREE.PointLight("#2557b8", night ? 4 : 11, 10, 1.5);
  blueWash2.position.set(-0.6, 2.8, 1.9);
  group.add(blueWash2);

  // Warm bedside lamp practical point light
  const lampPt = new THREE.PointLight("#ffb054", night ? 0 : 7.5, 5.5, 1.8);
  lampPt.position.set(1.62, 1.05, -1.25);
  group.add(lampPt);

  return {
    group,
    keyLightPos,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
