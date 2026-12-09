// Detailed 3D Damp River-Stone Basement (ZERO environment outlines, 100% PBR).
// The reveal set: "hindi bodega ng mga lumang gamit" — instead, neat ROWS of travellers' suitcases
// (vintage leather trunks + modern hard-shell trolleys), metal shelves crowded with BROKEN CAMERAS
// (cracked DSLRs, film rangefinders, camcorders), a wall of faded pinned photographs, dripping pipes,
// glossy standing-water puddles, a creaking timber staircase coming down from a ceiling hatch, and a
// bare bulb swaying on its chain. Lit almost entirely by the character's practical flashlight.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { createCinderBlockPBR, createDampConcretePBR, createWoodPlankPBR } from "../pbrTextures";
import { Disposable, mulberry, sm } from "./envKit";
import { BuiltEnvironment } from "./GarageEnv";

export interface BasementEnvironment extends BuiltEnvironment {
  update: (frame: number, fps: number) => void;
}

export const BASEMENT = {
  ceilingY: 2.7,
  /** Stair geometry: 11 treads along the left wall descending toward -z. */
  stairX: -2.9,
  stairTopZ: 3.0,
  rise: 0.225,
  run: 0.25,
  /** Where the standing figure waits, dead center between the suitcase rows. */
  figurePos: new THREE.Vector3(0.15, 0, -2.55),
};

/** World position of the top surface of stair tread i (0 = top tread). */
export function stairTread(i: number): THREE.Vector3 {
  return new THREE.Vector3(
    BASEMENT.stairX,
    BASEMENT.ceilingY - BASEMENT.rise * (i + 1),
    BASEMENT.stairTopZ - BASEMENT.run * (i + 0.5)
  );
}

const LEATHER = ["#5a3a22", "#6e2a22", "#3f4a2a", "#2a3346", "#8a6a2e", "#4a2e24", "#7a5636", "#30302c"];
const SHELL = ["#2f7d86", "#a83a34", "#a7adb4", "#2d2f36", "#c79a3a"];

function buildSuitcase(rand: () => number, mats: Record<string, THREE.Material>, upright: boolean, modern: boolean): THREE.Group {
  const g = new THREE.Group();
  const w = modern ? 0.44 + rand() * 0.12 : 0.6 + rand() * 0.22;
  const h = modern ? 0.62 + rand() * 0.14 : 0.42 + rand() * 0.14;
  const d = modern ? 0.26 : 0.2 + rand() * 0.06;
  const color = modern ? SHELL[Math.floor(rand() * SHELL.length)] : LEATHER[Math.floor(rand() * LEATHER.length)];
  const key = `${modern ? "s" : "l"}${color}`;
  if (!mats[key]) {
    mats[key] = modern
      ? new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.3, metalness: 0.1 })
      : new THREE.MeshStandardMaterial({ color, roughness: 0.68 });
  }
  const body = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, modern ? 0.05 : 0.03), mats[key]);
  body.position.y = h / 2;
  g.add(body);
  if (modern) {
    // Ribs + telescoping handle + wheels
    for (const rx of [-w * 0.22, 0, w * 0.22]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.02, h * 0.86, 0.006), mats[key]);
      rib.position.set(rx, h / 2, d / 2 + 0.002);
      g.add(rib);
    }
    for (const hx of [-0.09, 0.09]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6), mats.chrome);
      rod.position.set(hx, h + 0.09, -d * 0.3);
      g.add(rod);
    }
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.025, 0.03), mats.rubber);
    grip.position.set(0, h + 0.18, -d * 0.3);
    g.add(grip);
    for (const wx of [-w * 0.4, w * 0.4]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.025, 10), mats.rubber);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.02, -d * 0.35);
      g.add(wheel);
    }
  } else {
    // Leather straps, brass corner caps, carry handle, luggage tag
    for (const sx of [-w * 0.28, w * 0.28]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.045, h + 0.006, d + 0.008), mats.strap);
      strap.position.set(sx, h / 2, 0);
      g.add(strap);
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.01), mats.brass);
      buckle.position.set(sx, h * 0.62, d / 2 + 0.006);
      g.add(buckle);
    }
    for (const cx of [-1, 1]) {
      for (const cy of [0, 1]) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, d + 0.01), mats.brass);
        cap.position.set(cx * (w / 2 - 0.02), cy * (h - 0.04) + 0.02, 0);
        g.add(cap);
      }
    }
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 12, Math.PI), mats.strap);
    handle.position.set(0, h + 0.002, 0);
    g.add(handle);
    if (rand() < 0.5) {
      const tag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.004), mats.tag);
      tag.position.set(0.08, h - 0.05, d / 2 + 0.01);
      tag.rotation.z = 0.3;
      g.add(tag);
    }
  }
  if (!upright && !modern) {
    // Lying flat: rotate so the broad face points up
    g.rotation.x = -Math.PI / 2;
    g.position.y = d / 2;
    g.children.forEach((c) => (c.position.y -= h / 2));
  }
  return g;
}

