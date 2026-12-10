// The narrator's home for "Ang Lalaking May Dalang Itim na Plastik — Bahagi 3": a small Filipino
// row-house room at night (ZERO outlines, PBR only): painted plaster walls, cement-tile floor, a
// wooden door left ajar onto the dark street, a small wooden table under one bare bulb, the tied
// black bag on the table and a folded faded jacket beside it, a window with moonlight, wall clock,
// calendar, monobloc chair, cabinet. Also the narrator's phone (POV) with the message screen.
// The room is built at ROOM_O, far from the alley, so both sets live in one scene.
import * as THREE from "three";
import { createConcreteFloorPBR, createPaintedWallPBR, createWoodPlankPBR, PBRMapSet } from "../../scenes/pbrTextures";
import { buildBag } from "../../scenes/environments/NightAlleyEnv";

export const ROOM_O = new THREE.Vector3(40, 0, 0);
/** Room-local -> world. */
export const R = (x: number, y: number, z: number): [number, number, number] => [ROOM_O.x + x, ROOM_O.y + y, ROOM_O.z + z];

const W = 3.4; // x
const D = 3.8; // z
const H = 2.7;
export const DOOR_X = 0.7;
export const TABLE_Y = 0.76;

function std(map: PBRMapSet, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  return new THREE.MeshStandardMaterial({
    map: map.map,
    roughnessMap: map.roughnessMap,
    normalMap: map.normalMap,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.9,
    ...extra,
  });
}

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return { tex: t, canvas: c };
}

const SW = 320;
const SH = 640;

function drawCrack(g: CanvasRenderingContext2D, color: string) {
  g.save();
  g.strokeStyle = color;
  g.lineCap = "round";
  const cx = SW - 46;
  const cy = 58;
  g.lineWidth = 2.6;
  for (const [x, y] of [
    [SW + 4, 20],
    [SW + 6, 110],
    [SW - 120, 30],
    [SW - 150, 140],
    [SW - 60, 200],
  ]) {
    g.beginPath();
    g.moveTo(cx, cy);
    g.quadraticCurveTo((cx + x) / 2 + (y - cy) * 0.08, (cy + y) / 2 - (x - cx) * 0.08, x, y);
    g.stroke();
  }
  g.restore();
}

/** Message screen. mode "notify" = lock-screen notification; "thread" = open conversation (typing, then bubble). */
export function drawMessageScreen(g: CanvasRenderingContext2D, mode: "notify" | "thread", typing: boolean, shown: number) {
  const gr = g.createLinearGradient(0, 0, 0, SH);
  gr.addColorStop(0, mode === "notify" ? "#1b2c48" : "#0f1726");
  gr.addColorStop(1, "#060a12");
  g.fillStyle = gr;
  g.fillRect(0, 0, SW, SH);
  g.textAlign = "center";
  if (mode === "notify") {
    g.fillStyle = "rgba(230,240,255,0.95)";
    g.font = "300 96px sans-serif";
    g.fillText("10:47", SW / 2, 150);
    g.font = "500 22px sans-serif";
    g.fillStyle = "rgba(200,215,240,0.8)";
    g.fillText("Biyernes, Nobyembre 20", SW / 2, 186);
    // notification card
    g.fillStyle = "rgba(235,242,255,0.92)";
    g.beginPath();
    g.roundRect(18, 250, SW - 36, 150, 22);
    g.fill();
    g.textAlign = "left";
    g.fillStyle = "#3a4a66";
    g.font = "600 18px sans-serif";
    g.fillText("MENSAHE  •  ngayon", 40, 282);
    g.fillStyle = "#0b1220";
    g.font = "800 34px sans-serif";
    g.fillText("AKO", 40, 324);
    g.font = "500 22px sans-serif";
    g.fillStyle = "#2a3550";
    g.fillText("0917 482 1066", 40, 356);
    g.fillText("1 bagong mensahe", 40, 386);
  } else {
    // header
    g.fillStyle = "rgba(20,32,52,1)";
    g.fillRect(0, 0, SW, 120);
    g.fillStyle = "rgba(180,200,230,0.3)";
    g.beginPath();
    g.arc(52, 64, 28, 0, Math.PI * 2);
    g.fill();
    g.textAlign = "left";
    g.fillStyle = "#ffffff";
    g.font = "800 34px sans-serif";
    g.fillText("AKO", 96, 60);
    g.font = "500 20px sans-serif";
    g.fillStyle = "rgba(200,220,245,0.85)";
    g.fillText("0917 482 1066", 96, 90);
    // incoming bubble(s)
    const text = ["Bukas, ikaw na", "ang magdadala."];
    if (typing) {
      g.fillStyle = "#2b3a55";
      g.beginPath();
      g.roundRect(22, 420, 110, 58, 26);
      g.fill();
      g.fillStyle = "#c9d6ee";
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.arc(50 + i * 26, 449, 8, 0, Math.PI * 2);
        g.fill();
      }
    } else {
      g.fillStyle = "#2b3a55";
      g.beginPath();
      g.roundRect(22, 360, SW - 60, 124, 26);
      g.fill();
      g.fillStyle = "#ffffff";
      g.font = "700 31px sans-serif";
      let left = Math.floor(shown);
      text.forEach((line, i) => {
        const part = line.slice(0, Math.max(0, left));
        left -= line.length;
        g.fillText(part, 44, 410 + i * 44);
      });
      g.fillStyle = "rgba(180,200,230,0.7)";
      g.font = "500 17px sans-serif";
      g.fillText("10:47 PM", 44, 508);
    }
  }
  drawCrack(g, "rgba(220,230,245,0.55)");
}

