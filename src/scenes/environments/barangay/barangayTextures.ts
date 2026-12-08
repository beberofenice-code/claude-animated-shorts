// Procedural PBR textures for "Ang Barangay na Nakalimot — Part 4" 3D worlds.
// Every surface here is an environment texture (albedo + roughness + normal) with ZERO cartoon ink outlines.
import * as THREE from "three";
import { finalizeTex, heightToNormalTexture, makeCanvas, mulberry32, PBRMapSet } from "../../pbrTextures";

function heightFromCanvas(ctx: CanvasRenderingContext2D, w: number, h: number): Float32Array {
  const d = ctx.getImageData(0, 0, w, h).data;
  const out = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) out[i] = d[i * 4] / 255;
  return out;
}

function spiralPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, turns: number, rot: number) {
  ctx.beginPath();
  const steps = 48;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = rot + t * turns * Math.PI * 2;
    const x = cx + Math.cos(a) * r * t;
    const y = cy + Math.sin(a) * r * t;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
}

/**
 * Weathered cement wall face completely covered in small interlocking carved spirals, rain streaks
 * and creeping moss. Optional half-mossed carved inscription across the middle.
 */
export function createSpiralConcretePBR(opts: { seed?: number; text?: string[]; w?: number; h?: number } = {}): PBRMapSet {
  const W = opts.w ?? 1024;
  const H = opts.h ?? 832;
  const rand = mulberry32(opts.seed ?? 404);
  const [ac, a] = makeCanvas(W, H);
  const [rc, r] = makeCanvas(W, H);
  const [hc, h] = makeCanvas(W, H);

  a.fillStyle = "#8a877d";
  a.fillRect(0, 0, W, H);
  r.fillStyle = "rgb(222,222,222)";
  r.fillRect(0, 0, W, H);
  h.fillStyle = "rgb(150,150,150)";
  h.fillRect(0, 0, W, H);

  // Cement mottling
  for (let i = 0; i < 90; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const rad = 30 + rand() * 160;
    const g = a.createRadialGradient(x, y, 2, x, y, rad);
    const dark = rand() > 0.45;
    g.addColorStop(0, dark ? "rgba(40,38,30,0.16)" : "rgba(235,230,215,0.10)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    a.fillStyle = g;
    a.fillRect(0, 0, W, H);
  }

  // Grid of small interlocking carved spirals
  const cell = 64;
  for (let gy = cell * 0.5; gy < H; gy += cell) {
    for (let gx = cell * 0.5 + ((gy / cell) % 2) * cell * 0.5; gx < W; gx += cell) {
      const jx = gx + (rand() - 0.5) * 8;
      const jy = gy + (rand() - 0.5) * 8;
      const rot = rand() * Math.PI * 2;
      const rr = cell * (0.36 + rand() * 0.08);
      a.strokeStyle = "rgba(48,44,36,0.62)";
      a.lineWidth = 4.2;
      a.lineCap = "round";
      spiralPath(a, jx, jy, rr, 2.2, rot);
      a.stroke();
      a.strokeStyle = "rgba(220,214,198,0.22)";
      a.lineWidth = 1.6;
      spiralPath(a, jx + 1.5, jy + 1.5, rr, 2.2, rot);
      a.stroke();
      h.strokeStyle = "rgb(60,60,60)";
      h.lineWidth = 5;
      h.lineCap = "round";
      spiralPath(h, jx, jy, rr, 2.2, rot);
      h.stroke();
      r.strokeStyle = "rgb(250,250,250)";
      r.lineWidth = 5;
      spiralPath(r, jx, jy, rr, 2.2, rot);
      r.stroke();
    }
  }

  // Optional carved inscription (dark recessed letters)
  if (opts.text && opts.text.length) {
    const fs = Math.round(W * 0.062);
    a.font = `900 ${fs}px "DejaVu Sans", Arial, sans-serif`;
    h.font = a.font;
    a.textAlign = "center";
    h.textAlign = "center";
    a.textBaseline = "middle";
    h.textBaseline = "middle";
    const lines = opts.text;
    const top = H * 0.5 - ((lines.length - 1) * fs * 1.25) / 2;
    lines.forEach((line, i) => {
      const y = top + i * fs * 1.25;
      a.fillStyle = "rgba(220,214,196,0.5)";
      a.fillRect(W * 0.08, y - fs * 0.62, W * 0.84, fs * 1.24);
      a.fillStyle = "rgba(30,26,20,0.92)";
      a.fillText(line, W * 0.5, y);
      h.fillStyle = "rgb(40,40,40)";
      h.fillText(line, W * 0.5, y);
    });
  }

  // Rain streaks
  for (let i = 0; i < 70; i++) {
    const x = rand() * W;
    const len = 80 + rand() * H * 0.6;
    const g = a.createLinearGradient(x, 0, x, len);
    g.addColorStop(0, "rgba(28,26,20,0.28)");
    g.addColorStop(1, "rgba(28,26,20,0)");
    a.fillStyle = g;
    a.fillRect(x, 0, 3 + rand() * 9, len);
  }

  // Creeping moss (bottom band + patches, some over the inscription)
  const moss = (x: number, y: number, rad: number, alpha: number) => {
    const g = a.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, `rgba(58,84,38,${alpha})`);
    g.addColorStop(0.6, `rgba(70,98,44,${alpha * 0.6})`);
    g.addColorStop(1, "rgba(70,98,44,0)");
    a.fillStyle = g;
    a.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    const rg = r.createRadialGradient(x, y, 2, x, y, rad);
    rg.addColorStop(0, "rgba(255,255,255,0.8)");
    rg.addColorStop(1, "rgba(255,255,255,0)");
    r.fillStyle = rg;
    r.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  };
  for (let i = 0; i < 46; i++) moss(rand() * W, H - rand() * H * 0.22, 40 + rand() * 90, 0.75);
  for (let i = 0; i < 26; i++) moss(rand() * W, rand() * H, 20 + rand() * 70, 0.55);
  if (opts.text && opts.text.length) {
    for (let i = 0; i < 9; i++) moss(W * (0.12 + rand() * 0.76), H * (0.42 + rand() * 0.16), 30 + rand() * 45, 0.8);
  }

  // Fine grit
  const img = a.getImageData(0, 0, W, H);
  const d = img.data;
  for (let i = 0; i < W * H; i++) {
    const n = (rand() - 0.5) * 16;
    d[i * 4] += n;
    d[i * 4 + 1] += n;
    d[i * 4 + 2] += n;
  }
  a.putImageData(img, 0, 0);

  return {
    map: finalizeTex(ac, true, 1, 1),
    roughnessMap: finalizeTex(rc, false, 1, 1),
    normalMap: heightToNormalTexture(heightFromCanvas(h, W, H), W, H, 3.2, 1, 1),
  };
}

