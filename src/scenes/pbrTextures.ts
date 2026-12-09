// Procedural high-resolution PBR texture & PMREM environment map generators for Three.js 3D worlds.
// Strict Visual Split: every 3D surface uses realistic PBR albedo + roughness + normal maps with ZERO cartoon outlines.
import * as THREE from "three";

export interface PBRMapSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("pbrTextures: failed to create 2D canvas");
  return [c, ctx];
}

/** Convert a grayscale height buffer (0..255) into a crisp tangent-space normal map CanvasTexture. */
function heightToNormalTexture(
  heightData: Float32Array,
  w: number,
  h: number,
  strength: number,
  repX: number,
  repY: number
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(w, h);
  const img = ctx.createImageData(w, h);
  const d = img.data;
  const at = (x: number, y: number) => heightData[((y + h) % h) * w + ((x + w) % w)];

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const hL = at(x - 1, y);
      const hR = at(x + 1, y);
      const hU = at(x, y - 1);
      const hD = at(x, y + 1);
      const dx = (hL - hR) * strength;
      const dy = (hU - hD) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);
      const i = (y * w + x) * 4;
      d[i] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
      d[i + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      d[i + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.anisotropy = 8;
  return tex;
}

function finalizeTex(canvas: HTMLCanvasElement, isColor: boolean, repX: number, repY: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.anisotropy = 8;
  return tex;
}

/** Realistic polished/worn garage concrete with trowel marks, expansion joints & glossy sheen variation. */
export function createConcreteFloorPBR(repX = 4, repY = 4): PBRMapSet {
  const S = 512;
  const rand = mulberry32(1042);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const hBuf = new Float32Array(S * S);

  // Base warm-cool concrete grey
  actx.fillStyle = "#3f434a";
  actx.fillRect(0, 0, S, S);
  rctx.fillStyle = "rgb(148,148,148)";
  rctx.fillRect(0, 0, S, S);

  // Broad trowel & damp sheen patches (creates gorgeous specular reflections under hex LEDs!)
  for (let i = 0; i < 65; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const rad = 40 + rand() * 110;
    const bright = rand() > 0.5;
    const gA = actx.createRadialGradient(x, y, 4, x, y, rad);
    gA.addColorStop(0, bright ? "rgba(86,92,102,0.22)" : "rgba(32,35,40,0.28)");
    gA.addColorStop(1, "rgba(0,0,0,0)");
    actx.fillStyle = gA;
    actx.fillRect(0, 0, S, S);

    const gR = rctx.createRadialGradient(x, y, 4, x, y, rad);
    // Glossy oil/sealed patches have lower roughness (65..95), rough dry patches higher (175..215)
    gR.addColorStop(0, bright ? "rgba(62,62,62,0.55)" : "rgba(215,215,215,0.45)");
    gR.addColorStop(1, "rgba(148,148,148,0)");
    rctx.fillStyle = gR;
    rctx.fillRect(0, 0, S, S);
  }

  // Fine mineral aggregate speckle & height buffer
  const aImg = actx.getImageData(0, 0, S, S);
  const ad = aImg.data;
  for (let i = 0; i < S * S; i++) {
    const n = (rand() - 0.5) * 24;
    const idx = i * 4;
    ad[idx] = Math.max(0, Math.min(255, ad[idx] + n));
    ad[idx + 1] = Math.max(0, Math.min(255, ad[idx + 1] + n));
    ad[idx + 2] = Math.max(0, Math.min(255, ad[idx + 2] + n));
    hBuf[i] = 0.5 + (n / 255) * 2.2;
  }
  actx.putImageData(aImg, 0, 0);

  // Subtle concrete slab expansion joints
  actx.strokeStyle = "rgba(18,20,24,0.65)";
  actx.lineWidth = 3;
  rctx.strokeStyle = "rgb(235,235,235)";
  rctx.lineWidth = 4;
  for (const pos of [S * 0.5]) {
    actx.beginPath();
    actx.moveTo(0, pos);
    actx.lineTo(S, pos);
    actx.moveTo(pos, 0);
    actx.lineTo(pos, S);
    actx.stroke();
    rctx.beginPath();
    rctx.moveTo(0, pos);
    rctx.lineTo(S, pos);
    rctx.moveTo(pos, 0);
    rctx.lineTo(pos, S);
    rctx.stroke();
    for (let k = 0; k < S; k++) {
      for (let d = -2; d <= 2; d++) {
        const y = ((Math.round(pos) + d + S) % S);
        const x = ((Math.round(pos) + d + S) % S);
        hBuf[y * S + k] -= 0.45;
        hBuf[k * S + x] -= 0.45;
      }
    }
  }

  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(hBuf, S, S, 1.8, repX, repY),
  };
}

