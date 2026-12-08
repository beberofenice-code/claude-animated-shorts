// Inside the doorless house: a pitch-dark spiral-carved cement chamber whose only light is the pale,
// cold glow rising out of a stone well in the centre of the floor (HDR bloom). 100% PBR, ZERO outlines.
import * as THREE from "three";
import { createCanyonDirtPBR, mulberry32 } from "../../pbrTextures";
import { BuiltEnvironment } from "../GarageEnv";
import { createNamesWallPBR, createSpiralConcretePBR, createWellMirrorTexture } from "./barangayTextures";

export const WELL_POS = new THREE.Vector3(0, 0, -0.55);

export interface WellRoomOptions {
  /** Half-width of the square room (Part 5: bigger inside than it looks from outside). */
  half?: number;
  height?: number;
  /** Walls carved with thousands of forgotten names instead of plain spirals. */
  namesWall?: boolean;
  /** Well water becomes a swirling mirror showing San Isidro's sky + the copied residents. */
  mirror?: boolean;
  /** Floor built from loose stone slabs that can collapse into the well. */
  tiledFloor?: boolean;
}

export interface WellRoomParts {
  well: THREE.Group;
  tiles: Array<{ mesh: THREE.Mesh; base: THREE.Vector3; dist: number }>;
  mirrorUniforms?: { uAngle: { value: number }; uTwist: { value: number }; uGain: { value: number } };
  voidDisc?: THREE.Mesh;
}

const MIRROR_FRAG = `uniform sampler2D uMap; uniform float uAngle; uniform float uTwist; uniform float uGain;
  varying vec2 vUv;
  void main(){
    vec2 p = vUv - 0.5;
    float r = length(p);
    float a = atan(p.y, p.x) + uAngle + uTwist * (0.5 - r) * 2.0;
    vec2 q = vec2(cos(a), sin(a)) * r + 0.5;
    vec3 col = texture2D(uMap, q).rgb * uGain;
    float streak = pow(sin(a * 5.0 + r * 26.0) * 0.5 + 0.5, 8.0);
    col += vec3(0.55, 1.0, 0.95) * streak * smoothstep(0.18, 0.5, r) * 0.9;
    col = mix(col, vec3(1.3, 2.1, 2.0), smoothstep(0.42, 0.5, r));
    gl_FragColor = vec4(col, 1.0);
  }`;