/** Hanging wall calendar page (environment print) with today's date circled by a small red-ink spiral. */
export function createCalendarTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 720;
  const [c, g] = makeCanvas(W, H);
  g.fillStyle = "#f3eee2";
  g.fillRect(0, 0, W, H);
  // Printed header picture band (faded beach scenery photo)
  const sky = g.createLinearGradient(0, 0, 0, 250);
  sky.addColorStop(0, "#8fb5c9");
  sky.addColorStop(0.6, "#d7c9a2");
  sky.addColorStop(1, "#5d7f5a");
  g.fillStyle = sky;
  g.fillRect(24, 24, W - 48, 236);
  g.fillStyle = "#3f6040";
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.ellipse(70 + i * 75, 250, 60, 26, 0, Math.PI, 0);
    g.fill();
  }
  g.fillStyle = "#b8343a";
  g.font = '900 46px "DejaVu Sans", Arial, sans-serif';
  g.textAlign = "center";
  g.fillText("DISYEMBRE", W / 2, 316);
  g.fillStyle = "#4a4a4a";
  g.font = '700 17px "DejaVu Sans", Arial, sans-serif';
  const days = ["L", "L", "M", "M", "H", "B", "S"];
  const cw = (W - 48) / 7;
  days.forEach((d, i) => g.fillText(d, 24 + cw * (i + 0.5), 352));
  g.strokeStyle = "rgba(60,60,60,0.35)";
  g.lineWidth = 1.5;
  let n = 1;
  const startCol = 2;
  const target = 8;
  let tx = 0;
  let ty = 0;
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 7; col++) {
      const x = 24 + cw * col;
      const y = 366 + row * 64;
      g.strokeRect(x, y, cw, 64);
      if ((row === 0 && col < startCol) || n > 31) continue;
      g.fillStyle = col === 0 ? "#b8343a" : "#2e2e2e";
      g.font = '800 26px "DejaVu Sans", Arial, sans-serif';
      g.fillText(String(n), x + cw / 2, y + 40);
      if (n === target) {
        tx = x + cw / 2;
        ty = y + 31;
      }
      n++;
    }
  }
  // Red-ink spiral over today's date
  g.strokeStyle = "#c4161c";
  g.lineWidth = 4.2;
  g.lineCap = "round";
  spiralPath(g, tx, ty, 34, 3.1, -0.6);
  g.stroke();
  // Paper ageing
  const vg = g.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, 520);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(120,90,40,0.28)");
  g.fillStyle = vg;
  g.fillRect(0, 0, W, H);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** The cursed snapshot from the box (photo print lying on the bed): two kids at the old well, Frank's face swirled away. */
