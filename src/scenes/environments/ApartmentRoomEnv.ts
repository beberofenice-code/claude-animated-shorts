// Detailed 3D 3 AM Manila apartment bedroom (ZERO environment outlines, 100% PBR + practical lighting).
// Features: old ceiling electric fan with a tied red plastic ribbon (spins / stops per frame), bed with pillow
// (optional warm pandesal roll on the pillow), nightstand with a glowing phone (3:00 -> 3:05 alarm),
// sampayan (clothesline) window painted by sodium streetlight with rain + receding red taillight,
// and a doorway in the side wall that opens onto a fog-soaked street with lamp posts and a parked neon jeepney.
import * as THREE from "three";
import { createFabricPBR, createPaintedWallPBR, createWoodPlankPBR } from "../pbrTextures";
import { BuiltEnvironment } from "./GarageEnv";
import { buildJeepney } from "./JeepneyModel";

/** World Y of the front mattress edge so a seated character perches cleanly on the bed. */
export const APT_BED_SEAT_Y = 0.54;

export interface RoomTickState {
  /** Fan rotation angle in radians (caller integrates: spinning or stopped). */
  fanAngle: number;
  /** Phone screen text, e.g. "3:00" or "3:05". */
  phoneTime: string;
  /** 0..1 rain intensity painted on the window glass. */
  rain: number;
  /** 0..1 progress of the red jeepney taillight receding outside the window (<0 hides it). */
  taillightT: number;
  /** Door open (street visible beyond) or closed (plain wooden door). */
  doorOpen: boolean;
  /** Warm pandesal roll resting on the pillow. */
  pandesal: boolean;
  /** Neon signboard flicker multiplier (0.2..1). */
  neonFlicker: number;
}

export interface ApartmentRoomBundle extends BuiltEnvironment {
  tick: (state: RoomTickState) => void;
}

