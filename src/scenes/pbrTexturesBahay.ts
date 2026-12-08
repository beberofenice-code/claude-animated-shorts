// Procedural PBR texture sets for the provincial Filipino "bahay" interiors (ZERO cartoon outlines, 100% PBR).
// Woven bamboo sawali wall panels, hand-woven buri banig floor mats, worn grey concrete, and dark yard soil.
import * as THREE from "three";
import { PBRMapSet, finalizeTex, heightToNormalTexture, makeCanvas, mulberry32 } from "./pbrTextures";

const clamp255 = (v: number) => Math.max(0, Math.min(255, Math.round(v)));

function hexToRgb(hex: string): [number, number, number] {
  const c = new THREE.Color(hex);
  return [c.r * 255, c.g * 255, c.b * 255];
}

/**
 * Woven bamboo "sawali" panel: flat 3 cm bamboo strips woven in a diagonal 2/2 twill.
 * One tile = 1.0 m. Tan / olive aged tones, crisp over-under normal map.
 */
export function createSawaliPBR(repX = 1, repY = 1): PBRMapSet {
  const S = 512;
  const STRIP = 32; // 16 strips per tile; mapped at 0.8 m per tile -> ~5 cm bamboo strips
  const rand = mulberry32(7731);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const hBuf = new Float32Array(S * S);

  const baseTones = ["#b9a46c", "#ad9862", "#a39a62", "#968a58", "#c2ad7c", "#8c8456", "#b39c5e", "#a0925c"];
  const stripColA: Array<[number, number, number]> = [];
  const stripColB: Array<[number, number, number]> = [];
  const count = S / STRIP;
  for (let i = 0; i < count; i++) {
    const ca = hexToRgb(baseTones[Math.floor(rand() * baseTones.length)]);
    const cb = hexToRgb(baseTones[Math.floor(rand() * baseTones.length)]);
    const ja = (rand() - 0.5) * 18;
    const jb = (rand() - 0.5) * 18;
    stripColA.push([ca[0] + ja, ca[1] + ja, ca[2] + ja * 0.6]);
    stripColB.push([cb[0] + jb, cb[1] + jb, cb[2] + jb * 0.6]);
  }

  const aImg = actx.createImageData(S, S);
  const rImg = rctx.createImageData(S, S);
  const ad = aImg.data;
  const rd = rImg.data;

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const pa = (x + y) % S;
      const pb = (x - y + S * 2) % S;
      const sa = Math.floor(pa / STRIP);
      const sb = Math.floor(pb / STRIP);
      const fa = (pa % STRIP) / STRIP;
      const fb = (pb % STRIP) / STRIP;
      const aOnTop = (sb - sa + 4 * S) % 4 < 2;
      const f = aOnTop ? fa : fb;
      const col = aOnTop ? stripColA[sa] : stripColB[sb];

      // Rounded strip profile: bright crown, darker near strip edges, deep shadow in the weave gap
      const crown = Math.sin(f * Math.PI);
      const edge = f < 0.07 || f > 0.93 ? 0.68 : 1.0;
      const shade = (0.8 + 0.2 * crown) * edge;
      // Under-strip crossing shadow: the covered strip darkens where it dives under
      const fo = aOnTop ? fb : fa;
      const dive = fo < 0.1 || fo > 0.9 ? 0.9 : 1.0;
      const grain = (rand() - 0.5) * 10;
      const i = (y * S + x) * 4;
      ad[i] = clamp255(col[0] * shade * dive + grain);
      ad[i + 1] = clamp255(col[1] * shade * dive + grain);
      ad[i + 2] = clamp255(col[2] * shade * dive + grain * 0.7);
      ad[i + 3] = 255;

      const rough = 150 + (1 - crown) * 55 + (edge < 1 ? 40 : 0);
      rd[i] = rd[i + 1] = rd[i + 2] = clamp255(rough);
      rd[i + 3] = 255;

      hBuf[y * S + x] = (edge < 1 ? 0.1 : 0.42 + 0.3 * crown) + (dive < 1 ? -0.08 : 0) + (rand() - 0.5) * 0.02;
    }
  }
  actx.putImageData(aImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);

  // Aged grime / water-stain mottling
  for (let i = 0; i < 26; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const rad = 50 + rand() * 120;
    const g = actx.createRadialGradient(x, y, 4, x, y, rad);
    g.addColorStop(0, rand() > 0.6 ? "rgba(255,235,190,0.06)" : "rgba(40,30,12,0.12)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    actx.fillStyle = g;
    actx.fillRect(0, 0, S, S);
  }

  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(hBuf, S, S, 2.6, repX, repY),
  };
}

/**
 * Hand-woven buri "banig" sleeping/floor mat: plain-weave 1.5 cm straw strips with dyed
 * magenta / green / indigo stripe bands. One tile = 0.5 m.
 */
