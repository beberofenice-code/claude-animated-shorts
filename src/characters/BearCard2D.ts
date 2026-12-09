// 2D outlined cartoon bear on an upright camera-facing card (same ink language as CharacterRig2D):
// brown oval head with round ears, cream muzzle, pill torso, thin #18181C stick limbs, ball paws
// clutching a stolen outlined trout. Casts a real 3D shadow through an alpha-tested depth material.
import * as THREE from "three";
import { RIG_METRICS as M } from "./types";

const W = 900;
const H = 1350;
const SOLE_Y = 1210;
const INK = M.OUTLINE_COLOR;
const OW = M.OUTLINE_W;

function drawTrout(ctx: CanvasRenderingContext2D, x: number, y: number, wiggle: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.35 + wiggle * 0.18);
  ctx.lineWidth = OW * 0.7;
  ctx.strokeStyle = INK;
  const g = ctx.createLinearGradient(0, -26, 0, 26);
  g.addColorStop(0, "#5f7d55");
  g.addColorStop(0.5, "#c9d0b4");
  g.addColorStop(0.62, "#e98b8b");
  g.addColorStop(1, "#f3efe2");
  ctx.fillStyle = g;
  // tail
  ctx.beginPath();
  ctx.moveTo(-88, 0);
  ctx.lineTo(-128, -30 + wiggle * 8);
  ctx.lineTo(-122, 30 + wiggle * 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // body
  ctx.beginPath();
  ctx.ellipse(0, 0, 96, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // spots + eye
  ctx.fillStyle = "#2f3a2c";
  for (const [sx, sy] of [[-40, -10], [-14, -16], [12, -8], [-58, 4], [30, -14]]) {
    ctx.beginPath();
    ctx.arc(sx, sy, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(66, -6, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawBear2D(ctx: CanvasRenderingContext2D, phase: number, facing: -1 | 1, grin: boolean) {
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  if (facing < 0) {
    ctx.translate(W, 0);
    ctx.scale(-1, 1);
  }
  const cx = 450;
  const bob = Math.sin(phase * 0.22) * 5;
  const fur = "#7a4a2a";
  const furDark = "#5a321b";

  // Legs + L-bend feet
  ctx.strokeStyle = M.LIMB_COLOR;
  ctx.lineWidth = M.LIMB_W * 1.6;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + s * 44, 880 + bob);
    ctx.lineTo(cx + s * 56, 1050);
    ctx.lineTo(cx + s * 50, SOLE_Y);
    ctx.stroke();
    ctx.lineWidth = M.FOOT_W * 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + s * 50, SOLE_Y);
    ctx.lineTo(cx + s * 50 + 52, SOLE_Y - 4);
    ctx.stroke();
    ctx.lineWidth = M.LIMB_W * 1.6;
  }

  // Back arm
  ctx.beginPath();
  ctx.moveTo(cx - 100, 650 + bob);
  ctx.lineTo(cx - 160, 760 + bob);
  ctx.lineTo(cx - 120, 840 + bob);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(cx - 120, 840 + bob, M.HAND_R * 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Pill torso (chubby)
  const tw = 250;
  const th = 330;
  const ty = 570 + bob;
  ctx.beginPath();
  ctx.roundRect(cx - tw / 2, ty, tw, th, tw * 0.48);
  ctx.fillStyle = fur;
  ctx.fill();
  ctx.save();
  ctx.clip();
  const bg = ctx.createLinearGradient(cx - tw / 2, 0, cx + tw / 2, 0);
  bg.addColorStop(0, "rgba(255,220,170,0.12)");
  bg.addColorStop(1, "rgba(20,10,20,0.35)");
  ctx.fillStyle = bg;
  ctx.fillRect(cx - tw, ty, tw * 2, th);
  ctx.fillStyle = "#c79a6c";
  ctx.beginPath();
  ctx.ellipse(cx, ty + th * 0.6, tw * 0.3, th * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = OW;
  ctx.strokeStyle = INK;
  ctx.beginPath();
  ctx.roundRect(cx - tw / 2, ty, tw, th, tw * 0.48);
  ctx.stroke();

  // Head + ears
  const hx = cx + 10;
  const hy = 470 + bob;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(hx + s * 105, hy - 92, 40, 0, Math.PI * 2);
    ctx.fillStyle = fur;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(hx + s * 105, hy - 92, 20, 0, Math.PI * 2);
    ctx.fillStyle = furDark;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(hx, hy, 150, 132, 0, 0, Math.PI * 2);
  ctx.fillStyle = fur;
  ctx.fill();
  ctx.save();
  ctx.clip();
  const hg = ctx.createRadialGradient(hx - 40, hy - 50, 30, hx, hy, 180);
  hg.addColorStop(0, "rgba(255,220,170,0.15)");
  hg.addColorStop(1, "rgba(20,10,20,0.35)");
  ctx.fillStyle = hg;
  ctx.fillRect(hx - 200, hy - 200, 400, 400);
  ctx.restore();
  ctx.lineWidth = OW;
  ctx.beginPath();
  ctx.ellipse(hx, hy, 150, 132, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Muzzle, nose, eyes, mouth
  ctx.beginPath();
  ctx.ellipse(hx + 38, hy + 40, 66, 50, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#e2c39c";
  ctx.fill();
  ctx.lineWidth = OW * 0.7;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(hx + 52, hy + 18, 22, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  const blink = Math.floor(phase) % 87 < 3;
  for (const ex of [-30, 62]) {
    if (blink) {
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(hx + ex - 14, hy - 40);
      ctx.lineTo(hx + ex + 14, hy - 40);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(hx + ex, hy - 40, 12, 15, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // sly brows
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(hx + ex - 22, hy - 74 + (ex < 0 ? -6 : 4));
    ctx.lineTo(hx + ex + 22, hy - 74 + (ex < 0 ? 4 : -6));
    ctx.stroke();
  }
  ctx.lineWidth = 7;
  ctx.beginPath();
  if (grin) {
    ctx.moveTo(hx + 8, hy + 52);
    ctx.quadraticCurveTo(hx + 44, hy + 82, hx + 88, hy + 50);
  } else {
    ctx.moveTo(hx + 20, hy + 62);
    ctx.lineTo(hx + 72, hy + 60);
  }
  ctx.stroke();

  // Front arm clutching the trout
  const wig = Math.sin(phase * 0.8);
  drawTrout(ctx, cx + 120, 740 + bob, wig);
  ctx.strokeStyle = M.LIMB_COLOR;
  ctx.lineWidth = M.LIMB_W * 1.6;
  ctx.beginPath();
  ctx.moveTo(cx + 100, 650 + bob);
  ctx.lineTo(cx + 150, 720 + bob);
  ctx.lineTo(cx + 110, 760 + bob);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(cx + 110, 760 + bob, M.HAND_R * 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export class BearCard2D {
  readonly group = new THREE.Group();
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private tex: THREE.CanvasTexture;
  private card: THREE.Mesh;
  private proxy: THREE.Mesh;
  private depthMat: THREE.MeshDepthMaterial;
  private mat: THREE.MeshBasicMaterial;
  private lastKey = "";

  constructor(heightMeters = 1.75) {
    this.canvas = document.createElement("canvas");
    this.canvas.width = W;
    this.canvas.height = H;
    this.ctx = this.canvas.getContext("2d")!;
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 8;
    const perPx = heightMeters / (SOLE_Y - 330);
    const geo = new THREE.PlaneGeometry(W * perPx, H * perPx);
    geo.translate(0, (SOLE_Y - H / 2) * perPx, 0);
    this.mat = new THREE.MeshBasicMaterial({
      map: this.tex,
      color: new THREE.Color(1.05, 1.05, 1.05),
      alphaTest: 0.42,
      alphaToCoverage: true,
      side: THREE.DoubleSide,
    });
    this.depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.tex, alphaTest: 0.42 });
    this.card = new THREE.Mesh(geo, this.mat);
    this.card.customDepthMaterial = this.depthMat;
    this.card.renderOrder = 2;
    this.group.add(this.card);
    this.proxy = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }));
    this.proxy.castShadow = true;
    this.proxy.customDepthMaterial = this.depthMat;
    this.group.add(this.proxy);
  }

  setPosition(x: number, y: number, z: number): this {
    this.group.position.set(x, y, z);
    return this;
  }

  update(camera: THREE.Camera, frame: number, facing: -1 | 1, grin: boolean, keyLightPos?: THREE.Vector3) {
    const key = `${frame}|${facing}|${grin}`;
    if (key !== this.lastKey) {
      this.lastKey = key;
      drawBear2D(this.ctx, frame, facing, grin);
      this.tex.needsUpdate = true;
    }
    const cp = new THREE.Vector3();
    camera.getWorldPosition(cp);
    this.card.rotation.set(0, Math.atan2(cp.x - this.group.position.x, cp.z - this.group.position.z), 0);
    if (keyLightPos) {
      this.proxy.rotation.set(0, Math.atan2(keyLightPos.x - this.group.position.x, keyLightPos.z - this.group.position.z), 0);
    }
  }

  dispose() {
    this.card.geometry.dispose();
    this.mat.dispose();
    this.depthMat.dispose();
    (this.proxy.material as THREE.Material).dispose();
    this.tex.dispose();
  }
}
