// Modular 3D set builders for the starter template.
// Every static surface is batched per material with twoTone() shading and hand-painted Canvas2D textures.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { twoTone } from "./shade";
import { cobbleHD, facadeHD, grassHD, roofHD, stoneHD, rep } from "./paint";
import type { SetId } from "./story";

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const mats = new Map<string, THREE.Material>();
export const lam = (key: string, make: () => THREE.MeshLambertMaterialParameters): THREE.MeshLambertMaterial => {
  let m = mats.get(key) as THREE.MeshLambertMaterial | undefined;
  if (!m) {
    m = twoTone(new THREE.MeshLambertMaterial(make()));
    mats.set(key, m);
  }
  return m;
};

const f32 = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
  return new THREE.Float32BufferAttribute(out, a.itemSize);
};

export const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, u1 = 1, v1 = 1, u0 = 0, v0 = 0) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c, a, c, d].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
  return g;
};

export const boxGeo = (min: THREE.Vector3, max: THREE.Vector3, tile = 0, bottom = false) => {
  const [x0, y0, z0] = [min.x, min.y, min.z], [x1, y1, z1] = [max.x, max.y, max.z];
  const t = (a: number) => (tile ? a / tile : 1);
  const w = x1 - x0, h = y1 - y0, d = z1 - z0;
  const faces = [
    quad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1), t(w), t(h)),
    quad(V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0), t(w), t(h)),
    quad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0), t(d), t(h)),
    quad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), t(d), t(h)),
    quad(V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0), t(w), t(d)),
  ];
  if (bottom) faces.push(quad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1), t(w), t(d)));
  return mergeGeometries(faces, false);
};

export const quadUp = (x0: number, x1: number, z0: number, z1: number, u: number, v: number, y = 0) =>
  quad(V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0), u, v);

export class Batch {
  private g = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(geo: THREE.BufferGeometry, mat: THREE.Material, m?: THREE.Matrix4) {
    const src = geo.index ? geo.toNonIndexed() : geo;
    const x = new THREE.BufferGeometry();
    x.setAttribute("position", f32(src.attributes.position));
    if (src.attributes.normal) x.setAttribute("normal", f32(src.attributes.normal));
    else x.computeVertexNormals();
    x.setAttribute("uv", src.attributes.uv ? f32(src.attributes.uv) : new THREE.Float32BufferAttribute(new Float32Array(src.attributes.position.count * 2), 2));
    if (m) x.applyMatrix4(m);
    const l = this.g.get(mat);
    if (l) l.push(x); else this.g.set(mat, [x]);
  }
  build(parent: THREE.Object3D, cast = true) {
    for (const [mat, list] of this.g) {
      const mesh = new THREE.Mesh(mergeGeometries(list, false), mat);
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      parent.add(mesh);
    }
    this.g.clear();
  }
}

