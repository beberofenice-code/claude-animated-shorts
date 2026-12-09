// Detailed 3D Midnight Provincial Kitchen with the BASEMENT DOOR left ajar (ZERO environment outlines, 100% PBR).
// Features: old checkered ceramic floor, mint lime-wash walls with grime, wooden cabinets + stone counter,
// enamel sink & faucet, old rounded refrigerator, hanging pots, wooden table & chairs (foreground OTS depth),
// wall clock stuck at midnight, moonlit left window with cold moonbeams, and a heavy timber basement door
// swung slightly inward onto a pitch-black stairwell whose first steps drop away below the floor —
// cold river mist seeps out of the gap along the floor.
import * as THREE from "three";
import { createDampConcretePBR, createOldTilePBR, createWeatheredStuccoPBR, createWoodPlankPBR } from "../pbrTextures";
import { createMistPuffs, Disposable, makeKeyLight, sm } from "./envKit";
import { BuiltEnvironment } from "./GarageEnv";

export interface KitchenEnvironment extends BuiltEnvironment {
  update: (frame: number, fps: number) => void;
  /** World point at the middle of the basement door gap (for aiming flashlights / cameras). */
  doorGap: THREE.Vector3;
}

export const KITCHEN_DOOR = { x0: 1.0, x1: 1.95, h: 2.1, z: -2.5 };

