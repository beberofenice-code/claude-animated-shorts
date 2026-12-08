// Procedural PBR texture sets & printed canvas decals for the night-time Sari-Sari Store environment.
// Strict Visual Split: realistic albedo + roughness + normal maps only, ZERO cartoon outlines on 3D surfaces.
import * as THREE from "three";
import { PBRMapSet, finalizeTex, heightToNormalTexture, makeCanvas, mulberry32 } from "./pbrTextures";

function clamp255(v: number): number {
  return Math.max(0, Math.min(255, v));
}

/** Faded hand-painted plywood with chipped paint flakes exposing wood, grime streaks and sheet seams. */
export function createPaintedPlywoodPBR(baseHex = "#6f8f80", chipHex = "#8a6646", repX = 2, repY = 1): PBRMapSet {
  const S = 512;
  const rand = mulberry32(7731);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const hBuf = new Float32Array(S * S).fill(0.5);

  actx.fillStyle = baseHex;
  actx.fillRect(0, 0, S, S);
  rctx.fillStyle = "rgb(196,196,196)";
  rctx.fillRect(0, 0, S, S);

  // Uneven brush-roller tone patches
  for (let i = 0; i < 40; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const rad = 40 + rand() * 120;
    const g = actx.createRadialGradient(x, y, 3, x, y, rad);
    g.addColorStop(0, rand() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.09)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    actx.fillStyle = g;
    actx.fillRect(0, 0, S, S);
  }

  // Grime wash toward the bottom (dust, mop splashes)
  const grime = actx.createLinearGradient(0, S * 0.55, 0, S);
  grime.addColorStop(0, "rgba(20,16,12,0)");
  grime.addColorStop(1, "rgba(20,16,12,0.32)");
  actx.fillStyle = grime;
  actx.fillRect(0, 0, S, S);

  // Paint chips revealing bare plywood + slightly darker chip rims
  for (let i = 0; i < 26; i++) {
    const cx = rand() * S;
    const cy = rand() * S;
    const n = 5 + Math.floor(rand() * 4);
    const r = 2 + rand() * 7;
    actx.beginPath();
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const rr = r * (0.55 + rand() * 0.6);
      const px = cx + Math.cos(a) * rr * 1.5;
      const py = cy + Math.sin(a) * rr;
      if (k === 0) actx.moveTo(px, py);
      else actx.lineTo(px, py);
    }
    actx.closePath();
    actx.fillStyle = chipHex;
    actx.globalAlpha = 0.55 + rand() * 0.35;
    actx.fill();
    actx.globalAlpha = 1;
    rctx.fillStyle = "rgb(236,236,236)";
    rctx.beginPath();
    rctx.ellipse(cx, cy, r * 1.5, r, 0, 0, Math.PI * 2);
    rctx.fill();
    for (let y = Math.max(0, Math.floor(cy - r)); y < Math.min(S, cy + r); y++) {
      for (let x = Math.max(0, Math.floor(cx - r * 1.5)); x < Math.min(S, cx + r * 1.5); x++) {
        const d = Math.hypot((x - cx) / 1.5, y - cy) / r;
        if (d < 1) hBuf[y * S + x] = 0.22;
      }
    }
  }

  // Plywood sheet seam
  actx.fillStyle = "rgba(12,10,8,0.7)";
  actx.fillRect(0, S * 0.5 - 2, S, 4);
  for (let x = 0; x < S; x++) for (let d = -2; d <= 2; d++) hBuf[(Math.floor(S * 0.5) + d) * S + x] = 0.1;

  // Fine stipple
  const img = actx.getImageData(0, 0, S, S);
  const d = img.data;
  for (let i = 0; i < S * S; i++) {
    const n = (rand() - 0.5) * 12;
    const idx = i * 4;
    d[idx] = clamp255(d[idx] + n);
    d[idx + 1] = clamp255(d[idx + 1] + n);
    d[idx + 2] = clamp255(d[idx + 2] + n);
    hBuf[i] += (n / 255) * 1.2;
  }
  actx.putImageData(img, 0, 0);

  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(hBuf, S, S, 1.6, repX, repY),
  };
}

