// The heart of the well, where the forest well and the barangay-hall well meet: a tall cylindrical stone
// shaft strangled by thick roots, a swirling pale water floor, and far above a round "mirror ceiling" — the
// well mouth behind the barangay hall, through which present-day San Isidro can be seen. A wet rope can
// drop from it. 100% PBR surfaces + practical/HDR lights, ZERO outlines.
import * as THREE from "three";
import { createWoodPlankPBR, mulberry32 } from "../../pbrTextures";
import { BuiltEnvironment } from "../GarageEnv";
import { createSpiralConcretePBR, createWellMirrorTexture } from "./barangayTextures";

export const SHAFT_R = 3.2;
export const SHAFT_TOP_Y = 9.5;
export const ROPE_X = 0.0;
export const ROPE_Z = 0.0;

export interface ShaftParts {
  setRope: (drop: number) => void;
  top: { uAngle: { value: number }; uGain: { value: number } };
  water: { uAngle: { value: number }; uGain: { value: number } };
  burst: THREE.PointLight;
  topLight: THREE.SpotLight;
}

const SWIRL_FRAG = `uniform sampler2D uMap; uniform float uAngle; uniform float uGain; uniform float uTwist; uniform vec3 uTint;
  varying vec2 vUv;
  void main(){
    vec2 p = vUv - 0.5;
    float r = length(p);
    float a = atan(p.y, p.x) + uAngle + uTwist * (0.5 - r) * 2.0;
    vec2 q = vec2(cos(a), sin(a)) * r + 0.5;
    vec3 col = texture2D(uMap, q).rgb * uTint * uGain;
    float streak = pow(sin(a * 5.0 + r * 26.0) * 0.5 + 0.5, 8.0);
    col += vec3(0.55, 1.0, 0.95) * streak * smoothstep(0.1, 0.5, r) * 0.7 * uGain;
    col = mix(col, vec3(1.2, 2.0, 1.9), smoothstep(0.44, 0.5, r));
    gl_FragColor = vec4(col, 1.0);
  }`;

