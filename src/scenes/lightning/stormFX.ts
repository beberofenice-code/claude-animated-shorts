// Storm effects for the lightning short: HDR branching lightning bolts (selective bloom), impact point lights,
// dark volumetric-looking storm clouds with internal flicker, and deterministic per-frame rain streaks.
// All 3D — ZERO outlines. Bolts/flash are pure emissive HDR so only they bloom.
import * as THREE from "three";

export type V3 = [number, number, number];

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Jagged midpoint-displaced polyline between two points. */
function jaggedPath(rand: () => number, from: THREE.Vector3, to: THREE.Vector3, depth: number, jitter: number): THREE.Vector3[] {
  let pts = [from.clone(), to.clone()];
  let amp = from.distanceTo(to) * jitter;
  for (let d = 0; d < depth; d++) {
    const next: THREE.Vector3[] = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const mid = a.clone().lerp(b, 0.5 + (rand() - 0.5) * 0.2);
      mid.x += (rand() - 0.5) * amp;
      mid.z += (rand() - 0.5) * amp * 0.6;
      mid.y += (rand() - 0.5) * amp * 0.25;
      next.push(mid, b);
    }
    pts = next;
    amp *= 0.55;
  }
  return pts;
}

function tubeFromPoints(pts: THREE.Vector3[], radius: number): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.05);
  return new THREE.TubeGeometry(curve, pts.length * 3, radius, 5, false);
}

// Flicker envelope for a strike (return-stroke pulses), indexed by frames since strike.
const FLICKER = [1.0, 0.25, 1.0, 0.85, 0.35, 0.7, 0.3, 0.12, 0.0];

export class LightningStrike {
  readonly group = new THREE.Group();
  readonly light: THREE.PointLight;
  private coreMat: THREE.MeshBasicMaterial;
  private glowMat: THREE.MeshBasicMaterial;
  private geos: THREE.BufferGeometry[] = [];
  readonly frames: number[];

  /**
   * @param from bolt origin up in the clouds
   * @param to impact point on the ground/character
   * @param frames strike frames (bolt visible for ~8 frames after each)
   */
  constructor(seed: number, from: V3, to: V3, frames: number[], scale = 1) {
    this.frames = frames;
    const rand = mulberry32(seed);
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    this.coreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 9.5, 14), toneMapped: false });
    this.glowMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.6, 1.9, 4.2),
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const main = jaggedPath(rand, a, b, 6, 0.22);
    const addTube = (pts: THREE.Vector3[], r: number) => {
      const core = tubeFromPoints(pts, r * scale);
      const glow = tubeFromPoints(pts, r * 3.2 * scale);
      this.geos.push(core, glow);
      this.group.add(new THREE.Mesh(core, this.coreMat));
      const gm = new THREE.Mesh(glow, this.glowMat);
      gm.renderOrder = 5;
      this.group.add(gm);
    };
    addTube(main, 0.045);
    // Branches forking off the upper 2/3 of the channel
    for (let k = 0; k < 4; k++) {
      const idx = Math.floor((0.12 + rand() * 0.5) * main.length);
      const start = main[idx];
      const dir = new THREE.Vector3((rand() - 0.5) * 2, -0.6 - rand() * 0.8, (rand() - 0.5) * 0.8).normalize();
      const len = a.distanceTo(b) * (0.12 + rand() * 0.18);
      const end = start.clone().addScaledVector(dir, len);
      addTube(jaggedPath(rand, start, end, 4, 0.3), 0.018);
    }
    this.light = new THREE.PointLight("#cfe0ff", 0, 26, 1.4);
    this.light.position.copy(b).add(new THREE.Vector3(0, 1.2, 0.6));
    this.group.add(this.light);
    this.group.visible = false;
  }

  /** Returns 0..1 flash intensity for this frame (also drives bolt visibility & impact light). */
  update(frame: number): number {
    let k = 0;
    for (const f of this.frames) {
      const df = frame - f;
      if (df >= 0 && df < FLICKER.length) k = Math.max(k, FLICKER[df]);
    }
    this.group.visible = k > 0.2;
    this.light.intensity = k * 60;
    this.glowMat.opacity = 0.55 * k;
    return k;
  }

  dispose() {
    this.geos.forEach((g) => g.dispose());
    this.coreMat.dispose();
    this.glowMat.dispose();
  }
}

/** Dark billowing storm cloud cluster (PBR matte puffs) with an internal flickering light. */
export function buildStormCloud(seed: number, size = 1): { group: THREE.Group; inner: THREE.PointLight; dispose: () => void } {
  const rand = mulberry32(seed);
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: "#7a8494", roughness: 1.0, metalness: 0, emissive: "#4a5466", emissiveIntensity: 1.0 });
  const darkMat = new THREE.MeshStandardMaterial({ color: "#566070", roughness: 1.0, emissive: "#343c4c", emissiveIntensity: 1.0 });
  const geo = new THREE.IcosahedronGeometry(1, 3);
  for (let i = 0; i < 18; i++) {
    const m = new THREE.Mesh(geo, i % 3 === 0 ? darkMat : mat);
    const r = (0.8 + rand() * 1.2) * size;
    m.scale.set(r * 1.25, r * 0.8, r);
    m.position.set((rand() - 0.5) * 5.2 * size, (rand() - 0.2) * 1.0 * size, (rand() - 0.5) * 2.4 * size);
    group.add(m);
  }
  const inner = new THREE.PointLight("#b9ccff", 0, 12 * size, 1.5);
  inner.position.set(0, -0.2, 0.8 * size);
  group.add(inner);
  return {
    group,
    inner,
    dispose: () => {
      geo.dispose();
      mat.dispose();
      darkMat.dispose();
    },
  };
}

/** Deterministic falling rain streaks around a center (repositioned every frame from frame number). */
export class RainField {
  readonly mesh: THREE.LineSegments;
  private base: Float32Array;
  private count: number;
  private h: number;

  constructor(seed: number, count = 1400, extent: V3 = [16, 9, 16], center: V3 = [0, 0, 0], color = "#a9bdd6") {
    const rand = mulberry32(seed);
    this.count = count;
    this.h = extent[1];
    this.base = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      this.base[i * 4] = center[0] + (rand() - 0.5) * extent[0];
      this.base[i * 4 + 1] = rand() * extent[1];
      this.base[i * 4 + 2] = center[2] + (rand() - 0.5) * extent[2];
      this.base[i * 4 + 3] = 0.7 + rand() * 0.6;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 6), 3));
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.32, depthWrite: false });
    this.mesh = new THREE.LineSegments(geo, mat);
    this.mesh.frustumCulled = false;
  }

  update(frame: number, wind = 0.12) {
    const pos = this.mesh.geometry.getAttribute("position") as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    const t = frame / 30;
    for (let i = 0; i < this.count; i++) {
      const sp = this.base[i * 4 + 3];
      const y = this.h - ((this.base[i * 4 + 1] + t * 11 * sp) % this.h);
      const x = this.base[i * 4] + wind * (this.h - y);
      const z = this.base[i * 4 + 2];
      arr[i * 6] = x;
      arr[i * 6 + 1] = y;
      arr[i * 6 + 2] = z;
      arr[i * 6 + 3] = x - wind * 0.34;
      arr[i * 6 + 4] = y + 0.34 * sp;
      arr[i * 6 + 5] = z;
    }
    pos.needsUpdate = true;
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