export function buildWellRoomEnvironment(opts: WellRoomOptions = {}): BuiltEnvironment & { parts: WellRoomParts } {
  const group = new THREE.Group();
  group.name = "env_well_room";
  const disp: Array<{ dispose: () => void }> = [];
  const rand = mulberry32(1974);

  const wall = opts.namesWall ? createNamesWallPBR({ seed: 1974 }) : createSpiralConcretePBR({ seed: 91 });
  const dirt = createCanyonDirtPBR(4, 4);
  for (const s of [wall, dirt]) disp.push(s.map, s.roughnessMap, s.normalMap);
  const wallMat = new THREE.MeshStandardMaterial({
    map: wall.map,
    roughnessMap: wall.roughnessMap,
    normalMap: wall.normalMap,
    normalScale: new THREE.Vector2(1.3, 1.3),
    roughness: 0.92,
    color: "#8c9a98",
  });
  const floorMat = new THREE.MeshStandardMaterial({
    map: dirt.map,
    roughnessMap: dirt.roughnessMap,
    normalMap: dirt.normalMap,
    roughness: 0.95,
    color: "#7f8080",
  });

  const half = opts.half ?? 2.4;
  const H = opts.height ?? 3.0;
  if (opts.namesWall) {
    // Keep the carved letters' aspect ratio on the wider walls
    const rep = (half * 2) / H / 1.5;
    for (const t of [wall.map, wall.roughnessMap, wall.normalMap]) {
      t.wrapS = THREE.RepeatWrapping;
      t.repeat.set(rep, 1);
    }
  }
  const tiles: WellRoomParts["tiles"] = [];
  if (opts.tiledFloor) {
    const slab = createCanyonDirtPBR(1, 1);
    disp.push(slab.map, slab.roughnessMap, slab.normalMap);
    const slabMat = new THREE.MeshStandardMaterial({
      map: slab.map,
      roughnessMap: slab.roughnessMap,
      normalMap: slab.normalMap,
      roughness: 0.95,
      color: "#7f8080",
    });
    const tile = 0.6;
    const n = Math.ceil((half * 2) / tile);
    const geo = new THREE.BoxGeometry(tile * 0.975, 0.14, tile * 0.975);
    disp.push(geo);
    for (let ix = 0; ix < n; ix++) {
      for (let iz = 0; iz < n; iz++) {
        const x = -half + tile * (ix + 0.5);
        const z = -half + tile * (iz + 0.5);
        const m = new THREE.Mesh(geo, slabMat);
        m.position.set(x, -0.07 + (rand() - 0.5) * 0.008, z);
        m.rotation.y = (Math.floor(rand() * 4) * Math.PI) / 2;
        m.receiveShadow = true;
        group.add(m);
        tiles.push({ mesh: m, base: m.position.clone(), dist: Math.hypot(x - WELL_POS.x, z - WELL_POS.z) });
      }
    }
  } else {
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(half * 2, half * 2), floorMat);
    fl.rotation.x = -Math.PI / 2;
    fl.receiveShadow = true;
    group.add(fl);
  }
  const walls: Array<[number, number, number, number]> = [
    [0, H / 2, -half, 0],
    [-half, H / 2, 0, Math.PI / 2],
    [half, H / 2, 0, -Math.PI / 2],
    [0, H / 2, half, Math.PI],
  ];
  for (const [x, y, z, ry] of walls) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(half * 2, H), wallMat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.receiveShadow = true;
    group.add(m);
  }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(half * 2, half * 2), new THREE.MeshStandardMaterial({ color: "#151817", roughness: 1 }));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = H;
  group.add(ceil);

  // Stone well (twin of the one behind the barangay hall)
  const stoneMat = new THREE.MeshStandardMaterial({ color: "#7e7a70", roughness: 0.88, normalMap: wall.normalMap });
  const well = new THREE.Group();
  well.position.copy(WELL_POS);
  const ringR = 0.6;
  for (let layer = 0; layer < 4; layer++) {
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (layer % 2) * (Math.PI / n);
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.2), stoneMat);
      s.position.set(Math.cos(a) * ringR, 0.09 + layer * 0.19, Math.sin(a) * ringR);
      s.rotation.y = -a + Math.PI / 2;
      s.rotation.z = (rand() - 0.5) * 0.06;
      s.castShadow = true;
      s.receiveShadow = true;
      well.add(s);
    }
  }
  // Glowing pale water surface + light shaft rising out of the well
  const glowDisc: THREE.Mesh<THREE.BufferGeometry, THREE.Material> = new THREE.Mesh(
    new THREE.CircleGeometry(ringR - 0.08, 32),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 3.4, 3.3) })
  );
  let mirrorUniforms: WellRoomParts["mirrorUniforms"];
  let voidDisc: THREE.Mesh | undefined;
  if (opts.mirror) {
    const mirrorTex = createWellMirrorTexture();
    disp.push(mirrorTex);
    mirrorUniforms = { uAngle: { value: 0 }, uTwist: { value: 1.2 }, uGain: { value: 1.6 } };
    const mirrorMat = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: mirrorTex }, ...mirrorUniforms },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: MIRROR_FRAG,
    });
    glowDisc.material = mirrorMat;
    // The bottomless swirl revealed when the floor gives way
    voidDisc = new THREE.Mesh(new THREE.CircleGeometry(4.5, 64), mirrorMat);
    voidDisc.rotation.x = -Math.PI / 2;
    voidDisc.position.set(WELL_POS.x, -5.5, WELL_POS.z);
    voidDisc.visible = false;
    group.add(voidDisc);
  }
  glowDisc.rotation.x = -Math.PI / 2;
  glowDisc.position.y = 0.58;
  well.add(glowDisc);
  const shaftMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color("#9fe6e0") } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 uColor; varying vec2 vUv;
      void main(){ float a = pow(1.0 - vUv.y, 2.2) * 0.32; gl_FragColor = vec4(uColor * a, a); }`,
  });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.5, 2.4, 32, 1, true), shaftMat);
  shaft.position.y = 1.78;
  well.add(shaft);
  const wellLight = new THREE.PointLight("#a8f0ea", 16, 8, 1.5);
  wellLight.position.y = 1.0;
  well.add(wellLight);
  group.add(well);

  // Shadow-casting cold key straight above the well so the crowd throws long radial shadows
  const keyLightPos = new THREE.Vector3(0.0, 5.5, -0.4);
  const key = new THREE.SpotLight("#bdf2ec", 30, 12, 0.9, 0.6, 1.3);
  key.position.set(WELL_POS.x, 0.7, WELL_POS.z);
  key.target.position.set(WELL_POS.x, 3, WELL_POS.z);
  group.add(key, key.target);
  const shadowKey = new THREE.DirectionalLight("#9fd8d2", 0.9);
  shadowKey.position.set(-0.6, 6, -2.5);
  shadowKey.target.position.set(0, 0, 0.5);
  shadowKey.castShadow = true;
  shadowKey.shadow.mapSize.set(2048, 2048);
  shadowKey.shadow.camera.left = -4;
  shadowKey.shadow.camera.right = 4;
  shadowKey.shadow.camera.top = 4;
  shadowKey.shadow.camera.bottom = -4;
  shadowKey.shadow.camera.near = 0.5;
  shadowKey.shadow.camera.far = 14;
  shadowKey.shadow.bias = -0.0005;
  shadowKey.shadow.normalBias = 0.02;
  shadowKey.shadow.radius = 3;
  group.add(shadowKey, shadowKey.target);
  group.add(new THREE.HemisphereLight("#3a5a5a", "#0c0f0f", 0.55));
  // Faint daylight sliver from the half-open window behind the camera
  const sliver = new THREE.SpotLight("#e8d2a8", 6, 7, 0.35, 0.8, 1.5);
  sliver.position.set(1.0, 2.4, 2.3);
  sliver.target.position.set(0.2, 0.8, -0.2);
  group.add(sliver, sliver.target);

  return {
    group,
    keyLightPos: shadowKey.position.clone(),
    dispose: () => disp.forEach((d) => d.dispose()),
    parts: { well, tiles, mirrorUniforms, voidDisc },
  };
}