export function buildWellShaftEnvironment(): BuiltEnvironment & { parts: ShaftParts } {
  const group = new THREE.Group();
  group.name = "env_well_shaft";
  const disp: Array<{ dispose: () => void }> = [];
  const rand = mulberry32(1018);

  const stone = createSpiralConcretePBR({ seed: 333 });
  const bark = createWoodPlankPBR("#5a3e28", "#2e1e12", 1, 4);
  for (const s of [stone, bark]) disp.push(s.map, s.roughnessMap, s.normalMap);
  for (const t of [stone.map, stone.roughnessMap, stone.normalMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(4, 3);
  }
  const wallMat = new THREE.MeshStandardMaterial({
    map: stone.map,
    roughnessMap: stone.roughnessMap,
    normalMap: stone.normalMap,
    normalScale: new THREE.Vector2(1.4, 1.4),
    color: "#7d8a86",
    roughness: 0.92,
    side: THREE.BackSide,
  });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(SHAFT_R, SHAFT_R, SHAFT_TOP_Y + 1, 48, 1, true), wallMat);
  shaft.position.y = (SHAFT_TOP_Y - 1) / 2;
  shaft.receiveShadow = true;
  group.add(shaft);

  // Thick roots clawing down the walls
  const rootMat = new THREE.MeshStandardMaterial({
    map: bark.map,
    roughnessMap: bark.roughnessMap,
    normalMap: bark.normalMap,
    color: "#a08060",
    roughness: 0.9,
  });
  for (let i = 0; i < 26; i++) {
    const a0 = rand() * Math.PI * 2;
    const y0 = 1.0 + rand() * (SHAFT_TOP_Y - 1.5);
    const pts: THREE.Vector3[] = [];
    const len = 3 + rand() * 4;
    for (let k = 0; k <= 6; k++) {
      const t = k / 6;
      const a = a0 + (rand() - 0.5) * 0.25 + t * (rand() - 0.5) * 0.9;
      const inset = SHAFT_R - 0.08 - Math.sin(t * Math.PI) * (0.15 + rand() * 0.35);
      pts.push(new THREE.Vector3(Math.cos(a) * inset, y0 - t * len, Math.sin(a) * inset));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const r = 0.05 + rand() * 0.11;
    const geo = new THREE.TubeGeometry(curve, 24, r, 7, false);
    disp.push(geo);
    const root = new THREE.Mesh(geo, rootMat);
    root.castShadow = true;
    root.receiveShadow = true;
    group.add(root);
  }

  // Swirling water floor + mirror ceiling (the well mouth behind the barangay hall)
  const mirrorTex = createWellMirrorTexture();
  disp.push(mirrorTex);
  const top = { uAngle: { value: 0 }, uGain: { value: 1.5 } };
  const topMat = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: mirrorTex }, uTwist: { value: 0.6 }, uTint: { value: new THREE.Color(1, 1, 1) }, ...top },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: SWIRL_FRAG,
    side: THREE.DoubleSide,
  });
  const topDisc = new THREE.Mesh(new THREE.CircleGeometry(SHAFT_R, 64), topMat);
  topDisc.rotation.x = Math.PI / 2;
  topDisc.position.y = SHAFT_TOP_Y;
  group.add(topDisc);
  const water = { uAngle: { value: 0 }, uGain: { value: 0.9 } };
  const waterMat = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: mirrorTex }, uTwist: { value: 3.0 }, uTint: { value: new THREE.Color(0.35, 0.6, 0.62) }, ...water },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: SWIRL_FRAG,
  });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(SHAFT_R, 64), waterMat);
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);
  disp.push(topMat, waterMat);

  // Rope: wet twisted hemp hanging from the mouth
  const ropeMat = new THREE.MeshStandardMaterial({ color: "#8a7350", roughness: 0.75, normalMap: bark.normalMap });
  const ropeGeo = new THREE.CylinderGeometry(0.045, 0.045, 1, 10);
  ropeGeo.translate(0, -0.5, 0);
  disp.push(ropeGeo);
  const rope = new THREE.Mesh(ropeGeo, ropeMat);
  rope.position.set(ROPE_X, SHAFT_TOP_Y, ROPE_Z);
  rope.castShadow = true;
  group.add(rope);
  const setRope = (drop: number) => {
    const d = Math.max(0, Math.min(1, drop));
    rope.visible = d > 0.001;
    rope.scale.y = Math.max(0.001, d * SHAFT_TOP_Y);
  };
  setRope(0);

  // Lights: cold shaft of light from the mouth, pale glow from the water, burst light for the names
  const keyLightPos = new THREE.Vector3(0.6, SHAFT_TOP_Y - 0.3, 0.4);
  const topLight = new THREE.SpotLight("#c8f4ee", 60, SHAFT_TOP_Y + 3, 0.62, 0.55, 1.0);
  topLight.position.copy(keyLightPos);
  topLight.target.position.set(0, 0, 0);
  topLight.castShadow = true;
  topLight.shadow.mapSize.set(2048, 2048);
  topLight.shadow.bias = -0.0005;
  topLight.shadow.normalBias = 0.02;
  topLight.shadow.camera.near = 0.5;
  topLight.shadow.camera.far = SHAFT_TOP_Y + 2;
  group.add(topLight, topLight.target);
  const waterGlow = new THREE.PointLight("#8fe6dc", 10, 7, 1.4);
  waterGlow.position.set(0, 0.6, 0);
  group.add(waterGlow);
  const burst = new THREE.PointLight("#ff8a7a", 0, 10, 1.2);
  burst.position.set(0, 3, 0.6);
  group.add(burst);
  group.add(new THREE.HemisphereLight("#4a6a6a", "#101414", 0.9));

  return {
    group,
    keyLightPos,
    dispose: () => disp.forEach((d) => d.dispose()),
    parts: { setRope, top, water, burst, topLight },
  };
}