/** Realistic painted plaster or drywall PBR set (great for moody blue room & garage walls). */
export function createPaintedWallPBR(baseHex: string, repX = 3, repY = 2): PBRMapSet {
  const S = 512;
  const rand = mulberry32(2077);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const hBuf = new Float32Array(S * S);

  actx.fillStyle = baseHex;
  actx.fillRect(0, 0, S, S);
  rctx.fillStyle = "rgb(208,208,208)";
  rctx.fillRect(0, 0, S, S);

  // Soft plaster tone mottling
  for (let i = 0; i < 45; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const rad = 50 + rand() * 130;
    const light = rand() > 0.5;
    // Draw each blotch with wrap-around copies so the tile stays seamless (no checkerboard seams).
    for (const ox of [-S, 0, S]) {
      for (const oy of [-S, 0, S]) {
        const g = actx.createRadialGradient(x + ox, y + oy, 4, x + ox, y + oy, rad);
        g.addColorStop(0, light ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.08)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        actx.fillStyle = g;
        actx.fillRect(0, 0, S, S);
      }
    }
  }

  // Fine paint roller stipple
  const aImg = actx.getImageData(0, 0, S, S);
  const ad = aImg.data;
  for (let i = 0; i < S * S; i++) {
    const n = (rand() - 0.5) * 10;
    const idx = i * 4;
    ad[idx] = Math.max(0, Math.min(255, ad[idx] + n));
    ad[idx + 1] = Math.max(0, Math.min(255, ad[idx + 1] + n));
    ad[idx + 2] = Math.max(0, Math.min(255, ad[idx + 2] + n));
    hBuf[i] = 0.5 + (n / 255) * 1.4;
  }
  actx.putImageData(aImg, 0, 0);

  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(hBuf, S, S, 0.9, repX, repY),
  };
}

