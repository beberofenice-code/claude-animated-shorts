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

/** Generate a realistic procedural PMREM environment map for glossy clearcoat cars, gold & chrome. */
export function createProceduralEnvMap(
  renderer: THREE.WebGLRenderer,
  preset: "garage_night" | "moody_blue_room" | "dusk_gold"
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

// ---------------------------------------------------------------------------------------------
// Additional procedural PBR sets for Filipino street / karinderya worlds (ZERO cartoon outlines).
// ---------------------------------------------------------------------------------------------

function hexToRgbStr(hex: string): string {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}

function canvasToHeight(ctx: CanvasRenderingContext2D, w: number, h: number): Float32Array {
  const d = ctx.getImageData(0, 0, w, h).data;
  const out = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) out[i] = d[i * 4];
  return out;
}

/** Weathered painted steel with rust blooms & drip streaks (roll-up shutters, posts, roofing). */
export function createRustedMetalPBR(
  baseHex = "#7a8791",
  rustHex = "#6a371b",
  repX = 1,
  repY = 1,
  seed = 7731
): PBRMapSet {
  const S = 512;
  const rnd = mulberry32(seed);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);

  actx.fillStyle = baseHex;
  actx.fillRect(0, 0, S, S);
  rctx.fillStyle = "#8a8a8a";
  rctx.fillRect(0, 0, S, S);
  hctx.fillStyle = "#808080";
  hctx.fillRect(0, 0, S, S);

  // Faded paint patches
  for (let i = 0; i < 60; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const r = 30 + rnd() * 120;
    const g = actx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, `rgba(255,255,255,${0.04 + rnd() * 0.08})`);
    g.addColorStop(1, "rgba(255,255,255,0)");
    actx.fillStyle = g;
    actx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  // Rust blooms (rough + slightly raised/pitted)
  const rust = hexToRgbStr(rustHex);
  for (let i = 0; i < 150; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const r = 8 + rnd() * 70;
    const a = 0.25 + rnd() * 0.6;
    const g = actx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, `rgba(${rust},${a})`);
    g.addColorStop(0.6, `rgba(${rust},${a * 0.5})`);
    g.addColorStop(1, `rgba(${rust},0)`);
    actx.fillStyle = g;
    actx.fillRect(x - r, y - r, 2 * r, 2 * r);
    const rg = rctx.createRadialGradient(x, y, 1, x, y, r);
    rg.addColorStop(0, `rgba(235,235,235,${a})`);
    rg.addColorStop(1, "rgba(235,235,235,0)");
    rctx.fillStyle = rg;
    rctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    const hg = hctx.createRadialGradient(x, y, 1, x, y, r * 0.8);
    hg.addColorStop(0, `rgba(${rnd() > 0.5 ? "150,150,150" : "100,100,100"},${a * 0.7})`);
    hg.addColorStop(1, "rgba(128,128,128,0)");
    hctx.fillStyle = hg;
    hctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  // Vertical rust drip streaks
  for (let i = 0; i < 70; i++) {
    const x = rnd() * S;
    const y = rnd() * S * 0.8;
    const len = 20 + rnd() * 160;
    const w = 1 + rnd() * 4;
    const g = actx.createLinearGradient(0, y, 0, y + len);
    g.addColorStop(0, `rgba(${rust},0.55)`);
    g.addColorStop(1, `rgba(${rust},0)`);
    actx.fillStyle = g;
    actx.fillRect(x, y, w, len);
    rctx.fillStyle = "rgba(220,220,220,0.4)";
    rctx.fillRect(x, y, w, len);
  }
  // Fine grain noise
  for (let i = 0; i < 9000; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    actx.fillStyle = `rgba(0,0,0,${rnd() * 0.08})`;
    actx.fillRect(x, y, 1.5, 1.5);
  }
  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(canvasToHeight(hctx, S, S), S, S, 1.6, repX, repY),
  };
}

