// Procedural PBR textures for the Maiden short: ashlar sandstone, cobbles, grass, slate, flagstones.
// Every 3D surface gets albedo + roughness + normal maps (no outlines on the world).
import * as THREE from "three";
import type { PBRMapSet } from "../../scenes/pbrTextures";

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(S: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  return [c, c.getContext("2d", { willReadFrequently: true })!];
}

function tex(c: HTMLCanvasElement, color: boolean, rx: number, ry: number) {
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  return t;
}

function normalFromHeight(h: Float32Array, S: number, strength: number, rx: number, ry: number) {
  const [c, ctx] = canvas(S);
  const img = ctx.createImageData(S, S);
  const at = (x: number, y: number) => h[((y + S) % S) * S + ((x + S) % S)];
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * strength;
      const dy = (at(x, y - 1) - at(x, y + 1)) * strength;
      const inv = 1 / Math.hypot(dx, dy, 1);
      const i = (y * S + x) * 4;
      img.data[i] = (dx * inv * 0.5 + 0.5) * 255;
      img.data[i + 1] = (dy * inv * 0.5 + 0.5) * 255;
      img.data[i + 2] = (inv * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  return tex(c, false, rx, ry);
}

/** Value noise helper (tileable on S). */
function noiseField(S: number, cells: number, seed: number): Float32Array {
  const r = rng(seed);
  const g = new Float32Array(cells * cells).map(() => r());
  const out = new Float32Array(S * S);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const fx = (x / S) * cells;
      const fy = (y / S) * cells;
      const x0 = Math.floor(fx), y0 = Math.floor(fy);
      const tx = fx - x0, ty = fy - y0;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const v = (xx: number, yy: number) => g[((yy % cells) * cells + (xx % cells)) % g.length];
      const a = v(x0, y0) + (v(x0 + 1, y0) - v(x0, y0)) * sx;
      const b = v(x0, y0 + 1) + (v(x0 + 1, y0 + 1) - v(x0, y0 + 1)) * sx;
      out[y * S + x] = a + (b - a) * sy;
    }
  return out;
}

const cache = new Map<string, PBRMapSet>();
function cached(key: string, make: () => PBRMapSet, rx: number, ry: number): PBRMapSet {
  let base = cache.get(key);
  if (!base) {
    base = make();
    cache.set(key, base);
  }
  // Clone the texture objects so each material can have its own repeat while sharing the image.
  const c = (t: THREE.CanvasTexture) => {
    const n = t.clone();
    n.repeat.set(rx, ry);
    n.needsUpdate = true;
    return n;
  };
  return { map: c(base.map), roughnessMap: c(base.roughnessMap), normalMap: c(base.normalMap) };
}

/** Coursed ashlar sandstone with irregular block lengths, dark recessed mortar and weathering streaks. */
export function ashlarPBR(baseHex: string, rx = 2, ry = 2, seed = 7): PBRMapSet {
  return cached(
    `ashlar${baseHex}${seed}`,
    () => {
      const S = 512;
      const r = rng(seed);
      const [ac, a] = canvas(S);
      const [rc, rr] = canvas(S);
      const h = new Float32Array(S * S);
      const noise = noiseField(S, 16, seed + 3);
      const base = new THREE.Color(baseHex);
      const rows = 8;
      const rh = S / rows;
      const blockId = new Int16Array(S * S).fill(-1);
      const blockCol: THREE.Color[] = [];
      for (let row = 0; row < rows; row++) {
        let x = -Math.floor(r() * 60);
        while (x < S) {
          const w = 70 + Math.floor(r() * 90);
          const col = base.clone().offsetHSL((r() - 0.5) * 0.02, (r() - 0.5) * 0.08, (r() - 0.5) * 0.1);
          const id = blockCol.length;
          blockCol.push(col);
          for (let yy = row * rh + 3; yy < (row + 1) * rh - 3; yy++)
            for (let xx = Math.max(0, x + 3); xx < Math.min(S, x + w - 3); xx++) blockId[yy * S + xx] = id;
          x += w;
        }
      }
      const img = a.createImageData(S, S);
      const rimg = rr.createImageData(S, S);
      for (let y = 0; y < S; y++)
        for (let x = 0; x < S; x++) {
          const i = y * S + x;
          const id = blockId[i];
          const n = noise[i];
          const grain = r();
          let c: THREE.Color;
          let hh: number;
          if (id < 0) {
            c = base.clone().multiplyScalar(0.62);
            hh = 0.05;
          } else {
            c = blockCol[id].clone().multiplyScalar(0.86 + n * 0.22 + grain * 0.06);
            // weathering streak darkening toward bottom of each course
            const inRow = (y % rh) / rh;
            c.multiplyScalar(1 - inRow * 0.08);
            hh = 0.6 + n * 0.3 + grain * 0.08;
          }
          img.data[i * 4] = Math.min(255, c.r * 255);
          img.data[i * 4 + 1] = Math.min(255, c.g * 255);
          img.data[i * 4 + 2] = Math.min(255, c.b * 255);
          img.data[i * 4 + 3] = 255;
          const rv = id < 0 ? 245 : 200 + grain * 40;
          rimg.data[i * 4] = rimg.data[i * 4 + 1] = rimg.data[i * 4 + 2] = rv;
          rimg.data[i * 4 + 3] = 255;
          h[i] = hh;
        }
      a.putImageData(img, 0, 0);
      rr.putImageData(rimg, 0, 0);
      return { map: tex(ac, true, 1, 1), roughnessMap: tex(rc, false, 1, 1), normalMap: normalFromHeight(h, S, 3.2, 1, 1) };
    },
    rx,
    ry
  );
}

