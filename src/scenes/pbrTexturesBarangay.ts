// Procedural PBR textures for the night-time Philippine barangay street environment
// (packed dirt road, mossy stacked stone, rusty corrugated "yero" sheet metal, woven bamboo "sawali",
// bamboo poles, foliage alpha cutouts, and the carved wooden well inscription).
// Strict Visual Split: realistic albedo + roughness + normal maps only — ZERO cartoon outlines on 3D geometry.
import * as THREE from "three";
import { PBRMapSet, finalizeTex, heightToNormalTexture, makeCanvas, mulberry32 } from "./pbrTextures";

const clamp255 = (v: number) => Math.max(0, Math.min(255, v));

/** Packed grey-brown provincial dirt road: gravel speckle, darker tire ruts, puddled hollows, dark grass tufts. */
export function createDirtRoadPBR(repX = 8, repY = 8): PBRMapSet {
  const S = 1024;
  const rand = mulberry32(7101);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const hBuf = new Float32Array(S * S);

  actx.fillStyle = "#5b5349";
  actx.fillRect(0, 0, S, S);
  rctx.fillStyle = "rgb(230,230,230)";
  rctx.fillRect(0, 0, S, S);

  // Broad earth tone patches (damp darker hollows vs dusty lighter crowns)
  for (let i = 0; i < 110; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const rad = 40 + rand() * 200;
    const dark = rand() > 0.48;
    const g = actx.createRadialGradient(x, y, 3, x, y, rad);
    g.addColorStop(0, dark ? "rgba(44,38,32,0.34)" : "rgba(118,106,88,0.26)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    actx.fillStyle = g;
    actx.fillRect(0, 0, S, S);
    const gr = rctx.createRadialGradient(x, y, 3, x, y, rad);
    gr.addColorStop(0, dark ? "rgba(170,170,170,0.5)" : "rgba(245,245,245,0.3)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    rctx.fillStyle = gr;
    rctx.fillRect(0, 0, S, S);
  }

  // Two gently wavy darker tire ruts running along V (world Z) with a lighter crown between them
  const rutCenters = [S * 0.33, S * 0.66];
  for (const cx of rutCenters) {
    for (let pass = 0; pass < 2; pass++) {
      actx.strokeStyle = pass === 0 ? "rgba(34,30,27,0.42)" : "rgba(28,24,22,0.3)";
      actx.lineWidth = pass === 0 ? 46 : 22;
      actx.lineCap = "round";
      actx.beginPath();
      for (let y = -40; y <= S + 40; y += 32) {
        const wob = Math.sin(y * 0.011 + cx) * 14 + Math.sin(y * 0.031) * 6;
        if (y === -40) actx.moveTo(cx + wob, y);
        else actx.lineTo(cx + wob, y);
      }
      actx.stroke();
    }
  }
  actx.fillStyle = "rgba(128,116,96,0.12)";
  actx.fillRect(S * 0.44, 0, S * 0.12, S);

  // Dark grass tufts & weed patches along the road edges
  for (let i = 0; i < 70; i++) {
    const edgeSide = rand() > 0.5;
    const x = edgeSide ? rand() * S * 0.14 : S - rand() * S * 0.14;
    const y = rand() * S;
    const rad = 12 + rand() * 42;
    const g = actx.createRadialGradient(x, y, 1, x, y, rad);
    g.addColorStop(0, "rgba(38,58,30,0.62)");
    g.addColorStop(0.6, "rgba(30,46,24,0.3)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    actx.fillStyle = g;
    actx.fillRect(0, 0, S, S);
    for (let b = 0; b < 14; b++) {
      const bx = x + (rand() - 0.5) * rad * 1.4;
      const by = y + (rand() - 0.5) * rad * 1.4;
      actx.strokeStyle = rand() > 0.5 ? "rgba(52,80,40,0.55)" : "rgba(24,36,20,0.6)";
      actx.lineWidth = 1.2;
      actx.beginPath();
      actx.moveTo(bx, by);
      actx.lineTo(bx + (rand() - 0.5) * 8, by - 6 - rand() * 10);
      actx.stroke();
    }
  }

  // Gravel speckle & small stones
  for (let i = 0; i < 2600; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 0.6 + rand() * 2.6;
    const light = rand() > 0.42;
    actx.fillStyle = light ? "rgba(140,130,112,0.34)" : "rgba(40,36,32,0.42)";
    actx.beginPath();
    actx.ellipse(x, y, r, r * 0.7, rand() * Math.PI, 0, Math.PI * 2);
    actx.fill();
    const hx = Math.floor(x);
    const hy = Math.floor(y);
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (dx * dx + dy * dy <= r * r) {
          hBuf[((hy + dy + S) % S) * S + ((hx + dx + S) % S)] += light ? 0.5 : 0.25;
        }
      }
    }
  }

  // Fine soil grain + rut depressions in the height buffer
  const img = actx.getImageData(0, 0, S, S);
  const d = img.data;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = y * S + x;
      const n = (rand() - 0.5) * 22;
      const idx = i * 4;
      d[idx] = clamp255(d[idx] + n);
      d[idx + 1] = clamp255(d[idx + 1] + n * 0.92);
      d[idx + 2] = clamp255(d[idx + 2] + n * 0.8);
      let rut = 0;
      for (const cx of rutCenters) {
        const wob = Math.sin(y * 0.011 + cx) * 14 + Math.sin(y * 0.031) * 6;
        const dist = Math.abs(x - (cx + wob));
        rut = Math.max(rut, Math.max(0, 1 - dist / 26));
      }
      hBuf[i] += 0.5 + (n / 255) * 2.4 - rut * 0.45;
    }
  }
  actx.putImageData(img, 0, 0);

  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(hBuf, S, S, 2.0, repX, repY),
  };
}