/** Realistic wood planks with grain streaks, plank bevel seams, and satin finish roughness. */
export function createWoodPlankPBR(baseHex = "#6c4830", darkHex = "#3d2516", repX = 3, repY = 3): PBRMapSet {
  const S = 512;
  const rand = mulberry32(3191);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const hBuf = new Float32Array(S * S);

  const planks = 6;
  const plankH = S / planks;

  for (let p = 0; p < planks; p++) {
    const y0 = p * plankH;
    const toneShift = (rand() - 0.5) * 18;
    const baseCol = new THREE.Color(baseHex);
    baseCol.offsetHSL(0, (rand() - 0.5) * 0.04, toneShift / 255);
    actx.fillStyle = `#${baseCol.getHexString()}`;
    actx.fillRect(0, y0, S, plankH);

    const roughVal = Math.round(120 + rand() * 55);
    rctx.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
    rctx.fillRect(0, y0, S, plankH);

    // Fine longitudinal wood grain lines
    for (let g = 0; g < 36; g++) {
      const gy = y0 + rand() * plankH;
      actx.strokeStyle = rand() > 0.45 ? "rgba(32,18,10,0.16)" : "rgba(255,220,180,0.08)";
      actx.lineWidth = 1 + rand() * 2.2;
      actx.beginPath();
      actx.moveTo(0, gy);
      actx.bezierCurveTo(S * 0.33, gy + (rand() - 0.5) * 6, S * 0.66, gy + (rand() - 0.5) * 6, S, gy);
      actx.stroke();
    }

    // Plank horizontal groove + vertical butt joint
    actx.fillStyle = darkHex;
    actx.fillRect(0, y0, S, 3);
    rctx.fillStyle = "rgb(235,235,235)";
    rctx.fillRect(0, y0, S, 4);

    const jointX = Math.floor((rand() * 0.7 + 0.15) * S);
    actx.fillRect(jointX, y0, 3, plankH);
    rctx.fillRect(jointX, y0, 4, plankH);

    for (let y = Math.floor(y0); y < Math.min(S, Math.floor(y0 + plankH)); y++) {
      const distEdge = Math.min(y - y0, y0 + plankH - y);
      for (let x = 0; x < S; x++) {
        const grain = Math.sin(y * 0.45 + Math.sin(x * 0.02 + p) * 2.2) * 0.04;
        const seam = distEdge < 3 || Math.abs(x - jointX) < 2 ? -0.42 : 0;
        hBuf[y * S + x] = 0.5 + grain + seam + (rand() - 0.5) * 0.03;
      }
    }
  }

  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(hBuf, S, S, 2.2, repX, repY),
  };
}

/** Quilted woven fabric PBR texture (bed duvet, blankets, curtains). */
export function createFabricPBR(baseHex = "#243b5e", stitchHex = "#182842", repX = 4, repY = 4): PBRMapSet {
  const S = 256;
  const rand = mulberry32(4409);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const hBuf = new Float32Array(S * S);

  actx.fillStyle = baseHex;
  actx.fillRect(0, 0, S, S);
  rctx.fillStyle = "rgb(224,224,224)";
  rctx.fillRect(0, 0, S, S);

  // Fine cloth weave cross-hatch
  for (let y = 0; y < S; y += 4) {
    actx.fillStyle = y % 8 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.04)";
    actx.fillRect(0, y, S, 2);
  }
  for (let x = 0; x < S; x += 4) {
    actx.fillStyle = x % 8 === 0 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.035)";
    actx.fillRect(x, 0, 2, S);
  }

  // Subtle diamond quilting stitch pattern
  actx.strokeStyle = stitchHex;
  actx.lineWidth = 2;
  const step = 64;
  for (let i = -S; i <= S * 2; i += step) {
    actx.beginPath();
    actx.moveTo(i, 0);
    actx.lineTo(i + S, S);
    actx.moveTo(i, S);
    actx.lineTo(i + S, 0);
    actx.stroke();
  }

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const d1 = Math.abs(((x - y + S * 4) % step) - step * 0.5) / (step * 0.5);
      const d2 = Math.abs(((x + y) % step) - step * 0.5) / (step * 0.5);
      const puff = Math.min(d1, d2);
      hBuf[y * S + x] = 0.35 + puff * 0.35 + (rand() - 0.5) * 0.04;
    }
  }

  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(hBuf, S, S, 1.5, repX, repY),
  };
}