/** Rounded setts / cobbles in staggered rows with dark gaps. */
export function cobblePBR(baseHex = "#7d756b", rx = 10, ry = 10): PBRMapSet {
  return cached(
    `cobble${baseHex}`,
    () => {
      const S = 512;
      const r = rng(31);
      const [ac, a] = canvas(S);
      const [rc, rr] = canvas(S);
      const h = new Float32Array(S * S);
      const base = new THREE.Color(baseHex);
      const img = a.createImageData(S, S);
      const rimg = rr.createImageData(S, S);
      const rows = 12;
      const cols = 10;
      const rh = S / rows;
      const cw = S / cols;
      const jit: number[] = [];
      for (let k = 0; k < rows * cols; k++) jit.push(r());
      for (let y = 0; y < S; y++)
        for (let x = 0; x < S; x++) {
          const row = Math.floor(y / rh);
          const off = (row % 2) * cw * 0.5;
          const col = Math.floor(((x - off + S) % S) / cw);
          const lx = (((x - off + S) % S) % cw) / cw - 0.5;
          const ly = (y % rh) / rh - 0.5;
          const d = Math.max(Math.abs(lx) * 1.05, Math.abs(ly)) ** 3 + (lx * lx + ly * ly) * 0.6;
          const inside = d < 0.22;
          const j = jit[(row * cols + col) % jit.length];
          const dome = inside ? Math.sqrt(Math.max(0, 1 - d / 0.22)) : 0;
          const c = inside
            ? base.clone().offsetHSL((j - 0.5) * 0.03, (j - 0.5) * 0.06, (j - 0.5) * 0.14).multiplyScalar(0.75 + dome * 0.35)
            : base.clone().multiplyScalar(0.3);
          const i = y * S + x;
          img.data[i * 4] = Math.min(255, c.r * 255);
          img.data[i * 4 + 1] = Math.min(255, c.g * 255);
          img.data[i * 4 + 2] = Math.min(255, c.b * 255);
          img.data[i * 4 + 3] = 255;
          const rv = inside ? 150 + (1 - dome) * 70 : 250;
          rimg.data[i * 4] = rimg.data[i * 4 + 1] = rimg.data[i * 4 + 2] = rv;
          rimg.data[i * 4 + 3] = 255;
          h[i] = dome;
        }
      a.putImageData(img, 0, 0);
      rr.putImageData(rimg, 0, 0);
      return { map: tex(ac, true, 1, 1), roughnessMap: tex(rc, false, 1, 1), normalMap: normalFromHeight(h, S, 4.0, 1, 1) };
    },
    rx,
    ry
  );
}

/** Meadow grass: layered noise patches + fine blade strokes. */
export function grassPBR(baseHex = "#5f8a3a", rx = 14, ry = 14, seed = 11): PBRMapSet {
  return cached(
    `grass${baseHex}${seed}`,
    () => {
      const S = 512;
      const r = rng(seed);
      const [ac, a] = canvas(S);
      const [rc, rr] = canvas(S);
      const base = new THREE.Color(baseHex);
      const n1 = noiseField(S, 8, seed);
      const n2 = noiseField(S, 32, seed + 1);
      const img = a.createImageData(S, S);
      const h = new Float32Array(S * S);
      for (let i = 0; i < S * S; i++) {
        const v = 0.78 + n1[i] * 0.3 + n2[i] * 0.16;
        const c = base.clone().offsetHSL((n1[i] - 0.5) * 0.05, 0, 0).multiplyScalar(v);
        img.data[i * 4] = Math.min(255, c.r * 255);
        img.data[i * 4 + 1] = Math.min(255, c.g * 255);
        img.data[i * 4 + 2] = Math.min(255, c.b * 255);
        img.data[i * 4 + 3] = 255;
        h[i] = n2[i] * 0.4;
      }
      a.putImageData(img, 0, 0);
      // Blade strokes
      for (let k = 0; k < 9000; k++) {
        const x = r() * S, y = r() * S, l = 4 + r() * 9;
        const c = base.clone().multiplyScalar(0.7 + r() * 0.6);
        a.strokeStyle = `#${c.getHexString()}`;
        a.lineWidth = 1.2;
        a.beginPath();
        a.moveTo(x, y);
        a.lineTo(x + (r() - 0.5) * 4, y - l);
        a.stroke();
      }
      rr.fillStyle = "rgb(235,235,235)";
      rr.fillRect(0, 0, S, S);
      return { map: tex(ac, true, 1, 1), roughnessMap: tex(rc, false, 1, 1), normalMap: normalFromHeight(h, S, 2.0, 1, 1) };
    },
    rx,
    ry
  );
}

