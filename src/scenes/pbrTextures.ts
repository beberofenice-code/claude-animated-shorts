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
    const g = actx.createRadialGradient(x, y, 4, x, y, rad);
    g.addColorStop(0, light ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.08)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    actx.fillStyle = g;
    actx.fillRect(0, 0, S, S);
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

/** Generic procedural noisy PBR surface (grass, asphalt, bark, rock) built from blotches + strokes + grain. */
function createNoisySurfacePBR(
  seed: number,
  base: string,
  blotches: string[],
  strokes: { colors: string[]; count: number; len: number; width: number; vertical: boolean } | null,
  grain: number,
  roughGray: number,
  normalStrength: number,
  repX: number,
  repY: number
): PBRMapSet {
  const S = 512;
  const rand = mulberry32(seed);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const hBuf = new Float32Array(S * S);
  actx.fillStyle = base;
  actx.fillRect(0, 0, S, S);
  rctx.fillStyle = `rgb(${roughGray},${roughGray},${roughGray})`;
  rctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 90; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const rad = 18 + rand() * 80;
    for (const ox of [-S, 0, S]) {
      for (const oy of [-S, 0, S]) {
        const g = actx.createRadialGradient(x + ox, y + oy, 2, x + ox, y + oy, rad);
        g.addColorStop(0, blotches[Math.floor(rand() * blotches.length)]);
        g.addColorStop(1, "rgba(0,0,0,0)");
        actx.fillStyle = g;
        actx.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
      }
    }
  }
  if (strokes) {
    actx.lineCap = "round";
    for (let i = 0; i < strokes.count; i++) {
      const x = rand() * S;
      const y = rand() * S;
      const a = strokes.vertical ? -Math.PI / 2 + (rand() - 0.5) * 0.9 : rand() * Math.PI * 2;
      const l = strokes.len * (0.5 + rand());
      actx.strokeStyle = strokes.colors[Math.floor(rand() * strokes.colors.length)];
      actx.lineWidth = strokes.width * (0.6 + rand() * 0.8);
      actx.beginPath();
      actx.moveTo(x, y);
      actx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      actx.stroke();
    }
  }
  const img = actx.getImageData(0, 0, S, S);
  const d = img.data;
  const rimg = rctx.getImageData(0, 0, S, S);
  const rd = rimg.data;
  for (let i = 0; i < S * S; i++) {
    const n = (rand() - 0.5) * grain;
    const idx = i * 4;
    const lum = (d[idx] + d[idx + 1] + d[idx + 2]) / 765;
    d[idx] = Math.max(0, Math.min(255, d[idx] + n));
    d[idx + 1] = Math.max(0, Math.min(255, d[idx + 1] + n));
    d[idx + 2] = Math.max(0, Math.min(255, d[idx + 2] + n));
    const rv = Math.max(0, Math.min(255, roughGray + n * 0.8 - lum * 20));
    rd[idx] = rd[idx + 1] = rd[idx + 2] = rv;
    hBuf[i] = lum + n / 255;
  }
  actx.putImageData(img, 0, 0);
  rctx.putImageData(rimg, 0, 0);
  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(hBuf, S, S, normalStrength, repX, repY),
  };
}

/** Mountain meadow grass with blade strokes & clover patches. */
export function createGrassPBR(repX = 10, repY = 10): PBRMapSet {
  return createNoisySurfacePBR(
    9127,
    "#3f5a2c",
    ["rgba(92,122,58,0.35)", "rgba(38,54,26,0.4)", "rgba(110,104,60,0.3)"],
    { colors: ["rgba(120,150,70,0.55)", "rgba(40,62,28,0.6)", "rgba(150,160,90,0.4)"], count: 2600, len: 9, width: 2.2, vertical: true },
    30,
    232,
    3.0,
    repX,
    repY
  );
}

/** Wet mountain-road asphalt with aggregate speckle & tar patches (low roughness puddle sheen). */
export function createAsphaltPBR(repX = 2, repY = 12): PBRMapSet {
  return createNoisySurfacePBR(
    5521,
    "#2b2d31",
    ["rgba(20,21,24,0.55)", "rgba(70,72,78,0.3)", "rgba(12,12,14,0.5)"],
    null,
    46,
    120,
    2.4,
    repX,
    repY
  );
}

/** Rough pine bark / granite rock surface. */
export function createRockPBR(baseHex = "#6a6a66", repX = 2, repY = 2): PBRMapSet {
  return createNoisySurfacePBR(
    3371,
    baseHex,
    ["rgba(40,40,42,0.4)", "rgba(150,150,140,0.3)", "rgba(90,96,70,0.3)"],
    { colors: ["rgba(30,30,32,0.45)", "rgba(170,168,160,0.35)"], count: 500, len: 14, width: 1.6, vertical: false },
    40,
    215,
    3.4,
    repX,
    repY
  );
}

/** Generate a realistic procedural PMREM environment map for glossy clearcoat cars, gold & chrome. */
export function createProceduralEnvMap(
  renderer: THREE.WebGLRenderer,
  preset: "garage_night" | "moody_blue_room" | "dusk_gold" | "storm_night" | "storm_day" | "warm_interior"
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
  } else if (preset === "storm_night" || preset === "storm_day") {
    const day = preset === "storm_day";
    g.addColorStop(0.0, day ? "#3a4656" : "#141c2a");
    g.addColorStop(0.45, day ? "#6b7888" : "#2a3546");
    g.addColorStop(0.55, day ? "#3c4a3a" : "#161d1c");
    g.addColorStop(1.0, day ? "#1e2620" : "#0a0d0e");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    const lg = ctx.createRadialGradient(330, 60, 4, 330, 60, 90);
    lg.addColorStop(0, "rgba(210,225,255,0.9)");
    lg.addColorStop(1, "rgba(210,225,255,0)");
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, 512, 256);
  } else if (preset === "warm_interior") {
    g.addColorStop(0.0, "#2a1e16");
    g.addColorStop(0.5, "#5a3e28");
    g.addColorStop(0.56, "#2c2018");
    g.addColorStop(1.0, "#140e0a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    const wg = ctx.createRadialGradient(256, 70, 6, 256, 70, 80);
    wg.addColorStop(0, "rgba(255,214,150,1)");
    wg.addColorStop(1, "rgba(255,190,110,0)");
    ctx.fillStyle = wg;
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
