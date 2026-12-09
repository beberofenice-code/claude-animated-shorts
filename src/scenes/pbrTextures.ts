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
  preset:
    | "garage_night"
    | "moody_blue_room"
    | "dusk_gold"
    | "night_exterior"
    | "day_exterior"
    | "night_interior"
    | "basement_dark"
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
  } else if (preset === "night_exterior") {
    g.addColorStop(0.0, "#070b18");
    g.addColorStop(0.42, "#16233f");
    g.addColorStop(0.52, "#1c2a3a");
    g.addColorStop(0.58, "#0c1210");
    g.addColorStop(1.0, "#050706");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    // Cold full-moon hotspot + warm sodium streetlamp glint
    const mg = ctx.createRadialGradient(330, 52, 3, 330, 52, 40);
    mg.addColorStop(0, "rgba(220,232,255,1)");
    mg.addColorStop(1, "rgba(160,190,255,0)");
    ctx.fillStyle = mg;
    ctx.fillRect(0, 0, 512, 256);
    const lg = ctx.createRadialGradient(110, 110, 2, 110, 110, 30);
    lg.addColorStop(0, "rgba(255,190,110,0.95)");
    lg.addColorStop(1, "rgba(255,170,90,0)");
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, 512, 256);
  } else if (preset === "day_exterior") {
    g.addColorStop(0.0, "#4f8fd8");
    g.addColorStop(0.4, "#9cc8ee");
    g.addColorStop(0.5, "#dceaf2");
    g.addColorStop(0.54, "#6f8a52");
    g.addColorStop(1.0, "#3a4a2a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    const sg = ctx.createRadialGradient(180, 40, 4, 180, 40, 60);
    sg.addColorStop(0, "rgba(255,252,236,1)");
    sg.addColorStop(1, "rgba(255,240,200,0)");
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, 512, 256);
  } else if (preset === "night_interior") {
    g.addColorStop(0.0, "#0a1020");
    g.addColorStop(0.5, "#18243a");
    g.addColorStop(0.56, "#0e1420");
    g.addColorStop(1.0, "#06080e");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    const wg = ctx.createRadialGradient(140, 100, 6, 140, 100, 54);
    wg.addColorStop(0, "rgba(170,200,255,0.85)");
    wg.addColorStop(1, "rgba(120,160,230,0)");
    ctx.fillStyle = wg;
    ctx.fillRect(0, 0, 512, 256);
  } else if (preset === "basement_dark") {
    g.addColorStop(0.0, "#06080a");
    g.addColorStop(0.5, "#10150f");
    g.addColorStop(1.0, "#040504");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    const fg2 = ctx.createRadialGradient(256, 128, 3, 256, 128, 46);
    fg2.addColorStop(0, "rgba(255,244,214,0.9)");
    fg2.addColorStop(1, "rgba(255,230,190,0)");
    ctx.fillStyle = fg2;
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


/** Generic grayscale height -> mild noise helper for organic surfaces. */
function organicNoise(rand: () => number, S: number, blobs: number, minR: number, maxR: number): Float32Array {
  const h = new Float32Array(S * S).fill(0.5);
  for (let i = 0; i < blobs; i++) {
    const cx = rand() * S;
    const cy = rand() * S;
    const r = minR + rand() * (maxR - minR);
    const amp = (rand() - 0.5) * 0.35;
    const r2 = r * r;
    const x0 = Math.floor(cx - r);
    const y0 = Math.floor(cy - r);
    for (let y = y0; y < cy + r; y++) {
      for (let x = x0; x < cx + r; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 > r2) continue;
        const k = 1 - d2 / r2;
        const xi = ((x % S) + S) % S;
        const yi = ((y % S) + S) % S;
        h[yi * S + xi] += amp * k * k;
      }
    }
  }
  return h;
}

/** Tropical lawn grass mixed with packed dirt patches (provincial yard / roadside). */
export function createGrassDirtPBR(grassHex = "#4f6f2c", dirtHex = "#6f5a3e", repX = 6, repY = 6): PBRMapSet {
  const S = 512;
  const rand = mulberry32(5521);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  actx.fillStyle = grassHex;
  actx.fillRect(0, 0, S, S);
  rctx.fillStyle = "rgb(225,225,225)";
  rctx.fillRect(0, 0, S, S);
  // Bare dirt patches
  for (let i = 0; i < 14; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 25 + rand() * 70;
    const g = actx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, dirtHex);
    g.addColorStop(0.7, dirtHex + "aa");
    g.addColorStop(1, dirtHex + "00");
    actx.fillStyle = g;
    actx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Grass blade strokes
  for (let i = 0; i < 9000; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const len = 3 + rand() * 7;
    const shade = rand();
    actx.strokeStyle =
      shade > 0.66 ? "rgba(130,170,70,0.55)" : shade > 0.33 ? "rgba(48,74,22,0.55)" : "rgba(92,120,46,0.5)";
    actx.lineWidth = 1 + rand();
    actx.beginPath();
    actx.moveTo(x, y);
    actx.lineTo(x + (rand() - 0.5) * 3, y - len);
    actx.stroke();
  }
  const hBuf = organicNoise(rand, S, 160, 6, 30);
  for (let i = 0; i < S * S; i++) hBuf[i] += (rand() - 0.5) * 0.25;
  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(hBuf, S, S, 2.4, repX, repY),
  };
}