export function createCursedPhotoTexture(): THREE.CanvasTexture {
  const W = 640;
  const H = 780;
  const [c, g] = makeCanvas(W, H);
  g.fillStyle = "#efe6d0";
  g.fillRect(0, 0, W, H);
  const ix = 40;
  const iy = 40;
  const iw = W - 80;
  const ih = 560;
  const bg = g.createLinearGradient(0, iy, 0, iy + ih);
  bg.addColorStop(0, "#b49a72");
  bg.addColorStop(0.55, "#8e7350");
  bg.addColorStop(1, "#5e4a33");
  g.fillStyle = bg;
  g.fillRect(ix, iy, iw, ih);
  // Bamboo silhouettes
  g.fillStyle = "rgba(70,56,38,0.55)";
  for (let i = 0; i < 9; i++) g.fillRect(ix + 20 + i * 62, iy, 14, ih * 0.62);
  // Stone well
  g.fillStyle = "#6d5a42";
  g.beginPath();
  g.ellipse(W / 2, iy + 430, 120, 30, 0, 0, Math.PI * 2);
  g.fill();
  g.fillRect(W / 2 - 120, iy + 430, 240, 100);
  g.fillStyle = "#4b3c2b";
  g.beginPath();
  g.ellipse(W / 2, iy + 430, 96, 20, 0, 0, Math.PI * 2);
  g.fill();
  // Two kid figures (house style, sepia)
  const kid = (x: number, smeared: boolean) => {
    g.strokeStyle = "#2c2118";
    g.lineWidth = 7;
    g.fillStyle = "#6b5034";
    g.beginPath();
    g.roundRect(x - 36, iy + 330, 72, 120, 34);
    g.fill();
    g.stroke();
    g.fillStyle = "#f1e7d2";
    g.beginPath();
    g.ellipse(x, iy + 290, 62, 55, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    if (!smeared) {
      g.fillStyle = "#2c2118";
      for (const s of [-1, 1]) {
        g.beginPath();
        g.ellipse(x + s * 20, iy + 285, 7, 9, 0, 0, Math.PI * 2);
        g.fill();
      }
      g.lineWidth = 5;
      g.beginPath();
      g.ellipse(x, iy + 305, 15, 7, 0, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke();
    } else {
      // Wet-finger smear: blurred grey wash + swirling stroke where the face used to be
      const sg = g.createRadialGradient(x, iy + 290, 4, x, iy + 290, 58);
      sg.addColorStop(0, "rgba(90,80,70,0.85)");
      sg.addColorStop(1, "rgba(150,135,115,0.15)");
      g.fillStyle = sg;
      g.beginPath();
      g.ellipse(x, iy + 290, 58, 51, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "rgba(30,24,18,0.9)";
      g.lineWidth = 5;
      g.lineCap = "round";
      spiralPath(g, x, iy + 290, 44, 3.2, 0.4);
      g.stroke();
    }
  };
  kid(W / 2 - 140, false);
  kid(W / 2 + 140, true);
  // Handwritten date line on the white border
  g.fillStyle = "#3a2d22";
  g.font = 'italic 700 44px "DejaVu Serif", Georgia, serif';
  g.textAlign = "center";
  g.fillText("Dis. 8", W / 2, iy + ih + 92);
  // Age stains & vignette
  const vg = g.createRadialGradient(W / 2, H / 2, 140, W / 2, H / 2, 520);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(90,60,30,0.38)");
  g.fillStyle = vg;
  g.fillRect(0, 0, W, H);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Bamboo culm texture: green-to-yellow streaked bark with darker node bands (tiles vertically). */
export function createBambooPBR(seed = 77): PBRMapSet {
  const W = 128;
  const H = 512;
  const rand = mulberry32(seed);
  const [ac, a] = makeCanvas(W, H);
  const [rc, r] = makeCanvas(W, H);
  const [hc, h] = makeCanvas(W, H);
  const base = a.createLinearGradient(0, 0, W, 0);
  base.addColorStop(0, "#3f5a26");
  base.addColorStop(0.5, "#6e8a3a");
  base.addColorStop(1, "#405b27");
  a.fillStyle = base;
  a.fillRect(0, 0, W, H);
  r.fillStyle = "rgb(120,120,120)";
  r.fillRect(0, 0, W, H);
  h.fillStyle = "rgb(150,150,150)";
  h.fillRect(0, 0, W, H);
  for (let i = 0; i < 60; i++) {
    const x = rand() * W;
    a.fillStyle = rand() > 0.5 ? "rgba(190,190,90,0.10)" : "rgba(30,40,15,0.12)";
    a.fillRect(x, 0, 1 + rand() * 3, H);
  }
  // Node rings
  for (const y of [40, 296]) {
    a.fillStyle = "#2c3d18";
    a.fillRect(0, y, W, 10);
    a.fillStyle = "rgba(210,200,140,0.5)";
    a.fillRect(0, y + 10, W, 4);
    h.fillStyle = "rgb(230,230,230)";
    h.fillRect(0, y, W, 12);
    r.fillStyle = "rgb(190,190,190)";
    r.fillRect(0, y, W, 14);
    // Dry mottled patches near nodes
    for (let k = 0; k < 8; k++) {
      a.fillStyle = "rgba(150,130,70,0.25)";
      a.beginPath();
      a.ellipse(rand() * W, y + 20 + rand() * 50, 8 + rand() * 12, 18 + rand() * 20, 0, 0, Math.PI * 2);
      a.fill();
    }
  }
  return {
    map: finalizeTex(ac, true, 1, 3),
    roughnessMap: finalizeTex(rc, false, 1, 3),
    normalMap: heightToNormalTexture(heightFromCanvas(h, W, H), W, H, 3.0, 1, 3),
  };
}

/** Damp forest floor: dark soil, dry bamboo leaf litter and grass tufts. */
export function createForestFloorPBR(repX = 8, repY = 8): PBRMapSet {
  const S = 512;
  const rand = mulberry32(911);
  const [ac, a] = makeCanvas(S, S);
  const [rc, r] = makeCanvas(S, S);
  const [hc, h] = makeCanvas(S, S);
  a.fillStyle = "#3d3524";
  a.fillRect(0, 0, S, S);
  r.fillStyle = "rgb(225,225,225)";
  r.fillRect(0, 0, S, S);
  h.fillStyle = "rgb(128,128,128)";
  h.fillRect(0, 0, S, S);
  for (let i = 0; i < 60; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const rad = 20 + rand() * 80;
    const gg = a.createRadialGradient(x, y, 1, x, y, rad);
    gg.addColorStop(0, rand() > 0.5 ? "rgba(70,90,40,0.45)" : "rgba(20,16,10,0.35)");
    gg.addColorStop(1, "rgba(0,0,0,0)");
    a.fillStyle = gg;
    a.fillRect(0, 0, S, S);
  }
  // Dry bamboo leaves
  for (let i = 0; i < 520; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const ang = rand() * Math.PI;
    const len = 10 + rand() * 18;
    const tone = rand();
    a.save();
    a.translate(x, y);
    a.rotate(ang);
    a.fillStyle = tone > 0.6 ? "#9a7f4a" : tone > 0.3 ? "#6e5a34" : "#556b2f";
    a.beginPath();
    a.ellipse(0, 0, len, 2.6 + rand() * 1.5, 0, 0, Math.PI * 2);
    a.fill();
    a.restore();
    h.save();
    h.translate(x, y);
    h.rotate(ang);
    h.fillStyle = "rgb(175,175,175)";
    h.beginPath();
    h.ellipse(0, 0, len, 2.6, 0, 0, Math.PI * 2);
    h.fill();
    h.restore();
  }
  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(heightFromCanvas(h, S, S), S, S, 2.0, repX, repY),
  };
}

/** Capiz shell window panel (translucent pearly squares in a dark wood lattice) used as an emissive daylight window. */
export function createCapizTexture(): THREE.CanvasTexture {
  const W = 256;
  const H = 320;
  const rand = mulberry32(55);
  const [c, g] = makeCanvas(W, H);
  g.fillStyle = "#3a2618";
  g.fillRect(0, 0, W, H);
  const cols = 6;
  const rows = 8;
  const cw = W / cols;
  const ch = H / rows;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const v = 225 + rand() * 25;
      g.fillStyle = `rgb(${v},${v - 6},${v - 22})`;
      g.fillRect(x * cw + 4, y * ch + 4, cw - 8, ch - 8);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Shop shelf product label strip: rows of colourful sari-sari packets/cans (printed environment texture). */
export function createShelfGoodsTexture(seed = 9): THREE.CanvasTexture {
  const W = 512;
  const H = 128;
  const rand = mulberry32(seed);
  const [c, g] = makeCanvas(W, H);
  const pal = ["#d8392b", "#f2b630", "#2f7fc1", "#3f9d4c", "#e86a2b", "#f4f0e2", "#7b3fa0", "#c22d5d"];
  let x = 0;
  while (x < W) {
    const w = 22 + rand() * 30;
    const col = pal[Math.floor(rand() * pal.length)];
    g.fillStyle = col;
    g.fillRect(x, 10 + rand() * 20, w - 3, H);
    g.fillStyle = "rgba(255,255,255,0.65)";
    g.fillRect(x + 4, 50 + rand() * 20, w - 11, 10);
    g.fillStyle = "rgba(0,0,0,0.18)";
    g.fillRect(x + w - 7, 10, 4, H);
    x += w;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================ PART 5 TEXTURES

const FORGOTTEN_NAMES = [
  "Rosario", "Danilo", "Teresita", "Ernesto", "Lourdes", "Rogelio", "Corazon", "Bienvenido", "Amparo",
  "Felisa", "Alfredo", "Pacita", "Romeo", "Leonora", "Isagani", "Milagros", "Crisanto", "Natividad",
  "Eduardo", "Remedios", "Tomasito", "Herminia", "Arsenio", "Consuelo", "Gregorio", "Visitacion",
  "Ramil", "Josefina", "Benigno", "Perla", "Celestino", "Aurora", "Wilfredo", "Charito", "Mariano",
  "Dolores", "Efren", "Luzviminda", "Nestor", "Erlinda", "Junjun", "Frank", "Mela", "Imelda", "Domingo",
];

/**
 * Cement wall face packed edge to edge with thousands of hand-carved names (rows of uneven chiselled
 * letters), small spirals between them and a few names violently scratched out. Albedo + roughness + normal.
 */
export function createNamesWallPBR(opts: { seed?: number; w?: number; h?: number } = {}): PBRMapSet {
  const W = opts.w ?? 1536;
  const H = opts.h ?? 1024;
  const rand = mulberry32(opts.seed ?? 1974);
  const [ac, a] = makeCanvas(W, H);
  const [rc, r] = makeCanvas(W, H);
  const [hc, h] = makeCanvas(W, H);
  a.fillStyle = "#8d887c";
  a.fillRect(0, 0, W, H);
  r.fillStyle = "rgb(225,225,225)";
  r.fillRect(0, 0, W, H);
  h.fillStyle = "rgb(150,150,150)";
  h.fillRect(0, 0, W, H);
  for (let i = 0; i < 80; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const rad = 40 + rand() * 200;
    const g = a.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, rand() > 0.5 ? "rgba(40,38,30,0.16)" : "rgba(235,230,215,0.10)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    a.fillStyle = g;
    a.fillRect(0, 0, W, H);
  }
  const rowH = 30;
  for (let y = 22; y < H - 6; y += rowH + rand() * 6) {
    let x = 6 - rand() * 60;
    while (x < W) {
      const name = FORGOTTEN_NAMES[Math.floor(rand() * FORGOTTEN_NAMES.length)].toUpperCase();
      const fs = 17 + rand() * 9;
      const font = `${rand() > 0.5 ? 700 : 900} ${fs.toFixed(0)}px "DejaVu Sans", Arial, sans-serif`;
      a.font = font;
      h.font = font;
      const tw = a.measureText(name).width;
      const yy = y + (rand() - 0.5) * 5;
      const rot = (rand() - 0.5) * 0.06;
      for (const [ctx, fill] of [
        [a, "rgba(38,34,28,0.78)"],
        [h, "rgb(55,55,55)"],
      ] as Array<[CanvasRenderingContext2D, string]>) {
        ctx.save();
        ctx.translate(x, yy);
        ctx.rotate(rot);
        ctx.fillStyle = fill;
        ctx.fillText(name, 0, 0);
        ctx.restore();
      }
      // Chisel highlight on the lower lip of each carved letter
      a.save();
      a.translate(x + 1.2, yy + 1.6);
      a.rotate(rot);
      a.fillStyle = "rgba(225,218,200,0.18)";
      a.fillText(name, 0, 0);
      a.restore();
      if (rand() < 0.08) {
        // Name violently scratched out of the record
        a.strokeStyle = "rgba(30,26,20,0.85)";
        h.strokeStyle = "rgb(40,40,40)";
        for (const ctx of [a, h]) {
          ctx.lineWidth = 3;
          ctx.beginPath();
          for (let k = 0; k < 5; k++) {
            ctx.moveTo(x - 2, yy - fs * 0.7 + k * 3 + rand() * 3);
            ctx.lineTo(x + tw + 2, yy - fs * 0.45 + k * 3 + rand() * 3);
          }
          ctx.stroke();
        }
      }
      x += tw + 12 + rand() * 18;
      if (rand() < 0.12) {
        a.strokeStyle = "rgba(44,40,32,0.8)";
        a.lineWidth = 2.6;
        spiralPath(a, x + 8, yy - 8, 9, 2.2, rand() * 6);
        a.stroke();
        h.strokeStyle = "rgb(60,60,60)";
        h.lineWidth = 3;
        spiralPath(h, x + 8, yy - 8, 9, 2.2, rand() * 6);
        h.stroke();
        x += 26;
      }
    }
    r.fillStyle = "rgba(255,255,255,0.12)";
    r.fillRect(0, y - rowH * 0.6, W, rowH * 0.8);
  }
  // Damp streaks + grime toward the floor
  for (let i = 0; i < 50; i++) {
    const x = rand() * W;
    const len = 60 + rand() * H * 0.5;
    const g = a.createLinearGradient(x, 0, x, len);
    g.addColorStop(0, "rgba(28,26,20,0.3)");
    g.addColorStop(1, "rgba(28,26,20,0)");
    a.fillStyle = g;
    a.fillRect(x, 0, 3 + rand() * 8, len);
  }
  const fg = a.createLinearGradient(0, H * 0.75, 0, H);
  fg.addColorStop(0, "rgba(20,24,20,0)");
  fg.addColorStop(1, "rgba(20,24,20,0.45)");
  a.fillStyle = fg;
  a.fillRect(0, 0, W, H);
  const img = a.getImageData(0, 0, W, H);
  const d = img.data;
  for (let i = 0; i < W * H; i++) {
    const n = (rand() - 0.5) * 14;
    d[i * 4] += n;
    d[i * 4 + 1] += n;
    d[i * 4 + 2] += n;
  }
  a.putImageData(img, 0, 0);
  return {
    map: finalizeTex(ac, true, 1, 1),
    roughnessMap: finalizeTex(rc, false, 1, 1),
    normalMap: heightToNormalTexture(heightFromCanvas(h, W, H), W, H, 3.0, 1, 1),
  };
}

/**
 * Sepia 1974 class photograph: thirteen students and one teacher in two rows in front of the old
 * barangay hall and its well. One girl in the front row (brow scar) is ringed by a small red spiral.
 */
export function createClassPhoto1974Texture(): THREE.CanvasTexture {
  const W = 900;
  const H = 720;
  const rand = mulberry32(1974);
  const [c, g] = makeCanvas(W, H);
  g.fillStyle = "#ece2c8";
  g.fillRect(0, 0, W, H);
  const ix = 40;
  const iy = 40;
  const iw = W - 80;
  const ih = 540;
  const bg = g.createLinearGradient(0, iy, 0, iy + ih);
  bg.addColorStop(0, "#c2a77c");
  bg.addColorStop(0.5, "#9a7d57");
  bg.addColorStop(1, "#6a533a");
  g.fillStyle = bg;
  g.fillRect(ix, iy, iw, ih);
  // Barangay hall facade behind them
  g.fillStyle = "rgba(92,72,50,0.75)";
  g.fillRect(ix + 70, iy + 40, iw - 140, 210);
  g.fillStyle = "rgba(60,46,32,0.8)";
  g.beginPath();
  g.moveTo(ix + 40, iy + 50);
  g.lineTo(W / 2, iy + 6);
  g.lineTo(W - ix - 40, iy + 50);
  g.closePath();
  g.fill();
  g.fillStyle = "rgba(50,38,26,0.7)";
  for (let i = 0; i < 4; i++) g.fillRect(ix + 120 + i * 165, iy + 110, 70, 90);
  g.fillStyle = "rgba(235,222,196,0.75)";
  g.font = '900 30px "DejaVu Serif", Georgia, serif';
  g.textAlign = "center";
  g.fillText("BRGY. SAN ISIDRO", W / 2, iy + 86);
  const person = (x: number, y: number, s: number, opts: { teacher?: boolean; mela?: boolean; faded?: boolean }) => {
    g.save();
    g.globalAlpha = opts.faded ? 0.55 : 1;
    g.strokeStyle = "#2c2118";
    g.lineWidth = 5 * s;
    g.fillStyle = opts.teacher ? "#4a3826" : rand() > 0.5 ? "#e6dbc2" : "#7a6146";
    g.beginPath();
    g.roundRect(x - 26 * s, y, 52 * s, 92 * s, 24 * s);
    g.fill();
    g.stroke();
    g.fillStyle = "#f1e7d2";
    g.beginPath();
    g.ellipse(x, y - 30 * s, 40 * s, 36 * s, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = "#2c2118";
    g.beginPath();
    g.ellipse(x, y - 52 * s, 38 * s, 18 * s, 0, Math.PI, 0);
    g.fill();
    for (const sd of [-1, 1]) {
      g.beginPath();
      g.ellipse(x + sd * 13 * s, y - 30 * s, 4.5 * s, 6 * s, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.lineWidth = 3.5 * s;
    g.beginPath();
    g.moveTo(x - 8 * s, y - 14 * s);
    g.lineTo(x + 8 * s, y - 14 * s);
    g.stroke();
    if (opts.mela) {
      g.strokeStyle = "#f8f2e4";
      g.lineWidth = 3 * s;
      g.beginPath();
      g.moveTo(x - 19 * s, y - 49 * s);
      g.lineTo(x - 13 * s, y - 39 * s);
      g.stroke();
      g.strokeStyle = "rgba(170,24,24,0.95)";
      g.lineWidth = 5;
      spiralPath(g, x, y - 20 * s, 78 * s, 1.15, -1.2);
      g.stroke();
    }
    g.restore();
  };
  // Back row: 7 students + teacher at the end
  for (let i = 0; i < 7; i++) person(ix + 110 + i * 92, iy + 300, 0.95, { faded: i === 2 || i === 5 });
  person(ix + 110 + 7 * 92 - 20, iy + 288, 1.12, { teacher: true });
  // Front row: 6 students, Mela second from the left
  for (let i = 0; i < 6; i++) person(ix + 150 + i * 100, iy + 400, 1.05, { mela: i === 1, faded: i === 4 });
  g.fillStyle = "#3a2d22";
  g.font = 'italic 700 46px "DejaVu Serif", Georgia, serif';
  g.textAlign = "center";
  g.fillText("San Isidro — 1974", W / 2, iy + ih + 78);
  const vg = g.createRadialGradient(W / 2, H / 2, 160, W / 2, H / 2, 600);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(90,60,30,0.42)");
  g.fillStyle = vg;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 30; i++) {
    g.fillStyle = `rgba(120,90,50,${0.05 + rand() * 0.1})`;
    g.beginPath();
    g.arc(rand() * W, rand() * H, 4 + rand() * 30, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * What the well water mirrors: looking UP out of the barangay-hall well at the night sky of San Isidro,
 * ringed by the dark silhouettes of the copied residents leaning over the rim with pale spiral eyes.
 */
export function createWellMirrorTexture(): THREE.CanvasTexture {
  const S = 1024;
  const rand = mulberry32(51);
  const [c, g] = makeCanvas(S, S);
  const sky = g.createRadialGradient(S / 2, S / 2, 10, S / 2, S / 2, S * 0.5);
  sky.addColorStop(0, "#5a7fa8");
  sky.addColorStop(0.55, "#2a4266");
  sky.addColorStop(1, "#0c1626");
  g.fillStyle = sky;
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = `rgba(230,240,255,${0.3 + rand() * 0.6})`;
    g.beginPath();
    g.arc(S / 2 + (rand() - 0.5) * S * 0.6, S / 2 + (rand() - 0.5) * S * 0.6, 1 + rand() * 2.2, 0, Math.PI * 2);
    g.fill();
  }
  // Moon
  g.fillStyle = "#f2f0dc";
  g.beginPath();
  g.arc(S * 0.58, S * 0.42, 34, 0, Math.PI * 2);
  g.fill();
  // Stone rim ring
  g.strokeStyle = "#1a1a1c";
  g.lineWidth = S * 0.12;
  g.beginPath();
  g.arc(S / 2, S / 2, S * 0.44, 0, Math.PI * 2);
  g.stroke();
  // Ring of residents leaning over the rim, heads pointing to the centre
  const n = 11;
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2 + rand() * 0.1;
    const rr = S * 0.33;
    const x = S / 2 + Math.cos(ang) * rr;
    const y = S / 2 + Math.sin(ang) * rr;
    g.save();
    g.translate(x, y);
    g.rotate(ang + Math.PI / 2);
    g.fillStyle = "#0b0d12";
    g.beginPath();
    g.ellipse(0, 40, 62, 60, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(0, -10, 50, 46, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "rgba(200,255,250,0.95)";
    g.lineWidth = 3.4;
    for (const sd of [-1, 1]) {
      spiralPath(g, sd * 17, -14, 11, 2.2, rand() * 6);
      g.stroke();
    }
    g.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