/** Painted concrete cinderblock wall PBR texture for realistic garage walls. */
export function createCinderBlockPBR(baseHex = "#393e47", repX = 4, repY = 2): PBRMapSet {
  const S = 512;
  const rand = mulberry32(5512);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const hBuf = new Float32Array(S * S);

  actx.fillStyle = baseHex;
  actx.fillRect(0, 0, S, S);
  rctx.fillStyle = "rgb(218,218,218)";
  rctx.fillRect(0, 0, S, S);

  const rows = 8;
  const cols = 4;
  const rh = S / rows;
  const cw = S / cols;

  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * cw + off;
      const by = r * rh;
      const col = new THREE.Color(baseHex);
      col.offsetHSL(0, 0, (rand() - 0.5) * 0.05);
      actx.fillStyle = `#${col.getHexString()}`;
      actx.fillRect(bx + 3, by + 3, cw - 6, rh - 6);
    }
  }

  const img = actx.getImageData(0, 0, S, S);
  const d = img.data;
  for (let y = 0; y < S; y++) {
    const row = Math.floor(y / rh);
    const off = (row % 2) * (cw * 0.5);
    const inRowY = y % rh;
    for (let x = 0; x < S; x++) {
      const inColX = (x - off + S) % cw;
      const mortar = inRowY < 4 || inColX < 4;
      const n = (rand() - 0.5) * 18;
      const idx = (y * S + x) * 4;
      if (mortar) {
        d[idx] *= 0.65;
        d[idx + 1] *= 0.65;
        d[idx + 2] *= 0.65;
      } else {
        d[idx] = Math.max(0, Math.min(255, d[idx] + n));
        d[idx + 1] = Math.max(0, Math.min(255, d[idx + 1] + n));
        d[idx + 2] = Math.max(0, Math.min(255, d[idx + 2] + n));
      }
      hBuf[y * S + x] = mortar ? 0.12 : 0.65 + (n / 255) * 1.1;
    }
  }
  actx.putImageData(img, 0, 0);

  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(hBuf, S, S, 2.4, repX, repY),
  };
}

/** Dusty ochre rocky canyon / mine floor PBR texture for dusk outdoor scenes. */
export function createCanyonDirtPBR(repX = 6, repY = 6): PBRMapSet {
  const S = 512;
  const rand = mulberry32(6671);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const hBuf = new Float32Array(S * S);

  actx.fillStyle = "#7c573c";
  actx.fillRect(0, 0, S, S);
  rctx.fillStyle = "rgb(225,225,225)";
  rctx.fillRect(0, 0, S, S);

  // Layered soil patches & pebbles
  for (let i = 0; i < 80; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const rad = 20 + rand() * 85;
    const g = actx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, rand() > 0.5 ? "rgba(156,110,72,0.32)" : "rgba(68,44,30,0.34)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    actx.fillStyle = g;
    actx.fillRect(0, 0, S, S);
  }
  for (let i = 0; i < 240; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 1.5 + rand() * 4.5;
    actx.fillStyle = rand() > 0.5 ? "rgba(182,146,110,0.45)" : "rgba(52,34,24,0.45)";
    actx.beginPath();
    actx.ellipse(x, y, r, r * 0.72, rand() * Math.PI, 0, Math.PI * 2);
    actx.fill();
  }

  const img = actx.getImageData(0, 0, S, S);
  const d = img.data;
  for (let i = 0; i < S * S; i++) {
    const n = (rand() - 0.5) * 26;
    const idx = i * 4;
    d[idx] = Math.max(0, Math.min(255, d[idx] + n));
    d[idx + 1] = Math.max(0, Math.min(255, d[idx + 1] + n * 0.85));
    d[idx + 2] = Math.max(0, Math.min(255, d[idx + 2] + n * 0.7));
    hBuf[i] = 0.5 + (n / 255) * 2.5;
  }
  actx.putImageData(img, 0, 0);

  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(hBuf, S, S, 2.2, repX, repY),
  };
}