export function buildOldKitchenEnvironment(): KitchenEnvironment {
  const group = new THREE.Group();
  group.name = "env_old_kitchen_midnight";
  const disposables: Disposable[] = [];
  const track = <T extends Disposable>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const tile = createOldTilePBR("#d6ccb4", "#6e2f28", 10, 5, 5);
  const wall = createWeatheredStuccoPBR("#8ea58c", 3, 1, 4401);
  const cab = createWoodPlankPBR("#6a4a30", "#2c1a10", 2, 2);
  const stone = createDampConcretePBR(1, 1);
  const splash = createOldTilePBR("#e4e8de", "#bccdbb", 6, 3, 1);
  const well = createDampConcretePBR(2, 3);
  [tile, wall, cab, stone, splash, well].forEach((s) => {
    track(s.map);
    track(s.roughnessMap);
    track(s.normalMap);
  });
  const pbr = (set: typeof tile, o: THREE.MeshStandardMaterialParameters = {}) =>
    track(new THREE.MeshStandardMaterial({ map: set.map, roughnessMap: set.roughnessMap, normalMap: set.normalMap, ...o }));

  const floorMat = pbr(tile, { roughness: 0.42, normalScale: new THREE.Vector2(0.8, 0.8) });
  const wallMat = pbr(wall, { roughness: 0.9 });
  const cabMat = pbr(cab, { roughness: 0.62 });
  const stoneMat = pbr(stone, { roughness: 0.48, color: "#c8c4ba" });
  const splashMat = pbr(splash, { roughness: 0.25 });
  const wellMat = pbr(well, { roughness: 0.95, color: "#6a6a62", side: THREE.BackSide });
  const doorWood = track(new THREE.MeshStandardMaterial({ color: "#4a3020", roughness: 0.72 }));
  const trimMat = track(new THREE.MeshStandardMaterial({ color: "#d8d2c0", roughness: 0.7 }));
  const metal = track(new THREE.MeshStandardMaterial({ color: "#b9bfc4", metalness: 0.85, roughness: 0.25 }));
  const darkIron = track(new THREE.MeshStandardMaterial({ color: "#2a2826", metalness: 0.6, roughness: 0.5 }));
  const enamel = track(new THREE.MeshPhysicalMaterial({ color: "#efece2", roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.15 }));

  // ---------- Shell ----------
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 6.5), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 0.75);
  floor.receiveShadow = true;
  group.add(floor);

  const H = 3.0;
  const D = KITCHEN_DOOR;
  const addWall = (w: number, h: number, x: number, y: number, z: number, ry = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };
  // Back wall with door opening
  addWall(D.x0 + 3, H, (D.x0 - 3) / 2, H / 2, D.z);
  addWall(3 - D.x1, H, (D.x1 + 3) / 2, H / 2, D.z);
  addWall(D.x1 - D.x0, H - D.h, (D.x0 + D.x1) / 2, D.h + (H - D.h) / 2, D.z);
  addWall(6.5, H, -3, H / 2, 0.75, Math.PI / 2); // left
  addWall(6.5, H, 3, H / 2, 0.75, -Math.PI / 2); // right
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(6, 6.5), track(new THREE.MeshStandardMaterial({ color: "#5a6458", roughness: 0.95 })));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, H, 0.75);
  group.add(ceil);

  // Baseboard
  const bb = new THREE.Mesh(new THREE.BoxGeometry(D.x0 + 3, 0.12, 0.03), doorWood);
  bb.position.set((D.x0 - 3) / 2, 0.06, D.z + 0.015);
  group.add(bb);

  // ---------- Basement door + frame ----------
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.1, D.h + 0.1, 0.16), trimMat);
  frameL.position.set(D.x0 - 0.05, D.h / 2, D.z);
  const frameR = frameL.clone();
  frameR.position.x = D.x1 + 0.05;
  const frameT = new THREE.Mesh(new THREE.BoxGeometry(D.x1 - D.x0 + 0.2, 0.1, 0.16), trimMat);
  frameT.position.set((D.x0 + D.x1) / 2, D.h + 0.05, D.z);
  group.add(sm(frameL), sm(frameR), sm(frameT));

  const doorPivot = new THREE.Group();
  doorPivot.position.set(D.x0, 0, D.z - 0.02);
  doorPivot.rotation.y = 0.42; // swung inward: a dark gap opens on the latch side
  const dw = D.x1 - D.x0 - 0.02;
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(dw, D.h - 0.02, 0.06), doorWood);
  leaf.position.set(dw / 2, D.h / 2, -0.03);
  doorPivot.add(leaf);
  for (let i = 0; i < 4; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.02, D.h - 0.1, 0.065), track(new THREE.MeshStandardMaterial({ color: "#36231a", roughness: 0.8 })));
    plank.position.set(0.19 + i * 0.19, D.h / 2, -0.03);
    doorPivot.add(plank);
  }
  // Iron strap hinges, old padlock hasp hanging OPEN
  for (const hy of [0.4, 1.7]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.075), darkIron);
    strap.position.set(0.22, hy, -0.03);
    doorPivot.add(strap);
  }
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), metal);
  knob.position.set(dw - 0.09, 1.0, 0.02);
  doorPivot.add(knob);
  const hasp = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.01, 6, 12, Math.PI), darkIron);
  hasp.position.set(dw - 0.06, 1.24, 0.03);
  hasp.rotation.z = -0.6;
  doorPivot.add(hasp);
  sm(doorPivot);
  group.add(doorPivot);
  // Unlocked padlock hanging from the frame staple
  const lockBody = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.03), track(new THREE.MeshStandardMaterial({ color: "#8a6a32", metalness: 0.8, roughness: 0.35 })));
  lockBody.position.set(D.x1 + 0.08, 1.14, D.z + 0.1);
  lockBody.rotation.z = 0.25;
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.007, 6, 12, Math.PI), metal);
  shackle.position.set(D.x1 + 0.09, 1.2, D.z + 0.1);
  shackle.rotation.z = 0.9;
  group.add(sm(lockBody), shackle);

  // ---------- Stairwell beyond the door (pitch black, steps dropping away) ----------
  const well3 = new THREE.Mesh(new THREE.BoxGeometry(D.x1 - D.x0, 6, 3.4), wellMat);
  well3.position.set((D.x0 + D.x1) / 2, -0.4, D.z - 1.7);
  group.add(well3);
  const stepMat = track(new THREE.MeshStandardMaterial({ color: "#3a2a1e", roughness: 0.85 }));
  for (let i = 0; i < 10; i++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(D.x1 - D.x0 - 0.06, 0.05, 0.28), stepMat);
    st.position.set((D.x0 + D.x1) / 2, -0.2 * (i + 1) + 0.02, D.z - 0.18 - i * 0.27);
    st.receiveShadow = true;
    group.add(st);
  }
  const landing = new THREE.Mesh(new THREE.BoxGeometry(D.x1 - D.x0 - 0.02, 0.06, 0.24), stepMat);
  landing.position.set((D.x0 + D.x1) / 2, -0.02, D.z - 0.05);
  group.add(landing);

  // ---------- Counters along back-left ----------
  const cabinets = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.86, 0.6), cabMat);
  cabinets.position.set(-1.35, 0.43, D.z + 0.3);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.28, 0.05, 0.66), stoneMat);
  counter.position.set(-1.35, 0.885, D.z + 0.32);
  group.add(sm(cabinets), sm(counter));
  for (let i = 0; i < 4; i++) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.66, 0.02), cabMat);
    door.position.set(-2.55 + i * 0.8, 0.44, D.z + 0.61);
    const pull = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.025), metal);
    pull.position.set(-2.55 + i * 0.8 + 0.26, 0.68, D.z + 0.63);
    group.add(sm(door), pull);
  }
  const back = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.62), splashMat);
  back.position.set(-1.35, 1.22, D.z + 0.012);
  group.add(back);
  // Enamel sink + gooseneck faucet
  const sink = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.44), enamel);
  sink.position.set(-1.6, 0.86, D.z + 0.32);
  const sinkIn = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.1, 0.36), track(new THREE.MeshStandardMaterial({ color: "#2b2e30", roughness: 0.3 })));
  sinkIn.position.set(-1.6, 0.875, D.z + 0.32);
  const faucet = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.014, 8, 16, Math.PI), metal);
  faucet.position.set(-1.6, 1.0, D.z + 0.12);
  faucet.rotation.y = Math.PI / 2;
  group.add(sm(sink), sinkIn, faucet);
  // Pots on the counter + hanging pans
  const potMat = track(new THREE.MeshStandardMaterial({ color: "#8a8f96", metalness: 0.75, roughness: 0.35 }));
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.2, 18), potMat);
  pot.position.set(-0.55, 1.01, D.z + 0.35);
  const kettle = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), track(new THREE.MeshStandardMaterial({ color: "#a33a2c", roughness: 0.35, metalness: 0.2 })));
  kettle.scale.set(1, 0.8, 1);
  kettle.position.set(-2.5, 0.99, D.z + 0.33);
  group.add(sm(pot), sm(kettle));
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.4, 6), metal);
  rail.rotation.z = Math.PI / 2;
  rail.position.set(-1.3, 1.85, D.z + 0.05);
  group.add(rail);
  for (let i = 0; i < 4; i++) {
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.11 + i * 0.015, 0.11 + i * 0.015, 0.02, 18), potMat);
    pan.rotation.x = Math.PI / 2;
    pan.position.set(-1.85 + i * 0.36, 1.66 - i * 0.02, D.z + 0.06);
    group.add(sm(pan));
  }

  // ---------- Old rounded refrigerator (right corner) ----------
  const fridge = new THREE.Group();
  const fb = new THREE.Mesh(new THREE.BoxGeometry(0.74, 1.62, 0.66), enamel);
  fb.position.y = 0.81;
  const ft = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.74, 20, 1, false, 0, Math.PI), enamel);
  ft.rotation.z = Math.PI / 2;
  ft.rotation.y = Math.PI / 2;
  ft.scale.set(1, 1, 0.35);
  ft.position.set(0, 1.62, 0);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.3, 0.05), metal);
  handle.position.set(-0.28, 1.15, 0.35);
  fridge.add(fb, ft, handle);
  fridge.position.set(2.5, 0, D.z + 0.38);
  group.add(sm(fridge));

  // ---------- Wall clock stuck at midnight ----------
  const clock = new THREE.Group();
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 28), trimMat);
  face.rotation.x = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.02, 8, 28), doorWood);
  const hh = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.11, 0.01), darkIron);
  hh.position.set(0, 0.05, 0.025);
  const mh = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.16, 0.01), darkIron);
  mh.position.set(0.004, 0.075, 0.03);
  mh.rotation.z = -0.05;
  clock.add(face, rim, hh, mh);
  clock.position.set(0.2, 2.35, D.z + 0.03);
  group.add(clock);

  // ---------- Moonlit left window ----------
  const win = new THREE.Group();
  win.position.set(-2.97, 1.75, 0.4);
  win.rotation.y = Math.PI / 2;
  const pane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 1.2),
    track(new THREE.MeshStandardMaterial({ color: "#7f97c8", emissive: "#7896e0", emissiveIntensity: 1.6, roughness: 0.2 }))
  );
  win.add(pane);
  for (const [bx, by, bw, bh] of [
    [0, 0, 0.05, 1.24],
    [0, 0, 1.14, 0.05],
    [0, 0.62, 1.22, 0.08],
    [0, -0.62, 1.22, 0.08],
    [-0.57, 0, 0.08, 1.3],
    [0.57, 0, 0.08, 1.3],
  ] as const) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.08), doorWood);
    b.position.set(bx, by, 0.03);
    win.add(b);
  }
  group.add(win);

  // ---------- Table & chairs (foreground) ----------
  const tableWood = track(new THREE.MeshStandardMaterial({ color: "#5c3c26", roughness: 0.55 }));
  const table = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 0.85), tableWood);
  top.position.y = 0.76;
  table.add(top);
  for (const lx of [-0.58, 0.58]) {
    for (const lz of [-0.36, 0.36]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.74, 0.06), tableWood);
      leg.position.set(lx, 0.37, lz);
      table.add(leg);
    }
  }
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.005, 0.7), track(new THREE.MeshStandardMaterial({ color: "#c8d8e8", roughness: 0.9 })));
  cloth.position.y = 0.795;
  cloth.rotation.y = 0.78;
  table.add(cloth);
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.03, 0.11, 14),
    track(new THREE.MeshPhysicalMaterial({ color: "#dfe8f0", roughness: 0.05, transmission: 0.0, transparent: true, opacity: 0.55 }))
  );
  glass.position.set(0.25, 0.855, 0.1);
  table.add(glass);
  table.position.set(-1.25, 0, 1.25);
  group.add(sm(table));
  for (const [cx, cz, ry] of [
    [-1.25, 0.55, 0],
    [-0.35, 1.35, -Math.PI / 2 + 0.2],
  ] as const) {
    const chair = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.42), tableWood);
    seat.position.y = 0.46;
    chair.add(seat);
    const backR = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.04), tableWood);
    backR.position.set(0, 0.72, -0.2);
    chair.add(backR);
    for (const lx of [-0.18, 0.18]) {
      for (const lz of [-0.18, 0.18]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.46, 0.035), tableWood);
        leg.position.set(lx, 0.23, lz);
        chair.add(leg);
      }
    }
    chair.position.set(cx, 0, cz);
    chair.rotation.y = ry;
    group.add(sm(chair));
  }

  // Bare ceiling bulb (switched off)
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.6, 5), darkIron);
  cord.position.set(-0.2, H - 0.3, 0.4);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), track(new THREE.MeshStandardMaterial({ color: "#d8d4c4", roughness: 0.2, transparent: true, opacity: 0.75 })));
  bulb.position.set(-0.2, H - 0.64, 0.4);
  group.add(cord, bulb);

  // ---------- Cold mist seeping from the door gap ----------
  const mist = createMistPuffs(9, 707, "#a9bccf", 0.2);
  mist.group.position.set(D.x1 - 0.25, 0, D.z + 0.02);
  group.add(mist.group);
  disposables.push(mist);

  // ---------- Lighting (moonlight + very dim cold fill; the flashlight is the hero light) ----------
  const keyLightPos = new THREE.Vector3(-7.0, 4.4, 0.6);
  const moon = makeKeyLight("#8eaaf0", 1.15, keyLightPos, new THREE.Vector3(0.6, 0, -0.4), 5, 20);
  group.add(moon, moon.target);
  group.add(new THREE.HemisphereLight("#2a4270", "#0c0f12", 0.55));
  const wash = new THREE.PointLight("#3a5ca8", 5, 8, 1.6);
  wash.position.set(-1.8, 2.4, 1.4);
  group.add(wash);
  // A barely-there sickly green glow from deep down the stairwell
  const deep = new THREE.PointLight("#4f7a5a", 1.6, 4, 2);
  deep.position.set((D.x0 + D.x1) / 2, -1.6, D.z - 2.2);
  group.add(deep);

  return {
    group,
    keyLightPos,
    doorGap: new THREE.Vector3(D.x1 - 0.25, 1.0, D.z - 0.1),
    update: (frame, fps) => mist.update(frame, fps),
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