/** Old stacked field-stone courses with dark mortar; moss creeps greener toward the bottom (v = 0). */
export function createStackedStonePBR(repX = 3, repY = 1): PBRMapSet {
  const S = 512;
  const rand = mulberry32(8123);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const hBuf = new Float32Array(S * S);
  const stoneMask = new Uint8Array(S * S);

  // Mortar base
  actx.fillStyle = "#2a2a28";
  actx.fillRect(0, 0, S, S);
  rctx.fillStyle = "rgb(238,238,238)";
  rctx.fillRect(0, 0, S, S);

  const rows = 5;
  const rh = S / rows;
  for (let r = 0; r < rows; r++) {
    let x = -rand() * 60;
    const y0 = r * rh;
    while (x < S) {
      const w = 70 + rand() * 90;
      const col = new THREE.Color("#6f6e68");
      col.offsetHSL((rand() - 0.5) * 0.04, (rand() - 0.5) * 0.06, (rand() - 0.5) * 0.12);
      const pad = 5 + rand() * 3;
      actx.fillStyle = `#${col.getHexString()}`;
      actx.beginPath();
      const x0 = x + pad;
      const x1 = x + w - pad;
      const yA = y0 + pad;
      const yB = y0 + rh - pad;
      actx.moveTo(x0 + 6, yA + (rand() - 0.5) * 6);
      actx.lineTo(x1 - 6, yA + (rand() - 0.5) * 6);
      actx.quadraticCurveTo(x1 + 2, yA + rh * 0.5, x1 - 6 + (rand() - 0.5) * 6, yB);
      actx.lineTo(x0 + 6 + (rand() - 0.5) * 6, yB);
      actx.quadraticCurveTo(x0 - 2, yA + rh * 0.5, x0 + 6, yA + (rand() - 0.5) * 6);
      actx.closePath();
      actx.fill();
      // wrap horizontally
      if (x1 > S) {
        actx.save();
        actx.translate(-S, 0);
        actx.fill();
        actx.restore();
      }
      const rough = Math.round(150 + rand() * 50);
      rctx.fillStyle = `rgb(${rough},${rough},${rough})`;
      rctx.fillRect(x0, yA, x1 - x0, yB - yA);
      if (x1 > S) rctx.fillRect(x0 - S, yA, x1 - x0, yB - yA);
      x += w;
    }
  }

  // Mask: where is stone (brighter than mortar)?
  const img = actx.getImageData(0, 0, S, S);
  const d = img.data;
  for (let i = 0; i < S * S; i++) {
    stoneMask[i] = d[i * 4] > 60 ? 1 : 0;
  }

  // Grain, chips, and moss gradient (strong near bottom rows = canvas bottom = v 0)
  for (let y = 0; y < S; y++) {
    const vBottom = y / S; // 0 top .. 1 bottom
    const mossBase = Math.pow(Math.max(0, vBottom - 0.3) / 0.7, 1.6);
    for (let x = 0; x < S; x++) {
      const i = y * S + x;
      const idx = i * 4;
      const n = (rand() - 0.5) * 26;
      const isStone = stoneMask[i] === 1;
      const moss = mossBase * (0.45 + 0.55 * rand()) * (isStone ? 1 : 0.6);
      let rr = d[idx] + n;
      let gg = d[idx + 1] + n;
      let bb = d[idx + 2] + n * 0.9;
      rr = rr * (1 - moss * 0.55) + 48 * moss;
      gg = gg * (1 - moss * 0.3) + 92 * moss;
      bb = bb * (1 - moss * 0.6) + 40 * moss;
      d[idx] = clamp255(rr);
      d[idx + 1] = clamp255(gg);
      d[idx + 2] = clamp255(bb);
      hBuf[i] = (isStone ? 0.66 : 0.15) + (n / 255) * 1.6 + moss * 0.08;
    }
  }
  actx.putImageData(img, 0, 0);

  // Rounded stone bevel in height (blur mask edges a little)
  const blurred = new Float32Array(S * S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      let acc = 0;
      for (let dy = -3; dy <= 3; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          acc += hBuf[((y + dy + S) % S) * S + ((x + dx + S) % S)];
        }
      }
      blurred[y * S + x] = acc / 49;
    }
  }

  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(blurred, S, S, 2.6, repX, repY),
  };
}

