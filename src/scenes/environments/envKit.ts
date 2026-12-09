// Shared 3D set-dressing kit for the provincial-horror environments (ZERO environment outlines, 100% PBR).
// - Tropical vegetation (mango canopy trees, coconut palms, banana plants)
// - Soft glow sprites (moon halo, bulb halos) that feed the selective HDR bloom
// - Practical flashlight: shadow-casting SpotLight + additive volumetric dust cone
// - Drifting cold-mist puffs (frame-deterministic, never random per render)
import * as THREE from "three";

export type Disposable = { dispose: () => void };

export function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Radial soft gradient texture (white core -> transparent) for glow halos & mist. */
export function makeRadialTexture(inner = "rgba(255,255,255,1)", outer = "rgba(255,255,255,0)", size = 128): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.35, inner.replace(/[\d.]+\)$/, "0.45)"));
  grad.addColorStop(1, outer);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Billboard glow halo sprite (additive). HDR color > 1 makes it bloom. */
export function makeGlowSprite(color: string, intensity: number, scale: number, tex: THREE.Texture): THREE.Sprite {
  const mat = new THREE.SpriteMaterial({
    map: tex,
    color: new THREE.Color(color).multiplyScalar(intensity),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(scale, scale, 1);
  return sp;
}

function leafMaterial(hex: string, rough = 0.78): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: 0.0, flatShading: true });
}

/** Big round mango-style canopy tree built from jittered icosahedron foliage clusters. */
export function buildCanopyTree(seed: number, height = 5.2, spread = 2.4, leafHex = "#2f5a24", trunkHex = "#4a3626"): THREE.Group {
  const rand = mulberry(seed);
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: trunkHex, roughness: 0.92 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, height * 0.55, 10), trunkMat);
  trunk.position.y = height * 0.275;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);
  // Two main limbs
  for (const s of [-1, 1]) {
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.13, height * 0.35, 8), trunkMat);
    limb.position.set(s * 0.32, height * 0.62, 0);
    limb.rotation.z = -s * 0.55;
    limb.castShadow = true;
    g.add(limb);
  }
  const shades = [leafHex, new THREE.Color(leafHex).offsetHSL(0.02, 0.05, 0.06).getStyle(), new THREE.Color(leafHex).offsetHSL(-0.01, 0, -0.05).getStyle()];
  const mats = shades.map((c) => leafMaterial(c));
  for (let i = 0; i < 22; i++) {
    const r = 0.55 + rand() * 0.75;
    const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mats[i % mats.length]);
    const a = rand() * Math.PI * 2;
    const d = rand() * spread * 0.75;
    blob.position.set(Math.cos(a) * d, height * 0.72 + rand() * height * 0.32, Math.sin(a) * d * 0.8);
    blob.scale.set(1, 0.72 + rand() * 0.2, 1);
    blob.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    blob.castShadow = true;
    blob.receiveShadow = true;
    g.add(blob);
  }
  return g;
}

/** Coconut palm: curved segmented trunk + drooping frond blades + coconut cluster. */
export function buildCoconutPalm(seed: number, height = 7.5, lean = 0.35): THREE.Group {
  const rand = mulberry(seed);
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: "#6b5a46", roughness: 0.9 });
  const segs = 9;
  let x = 0;
  let y = 0;
  for (let i = 0; i < segs; i++) {
    const segH = height / segs;
    const ang = lean * (i / segs) ** 1.6;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.13 - i * 0.004, 0.15 - i * 0.004, segH * 1.04, 9), trunkMat);
    seg.position.set(x + Math.sin(ang) * segH * 0.5, y + Math.cos(ang) * segH * 0.5, 0);
    seg.rotation.z = -ang;
    seg.castShadow = true;
    g.add(seg);
    x += Math.sin(ang) * segH;
    y += Math.cos(ang) * segH;
  }
  const crown = new THREE.Group();
  crown.position.set(x, y, 0);
  const frondMat = new THREE.MeshStandardMaterial({ color: "#3d6a2a", roughness: 0.75, side: THREE.DoubleSide });
  const frondGeo = new THREE.PlaneGeometry(0.5, 2.6, 1, 6);
  // Bend fronds downward along their length
  const pos = frondGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const py = pos.getY(i) + 1.3; // 0..2.6
    const t = py / 2.6;
    pos.setZ(i, -t * t * 1.1);
    pos.setX(i, pos.getX(i) * (1 - t * 0.85));
  }
  frondGeo.computeVertexNormals();
  frondGeo.translate(0, 1.3, 0);
  for (let i = 0; i < 11; i++) {
    const f = new THREE.Mesh(frondGeo, frondMat);
    f.rotation.order = "YXZ";
    f.rotation.y = (i / 11) * Math.PI * 2 + rand() * 0.3;
    f.rotation.x = -0.6 - rand() * 0.5;
    f.castShadow = true;
    crown.add(f);
  }
  const nutMat = new THREE.MeshStandardMaterial({ color: "#5d6b2a", roughness: 0.6 });
  for (let i = 0; i < 5; i++) {
    const nut = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), nutMat);
    const a = (i / 5) * Math.PI * 2;
    nut.position.set(Math.cos(a) * 0.16, -0.18, Math.sin(a) * 0.16);
    crown.add(nut);
  }
  g.add(crown);
  return g;
}