export interface HomeRoomOpts {
  /** Door swing in radians (0 = shut, + opens inward). */
  door: number;
  /** POV phone: none / notification / thread. */
  phone: "none" | "notify" | "thread";
  typing: boolean;
  /** Characters of the message shown. */
  shown: number;
  /** 0..1 phone vibration jitter. */
  buzz: number;
}

export interface HomeRoom {
  group: THREE.Group;
  update: (frame: number, o: HomeRoomOpts) => void;
  dispose: () => void;
}

export function buildHomeRoom(): HomeRoom {
  const group = new THREE.Group();
  group.name = "itim3_home_room";
  group.position.copy(ROOM_O);
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(x: T) => {
    disposables.push(x);
    return x;
  };
  const trackSet = (s: PBRMapSet) => {
    track(s.map);
    track(s.roughnessMap);
    track(s.normalMap);
    return s;
  };

  const floorMat = std(trackSet(createConcreteFloorPBR(3, 3)), { roughness: 0.55, envMapIntensity: 0.8 });
  floorMat.color.set("#b9b2a4");
  const wallMat = std(trackSet(createPaintedWallPBR("#8fa58c", 1.5, 1.2)));
  const wallMat2 = std(trackSet(createPaintedWallPBR("#a89f86", 1.2, 1.0)));
  const woodSet = trackSet(createWoodPlankPBR("#6a4528", "#3a2414", 1, 1));
  const woodMat = std(woodSet, { roughness: 0.62 });
  const darkWood = std(woodSet, { roughness: 0.7 });
  darkWood.color.set("#7a6a5a");
  [floorMat, wallMat, wallMat2, woodMat, darkWood].forEach((m) => track(m));

  const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };

  // floor + ceiling
  const floor = new THREE.Mesh(track(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);
  box(W, 0.06, D, wallMat2, 0, H + 0.03, 0);
  // walls
  box(0.12, H, D, wallMat, -W / 2 - 0.06, H / 2, 0); // left
  box(0.12, H, D, wallMat, W / 2 + 0.06, H / 2, 0); // right
  box(W, H, 0.12, wallMat2, 0, H / 2, -D / 2 - 0.06); // back
  // front wall with door opening at DOOR_X (0.9 wide, 2.05 high)
  const dw = 0.92;
  const dh = 2.06;
  const fz = D / 2 + 0.06;
  const leftW = DOOR_X - dw / 2 + W / 2;
  box(leftW, H, 0.12, wallMat, -W / 2 + leftW / 2, H / 2, fz);
  const rightW = W / 2 - (DOOR_X + dw / 2);
  box(rightW, H, 0.12, wallMat, W / 2 - rightW / 2, H / 2, fz);
  box(dw, H - dh, 0.12, wallMat, DOOR_X, dh + (H - dh) / 2, fz);
  // door frame
  box(0.06, dh, 0.16, darkWood, DOOR_X - dw / 2 - 0.03, dh / 2, fz);
  box(0.06, dh, 0.16, darkWood, DOOR_X + dw / 2 + 0.03, dh / 2, fz);
  box(dw + 0.12, 0.06, 0.16, darkWood, DOOR_X, dh + 0.03, fz);
  // the door, hinged on the left jamb, swinging inward
  const hinge = new THREE.Group();
  hinge.position.set(DOOR_X - dw / 2, 0, fz - 0.04);
  group.add(hinge);
  const doorMesh = new THREE.Mesh(track(new THREE.BoxGeometry(dw - 0.02, dh - 0.02, 0.04)), woodMat);
  doorMesh.position.set((dw - 0.02) / 2, dh / 2, 0);
  doorMesh.castShadow = true;
  doorMesh.receiveShadow = true;
  hinge.add(doorMesh);
  const knob = new THREE.Mesh(track(new THREE.SphereGeometry(0.03, 12, 8)), track(new THREE.MeshStandardMaterial({ color: "#b89b5e", metalness: 0.9, roughness: 0.3 })));
  knob.position.set(dw - 0.1, 1.0, -0.04);
  hinge.add(knob);
  // the street outside the door: dark, a cold far lamp glow
  const outside = canvasTex(256, 512, (g) => {
    const gr = g.createRadialGradient(170, 120, 4, 170, 120, 260);
    gr.addColorStop(0, "#7d8db3");
    gr.addColorStop(0.25, "#2a3550");
    gr.addColorStop(1, "#04060b");
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 512);
    g.fillStyle = "#020306";
    g.fillRect(0, 380, 256, 132);
  });
  track(outside.tex);
  const outMat = track(new THREE.MeshBasicMaterial({ map: outside.tex, color: new THREE.Color(0.55, 0.55, 0.6) }));
  const outPlane = new THREE.Mesh(track(new THREE.PlaneGeometry(2.4, 3.0)), outMat);
  outPlane.position.set(DOOR_X, 1.3, fz + 1.4);
  outPlane.rotation.y = Math.PI;
  group.add(outPlane);
  const streetLight = new THREE.SpotLight("#9fb4e6", 9, 7, 0.5, 0.6, 1.6);
  streetLight.position.set(DOOR_X + 0.3, 2.4, fz + 1.2);
  streetLight.target.position.set(DOOR_X - 0.2, 0, fz - 1.5);
  group.add(streetLight, streetLight.target);

  // table + bag + jacket
  const tx = -0.3;
  const tz = -0.95;
  box(1.15, 0.045, 0.72, woodMat, tx, TABLE_Y - 0.022, tz);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.05, TABLE_Y - 0.045, 0.05, darkWood, tx + sx * 0.52, (TABLE_Y - 0.045) / 2, tz + sz * 0.31);
  // plastic table cloth (checked) as a thin plane
  const cloth = canvasTex(256, 256, (g) => {
    g.fillStyle = "#d9d2c0";
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "rgba(150,60,60,0.45)";
    for (let i = 0; i < 8; i++) {
      g.fillRect(i * 32, 0, 14, 256);
      g.fillRect(0, i * 32, 256, 14);
    }
  });
  track(cloth.tex);
  const clothMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(1.05, 0.64)), track(new THREE.MeshStandardMaterial({ map: cloth.tex, roughness: 0.4 })));
  clothMesh.rotation.x = -Math.PI / 2;
  clothMesh.position.set(tx, TABLE_Y + 0.002, tz);
  clothMesh.receiveShadow = true;
  group.add(clothMesh);
  const bag = buildBag();
  bag.group.visible = true;
  bag.group.position.set(tx - 0.18, TABLE_Y, tz);
  bag.group.rotation.y = 0.4;
  bag.group.scale.setScalar(0.85);
  bag.light.intensity = 0;
  group.add(bag.group);
  track(bag.mat);
  // folded faded jacket (stack of slightly offset slabs + collar + zipper line)
  // folded faded jacket: soft quilted cloth bundle (displaced, rounded) with collar, pockets, zipper
  const jacketTex = canvasTex(512, 512, (g) => {
    let seed = 12345;
    const rnd = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };
    g.fillStyle = "#6f715f";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2400; i++) {
      g.fillStyle = `rgba(${210 + rnd() * 40},${210 + rnd() * 40},190,0.05)`;
      g.fillRect(rnd() * 512, rnd() * 512, 3, 3);
    }
    // faded wash streaks
    for (let i = 0; i < 14; i++) {
      g.fillStyle = "rgba(235,232,210,0.06)";
      g.fillRect(rnd() * 512, 0, 18 + rnd() * 30, 512);
    }
    // collar band (top) folded over
    g.fillStyle = "#585a4b";
    g.beginPath();
    g.moveTo(90, 0);
    g.lineTo(422, 0);
    g.lineTo(380, 96);
    g.lineTo(256, 130);
    g.lineTo(132, 96);
    g.closePath();
    g.fill();
    g.strokeStyle = "#2f3029";
    g.lineWidth = 4;
    g.stroke();
    // zipper
    g.strokeStyle = "#3a3b33";
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(256, 130);
    g.lineTo(256, 512);
    g.stroke();
    g.strokeStyle = "#a9a58c";
    g.lineWidth = 2;
    g.setLineDash([6, 6]);
    g.beginPath();
    g.moveTo(256, 130);
    g.lineTo(256, 512);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = "#b8b39a";
    g.fillRect(248, 150, 16, 34);
    // pockets with flaps + stitch seams
    for (const x of [110, 300]) {
      g.strokeStyle = "#3b3c33";
      g.lineWidth = 4;
      g.strokeRect(x, 290, 104, 110);
      g.fillStyle = "#5f6152";
      g.fillRect(x, 290, 104, 30);
      g.strokeRect(x, 290, 104, 30);
    }
    g.strokeStyle = "rgba(40,40,34,0.6)";
    g.lineWidth = 3;
    g.setLineDash([8, 7]);
    g.strokeRect(14, 14, 484, 484);
    g.setLineDash([]);
  });
  track(jacketTex.tex);
  const jacketMat = track(new THREE.MeshStandardMaterial({ map: jacketTex.tex, roughness: 0.96 }));
  const jgeo = track(new THREE.BoxGeometry(0.42, 0.09, 0.34, 24, 4, 20));
  {
    const pos = jgeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      const ex = Math.abs(x) / 0.21;
      const ez = Math.abs(z) / 0.17;
      const edge = Math.max(ex, ez);
      // pillowy: round the top edges down, bulge the middle, soft folds
      if (y > 0) {
        y = y * (1 - 0.75 * Math.pow(edge, 5)) + 0.012 * Math.sin(x * 40) * Math.cos(z * 33) + 0.01 * (1 - edge);
      } else {
        y = -0.045;
      }
      x *= 1 - 0.06 * Math.pow(Math.max(0, y + 0.045) / 0.09, 2);
      z *= 1 - 0.06 * Math.pow(Math.max(0, y + 0.045) / 0.09, 2);
      pos.setXYZ(i, x, y + 0.045, z);
    }
    jgeo.computeVertexNormals();
  }
  const jacket = new THREE.Mesh(jgeo, jacketMat);
  jacket.castShadow = true;
  jacket.receiveShadow = true;
  // a sleeve folded across the top
  const sleeve = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.035, 0.3, 6, 12)), jacketMat);
  sleeve.rotation.z = Math.PI / 2;
  sleeve.rotation.y = 0.18;
  sleeve.scale.set(1, 1, 0.75);
  sleeve.position.set(0.0, 0.1, 0.1);
  sleeve.castShadow = true;
  jacket.add(sleeve);
  jacket.position.set(tx + 0.27, TABLE_Y, tz + 0.02);
  jacket.rotation.y = -0.15;
  group.add(jacket);

  // bare bulb on a cord
  const bulbY = 2.25;
  const cord = new THREE.Mesh(track(new THREE.CylinderGeometry(0.005, 0.005, H - bulbY)), track(new THREE.MeshStandardMaterial({ color: "#111" })));
  cord.position.set(tx, bulbY + (H - bulbY) / 2, tz);
  group.add(cord);
  const bulbMat = track(new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffcf8a", emissiveIntensity: 5 }));
  const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.045, 16, 12)), bulbMat);
  bulb.position.set(tx, bulbY - 0.03, tz);
  group.add(bulb);
  const bulbLight = new THREE.PointLight("#ffc988", 7, 7.5, 1.6);
  bulbLight.position.set(tx, bulbY - 0.1, tz);
  bulbLight.castShadow = true;
  bulbLight.shadow.mapSize.set(1024, 1024);
  bulbLight.shadow.bias = -0.001;
  group.add(bulbLight);

  // window with moonlight on the left wall
  const winZ = 0.2;
  box(0.04, 0.9, 0.05, darkWood, -W / 2 + 0.01, 1.5, winZ - 0.5);
  box(0.04, 0.9, 0.05, darkWood, -W / 2 + 0.01, 1.5, winZ + 0.5);
  box(0.04, 0.05, 1.05, darkWood, -W / 2 + 0.01, 1.95, winZ);
  box(0.04, 0.05, 1.05, darkWood, -W / 2 + 0.01, 1.05, winZ);
  box(0.04, 0.9, 0.03, darkWood, -W / 2 + 0.01, 1.5, winZ);
  const glass = new THREE.Mesh(track(new THREE.PlaneGeometry(1.0, 0.88)), track(new THREE.MeshStandardMaterial({ color: "#000", emissive: "#2a3d66", emissiveIntensity: 0.9, roughness: 0.1 })));
  glass.rotation.y = Math.PI / 2;
  glass.position.set(-W / 2 + 0.005, 1.5, winZ);
  group.add(glass);
  const moon = new THREE.SpotLight("#7f9ad6", 6, 6, 0.55, 0.7, 1.4);
  moon.position.set(-W / 2 - 0.4, 2.2, winZ);
  moon.target.position.set(0.3, 0, winZ + 0.2);
  group.add(moon, moon.target);

  // wall clock (10:47) on the back wall, calendar, cabinet, monobloc chair
  const clock = canvasTex(256, 256, (g) => {
    g.fillStyle = "#efe9dc";
    g.beginPath();
    g.arc(128, 128, 124, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#2a2a2a";
    g.lineWidth = 10;
    g.stroke();
    g.fillStyle = "#222";
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.fillRect(128 + Math.sin(a) * 100 - 4, 128 - Math.cos(a) * 100 - 4, 8, 8);
    }
    const hand = (a: number, len: number, w: number) => {
      g.lineWidth = w;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(128, 128);
      g.lineTo(128 + Math.sin(a) * len, 128 - Math.cos(a) * len);
      g.stroke();
    };
    hand(((10 + 47 / 60) / 12) * Math.PI * 2, 58, 9);
    hand((47 / 60) * Math.PI * 2, 92, 6);
  });
  track(clock.tex);
  const clockMesh = new THREE.Mesh(track(new THREE.CircleGeometry(0.17, 40)), track(new THREE.MeshStandardMaterial({ map: clock.tex, roughness: 0.5 })));
  clockMesh.position.set(0.55, 1.95, -D / 2 + 0.005);
  group.add(clockMesh);
  const cal = canvasTex(256, 360, (g) => {
    g.fillStyle = "#f2efe6";
    g.fillRect(0, 0, 256, 360);
    g.fillStyle = "#a3282b";
    g.fillRect(0, 0, 256, 70);
    g.fillStyle = "#fff";
    g.font = "800 34px sans-serif";
    g.textAlign = "center";
    g.fillText("NOBYEMBRE", 128, 48);
    g.fillStyle = "#333";
    g.font = "600 20px sans-serif";
    for (let d = 1; d <= 30; d++) {
      const c = (d + 6) % 7;
      const r = Math.floor((d + 6) / 7);
      g.fillText(String(d), 22 + c * 35, 100 + r * 46);
    }
    g.strokeStyle = "#a3282b";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(22 + ((20 + 6) % 7) * 35, 100 + Math.floor((20 + 6) / 7) * 46 - 7, 17, 0, Math.PI * 2);
    g.stroke();
  });
  track(cal.tex);
  const calMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(0.34, 0.48)), track(new THREE.MeshStandardMaterial({ map: cal.tex, roughness: 0.8 })));
  calMesh.position.set(-0.95, 1.6, -D / 2 + 0.005);
  group.add(calMesh);
  box(0.9, 1.1, 0.42, darkWood, 1.1, 0.55, -D / 2 + 0.22);
  const chairMat = track(new THREE.MeshStandardMaterial({ color: "#d8d4c8", roughness: 0.45 }));
  box(0.42, 0.04, 0.42, chairMat, tx - 0.05, 0.44, tz + 0.62);
  box(0.42, 0.42, 0.04, chairMat, tx - 0.05, 0.66, tz + 0.84);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.04, 0.44, 0.04, chairMat, tx - 0.05 + sx * 0.18, 0.22, tz + 0.62 + sz * 0.18);

  // ---------- POV phone with the message ----------
  const ms = canvasTex(SW, SH, (g) => drawMessageScreen(g, "notify", false, 0));
  track(ms.tex);
  const msCtx = ms.canvas.getContext("2d")!;
  const phone = new THREE.Group();
  const body = new THREE.Mesh(track(new THREE.BoxGeometry(0.074, 0.009, 0.154)), track(new THREE.MeshPhysicalMaterial({ color: "#2a2d34", metalness: 0.6, roughness: 0.32, clearcoat: 0.5 })));
  phone.add(body);
  const scrMat = track(new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffffff", emissiveMap: ms.tex, emissiveIntensity: 1.0, roughness: 0.3 }));
  const scr = new THREE.Mesh(track(new THREE.PlaneGeometry(0.068, 0.146)), scrMat);
  scr.rotation.x = -Math.PI / 2;
  scr.position.y = 0.0049;
  phone.add(scr);
  const phoneBase = new THREE.Vector3(0.2, 1.12, -0.5);
  phone.position.copy(phoneBase);
  phone.rotation.set(Math.PI / 2 - 0.55, 0, 0);
  group.add(phone);
  const phoneLight = new THREE.PointLight("#9fc4ff", 0.25, 1.2, 2);
  phoneLight.position.set(phoneBase.x + 0.2, phoneBase.y + 0.3, phoneBase.z - 0.1);
  group.add(phoneLight);
  let lastKey = "";

  const update = (frame: number, o: HomeRoomOpts) => {
    hinge.rotation.y = o.door;
    phone.visible = o.phone !== "none";
    phoneLight.visible = phone.visible;
    if (phone.visible) {
      const key = `${o.phone}|${o.typing}|${Math.floor(o.shown)}`;
      if (key !== lastKey) {
        lastKey = key;
        drawMessageScreen(msCtx, o.phone === "notify" ? "notify" : "thread", o.typing, o.shown);
        ms.tex.needsUpdate = true;
      }
      const j = (k: number) => Math.sin(frame * k) * o.buzz;
      phone.position.set(phoneBase.x + j(9.7) * 0.003, phoneBase.y + j(12.1) * 0.002, phoneBase.z);
    }
    // the bulb hums, very slightly unsteady
    bulbLight.intensity = 7 * (0.96 + 0.04 * Math.sin(frame * 0.37) * Math.sin(frame * 0.11));
  };

  return {
    group,
    update,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