/** Weathered volcanic basalt: dark strata bands, rust/ochre oxidised streaks, cracks and pitted vesicles. */
export function createVolcanicRockPBR(repX = 8, repY = 3, seed = 9137): PBRMapSet {
  const S = 512;
  const rand = mulberry32(seed);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const hBuf = new Float32Array(S * S);

  actx.fillStyle = "#4f4541";
  actx.fillRect(0, 0, S, S);
  rctx.fillStyle = "rgb(232,232,232)";
  rctx.fillRect(0, 0, S, S);

  // Horizontal lava-flow strata (wrapping bands)
  for (let i = 0; i < 26; i++) {
    const y = rand() * S;
    const hgt = 6 + rand() * 38;
    const pick = rand();
    actx.fillStyle =
      pick < 0.3 ? "rgba(122,74,50,0.16)" : pick < 0.6 ? "rgba(30,26,26,0.18)" : pick < 0.8 ? "rgba(140,120,100,0.12)" : "rgba(92,84,80,0.15)";
    actx.beginPath();
    actx.moveTo(0, y);
    for (let x = 0; x <= S; x += 32) actx.lineTo(x, y + Math.sin(x * 0.02 + i) * 6 + (rand() - 0.5) * 5);
    for (let x = S; x >= 0; x -= 32) actx.lineTo(x, y + hgt + Math.sin(x * 0.017 + i * 2) * 7);
    actx.closePath();
    actx.fill();
  }
  // Mottled blotches (wrapped so the tile is seamless) — breaks up the strata into lumpy rock faces
  for (let i = 0; i < 150; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const rad = 10 + rand() * 60;
    const col = rand() > 0.55 ? "rgba(150,108,80,0.32)" : rand() > 0.5 ? "rgba(20,18,18,0.38)" : "rgba(120,116,112,0.28)";
    for (const ox of [-S, 0, S]) {
      for (const oy of [-S, 0, S]) {
        const g = actx.createRadialGradient(x + ox, y + oy, 2, x + ox, y + oy, rad);
        g.addColorStop(0, col);
        g.addColorStop(1, "rgba(0,0,0,0)");
        actx.fillStyle = g;
        actx.fillRect(0, 0, S, S);
      }
    }
  }
  // Cracks (dark, recessed, rougher)
  const crackCanvas = makeCanvas(S, S);
  const cctx = crackCanvas[1];
  cctx.fillStyle = "#000";
  cctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 34; i++) {
    let x = rand() * S;
    let y = rand() * S;
    actx.strokeStyle = "rgba(18,14,14,0.75)";
    cctx.strokeStyle = "#fff";
    actx.lineWidth = cctx.lineWidth = 1 + rand() * 2.2;
    actx.beginPath();
    cctx.beginPath();
    actx.moveTo(x, y);
    cctx.moveTo(x, y);
    const segs = 4 + Math.floor(rand() * 7);
    let ang = rand() * Math.PI * 2;
    for (let k = 0; k < segs; k++) {
      ang += (rand() - 0.5) * 1.2;
      x += Math.cos(ang) * (10 + rand() * 24);
      y += Math.sin(ang) * (8 + rand() * 18);
      actx.lineTo(x, y);
      cctx.lineTo(x, y);
    }
    actx.stroke();
    cctx.stroke();
  }
  // Vesicle pits
  for (let i = 0; i < 420; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 0.8 + rand() * 2.6;
    actx.fillStyle = rand() > 0.35 ? "rgba(20,16,16,0.55)" : "rgba(170,140,112,0.45)";
    actx.beginPath();
    actx.arc(x, y, r, 0, Math.PI * 2);
    actx.fill();
  }

  const img = actx.getImageData(0, 0, S, S);
  const cImg = cctx.getImageData(0, 0, S, S).data;
  const rImg = rctx.getImageData(0, 0, S, S);
  const d = img.data;
  const rd = rImg.data;
  for (let i = 0; i < S * S; i++) {
    const idx = i * 4;
    const n = (rand() - 0.5) * 30;
    d[idx] = Math.max(0, Math.min(255, d[idx] + n));
    d[idx + 1] = Math.max(0, Math.min(255, d[idx + 1] + n * 0.9));
    d[idx + 2] = Math.max(0, Math.min(255, d[idx + 2] + n * 0.85));
    const lum = (d[idx] + d[idx + 1] + d[idx + 2]) / 765;
    const crack = cImg[idx] / 255;
    hBuf[i] = 0.35 + lum * 0.9 - crack * 0.6 + (n / 255) * 2.0;
    const rv = 210 + crack * 40 - lum * 30;
    rd[idx] = rd[idx + 1] = rd[idx + 2] = Math.max(0, Math.min(255, rv));
  }
  actx.putImageData(img, 0, 0);
  rctx.putImageData(rImg, 0, 0);

  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(hBuf, S, S, 3.2, repX, repY),
  };
}