/** Banana plant: short pseudo-stem + broad arching paddle leaves. */
export function buildBananaPlant(seed: number, height = 2.4): THREE.Group {
  const rand = mulberry(seed);
  const g = new THREE.Group();
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.14, height * 0.6, 8),
    new THREE.MeshStandardMaterial({ color: "#6f7d3a", roughness: 0.8 })
  );
  stem.position.y = height * 0.3;
  stem.castShadow = true;
  g.add(stem);
  const leafMat = new THREE.MeshStandardMaterial({ color: "#4e7d2c", roughness: 0.62, side: THREE.DoubleSide });
  const leafGeo = new THREE.PlaneGeometry(0.55, 1.6, 1, 5);
  const pos = leafGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) + 0.8) / 1.6;
    pos.setZ(i, -t * t * 0.6);
  }
  leafGeo.computeVertexNormals();
  leafGeo.translate(0, 0.8, 0);
  for (let i = 0; i < 7; i++) {
    const l = new THREE.Mesh(leafGeo, leafMat);
    l.position.y = height * 0.55;
    l.rotation.order = "YXZ";
    l.rotation.y = (i / 7) * Math.PI * 2 + rand() * 0.4;
    l.rotation.x = -0.35 - rand() * 0.5;
    l.castShadow = true;
    g.add(l);
  }
  return g;
}

/** Practical handheld flashlight: shadow-casting SpotLight + additive volumetric dust cone. */
export interface Flashlight {
  group: THREE.Group;
  spot: THREE.SpotLight;
  beam: THREE.Mesh;
  /** Aim from a world position toward a world target; length sets visible cone length. */
  aim: (from: THREE.Vector3, to: THREE.Vector3, intensity?: number, flicker?: number, beamScale?: number) => void;
  dispose: () => void;
}

export function createFlashlight(color = "#fff1d6", angleDeg = 17, beamOpacity = 0.16): Flashlight {
  const group = new THREE.Group();
  group.name = "practical_flashlight";
  const spot = new THREE.SpotLight(color, 60, 16, THREE.MathUtils.degToRad(angleDeg), 0.42, 1.6);
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.camera.near = 0.1;
  spot.shadow.camera.far = 16;
  spot.shadow.bias = -0.0006;
  spot.shadow.normalBias = 0.02;
  group.add(spot);
  group.add(spot.target);

  const beamLen = 1;
  const geo = new THREE.ConeGeometry(Math.tan(THREE.MathUtils.degToRad(angleDeg)) * beamLen, beamLen, 28, 1, true);
  // Apex at origin, cone opening along -Y -> rotate so it opens along +Z
  geo.translate(0, -beamLen / 2, 0);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: beamOpacity * 3.0 },
    },
    vertexShader: /* glsl */ `
      varying float vAlong;
      varying vec3 vN;
      varying vec3 vView;
      void main() {
        vAlong = clamp(position.z, 0.0, 1.0);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vView = normalize(-mv.xyz);
        vN = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vAlong;
      varying vec3 vN;
      varying vec3 vView;
      void main() {
        float facing = pow(abs(dot(normalize(vN), normalize(vView))), 1.6);
        float fall = smoothstep(0.0, 0.06, vAlong) * pow(1.0 - vAlong, 1.35);
        float a = facing * fall * uOpacity;
        gl_FragColor = vec4(uColor * a, a);
      }
    `,
  });
  const beam = new THREE.Mesh(geo, mat);
  beam.renderOrder = 6;
  beam.frustumCulled = false;
  group.add(beam);

  const tmp = new THREE.Vector3();
  const aim = (from: THREE.Vector3, to: THREE.Vector3, intensity = 60, flicker = 0, beamScale = 1) => {
    spot.position.copy(from);
    spot.target.position.copy(to);
    spot.target.updateMatrixWorld();
    spot.intensity = intensity * (1 - flicker);
    const len = Math.max(0.5, tmp.copy(to).sub(from).length() * 1.15);
    beam.position.copy(from);
    beam.lookAt(to);
    beam.scale.set(len, len, len);
    mat.uniforms.uOpacity.value = beamOpacity * 3.0 * beamScale * (1 - flicker * 0.8);
  };

  return {
    group,
    spot,
    beam,
    aim,
    dispose: () => {
      geo.dispose();
      mat.dispose();
      spot.dispose();
    },
  };
}