/** Galvanized corrugated roofing sheet (wavy ribs) with rust bloom and water streaks. Ribs run along V. */
export function createCorrugatedMetalPBR(repX = 6, repY = 1): PBRMapSet {
  const S = 512;
  const rand = mulberry32(8812);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const hBuf = new Float32Array(S * S);

  actx.fillStyle = "#5c6168";
  actx.fillRect(0, 0, S, S);
  rctx.fillStyle = "rgb(118,118,118)";
  rctx.fillRect(0, 0, S, S);

  // Rust blooms & drip streaks
  for (let i = 0; i < 26; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const rad = 18 + rand() * 70;
    const g = actx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, "rgba(128,70,34,0.75)");
    g.addColorStop(0.6, "rgba(104,58,30,0.35)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    actx.fillStyle = g;
    actx.fillRect(0, 0, S, S);
    const gr = rctx.createRadialGradient(x, y, 2, x, y, rad);
    gr.addColorStop(0, "rgba(232,232,232,0.9)");
    gr.addColorStop(1, "rgba(118,118,118,0)");
    rctx.fillStyle = gr;
    rctx.fillRect(0, 0, S, S);
  }
  for (let i = 0; i < 18; i++) {
    const x = rand() * S;
    actx.fillStyle = "rgba(70,40,22,0.25)";
    actx.fillRect(x, 0, 2 + rand() * 4, S);
  }

  const ribs = 8;
  const img = actx.getImageData(0, 0, S, S);
  const d = img.data;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const wave = Math.sin((x / S) * Math.PI * 2 * ribs);
      const shade = 1 + wave * 0.14;
      const idx = (y * S + x) * 4;
      const n = (rand() - 0.5) * 10;
      d[idx] = clamp255(d[idx] * shade + n);
      d[idx + 1] = clamp255(d[idx + 1] * shade + n);
      d[idx + 2] = clamp255(d[idx + 2] * shade + n);
      hBuf[y * S + x] = 0.5 + wave * 0.42 + (n / 255) * 0.6;
    }
  }
  actx.putImageData(img, 0, 0);

  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(hBuf, S, S, 1.4, repX, repY),
  };
}

/** Packed dark barangay dirt road with pebbles, tyre ruts and damp patches. */
export function createDirtRoadPBR(repX = 10, repY = 10): PBRMapSet {
  const S = 512;
  const rand = mulberry32(9917);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const hBuf = new Float32Array(S * S);

  actx.fillStyle = "#332c26";
  actx.fillRect(0, 0, S, S);
  rctx.fillStyle = "rgb(228,228,228)";
  rctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 70; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const rad = 24 + rand() * 90;
    const g = actx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, rand() > 0.5 ? "rgba(92,78,62,0.3)" : "rgba(18,14,12,0.38)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    actx.fillStyle = g;
    actx.fillRect(0, 0, S, S);
  }
  // Damp puddle-ish patches (lower roughness)
  for (let i = 0; i < 6; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const rad = 30 + rand() * 60;
    const gr = rctx.createRadialGradient(x, y, 2, x, y, rad);
    gr.addColorStop(0, "rgba(90,90,90,0.8)");
    gr.addColorStop(1, "rgba(228,228,228,0)");
    rctx.fillStyle = gr;
    rctx.fillRect(0, 0, S, S);
  }
  // Pebbles
  for (let i = 0; i < 300; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 1 + rand() * 3.5;
    actx.fillStyle = rand() > 0.5 ? "rgba(120,108,92,0.5)" : "rgba(14,10,8,0.5)";
    actx.beginPath();
    actx.ellipse(x, y, r, r * 0.7, rand() * Math.PI, 0, Math.PI * 2);
    actx.fill();
  }
  // Two faint tyre ruts along V
  for (const rx of [S * 0.3, S * 0.68]) {
    const g = actx.createLinearGradient(rx - 26, 0, rx + 26, 0);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.5, "rgba(10,8,6,0.3)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    actx.fillStyle = g;
    actx.fillRect(rx - 26, 0, 52, S);
  }

  const img = actx.getImageData(0, 0, S, S);
  const d = img.data;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = y * S + x;
      const n = (rand() - 0.5) * 22;
      const idx = i * 4;
      d[idx] = clamp255(d[idx] + n);
      d[idx + 1] = clamp255(d[idx + 1] + n * 0.9);
      d[idx + 2] = clamp255(d[idx + 2] + n * 0.8);
      const rut = Math.exp(-Math.pow((x - S * 0.3) / 22, 2)) + Math.exp(-Math.pow((x - S * 0.68) / 22, 2));
      hBuf[i] = 0.5 + (n / 255) * 2.4 - rut * 0.3;
    }
  }
  actx.putImageData(img, 0, 0);

  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(hBuf, S, S, 2.0, repX, repY),
  };
}

