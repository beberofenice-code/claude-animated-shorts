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

/** Wind-rippled desert sand: warm albedo, fine grain, ripple height -> normal map. */
export function createSandPBR(repX = 40, repY = 40, baseHex = "#d8b07a"): PBRMapSet {
  const S = 512;
  const rand = mulberry32(9127);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const hBuf = new Float32Array(S * S);
  actx.fillStyle = baseHex;
  actx.fillRect(0, 0, S, S);
  rctx.fillStyle = "rgb(236,236,236)";
  rctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 60; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const rad = 30 + rand() * 110;
    const g = actx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, rand() > 0.5 ? "rgba(236,196,140,0.30)" : "rgba(170,120,72,0.22)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    actx.fillStyle = g;
    actx.fillRect(0, 0, S, S);
  }
  const img = actx.getImageData(0, 0, S, S);
  const d = img.data;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = y * S + x;
      // tileable wavy ripples (integer frequencies keep the tile seamless)
      const u = (x / S) * Math.PI * 2;
      const v = (y / S) * Math.PI * 2;
      const warp = Math.sin(u * 2 + Math.sin(v * 3) * 0.8) * 0.9;
      const r = Math.sin(v * 22 + warp * 2.2 + Math.sin(u * 5) * 0.6);
      const ripple = Math.pow(0.5 + 0.5 * r, 1.6);
      const n = (rand() - 0.5) * 18;
      const idx = i * 4;
      const shade = (ripple - 0.5) * 16;
      d[idx] = Math.max(0, Math.min(255, d[idx] + n + shade));
      d[idx + 1] = Math.max(0, Math.min(255, d[idx + 1] + n * 0.9 + shade));
      d[idx + 2] = Math.max(0, Math.min(255, d[idx + 2] + n * 0.75 + shade * 0.8));
      hBuf[i] = ripple * 0.9 + n / 255;
    }
  }
  actx.putImageData(img, 0, 0);
  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(hBuf, S, S, 1.6, repX, repY),
  };
}

