// Barangay hall at night (interior) + the street outside with a sodium lamp post.
// Strict visual split: every 3D surface is PBR (albedo + roughness + normal), ZERO world outlines.
// Coordinates: floor y=0, room x[-3,3] z[-3,4.5], front (street) wall at z=-3 (outer face z=-3.2).
import * as THREE from "three";
import {
  createCinderBlockPBR,
  createConcreteFloorPBR,
  createPaintedWallPBR,
  createWoodPlankPBR,
  PBRMapSet,
} from "../../scenes/pbrTextures";
import {
  ClassPhotoState,
  mulberry,
  paintCalendar,
  paintChildPhoto,
  paintClassBack,
  paintClassPhoto,
  paintFillerPhoto,
  paintNotice,
  paintSign,
  paintWallSpiral,
  paintWellPhoto,
  paintWetBack,
  paintWetPhoto,
  spiral,
} from "./photos";

export const ROOM = { x0: -3, x1: 3, z0: -3, z1: 4.5, h: 3.2, wallT: 0.2 };
export const WINDOW = { x0: -0.35, x1: 1.15, y0: 1.0, y1: 2.1 };
export const DOOR = { x0: -2.45, x1: -1.5, h: 2.1 };
export const TABLE = { cx: 0.3, cz: -0.6, w: 1.7, d: 0.95, top: 0.78 };
export const LAMP = { x: -1.85, z: -7.25, h: 4.3 };
export const CLASS_PHOTO = { x: 0.25, z: -0.5, w: 0.26, d: 0.187 };
export const CHILD_PHOTO = { x: -0.28, z: -0.58, w: 0.15, d: 0.107 };
export const WET_PHOTO = { x: -1.97, z: -2.78, w: 0.15, d: 0.107 };
export const BOX = { x: 0.88, z: -0.72, w: 0.44, d: 0.3, h: 0.17 };
export const WELL_PHOTO = { x: 0.88, z: -0.72, w: 0.15, d: 0.107 };

export interface PhotoProp {
  group: THREE.Group;
  front: THREE.Mesh;
  back?: THREE.Mesh;
  baseY: number;
  setFlip: (p: number) => void;
}

export interface HallWorld {
  group: THREE.Group;
  keyLightPos: THREE.Vector3;
  lampLightPos: THREE.Vector3;
  interiorKey: THREE.DirectionalLight;
  interiorFill: THREE.PointLight;
  tubeMat: THREE.MeshStandardMaterial;
  hemi: THREE.HemisphereLight;
  warmLight: THREE.PointLight;
  lampSpot: THREE.SpotLight;
  moonSpot: THREE.SpotLight;
  doorPivot: THREE.Group;
  classPhoto: PhotoProp;
  childPhoto: PhotoProp;
  wetPhoto: PhotoProp;
  wellPhoto: PhotoProp;
  tableBox: THREE.Group;
  cabinetBox: THREE.Group;
  cabinetDoor: THREE.Group;
  spiralGlow: THREE.Mesh;
  extras: THREE.Object3D[];
  setClassPhoto: (st: ClassPhotoState) => void;
  dispose: () => void;
}

const disposables: Array<{ dispose: () => void }> = [];
const track = <T extends { dispose: () => void }>(x: T) => {
  disposables.push(x);
  return x;
};

function pbrMat(set: PBRMapSet, opts: THREE.MeshStandardMaterialParameters = {}, normalScale = 0.7) {
  track(set.map);
  track(set.roughnessMap);
  track(set.normalMap);
  return track(
    new THREE.MeshStandardMaterial({
      map: set.map,
      roughnessMap: set.roughnessMap,
      normalMap: set.normalMap,
      normalScale: new THREE.Vector2(normalScale, normalScale),
      ...opts,
    })
  );
}

function canvasTex(c: HTMLCanvasElement, aniso = 8) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return track(t);
}

/** Paper grain normal/roughness so photo props read as physical paper under raking light. */
let paperRough: THREE.CanvasTexture | null = null;
function getPaperRough(): THREE.CanvasTexture {
  if (paperRough) return paperRough;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = mulberry(8);
  const img = g.createImageData(128, 128);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 150 + r() * 70;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  paperRough = new THREE.CanvasTexture(c);
  paperRough.wrapS = paperRough.wrapT = THREE.RepeatWrapping;
  paperRough.repeat.set(3, 3);
  return paperRough;
}

