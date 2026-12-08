// Detailed 3D jeepney interior (ZERO environment outlines): long padded benches, chrome handrail, strings of
// warm bulbs, driver cab with dashboard glow, open rear estribo. Before lift-off the jeep sits on a fog-soaked
// street; after lift-off the street is swapped for a night sky + instanced Manila rooftops gliding below.
import * as THREE from "three";
import { BuiltEnvironment } from "./GarageEnv";
import { buildJeepney } from "./JeepneyModel";
import { buildNightSky, buildRooftopField } from "./ManilaRooftops";

/** World Y of the bench seat top so seated characters perch cleanly. */
export const JEEP_BENCH_SEAT_Y = 0.52;

export interface InteriorTickState {
  /** Seconds (drives bulb sway, star twinkle, rooftop scroll). */
  t: number;
  /** false = parked on the street, true = floating over rooftops. */
  flying: boolean;
  /** 0..1 how far the rooftops have dropped away since lift-off. */
  lift: number;
}

export interface JeepneyInteriorBundle extends BuiltEnvironment {
  tick: (state: InteriorTickState) => void;
}

export function buildJeepneyInteriorEnvironment(): JeepneyInteriorBundle {
  const group = new THREE.Group();
  group.name = "env_jeepney_interior";
  const disposables: Array<{ dispose: () => void }> = [];

  // 1. The jeepney body itself (benches, pillars, roof, handrail, windshield, neon sign)
  const jeep = buildJeepney({ signText: "PAGBALIK", neonHex: "#ff4fa0" });
  disposables.push(jeep);
  group.add(jeep.group);

  // Ribbed metal ceiling panel (PBR normal via simple stripes) + fluorescent tube
  const ceilMat = new THREE.MeshStandardMaterial({ color: "#9aa0a8", metalness: 0.7, roughness: 0.42 });
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(1.84, 3.6), ceilMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, 2.04, 0.7);
  group.add(ceil);
  for (let i = 0; i < 9; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.02, 0.03), ceilMat);
    rib.position.set(0, 2.03, -0.9 + i * 0.42);
    group.add(rib);
  }
  const tubeMat = new THREE.MeshStandardMaterial({ color: "#eef6ff", emissive: "#bfe0ff", emissiveIntensity: 2.4 });
  const tube = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 1.6), tubeMat);
  tube.position.set(0.3, 2.0, 0.2);
  group.add(tube);
  const tubeLight = new THREE.PointLight("#cfe6ff", 6, 4.5, 1.6);
  tubeLight.position.set(0.3, 1.9, 0.2);
  group.add(tubeLight);

  // Strings of warm/colored bulbs along both roof edges (bokeh dots + bloom)
  const bulbGeo = new THREE.SphereGeometry(0.028, 10, 8);
  const bulbColors = ["#ffb347", "#ff6a6a", "#ffe27a", "#7ad0ff", "#ff8ad2"];
  const bulbMats = bulbColors.map((c) => {
    const m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 3.4 });
    disposables.push(m);
    return m;
  });
  const bulbs: THREE.Mesh[] = [];
  for (const sx of [-0.86, 0.86]) {
    for (let i = 0; i < 12; i++) {
      const b = new THREE.Mesh(bulbGeo, bulbMats[(i + (sx > 0 ? 2 : 0)) % bulbMats.length]);
      b.position.set(sx, 1.88, -0.85 + i * 0.3);
      group.add(b);
      bulbs.push(b);
    }
  }
  const warmA = new THREE.PointLight("#ffb257", 7, 4.5, 1.7);
  warmA.position.set(-0.6, 1.8, 1.3);
  group.add(warmA);
  const warmB = new THREE.PointLight("#ffa04a", 6, 4.5, 1.7);
  warmB.position.set(0.6, 1.8, -0.2);
  group.add(warmB);

  // Driver cab: seat, steering wheel, dashboard glow, hanging rosary beads
  const cab = new THREE.Group();
  const seatMat = new THREE.MeshStandardMaterial({ color: "#5a2a2a", roughness: 0.7 });
  const dSeat = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 0.5), seatMat);
  dSeat.position.set(-0.55, 0.78, -0.85);
  dSeat.castShadow = true;
  cab.add(dSeat);
  const dBack = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.12), seatMat);
  dBack.position.set(-0.55, 1.3, -0.65);
  cab.add(dBack);
  const wheel = new THREE.Mesh(
    new THREE.TorusGeometry(0.19, 0.025, 10, 28),
    new THREE.MeshStandardMaterial({ color: "#1a1a1e", roughness: 0.5 })
  );
  wheel.position.set(-0.55, 1.22, -1.15);
  wheel.rotation.x = -0.5;
  cab.add(wheel);
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.3, 0.4), new THREE.MeshStandardMaterial({ color: "#2a2d33", roughness: 0.6 }));
  dash.position.set(0, 1.15, -1.3);
  cab.add(dash);
  const dashGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.1),
    new THREE.MeshStandardMaterial({ color: "#8fe0ff", emissive: "#4fc0ff", emissiveIntensity: 3.0 })
  );
  dashGlow.position.set(-0.55, 1.32, -1.1);
  dashGlow.rotation.x = -0.6;
  cab.add(dashGlow);
  const dashLight = new THREE.PointLight("#5fc8ff", 3.5, 3.2, 1.8);
  dashLight.position.set(-0.4, 1.4, -1.0);
  cab.add(dashLight);
  const beadMat = new THREE.MeshStandardMaterial({ color: "#d9c48a", roughness: 0.4, metalness: 0.3 });
  for (let i = 0; i < 9; i++) {
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), beadMat);
    bead.position.set(0.1 + Math.sin(i * 0.7) * 0.03, 1.95 - i * 0.03, -1.05);
    cab.add(bead);
  }
  group.add(cab);

  // Coin tray + a few coins on the dashboard shelf (kalansing ng barya)
  const coinMat = new THREE.MeshStandardMaterial({ color: "#d8c27a", metalness: 0.9, roughness: 0.25 });
  for (let i = 0; i < 7; i++) {
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.004, 12), coinMat);
    coin.position.set(0.35 + (i % 4) * 0.045, 1.305, -1.22 + Math.floor(i / 4) * 0.05);
    coin.rotation.y = i;
    group.add(coin);
  }

  // 2. Parked state: fog-soaked street outside (wet asphalt, lamp posts, hazy buildings)
  const street = new THREE.Group();
  const asphalt = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshStandardMaterial({ color: "#1c1d22", roughness: 0.32, metalness: 0.15 })
  );
  asphalt.rotation.x = -Math.PI / 2;
  asphalt.position.y = -0.01;
  asphalt.receiveShadow = true;
  street.add(asphalt);
  const lampMetal = new THREE.MeshStandardMaterial({ color: "#2a2d33", metalness: 0.7, roughness: 0.5 });
  const lampHeadMat = new THREE.MeshStandardMaterial({ color: "#fff2cc", emissive: "#ffb44a", emissiveIntensity: 4.2 });
  for (const [lx, lz] of [
    [-3.4, 3.0],
    [3.6, -2.5],
    [-4.0, -6.5],
    [4.2, 5.5],
  ]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 10), lampMetal);
    post.position.set(lx, 2.1, lz);
    street.add(post);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.18), lampHeadMat);
    head.position.set(lx, 4.1, lz);
    street.add(head);
    const pl = new THREE.PointLight("#ffa848", 20, 12, 1.5);
    pl.position.set(lx, 3.9, lz);
    street.add(pl);
  }
  const bldgMat = new THREE.MeshStandardMaterial({ color: "#2b2a33", roughness: 0.9 });
  for (const [bx, bz, bw, bh] of [
    [-7, -4, 5, 7],
    [7.5, 1, 6, 9],
    [-6.5, 7, 4, 5],
    [8, -8, 5, 6],
  ]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw), bldgMat);
    b.position.set(bx, bh * 0.5, bz);
    street.add(b);
  }
  const streetHemi = new THREE.HemisphereLight("#5a4234", "#101014", 0.6);
  street.add(streetHemi);
  group.add(street);

  // 3. Flying state: night sky + Manila rooftops gliding far below the open windows
  const skyGroup = new THREE.Group();
  const sky = buildNightSky({ radius: 80, stars: 320, seed: 5 });
  disposables.push(sky);
  skyGroup.add(sky.group);
  const roofs = buildRooftopField({ seed: 21, count: 420, halfWidth: 36, depth: 96, baseY: -9 });
  disposables.push(roofs);
  skyGroup.add(roofs.group);
  // Firefly-like drifting sparks just outside the windows (alitaptap sumasabay sa hangin)
  const fireflyCount = 70;
  const fPos = new Float32Array(fireflyCount * 3);
  const fSeed = new Float32Array(fireflyCount);
  for (let i = 0; i < fireflyCount; i++) {
    fSeed[i] = i * 0.37;
    fPos[i * 3] = (i % 2 === 0 ? -1 : 1) * (1.3 + (i % 7) * 0.35);
    fPos[i * 3 + 1] = 0.6 + ((i * 13) % 11) * 0.14;
    fPos[i * 3 + 2] = -2 + ((i * 29) % 23) * 0.25;
  }
  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute("position", new THREE.BufferAttribute(fPos, 3));
  fGeo.setAttribute("aSeed", new THREE.BufferAttribute(fSeed, 1));
  const fMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute float aSeed; uniform float uTime; varying float vA;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 1.3 + aSeed * 7.0) * 0.25;
        p.y += cos(uTime * 1.7 + aSeed * 5.0) * 0.18;
        p.z += mod(uTime * 1.6 + aSeed * 3.0, 6.0) - 3.0;
        vA = 0.45 + 0.55 * sin(uTime * 4.0 + aSeed * 11.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = (14.0 + 10.0 * vA) * (1.0 / max(-mv.z, 0.5));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = smoothstep(1.0, 0.1, d) * vA;
        gl_FragColor = vec4(vec3(2.2, 1.9, 0.9) * a, a);
      }`,
  });
  disposables.push(fGeo, fMat);
  const fireflies = new THREE.Points(fGeo, fMat);
  skyGroup.add(fireflies);
  skyGroup.visible = false;
  group.add(skyGroup);

  // 4. Lighting: cool moonlight key through the open side windows (3D character shadows on the floor + benches)
  const keyLightPos = new THREE.Vector3(-4.2, 3.6, 1.2);
  const moonKey = new THREE.DirectionalLight("#9fc4ff", 2.2);
  moonKey.position.copy(keyLightPos);
  moonKey.target.position.set(0.3, 0.4, 0.9);
  moonKey.castShadow = true;
  moonKey.shadow.mapSize.set(2048, 2048);
  moonKey.shadow.camera.near = 0.5;
  moonKey.shadow.camera.far = 14;
  moonKey.shadow.camera.left = -3.5;
  moonKey.shadow.camera.right = 3.5;
  moonKey.shadow.camera.top = 3.5;
  moonKey.shadow.camera.bottom = -3.5;
  moonKey.shadow.bias = -0.0004;
  moonKey.shadow.normalBias = 0.02;
  moonKey.shadow.radius = 2.4;
  group.add(moonKey);
  group.add(moonKey.target);
  const hemi = new THREE.HemisphereLight("#3c5a9a", "#1a1410", 1.1);
  group.add(hemi);

  const tick = (state: InteriorTickState) => {
    street.visible = !state.flying;
    skyGroup.visible = state.flying;
    sky.twinkle(state.t);
    fMat.uniforms.uTime.value = state.t;
    roofs.scroll(state.t * 5.5);
    roofs.group.position.y = -2.5 - state.lift * 6.5;
    for (let i = 0; i < bulbs.length; i++) {
      bulbs[i].position.y = 1.88 + Math.sin(state.t * 2.2 + i * 0.6) * 0.012;
    }
    jeep.signMat.color.setScalar(2.2 + Math.sin(state.t * 13.0) * 0.35);
  };
  tick({ t: 0, flying: false, lift: 0 });

  return { group, keyLightPos, tick, dispose: () => disposables.forEach((d) => d.dispose()) };
}