/** Weathered sandstone ashlar blocks; optional carved hieroglyph columns (recessed in the height map). */
export function createSandstonePBR(
  repX = 2,
  repY = 2,
  opts: { baseHex?: string; glyphs?: boolean; cartouche?: boolean; seed?: number; rows?: number } = {}
): PBRMapSet {
  const S = 512;
  const rand = mulberry32(opts.seed ?? 4411);
  const base = opts.baseHex ?? "#c9a477";
  const [ac, actx] = makeCanvas(S, S);
  const [hc, hctx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  actx.fillStyle = base;
  actx.fillRect(0, 0, S, S);
  hctx.fillStyle = "rgb(150,150,150)";
  hctx.fillRect(0, 0, S, S);
  rctx.fillStyle = "rgb(222,222,222)";
  rctx.fillRect(0, 0, S, S);

  // stains / weathering
  for (let i = 0; i < 70; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const rad = 14 + rand() * 70;
    const g = actx.createRadialGradient(x, y, 1, x, y, rad);
    g.addColorStop(0, rand() > 0.5 ? "rgba(235,205,160,0.28)" : "rgba(120,86,52,0.22)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    actx.fillStyle = g;
    actx.fillRect(0, 0, S, S);
  }
  // block courses (seams painted as dark tints, recessed in height)
  const rows = opts.rows ?? 4;
  const rowH = S / rows;
  actx.strokeStyle = "rgba(70,48,28,0.55)";
  hctx.strokeStyle = "rgb(40,40,40)";
  actx.lineWidth = 3;
  hctx.lineWidth = 5;
  for (let r = 0; r <= rows; r++) {
    const y = r * rowH;
    actx.beginPath();
    actx.moveTo(0, y);
    actx.lineTo(S, y);
    actx.stroke();
    hctx.beginPath();
    hctx.moveTo(0, y);
    hctx.lineTo(S, y);
    hctx.stroke();
    const off = (r % 2) * 0.5;
    for (let k = 0; k <= 2; k++) {
      const x = ((k + off) / 2) * S;
      actx.beginPath();
      actx.moveTo(x, y);
      actx.lineTo(x, y + rowH);
      actx.stroke();
      hctx.beginPath();
      hctx.moveTo(x, y);
      hctx.lineTo(x, y + rowH);
      hctx.stroke();
    }
  }

  if (opts.glyphs) {
    const drawGlyph = (g: CanvasRenderingContext2D, kind: number, x: number, y: number, s: number) => {
      g.beginPath();
      switch (kind) {
        case 0: // ankh
          g.ellipse(x, y - s * 0.45, s * 0.22, s * 0.3, 0, 0, Math.PI * 2);
          g.moveTo(x - s * 0.4, y - s * 0.05);
          g.lineTo(x + s * 0.4, y - s * 0.05);
          g.moveTo(x, y - s * 0.15);
          g.lineTo(x, y + s * 0.6);
          break;
        case 1: // eye
          g.ellipse(x, y, s * 0.45, s * 0.2, 0, 0, Math.PI * 2);
          g.moveTo(x + s * 0.1, y);
          g.arc(x, y, s * 0.1, 0, Math.PI * 2);
          g.moveTo(x - s * 0.1, y + s * 0.2);
          g.lineTo(x - s * 0.2, y + s * 0.5);
          break;
        case 2: // water
          for (let k = 0; k < 2; k++) {
            const yy = y - s * 0.15 + k * s * 0.3;
            g.moveTo(x - s * 0.5, yy);
            for (let j = 1; j <= 6; j++) g.lineTo(x - s * 0.5 + (j * s) / 6, yy + (j % 2 ? -s * 0.1 : s * 0.1));
          }
          break;
        case 3: // bird
          g.ellipse(x, y, s * 0.3, s * 0.18, -0.3, 0, Math.PI * 2);
          g.moveTo(x + s * 0.25, y - s * 0.15);
          g.arc(x + s * 0.32, y - s * 0.25, s * 0.1, 0, Math.PI * 2);
          g.moveTo(x - s * 0.05, y + s * 0.15);
          g.lineTo(x - s * 0.1, y + s * 0.5);
          g.moveTo(x + s * 0.08, y + s * 0.15);
          g.lineTo(x + s * 0.1, y + s * 0.5);
          break;
        case 4: // reed
          g.moveTo(x, y + s * 0.55);
          g.lineTo(x, y - s * 0.3);
          g.ellipse(x + s * 0.1, y - s * 0.38, s * 0.12, s * 0.2, 0.5, 0, Math.PI * 2);
          break;
        default: // sun disc
          g.arc(x, y, s * 0.3, 0, Math.PI * 2);
          g.moveTo(x + s * 0.08, y);
          g.arc(x, y, s * 0.08, 0, Math.PI * 2);
      }
    };
    const cols = 4;
    for (let c = 0; c < cols; c++) {
      const x = (c + 0.5) * (S / cols);
      for (let k = 0; k < 6; k++) {
        const y = 30 + k * 80;
        const kind = Math.floor(rand() * 6);
        for (const [g, col, lw] of [
          [actx, "rgba(78,52,30,0.75)", 5],
          [hctx, "rgb(40,40,40)", 7],
        ] as Array<[CanvasRenderingContext2D, string, number]>) {
          g.strokeStyle = col;
          g.lineWidth = lw;
          drawGlyph(g, kind, x, y, 46);
          g.stroke();
        }
      }
      // column divider lines
      for (const [g, col] of [
        [actx, "rgba(78,52,30,0.5)"],
        [hctx, "rgb(60,60,60)"],
      ] as Array<[CanvasRenderingContext2D, string]>) {
        g.strokeStyle = col;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(c * (S / cols), 0);
        g.lineTo(c * (S / cols), S);
        g.stroke();
      }
    }
  }
  if (opts.cartouche) {
    for (const [g, col, lw] of [
      [actx, "rgba(70,44,24,0.85)", 7],
      [hctx, "rgb(30,30,30)", 9],
    ] as Array<[CanvasRenderingContext2D, string, number]>) {
      g.strokeStyle = col;
      g.lineWidth = lw;
      g.beginPath();
      g.roundRect(S * 0.3, S * 0.12, S * 0.4, S * 0.76, S * 0.2);
      g.moveTo(S * 0.26, S * 0.92);
      g.lineTo(S * 0.74, S * 0.92);
      g.stroke();
      g.lineWidth = lw * 0.8;
      g.beginPath();
      g.arc(S * 0.5, S * 0.26, 26, 0, Math.PI * 2);
      g.moveTo(S * 0.42, S * 0.42);
      g.lineTo(S * 0.58, S * 0.42);
      g.moveTo(S * 0.5, S * 0.36);
      g.lineTo(S * 0.5, S * 0.56);
      g.ellipse(S * 0.5, S * 0.66, 30, 14, 0, 0, Math.PI * 2);
      g.moveTo(S * 0.4, S * 0.78);
      for (let j = 1; j <= 6; j++) g.lineTo(S * 0.4 + j * S * 0.0333, S * 0.78 + (j % 2 ? -10 : 10));
      g.stroke();
    }
  }

  // grain noise
  const img = actx.getImageData(0, 0, S, S);
  const himg = hctx.getImageData(0, 0, S, S);
  const d = img.data;
  const hd = himg.data;
  const hBuf = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) {
    const n = (rand() - 0.5) * 22;
    const idx = i * 4;
    d[idx] = Math.max(0, Math.min(255, d[idx] + n));
    d[idx + 1] = Math.max(0, Math.min(255, d[idx + 1] + n * 0.9));
    d[idx + 2] = Math.max(0, Math.min(255, d[idx + 2] + n * 0.8));
    hBuf[i] = hd[idx] / 255 + n / 600;
  }
  actx.putImageData(img, 0, 0);
  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(hBuf, S, S, 3.0, repX, repY),
  };
}

/** Desert sky PMREM env (day / golden / storm / blue hour). */
export function createDesertEnvMap(
  renderer: THREE.WebGLRenderer,
  top: string,
  horizon: string,
  ground: string,
  sunHex: string
): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const [c, ctx] = makeCanvas(512, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, top);
  g.addColorStop(0.48, horizon);
  g.addColorStop(0.52, ground);
  g.addColorStop(1.0, ground);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);
  const sg = ctx.createRadialGradient(300, 80, 4, 300, 80, 60);
  sg.addColorStop(0, sunHex);
  sg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, 512, 256);
  const equirect = new THREE.CanvasTexture(c);
  equirect.mapping = THREE.EquirectangularReflectionMapping;
  equirect.colorSpace = THREE.SRGBColorSpace;
  const rt = pmrem.fromEquirectangular(equirect);
  equirect.dispose();
  pmrem.dispose();
  return rt.texture;
}