/** Weathered old stucco / lime plaster with rain-grime streaks, cracks, damp bottom band and moss. */
export function createWeatheredStuccoPBR(baseHex = "#c9bda4", repX = 2, repY = 1, seed = 7781): PBRMapSet {
  const S = 512;
  const rand = mulberry32(seed);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  actx.fillStyle = baseHex;
  actx.fillRect(0, 0, S, S);
  rctx.fillStyle = "rgb(222,222,222)";
  rctx.fillRect(0, 0, S, S);
  // Mottled lime-wash tone
  for (let i = 0; i < 70; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 20 + rand() * 90;
    const g = actx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, rand() > 0.5 ? "rgba(255,250,235,0.10)" : "rgba(60,50,35,0.12)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    actx.fillStyle = g;
    actx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Vertical rain-grime streaks from the top
  for (let i = 0; i < 60; i++) {
    const x = rand() * S;
    const len = 60 + rand() * 300;
    const w = 2 + rand() * 9;
    const g = actx.createLinearGradient(0, 0, 0, len);
    g.addColorStop(0, "rgba(38,34,26,0.30)");
    g.addColorStop(1, "rgba(38,34,26,0)");
    actx.fillStyle = g;
    actx.fillRect(x, 0, w, len);
  }
  // Damp bottom band + moss
  const bg = actx.createLinearGradient(0, S * 0.72, 0, S);
  bg.addColorStop(0, "rgba(40,48,30,0)");
  bg.addColorStop(1, "rgba(40,52,28,0.55)");
  actx.fillStyle = bg;
  actx.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) {
    const x = rand() * S;
    const y = S - Math.pow(rand(), 2) * S * 0.25;
    actx.fillStyle = rand() > 0.5 ? "rgba(70,92,40,0.35)" : "rgba(42,60,26,0.35)";
    actx.beginPath();
    actx.arc(x, y, 1 + rand() * 3.5, 0, Math.PI * 2);
    actx.fill();
  }
  const hBuf = organicNoise(rand, S, 120, 4, 28);
  // Hairline cracks
  actx.strokeStyle = "rgba(30,26,20,0.55)";
  for (let c = 0; c < 9; c++) {
    let x = rand() * S;
    let y = rand() * S;
    actx.lineWidth = 0.8 + rand() * 1.4;
    actx.beginPath();
    actx.moveTo(x, y);
    for (let k = 0; k < 14; k++) {
      x += (rand() - 0.5) * 24;
      y += 6 + rand() * 14;
      actx.lineTo(x, y);
      const xi = Math.max(0, Math.min(S - 1, Math.floor(x)));
      const yi = Math.max(0, Math.min(S - 1, Math.floor(y)));
      hBuf[yi * S + xi] -= 0.6;
    }
    actx.stroke();
  }
  for (let i = 0; i < S * S; i++) hBuf[i] += (rand() - 0.5) * 0.08;
  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(hBuf, S, S, 1.6, repX, repY),
  };
}

/** Rusted corrugated galvanized-iron roof sheets (yero) with ridge normals & rust bloom. */
export function createCorrugatedRoofPBR(repX = 4, repY = 2): PBRMapSet {
  const S = 512;
  const rand = mulberry32(9133);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  actx.fillStyle = "#7a5a44";
  actx.fillRect(0, 0, S, S);
  for (let i = 0; i < 90; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 10 + rand() * 70;
    const g = actx.createRadialGradient(x, y, 1, x, y, r);
    const rust = rand();
    g.addColorStop(0, rust > 0.55 ? "rgba(140,64,28,0.55)" : rust > 0.25 ? "rgba(92,96,98,0.45)" : "rgba(50,34,24,0.5)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    actx.fillStyle = g;
    actx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const ridges = 16;
  const hBuf = new Float32Array(S * S);
  const rImg = rctx.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const v = Math.sin((x / S) * ridges * Math.PI * 2);
      hBuf[y * S + x] = 0.5 + v * 0.45 + (rand() - 0.5) * 0.02;
      const rr = 150 + Math.round(rand() * 70);
      const i = (y * S + x) * 4;
      rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = rr;
      rImg.data[i + 3] = 255;
    }
  }
  rctx.putImageData(rImg, 0, 0);
  // Ridge highlights in albedo
  for (let k = 0; k < ridges; k++) {
    const x = ((k + 0.25) / ridges) * S;
    actx.fillStyle = "rgba(255,230,200,0.07)";
    actx.fillRect(x - 3, 0, 6, S);
  }
  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(hBuf, S, S, 3.0, repX, repY),
  };
}