/** Glazed ceramic floor tiles with grout lines (karinderya / sari-sari interiors). */
export function createTileFloorPBR(
  tileHexA = "#e9e2cf",
  tileHexB = "#cfe0d2",
  groutHex = "#8d8a7e",
  tiles = 4,
  repX = 4,
  repY = 4
): PBRMapSet {
  const S = 512;
  const rnd = mulberry32(5150);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);
  const cell = S / tiles;
  const grout = Math.max(3, Math.round(cell * 0.045));

  actx.fillStyle = groutHex;
  actx.fillRect(0, 0, S, S);
  rctx.fillStyle = "#e0e0e0";
  rctx.fillRect(0, 0, S, S);
  hctx.fillStyle = "#505050";
  hctx.fillRect(0, 0, S, S);

  for (let ty = 0; ty < tiles; ty++) {
    for (let tx = 0; tx < tiles; tx++) {
      const checker = (tx + ty) % 2 === 0;
      const base = checker ? tileHexA : tileHexB;
      const x0 = tx * cell + grout / 2;
      const y0 = ty * cell + grout / 2;
      const w = cell - grout;
      actx.fillStyle = base;
      actx.fillRect(x0, y0, w, w);
      // Subtle glaze variation & worn specks
      const g = actx.createLinearGradient(x0, y0, x0 + w, y0 + w);
      g.addColorStop(0, `rgba(255,255,255,${0.05 + rnd() * 0.08})`);
      g.addColorStop(1, `rgba(0,0,0,${0.04 + rnd() * 0.08})`);
      actx.fillStyle = g;
      actx.fillRect(x0, y0, w, w);
      for (let k = 0; k < 14; k++) {
        actx.fillStyle = `rgba(60,50,40,${rnd() * 0.12})`;
        actx.fillRect(x0 + rnd() * w, y0 + rnd() * w, 1 + rnd() * 2, 1 + rnd() * 2);
      }
      // Glazed tile = low roughness; raised tile face
      rctx.fillStyle = `rgb(${70 + Math.round(rnd() * 30)},${70 + Math.round(rnd() * 30)},${70 + Math.round(rnd() * 30)})`;
      rctx.fillRect(x0, y0, w, w);
      hctx.fillStyle = "#8c8c8c";
      hctx.fillRect(x0, y0, w, w);
      // Softly bevelled tile edge
      hctx.fillStyle = "#707070";
      hctx.fillRect(x0, y0, w, 2);
      hctx.fillRect(x0, y0, 2, w);
    }
  }
  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(canvasToHeight(hctx, S, S), S, S, 1.4, repX, repY),
  };
}

/** Corrugated galvanized "yero" sheet (vertical ridges) with light rust staining. */
export function createCorrugatedSheetPBR(baseHex = "#8d9aa3", repX = 2, repY = 1): PBRMapSet {
  const S = 512;
  const rnd = mulberry32(2024);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const hBuf = new Float32Array(S * S);
  const ridges = 12;
  actx.fillStyle = baseHex;
  actx.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x++) {
    const ph = (x / S) * ridges * Math.PI * 2;
    const hgt = 0.5 + 0.5 * Math.sin(ph);
    const shade = 0.78 + 0.32 * hgt;
    actx.fillStyle = `rgba(0,0,0,${Math.max(0, 1 - shade) * 0.6})`;
    actx.fillRect(x, 0, 1, S);
    rctx.fillStyle = `rgb(${Math.round(120 + 60 * (1 - hgt))},${Math.round(120 + 60 * (1 - hgt))},${Math.round(120 + 60 * (1 - hgt))})`;
    rctx.fillRect(x, 0, 1, S);
    for (let y = 0; y < S; y++) hBuf[y * S + x] = hgt * 255;
  }
  for (let i = 0; i < 80; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const len = 30 + rnd() * 200;
    const g = actx.createLinearGradient(0, y, 0, y + len);
    g.addColorStop(0, "rgba(120,60,30,0.5)");
    g.addColorStop(1, "rgba(120,60,30,0)");
    actx.fillStyle = g;
    actx.fillRect(x, y, 2 + rnd() * 5, len);
  }
  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(hBuf, S, S, 2.4, repX, repY),
  };
}

/** Printed signboard / tarpaulin texture with centered text lines (a 3D prop surface, never an outline pass). */
export function createSignTexture(
  lines: string[],
  opts: {
    width?: number;
    height?: number;
    bg?: string;
    fg?: string;
    border?: string;
    fontPx?: number;
    weight?: number;
    worn?: boolean;
  } = {}
): THREE.CanvasTexture {
  const w = opts.width ?? 512;
  const h = opts.height ?? 256;
  const [c, ctx] = makeCanvas(w, h);
  ctx.fillStyle = opts.bg ?? "#f4efe0";
  ctx.fillRect(0, 0, w, h);
  if (opts.border) {
    ctx.strokeStyle = opts.border;
    ctx.lineWidth = Math.max(4, w * 0.02);
    ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, w - ctx.lineWidth, h - ctx.lineWidth);
  }
  const fontPx = opts.fontPx ?? Math.floor(h / (lines.length + 1.2));
  ctx.fillStyle = opts.fg ?? "#1c1a18";
  ctx.font = `${opts.weight ?? 800} ${fontPx}px "Arial Black", Arial, Helvetica, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const total = lines.length * fontPx * 1.15;
  for (let i = 0; i < lines.length; i++) {
    const y = h / 2 - total / 2 + fontPx * 1.15 * (i + 0.5);
    ctx.fillText(lines[i], w / 2, y);
  }
  if (opts.worn) {
    const rnd = mulberry32(99);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = `rgba(90,70,50,${rnd() * 0.18})`;
      ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3);
    }
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(80,60,40,0.22)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