/** Overlapping slate roof tiles. */
export function slatePBR(baseHex = "#4a4e57", rx = 4, ry = 4): PBRMapSet {
  return cached(
    `slate${baseHex}`,
    () => {
      const S = 256;
      const r = rng(77);
      const [ac, a] = canvas(S);
      const [rc, rr] = canvas(S);
      const h = new Float32Array(S * S);
      const base = new THREE.Color(baseHex);
      const rows = 8, cols = 6, rh = S / rows, cw = S / cols;
      const img = a.createImageData(S, S);
      const jit = Array.from({ length: rows * cols }, () => r());
      for (let y = 0; y < S; y++)
        for (let x = 0; x < S; x++) {
          const row = Math.floor(y / rh);
          const off = (row % 2) * cw * 0.5;
          const col = Math.floor(((x - off + S) % S) / cw);
          const lx = ((x - off + S) % S) % cw;
          const ly = y % rh;
          const gap = lx < 2 || ly > rh - 3;
          const j = jit[(row * cols + col) % jit.length];
          const t = ly / rh;
          const c = gap ? base.clone().multiplyScalar(0.35) : base.clone().multiplyScalar(0.8 + j * 0.3 - t * 0.12);
          const i = y * S + x;
          img.data[i * 4] = c.r * 255;
          img.data[i * 4 + 1] = c.g * 255;
          img.data[i * 4 + 2] = c.b * 255;
          img.data[i * 4 + 3] = 255;
          h[i] = gap ? 0 : 0.3 + t * 0.6;
        }
      a.putImageData(img, 0, 0);
      rr.fillStyle = "rgb(160,160,160)";
      rr.fillRect(0, 0, S, S);
      return { map: tex(ac, true, 1, 1), roughnessMap: tex(rc, false, 1, 1), normalMap: normalFromHeight(h, S, 3.0, 1, 1) };
    },
    rx,
    ry
  );
}

/** Large worn flagstone floor. */
export function flagstonePBR(baseHex = "#8a8072", rx = 4, ry = 4): PBRMapSet {
  return cached(
    `flag${baseHex}`,
    () => {
      const S = 512;
      const r = rng(5);
      const [ac, a] = canvas(S);
      const [rc, rr] = canvas(S);
      const h = new Float32Array(S * S);
      const base = new THREE.Color(baseHex);
      const noise = noiseField(S, 12, 9);
      const img = a.createImageData(S, S);
      const rimg = rr.createImageData(S, S);
      const n = 4, cw = S / n;
      const jit = Array.from({ length: 64 }, () => r());
      for (let y = 0; y < S; y++)
        for (let x = 0; x < S; x++) {
          const row = Math.floor(y / cw);
          const off = (row % 2) * cw * 0.5;
          const col = Math.floor(((x - off + S) % S) / cw);
          const lx = ((x - off + S) % S) % cw, ly = y % cw;
          const gap = lx < 3 || ly < 3;
          const j = jit[(row * 8 + col) % 64];
          const i = y * S + x;
          const c = gap
            ? base.clone().multiplyScalar(0.4)
            : base.clone().offsetHSL(0, 0, (j - 0.5) * 0.1).multiplyScalar(0.85 + noise[i] * 0.25);
          img.data[i * 4] = Math.min(255, c.r * 255);
          img.data[i * 4 + 1] = Math.min(255, c.g * 255);
          img.data[i * 4 + 2] = Math.min(255, c.b * 255);
          img.data[i * 4 + 3] = 255;
          const rv = gap ? 250 : 150 + noise[i] * 80;
          rimg.data[i * 4] = rimg.data[i * 4 + 1] = rimg.data[i * 4 + 2] = rv;
          rimg.data[i * 4 + 3] = 255;
          h[i] = gap ? 0 : 0.5 + noise[i] * 0.2;
        }
      a.putImageData(img, 0, 0);
      rr.putImageData(rimg, 0, 0);
      return { map: tex(ac, true, 1, 1), roughnessMap: tex(rc, false, 1, 1), normalMap: normalFromHeight(h, S, 2.5, 1, 1) };
    },
    rx,
    ry
  );
}

/** Painted sign / page canvas texture helper (unlit content, e.g. ledger page with "1564"). */
export function ledgerPageTexture(): THREE.CanvasTexture {
  const [c, a] = canvas(512);
  a.fillStyle = "#efe2c2";
  a.fillRect(0, 0, 512, 512);
  const g = a.createRadialGradient(256, 256, 120, 256, 256, 380);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(120,80,30,0.35)");
  a.fillStyle = g;
  a.fillRect(0, 0, 512, 512);
  a.fillStyle = "#3a2414";
  a.font = "bold 120px Georgia, 'DejaVu Serif', serif";
  a.textAlign = "center";
  a.fillText("1564", 256, 190);
  a.strokeStyle = "rgba(60,36,20,0.75)";
  a.lineWidth = 5;
  for (let i = 0; i < 7; i++) {
    a.beginPath();
    a.moveTo(70, 250 + i * 34);
    a.lineTo(440 - (i % 3) * 40, 250 + i * 34);
    a.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