/** Woven polypropylene rice sack print (off-white weave with a red/blue brand band). */
export function createRiceSackTexture(): THREE.CanvasTexture {
  const S = 256;
  const rand = mulberry32(1203);
  const [c, ctx] = makeCanvas(S, S);
  ctx.fillStyle = "#c9c0ad";
  ctx.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.07)";
    ctx.fillRect(0, y, S, 1.5);
  }
  for (let x = 0; x < S; x += 3) {
    ctx.fillStyle = x % 6 === 0 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
    ctx.fillRect(x, 0, 1.5, S);
  }
  // Printed brand bands
  ctx.fillStyle = "#a8322c";
  ctx.fillRect(0, S * 0.3, S, S * 0.12);
  ctx.fillStyle = "#2c4f8e";
  ctx.fillRect(0, S * 0.46, S, S * 0.05);
  ctx.fillStyle = "#e9e2d2";
  ctx.font = `bold ${Math.floor(S * 0.085)}px "DejaVu Sans", Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("PREMIUM RICE  25kg", S * 0.5, S * 0.36);
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(70,60,48,0.12)" : "rgba(255,255,255,0.1)";
    ctx.fillRect(rand() * S, rand() * S, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

/** Faded hand-painted plywood store signboard: chipped red block letters on sun-bleached cream. */
export function createStoreSignTexture(title = "TOMAS STORE", subtitle = "SARI-SARI"): THREE.CanvasTexture {
  const W = 1024;
  const H = 232;
  const rand = mulberry32(4242);
  const [c, ctx] = makeCanvas(W, H);

  ctx.fillStyle = "#b9ab8c";
  ctx.fillRect(0, 0, W, H);
  // Sun-bleach & water stains
  for (let i = 0; i < 30; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const rad = 30 + rand() * 120;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, rand() > 0.5 ? "rgba(255,245,220,0.14)" : "rgba(80,60,40,0.16)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  // Red border stripe
  ctx.strokeStyle = "#8f2a22";
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#a82a22";
  ctx.font = `bold 128px "DejaVu Sans", "Arial Black", Arial, sans-serif`;
  ctx.fillText(title, W * 0.5, H * 0.46);
  ctx.fillStyle = "#2c4a74";
  ctx.font = `bold 40px "DejaVu Sans", Arial, sans-serif`;
  ctx.fillText(subtitle, W * 0.5, H * 0.84);

  // Chipped / flaked paint: punch cream speckles & flakes into the letters
  for (let i = 0; i < 520; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const r = 1 + rand() * 5;
    ctx.fillStyle = rand() > 0.3 ? "rgba(185,171,140,0.9)" : "rgba(120,100,78,0.6)";
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.6, r, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  // Drip streaks of grime from the top edge
  for (let i = 0; i < 14; i++) {
    const x = rand() * W;
    const g = ctx.createLinearGradient(0, 0, 0, 40 + rand() * 120);
    g.addColorStop(0, "rgba(60,45,30,0.35)");
    g.addColorStop(1, "rgba(60,45,30,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 3 + rand() * 6, H);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Aged white analog clock face: bold numerals 1–12, minute ticks, slight yellowing (hands are 3D meshes). */
export function createAnalogClockFaceTexture(size = 512): THREE.CanvasTexture {
  const S = size;
  const rand = mulberry32(1017);
  const [c, ctx] = makeCanvas(S, S);
  const cx = S / 2;
  const cy = S / 2;
  const R = S * 0.47;

  // Transparent outside the dial so it maps cleanly onto a disc
  ctx.clearRect(0, 0, S, S);
  const face = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R);
  face.addColorStop(0, "#d6d1c3");
  face.addColorStop(0.8, "#cdc6b4");
  face.addColorStop(1, "#b6ae9a");
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill();
  // Age spots
  for (let i = 0; i < 18; i++) {
    const a = rand() * Math.PI * 2;
    const rr = rand() * R * 0.9;
    const g = ctx.createRadialGradient(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 1, cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 8 + rand() * 30);
    g.addColorStop(0, "rgba(120,95,60,0.12)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
  }

  // Ticks
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const major = i % 5 === 0;
    const r0 = R * (major ? 0.8 : 0.86);
    const r1 = R * 0.92;
    ctx.strokeStyle = "#17171a";
    ctx.lineWidth = major ? S * 0.016 : S * 0.006;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }
  // Numerals
  ctx.fillStyle = "#15151a";
  ctx.font = `bold ${Math.floor(S * 0.135)}px "DejaVu Sans", Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let n = 1; n <= 12; n++) {
    const a = (n / 12) * Math.PI * 2 - Math.PI / 2;
    const rr = R * 0.64;
    ctx.fillText(String(n), cx + Math.cos(a) * rr, cy + Math.sin(a) * rr + S * 0.006);
  }
  // Tiny brand text
  ctx.font = `${Math.floor(S * 0.04)}px "DejaVu Sans", Arial, sans-serif`;
  ctx.fillStyle = "#3a3a40";
  ctx.fillText("QUARTZ", cx, cy + R * 0.34);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Red seven-segment LED readout (e.g. "10:17") on a near-black panel; use as emissiveMap (and map). */