/**
 * Corrugated galvanised "yero" sheet metal: vertical ridges (along V) in the normal map, dull zinc
 * base with rust streaks bleeding down from the ridge/nail line. rustAmount 0..1.
 */
export function createCorrugatedMetalPBR(baseHex = "#5f6468", rustAmount = 0.55, repX = 3, repY = 1): PBRMapSet {
  const S = 512;
  const rand = mulberry32(9311 + Math.round(rustAmount * 100));
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const hBuf = new Float32Array(S * S);

  actx.fillStyle = baseHex;
  actx.fillRect(0, 0, S, S);
  rctx.fillStyle = "rgb(120,120,120)";
  rctx.fillRect(0, 0, S, S);

  // Weathered tone patches
  for (let i = 0; i < 40; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const rad = 40 + rand() * 120;
    const g = actx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, rand() > 0.5 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.16)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    actx.fillStyle = g;
    actx.fillRect(0, 0, S, S);
  }

  // Rust streaks running down the sheet
  const streaks = Math.round(10 + rustAmount * 40);
  for (let i = 0; i < streaks; i++) {
    const x = rand() * S;
    const y0 = rand() * S * 0.5;
    const len = 80 + rand() * S * 0.9;
    const w = 6 + rand() * 26;
    const g = actx.createLinearGradient(0, y0, 0, y0 + len);
    const a = (0.12 + rustAmount * 0.6 * rand()) * Math.min(1, rustAmount * 1.6);
    g.addColorStop(0, `rgba(122,62,28,${a})`);
    g.addColorStop(0.5, `rgba(96,44,20,${a * 0.75})`);
    g.addColorStop(1, "rgba(80,36,18,0)");
    actx.fillStyle = g;
    actx.beginPath();
    actx.moveTo(x - w * 0.5, y0);
    actx.lineTo(x + w * 0.5, y0);
    actx.lineTo(x + w * 0.2, y0 + len);
    actx.lineTo(x - w * 0.2, y0 + len);
    actx.closePath();
    actx.fill();
    const gr = rctx.createLinearGradient(0, y0, 0, y0 + len);
    gr.addColorStop(0, "rgba(235,235,235,0.9)");
    gr.addColorStop(1, "rgba(235,235,235,0)");
    rctx.fillStyle = gr;
    rctx.fillRect(x - w * 0.5, y0, w, len);
  }
  // Rust blotches
  for (let i = 0; i < Math.round(rustAmount * 60); i++) {
    const x = rand() * S;
    const y = rand() * S;
    const rad = 8 + rand() * 40;
    const g = actx.createRadialGradient(x, y, 1, x, y, rad);
    g.addColorStop(0, "rgba(110,52,22,0.85)");
    g.addColorStop(0.6, "rgba(90,42,20,0.45)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    actx.fillStyle = g;
    actx.fillRect(0, 0, S, S);
  }

  // Corrugation ridges: 8 per tile, as shading + height
  const ridges = 8;
  const img = actx.getImageData(0, 0, S, S);
  const d = img.data;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = y * S + x;
      const idx = i * 4;
      const ph = (x / S) * ridges * Math.PI * 2;
      const wave = Math.sin(ph); // -1..1
      const shade = 1 + wave * 0.1;
      const n = (rand() - 0.5) * 14;
      d[idx] = clamp255(d[idx] * shade + n);
      d[idx + 1] = clamp255(d[idx + 1] * shade + n);
      d[idx + 2] = clamp255(d[idx + 2] * shade + n);
      hBuf[i] = 0.5 + wave * 0.5 + (n / 255) * 0.6;
    }
  }
  actx.putImageData(img, 0, 0);

  // Nail line near the top
  actx.fillStyle = "rgba(40,30,24,0.8)";
  for (let k = 0; k < ridges; k++) {
    const nx = ((k + 0.5) / ridges) * S;
    actx.beginPath();
    actx.arc(nx, 18, 4, 0, Math.PI * 2);
    actx.fill();
  }

  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(hBuf, S, S, 1.6, repX, repY),
  };
}