/** World-space hand position of a flashlight held in a two-hand grip by a CharacterRig2D card. */
export function flashlightHandPos(
  charPos: THREE.Vector3,
  heightM: number,
  camera: THREE.Camera,
  facing: -1 | 0 | 1,
  seated = false
): THREE.Vector3 {
  const camPos = new THREE.Vector3();
  camera.getWorldPosition(camPos);
  const toCam = new THREE.Vector3(camPos.x - charPos.x, 0, camPos.z - charPos.z).normalize();
  const right = new THREE.Vector3(toCam.z, 0, -toCam.x); // camera-right on the card plane
  const k = heightM / 1.78;
  const dir = facing === 0 ? 1 : facing;
  return charPos
    .clone()
    .add(new THREE.Vector3(0, (seated ? 0.32 : 0.86) * k, 0))
    .addScaledVector(right, 0.17 * k * dir)
    .addScaledVector(toCam, 0.06);
}

/** Frame-deterministic drifting cold mist puffs (e.g. seeping out of a basement door gap). */
export function createMistPuffs(count: number, seed: number, color = "#b9c8d8", opacity = 0.16) {
  const rand = mulberry(seed);
  const tex = makeRadialTexture("rgba(255,255,255,0.9)", "rgba(255,255,255,0)", 128);
  const group = new THREE.Group();
  const items: Array<{ sp: THREE.Sprite; phase: number; speed: number; drift: THREE.Vector3; base: number }> = [];
  for (let i = 0; i < count; i++) {
    const mat = new THREE.SpriteMaterial({
      map: tex,
      color,
      transparent: true,
      opacity,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    group.add(sp);
    items.push({
      sp,
      phase: rand(),
      speed: 0.08 + rand() * 0.08,
      drift: new THREE.Vector3((rand() - 0.5) * 1.4, 0.15 + rand() * 0.35, 0.6 + rand() * 1.1),
      base: 0.35 + rand() * 0.45,
    });
  }
  const update = (frame: number, fps: number) => {
    const t = frame / fps;
    for (const it of items) {
      const u = (it.phase + t * it.speed) % 1;
      it.sp.position.set(it.drift.x * u, 0.12 + it.drift.y * u, it.drift.z * u);
      const s = it.base + u * 0.9;
      it.sp.scale.set(s * 1.6, s, 1);
      (it.sp.material as THREE.SpriteMaterial).opacity = opacity * Math.sin(Math.PI * u);
    }
  };
  return {
    group,
    update,
    dispose: () => {
      tex.dispose();
      items.forEach((it) => (it.sp.material as THREE.Material).dispose());
    },
  };
}

/** Std shadow-casting directional key light helper. */
export function makeKeyLight(color: string, intensity: number, pos: THREE.Vector3, target: THREE.Vector3, extent = 6, far = 30) {
  const l = new THREE.DirectionalLight(color, intensity);
  l.position.copy(pos);
  l.target.position.copy(target);
  l.castShadow = true;
  l.shadow.mapSize.set(2048, 2048);
  l.shadow.camera.near = 0.5;
  l.shadow.camera.far = far;
  l.shadow.camera.left = -extent;
  l.shadow.camera.right = extent;
  l.shadow.camera.top = extent;
  l.shadow.camera.bottom = -extent;
  l.shadow.bias = -0.0004;
  l.shadow.normalBias = 0.025;
  l.shadow.radius = 2.6;
  return l;
}

/** Utility: mesh with shadows on. */
export function sm<T extends THREE.Object3D>(o: T, cast = true, receive = true): T {
  o.traverse((c) => {
    c.castShadow = cast;
    c.receiveShadow = receive;
  });
  return o;
}