function makeFogSheetMaterial(color: string, opacity: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uOpacity; varying vec2 vUv;
      void main(){
        float ex = smoothstep(0.0, 0.3, vUv.x) * (1.0 - smoothstep(0.7, 1.0, vUv.x));
        float ey = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
        float a = ex * ey * uOpacity;
        gl_FragColor = vec4(uColor * a, a);
      }`,
  });
}

export function buildApartmentRoomEnvironment(): ApartmentRoomBundle {
  const group = new THREE.Group();
  group.name = "env_apartment_room";
  const disposables: Array<{ dispose: () => void }> = [];

  const wallPBR = createPaintedWallPBR("#4a6a8a", 3, 2);
  const floorPBR = createWoodPlankPBR("#6a4a34", "#2c1a10", 4, 4);
  const bedWood = createWoodPlankPBR("#5c3b28", "#2b170e", 2, 2);
  const sheetPBR = createFabricPBR("#d9dfe8", "#b8c2d2", 4, 4);
  const blanketPBR = createFabricPBR("#7a3b4a", "#4e2430", 3, 3);
  for (const set of [wallPBR, floorPBR, bedWood, sheetPBR, blanketPBR]) {
    disposables.push(set.map, set.roughnessMap, set.normalMap);
  }

  // 1. Floor (old varnished planks) + woven banig mat
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorPBR.map,
    roughnessMap: floorPBR.roughnessMap,
    normalMap: floorPBR.normalMap,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.58,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0.1, 0, -0.2);
  floor.receiveShadow = true;
  group.add(floor);

  const banig = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.014, 1.3),
    new THREE.MeshStandardMaterial({ color: "#8a7a4e", roughness: 0.96 })
  );
  banig.position.set(0.2, 0.007, -0.1);
  banig.receiveShadow = true;
  group.add(banig);

  // 2. Room shell: faded blue-grey plaster walls, low ceiling, baseboards
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallPBR.map,
    roughnessMap: wallPBR.roughnessMap,
    normalMap: wallPBR.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.88,
  });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.0), wallMat);
  backWall.position.set(0.1, 1.5, -3.0);
  backWall.receiveShadow = true;
  group.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.0), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-2.5, 1.5, 0.0);
  leftWall.receiveShadow = true;
  group.add(leftWall);

  // Right wall split around the doorway (door opening: z in [-0.25, 0.75], height 2.1)
  const doorZ = 0.25;
  const doorW = 1.0;
  const doorH = 2.1;
  const rightX = 2.7;
  const rwBack = new THREE.Mesh(new THREE.PlaneGeometry(3.5 - doorW * 0.5 + 0.0, 3.0), wallMat);
  rwBack.rotation.y = -Math.PI / 2;
  rwBack.position.set(rightX, 1.5, (doorZ - doorW * 0.5 - 3.5) * 0.5);
  rwBack.receiveShadow = true;
  group.add(rwBack);
  const rwFront = new THREE.Mesh(new THREE.PlaneGeometry(3.5 - doorW * 0.5, 3.0), wallMat);
  rwFront.rotation.y = -Math.PI / 2;
  rwFront.position.set(rightX, 1.5, (doorZ + doorW * 0.5 + 3.5) * 0.5);
  rwFront.receiveShadow = true;
  group.add(rwFront);
  const rwTop = new THREE.Mesh(new THREE.PlaneGeometry(doorW, 3.0 - doorH), wallMat);
  rwTop.rotation.y = -Math.PI / 2;
  rwTop.position.set(rightX, doorH + (3.0 - doorH) * 0.5, doorZ);
  group.add(rwTop);

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(7, 7),
    new THREE.MeshStandardMaterial({ color: "#44536a", roughness: 0.92 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0.1, 2.85, -0.2);
  group.add(ceiling);

  const trimMat = new THREE.MeshStandardMaterial({ color: "#6e5a46", roughness: 0.7 });
  const baseBack = new THREE.Mesh(new THREE.BoxGeometry(6, 0.12, 0.04), trimMat);
  baseBack.position.set(0.1, 0.06, -2.98);
  group.add(baseBack);
  const baseLeft = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 7), trimMat);
  baseLeft.position.set(-2.48, 0.06, 0);
  group.add(baseLeft);

  // Door frame trim + wooden door leaf (visible when closed)
  const frameMat = new THREE.MeshStandardMaterial({ color: "#4e3626", roughness: 0.62 });
  for (const dz of [doorZ - doorW * 0.5, doorZ + doorW * 0.5]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.1, doorH + 0.08, 0.08), frameMat);
    jamb.position.set(rightX - 0.02, (doorH + 0.08) * 0.5, dz);
    jamb.castShadow = true;
    group.add(jamb);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, doorW + 0.16), frameMat);
  lintel.position.set(rightX - 0.02, doorH + 0.03, doorZ);
  group.add(lintel);
  const doorLeaf = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, doorH, doorW - 0.04),
    new THREE.MeshStandardMaterial({
      map: bedWood.map,
      roughnessMap: bedWood.roughnessMap,
      normalMap: bedWood.normalMap,
      roughness: 0.6,
    })
  );
  doorLeaf.position.set(rightX + 0.01, doorH * 0.5, doorZ);
  doorLeaf.castShadow = true;
  doorLeaf.receiveShadow = true;
  group.add(doorLeaf);
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.035, 10, 8),
    new THREE.MeshStandardMaterial({ color: "#c9a657", metalness: 0.85, roughness: 0.3 })
  );
  knob.position.set(rightX - 0.03, 1.0, doorZ - 0.36);
  doorLeaf.add(knob);
  knob.position.set(-0.04, -0.05, -0.38);

  // 3. Bed against the back wall (headboard at z = -3): mattress top y = 0.54, front edge z = -1.2
  const bed = new THREE.Group();
  bed.position.set(-1.1, 0, -2.1);
  const woodMat = new THREE.MeshStandardMaterial({
    map: bedWood.map,
    roughnessMap: bedWood.roughnessMap,
    normalMap: bedWood.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.62,
  });
  const sheetMat = new THREE.MeshStandardMaterial({
    map: sheetPBR.map,
    roughnessMap: sheetPBR.roughnessMap,
    normalMap: sheetPBR.normalMap,
    roughness: 0.88,
  });
  const blanketMat = new THREE.MeshStandardMaterial({
    map: blanketPBR.map,
    roughnessMap: blanketPBR.roughnessMap,
    normalMap: blanketPBR.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughness: 0.9,
  });
  const frameBox = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.22, 1.9), woodMat);
  frameBox.position.set(0, 0.26, 0);
  frameBox.castShadow = true;
  frameBox.receiveShadow = true;
  bed.add(frameBox);
  for (const sx of [-0.78, 0.78]) {
    for (const sz of [-0.88, 0.88]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 0.1), woodMat);
      leg.position.set(sx, 0.15, sz);
      leg.castShadow = true;
      bed.add(leg);
    }
  }
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.0, 0.1), woodMat);
  headboard.position.set(0, 0.78, -0.92);
  headboard.castShadow = true;
  headboard.receiveShadow = true;
  bed.add(headboard);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.2, 1.82), sheetMat);
  mattress.position.set(0, 0.44, 0.0);
  mattress.castShadow = true;
  mattress.receiveShadow = true;
  bed.add(mattress);
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.09, 1.1), blanketMat);
  blanket.position.set(0.05, 0.56, 0.3);
  blanket.rotation.z = 0.03;
  blanket.castShadow = true;
  blanket.receiveShadow = true;
  bed.add(blanket);
  const pillowGeo = new THREE.SphereGeometry(0.4, 20, 14);
  pillowGeo.scale(1.1, 0.34, 0.66);
  const pillow = new THREE.Mesh(pillowGeo, sheetMat);
  pillow.position.set(0.0, 0.64, -0.58);
  pillow.rotation.x = 0.3;
  pillow.castShadow = true;
  pillow.receiveShadow = true;
  bed.add(pillow);

  // Warm pandesal roll resting on the pillow (toggled by tick)
  const pandesalGroup = new THREE.Group();
  const breadMat = new THREE.MeshStandardMaterial({
    color: "#d7a15a",
    roughness: 0.78,
    emissive: "#8a4a12",
    emissiveIntensity: 0.35,
  });
  const crustMat = new THREE.MeshStandardMaterial({ color: "#f0c98a", roughness: 0.85 });
  const bread = new THREE.Mesh(new THREE.SphereGeometry(0.085, 18, 12), breadMat);
  bread.scale.set(1.25, 0.72, 1.0);
  bread.castShadow = true;
  pandesalGroup.add(bread);
  const crumbTop = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), crustMat);
  crumbTop.scale.set(1.3, 0.45, 0.9);
  crumbTop.position.set(-0.01, 0.045, 0.0);
  pandesalGroup.add(crumbTop);
  const pandesalLight = new THREE.PointLight("#ffb466", 2.2, 1.6, 1.8);
  pandesalLight.position.set(0, 0.16, 0.05);
  pandesalGroup.add(pandesalLight);
  pandesalGroup.position.set(0.08, 0.8, -0.44);
  pandesalGroup.visible = false;
  bed.add(pandesalGroup);
  group.add(bed);

  // 4. Nightstand with glowing phone (alarm screen) + a glass of water
  const nightstand = new THREE.Group();
  nightstand.position.set(0.3, 0, -2.6);
  const nsBody = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.6, 0.46), woodMat);
  nsBody.position.y = 0.3;
  nsBody.castShadow = true;
  nsBody.receiveShadow = true;
  nightstand.add(nsBody);

  const phoneCanvas = document.createElement("canvas");
  phoneCanvas.width = 256;
  phoneCanvas.height = 512;
  const pctx = phoneCanvas.getContext("2d")!;
  const phoneTex = new THREE.CanvasTexture(phoneCanvas);
  phoneTex.colorSpace = THREE.SRGBColorSpace;
  disposables.push(phoneTex);
  let lastPhoneText = "";
  const drawPhone = (text: string) => {
    if (text === lastPhoneText) return;
    lastPhoneText = text;
    pctx.fillStyle = "#07090f";
    pctx.fillRect(0, 0, 256, 512);
    const g = pctx.createRadialGradient(128, 200, 10, 128, 200, 260);
    g.addColorStop(0, "#1a2a4a");
    g.addColorStop(1, "#07090f");
    pctx.fillStyle = g;
    pctx.fillRect(0, 0, 256, 512);
    pctx.textAlign = "center";
    pctx.fillStyle = "#f4f7ff";
    pctx.font = "700 92px 'Inter', 'Liberation Sans', 'DejaVu Sans', Arial, sans-serif";
    pctx.fillText(text, 128, 230);
    pctx.font = "500 24px 'Inter', 'Liberation Sans', 'DejaVu Sans', Arial, sans-serif";
    pctx.fillStyle = "#9fb0d0";
    pctx.fillText("Lunes • Alarm", 128, 272);
    pctx.fillStyle = "#ffb13d";
    pctx.beginPath();
    pctx.roundRect(48, 330, 160, 54, 27);
    pctx.fill();
    pctx.fillStyle = "#1a1206";
    pctx.font = "800 26px 'Inter', 'Liberation Sans', 'DejaVu Sans', Arial, sans-serif";
    pctx.fillText("SNOOZE", 128, 366);
    phoneTex.needsUpdate = true;
  };
  drawPhone("3:00");
  const phoneBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.012, 0.32),
    new THREE.MeshStandardMaterial({ color: "#101216", metalness: 0.5, roughness: 0.35 })
  );
  phoneBody.position.set(-0.08, 0.606, 0.02);
  phoneBody.rotation.y = 0.35;
  nightstand.add(phoneBody);
  const phoneScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.14, 0.3),
    new THREE.MeshBasicMaterial({ map: phoneTex, color: new THREE.Color(1.45, 1.45, 1.45) })
  );
  phoneScreen.rotation.x = -Math.PI / 2;
  phoneScreen.position.set(0, 0.0075, 0);
  phoneBody.add(phoneScreen);
  const phoneLight = new THREE.PointLight("#8fb4ff", 3.2, 2.6, 1.8);
  phoneLight.position.set(-0.08, 0.75, 0.02);
  nightstand.add(phoneLight);
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.042, 0.14, 14),
    new THREE.MeshPhysicalMaterial({ color: "#cfe6ff", transparent: true, opacity: 0.45, roughness: 0.1, clearcoat: 1 })
  );
  glass.position.set(0.15, 0.67, -0.08);
  nightstand.add(glass);
  group.add(nightstand);

  // 5. Old ceiling electric fan with a tied red plastic ribbon (rotation driven per frame)
  const fan = new THREE.Group();
  fan.position.set(0.1, 2.85, -1.2);
  const fanMetal = new THREE.MeshStandardMaterial({ color: "#b9b2a4", metalness: 0.6, roughness: 0.45 });
  const downrod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 10), fanMetal);
  downrod.position.y = -0.15;
  fan.add(downrod);
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.16, 20), fanMetal);
  motor.position.y = -0.36;
  motor.castShadow = true;
  fan.add(motor);
  const bladeHub = new THREE.Group();
  bladeHub.position.y = -0.4;
  const bladeMat = new THREE.MeshStandardMaterial({ color: "#8f8676", roughness: 0.6, metalness: 0.2 });
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.012, 0.13), bladeMat);
    blade.position.set(0.38, 0, 0);
    blade.rotation.x = 0.22;
    blade.castShadow = true;
    const arm = new THREE.Group();
    arm.rotation.y = (i / 3) * Math.PI * 2;
    arm.add(blade);
    bladeHub.add(arm);
  }
  // Red plastic ribbon tied to one blade tip
  const ribbonMat = new THREE.MeshStandardMaterial({ color: "#e0262a", roughness: 0.5, side: THREE.DoubleSide });
  const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.26), ribbonMat);
  ribbon.position.set(0.66, -0.12, 0.02);
  ribbon.rotation.z = -0.45;
  ribbon.castShadow = true;
  const ribbonKnot = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), ribbonMat);
  ribbonKnot.position.set(0.66, 0, 0.0);
  (bladeHub.children[0] as THREE.Group).add(ribbon, ribbonKnot);
  fan.add(bladeHub);
  group.add(fan);

  // 6. Sampayan window on the back wall: streetlight-orange glass canvas with hanging-laundry silhouettes,
  //    animated rain streaks and a receding red jeepney taillight.
  const winCanvas = document.createElement("canvas");
  winCanvas.width = 512;
  winCanvas.height = 560;
  const wctx = winCanvas.getContext("2d")!;
  const winTex = new THREE.CanvasTexture(winCanvas);
  winTex.colorSpace = THREE.SRGBColorSpace;
  disposables.push(winTex);
  let lastWinKey = "";
  const drawWindow = (rain: number, tailT: number) => {
    const key = `${rain.toFixed(2)}|${tailT.toFixed(3)}`;
    if (key === lastWinKey) return;
    lastWinKey = key;
    const W = 512;
    const H = 560;
    // Night sky + sodium streetlight glow from the upper-left
    const bg = wctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#1a1a2e");
    bg.addColorStop(0.55, "#2a2230");
    bg.addColorStop(1, "#3a2a22");
    wctx.fillStyle = bg;
    wctx.fillRect(0, 0, W, H);
    const glow = wctx.createRadialGradient(70, 60, 10, 70, 60, 420);
    glow.addColorStop(0, "rgba(255, 170, 70, 0.95)");
    glow.addColorStop(0.3, "rgba(255, 140, 50, 0.45)");
    glow.addColorStop(1, "rgba(255, 120, 40, 0)");
    wctx.fillStyle = glow;
    wctx.fillRect(0, 0, W, H);
    // Streetlight head
    wctx.fillStyle = "#fff0c0";
    wctx.beginPath();
    wctx.ellipse(70, 60, 26, 14, 0, 0, Math.PI * 2);
    wctx.fill();
    wctx.fillStyle = "#15120f";
    wctx.fillRect(66, 70, 8, 420);
    // Distant rooftops silhouettes
    wctx.fillStyle = "#15121a";
    for (let i = 0; i < 8; i++) {
      const bx = i * 70 - 20;
      const bh = 60 + ((i * 37) % 90);
      wctx.fillRect(bx, H - 190 - bh, 72, bh + 200);
    }
    // Sampayan: sagging clothesline with laundry silhouettes
    wctx.strokeStyle = "#0e0c10";
    wctx.lineWidth = 3;
    wctx.beginPath();
    wctx.moveTo(0, 210);
    wctx.quadraticCurveTo(256, 262, 512, 214);
    wctx.stroke();
    wctx.fillStyle = "#100d12";
    const items: Array<[number, number, number]> = [
      [60, 70, 120],
      [150, 56, 90],
      [235, 74, 128],
      [330, 48, 84],
      [410, 66, 118],
    ];
    for (const [x, w, h] of items) {
      const y = 228 + ((x / 512) * (1 - x / 512)) * 52;
      wctx.beginPath();
      wctx.moveTo(x - w * 0.5, y);
      wctx.lineTo(x + w * 0.5, y);
      wctx.lineTo(x + w * 0.42, y + h);
      wctx.lineTo(x - w * 0.42, y + h);
      wctx.closePath();
      wctx.fill();
      wctx.fillRect(x - 4, y - 10, 8, 14); // clothespin
    }
    // Receding red jeepney taillight on the wet street below
    if (tailT >= 0) {
      const tx = 180 + tailT * 250;
      const ty = 470 - tailT * 60;
      const r = 26 - tailT * 18;
      const tg = wctx.createRadialGradient(tx, ty, 1, tx, ty, r * 3.2);
      tg.addColorStop(0, "rgba(255, 70, 60, 1)");
      tg.addColorStop(0.3, "rgba(255, 40, 40, 0.55)");
      tg.addColorStop(1, "rgba(255, 30, 30, 0)");
      wctx.fillStyle = tg;
      wctx.fillRect(tx - r * 3.2, ty - r * 3.2, r * 6.4, r * 6.4);
      wctx.fillStyle = "#ff5a52";
      wctx.beginPath();
      wctx.ellipse(tx, ty, r, r * 0.6, 0, 0, Math.PI * 2);
      wctx.fill();
      // wet-asphalt reflection streak
      const rg = wctx.createLinearGradient(0, ty, 0, ty + 90);
      rg.addColorStop(0, "rgba(255, 60, 50, 0.5)");
      rg.addColorStop(1, "rgba(255, 60, 50, 0)");
      wctx.fillStyle = rg;
      wctx.fillRect(tx - r * 0.8, ty, r * 1.6, 90);
    }
    // Rain streaks on the glass
    if (rain > 0.01) {
      wctx.strokeStyle = `rgba(210, 225, 255, ${0.28 * rain})`;
      wctx.lineWidth = 2;
      let s = 17;
      for (let i = 0; i < 90 * rain; i++) {
        s = (s * 9301 + 49297) % 233280;
        const x = (s / 233280) * W;
        s = (s * 9301 + 49297) % 233280;
        const y = (s / 233280) * H;
        wctx.beginPath();
        wctx.moveTo(x, y);
        wctx.lineTo(x - 5, y + 26 + (s % 30));
        wctx.stroke();
      }
      wctx.fillStyle = `rgba(190, 210, 255, ${0.16 * rain})`;
      for (let i = 0; i < 40 * rain; i++) {
        s = (s * 9301 + 49297) % 233280;
        const x = (s / 233280) * W;
        s = (s * 9301 + 49297) % 233280;
        const y = (s / 233280) * H;
        wctx.beginPath();
        wctx.arc(x, y, 2.5 + (s % 3), 0, Math.PI * 2);
        wctx.fill();
      }
    }
    winTex.needsUpdate = true;
  };
  drawWindow(0, -1);

  const winGroup = new THREE.Group();
  winGroup.position.set(1.45, 1.72, -2.98);
  const winPane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 1.2),
    new THREE.MeshBasicMaterial({ map: winTex, color: new THREE.Color(1.25, 1.2, 1.15) })
  );
  winGroup.add(winPane);
  const muntinMat = new THREE.MeshStandardMaterial({ color: "#3a2f26", roughness: 0.6 });
  const barV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.24, 0.06), muntinMat);
  barV.position.z = 0.03;
  winGroup.add(barV);
  const barH = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.05, 0.06), muntinMat);
  barH.position.set(0, 0.12, 0.03);
  winGroup.add(barH);
  for (const [bx, by, bw, bh] of [
    [0, 0.63, 1.24, 0.08],
    [0, -0.63, 1.24, 0.08],
    [-0.59, 0, 0.08, 1.3],
    [0.59, 0, 0.08, 1.3],
  ]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.1), muntinMat);
    f.position.set(bx, by, 0.04);
    f.castShadow = true;
    winGroup.add(f);
  }
  // Thin curtain pulled to the side
  const curtain = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 1.42, 0.06),
    new THREE.MeshStandardMaterial({ color: "#c9b58a", roughness: 0.92 })
  );
  curtain.position.set(-0.68, 0.02, 0.1);
  curtain.castShadow = true;
  winGroup.add(curtain);
  group.add(winGroup);

  // Warm streetlight splash from the window onto the floor (muntin-striped)
  const patchCanvas = document.createElement("canvas");
  patchCanvas.width = 256;
  patchCanvas.height = 256;
  const pc = patchCanvas.getContext("2d")!;
  const pg = pc.createRadialGradient(128, 128, 10, 128, 128, 126);
  pg.addColorStop(0, "rgba(255, 170, 90, 0.5)");
  pg.addColorStop(0.6, "rgba(255, 150, 70, 0.2)");
  pg.addColorStop(1, "rgba(255, 150, 70, 0)");
  pc.fillStyle = pg;
  pc.fillRect(0, 0, 256, 256);
  pc.fillStyle = "rgba(0,0,0,0.5)";
  pc.fillRect(122, 0, 12, 256);
  pc.fillRect(0, 122, 256, 12);
  const patchTex = new THREE.CanvasTexture(patchCanvas);
  patchTex.colorSpace = THREE.SRGBColorSpace;
  disposables.push(patchTex);
  const floorPatch = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 1.5),
    new THREE.MeshBasicMaterial({ map: patchTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  floorPatch.rotation.x = -Math.PI / 2;
  floorPatch.rotation.z = 0.25;
  floorPatch.position.set(1.0, 0.02, -1.5);
  group.add(floorPatch);

  // Framed family photo + wall calendar + a small altar shelf (lived-in Manila apartment details)
  const photoFrame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.03), frameMat);
  photoFrame.position.set(-0.4, 2.0, -2.98);
  group.add(photoFrame);
  const photo = new THREE.Mesh(
    new THREE.PlaneGeometry(0.34, 0.44),
    new THREE.MeshStandardMaterial({ color: "#a98d6b", roughness: 0.8 })
  );
  photo.position.set(-0.4, 2.0, -2.96);
  group.add(photo);
  const calendar = new THREE.Mesh(
    new THREE.PlaneGeometry(0.3, 0.42),
    new THREE.MeshStandardMaterial({ color: "#e8e2d0", roughness: 0.9 })
  );
  calendar.position.set(-2.48, 1.7, 0.9);
  calendar.rotation.y = Math.PI / 2;
  group.add(calendar);
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.2), woodMat);
  shelf.position.set(-2.38, 1.3, -1.6);
  shelf.castShadow = true;
  group.add(shelf);
  const candle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 0.1, 10),
    new THREE.MeshStandardMaterial({ color: "#f3e6c8", emissive: "#ff9a3c", emissiveIntensity: 1.6 })
  );
  candle.position.set(-2.38, 1.37, -1.6);
  group.add(candle);
  const candleLight = new THREE.PointLight("#ffa04a", 1.4, 2.2, 1.8);
  candleLight.position.set(-2.3, 1.45, -1.6);
  group.add(candleLight);

  // 7. Fog-soaked street beyond the doorway: wet asphalt, sodium lamp posts, parked neon jeepney, fog sheets
  const street = new THREE.Group();
  street.name = "street_beyond_door";
  const asphalt = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 26),
    new THREE.MeshStandardMaterial({ color: "#1b1c20", roughness: 0.3, metalness: 0.15 })
  );
  asphalt.rotation.x = -Math.PI / 2;
  asphalt.position.set(10, -0.01, 0.3);
  asphalt.receiveShadow = true;
  street.add(asphalt);
  const curb = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 14), new THREE.MeshStandardMaterial({ color: "#5a5852", roughness: 0.9 }));
  curb.position.set(3.1, 0.06, 0.3);
  street.add(curb);
  const lampMetal = new THREE.MeshStandardMaterial({ color: "#2a2d33", metalness: 0.7, roughness: 0.5 });
  const lampHeadMat = new THREE.MeshStandardMaterial({ color: "#fff2cc", emissive: "#ffb44a", emissiveIntensity: 4.2 });
  for (const [lx, lz] of [
    [4.4, -2.6],
    [8.6, 3.4],
    [12.5, -1.2],
  ]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 10), lampMetal);
    post.position.set(lx, 2.1, lz);
    post.castShadow = true;
    street.add(post);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.06, 0.06), lampMetal);
    arm.position.set(lx - 0.35, 4.15, lz);
    street.add(arm);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.18), lampHeadMat);
    head.position.set(lx - 0.72, 4.1, lz);
    street.add(head);
    const pl = new THREE.PointLight("#ffa848", 26, 13, 1.5);
    pl.position.set(lx - 0.72, 3.9, lz);
    street.add(pl);
  }
  const jeep = buildJeepney({ signText: "PAGBALIK", neonHex: "#ff4fa0" });
  disposables.push(jeep);
  jeep.group.position.set(6.6, 0, 0.6);
  jeep.group.rotation.y = Math.PI / 2 + 0.42;
  street.add(jeep.group);
  for (const [fx, fo, fs] of [
    [3.6, 0.3, 1.0],
    [5.2, 0.26, 1.3],
    [7.6, 0.24, 1.6],
    [10.2, 0.2, 2.0],
  ]) {
    const fm = makeFogSheetMaterial("#c07a3a", fo);
    disposables.push(fm);
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(9 * fs, 4.2 * fs), fm);
    sheet.rotation.y = -Math.PI / 2;
    sheet.position.set(fx, 1.6, 0.4);
    sheet.renderOrder = 6;
    street.add(sheet);
  }
  const streetHemi = new THREE.HemisphereLight("#6a4a3a", "#141216", 0.5);
  street.add(streetHemi);
  group.add(street);

  // 8. Lighting: orange streetlight key slicing through the window (long 3D character shadows) + cold blue night fill
  const keyLightPos = new THREE.Vector3(2.6, 3.4, -5.6);
  const streetKey = new THREE.DirectionalLight("#ffb060", 2.6);
  streetKey.position.copy(keyLightPos);
  streetKey.target.position.set(-0.4, 0.5, 0.2);
  streetKey.castShadow = true;
  streetKey.shadow.mapSize.set(2048, 2048);
  streetKey.shadow.camera.near = 0.5;
  streetKey.shadow.camera.far = 16;
  streetKey.shadow.camera.left = -4.5;
  streetKey.shadow.camera.right = 4.5;
  streetKey.shadow.camera.top = 4.5;
  streetKey.shadow.camera.bottom = -4.5;
  streetKey.shadow.bias = -0.0004;
  streetKey.shadow.normalBias = 0.02;
  streetKey.shadow.radius = 2.6;
  group.add(streetKey);
  group.add(streetKey.target);

  const nightHemi = new THREE.HemisphereLight("#3a5a8c", "#2a2634", 1.35);
  group.add(nightHemi);
  // Streetlight bounce off the floor splash lights the low ceiling + fan from below (the "kisame" POV shot)
  const ceilBounce = new THREE.PointLight("#ffb070", 11, 6.5, 1.5);
  ceilBounce.position.set(0.9, 1.3, -1.3);
  group.add(ceilBounce);
  const blueFill = new THREE.PointLight("#2f56a8", 9, 9, 1.5);
  blueFill.position.set(-1.2, 2.5, 0.8);
  group.add(blueFill);
  const doorSpill = new THREE.PointLight("#ff9a44", 10, 7, 1.6);
  doorSpill.position.set(2.9, 1.3, 0.3);
  group.add(doorSpill);

  const tick = (state: RoomTickState) => {
    bladeHub.rotation.y = state.fanAngle;
    drawPhone(state.phoneTime);
    drawWindow(state.rain, state.taillightT);
    doorLeaf.visible = !state.doorOpen;
    street.visible = state.doorOpen;
    doorSpill.visible = state.doorOpen;
    pandesalGroup.visible = state.pandesal;
    const flick = Math.max(0.15, Math.min(1, state.neonFlicker));
    jeep.signMat.color.setScalar(0.6 + 1.9 * flick);
  };
  tick({ fanAngle: 0, phoneTime: "3:00", rain: 0, taillightT: -1, doorOpen: false, pandesal: false, neonFlicker: 1 });

  return {
    group,
    keyLightPos,
    tick,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