/** Woven split-bamboo "sawali" wall panel (over/under herringbone weave, sun-faded tan). */
export function createSawaliPBR(repX = 2, repY = 1): PBRMapSet {
  const S = 512;
  const rand = mulberry32(10417);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const hBuf = new Float32Array(S * S);

  const strip = 32; // px per strip
  const cells = S / strip;
  for (let cy = 0; cy < cells; cy++) {
    for (let cx = 0; cx < cells; cx++) {
      const over = (cx + cy) % 2 === 0; // horizontal strip on top
      const tone = new THREE.Color(over ? "#a88a58" : "#8d7148");
      tone.offsetHSL((rand() - 0.5) * 0.03, (rand() - 0.5) * 0.08, (rand() - 0.5) * 0.1);
      actx.fillStyle = `#${tone.getHexString()}`;
      actx.fillRect(cx * strip, cy * strip, strip, strip);
      // Fibre lines along the strip direction
      actx.strokeStyle = "rgba(60,40,20,0.22)";
      actx.lineWidth = 1;
      for (let f = 0; f < 5; f++) {
        const off = 4 + f * 6 + (rand() - 0.5) * 3;
        actx.beginPath();
        if (over) {
          actx.moveTo(cx * strip, cy * strip + off);
          actx.lineTo(cx * strip + strip, cy * strip + off);
        } else {
          actx.moveTo(cx * strip + off, cy * strip);
          actx.lineTo(cx * strip + off, cy * strip + strip);
        }
        actx.stroke();
      }
      // Dark gap shadow at the edges where strip tucks under
      actx.fillStyle = "rgba(30,20,10,0.45)";
      if (over) {
        actx.fillRect(cx * strip, cy * strip, strip, 2);
        actx.fillRect(cx * strip, cy * strip + strip - 2, strip, 2);
      } else {
        actx.fillRect(cx * strip, cy * strip, 2, strip);
        actx.fillRect(cx * strip + strip - 2, cy * strip, 2, strip);
      }
      const rv = Math.round(175 + rand() * 40);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(cx * strip, cy * strip, strip, strip);

      for (let y = 0; y < strip; y++) {
        for (let x = 0; x < strip; x++) {
          const t = over ? y / strip : x / strip;
          const bulge = Math.sin(t * Math.PI); // strip cross-section curvature
          hBuf[(cy * strip + y) * S + cx * strip + x] = (over ? 0.55 : 0.35) + bulge * 0.3 + (rand() - 0.5) * 0.03;
        }
      }
    }
  }

  // Overall sun-fade / water stain mottling
  for (let i = 0; i < 20; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const rad = 60 + rand() * 140;
    const g = actx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, rand() > 0.5 ? "rgba(255,240,200,0.08)" : "rgba(40,30,20,0.14)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    actx.fillStyle = g;
    actx.fillRect(0, 0, S, S);
  }

  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(hBuf, S, S, 1.8, repX, repY),
  };
}