export function createBanigPBR(repX = 1, repY = 1): PBRMapSet {
  const S = 256;
  const STRIP = 8;
  const rand = mulberry32(8812);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const hBuf = new Float32Array(S * S);

  const natural = hexToRgb("#c7ae70");
  const count = S / STRIP;
  const colorFor = (idx: number, axis: number): [number, number, number] => {
    const k = idx % count;
    const dye =
      axis === 0
        ? k >= 6 && k <= 8
          ? "#a63a7c"
          : k === 10 || k === 11
          ? "#3c7a4e"
          : k >= 20 && k <= 22
          ? "#3d4f8a"
          : k === 24
          ? "#a63a7c"
          : null
        : k >= 14 && k <= 16
        ? "#a63a7c"
        : k === 18
        ? "#3c7a4e"
        : k >= 28 && k <= 29
        ? "#3d4f8a"
        : null;
    const base = dye ? hexToRgb(dye) : natural;
    const j = (((k * 7919) % 13) / 13 - 0.5) * 22;
    return [base[0] + j, base[1] + j, base[2] + j * 0.5];
  };
  const colX: Array<[number, number, number]> = [];
  const colY: Array<[number, number, number]> = [];
  for (let i = 0; i < count; i++) {
    colX.push(colorFor(i, 0));
    colY.push(colorFor(i, 1));
  }

  const aImg = actx.createImageData(S, S);
  const rImg = rctx.createImageData(S, S);
  const ad = aImg.data;
  const rd = rImg.data;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const sx = Math.floor(x / STRIP);
      const sy = Math.floor(y / STRIP);
      const xOnTop = (sx + sy) % 2 === 0;
      const f = xOnTop ? (y % STRIP) / STRIP : (x % STRIP) / STRIP;
      const col = xOnTop ? colX[sx] : colY[sy];
      const crown = Math.sin(f * Math.PI);
      const edge = f < 0.12 || f > 0.88 ? 0.76 : 1.0;
      const shade = (0.82 + 0.18 * crown) * edge;
      const n = (rand() - 0.5) * 12;
      const i = (y * S + x) * 4;
      ad[i] = clamp255(col[0] * shade + n);
      ad[i + 1] = clamp255(col[1] * shade + n);
      ad[i + 2] = clamp255(col[2] * shade + n * 0.6);
      ad[i + 3] = 255;
      rd[i] = rd[i + 1] = rd[i + 2] = clamp255(170 + (1 - crown) * 50);
      rd[i + 3] = 255;
      hBuf[y * S + x] = (edge < 1 ? 0.15 : 0.4 + 0.3 * crown) + (rand() - 0.5) * 0.03;
    }
  }
  actx.putImageData(aImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);

  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(hBuf, S, S, 2.2, repX, repY),
  };
}

/** Worn, stained grey concrete (kitchen floor, sink counter, hollow-block walls). One tile = 1.5 m. */
export function createWornConcretePBR(baseHex = "#6a6a63", repX = 1, repY = 1): PBRMapSet {
  const S = 512;
  const rand = mulberry32(9931);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const hBuf = new Float32Array(S * S);

  actx.fillStyle = baseHex;
  actx.fillRect(0, 0, S, S);
  rctx.fillStyle = "rgb(205,205,205)";
  rctx.fillRect(0, 0, S, S);

  // Damp stains, trowel sweeps and dark grime pooling
  for (let i = 0; i < 70; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const rad = 30 + rand() * 120;
    const dark = rand() > 0.42;
    const g = actx.createRadialGradient(x, y, 3, x, y, rad);
    g.addColorStop(0, dark ? "rgba(28,30,28,0.3)" : "rgba(150,148,136,0.22)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    actx.fillStyle = g;
    actx.fillRect(0, 0, S, S);
    const gr = rctx.createRadialGradient(x, y, 3, x, y, rad);
    gr.addColorStop(0, dark ? "rgba(120,120,120,0.5)" : "rgba(240,240,240,0.4)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    rctx.fillStyle = gr;
    rctx.fillRect(0, 0, S, S);
  }

  // Hairline cracks (tileable-ish wandering polylines)
  actx.strokeStyle = "rgba(20,20,18,0.32)";
  actx.lineWidth = 1.1;
  const crackMask = new Uint8Array(S * S);
  for (let c = 0; c < 4; c++) {
    let x = rand() * S;
    let y = rand() * S;
    let ang = rand() * Math.PI * 2;
    actx.beginPath();
    actx.moveTo(x, y);
    for (let k = 0; k < 40; k++) {
      ang += (rand() - 0.5) * 1.1;
      x += Math.cos(ang) * 7;
      y += Math.sin(ang) * 7;
      actx.lineTo(x, y);
      const xi = ((Math.round(x) % S) + S) % S;
      const yi = ((Math.round(y) % S) + S) % S;
      crackMask[yi * S + xi] = 1;
    }
    actx.stroke();
  }

  const aImg = actx.getImageData(0, 0, S, S);
  const ad = aImg.data;
  for (let i = 0; i < S * S; i++) {
    const n = (rand() - 0.5) * 22;
    const idx = i * 4;
    ad[idx] = clamp255(ad[idx] + n);
    ad[idx + 1] = clamp255(ad[idx + 1] + n);
    ad[idx + 2] = clamp255(ad[idx + 2] + n * 0.9);
    hBuf[i] = 0.5 + (n / 255) * 2.4 - (crackMask[i] ? 0.25 : 0);
  }
  actx.putImageData(aImg, 0, 0);

  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(hBuf, S, S, 2.0, repX, repY),
  };
}

/** Dark packed night-yard soil with patchy grass, pebbles and leaf litter. One tile = 2 m. */
export function createYardGroundPBR(repX = 1, repY = 1): PBRMapSet {
  const S = 512;
  const rand = mulberry32(11213);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const hBuf = new Float32Array(S * S);

  actx.fillStyle = "#4a4030";
  actx.fillRect(0, 0, S, S);
  rctx.fillStyle = "rgb(230,230,230)";
  rctx.fillRect(0, 0, S, S);

  // Grass patches
  for (let i = 0; i < 40; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const rad = 30 + rand() * 90;
    const g = actx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, rand() > 0.5 ? "rgba(70,96,46,0.55)" : "rgba(52,74,38,0.5)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    actx.fillStyle = g;
    actx.fillRect(0, 0, S, S);
  }
  // Grass blades
  for (let i = 0; i < 900; i++) {
    const x = rand() * S;
    const y = rand() * S;
    actx.strokeStyle = rand() > 0.5 ? "rgba(96,128,60,0.55)" : "rgba(58,82,40,0.6)";
    actx.lineWidth = 1 + rand();
    actx.beginPath();
    actx.moveTo(x, y);
    actx.lineTo(x + (rand() - 0.5) * 8, y - 3 - rand() * 7);
    actx.stroke();
  }
  // Pebbles & dry leaves
  for (let i = 0; i < 160; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 1.5 + rand() * 4;
    actx.fillStyle = rand() > 0.6 ? "rgba(140,122,96,0.5)" : "rgba(26,20,14,0.6)";
    actx.beginPath();
    actx.ellipse(x, y, r, r * 0.7, rand() * Math.PI, 0, Math.PI * 2);
    actx.fill();
  }

  const aImg = actx.getImageData(0, 0, S, S);
  const ad = aImg.data;
  for (let i = 0; i < S * S; i++) {
    const n = (rand() - 0.5) * 26;
    const idx = i * 4;
    ad[idx] = clamp255(ad[idx] + n);
    ad[idx + 1] = clamp255(ad[idx + 1] + n * 0.9);
    ad[idx + 2] = clamp255(ad[idx + 2] + n * 0.7);
    hBuf[i] = 0.5 + (n / 255) * 3.0;
  }
  actx.putImageData(aImg, 0, 0);

  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(hBuf, S, S, 2.4, repX, repY),
  };
}