function buildCamera(rand: () => number, mats: Record<string, THREE.Material>, kind: number): THREE.Group {
  const g = new THREE.Group();
  if (kind === 0) {
    // DSLR: body + grip + prism hump + big lens (cracked)
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.1, 0.08, 2, 0.015), mats.camBlack);
    body.position.y = 0.05;
    const grip = new THREE.Mesh(new RoundedBoxGeometry(0.04, 0.1, 0.09, 2, 0.015), mats.rubber);
    grip.position.set(-0.06, 0.05, 0.01);
    const prism = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 0.06), mats.camBlack);
    prism.position.set(0.01, 0.115, 0);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.038, 0.09, 18), mats.camBlack);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0.01, 0.05, 0.085);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.03, 18), mats.cracked);
    glass.position.set(0.01, 0.05, 0.131);
    g.add(body, grip, prism, lens, glass);
  } else if (kind === 1) {
    // Film rangefinder with chrome top plate
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.08, 0.05, 2, 0.01), mats.leatherette);
    body.position.y = 0.04;
    const topP = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.022, 0.05), mats.chrome);
    topP.position.y = 0.09;
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.04, 16), mats.chrome);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0.0, 0.045, 0.045);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.018, 16), mats.cracked);
    glass.position.set(0.0, 0.045, 0.066);
    g.add(body, topP, lens, glass);
  } else if (kind === 2) {
    // Camcorder
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.08, 0.2, 2, 0.02), mats.camBlack);
    body.position.y = 0.04;
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 16), mats.camBlack);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0.045, 0.12);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.026, 16), mats.cracked);
    glass.position.set(0, 0.045, 0.146);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.05, 0.07), mats.rubber);
    screen.position.set(0.05, 0.05, 0.02);
    screen.rotation.y = 0.5;
    g.add(body, lens, glass, screen);
  } else {
    // Compact point-and-shoot, silver
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.065, 0.03, 2, 0.01), mats.chrome);
    body.position.y = 0.033;
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.025, 14), mats.camBlack);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0.02, 0.033, 0.026);
    g.add(body, lens);
  }
  return g;
}

function makeCrackedGlassTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, "#1c2a34");
  grad.addColorStop(1, "#05080a");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const rand = mulberry(91);
  g.strokeStyle = "rgba(220,235,245,0.85)";
  g.lineWidth = 1.4;
  const cx = 52 + rand() * 24;
  const cy = 52 + rand() * 24;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + rand() * 0.4;
    g.beginPath();
    g.moveTo(cx, cy);
    let x = cx;
    let y = cy;
    for (let k = 0; k < 4; k++) {
      x += Math.cos(a + (rand() - 0.5) * 0.6) * 18;
      y += Math.sin(a + (rand() - 0.5) * 0.6) * 18;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildBasementEnvironment(): BasementEnvironment {
  const group = new THREE.Group();
  group.name = "env_basement";
  const disposables: Disposable[] = [];
  const track = <T extends Disposable>(d: T): T => {
    disposables.push(d);
    return d;
  };
  const rand = mulberry(31337);

  const floorPBR = createDampConcretePBR(4, 4);
  const wallPBR = createCinderBlockPBR("#4a4a40", 5, 2);
  const woodPBR = createWoodPlankPBR("#5a4030", "#24160e", 1, 4);
  [floorPBR, wallPBR, woodPBR].forEach((s) => {
    track(s.map);
    track(s.roughnessMap);
    track(s.normalMap);
  });
  const floorMat = track(
    new THREE.MeshStandardMaterial({ map: floorPBR.map, roughnessMap: floorPBR.roughnessMap, normalMap: floorPBR.normalMap, roughness: 0.85 })
  );
  const wallMat = track(
    new THREE.MeshStandardMaterial({
      map: wallPBR.map,
      roughnessMap: wallPBR.roughnessMap,
      normalMap: wallPBR.normalMap,
      roughness: 0.9,
      color: "#b8b4a0",
      normalScale: new THREE.Vector2(1.2, 1.2),
    })
  );
  const woodMat = track(
    new THREE.MeshStandardMaterial({ map: woodPBR.map, roughnessMap: woodPBR.roughnessMap, normalMap: woodPBR.normalMap, roughness: 0.75 })
  );

  const W = 3.4;
  const Z0 = -4.2;
  const Z1 = 3.2;
  const H = BASEMENT.ceilingY;

  // ---------- Shell ----------
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2 * W, Z1 - Z0), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, (Z0 + Z1) / 2);
  floor.receiveShadow = true;
  group.add(floor);
  const addWall = (w: number, x: number, z: number, ry: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H), wallMat);
    m.position.set(x, H / 2, z);
    m.rotation.y = ry;
    m.receiveShadow = true;
    group.add(m);
  };
  addWall(2 * W, 0, Z0, 0);
  addWall(2 * W, 0, Z1, Math.PI);
  addWall(Z1 - Z0, -W, (Z0 + Z1) / 2, Math.PI / 2);
  addWall(Z1 - Z0, W, (Z0 + Z1) / 2, -Math.PI / 2);
  // Ceiling (joists + boards) with a hatch opening above the stairs
  const ceilMat = track(new THREE.MeshStandardMaterial({ color: "#2a2018", roughness: 0.9 }));
  const ceilA = new THREE.Mesh(new THREE.PlaneGeometry(2 * W, Z1 - Z0), ceilMat);
  ceilA.rotation.x = Math.PI / 2;
  ceilA.position.set(0.5, H, (Z0 + Z1) / 2);
  ceilA.scale.set((2 * W - 1.0) / (2 * W), 1, 1);
  group.add(ceilA);
  const ceilB = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0 - Z0 + 0.0), ceilMat);
  ceilB.rotation.x = Math.PI / 2;
  ceilB.position.set(-W + 0.5, H, (Z0 + 1.0) / 2);
  group.add(ceilB);
  for (let i = 0; i < 9; i++) {
    const joist = new THREE.Mesh(new THREE.BoxGeometry(2 * W, 0.16, 0.08), woodMat);
    joist.position.set(0, H - 0.08, Z0 + 0.4 + i * 0.85);
    group.add(sm(joist, true, true));
  }
  // Hatch: faint cold light spilling down from the kitchen above
  const hatchGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 2.1),
    track(new THREE.MeshBasicMaterial({ color: new THREE.Color("#5a78b8").multiplyScalar(0.55) }))
  );
  hatchGlow.rotation.x = Math.PI / 2;
  hatchGlow.position.set(BASEMENT.stairX, H + 0.6, 2.1);
  group.add(hatchGlow);

  // ---------- Staircase ----------
  const stairs = new THREE.Group();
  for (let i = 0; i < 11; i++) {
    const p = stairTread(i);
    const tread = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, BASEMENT.run + 0.03), woodMat);
    tread.position.set(p.x, p.y - 0.025, p.z);
    stairs.add(tread);
  }
  const strLen = Math.hypot(11 * BASEMENT.run, 11 * BASEMENT.rise) + 0.3;
  const strAng = Math.atan2(BASEMENT.rise, BASEMENT.run);
  for (const sx of [-0.47, 0.47]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, strLen), woodMat);
    s.position.set(BASEMENT.stairX + sx, H / 2 - 0.12, BASEMENT.stairTopZ - (11 * BASEMENT.run) / 2);
    s.rotation.x = strAng;
    stairs.add(s);
  }
  // Handrail on the open side
  const railMat = track(new THREE.MeshStandardMaterial({ color: "#3a2a1c", roughness: 0.7 }));
  for (const i of [1, 5, 9]) {
    const p = stairTread(i);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 0.05), railMat);
    post.position.set(BASEMENT.stairX + 0.48, p.y + 0.45, p.z);
    stairs.add(post);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, strLen - 0.6), railMat);
  rail.position.set(BASEMENT.stairX + 0.48, H / 2 + 0.75, BASEMENT.stairTopZ - (11 * BASEMENT.run) / 2);
  rail.rotation.x = strAng;
  stairs.add(rail);
  group.add(sm(stairs));

  // ---------- Suitcase rows (an aisle leading to the figure) ----------
  const mats: Record<string, THREE.Material> = {
    chrome: track(new THREE.MeshStandardMaterial({ color: "#c4c8cc", metalness: 0.9, roughness: 0.2 })),
    rubber: track(new THREE.MeshStandardMaterial({ color: "#16161a", roughness: 0.85 })),
    strap: track(new THREE.MeshStandardMaterial({ color: "#2a1c12", roughness: 0.6 })),
    brass: track(new THREE.MeshStandardMaterial({ color: "#b08a3e", metalness: 0.85, roughness: 0.3 })),
    tag: track(new THREE.MeshStandardMaterial({ color: "#d8cca8", roughness: 0.9 })),
    camBlack: track(new THREE.MeshStandardMaterial({ color: "#121215", roughness: 0.45, metalness: 0.2 })),
    leatherette: track(new THREE.MeshStandardMaterial({ color: "#1a1a1c", roughness: 0.75 })),
  };
  const crackTex = track(makeCrackedGlassTexture());
  mats.cracked = track(new THREE.MeshPhysicalMaterial({ map: crackTex, roughness: 0.05, clearcoat: 1, metalness: 0.2 }));

  const placeRow = (x0: number, x1: number, z: number, faceRy: number) => {
    let x = x0;
    while (x < x1) {
      const upright = rand() < 0.62;
      const modern = rand() < 0.34;
      const sc = buildSuitcase(rand, mats, upright, modern);
      const w = new THREE.Box3().setFromObject(sc).getSize(new THREE.Vector3()).x;
      sc.position.x = x + w / 2;
      sc.position.z = z + (rand() - 0.5) * 0.06;
      sc.rotation.y = faceRy + (rand() - 0.5) * 0.12;
      group.add(sm(sc));
      // Stack a second (lying) case on some uprights
      if (upright && !modern && rand() < 0.45) {
        const top = buildSuitcase(rand, mats, false, false);
        const hb = new THREE.Box3().setFromObject(sc).max.y;
        top.position.set(sc.position.x, hb, sc.position.z);
        top.rotation.y = faceRy + (rand() - 0.5) * 0.3;
        group.add(sm(top));
      }
      x += w + 0.04 + rand() * 0.06;
    }
  };
  // Right block (rows running across the room, facing the aisle)
  for (const z of [-3.6, -2.6, -1.6, -0.6, 0.4, 1.4]) placeRow(0.95, 3.2, z, 0);
  // Left block (kept clear of the stair landing)
  for (const z of [-3.6, -2.6, -1.6, -0.6]) placeRow(-2.4, -0.75, z, 0);

  // ---------- Shelving with broken cameras (back-left) ----------
  const shelfMetal = track(new THREE.MeshStandardMaterial({ color: "#5a5e62", metalness: 0.7, roughness: 0.55 }));
  const shelf = new THREE.Group();
  const sw = 1.7;
  for (const sx of [-sw / 2, sw / 2]) {
    for (const sz of [-0.18, 0.18]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.035, 2.1, 0.035), shelfMetal);
      post.position.set(sx, 1.05, sz);
      shelf.add(post);
    }
  }
  const levels = [0.35, 0.85, 1.35, 1.85];
  for (const ly of levels) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.025, 0.4), shelfMetal);
    board.position.set(0, ly, 0);
    shelf.add(board);
  }
  levels.forEach((ly, li) => {
    let x = -sw / 2 + 0.12;
    while (x < sw / 2 - 0.12) {
      const cam = buildCamera(rand, mats, Math.floor(rand() * 4));
      cam.position.set(x, ly + 0.0125, (rand() - 0.5) * 0.12);
      cam.rotation.y = (rand() - 0.5) * 0.9;
      if (rand() < 0.2) cam.rotation.z = Math.PI / 2; // knocked over
      shelf.add(cam);
      x += 0.2 + rand() * 0.12 + (li === 0 ? 0.05 : 0);
    }
  });
  shelf.position.set(-1.55, 0, Z0 + 0.25);
  group.add(sm(shelf));
  // Second shelf on the right wall
  const shelf2 = shelf.clone();
  shelf2.position.set(W - 0.25, 0, 2.3);
  shelf2.rotation.y = -Math.PI / 2;
  group.add(shelf2);
  // A few cameras dumped on the floor by the suitcases, one tripod collapsed
  for (let i = 0; i < 6; i++) {
    const cam = buildCamera(rand, mats, i % 4);
    cam.position.set(-0.55 + rand() * 0.15 + (i % 2) * 1.25, 0, -2.0 + i * 0.5);
    cam.rotation.set(0, rand() * 6, rand() < 0.5 ? Math.PI / 2 : 0);
    group.add(sm(cam));
  }
  const tri = new THREE.Group();
  for (let k = 0; k < 3; k++) {
    const legT = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.2, 6), mats.chrome);
    legT.rotation.z = Math.PI / 2 - 0.05 * k;
    legT.rotation.y = k * 0.12;
    legT.position.set(0, 0.02 + k * 0.025, k * 0.05);
    tri.add(legT);
  }
  tri.position.set(0.6, 0, -1.2);
  tri.rotation.y = 0.7;
  group.add(sm(tri));

  // ---------- Wall of pinned faded photographs (back wall, right of shelf) ----------
  const photoCols = ["#d8cfb8", "#c9c2b0", "#b8b4a6", "#e0d6c0", "#a9a496"];
  const photoMat = photoCols.map((c) => track(new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 })));
  const inkMat = track(new THREE.MeshStandardMaterial({ color: "#3a3430", roughness: 0.9 }));
  for (let i = 0; i < 34; i++) {
    const ph = new THREE.Group();
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.16), photoMat[i % photoMat.length]);
    const img = new THREE.Mesh(new THREE.PlaneGeometry(0.105, 0.1), inkMat);
    img.position.set(0, 0.015, 0.001);
    ph.add(card, img);
    ph.position.set(-0.55 + (i % 7) * 0.17 + (rand() - 0.5) * 0.04, 1.15 + Math.floor(i / 7) * 0.2 + (rand() - 0.5) * 0.04, Z0 + 0.012 + i * 0.0003);
    ph.rotation.z = (rand() - 0.5) * 0.3;
    group.add(ph);
  }

  // ---------- Pipes, crates, puddles ----------
  const pipeMat = track(new THREE.MeshStandardMaterial({ color: "#5d5048", metalness: 0.6, roughness: 0.6 }));
  for (const [pz, py, pr] of [
    [Z0 + 0.15, H - 0.3, 0.05],
    [Z0 + 0.3, H - 0.45, 0.035],
  ] as const) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(pr, pr, 2 * W, 12), pipeMat);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(0, py, pz);
    group.add(sm(pipe));
  }
  const crateMat = woodMat;
  for (const [cx, cz, s] of [
    [2.7, 2.6, 0.55],
    [2.2, 2.75, 0.45],
  ] as const) {
    const cr = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), crateMat);
    cr.position.set(cx, s / 2, cz);
    cr.rotation.y = rand();
    group.add(sm(cr));
  }
  const puddleMat = track(
    new THREE.MeshPhysicalMaterial({ color: "#0a0f0d", roughness: 0.02, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.85 })
  );
  for (const [px, pz, sx, sz] of [
    [0.25, -1.7, 0.9, 0.55],
    [-0.1, 0.2, 0.7, 0.4],
    [0.4, 1.6, 0.5, 0.35],
    [-1.6, 2.0, 0.6, 0.3],
  ] as const) {
    const pd = new THREE.Mesh(new THREE.CircleGeometry(0.5, 28), puddleMat);
    pd.rotation.x = -Math.PI / 2;
    pd.scale.set(sx, sz, 1);
    pd.position.set(px, 0.004, pz);
    pd.receiveShadow = true;
    group.add(pd);
  }

  // ---------- Swaying bare bulb (unlit) on a chain ----------
  const bulbPivot = new THREE.Group();
  bulbPivot.position.set(0.15, H - 0.02, -1.4);
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.7, 5), pipeMat);
  chain.position.y = -0.35;
  const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.06, 10), mats.rubber);
  socket.position.y = -0.72;
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 14, 10),
    track(new THREE.MeshPhysicalMaterial({ color: "#e8e2cc", roughness: 0.1, transparent: true, opacity: 0.7, clearcoat: 1 }))
  );
  bulb.position.y = -0.78;
  bulbPivot.add(chain, socket, bulb);
  group.add(sm(bulbPivot));

  // ---------- Lighting: near-black ambient; the flashlight is the hero light ----------
  group.add(new THREE.HemisphereLight("#3a5058", "#0c100e", 1.35));
  const hatchLight = new THREE.SpotLight("#7f9ee0", 9, 7, 0.75, 0.6, 1.6);
  hatchLight.position.set(BASEMENT.stairX, H + 0.5, 2.2);
  hatchLight.target.position.set(BASEMENT.stairX + 0.4, 0, 0.6);
  group.add(hatchLight, hatchLight.target);
  // Faint cold fill so the back of the room is never pure digital black
  const fill = new THREE.PointLight("#3c5a52", 5.5, 9, 1.5);
  fill.position.set(1.5, 2.2, -2.5);
  group.add(fill);

  const keyLightPos = new THREE.Vector3(-2.2, 2.4, 2.4);

  return {
    group,
    keyLightPos,
    update: (frame, fps) => {
      const t = frame / fps;
      bulbPivot.rotation.z = Math.sin(t * 1.3) * 0.09;
      bulbPivot.rotation.x = Math.sin(t * 0.9 + 1) * 0.05;
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
