// Shared sky / weather / water helpers for the volcano-city short (ZERO outlines on any 3D surface).
import * as THREE from "three";
import { createWaterNormalTexture } from "../pbrTextures";

export type Weather = "day" | "storm" | "golden";

export interface WeatherLook {
  skyTop: string;
  skyHorizon: string;
  fog: string;
  fogNear: number;
  fogFar: number;
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  /** Direction the sun light comes FROM (unit-ish world vector, scaled by distance). */
  sunDir: [number, number, number];
}

export const WEATHER_LOOKS: Record<Weather, WeatherLook> = {
  day: {
    skyTop: "#3e7fd2",
    skyHorizon: "#c3d8ee",
    fog: "#cdd9e4",
    fogNear: 200,
    fogFar: 2000,
    sunColor: "#fff0d6",
    sunIntensity: 3.1,
    hemiSky: "#a9c8ec",
    hemiGround: "#b99a74",
    hemiIntensity: 1.15,
    sunDir: [0.55, 0.78, 0.42],
  },
  storm: {
    skyTop: "#252c36",
    skyHorizon: "#6a717a",
    fog: "#5b636d",
    fogNear: 40,
    fogFar: 460,
    sunColor: "#b8c4d4",
    sunIntensity: 0.9,
    hemiSky: "#7d8999",
    hemiGround: "#3f3934",
    hemiIntensity: 1.55,
    sunDir: [-0.3, 0.9, 0.3],
  },
  golden: {
    skyTop: "#5f86c4",
    skyHorizon: "#ffcf96",
    fog: "#f2c79a",
    fogNear: 60,
    fogFar: 700,
    sunColor: "#ffbe7a",
    sunIntensity: 3.0,
    hemiSky: "#9aa8d8",
    hemiGround: "#9b6f52",
    hemiIntensity: 1.0,
    sunDir: [-0.75, 0.34, -0.45],
  },
};

/** Big gradient sky dome; colours updated per weather. */
export function buildSkyDome(radius = 1400): { mesh: THREE.Mesh; setColors: (top: string, horizon: string) => void } {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTop: { value: new THREE.Color("#3e7fd2") },
      uHorizon: { value: new THREE.Color("#c3d8ee") },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop;
      uniform vec3 uHorizon;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uTop, pow(smoothstep(0.0, 0.55, h), 0.8));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 20), mat);
  mesh.renderOrder = -100;
  mesh.frustumCulled = false;
  return {
    mesh,
    setColors: (top, horizon) => {
      (mat.uniforms.uTop.value as THREE.Color).set(top);
      (mat.uniforms.uHorizon.value as THREE.Color).set(horizon);
    },
  };
}

/** Deterministic rain streaks recycled in a box around the camera (frame-driven, no Math.random). */
export function createRain(count = 2600): {
  lines: THREE.LineSegments;
  update: (camPos: THREE.Vector3, frame: number, intensity: number) => void;
} {
  const seeds = new Float32Array(count * 3);
  let a = 1234567;
  const rnd = () => {
    a = (a * 1664525 + 1013904223) >>> 0;
    return a / 4294967296;
  };
  for (let i = 0; i < count * 3; i++) seeds[i] = rnd();
  const pos = new Float32Array(count * 6);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.LineBasicMaterial({ color: "#d7dee6", transparent: true, opacity: 0.5, depthWrite: false });
  const lines = new THREE.LineSegments(geo, mat);
  lines.frustumCulled = false;
  lines.renderOrder = 5;
  const BOX = 16;
  const H = 18;
  return {
    lines,
    update: (camPos, frame, intensity) => {
      lines.visible = intensity > 0.01;
      if (!lines.visible) return;
      mat.opacity = 0.42 * Math.min(1, intensity);
      const t = frame / 30;
      const n = Math.floor(count * Math.min(1, intensity));
      for (let i = 0; i < count; i++) {
        const o = i * 6;
        if (i >= n) {
          pos.fill(0, o, o + 6);
          continue;
        }
        const sx = seeds[i * 3];
        const sz = seeds[i * 3 + 1];
        const sy = seeds[i * 3 + 2];
        const x = camPos.x + (sx - 0.5) * BOX * 2;
        const z = camPos.z + (sz - 0.5) * BOX * 2;
        const fall = (sy * H + t * 16.5) % H;
        const y = camPos.y + H * 0.55 - fall;
        const len = 0.55;
        pos[o] = x;
        pos[o + 1] = y;
        pos[o + 2] = z;
        pos[o + 3] = x - 0.06;
        pos[o + 4] = y - len;
        pos[o + 5] = z + 0.03;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

/** Large reflective muddy flood / tank water plane with drifting ripple normals. */
export function createWaterSurface(size: number, color: string, segments = 1, circle = false): {
  mesh: THREE.Mesh;
  material: THREE.MeshPhysicalMaterial;
  update: (frame: number) => void;
  dispose: () => void;
} {
  const normal = createWaterNormalTexture(size / 6, size / 6);
  const material = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.2,
    metalness: 0.0,
    normalMap: normal,
    normalScale: new THREE.Vector2(0.5, 0.5),
    clearcoat: 0.3,
    clearcoatRoughness: 0.12,
    envMapIntensity: 0.7,
    transparent: true,
    opacity: 0.97,
  });
  const geo = circle ? new THREE.CircleGeometry(size, 64) : new THREE.PlaneGeometry(size, size, segments, segments);
  const mesh = new THREE.Mesh(geo, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  return {
    mesh,
    material,
    update: (frame) => {
      normal.offset.set(frame * 0.0021, frame * 0.0013);
    },
    dispose: () => {
      normal.dispose();
      geo.dispose();
      material.dispose();
    },
  };
}

/** Deterministic hash noise helpers for geometry displacement. */
export function angNoise(theta: number, seed = 0): number {
  return (
    0.5 * Math.sin(3 * theta + 1.1 + seed) +
    0.28 * Math.sin(7 * theta + 2.3 + seed * 1.7) +
    0.14 * Math.sin(13 * theta + 0.4 + seed * 0.3) +
    0.08 * Math.sin(29 * theta + 4.0 + seed)
  );
}

export function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function valueNoise2(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fbm2(x: number, y: number, oct = 4): number {
  let s = 0;
  let amp = 0.5;
  let f = 1;
  for (let i = 0; i < oct; i++) {
    s += valueNoise2(x * f, y * f) * amp;
    f *= 2.03;
    amp *= 0.5;
  }
  return s;
}