/** Sun-bleached packed-earth street with embedded flagstones, pebbles and cart ruts. */
export function createDustyStreetPBR(repX = 6, repY = 6, baseHex = "#b79c78"): PBRMapSet {
  const S = 512;
  const rand = mulberry32(4421);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const hBuf = new Float32Array(S * S);
  actx.fillStyle = baseHex;
  actx.fillRect(0, 0, S, S);
  rctx.fillStyle = "rgb(236,236,236)";
  rctx.fillRect(0, 0, S, S);
  const stoneMask = makeCanvas(S, S);
  const sm = stoneMask[1];
  sm.fillStyle = "#000";
  sm.fillRect(0, 0, S, S);
  // Irregular flagstones
  for (let i = 0; i < 46; i++) {
    const cx = rand() * S;
    const cy = rand() * S;
    const rx = 18 + rand() * 30;
    const ry = 14 + rand() * 24;
    const tone = 150 + Math.floor(rand() * 40);
    actx.fillStyle = `rgba(${tone},${tone - 14},${tone - 30},0.55)`;
    sm.fillStyle = "#fff";
    for (const c of [actx, sm]) {
      c.beginPath();
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2;
        const rr = 0.75 + rand() * 0.25;
        const px = cx + Math.cos(a) * rx * rr;
        const py = cy + Math.sin(a) * ry * rr;
        if (k === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.closePath();
      c.fill();
    }
    actx.strokeStyle = "rgba(70,56,42,0.45)";
    actx.lineWidth = 2;
    actx.stroke();
  }
  for (let i = 0; i < 60; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const rad = 20 + rand() * 80;
    const g = actx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, rand() > 0.5 ? "rgba(220,196,160,0.25)" : "rgba(96,72,50,0.22)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    actx.fillStyle = g;
    actx.fillRect(0, 0, S, S);
  }
  for (let i = 0; i < 300; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 1 + rand() * 3.2;
    actx.fillStyle = rand() > 0.5 ? "rgba(232,214,186,0.5)" : "rgba(80,62,46,0.5)";
    actx.beginPath();
    actx.ellipse(x, y, r, r * 0.7, rand() * Math.PI, 0, Math.PI * 2);
    actx.fill();
  }
  const img = actx.getImageData(0, 0, S, S);
  const mk = sm.getImageData(0, 0, S, S).data;
  const d = img.data;
  for (let i = 0; i < S * S; i++) {
    const idx = i * 4;
    const n = (rand() - 0.5) * 22;
    d[idx] = Math.max(0, Math.min(255, d[idx] + n));
    d[idx + 1] = Math.max(0, Math.min(255, d[idx + 1] + n * 0.9));
    d[idx + 2] = Math.max(0, Math.min(255, d[idx + 2] + n * 0.8));
    hBuf[i] = 0.45 + (mk[idx] / 255) * 0.35 + (n / 255) * 2.2;
  }
  actx.putImageData(img, 0, 0);
  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(hBuf, S, S, 2.4, repX, repY),
  };
}

/** Tileable rippled-water normal map (layered wrapped sine swells + fine chop). */
export function createWaterNormalTexture(repX = 8, repY = 8): THREE.CanvasTexture {
  const S = 256;
  const rand = mulberry32(777);
  const hBuf = new Float32Array(S * S);
  const waves: Array<[number, number, number, number]> = [];
  for (let i = 0; i < 9; i++) {
    waves.push([1 + Math.floor(rand() * 6), 1 + Math.floor(rand() * 6), rand() * Math.PI * 2, 0.4 + rand() * 0.6]);
  }
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      let h = 0;
      for (const [kx, ky, ph, a] of waves) {
        h += Math.sin(((x * kx + y * ky) / S) * Math.PI * 2 + ph) * a;
      }
      hBuf[y * S + x] = 0.5 + h * 0.06;
    }
  }
  return heightToNormalTexture(hBuf, S, S, 6.0, repX, repY);
}

