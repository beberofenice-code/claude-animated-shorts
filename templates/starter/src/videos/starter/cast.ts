// Cast staging & canvas sprite pool for the starter template.
import * as THREE from "three";
import { Pen, bodyFront, HERO, COMPANION, townsfolk, fxContact, fxShadow, fxSparkle, Outfit, FrontOpts, SideOpts, bodySide } from "./toon";
import { FPS, clamp01, F_HOOK, F_REVEAL, F_TWIST } from "./story";
import { LIGHTS, LightMode } from "./lights";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };

const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 1;
  return { cv, tex, w, h };
};

export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) {
      const l = want.get(r.key);
      if (l) l.push(r); else want.set(r.key, [r]);
    }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, e.w, e.h);
        g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216;
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);

export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(BODY, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = true;
    this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ";
    this.mesh.renderOrder = 1;
    this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  setOpacity(op: number) {
    const fade = op < 0.99;
    this.mat.transparent = fade;
    this.mat.alphaTest = fade ? 0.04 : 0.5;
    this.mat.opacity = op;
    this.mat.depthWrite = !fade;
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}

export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false;
    this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t;
      this.mesh.material = this.blob;
      this.mesh.renderOrder = 0.5;
    } else {
      this.mat.map = t;
      this.soft.map = t;
      this.mesh.renderOrder = 0;
    }
  }
}

export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; roll?: number; size: [number, number, number];
  shadow?: boolean; opacity?: number;
};
export type FxPlace = {
  key: string; cw: number; ch: number; draw: (p: Pen) => void;
  x: number; y: number; z: number; w: number; h: number;
  flat?: boolean; rot?: number; soft?: boolean;
};
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun: THREE.Vector3 };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 24) => Math.round(v * n) / n;
const tier = (d: number): [number, number, number] =>
  d < 3.4 ? [660, 1100, 1.1] : d < 7.0 ? [480, 800, 0.8] : d < 18 ? [300, 500, 0.5] : [180, 300, 0.3];

const LID = [0.5, 1, 1, 0.5];
const lidAt = (f: number, i: number, swaps: number[] = []) => {
  for (const sf of swaps) { const k = f - sf + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-50 * hh(i, 9));
  for (let n = 0; s <= f && n < 300; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(22 + 48 * hh(i * 31 + n, 13));
  }
  return 0;
};

const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = cam.sun.dot(cam.right) * (mirror ? -1 : 1), sy = -cam.sun.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));
const tmp = new THREE.Vector3();

export const makeFront = (
  cam: CamInfo, o: Outfit, okey: string, seed: number,
  x: number, y: number, z: number, fo: FrontOpts, scale = 1, roll = 0, shadow = true
): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.1, z)) / scale;
  const [w, h, k] = tier(d);
  const f2: FrontOpts = { ...fo, light: light2D(cam, false), seed };
  return { key: `F|${okey}|${fkey(f2)}`, x, y, z, scale, roll, shadow, size: [w, h, k], draw: (p) => bodyFront(p, o, f2) };
};

export const makeSide = (
  cam: CamInfo, o: Outfit, okey: string, seed: number,
  x: number, y: number, z: number, so: SideOpts, mirror = false, scale = 1, roll = 0, shadow = true
): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.1, z)) / scale;
  const [w, h, k] = tier(d);
  const s2: SideOpts = { ...so, light: light2D(cam, mirror), seed };
  return { key: `S|${okey}|${fkey(s2)}`, x, y, z, scale, mirror, roll, shadow, size: [w, h, k], draw: (p) => bodySide(p, o, s2) };
};

export function stageShot(id: number, f: number, light: LightMode, cam: CamInfo): { actors: Place[]; fx: FxPlace[] } {
  const actors: Place[] = [];
  const fx: FxPlace[] = [];
  const t = f / FPS;

  if (id === 1) {
    const walkU = clamp01((f - F_HOOK) / 60);
    const shocked = f >= F_REVEAL;
    actors.push(makeFront(cam, HERO, "hero1", 1, -1.2 + walkU * 1.2, 0, 0.2, {
      mode: shocked ? "stand" : "walk",
      phase: t * 1.1,
      expr: shocked ? "shock" : "smile",
      look: shocked ? 0.4 : 0.0,
      facing: 1,
      blink: lidAt(f, 1, [F_REVEAL]),
    }));
    actors.push(makeFront(cam, townsfolk(2), "town1", 4, 2.2, 0, -2.5, {
      mode: "stand",
      expr: "neutral",
      blink: lidAt(f, 2),
    }));
  } else {
    const twisted = f >= F_TWIST;
    actors.push(makeFront(cam, COMPANION, "comp2", 2, -0.5, 0, 0.2, {
      mode: "stand",
      expr: twisted ? "grin" : "relief",
      wave: twisted ? Math.sin(t * 6) : undefined,
      blink: lidAt(f, 3, [F_TWIST]),
    }));
    actors.push(makeSide(cam, HERO, "hero2", 1, 0.65, 0, 0.2, {
      mode: "stand",
      expr: twisted ? "smile_closed" : "neutral",
      blink: lidAt(f, 1),
    }, true));
    if (twisted) {
      fx.push({
        key: "sparkle", cw: 256, ch: 256, draw: (p) => fxSparkle(p),
        x: 0.05, y: 2.35, z: 0.2, w: 0.45, h: 0.45, soft: true,
      });
    }
  }

  for (const a of actors) {
    if (a.shadow === false) continue;
    const sc = a.scale ?? 1;
    const col = LIGHTS[light].blob;
    fx.push({
      key: `blob|${col.join(",")}`, cw: 256, ch: 256, draw: fxContact,
      x: a.x, y: a.y + 0.015, z: a.z, w: 0.56 * sc, h: 0.44 * sc, flat: true, soft: true,
    });
    if (LIGHTS[light].actorShadow) {
      const ang = Math.atan2(cam.sun.x, cam.sun.z);
      fx.push({
        key: `blob|tail|${col.join(",")}`, cw: 256, ch: 256, draw: fxShadow,
        x: a.x - cam.sun.x * 0.45 * sc, y: a.y + 0.012, z: a.z - cam.sun.z * 0.45 * sc,
        w: 0.52 * sc, h: 1.05 * sc, flat: true, rot: ang, soft: true,
      });
    }
  }

  return { actors, fx };
}