function makePhoto(
  front: HTMLCanvasElement,
  back: HTMLCanvasElement | null,
  w: number,
  d: number,
  x: number,
  y: number,
  z: number,
  rotY = 0,
  wet = false
): PhotoProp {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;
  const pivot = new THREE.Group();
  group.add(pivot);
  const fg = new THREE.PlaneGeometry(w, d);
  fg.rotateX(-Math.PI / 2);
  fg.translate(0, 0.0012, 0);
  const frontMat = track(
    new THREE.MeshStandardMaterial({
      map: canvasTex(front),
      roughness: wet ? 0.18 : 0.62,
      roughnessMap: getPaperRough(),
      metalness: 0,
    })
  );
  const frontMesh = new THREE.Mesh(track(fg), frontMat);
  frontMesh.receiveShadow = true;
  pivot.add(frontMesh);
  let backMesh: THREE.Mesh | undefined;
  if (back) {
    const bg = new THREE.PlaneGeometry(w, d);
    bg.rotateX(Math.PI / 2);
    bg.rotateY(Math.PI);
    bg.translate(0, -0.0012, 0);
    const bm = track(
      new THREE.MeshStandardMaterial({ map: canvasTex(back), roughness: wet ? 0.25 : 0.8, roughnessMap: getPaperRough() })
    );
    backMesh = new THREE.Mesh(track(bg), bm);
    backMesh.receiveShadow = true;
    pivot.add(backMesh);
  }
  const baseY = y;
  return {
    group,
    front: frontMesh,
    back: backMesh,
    baseY,
    setFlip: (p: number) => {
      const k = Math.max(0, Math.min(1, p));
      pivot.rotation.z = Math.PI * k;
      group.position.y = baseY + Math.sin(Math.PI * k) * 0.07;
    },
  };
}

function box(
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  cast = true,
  receive = true
) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  disposables.push(m.geometry);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