/** Bamboo pole skin: tan-green cane with darker node rings every ~0.35 m along V. */
export function createBambooPolePBR(baseHex = "#b09a5c", repX = 1, repY = 3): PBRMapSet {
  const S = 256;
  const rand = mulberry32(11519);
  const [ac, actx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const hBuf = new Float32Array(S * S);

  actx.fillStyle = baseHex;
  actx.fillRect(0, 0, S, S);
  rctx.fillStyle = "rgb(110,110,110)";
  rctx.fillRect(0, 0, S, S);

  // Longitudinal fibre streaks
  for (let i = 0; i < 90; i++) {
    const x = rand() * S;
    actx.strokeStyle = rand() > 0.5 ? "rgba(70,60,30,0.18)" : "rgba(255,245,200,0.1)";
    actx.lineWidth = 1 + rand() * 2;
    actx.beginPath();
    actx.moveTo(x, 0);
    actx.lineTo(x + (rand() - 0.5) * 4, S);
    actx.stroke();
  }
  // Node ring (one per tile)
  const nodeY = S * 0.5;
  actx.fillStyle = "rgba(60,45,22,0.85)";
  actx.fillRect(0, nodeY - 7, S, 14);
  actx.fillStyle = "rgba(200,180,120,0.5)";
  actx.fillRect(0, nodeY - 9, S, 2);
  rctx.fillStyle = "rgb(200,200,200)";
  rctx.fillRect(0, nodeY - 8, S, 16);

  const img = actx.getImageData(0, 0, S, S);
  const d = img.data;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = y * S + x;
      const idx = i * 4;
      const n = (rand() - 0.5) * 12;
      d[idx] = clamp255(d[idx] + n);
      d[idx + 1] = clamp255(d[idx + 1] + n);
      d[idx + 2] = clamp255(d[idx + 2] + n * 0.7);
      const nodeDist = Math.abs(y - nodeY);
      hBuf[i] = 0.5 + (nodeDist < 8 ? 0.35 * (1 - nodeDist / 8) : 0) + (n / 255) * 0.5;
    }
  }
  actx.putImageData(img, 0, 0);

  return {
    map: finalizeTex(ac, true, repX, repY),
    roughnessMap: finalizeTex(rc, false, repX, repY),
    normalMap: heightToNormalTexture(hBuf, S, S, 1.6, repX, repY),
  };
}

/** Coconut palm frond alpha cutout (central rib + feathered leaflets). Tip at v = 1, base at v = 0. */
export function createPalmFrondTexture(): THREE.CanvasTexture {
  const W = 256;
  const H = 1024;
  const rand = mulberry32(12601);
  const [c, ctx] = makeCanvas(W, H);
  ctx.clearRect(0, 0, W, H);
  const cx = W * 0.5;
  // Leaflets
  const count = 46;
  for (let i = 0; i < count; i++) {
    const t = i / count; // 0 base .. 1 tip
    const y = H - 20 - t * (H - 60);
    const len = (0.35 + 0.65 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.85)) * W * 0.46;
    const droop = 18 + t * 40;
    for (const side of [-1, 1]) {
      const tone = new THREE.Color("#2f5a2c");
      tone.offsetHSL((rand() - 0.5) * 0.03, (rand() - 0.5) * 0.1, (rand() - 0.5) * 0.08);
      ctx.strokeStyle = `#${tone.getHexString()}`;
      ctx.lineWidth = 5.5 - t * 2.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.quadraticCurveTo(cx + side * len * 0.55, y - 6 + droop * 0.35, cx + side * len, y + droop);
      ctx.stroke();
    }
  }
  // Central rib
  const rib = ctx.createLinearGradient(0, H, 0, 0);
  rib.addColorStop(0, "#6b5a3a");
  rib.addColorStop(1, "#3d5a2e");
  ctx.strokeStyle = rib;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(cx, H);
  ctx.lineTo(cx, 30);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Big banana leaf alpha cutout (paddle blade, pale midrib, torn edges). Tip at v = 1. */