function addHouse(
  b: Batch, x: number, z: number, w: number, h: number, d: number, yaw: number,
  facMat: THREE.Material, wallMat: THREE.Material, roofMat: THREE.Material, trimMat: THREE.Material
) {
  const m = new THREE.Matrix4().makeTranslation(x, 0, z).multiply(new THREE.Matrix4().makeRotationY(yaw));
  b.add(boxGeo(V(-w / 2 - 0.14, 0, -d / 2 - 0.14), V(w / 2 + 0.14, 0.36, d / 2 + 0.14), 2), trimMat, m);
  b.add(quad(V(-w / 2, 0.36, d / 2), V(w / 2, 0.36, d / 2), V(w / 2, h, d / 2), V(-w / 2, h, d / 2), 1, 1), facMat, m);
  b.add(quad(V(w / 2, 0.36, -d / 2), V(-w / 2, 0.36, -d / 2), V(-w / 2, h, -d / 2), V(w / 2, h, -d / 2), 1, 1), facMat, m);
  b.add(quad(V(-w / 2, 0.36, -d / 2), V(-w / 2, 0.36, d / 2), V(-w / 2, h, d / 2), V(-w / 2, h, -d / 2), 1, 1), wallMat, m);
  b.add(quad(V(w / 2, 0.36, d / 2), V(w / 2, 0.36, -d / 2), V(w / 2, h, -d / 2), V(w / 2, h, d / 2), 1, 1), wallMat, m);
  const ov = 0.65, rh = 2.0;
  b.add(quad(V(-w / 2 - ov, h - 0.1, d / 2 + ov), V(w / 2 + ov, h - 0.1, d / 2 + ov), V(w / 2 - 0.5, h + rh, 0), V(-w / 2 + 0.5, h + rh, 0), 3, 2), roofMat, m);
  b.add(quad(V(w / 2 + ov, h - 0.1, -d / 2 - ov), V(-w / 2 - ov, h - 0.1, -d / 2 - ov), V(-w / 2 + 0.5, h + rh, 0), V(w / 2 - 0.5, h + rh, 0), 3, 2), roofMat, m);
  b.add(quad(V(-w / 2, h - 0.1, -d / 2), V(-w / 2, h - 0.1, d / 2), V(-w / 2 + 0.45, h + rh - 0.05, 0), V(-w / 2 + 0.45, h + rh - 0.05, 0), 1, 1), wallMat, m);
  b.add(quad(V(w / 2, h - 0.1, d / 2), V(w / 2, h - 0.1, -d / 2), V(w / 2 - 0.45, h + rh - 0.05, 0), V(w / 2 - 0.45, h + rh - 0.05, 0), 1, 1), wallMat, m);
}

export type BuiltSets = {
  groups: Record<SetId, THREE.Group>;
  dyn: {
    signPost: THREE.Group;
  };
};

export function buildAllSets(root: THREE.Object3D): BuiltSets {
  const cobbleMat = lam("cobble", () => ({ map: rep(cobbleHD(), 24, 24) }));
  const grassMat = lam("grass", () => ({ map: rep(grassHD(), 28, 28) }));
  const stoneMat = lam("stone", () => ({ map: stoneHD() }));
  const facWarm = lam("facWarm", () => ({ map: facadeHD("facWarm", "#e4d2b3") }));
  const facTerr = lam("facTerr", () => ({ map: facadeHD("facTerr", "#d9a986") }));
  const wallWarm = lam("wallWarm", () => ({ color: "#d6c4a4" }));
  const roofClay = lam("roofClay", () => ({ map: roofHD("roofClay", "#b2583d"), side: THREE.DoubleSide }));
  const trimMat = lam("trim", () => ({ color: "#7c6b58" }));

  const groups = {} as Record<SetId, THREE.Group>;

  // 1) Plaza Day Set
  const plaza = new THREE.Group();
  root.add(plaza);
  groups.plaza_day = plaza;
  {
    const b = new Batch();
    b.add(quadUp(-60, 60, -60, 60, 1, 1, -0.02), grassMat);
    b.add(quadUp(-10, 10, -16, 18, 1, 1, 0), cobbleMat);
    addHouse(b, -9.5, -6.5, 6.2, 6.8, 5.2, 0.22, facWarm, wallWarm, roofClay, trimMat);
    addHouse(b, 9.2, -7.2, 6.6, 7.2, 5.4, -0.24, facTerr, wallWarm, roofClay, trimMat);
    addHouse(b, 0.0, -14.5, 7.8, 7.8, 5.8, 0.0, facWarm, wallWarm, roofClay, trimMat);
    b.build(plaza, true);
  }

  // 2) Alley Golden Set
  const alley = new THREE.Group();
  root.add(alley);
  groups.alley_golden = alley;
  {
    const b = new Batch();
    b.add(quadUp(-60, 60, -60, 60, 1, 1, -0.02), cobbleMat);
    addHouse(b, -6.4, -4.0, 5.6, 7.0, 9.0, 0.06, facTerr, wallWarm, roofClay, trimMat);
    addHouse(b, 6.4, -4.2, 5.6, 7.4, 9.0, -0.06, facWarm, wallWarm, roofClay, trimMat);
    b.add(boxGeo(V(-1.6, 0, -12), V(1.6, 1.1, -10.4), 2), stoneMat);
    b.build(alley, true);
  }

  const signPost = new THREE.Group();
  alley.add(signPost);

  return { groups, dyn: { signPost } };
}