export function buildHallWorld(): HallWorld {
  const group = new THREE.Group();
  group.name = "barangay_hall_world";
  const extras: THREE.Object3D[] = [];

  // ---------------------------------------------------------------- materials
  const floorTile = createConcreteFloorPBR(5, 6);
  const floorMat = pbrMat(floorTile, { color: "#a9a197", roughness: 0.78 }, 0.22);
  const creamWall = pbrMat(createPaintedWallPBR("#d9cfb4", 3, 2), { roughness: 0.88 }, 0.5);
  const greenWain = pbrMat(createPaintedWallPBR("#4f6e5a", 3, 1), { roughness: 0.6 }, 0.6);
  const facadeMat = pbrMat(createCinderBlockPBR("#8c9590", 4, 2), { roughness: 0.9 }, 0.9);
  const tableWood = pbrMat(createWoodPlankPBR("#7a5232", "#3c2414", 2, 1), { roughness: 0.55 }, 0.8);
  const darkWood = pbrMat(createWoodPlankPBR("#4b321f", "#24160c", 2, 2), { roughness: 0.6 }, 0.9);
  const boxWood = pbrMat(createWoodPlankPBR("#6a4a2c", "#2a1a0e", 1, 1), { roughness: 0.75 }, 1.0);
  const asphalt = pbrMat(createConcreteFloorPBR(10, 10), { color: "#3a3d42", roughness: 0.55 }, 0.35);
  const metalGreen = track(new THREE.MeshStandardMaterial({ color: "#56675f", roughness: 0.45, metalness: 0.55 }));
  const ironMat = track(new THREE.MeshStandardMaterial({ color: "#23262a", roughness: 0.5, metalness: 0.7 }));
  const ceilMat = track(new THREE.MeshStandardMaterial({ color: "#cfc8b6", roughness: 0.92 }));
  const plasticWhite = track(new THREE.MeshStandardMaterial({ color: "#e4e2dc", roughness: 0.38 }));
  const dust = track(new THREE.MeshStandardMaterial({ color: "#8a7b66", roughness: 0.95 }));

  // ---------------------------------------------------------------- floor + ceiling + roof
  const floor = new THREE.Mesh(track(new THREE.PlaneGeometry(6, 7.5)), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 0.75);
  floor.receiveShadow = true;
  group.add(floor);

  const ceiling = new THREE.Mesh(track(new THREE.PlaneGeometry(6, 7.5)), ceilMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, ROOM.h, 0.75);
  group.add(ceiling);

  // ---------------------------------------------------------------- walls (inner cream, green wainscot)
  const T = ROOM.wallT;
  const zf = ROOM.z0 - T / 2; // front wall centre z
  const H = ROOM.h;
  const addWall = (m: THREE.Mesh) => {
    m.castShadow = false;
    group.add(m);
    return m;
  };
  // side + back walls
  addWall(box(T, H, 7.5, creamWall, ROOM.x0 - T / 2, H / 2, 0.75, false));
  addWall(box(T, H, 7.5, creamWall, ROOM.x1 + T / 2, H / 2, 0.75, false));
  addWall(box(6.4, H, T, creamWall, 0, H / 2, ROOM.z1 + T / 2, false));
  // front wall around door + window (inner face cream)
  const seg = (x0: number, x1: number, y0: number, y1: number) =>
    addWall(box(x1 - x0, y1 - y0, T, creamWall, (x0 + x1) / 2, (y0 + y1) / 2, zf, false));
  seg(ROOM.x0, DOOR.x0, 0, H);
  seg(DOOR.x0, DOOR.x1, DOOR.h, H);
  seg(DOOR.x1, WINDOW.x0, 0, H);
  seg(WINDOW.x0, WINDOW.x1, 0, WINDOW.y0);
  seg(WINDOW.x0, WINDOW.x1, WINDOW.y1, H);
  seg(WINDOW.x1, ROOM.x1, 0, H);
  // wainscot panels (1.0 m) on the inner faces
  const wh = 1.0;
  const wain = (w: number, x: number, z: number, rotY = 0) => {
    const m = box(w, wh, 0.012, greenWain, x, wh / 2, z, false);
    m.rotation.y = rotY;
    group.add(m);
  };
  wain(DOOR.x0 - ROOM.x0, (ROOM.x0 + DOOR.x0) / 2, ROOM.z0 + 0.007);
  wain(WINDOW.x0 - DOOR.x1, (DOOR.x1 + WINDOW.x0) / 2, ROOM.z0 + 0.007);
  wain(WINDOW.x1 - WINDOW.x0, (WINDOW.x0 + WINDOW.x1) / 2, ROOM.z0 + 0.007);
  wain(ROOM.x1 - WINDOW.x1, (WINDOW.x1 + ROOM.x1) / 2, ROOM.z0 + 0.007);
  wain(7.5, ROOM.x0 + 0.007, 0.75, Math.PI / 2);
  wain(7.5, ROOM.x1 - 0.007, 0.75, Math.PI / 2);
  wain(6, 0, ROOM.z1 - 0.007);
  // dado rail
  const railMat = track(new THREE.MeshStandardMaterial({ color: "#3a4f42", roughness: 0.5 }));
  group.add(box(6, 0.04, 0.03, railMat, 0, wh, ROOM.z0 + 0.015, false));
  group.add(box(0.03, 0.04, 7.5, railMat, ROOM.x0 + 0.015, wh, 0.75, false));
  group.add(box(0.03, 0.04, 7.5, railMat, ROOM.x1 - 0.015, wh, 0.75, false));

  // ---------------------------------------------------------------- exterior facade (outer skin, eave, sign)
  const zo = ROOM.z0 - T - 0.02; // outer skin centre
  const outer = (x0: number, x1: number, y0: number, y1: number) =>
    addWall(box(x1 - x0, y1 - y0, 0.04, facadeMat, (x0 + x1) / 2, (y0 + y1) / 2, zo, false));
  outer(-4.2, DOOR.x0, 0, 3.6);
  outer(DOOR.x0, DOOR.x1, DOOR.h, 3.6);
  outer(DOOR.x1, WINDOW.x0, 0, 3.6);
  outer(WINDOW.x0, WINDOW.x1, 0, WINDOW.y0);
  outer(WINDOW.x0, WINDOW.x1, WINDOW.y1, 3.6);
  outer(WINDOW.x1, 4.2, 0, 3.6);
  const eaveMat = track(new THREE.MeshStandardMaterial({ color: "#5b4636", roughness: 0.7 }));
  group.add(box(8.8, 0.16, 1.1, eaveMat, 0, 3.62, ROOM.z0 - 0.7, false));
  const roofMat = track(new THREE.MeshStandardMaterial({ color: "#6f3a2c", roughness: 0.55, metalness: 0.3 }));
  const roof = box(8.8, 0.08, 9.2, roofMat, 0, 3.95, 0.75, false);
  roof.rotation.x = 0.06;
  group.add(roof);
  // plinth
  const plinthMat = track(new THREE.MeshStandardMaterial({ color: "#4e5350", roughness: 0.85 }));
  group.add(box(8.4, 0.3, 0.1, plinthMat, 0, 0.15, ROOM.z0 - T - 0.07, false));
  // sign above door: unlit face so it stays readable at night
  const signTex = canvasTex(paintSign("BULWAGANG PAMBARANGAY"));
  const signMat = track(new THREE.MeshBasicMaterial({ map: signTex, color: new THREE.Color(0.42, 0.42, 0.45) }));
  const sign = new THREE.Mesh(track(new THREE.PlaneGeometry(2.6, 0.48)), signMat);
  sign.position.set(-0.7, 2.75, zo - 0.03);
  sign.rotation.y = Math.PI;
  group.add(sign);

  // ---------------------------------------------------------------- window (frame, glass, iron grill, curtain)
  const wcx = (WINDOW.x0 + WINDOW.x1) / 2;
  const wcy = (WINDOW.y0 + WINDOW.y1) / 2;
  const ww = WINDOW.x1 - WINDOW.x0;
  const whh = WINDOW.y1 - WINDOW.y0;
  const frameW = darkWood;
  group.add(box(ww + 0.12, 0.08, 0.26, frameW, wcx, WINDOW.y0 - 0.02, zf, false));
  group.add(box(ww + 0.12, 0.06, 0.24, frameW, wcx, WINDOW.y1 + 0.02, zf, false));
  group.add(box(0.06, whh, 0.24, frameW, WINDOW.x0 - 0.02, wcy, zf, false));
  group.add(box(0.06, whh, 0.24, frameW, WINDOW.x1 + 0.02, wcy, zf, false));
  group.add(box(0.04, whh, 0.05, frameW, wcx, wcy, zf - 0.03, false));
  const glassMat = track(
    new THREE.MeshStandardMaterial({
      color: "#9fb4c8",
      roughness: 0.06,
      metalness: 0.2,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    })
  );
  const glass = new THREE.Mesh(track(new THREE.PlaneGeometry(ww, whh)), glassMat);
  glass.position.set(wcx, wcy, zf - 0.02);
  glass.renderOrder = 4;
  group.add(glass);
  // decorative iron grill (outside)
  for (let i = 1; i < 6; i++) {
    group.add(box(0.018, whh, 0.018, ironMat, WINDOW.x0 + (ww * i) / 6, wcy, zo - 0.06, false));
  }
  for (let i = 1; i < 3; i++) {
    group.add(box(ww, 0.018, 0.018, ironMat, wcx, WINDOW.y0 + (whh * i) / 3, zo - 0.06, false));
  }
  // half curtain inside (faded floral fabric colour)
  const curtainMat = track(
    new THREE.MeshStandardMaterial({ color: "#a2645a", roughness: 0.9, side: THREE.DoubleSide })
  );
  const curtainGeo = new THREE.PlaneGeometry(0.42, whh + 0.1, 12, 1);
  const pos = curtainGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 40) * 0.025);
  curtainGeo.computeVertexNormals();
  track(curtainGeo);
  for (const cx of [WINDOW.x0 + 0.12, WINDOW.x1 - 0.12]) {
    const cm = new THREE.Mesh(curtainGeo, curtainMat);
    cm.position.set(cx, wcy + 0.02, ROOM.z0 + 0.06);
    cm.castShadow = true;
    group.add(cm);
  }

  // ---------------------------------------------------------------- door (hinged at x0, opens inward)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(DOOR.x0, 0, zf);
  const doorW = DOOR.x1 - DOOR.x0;
  const doorLeaf = box(doorW - 0.02, DOOR.h - 0.02, 0.05, darkWood, doorW / 2, DOOR.h / 2, 0.06, true);
  doorPivot.add(doorLeaf);
  // raised panels
  for (const py of [0.55, 1.45]) {
    doorPivot.add(box(doorW * 0.62, 0.6, 0.02, tableWood, doorW / 2, py, 0.095, false));
  }
  const knobMat = track(new THREE.MeshStandardMaterial({ color: "#b58b45", metalness: 0.85, roughness: 0.3 }));
  const knob = new THREE.Mesh(track(new THREE.SphereGeometry(0.035, 16, 12)), knobMat);
  knob.position.set(doorW - 0.1, 1.0, 0.11);
  doorPivot.add(knob);
  group.add(doorPivot);
  // door frame
  group.add(box(0.08, DOOR.h, 0.26, frameW, DOOR.x0 - 0.03, DOOR.h / 2, zf, false));
  group.add(box(0.08, DOOR.h, 0.26, frameW, DOOR.x1 + 0.03, DOOR.h / 2, zf, false));
  group.add(box(doorW + 0.14, 0.08, 0.26, frameW, (DOOR.x0 + DOOR.x1) / 2, DOOR.h + 0.03, zf, false));
  // threshold puddle (glossy dark) where the wet photo lies
  const puddleMat = track(
    new THREE.MeshStandardMaterial({ color: "#1c232c", roughness: 0.04, metalness: 0.4, transparent: true, opacity: 0.75 })
  );
  const puddle = new THREE.Mesh(track(new THREE.CircleGeometry(0.34, 28)), puddleMat);
  puddle.rotation.x = -Math.PI / 2;
  puddle.scale.set(1.2, 0.8, 1);
  puddle.position.set(WET_PHOTO.x + 0.05, 0.002, WET_PHOTO.z - 0.08);
  group.add(puddle);
  const outPuddle = new THREE.Mesh(puddle.geometry, puddleMat);
  outPuddle.rotation.x = -Math.PI / 2;
  outPuddle.scale.set(2.4, 1.3, 1);
  outPuddle.position.set(-1.6, 0.004, -4.6);
  group.add(outPuddle);

  // ---------------------------------------------------------------- fluorescent fixture
  const tubeMat = track(
    new THREE.MeshStandardMaterial({ color: "#f4f8ff", emissive: "#dfeeff", emissiveIntensity: 3.2, roughness: 0.3 })
  );
  const housingMat = track(new THREE.MeshStandardMaterial({ color: "#d8d8d2", roughness: 0.5, metalness: 0.3 }));
  group.add(box(1.32, 0.05, 0.22, housingMat, TABLE.cx, ROOM.h - 0.04, TABLE.cz, false));
  for (const dz of [-0.05, 0.05]) {
    const tube = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, 1.22, 12)), tubeMat);
    tube.rotation.z = Math.PI / 2;
    tube.position.set(TABLE.cx, ROOM.h - 0.09, TABLE.cz + dz);
    group.add(tube);
  }

  // ---------------------------------------------------------------- table, chairs, box, photos
  const tbl = new THREE.Group();
  tbl.add(box(TABLE.w, 0.05, TABLE.d, tableWood, 0, TABLE.top - 0.025, 0));
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) tbl.add(box(0.06, TABLE.top - 0.05, 0.06, darkWood, sx * (TABLE.w / 2 - 0.08), (TABLE.top - 0.05) / 2, sz * (TABLE.d / 2 - 0.08)));
  tbl.add(box(TABLE.w - 0.2, 0.08, 0.03, darkWood, 0, TABLE.top - 0.09, TABLE.d / 2 - 0.08));
  tbl.position.set(TABLE.cx, 0, TABLE.cz);
  group.add(tbl);

  // ledger / talaan
  const ledgerMat = track(new THREE.MeshStandardMaterial({ color: "#2f4a6a", roughness: 0.7 }));
  const ledger = box(0.24, 0.035, 0.32, ledgerMat, -0.4, TABLE.top + 0.018, -0.85);
  ledger.rotation.y = 0.35;
  group.add(ledger);
  const pageMat = track(new THREE.MeshStandardMaterial({ color: "#e8e0cc", roughness: 0.85 }));
  const pages = box(0.22, 0.03, 0.3, pageMat, -0.4, TABLE.top + 0.02, -0.85);
  pages.rotation.y = 0.35;
  pages.position.x += 0.008;
  group.add(pages);

  // monobloc chairs
  const chair = (x: number, z: number, ry: number) => {
    const c = new THREE.Group();
    c.add(box(0.44, 0.04, 0.42, plasticWhite, 0, 0.44, 0));
    const back = box(0.42, 0.42, 0.035, plasticWhite, 0, 0.68, -0.2);
    back.rotation.x = -0.12;
    c.add(back);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const l = box(0.035, 0.44, 0.035, plasticWhite, sx * 0.19, 0.22, sz * 0.18);
      l.rotation.z = sx * 0.06;
      c.add(l);
    }
    c.position.set(x, 0, z);
    c.rotation.y = ry;
    group.add(c);
    return c;
  };
  chair(-0.9, -1.45, 0.3);
  chair(1.75, 0.2, -1.9);
  chair(-2.4, 1.6, 1.2);

  // wooden photo box (on table, lid open)
  const makeBox = () => {
    const g = new THREE.Group();
    const t = 0.012;
    g.add(box(BOX.w, t, BOX.d, boxWood, 0, t / 2, 0));
    g.add(box(BOX.w, BOX.h, t, boxWood, 0, BOX.h / 2, BOX.d / 2 - t / 2));
    g.add(box(BOX.w, BOX.h, t, boxWood, 0, BOX.h / 2, -BOX.d / 2 + t / 2));
    g.add(box(t, BOX.h, BOX.d, boxWood, BOX.w / 2 - t / 2, BOX.h / 2, 0));
    g.add(box(t, BOX.h, BOX.d, boxWood, -BOX.w / 2 + t / 2, BOX.h / 2, 0));
    // photo stack inside
    const stackMat = track(new THREE.MeshStandardMaterial({ color: "#d8ccb0", roughness: 0.8 }));
    g.add(box(BOX.w - 0.05, 0.1, BOX.d - 0.05, stackMat, 0, 0.06, 0, false));
    // lid hinged open at the back
    const lid = new THREE.Group();
    lid.position.set(0, BOX.h, -BOX.d / 2);
    lid.add(box(BOX.w + 0.01, 0.014, BOX.d + 0.01, boxWood, 0, 0, -BOX.d / 2));
    lid.rotation.x = -1.95;
    g.add(lid);
    // brass latch
    g.add(box(0.05, 0.035, 0.006, knobMat, 0, BOX.h - 0.03, BOX.d / 2 + 0.004, false));
    return g;
  };
  const tableBox = makeBox();
  tableBox.position.set(BOX.x, TABLE.top, BOX.z);
  tableBox.rotation.y = -0.12;
  group.add(tableBox);

  const fillerPhotos: THREE.Object3D[] = [];
  [
    [0.62, -0.28, 0.4],
    [1.02, -0.32, -0.3],
    [-0.05, -0.9, 0.2],
    [0.55, -0.95, -0.5],
  ].forEach(([x, z, ry], i) => {
    const p = makePhoto(paintFillerPhoto(300 + i * 7), null, 0.13, 0.094, x, TABLE.top + 0.001 + i * 0.0004, z, ry);
    group.add(p.group);
    fillerPhotos.push(p.group);
  });

  const childPhoto = makePhoto(paintChildPhoto(), null, CHILD_PHOTO.w, CHILD_PHOTO.d, CHILD_PHOTO.x, TABLE.top + 0.003, CHILD_PHOTO.z, 0);
  group.add(childPhoto.group);

  // class photo with live-updating front canvas (13th face + spiral)
  const classCanvas = document.createElement("canvas");
  classCanvas.width = 1800;
  classCanvas.height = 1290;
  const classCtx = classCanvas.getContext("2d", { willReadFrequently: true })!;
  const paintClass = (st: ClassPhotoState) => {
    classCtx.setTransform(1.5, 0, 0, 1.5, 0, 0);
    paintClassPhoto(classCtx, 1200, 860, st);
    classCtx.setTransform(1, 0, 0, 1, 0, 0);
  };
  paintClass({ thirteen: false, spiral: 0 });
  const classPhoto = makePhoto(classCanvas, paintClassBack(), CLASS_PHOTO.w, CLASS_PHOTO.d, CLASS_PHOTO.x, TABLE.top + 0.004, CLASS_PHOTO.z, 0);
  group.add(classPhoto.group);
  const classTex = (classPhoto.front.material as THREE.MeshStandardMaterial).map as THREE.CanvasTexture;
  let lastClassKey = "";
  const setClassPhoto = (st: ClassPhotoState) => {
    const key = `${st.thirteen ? 1 : 0}|${Math.round(st.spiral * 60)}`;
    if (key === lastClassKey) return;
    lastClassKey = key;
    paintClass(st);
    classTex.needsUpdate = true;
  };

  // glowing spiral overlay for the blackout (additive, sits on the class photo)
  const glowC = document.createElement("canvas");
  glowC.width = 600;
  glowC.height = 430;
  const gctx = glowC.getContext("2d")!;
  spiral(gctx, 300, 202, 360, 7, 1, "rgba(170,220,255,1)", 5);
  const glowMat = track(
    new THREE.MeshBasicMaterial({
      map: canvasTex(glowC),
      color: new THREE.Color(2.6, 3.0, 3.4),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const glowGeo = track(new THREE.PlaneGeometry(CLASS_PHOTO.w, CLASS_PHOTO.d));
  glowGeo.rotateX(-Math.PI / 2);
  const spiralGlow = new THREE.Mesh(glowGeo, glowMat);
  spiralGlow.position.set(CLASS_PHOTO.x, TABLE.top + 0.0075, CLASS_PHOTO.z);
  spiralGlow.renderOrder = 6;
  group.add(spiralGlow);

  // the future photo (at the old well), lying on top of the stack inside the box
  const wellPhoto = makePhoto(paintWellPhoto(), null, WELL_PHOTO.w, WELL_PHOTO.d, WELL_PHOTO.x, TABLE.top + 0.115, WELL_PHOTO.z, -0.12);
  group.add(wellPhoto.group);

  // wet photo on the threshold
  const wetPhoto = makePhoto(paintWetPhoto(), paintWetBack(), WET_PHOTO.w, WET_PHOTO.d, WET_PHOTO.x, 0.004, WET_PHOTO.z, 0, true);
  group.add(wetPhoto.group);

  // ---------------------------------------------------------------- cabinet (corner), with the box inside
  const cab = new THREE.Group();
  const cw = 0.92;
  const chh = 1.9;
  const cd = 0.5;
  cab.add(box(cw, chh, 0.03, metalGreen, 0, chh / 2, -cd / 2));
  cab.add(box(0.03, chh, cd, metalGreen, -cw / 2, chh / 2, 0));
  cab.add(box(0.03, chh, cd, metalGreen, cw / 2, chh / 2, 0));
  cab.add(box(cw, 0.03, cd, metalGreen, 0, chh, 0));
  cab.add(box(cw, 0.03, cd, metalGreen, 0, 0.06, 0));
  for (const sy of [0.62, 1.22]) cab.add(box(cw - 0.04, 0.02, cd - 0.04, metalGreen, 0, sy, 0));
  // folders
  const folderCols = ["#c7a24a", "#8a3b30", "#4a6a8a", "#d8cfb4"];
  for (let i = 0; i < 9; i++) {
    const fm = track(new THREE.MeshStandardMaterial({ color: folderCols[i % 4], roughness: 0.8 }));
    cab.add(box(0.03, 0.28, 0.3, fm, -0.38 + i * 0.045, 1.38, 0));
  }
  const cabinetBox = makeBox();
  cabinetBox.position.set(0.05, 0.64, 0);
  cabinetBox.scale.setScalar(0.95);
  cab.add(cabinetBox);
  // dust layer on the box lid area
  cab.add(box(0.4, 0.004, 0.26, dust, 0.05, 0.64 + BOX.h * 0.95 + 0.005, 0, false));
  // doors (left fixed closed, right hinged open)
  const cabinetDoor = new THREE.Group();
  cabinetDoor.position.set(cw / 2, 0, cd / 2);
  cabinetDoor.add(box(cw / 2, chh - 0.08, 0.025, metalGreen, -cw / 4, chh / 2, 0));
  cab.add(cabinetDoor);
  cab.add(box(cw / 2, chh - 0.08, 0.025, metalGreen, -cw / 4, chh / 2, cd / 2));
  cab.position.set(2.42, 0, ROOM.z0 + cd / 2 + 0.04);
  cab.rotation.y = -0.35;
  group.add(cab);

  // ---------------------------------------------------------------- wall dressing
  const spiralMat = track(
    new THREE.MeshStandardMaterial({ map: canvasTex(paintWallSpiral()), transparent: true, roughness: 0.9, depthWrite: false })
  );
  const wallSpiral = new THREE.Mesh(track(new THREE.PlaneGeometry(0.95, 0.95)), spiralMat);
  wallSpiral.position.set(1.72, 2.5, ROOM.z0 + 0.012);
  group.add(wallSpiral);

  const board = new THREE.Group();
  board.add(box(1.3, 0.9, 0.03, track(new THREE.MeshStandardMaterial({ color: "#8a6a44", roughness: 0.9 })), 0, 0, 0, false));
  for (let i = 0; i < 4; i++) {
    const nm = track(new THREE.MeshStandardMaterial({ map: canvasTex(paintNotice(i)), roughness: 0.85 }));
    const n = new THREE.Mesh(track(new THREE.PlaneGeometry(0.24, 0.31)), nm);
    n.position.set(-0.45 + i * 0.3, (i % 2) * 0.12 - 0.05, 0.02);
    n.rotation.z = (i - 1.5) * 0.04;
    board.add(n);
  }
  board.position.set(ROOM.x0 + 0.03, 1.75, -0.6);
  board.rotation.y = Math.PI / 2;
  group.add(board);

  const calMat = track(new THREE.MeshStandardMaterial({ map: canvasTex(paintCalendar()), roughness: 0.8 }));
  const cal = new THREE.Mesh(track(new THREE.PlaneGeometry(0.3, 0.42)), calMat);
  cal.position.set(-1.0, 1.75, ROOM.z0 + 0.015);
  group.add(cal);

  // wall clock
  const clockFace = track(new THREE.MeshStandardMaterial({ color: "#f3efe4", roughness: 0.4 }));
  const clock = new THREE.Mesh(track(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 32)), clockFace);
  clock.rotation.x = Math.PI / 2;
  clock.position.set(-1.0, 2.55, ROOM.z0 + 0.03);
  group.add(clock);
  const handMat = track(new THREE.MeshStandardMaterial({ color: "#111", roughness: 0.5 }));
  const hand1 = box(0.012, 0.12, 0.005, handMat, -1.0, 2.6, ROOM.z0 + 0.055, false);
  hand1.rotation.z = 0.5;
  group.add(hand1);
  const hand2 = box(0.012, 0.09, 0.005, handMat, -0.97, 2.53, ROOM.z0 + 0.055, false);
  hand2.rotation.z = 2.2;
  group.add(hand2);

  // ---------------------------------------------------------------- street + lamp post + background
  const street = new THREE.Mesh(track(new THREE.PlaneGeometry(70, 50)), asphalt);
  street.rotation.x = -Math.PI / 2;
  street.position.set(0, -0.005, ROOM.z0 - T - 25);
  street.receiveShadow = true;
  group.add(street);
  const curbMat = track(new THREE.MeshStandardMaterial({ color: "#6c6a64", roughness: 0.8 }));
  group.add(box(40, 0.14, 1.6, curbMat, 0, 0.07, ROOM.z0 - T - 0.85, false, true));

  const poleMat = track(new THREE.MeshStandardMaterial({ color: "#3a3f44", roughness: 0.5, metalness: 0.6 }));
  const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.085, LAMP.h, 14)), poleMat);
  pole.position.set(LAMP.x, LAMP.h / 2, LAMP.z);
  pole.castShadow = true;
  group.add(pole);
  const arm = box(0.05, 0.05, 1.0, poleMat, LAMP.x, LAMP.h - 0.05, LAMP.z + 0.45);
  group.add(arm);
  const headMat = track(new THREE.MeshStandardMaterial({ color: "#2b2e31", roughness: 0.4, metalness: 0.6 }));
  group.add(box(0.36, 0.1, 0.5, headMat, LAMP.x, LAMP.h - 0.08, LAMP.z + 0.9));
  const bulbMat = track(
    new THREE.MeshStandardMaterial({ color: "#ffd29a", emissive: "#ffa84a", emissiveIntensity: 7.5, roughness: 0.3 })
  );
  const bulb = box(0.26, 0.03, 0.36, bulbMat, LAMP.x, LAMP.h - 0.145, LAMP.z + 0.9, false, false);
  group.add(bulb);
  const lampLightPos = new THREE.Vector3(LAMP.x, LAMP.h - 0.2, LAMP.z + 0.9);
  const lampSpot = new THREE.SpotLight("#ffae5c", 70, 16, 0.95, 0.55, 1.6);
  lampSpot.position.copy(lampLightPos);
  lampSpot.target.position.set(LAMP.x + 0.2, 0, LAMP.z + 1.2);
  lampSpot.castShadow = false;
  lampSpot.shadow.mapSize.set(1024, 1024);
  lampSpot.shadow.bias = -0.0006;
  lampSpot.shadow.radius = 3;
  group.add(lampSpot, lampSpot.target);
  const lampGlow = new THREE.PointLight("#ff9c4a", 6, 9, 1.6);
  lampGlow.position.copy(lampLightPos);
  group.add(lampGlow);

  // distant houses with a few lit windows, palm silhouettes
  const r = mulberry(77);
  const houseMats = ["#4d4a46", "#55504a", "#47504c"].map((c) => track(new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })));
  const winLit = track(new THREE.MeshStandardMaterial({ color: "#ffcf8a", emissive: "#ffb060", emissiveIntensity: 2.6 }));
  const roofDark = track(new THREE.MeshStandardMaterial({ color: "#2e2a28", roughness: 0.7 }));
  for (let i = 0; i < 9; i++) {
    const hx = -14 + i * 3.6 + (r() - 0.5) * 1.2;
    const hz = -15 - r() * 6;
    const hw = 2.6 + r() * 1.2;
    const hh = 2.4 + r() * 1.4;
    const hg = new THREE.Group();
    hg.add(box(hw, hh, 2.5, houseMats[i % 3], 0, hh / 2, 0, false, true));
    const rf = box(hw + 0.4, 0.1, 2.9, roofDark, 0, hh + 0.35, 0, false, false);
    rf.rotation.z = (r() - 0.5) * 0.3;
    hg.add(rf);
    if (r() > 0.35) hg.add(box(0.6, 0.5, 0.02, winLit, (r() - 0.5) * hw * 0.5, hh * 0.55, 1.26, false, false));
    hg.position.set(hx, 0, hz);
    group.add(hg);
  }
  const palmMat = track(new THREE.MeshStandardMaterial({ color: "#1d2420", roughness: 0.9 }));
  for (let i = 0; i < 6; i++) {
    const px = -12 + i * 5 + (r() - 0.5) * 2;
    const pz = -22 - r() * 6;
    const ph = 7 + r() * 3;
    const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.12, 0.2, ph, 8)), palmMat);
    trunk.position.set(px, ph / 2, pz);
    trunk.rotation.z = (r() - 0.5) * 0.2;
    group.add(trunk);
    for (let k = 0; k < 7; k++) {
      const fr = box(0.35, 0.04, 2.6, palmMat, 0, 0, 1.2, false, false);
      const holder = new THREE.Group();
      holder.position.set(px, ph, pz);
      holder.rotation.y = (k / 7) * Math.PI * 2;
      fr.rotation.x = 0.45;
      holder.add(fr);
      group.add(holder);
    }
  }

  // night sky dome with a faint spiral cloud
  const skyC = document.createElement("canvas");
  skyC.width = 1024;
  skyC.height = 512;
  const sctx = skyC.getContext("2d")!;
  const sg = sctx.createLinearGradient(0, 0, 0, 512);
  sg.addColorStop(0, "#03050c");
  sg.addColorStop(0.55, "#0d1426");
  sg.addColorStop(1, "#24283a");
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, 1024, 512);
  spiral(sctx, 512, 170, 120, 4.5, 1, "rgba(120,130,160,0.22)", 14);
  for (let i = 0; i < 160; i++) {
    sctx.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.5})`;
    sctx.fillRect(r() * 1024, r() * 260, 1.3, 1.3);
  }
  const skyMat = track(new THREE.MeshBasicMaterial({ map: canvasTex(skyC), side: THREE.BackSide, fog: false }));
  const skyDome = new THREE.Mesh(track(new THREE.SphereGeometry(80, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2)), skyMat);
  skyDome.rotation.y = Math.PI * 0.5;
  group.add(skyDome);

  // ---------------------------------------------------------------- lights
  const keyLightPos = new THREE.Vector3(0.9, 7.5, 1.6);
  const interiorKey = new THREE.DirectionalLight("#e6efff", 2.3);
  interiorKey.position.copy(keyLightPos);
  interiorKey.target.position.set(TABLE.cx, 0, TABLE.cz);
  interiorKey.castShadow = true;
  interiorKey.shadow.mapSize.set(2048, 2048);
  interiorKey.shadow.camera.near = 1;
  interiorKey.shadow.camera.far = 14;
  interiorKey.shadow.camera.left = -4;
  interiorKey.shadow.camera.right = 4;
  interiorKey.shadow.camera.top = 4.5;
  interiorKey.shadow.camera.bottom = -4.5;
  interiorKey.shadow.bias = -0.0005;
  interiorKey.shadow.normalBias = 0.02;
  interiorKey.shadow.radius = 3;
  group.add(interiorKey, interiorKey.target);

  const interiorFill = new THREE.PointLight("#eaf2ff", 9, 9, 1.5);
  interiorFill.position.set(TABLE.cx, ROOM.h - 0.3, TABLE.cz);
  group.add(interiorFill);
  // warm practical by the cabinet (small desk lamp glow)
  const warm = new THREE.PointLight("#ffb36a", 2.2, 4, 1.8);
  warm.position.set(2.2, 1.9, -1.8);
  group.add(warm);

  const hemi = new THREE.HemisphereLight("#41507a", "#1b1712", 0.55);
  group.add(hemi);

  // moonlight through the window (cool, for the blackout + exterior)
  const moonSpot = new THREE.SpotLight("#7f9cff", 0, 18, 0.5, 0.6, 1.2);
  moonSpot.position.set(1.6, 4.2, -8.5);
  moonSpot.target.position.set(0.5, 0.7, -0.8);
  group.add(moonSpot, moonSpot.target);
  const moonDir = new THREE.DirectionalLight("#5d74b8", 0.35);
  moonDir.position.set(-6, 10, -14);
  group.add(moonDir);

  extras.push(...fillerPhotos);

  return {
    group,
    keyLightPos,
    lampLightPos,
    interiorKey,
    interiorFill,
    tubeMat,
    hemi,
    warmLight: warm,
    lampSpot,
    moonSpot,
    doorPivot,
    classPhoto,
    childPhoto,
    wetPhoto,
    wellPhoto,
    tableBox,
    cabinetBox,
    cabinetDoor,
    spiralGlow,
    extras,
    setClassPhoto,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
      disposables.length = 0;
    },
  };
}