export function createSevenSegmentTexture(text = "10:17", w = 512, h = 192): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(w, h);
  ctx.fillStyle = "#07060a";
  ctx.fillRect(0, 0, w, h);

  const digitH = h * 0.62;
  const digitW = digitH * 0.52;
  const t = Math.max(3, digitH * 0.11); // segment thickness
  const totalW = text.split("").reduce((acc, ch) => acc + (ch === ":" ? digitW * 0.42 : digitW * 1.22), 0);
  let x = (w - totalW) * 0.5;
  const y0 = (h - digitH) * 0.5;

  // Segment map: a b c d e f g  (top, top-right, bottom-right, bottom, bottom-left, top-left, middle)
  const SEG: Record<string, number[]> = {
    "0": [1, 1, 1, 1, 1, 1, 0],
    "1": [0, 1, 1, 0, 0, 0, 0],
    "2": [1, 1, 0, 1, 1, 0, 1],
    "3": [1, 1, 1, 1, 0, 0, 1],
    "4": [0, 1, 1, 0, 0, 1, 1],
    "5": [1, 0, 1, 1, 0, 1, 1],
    "6": [1, 0, 1, 1, 1, 1, 1],
    "7": [1, 1, 1, 0, 0, 0, 0],
    "8": [1, 1, 1, 1, 1, 1, 1],
    "9": [1, 1, 1, 1, 0, 1, 1],
  };
  const seg = (sx: number, sy: number, sw: number, sh: number, on: boolean) => {
    ctx.fillStyle = on ? "#ff3820" : "rgba(90,20,14,0.2)";
    ctx.beginPath();
    ctx.roundRect(sx, sy, sw, sh, t * 0.45);
    ctx.fill();
  };

  for (const ch of text) {
    if (ch === ":") {
      const r = t * 0.55;
      ctx.fillStyle = "#ff2a16";
      ctx.beginPath();
      ctx.arc(x + digitW * 0.2, y0 + digitH * 0.3, r, 0, Math.PI * 2);
      ctx.arc(x + digitW * 0.2, y0 + digitH * 0.7, r, 0, Math.PI * 2);
      ctx.fill();
      x += digitW * 0.42;
      continue;
    }
    const m = SEG[ch] ?? SEG["8"];
    const hh = digitH * 0.5;
    seg(x + t, y0, digitW - 2 * t, t, m[0] === 1); // a
    seg(x + digitW - t, y0 + t * 0.6, t, hh - t * 0.9, m[1] === 1); // b
    seg(x + digitW - t, y0 + hh + t * 0.3, t, hh - t * 0.9, m[2] === 1); // c
    seg(x + t, y0 + digitH - t, digitW - 2 * t, t, m[3] === 1); // d
    seg(x, y0 + hh + t * 0.3, t, hh - t * 0.9, m[4] === 1); // e
    seg(x, y0 + t * 0.6, t, hh - t * 0.9, m[5] === 1); // f
    seg(x + t, y0 + hh - t * 0.5, digitW - 2 * t, t, m[6] === 1); // g
    x += digitW * 1.22;
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * A family of generic (brand-free) sari-sari product labels: saturated matte wrap colors with a
 * light label panel, fake product-name bars, a small badge and barcode. Returned textures tile 1x1.
 */
export function createProductLabelTextures(count = 10, seed = 5150): THREE.CanvasTexture[] {
  const rand = mulberry32(seed);
  const wraps = ["#c62f27", "#2653a8", "#e0a826", "#2f8f45", "#d85f1e", "#7b2c86", "#17869a", "#b8213f", "#3a3f8f", "#5a8d2c", "#e46b9b", "#1f1f24"];
  const out: THREE.CanvasTexture[] = [];
  for (let k = 0; k < count; k++) {
    const S = 128;
    const [c, ctx] = makeCanvas(S, S);
    const wrap = wraps[Math.floor(rand() * wraps.length)];
    const accent = wraps[Math.floor(rand() * wraps.length)];
    ctx.fillStyle = wrap;
    ctx.fillRect(0, 0, S, S);

    // Light label panel (kept below bloom albedo)
    const panelH = S * (0.3 + rand() * 0.25);
    const panelY = S * (0.2 + rand() * 0.25);
    ctx.fillStyle = rand() > 0.35 ? "#d9d4c6" : "#e6c75a";
    ctx.beginPath();
    ctx.roundRect(S * 0.08, panelY, S * 0.84, panelH, 6);
    ctx.fill();
    // Fake product name bars
    ctx.fillStyle = accent;
    ctx.fillRect(S * 0.16, panelY + panelH * 0.22, S * 0.68, panelH * 0.22);
    ctx.fillStyle = "#24242a";
    ctx.fillRect(S * 0.2, panelY + panelH * 0.58, S * 0.6, panelH * 0.1);
    ctx.fillRect(S * 0.28, panelY + panelH * 0.74, S * 0.44, panelH * 0.08);
    // Badge dot
    ctx.fillStyle = rand() > 0.5 ? "#f2d24a" : "#e9e9e9";
    ctx.beginPath();
    ctx.arc(S * 0.82, S * 0.12, S * 0.07, 0, Math.PI * 2);
    ctx.fill();
    // Barcode
    ctx.fillStyle = "#e8e4da";
    ctx.fillRect(S * 0.6, S * 0.84, S * 0.32, S * 0.11);
    ctx.fillStyle = "#111";
    for (let b = 0; b < 12; b++) ctx.fillRect(S * 0.62 + b * (S * 0.024), S * 0.855, rand() > 0.5 ? 1.6 : 1, S * 0.08);
    // Horizontal stripe accent
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(0, S * 0.08, S, S * 0.04);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    out.push(tex);
  }
  return out;
}
