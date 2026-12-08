// Instanced night-time Manila rooftop field (corrugated roofs, water tanks, scattered warm windows).
// ZERO outlines: PBR instanced boxes + emissive window dots that bloom softly in the distance.
import * as THREE from "three";

export interface RooftopField {
  group: THREE.Group;
  /** Scroll the field so the city glides beneath a flying jeepney. */
  scroll: (dz: number) => void;
  dispose: () => void;
}

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildRooftopField(opts: {
  seed?: number;
  count?: number;
  halfWidth?: number;
  depth?: number;
  baseY?: number;
} = {}): RooftopField {
  const rnd = mulberry(opts.seed ?? 7);
  const count = opts.count ?? 420;
  const halfW = opts.halfWidth ?? 34;
  const depth = opts.depth ?? 90;
  const baseY = opts.baseY ?? 0;

  const group = new THREE.Group();
  group.name = "manila_rooftops";

  const bldgGeo = new THREE.BoxGeometry(1, 1, 1);
  const bldgMat = new THREE.MeshStandardMaterial({ color: "#5a5f6c", roughness: 0.86, metalness: 0.12 });
  const buildings = new THREE.InstancedMesh(bldgGeo, bldgMat, count);
  buildings.castShadow = false;
  buildings.receiveShadow = true;

  const roofMat = new THREE.MeshStandardMaterial({ color: "#6b4a3c", roughness: 0.72, metalness: 0.35 });
  const roofs = new THREE.InstancedMesh(bldgGeo, roofMat, count);

  const winGeo = new THREE.BoxGeometry(0.22, 0.26, 0.05);
  const winMat = new THREE.MeshStandardMaterial({
    color: "#ffd48a",
    emissive: "#ffb850",
    emissiveIntensity: 2.6,
    roughness: 0.4,
  });
  const winCount = count * 2;
  const windows = new THREE.InstancedMesh(winGeo, winMat, winCount);

  const m = new THREE.Matrix4();
  const color = new THREE.Color();
  const palette = ["#4f5564", "#5e6572", "#55504e", "#4a5a66", "#645750", "#596a74"];
  const roofPalette = ["#6b4a3c", "#7d7a74", "#4f6b86", "#8a5f3c", "#5a6b5a", "#6e6a66"];

  let wi = 0;
  for (let i = 0; i < count; i++) {
    const w = 1.4 + rnd() * 3.2;
    const d = 1.4 + rnd() * 3.2;
    const h = 1.0 + Math.pow(rnd(), 1.6) * 7.5;
    const x = (rnd() * 2 - 1) * halfW;
    const z = -depth * 0.5 + rnd() * depth;
    m.makeTranslation(x, baseY + h * 0.5, z);
    m.scale(new THREE.Vector3(w, h, d));
    buildings.setMatrixAt(i, m);
    buildings.setColorAt(i, color.set(palette[i % palette.length]));

    const rm = new THREE.Matrix4().makeTranslation(x, baseY + h + 0.08, z);
    rm.scale(new THREE.Vector3(w * 1.04, 0.16, d * 1.04));
    roofs.setMatrixAt(i, rm);
    roofs.setColorAt(i, color.set(roofPalette[(i * 7) % roofPalette.length]));

    for (let k = 0; k < 2 && wi < winCount; k++) {
      if (rnd() < 0.55) {
        const side = rnd() < 0.5 ? -1 : 1;
        const wx = x + side * (w * 0.5 + 0.03);
        const wy = baseY + 0.6 + rnd() * Math.max(0.2, h - 1.0);
        const wz = z + (rnd() - 0.5) * d * 0.7;
        const wm = new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(wx, wy, wz);
        windows.setMatrixAt(wi, wm);
      } else {
        windows.setMatrixAt(wi, new THREE.Matrix4().makeScale(0, 0, 0));
      }
      wi++;
    }
  }
  for (; wi < winCount; wi++) windows.setMatrixAt(wi, new THREE.Matrix4().makeScale(0, 0, 0));
  buildings.instanceMatrix.needsUpdate = true;
  roofs.instanceMatrix.needsUpdate = true;
  windows.instanceMatrix.needsUpdate = true;
  if (buildings.instanceColor) buildings.instanceColor.needsUpdate = true;
  if (roofs.instanceColor) roofs.instanceColor.needsUpdate = true;

  // Scattered sodium street lamps (sparse point lights are expensive: use emissive dots only)
  const lampGeo = new THREE.SphereGeometry(0.16, 8, 6);
  const lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.4, 0.5) });
  const lamps = new THREE.InstancedMesh(lampGeo, lampMat, 60);
  for (let i = 0; i < 60; i++) {
    const lm = new THREE.Matrix4().makeTranslation((rnd() * 2 - 1) * halfW, baseY + 0.9, -depth * 0.5 + rnd() * depth);
    lamps.setMatrixAt(i, lm);
  }
  lamps.instanceMatrix.needsUpdate = true;

  // Dark ground slab so gaps between buildings never show the void
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(halfW * 2.4, depth * 1.4),
    new THREE.MeshStandardMaterial({ color: "#1c1f27", roughness: 0.95 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = baseY - 0.02;
  ground.receiveShadow = true;

  group.add(ground, buildings, roofs, windows, lamps);

  let offset = 0;
  const scroll = (dz: number) => {
    offset = ((dz % depth) + depth) % depth;
    for (const mesh of [buildings, roofs, windows, lamps]) {
      mesh.position.z = offset;
    }
    // Second copy wraps seamlessly behind the first
    buildings2.position.z = offset - depth;
    roofs2.position.z = offset - depth;
    windows2.position.z = offset - depth;
    lamps2.position.z = offset - depth;
  };

  const buildings2 = buildings.clone();
  const roofs2 = roofs.clone();
  const windows2 = windows.clone();
  const lamps2 = lamps.clone();
  group.add(buildings2, roofs2, windows2, lamps2);
  scroll(0);

  return {
    group,
    scroll,
    dispose: () => {
      bldgGeo.dispose();
      winGeo.dispose();
      lampGeo.dispose();
      bldgMat.dispose();
      roofMat.dispose();
      winMat.dispose();
      lampMat.dispose();
      (ground.material as THREE.Material).dispose();
      ground.geometry.dispose();
    },
  };
}

/** Deep night sky dome with twinkling stars that read like alitaptap (fireflies) once bloomed. */
export function buildNightSky(opts: { radius?: number; stars?: number; seed?: number } = {}): {
  group: THREE.Group;
  twinkle: (t: number) => void;
  dispose: () => void;
} {
  const radius = opts.radius ?? 70;
  const rnd = mulberry(opts.seed ?? 99);
  const group = new THREE.Group();

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color("#060a1e") },
      uMid: { value: new THREE.Color("#141c44") },
      uHorizon: { value: new THREE.Color("#4a2e3c") },
      uGlow: { value: new THREE.Color("#c2683a") },
    },
    vertexShader: /* glsl */ `
      varying vec3 vPos;
      void main() { vPos = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith; uniform vec3 uMid; uniform vec3 uHorizon; uniform vec3 uGlow;
      varying vec3 vPos;
      void main() {
        float h = clamp(vPos.y, -0.2, 1.0);
        vec3 col = mix(uGlow, uHorizon, smoothstep(-0.2, 0.04, h));
        col = mix(col, uMid, smoothstep(0.02, 0.22, h));
        col = mix(col, uZenith, smoothstep(0.2, 0.7, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 20), skyMat);
  group.add(sky);

  const n = opts.stars ?? 260;
  const pos = new Float32Array(n * 3);
  const phase = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const az = rnd() * Math.PI * 2;
    const el = 0.05 + Math.pow(rnd(), 0.8) * 1.2;
    const r = radius * 0.92;
    pos[i * 3] = Math.cos(az) * Math.cos(el) * r;
    pos[i * 3 + 1] = Math.sin(el) * r;
    pos[i * 3 + 2] = Math.sin(az) * Math.cos(el) * r;
    phase[i] = rnd() * Math.PI * 2;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  starGeo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
  const starMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute float aPhase; uniform float uTime; varying float vTw;
      void main() {
        vTw = 0.55 + 0.45 * sin(uTime * 2.1 + aPhase * 3.0);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = (2.6 + 2.2 * vTw) * (900.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vTw;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = smoothstep(1.0, 0.15, d);
        gl_FragColor = vec4(vec3(1.5, 1.42, 1.1) * vTw * a, a);
      }
    `,
  });
  const stars = new THREE.Points(starGeo, starMat);
  group.add(stars);

  // Soft hazy moon
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 20, 14),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.95, 2.1) })
  );
  moon.position.set(-18, 26, -52);
  group.add(moon);

  return {
    group,
    twinkle: (t: number) => {
      starMat.uniforms.uTime.value = t;
    },
    dispose: () => {
      skyMat.dispose();
      sky.geometry.dispose();
      starGeo.dispose();
      starMat.dispose();
      (moon.material as THREE.Material).dispose();
      moon.geometry.dispose();
    },
  };
}