/** Small printed wall-calendar sheet (red month header, numeral grid) as a color CanvasTexture. */
export function createCalendarTexture(): THREE.CanvasTexture {
  const W = 256;
  const H = 360;
  const [c, ctx] = makeCanvas(W, H);
  ctx.fillStyle = "#efe9d8";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#b8302a";
  ctx.fillRect(0, 0, W, 84);
  ctx.fillStyle = "#f6e6c4";
  ctx.font = "bold 34px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("HUNYO", W / 2, 52);
  ctx.fillStyle = "#1c1a18";
  ctx.font = "bold 20px sans-serif";
  const days = ["L", "M", "M", "H", "B", "S", "L"];
  for (let i = 0; i < 7; i++) ctx.fillText(days[i], 22 + i * 35, 112);
  ctx.font = "18px sans-serif";
  let d = 1;
  for (let r = 0; r < 5 && d <= 30; r++) {
    for (let col = 0; col < 7 && d <= 30; col++) {
      if (r === 0 && col < 3) continue;
      ctx.fillStyle = col === 0 ? "#b8302a" : "#1c1a18";
      ctx.fillText(String(d), 22 + col * 35, 150 + r * 40);
      d++;
    }
  }
  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.lineWidth = 1;
  for (let r = 0; r <= 5; r++) {
    ctx.beginPath();
    ctx.moveTo(6, 124 + r * 40);
    ctx.lineTo(W - 6, 124 + r * 40);
    ctx.stroke();
  }
  // Circled date (the day it all began)
  ctx.strokeStyle = "#b8302a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(22 + 4 * 35, 144 + 2 * 40, 15, 15, 0, 0, Math.PI * 2);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Faded sepia family / santo portrait print for small picture frames. */
export function createPortraitTexture(seed = 1, tint = "#8a6a46"): THREE.CanvasTexture {
  const W = 192;
  const H = 240;
  const rand = mulberry32(5000 + seed);
  const [c, ctx] = makeCanvas(W, H);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#d9c7a4");
  g.addColorStop(1, tint);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Soft vignette + figure silhouette (head & shoulders)
  ctx.fillStyle = "rgba(60,40,26,0.75)";
  ctx.beginPath();
  ctx.ellipse(W / 2, H * 0.42, 34 + rand() * 6, 42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(W / 2, H * 0.95, 70, 48, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,240,210,0.35)";
  ctx.beginPath();
  ctx.ellipse(W / 2 - 8, H * 0.38, 12, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  const v = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, 150);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(30,18,8,0.55)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
