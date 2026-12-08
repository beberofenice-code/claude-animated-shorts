// Detailed 3D Filipino Karinderya Interior (ZERO environment outlines, 100% PBR).
// Features: glazed checker tile floor, mint-painted walls with dark wainscot, humming fluorescent tubes +
// a bare hanging bulb over the table (HDR bloom), wooden counter with a glass "bandehado" display case
// full of stainless food trays, rice cooker, plastic-strip kitchen doorway with warm light behind,
// red monobloc stools around a checkered-cloth table carrying a steaming plate of rice & ulam, cutlery
// and a tall glass of cold orange juice, a glowing softdrink fridge, menu chalkboard, calendar, wall
// clock, hanging chichirya snack packs and a slowly spinning stand fan.
import * as THREE from "three";
import {
  createPaintedWallPBR,
  createSignTexture,
  createTileFloorPBR,
  createWoodPlankPBR,
} from "../pbrTextures";
import { BuiltEnvironment } from "./GarageEnv";

/** Red monobloc stool seat height so seated characters perch with Z-folded knees. */
export const KARINDERYA_STOOL_SEAT_Y = 0.45;
/** Table top height. */
export const KARINDERYA_TABLE_TOP_Y = 0.74;
/** Main table center (x, z) and the stool Ran sits on. */
export const KARINDERYA_TABLE_CENTER: [number, number] = [-0.3, 0.75];
export const KARINDERYA_RAN_STOOL: [number, number] = [-0.35, 0.15];
/** Kitchen doorway on the back wall (the owner emerges from here). */
export const KARINDERYA_KITCHEN_DOOR: [number, number] = [1.9, -2.6];

export interface KarinderyaEnvironment extends BuiltEnvironment {
  /** Advance time-driven bits (steam wisps, fan blades). */
  tick: (timeS: number) => void;
}

function createSteamMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color("#fff6ea") },
      uOpacity: { value: 0.5 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float y = fract(vUv.y - uTime * 0.22);
        float sway = sin(vUv.y * 9.0 + uTime * 2.1) * 0.08 * vUv.y;
        float x = vUv.x - 0.5 + sway;
        float core = exp(-x * x * (26.0 + 60.0 * vUv.y));
        float wisp = 0.55 + 0.45 * sin(vUv.y * 22.0 - uTime * 3.0 + vUv.x * 6.0);
        float fade = smoothstep(0.0, 0.1, vUv.y) * (1.0 - smoothstep(0.45, 1.0, vUv.y));
        float a = core * wisp * fade * uOpacity * (0.6 + 0.4 * y);
        gl_FragColor = vec4(uColor * a, a);
      }
    `,
  });
}

export function buildKarinderyaEnvironment(): KarinderyaEnvironment {
  const group = new THREE.Group();
  group.name = "env_karinderya";
  const disposables: Array<{ dispose: () => void }> = [];
  const pushPBR = (s: { map: THREE.Texture; roughnessMap: THREE.Texture; normalMap: THREE.Texture }) =>
    disposables.push(s.map, s.roughnessMap, s.normalMap);

  const tile = createTileFloorPBR("#ebe4d1", "#cfe2d4", "#8d8a7e", 4, 6, 6);
  const wall = createPaintedWallPBR("#9ccdb6", 3, 2);
  const wood = createWoodPlankPBR("#7a5236", "#3f2615", 2, 2);
  const cloth = createTileFloorPBR("#f3ede0", "#c73b36", "#ebe4d6", 8, 3, 1.6);
  [tile, wall, wood, cloth].forEach(pushPBR);

  const mkStd = (
    pbr: { map: THREE.Texture; roughnessMap: THREE.Texture; normalMap: THREE.Texture },
    extra: Partial<THREE.MeshStandardMaterialParameters> = {},
    normal = 0.7
  ) =>
    new THREE.MeshStandardMaterial({
      map: pbr.map,
      roughnessMap: pbr.roughnessMap,
      normalMap: pbr.normalMap,
      normalScale: new THREE.Vector2(normal, normal),
      roughness: 0.8,
      ...extra,
    });

  const [tx, tz] = KARINDERYA_TABLE_CENTER;

  // 1. Glazed checker tile floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), mkStd(tile, { roughness: 0.35 }, 0.6));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // 2. Mint walls + dark green wainscot + cream ceiling
  const wallMat = mkStd(wall, { roughness: 0.88 }, 0.45);
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 3.2), wallMat);
  backWall.position.set(0, 1.6, -3.0);
  backWall.receiveShadow = true;
  group.add(backWall);
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 3.2), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-3.0, 1.6, 1.0);
  leftWall.receiveShadow = true;
  group.add(leftWall);
  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 3.2), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(3.2, 1.6, 1.0);
  rightWall.receiveShadow = true;
  group.add(rightWall);

  const wainscotMat = new THREE.MeshStandardMaterial({ color: "#3b7a5f", roughness: 0.6 });
  const wBack = new THREE.Mesh(new THREE.BoxGeometry(12, 1.0, 0.03), wainscotMat);
  wBack.position.set(0, 0.5, -2.985);
  wBack.receiveShadow = true;
  group.add(wBack);
  const wLeft = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.0, 12), wainscotMat);
  wLeft.position.set(-2.985, 0.5, 1.0);
  group.add(wLeft);
  const wRight = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.0, 12), wainscotMat);
  wRight.position.set(3.185, 0.5, 1.0);
  group.add(wRight);

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 12),
    new THREE.MeshStandardMaterial({ color: "#efe8d6", roughness: 0.92 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 3.0, 1.0);
  group.add(ceiling);

  // 3. Fluorescent tubes (HDR bloom) + hanging bare bulb over the table
  const tubeMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    emissive: "#eef8ff",
    emissiveIntensity: 3.4,
    roughness: 0.3,
  });
  const fixtureMat = new THREE.MeshStandardMaterial({ color: "#f4f4f0", roughness: 0.5, metalness: 0.2 });
  for (const [fx, fz] of [
    [-0.2, 0.4],
    [-0.2, -1.8],
  ]) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.07, 0.2), fixtureMat);
    housing.position.set(fx, 2.955, fz);
    group.add(housing);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.28, 12), tubeMat);
    tube.rotation.z = Math.PI / 2;
    tube.position.set(fx, 2.905, fz);
    group.add(tube);
  }
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, 0.9, 6),
    new THREE.MeshStandardMaterial({ color: "#1a1a1a", roughness: 0.9 })
  );
  cord.position.set(tx, 2.55, tz);
  group.add(cord);
  const socket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.035, 0.07, 10),
    new THREE.MeshStandardMaterial({ color: "#2c2c2c", roughness: 0.6 })
  );
  socket.position.set(tx, 2.09, tz);
  group.add(socket);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.058, 16, 12),
    new THREE.MeshStandardMaterial({ color: "#fff3d6", emissive: "#ffcf7c", emissiveIntensity: 5.0, roughness: 0.3 })
  );
  bulb.position.set(tx, 2.0, tz);
  group.add(bulb);

  // 4. Wooden counter + glass bandehado display case + rice cooker
  const woodMat = mkStd(wood, { roughness: 0.62 }, 0.8);
  const counter = new THREE.Group();
  counter.position.set(-0.7, 0, -2.3);
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.9, 0.7), woodMat);
  base.position.y = 0.45;
  base.castShadow = true;
  base.receiveShadow = true;
  counter.add(base);
  const top = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 0.04, 0.78),
    new THREE.MeshStandardMaterial({ color: "#ece3d0", roughness: 0.35 })
  );
  top.position.y = 0.92;
  top.castShadow = true;
  top.receiveShadow = true;
  counter.add(top);

  const alu = new THREE.MeshStandardMaterial({ color: "#c9d0d6", roughness: 0.3, metalness: 0.85 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: "#dcf2ff",
    roughness: 0.04,
    metalness: 0.05,
    transparent: true,
    opacity: 0.26,
    clearcoat: 1.0,
    envMapIntensity: 1.5,
    side: THREE.DoubleSide,
  });
  const caseW = 2.1;
  const caseH = 0.55;
  const caseD = 0.5;
  const caseY = 0.94;
  const frameT = 0.025;
  for (const [cx, cy, cz, sx, sy, sz] of [
    [0, caseY + caseH, 0, caseW, frameT, caseD], // top rail
    [-caseW / 2, caseY + caseH / 2, caseD / 2, frameT, caseH, frameT],
    [caseW / 2, caseY + caseH / 2, caseD / 2, frameT, caseH, frameT],
    [-caseW / 2, caseY + caseH / 2, -caseD / 2, frameT, caseH, frameT],
    [caseW / 2, caseY + caseH / 2, -caseD / 2, frameT, caseH, frameT],
  ]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), alu);
    f.position.set(-0.3 + cx, cy, cz);
    counter.add(f);
  }
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(caseW, caseH), glass);
  frontGlass.position.set(-0.3, caseY + caseH / 2, caseD / 2);
  counter.add(frontGlass);
  const topGlass = new THREE.Mesh(new THREE.PlaneGeometry(caseW, caseD), glass);
  topGlass.rotation.x = -Math.PI / 2;
  topGlass.position.set(-0.3, caseY + caseH - 0.01, 0);
  counter.add(topGlass);
  for (const sx of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.PlaneGeometry(caseD, caseH), glass);
    side.rotation.y = Math.PI / 2;
    side.position.set(-0.3 + (sx * caseW) / 2, caseY + caseH / 2, 0);
    counter.add(side);
  }
  const trayMat = new THREE.MeshStandardMaterial({ color: "#cfd6da", roughness: 0.22, metalness: 0.9 });
  const foods = ["#6e3718", "#c8702a", "#d7b25a", "#5d7f3a", "#c0392b"];
  for (let i = 0; i < 5; i++) {
    const trayX = -0.3 - caseW / 2 + 0.25 + i * 0.4;
    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.3), trayMat);
    tray.position.set(trayX, caseY + 0.035, 0.02);
    counter.add(tray);
    const food = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 14, 10),
      new THREE.MeshPhysicalMaterial({ color: foods[i], roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.3 })
    );
    food.scale.set(1.0, 0.45, 0.85);
    food.position.set(trayX, caseY + 0.09, 0.02);
    counter.add(food);
  }
  // Rice cooker
  const cooker = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.2, 0.3, 20), alu);
  cooker.position.set(1.0, 0.92 + 0.15, 0);
  cooker.castShadow = true;
  counter.add(cooker);
  const lid = new THREE.Mesh(new THREE.SphereGeometry(0.21, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), alu);
  lid.position.set(1.0, 0.92 + 0.3, 0);
  counter.add(lid);
  const cookerLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.014, 8, 6),
    new THREE.MeshStandardMaterial({ color: "#ff5533", emissive: "#ff3311", emissiveIntensity: 3 })
  );
  cookerLight.position.set(1.0, 1.02, 0.2);
  counter.add(cookerLight);
  group.add(counter);

  // 5. Kitchen doorway with plastic strip curtain & warm light behind
  const [kx, kz] = KARINDERYA_KITCHEN_DOOR;
  const doorway = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 2.15, 0.1),
    new THREE.MeshStandardMaterial({ color: "#2a1d16", roughness: 0.9 })
  );
  doorway.position.set(kx, 1.075, -2.98);
  group.add(doorway);
  const kitchenGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 2.05),
    new THREE.MeshStandardMaterial({ color: "#ffd9a8", emissive: "#ffbf78", emissiveIntensity: 1.3, roughness: 0.5 })
  );
  kitchenGlow.position.set(kx, 1.05, -2.96);
  group.add(kitchenGlow);
  const stripMat = new THREE.MeshPhysicalMaterial({
    color: "#e4ecef",
    roughness: 0.25,
    transparent: true,
    opacity: 0.62,
    clearcoat: 0.6,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 8; i++) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 2.05), stripMat);
    strip.position.set(kx - 0.44 + i * 0.125, 1.05, -2.9 + (i % 2) * 0.01);
    strip.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.08;
    group.add(strip);
  }
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.08, 0.12), woodMat);
  doorFrame.position.set(kx, 2.14, -2.94);
  group.add(doorFrame);

  // 6. Main table with checkered cloth, steel legs, condiments; plus a background table
  const buildTable = (cx: number, cz: number, w: number, d: number) => {
    const t = new THREE.Group();
    t.position.set(cx, 0, cz);
    const topMesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), mkStd(cloth, { roughness: 0.55 }, 0.3));
    topMesh.position.y = KARINDERYA_TABLE_TOP_Y - 0.025;
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    t.add(topMesh);
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.06, d - 0.1), alu);
    skirt.position.y = KARINDERYA_TABLE_TOP_Y - 0.08;
    t.add(skirt);
    for (const lx of [-1, 1]) {
      for (const lz of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, KARINDERYA_TABLE_TOP_Y - 0.05, 10), alu);
        leg.position.set((lx * (w - 0.16)) / 2, (KARINDERYA_TABLE_TOP_Y - 0.05) / 2, (lz * (d - 0.16)) / 2);
        leg.castShadow = true;
        t.add(leg);
      }
    }
    // Condiment caddy: soy sauce, vinegar, toothpick cup, tissue
    const caddy = new THREE.Group();
    caddy.position.set(w / 2 - 0.22, KARINDERYA_TABLE_TOP_Y, -d / 2 + 0.16);
    const soy = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.028, 0.16, 12),
      new THREE.MeshPhysicalMaterial({ color: "#3a1a0a", roughness: 0.1, clearcoat: 1.0 })
    );
    soy.position.set(-0.04, 0.08, 0);
    caddy.add(soy);
    const vinegar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.028, 0.16, 12),
      new THREE.MeshPhysicalMaterial({ color: "#e7f2ee", roughness: 0.08, transparent: true, opacity: 0.6, clearcoat: 1.0 })
    );
    vinegar.position.set(0.04, 0.08, 0);
    caddy.add(vinegar);
    for (const b of [soy, vinegar]) {
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.014, 0.03, 10),
        new THREE.MeshStandardMaterial({ color: "#c93a2a", roughness: 0.5 })
      );
      cap.position.set(b.position.x, 0.175, 0);
      caddy.add(cap);
    }
    const tissue = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.09, 0.06),
      new THREE.MeshStandardMaterial({ color: "#f7f3ea", roughness: 0.9 })
    );
    tissue.position.set(0.0, 0.045, 0.09);
    caddy.add(tissue);
    t.add(caddy);
    group.add(t);
  };
  buildTable(tx, tz, 1.5, 0.75);
  buildTable(1.75, -1.0, 1.2, 0.7);

  // Red monobloc stools
  const stoolMat = new THREE.MeshPhysicalMaterial({ color: "#c2392b", roughness: 0.36, clearcoat: 0.45 });
  const buildStool = (sx: number, sz: number) => {
    const s = new THREE.Group();
    s.position.set(sx, 0, sz);
    const seatMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.165, 0.035, 20), stoolMat);
    seatMesh.position.y = KARINDERYA_STOOL_SEAT_Y - 0.0175;
    seatMesh.castShadow = true;
    seatMesh.receiveShadow = true;
    s.add(seatMesh);
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, KARINDERYA_STOOL_SEAT_Y - 0.03, 10), stoolMat);
      leg.position.set(Math.cos(ang) * 0.13, (KARINDERYA_STOOL_SEAT_Y - 0.03) / 2, Math.sin(ang) * 0.13);
      leg.rotation.z = -Math.cos(ang) * 0.12;
      leg.rotation.x = Math.sin(ang) * 0.12;
      leg.castShadow = true;
      s.add(leg);
    }
    group.add(s);
  };
  buildStool(KARINDERYA_RAN_STOOL[0], KARINDERYA_RAN_STOOL[1]);
  buildStool(0.3, 0.15);
  buildStool(-1.0, 0.18);
  buildStool(1.75, -1.6);
  buildStool(2.4, -1.0);

  // 7. Plate of steaming rice & ulam, spoon & fork, tall glass of cold juice
  const plateX = tx - 0.12;
  const plateZ = tz - 0.1;
  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.155, 0.12, 0.016, 28),
    new THREE.MeshPhysicalMaterial({ color: "#f7f7f3", roughness: 0.2, clearcoat: 0.7 })
  );
  plate.position.set(plateX, KARINDERYA_TABLE_TOP_Y + 0.008, plateZ);
  plate.castShadow = true;
  plate.receiveShadow = true;
  group.add(plate);
  const rice = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 18, 12),
    new THREE.MeshStandardMaterial({ color: "#fbf8ef", roughness: 0.85 })
  );
  rice.scale.set(1.0, 0.55, 1.0);
  rice.position.set(plateX - 0.045, KARINDERYA_TABLE_TOP_Y + 0.02, plateZ);
  rice.castShadow = true;
  group.add(rice);
  const sauce = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, 0.006, 20),
    new THREE.MeshPhysicalMaterial({ color: "#4a2310", roughness: 0.12, clearcoat: 1.0 })
  );
  sauce.position.set(plateX + 0.07, KARINDERYA_TABLE_TOP_Y + 0.018, plateZ + 0.01);
  group.add(sauce);
  const ulamMat = new THREE.MeshPhysicalMaterial({ color: "#6a3517", roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.25 });
  for (const [ux, uz, r] of [
    [0.055, -0.02, 0.034],
    [0.09, 0.03, 0.03],
    [0.045, 0.045, 0.027],
  ]) {
    const u = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), ulamMat);
    u.scale.set(1.1, 0.75, 1.0);
    u.position.set(plateX + ux, KARINDERYA_TABLE_TOP_Y + 0.02 + r * 0.7, plateZ + uz);
    u.castShadow = true;
    group.add(u);
  }
  const steelMat = new THREE.MeshStandardMaterial({ color: "#dfe4e8", roughness: 0.18, metalness: 0.95 });
  const spoon = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.005, 0.03), steelMat);
  spoon.position.set(plateX - 0.23, KARINDERYA_TABLE_TOP_Y + 0.004, plateZ + 0.02);
  spoon.rotation.y = 0.35;
  group.add(spoon);
  const spoonBowl = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), steelMat);
  spoonBowl.scale.set(1.0, 0.35, 1.2);
  spoonBowl.position.set(plateX - 0.23 - 0.08 * Math.cos(0.35), KARINDERYA_TABLE_TOP_Y + 0.006, plateZ + 0.02 + 0.08 * Math.sin(0.35));
  group.add(spoonBowl);
  const fork = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.005, 0.022), steelMat);
  fork.position.set(plateX - 0.26, KARINDERYA_TABLE_TOP_Y + 0.004, plateZ + 0.08);
  fork.rotation.y = 0.3;
  group.add(fork);

  const glassX = tx + 0.24;
  const glassZ = tz - 0.05;
  const juiceGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.036, 0.17, 20, 1, true),
    new THREE.MeshPhysicalMaterial({
      color: "#ffffff",
      roughness: 0.03,
      metalness: 0.0,
      transparent: true,
      opacity: 0.32,
      clearcoat: 1.0,
      side: THREE.DoubleSide,
    })
  );
  juiceGlass.position.set(glassX, KARINDERYA_TABLE_TOP_Y + 0.085, glassZ);
  group.add(juiceGlass);
  const juice = new THREE.Mesh(
    new THREE.CylinderGeometry(0.037, 0.032, 0.13, 20),
    new THREE.MeshPhysicalMaterial({
      color: "#ff8a2a",
      emissive: "#ff6a12",
      emissiveIntensity: 0.22,
      roughness: 0.15,
      clearcoat: 0.6,
    })
  );
  juice.position.set(glassX, KARINDERYA_TABLE_TOP_Y + 0.066, glassZ);
  juice.castShadow = true;
  group.add(juice);
  const iceMat = new THREE.MeshPhysicalMaterial({ color: "#eaf7ff", roughness: 0.1, transparent: true, opacity: 0.75, clearcoat: 1.0 });
  for (const [ix, iy, iz] of [
    [-0.012, 0.12, 0.008],
    [0.014, 0.125, -0.006],
  ]) {
    const ice = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 0.022), iceMat);
    ice.position.set(glassX + ix, KARINDERYA_TABLE_TOP_Y + iy, glassZ + iz);
    ice.rotation.set(ix * 20, iy * 7, iz * 30);
    group.add(ice);
  }
  const straw = new THREE.Mesh(
    new THREE.CylinderGeometry(0.004, 0.004, 0.24, 8),
    new THREE.MeshStandardMaterial({ color: "#e8e8e8", roughness: 0.4 })
  );
  straw.position.set(glassX + 0.015, KARINDERYA_TABLE_TOP_Y + 0.15, glassZ);
  straw.rotation.z = -0.22;
  group.add(straw);

  // Steam wisps rising from the hot plate (animated via tick)
  const steamMat = createSteamMaterial();
  disposables.push(steamMat);
  const steamPlanes: THREE.Mesh[] = [];
  for (const [sx, sz, rotY, h] of [
    [-0.03, 0.0, 0.0, 0.46],
    [0.04, 0.02, 0.9, 0.4],
    [-0.05, -0.03, -0.8, 0.36],
  ]) {
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(0.22, h), steamMat);
    sp.position.set(plateX + sx, KARINDERYA_TABLE_TOP_Y + 0.05 + h / 2, plateZ + sz);
    sp.rotation.y = rotY;
    sp.renderOrder = 6;
    group.add(sp);
    steamPlanes.push(sp);
  }

  // 8. Softdrink fridge, menu board, calendar, wall clock, hanging snack packs, stand fan
  const fridge = new THREE.Group();
  fridge.position.set(-2.55, 0, -2.3);
  const fridgeBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 1.85, 0.7),
    new THREE.MeshPhysicalMaterial({ color: "#c8352a", roughness: 0.3, clearcoat: 0.5 })
  );
  fridgeBody.position.y = 0.925;
  fridgeBody.castShadow = true;
  fridgeBody.receiveShadow = true;
  fridge.add(fridgeBody);
  const fridgeGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 1.4),
    new THREE.MeshStandardMaterial({ color: "#eaf7ff", emissive: "#cfeeff", emissiveIntensity: 1.35, roughness: 0.2 })
  );
  fridgeGlow.position.set(0, 1.05, 0.351);
  fridge.add(fridgeGlow);
  const bottleColors = ["#2f7d32", "#d8a300", "#8a1c1c", "#2457a8"];
  for (let shelf = 0; shelf < 3; shelf++) {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.02, 0.05), alu);
    sh.position.set(0, 0.5 + shelf * 0.45, 0.36);
    fridge.add(sh);
    for (let b = 0; b < 4; b++) {
      const bottle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.03, 0.2, 10),
        new THREE.MeshPhysicalMaterial({ color: bottleColors[(b + shelf) % 4], roughness: 0.15, clearcoat: 1.0 })
      );
      bottle.position.set(-0.2 + b * 0.13, 0.61 + shelf * 0.45, 0.36);
      fridge.add(bottle);
    }
  }
  const fridgeDoorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 1.5), glass);
  fridgeDoorGlass.position.set(0, 1.05, 0.39);
  fridge.add(fridgeDoorGlass);
  group.add(fridge);

  const menuTex = createSignTexture(
    ["M E N U", "Adobo ......... 60", "Sinigang ...... 70", "Kare-kare ..... 85", "Kanin ........... 15", "Juice ............ 25"],
    { width: 640, height: 512, bg: "#262420", fg: "#f3eacb", border: "#8a6d3b", fontPx: 54, weight: 700 }
  );
  disposables.push(menuTex);
  const menu = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.88, 0.04),
    new THREE.MeshStandardMaterial({ map: menuTex, roughness: 0.85 })
  );
  menu.position.set(-1.7, 2.05, -2.97);
  group.add(menu);

  const calTex = createSignTexture(["2026", "DISYEMBRE", "1  2  3  4  5  6  7", "8  9 10 11 12 13 14", "15 16 17 18 19 20 21"], {
    width: 384,
    height: 512,
    bg: "#fbf7ee",
    fg: "#1e1c1a",
    border: "#c23a2a",
    fontPx: 44,
    weight: 700,
  });
  disposables.push(calTex);
  const calendar = new THREE.Mesh(
    new THREE.PlaneGeometry(0.34, 0.46),
    new THREE.MeshStandardMaterial({ map: calTex, roughness: 0.9 })
  );
  calendar.position.set(0.85, 2.0, -2.975);
  group.add(calendar);

  const clockGroup = new THREE.Group();
  clockGroup.position.set(0.1, 2.35, -2.97);
  const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 28), new THREE.MeshStandardMaterial({ color: "#1f1f22", roughness: 0.4 }));
  clockRim.rotation.x = Math.PI / 2;
  clockGroup.add(clockRim);
  const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.15, 28), new THREE.MeshStandardMaterial({ color: "#f4f1e8", roughness: 0.6 }));
  clockFace.position.z = 0.021;
  clockGroup.add(clockFace);
  const handMat = new THREE.MeshStandardMaterial({ color: "#161616", roughness: 0.5 });
  const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.085, 0.004), handMat);
  hourHand.position.set(0.0, 0.03, 0.025);
  hourHand.rotation.z = -0.6;
  clockGroup.add(hourHand);
  const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.125, 0.004), handMat);
  minHand.position.set(-0.03, 0.045, 0.026);
  minHand.rotation.z = 0.75;
  clockGroup.add(minHand);
  group.add(clockGroup);

  // Hanging chichirya snack packs along the open front
  const snackColors = ["#e8392c", "#f2a81d", "#2a9df4", "#3cb34a", "#8e44ad", "#ff6f91", "#f4d03f", "#1abc9c"];
  const snackWire = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1.3, 6), new THREE.MeshStandardMaterial({ color: "#222", roughness: 0.9 }));
  snackWire.rotation.z = Math.PI / 2;
  snackWire.position.set(-2.3, 2.35, 1.9);
  group.add(snackWire);
  for (let i = 0; i < 8; i++) {
    const pack = new THREE.Mesh(
      new THREE.PlaneGeometry(0.11, 0.15),
      new THREE.MeshPhysicalMaterial({ color: snackColors[i], roughness: 0.3, clearcoat: 0.6, side: THREE.DoubleSide })
    );
    pack.position.set(-2.3 - 0.6 + i * 0.165, 2.35 - 0.1 - (i % 3) * 0.16, 1.9 + (i % 2) * 0.01);
    pack.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.15;
    pack.castShadow = true;
    group.add(pack);
  }

  // Stand fan (blades spin via tick)
  const fan = new THREE.Group();
  fan.position.set(2.55, 0, 0.7);
  const fanBase = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.04, 20), fixtureMat);
  fanBase.position.y = 0.02;
  fan.add(fanBase);
  const fanPole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 10), alu);
  fanPole.position.y = 0.64;
  fan.add(fanPole);
  const fanHead = new THREE.Group();
  fanHead.position.set(0, 1.3, 0);
  fanHead.rotation.y = -0.6;
  const cage = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.07, 28, 1, true),
    new THREE.MeshStandardMaterial({ color: "#9aa3a8", roughness: 0.4, metalness: 0.7, side: THREE.DoubleSide })
  );
  cage.rotation.x = Math.PI / 2;
  fanHead.add(cage);
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.16, 16), fixtureMat);
  motor.rotation.x = Math.PI / 2;
  motor.position.z = -0.1;
  fanHead.add(motor);
  const blades = new THREE.Group();
  const bladeMat = new THREE.MeshPhysicalMaterial({ color: "#d8dee2", roughness: 0.3, clearcoat: 0.4, side: THREE.DoubleSide });
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.19), bladeMat);
    blade.position.set(0, 0.11, 0);
    const holder = new THREE.Group();
    holder.rotation.z = (i / 3) * Math.PI * 2;
    holder.add(blade);
    blades.add(holder);
  }
  fanHead.add(blades);
  fan.add(fanHead);
  group.add(fan);

  // 9. Lighting: bright, warm-white karinderya (key from the open front-right casting real shadows)
  const keyLightPos = new THREE.Vector3(2.4, 3.6, 3.6);
  const key = new THREE.DirectionalLight("#fff1dc", 2.4);
  key.position.copy(keyLightPos);
  key.target.position.set(-0.3, 0.6, 0.2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 16;
  key.shadow.camera.left = -5;
  key.shadow.camera.right = 5;
  key.shadow.camera.top = 5;
  key.shadow.camera.bottom = -5;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 2.6;
  group.add(key);
  group.add(key.target);

  const hemi = new THREE.HemisphereLight("#d7ebe1", "#5a4a3a", 1.3);
  group.add(hemi);

  const fluo1 = new THREE.PointLight("#e9f5ff", 24, 10, 1.6);
  fluo1.position.set(-0.2, 2.75, 0.4);
  group.add(fluo1);
  const fluo2 = new THREE.PointLight("#e9f5ff", 14, 9, 1.6);
  fluo2.position.set(-0.2, 2.75, -1.8);
  group.add(fluo2);

  const bulbLight = new THREE.PointLight("#ffc27a", 13, 5.5, 1.8);
  bulbLight.position.set(tx, 1.95, tz);
  group.add(bulbLight);

  const kitchenLight = new THREE.PointLight("#ffb46a", 7, 4.5, 1.8);
  kitchenLight.position.set(kx, 1.5, -2.7);
  group.add(kitchenLight);

  const fridgeLight = new THREE.PointLight("#bfe6ff", 4, 3.2, 1.8);
  fridgeLight.position.set(-2.4, 1.1, -1.8);
  group.add(fridgeLight);

  return {
    group,
    keyLightPos,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
    tick: (timeS: number) => {
      steamMat.uniforms.uTime.value = timeS;
      blades.rotation.z = timeS * 22.0;
    },
  };
}
