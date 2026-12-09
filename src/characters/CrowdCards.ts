// Crowd of 2D character cards: K shared canvas variants (each redrawn per frame with its own
// pose / walk phase) drive N camera-facing cards. Every card casts a real 3D shadow through an
// alpha-tested depth material, exactly like CharacterRig2D, at a fraction of the memory.
import * as THREE from "three";
import { renderCharacterCanvas } from "./characterCanvas";
import { CharacterAppearance, CharacterFrameState, RIG_METRICS as M } from "./types";

const STANDING_DESIGN_HEIGHT = 755;

export interface CrowdInstance {
  x: number;
  y?: number;
  z: number;
  variant: number;
  /** Height multiplier. */
  scale?: number;
  /** Flip the card horizontally (faces the other way). */
  flip?: boolean;
}

interface Variant {
  app: CharacterAppearance;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  mat: THREE.MeshBasicMaterial;
  depth: THREE.MeshDepthMaterial;
  anchorY: number;
  lastKey: string;
}

let blobTex: THREE.CanvasTexture | null = null;
function contactTex() {
  if (blobTex) return blobTex;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  gr.addColorStop(0, "rgba(0,0,0,0.45)");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  blobTex = new THREE.CanvasTexture(c);
  return blobTex;
}

export class CrowdCards {
  readonly group = new THREE.Group();
  private variants: Variant[] = [];
  private cards: Array<{ mesh: THREE.Mesh; inst: CrowdInstance; per: number; blob: THREE.Mesh }> = [];
  private res: number;
  private blobMat: THREE.MeshBasicMaterial;
  private blobGeo: THREE.PlaneGeometry;
  private geos: THREE.PlaneGeometry[] = [];

  constructor(apps: CharacterAppearance[], instances: CrowdInstance[], opts: { res?: number; heightMeters?: number; tint?: number } = {}) {
    this.res = opts.res ?? 0.5;
    const W = Math.round(M.CANVAS_W * this.res);
    const H = Math.round(M.CANVAS_H * this.res);
    for (const app of apps) {
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d")!;
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      const t = opts.tint ?? 1.06;
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        color: new THREE.Color(t, t, t),
        alphaTest: 0.42,
        side: THREE.DoubleSide,
      });
      const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.42 });
      this.variants.push({ app, canvas, ctx, tex, mat, depth, anchorY: M.SOLE_Y, lastKey: "" });
    }
    this.blobMat = new THREE.MeshBasicMaterial({ map: contactTex(), transparent: true, depthWrite: false });
    this.blobGeo = new THREE.PlaneGeometry(0.8, 0.42);
    for (const inst of instances) {
      const v = this.variants[inst.variant % this.variants.length];
      const hm = (v.app.heightMeters ?? 1.78) * (inst.scale ?? 1);
      const per = hm / STANDING_DESIGN_HEIGHT;
      const geo = new THREE.PlaneGeometry(M.CANVAS_W * per, M.CANVAS_H * per);
      this.geos.push(geo);
      const mesh = new THREE.Mesh(geo, v.mat);
      mesh.customDepthMaterial = v.depth;
      mesh.castShadow = true;
      if (inst.flip) mesh.scale.x = -1;
      const holder = new THREE.Group();
      holder.position.set(inst.x, inst.y ?? 0, inst.z);
      holder.add(mesh);
      const blob = new THREE.Mesh(this.blobGeo, this.blobMat);
      blob.rotation.x = -Math.PI / 2;
      blob.position.y = 0.01;
      blob.scale.setScalar(inst.scale ?? 1);
      holder.add(blob);
      this.group.add(holder);
      this.cards.push({ mesh, inst, per, blob });
    }
  }

  /** Redraw each variant with its state, then billboard every card to the camera. */
  update(camera: THREE.Camera, stateFor: (variant: number) => CharacterFrameState) {
    this.variants.forEach((v, i) => {
      const st = stateFor(i);
      const key = JSON.stringify(st);
      if (key === v.lastKey) return;
      v.lastKey = key;
      v.ctx.setTransform(this.res, 0, 0, this.res, 0, 0);
      const { anchorY } = renderCharacterCanvas(v.ctx, v.app, st);
      v.anchorY = anchorY;
      v.tex.needsUpdate = true;
    });
    const cam = new THREE.Vector3();
    camera.getWorldPosition(cam);
    for (const c of this.cards) {
      const v = this.variants[c.inst.variant % this.variants.length];
      // plane centre sits (anchorY - H/2) design px above the anchor (canvas y grows downward)
      c.mesh.position.y = (v.anchorY - M.CANVAS_H * 0.5) * c.per;
      const p = c.mesh.parent!.position;
      c.mesh.rotation.set(0, Math.atan2(cam.x - p.x, cam.z - p.z), 0);
    }
  }

  /** Move every card holder (e.g. a marching column following the terrain, or a burial sink). */
  place(fn: (i: number, inst: CrowdInstance) => [number, number, number]) {
    this.cards.forEach((c, i) => {
      const [x, y, z] = fn(i, c.inst);
      c.mesh.parent!.position.set(x, y, z);
    });
  }

  setVisible(on: boolean) {
    this.group.visible = on;
  }

  dispose() {
    for (const v of this.variants) {
      v.tex.dispose();
      v.mat.dispose();
      v.depth.dispose();
    }
    this.geos.forEach((g) => g.dispose());
    this.blobGeo.dispose();
    this.blobMat.dispose();
  }
}