/** Generate a realistic procedural PMREM environment map for glossy clearcoat cars, gold & chrome. */
export function createProceduralEnvMap(
  renderer: THREE.WebGLRenderer,
  preset: "garage_night" | "moody_blue_room" | "dusk_gold" | "desert_day" | "storm_grey"
): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const [c, ctx] = makeCanvas(512, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);

  if (preset === "garage_night") {
    g.addColorStop(0.0, "#101826");
    g.addColorStop(0.45, "#1a2333");
    g.addColorStop(0.55, "#11151d");
    g.addColorStop(1.0, "#0b0e14");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    // Bright overhead hex-style strip reflections for sleek car clearcoat highlights!
    ctx.fillStyle = "#e8f8ff";
    for (let x = 36; x < 480; x += 64) {
      ctx.fillRect(x, 18, 36, 12);
      ctx.fillRect(x + 28, 44, 34, 10);
    }
    // Warm amber work-light bounce on one side
    const wg = ctx.createRadialGradient(90, 125, 4, 90, 125, 65);
    wg.addColorStop(0, "rgba(255,180,90,0.95)");
    wg.addColorStop(1, "rgba(255,180,90,0)");
    ctx.fillStyle = wg;
    ctx.fillRect(0, 0, 512, 256);
  } else if (preset === "moody_blue_room") {
    g.addColorStop(0.0, "#12213d");
    g.addColorStop(0.5, "#1e365e");
    g.addColorStop(0.55, "#142038");
    g.addColorStop(1.0, "#0b1222");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    // Warm golden window patch reflection
    const wg = ctx.createRadialGradient(130, 105, 8, 130, 105, 76);
    wg.addColorStop(0, "rgba(255,212,132,1.0)");
    wg.addColorStop(1, "rgba(255,190,100,0)");
    ctx.fillStyle = wg;
    ctx.fillRect(0, 0, 512, 256);
  } else if (preset === "desert_day") {
    g.addColorStop(0.0, "#3f7fcf");
    g.addColorStop(0.42, "#a9c9ea");
    g.addColorStop(0.5, "#efe2c8");
    g.addColorStop(0.56, "#9a7f62");
    g.addColorStop(1.0, "#4a3a30");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    const sg = ctx.createRadialGradient(330, 52, 4, 330, 52, 50);
    sg.addColorStop(0, "rgba(255,250,232,1.0)");
    sg.addColorStop(1, "rgba(255,240,210,0)");
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, 512, 256);
  } else if (preset === "storm_grey") {
    g.addColorStop(0.0, "#2c3440");
    g.addColorStop(0.45, "#5f6a78");
    g.addColorStop(0.52, "#6d6a66");
    g.addColorStop(1.0, "#24201e");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
  } else {
    // dusk_gold
    g.addColorStop(0.0, "#1d1a46");
    g.addColorStop(0.32, "#673c70");
    g.addColorStop(0.47, "#ff9946");
    g.addColorStop(0.52, "#ffd982");
    g.addColorStop(0.58, "#4c2c28");
    g.addColorStop(1.0, "#1c131d");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    // Intense sun hotspot for gleaming gold nuggets
    const sg = ctx.createRadialGradient(256, 122, 6, 256, 122, 72);
    sg.addColorStop(0, "rgba(255,244,195,1.0)");
    sg.addColorStop(1, "rgba(255,170,70,0)");
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, 512, 256);
  }

  const equirect = new THREE.CanvasTexture(c);
  equirect.mapping = THREE.EquirectangularReflectionMapping;
  equirect.colorSpace = THREE.SRGBColorSpace;
  const rt = pmrem.fromEquirectangular(equirect);
  equirect.dispose();
  pmrem.dispose();
  return rt.texture;
}