export function createBananaLeafTexture(): THREE.CanvasTexture {
  const W = 256;
  const H = 768;
  const rand = mulberry32(13703);
  const [c, ctx] = makeCanvas(W, H);
  ctx.clearRect(0, 0, W, H);
  const cx = W * 0.5;
  ctx.fillStyle = "#2a5a2e";
  ctx.beginPath();
  ctx.moveTo(cx, H);
  ctx.bezierCurveTo(cx - W * 0.42, H * 0.86, cx - W * 0.5, H * 0.35, cx - 4, 10);
  ctx.bezierCurveTo(cx + W * 0.5, H * 0.35, cx + W * 0.42, H * 0.86, cx, H);
  ctx.closePath();
  ctx.fill();
  // Torn wind splits
  ctx.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 7; i++) {
    const y = H * (0.15 + rand() * 0.6);
    const side = rand() > 0.5 ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(cx + side * 10, y);
    ctx.lineTo(cx + side * W * 0.55, y - 14 + rand() * 10);
    ctx.lineTo(cx + side * W * 0.55, y + 4 + rand() * 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalCompositeOperation = "source-over";
  // Veins
  ctx.strokeStyle = "rgba(20,60,24,0.45)";
  ctx.lineWidth = 1.4;
  for (let y = 40; y < H; y += 22) {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.lineTo(cx + side * W * 0.5, y - 26);
      ctx.stroke();
    }
  }
  // Pale midrib
  ctx.strokeStyle = "#8aa05a";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(cx, H);
  ctx.lineTo(cx, 40);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Soft translucent cloud wisp alpha texture for night sky set dressing. */
export function createCloudWispTexture(seed = 14807): THREE.CanvasTexture {
  const W = 512;
  const H = 128;
  const rand = mulberry32(seed);
  const [c, ctx] = makeCanvas(W, H);
  ctx.clearRect(0, 0, W, H);
  for (let i = 0; i < 26; i++) {
    const x = W * (0.1 + rand() * 0.8);
    const y = H * (0.3 + rand() * 0.4);
    const rx = 40 + rand() * 90;
    const ry = 10 + rand() * 22;
    const g = ctx.createRadialGradient(x, y, 1, x, y, rx);
    g.addColorStop(0, "rgba(190,205,230,0.22)");
    g.addColorStop(1, "rgba(190,205,230,0)");
    ctx.fillStyle = g;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    ctx.translate(-x, -y);
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Weathered wooden sign board with dark CARVED block lettering (thin lit bevel offset lower-right,
 * darker shadow upper-left) and a matching relief normal map so moonlight catches the groove edges.
 */
export function createCarvedInscriptionPBR(
  lines: string[],
  w = 1024,
  h = 320
): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture; normalMap: THREE.CanvasTexture } {
  const rand = mulberry32(15901);
  const [ac, actx] = makeCanvas(w, h);
  const [rc, rctx] = makeCanvas(w, h);
  const [mc, mctx] = makeCanvas(w, h);

  // Weathered grey-brown plank
  actx.fillStyle = "#5a4231";
  actx.fillRect(0, 0, w, h);
  for (let g = 0; g < 160; g++) {
    const gy = rand() * h;
    actx.strokeStyle = rand() > 0.5 ? "rgba(30,18,10,0.22)" : "rgba(200,170,130,0.09)";
    actx.lineWidth = 1 + rand() * 3;
    actx.beginPath();
    actx.moveTo(0, gy);
    actx.bezierCurveTo(w * 0.3, gy + (rand() - 0.5) * 10, w * 0.7, gy + (rand() - 0.5) * 10, w, gy + (rand() - 0.5) * 6);
    actx.stroke();
  }
  // Silver-grey weathering patches
  for (let i = 0; i < 24; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const rad = 40 + rand() * 120;
    const g = actx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, rand() > 0.5 ? "rgba(140,135,125,0.22)" : "rgba(20,14,10,0.24)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    actx.fillStyle = g;
    actx.fillRect(0, 0, w, h);
  }
  // Cracks
  actx.strokeStyle = "rgba(15,10,6,0.7)";
  actx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const x0 = rand() * w;
    const y0 = rand() > 0.5 ? 0 : h;
    actx.beginPath();
    actx.moveTo(x0, y0);
    actx.lineTo(x0 + (rand() - 0.5) * 30, y0 === 0 ? 30 + rand() * 60 : h - 30 - rand() * 60);
    actx.stroke();
  }
  rctx.fillStyle = "rgb(205,205,205)";
  rctx.fillRect(0, 0, w, h);

  // Fit the lines
  const fontFamily = `"Inter", "Inter Display", "Arial Black", Impact, "DejaVu Sans", sans-serif`;
  const lineCount = Math.max(1, lines.length);
  let fontSize = Math.floor((h / lineCount) * 0.62);
  const measure = (size: number) => {
    actx.font = `900 ${size}px ${fontFamily}`;
    return Math.max(...lines.map((l) => actx.measureText(l).width));
  };
  while (fontSize > 10 && measure(fontSize) > w * 0.9) fontSize -= 2;
  const lineH = h / lineCount;

  const drawText = (ctx: CanvasRenderingContext2D, fill: string, ox: number, oy: number) => {
    ctx.font = `900 ${fontSize}px ${fontFamily}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = fill;
    lines.forEach((l, i) => {
      ctx.fillText(l, w * 0.5 + ox, lineH * (i + 0.5) + oy + 4, w * 0.92);
    });
  };

  // Carved look: lit bevel (lower-right), deep shadow (upper-left), dark groove floor
  drawText(actx, "rgba(150,128,96,0.9)", 3, 4);
  drawText(actx, "rgba(8,5,3,0.9)", -2, -3);
  drawText(actx, "#1c1109", 0, 0);
  // Groove floor is rougher (dark raw wood)
  drawText(rctx, "rgb(245,245,245)", 0, 0);

  // Height mask for normal map (letters carved low)
  mctx.fillStyle = "#000";
  mctx.fillRect(0, 0, w, h);
  drawText(mctx, "#fff", 0, 0);
  const mimg = mctx.getImageData(0, 0, w, h).data;
  const hBuf = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const carved = mimg[i * 4] / 255;
    hBuf[i] = 0.6 - carved * 0.5 + (rand() - 0.5) * 0.03;
  }
  // Slight blur of the mask for a chiselled slope
  const blurred = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let acc = 0;
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= w) continue;
          acc += hBuf[yy * w + xx];
          n++;
        }
      }
      blurred[y * w + x] = acc / n;
    }
  }

  const map = finalizeTex(ac, true, 1, 1);
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  const roughnessMap = finalizeTex(rc, false, 1, 1);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
  const normalMap = heightToNormalTexture(blurred, w, h, 3.2, 1, 1);
  normalMap.wrapS = normalMap.wrapT = THREE.ClampToEdgeWrapping;
  return { map, roughnessMap, normalMap };
}

/** Small painted sign board texture (e.g. "BARANGAY HALL") — faded paint on dark board. */
export function createPaintedSignTexture(text: string, boardHex = "#1d2228", paintHex = "#c9c2a6"): THREE.CanvasTexture {
  const W = 1024;
  const H = 224;
  const rand = mulberry32(16007);
  const [c, ctx] = makeCanvas(W, H);
  ctx.fillStyle = boardHex;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 30; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const rad = 30 + rand() * 120;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, rand() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.22)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.strokeStyle = "rgba(190,180,150,0.5)";
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, W - 28, H - 28);
  ctx.font = `800 118px "Inter", "Arial Black", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = paintHex;
  ctx.globalAlpha = 0.86;
  ctx.fillText(text, W * 0.5, H * 0.53, W * 0.86);
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