/** Old checkered ceramic kitchen floor tiles with grout lines, chips and grime. */
export function createOldTilePBR(aHex = "#d8d0bc", bHex = "#7a3a2e", tiles = 8, repX = 3, repY = 3): PBRMapSet {
  const S = 512;
  const rand = mulberry32(4411);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const T = S / tiles;
  const hBuf = new Float32Array(S * S).fill(0.6);
  for (let ty = 0; ty < tiles; ty++) {
    for (let tx = 0; tx < tiles; tx++) {
      const c = new THREE.Color((tx + ty) % 2 === 0 ? aHex : bHex);
      c.offsetHSL(0, 0, (rand() - 0.5) * 0.06);
      actx.fillStyle = `#${c.getHexString()}`;
      actx.fillRect(tx * T, ty * T, T, T);
      const rv = 70 + Math.round(rand() * 50);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(tx * T, ty * T, T, T);
    }
  }
  // Grout
  actx.fillStyle = "#4a443a";
  rctx.fillStyle = "rgb(240,240,240)";
  for (let k = 0; k <= tiles; k++) {
    actx.fillRect(k * T - 2, 0, 4, S);
    actx.fillRect(0, k * T - 2, S, 4);
    rctx.fillRect(k * T - 2, 0, 4, S);
    rctx.fillRect(0, k * T - 2, S, 4);
  }
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const gx = x % T;
      const gy = y % T;
      if (gx < 3 || gx > T - 3 || gy < 3 || gy > T - 3) hBuf[y * S + x] = 0.2;
    }
  }
  // Grime + chips
  for (let i = 0; i < 40; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 15 + rand() * 60;
    const g = actx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, "rgba(40,34,24,0.22)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    actx.fillStyle = g;
    actx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(hBuf, S, S, 1.8, repX, repY),
  };
}

/** Damp basement concrete: wet dark stains, standing-water patches (very low roughness) and mildew. */
export function createDampConcretePBR(repX = 3, repY = 3): PBRMapSet {
  const S = 512;
  const rand = mulberry32(6203);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  actx.fillStyle = "#5d5a52";
  actx.fillRect(0, 0, S, S);
  rctx.fillStyle = "rgb(205,205,205)";
  rctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 140; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 6 + rand() * 50;
    const g = actx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, rand() > 0.5 ? "rgba(255,250,240,0.06)" : "rgba(20,18,14,0.18)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    actx.fillStyle = g;
    actx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Wet stains & puddles (dark albedo + glossy roughness)
  for (let i = 0; i < 10; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const rx = 30 + rand() * 80;
    const ry = rx * (0.4 + rand() * 0.5);
    actx.fillStyle = "rgba(24,30,26,0.45)";
    actx.beginPath();
    actx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    actx.fill();
    rctx.fillStyle = "rgb(28,28,28)";
    rctx.beginPath();
    rctx.ellipse(x, y, rx * 0.8, ry * 0.8, 0, 0, Math.PI * 2);
    rctx.fill();
  }
  // Mildew speckles
  for (let i = 0; i < 1600; i++) {
    actx.fillStyle = rand() > 0.5 ? "rgba(40,58,36,0.35)" : "rgba(20,24,18,0.3)";
    actx.fillRect(rand() * S, rand() * S, 1 + rand() * 2, 1 + rand() * 2);
  }
  const hBuf = organicNoise(rand, S, 200, 3, 18);
  for (let i = 0; i < S * S; i++) hBuf[i] += (rand() - 0.5) * 0.12;
  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(hBuf, S, S, 1.4, repX, repY),
  };
}

/** Rippling river-water normal map (tileable sine-swell interference). */
export function createWaterNormalMap(repX = 6, repY = 10): THREE.CanvasTexture {
  const S = 256;
  const h = new Float32Array(S * S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = (x / S) * Math.PI * 2;
      const v = (y / S) * Math.PI * 2;
      h[y * S + x] =
        0.5 +
        0.18 * Math.sin(v * 3 + Math.sin(u * 2) * 1.2) +
        0.1 * Math.sin(u * 5 + v * 2) +
        0.06 * Math.sin(v * 9 - u * 4);
    }
  }
  return heightToNormalTexture(h, S, S, 3.2, repX, repY);
}
