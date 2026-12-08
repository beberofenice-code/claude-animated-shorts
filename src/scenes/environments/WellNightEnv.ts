// Detailed 3D Moonlit Barangay Well at Night (ZERO environment outlines, 100% PBR + cold moon key light).
// Features: old stone well with wooden roof & bucket, packed-earth ground, bamboo fence, coconut palms,
// distant Spanish-era church + nipa houses, HDR full moon (bloom), ground mist and deep night fog.
import * as THREE from "three";
import { createCanyonDirtPBR, createCinderBlockPBR, createWoodPlankPBR } from "../pbrTextures";
import { BuiltEnvironment } from "./GarageEnv";
import { buildChurchSilhouette, buildMoon, buildNightSkyDome, buildPalmTree, buildVillageHouse, makeCanvasTexture } from "./common";

export const WELL_POS: [number, number, number] = [0.25, 0, -2.4];

/** Old stone well: stacked-stone drum, dark mouth, two posts, pitched wooden roof, rope + bucket. */
export function buildStoneWell(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const stone = createCinderBlockPBR("#6b665c", 3, 1);
  const stoneMat = new THREE.MeshStandardMaterial({
    map: stone.map,
    roughnessMap: stone.roughnessMap,
    normalMap: stone.normalMap,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughness: 0.92,
    color: "#9a948a",
  });
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.84, 0.95, 28, 1, true), stoneMat);
  drum.position.y = 0.475;
  drum.castShadow = true;
  drum.receiveShadow = true;
  g.add(drum);
  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.085, 10, 32), stoneMat);
  rimRing.rotation.x = Math.PI / 2;
  rimRing.position.y = 0.95;
  rimRing.castShadow = true;
  g.add(rimRing);
  const mouth = new THREE.Mesh(
    new THREE.CircleGeometry(0.72, 28),
    new THREE.MeshStandardMaterial({ color: "#020305", roughness: 1 })
  );
  mouth.rotation.x = -Math.PI / 2;
  mouth.position.y = 0.9;
  g.add(mouth);

  const wood = createWoodPlankPBR("#4f3a28", "#2a1a10", 2, 2);
  const woodMat = new THREE.MeshStandardMaterial({
    map: wood.map,
    roughnessMap: wood.roughnessMap,
    normalMap: wood.normalMap,
    roughness: 0.8,
  });
  for (const px of [-0.72, 0.72]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.75, 0.12), woodMat);
    post.position.set(px, 0.95 + 0.875, 0);
    post.castShadow = true;
    g.add(post);
  }
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 10), woodMat);
  beam.rotation.z = Math.PI / 2;
  beam.position.y = 2.2;
  g.add(beam);
  const roofMat = new THREE.MeshStandardMaterial({ color: "#3d3a36", roughness: 0.65, metalness: 0.3 });
  for (const s of [-1, 1]) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.04, 1.6), roofMat);
    roof.position.set(s * 0.42, 2.92 - 0.22, 0);
    roof.rotation.z = -s * 0.62;
    roof.castShadow = true;
    g.add(roof);
  }
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.64), woodMat);
  ridge.position.y = 2.98;
  g.add(ridge);
  const rope = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.95, 6),
    new THREE.MeshStandardMaterial({ color: "#8c7a58", roughness: 0.95 })
  );
  rope.position.set(0.05, 1.72, 0.1);
  g.add(rope);
  const bucket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.11, 0.22, 14),
    new THREE.MeshStandardMaterial({ color: "#4e5058", roughness: 0.5, metalness: 0.7 })
  );
  bucket.position.set(0.05, 1.14, 0.1);
  bucket.castShadow = true;
  g.add(bucket);
  g.scale.setScalar(scale);
  return g;
}

function buildGroundMist(): THREE.Group {
  const g = new THREE.Group();
  const tex = makeCanvasTexture(256, 128, (ctx) => {
    ctx.clearRect(0, 0, 256, 128);
    for (let i = 0; i < 9; i++) {
      const gr = ctx.createRadialGradient(28 + i * 26, 64, 4, 28 + i * 26, 64, 46);
      gr.addColorStop(0, "rgba(150,175,215,0.22)");
      gr.addColorStop(1, "rgba(150,175,215,0)");
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, 256, 128);
    }
  });
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  for (const [x, z, w] of [
    [-1.5, -3.5, 7],
    [2.5, -5.5, 8],
    [0, -8, 11],
  ]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.22), mat);
    m.position.set(x, 0.32, z);
    g.add(m);
  }
  return g;
}

export function buildWellNightEnvironment(): BuiltEnvironment {
  const group = new THREE.Group();
  group.name = "env_well_night";
  const disposables: Array<{ dispose: () => void }> = [];

  group.add(buildNightSkyDome(70));
  group.add(buildMoon(2.0, [7, 15, -42]));

  const dirt = createCanyonDirtPBR(10, 10);
  disposables.push(dirt.map, dirt.roughnessMap, dirt.normalMap);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 90),
    new THREE.MeshStandardMaterial({
      map: dirt.map,
      roughnessMap: dirt.roughnessMap,
      normalMap: dirt.normalMap,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughness: 0.94,
      color: "#5e6670",
    })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Patches of coarse grass (dark flattened spheres) scattered around
  const grassMat = new THREE.MeshStandardMaterial({ color: "#2c3b2a", roughness: 0.95 });
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4;
    const r = 2.2 + (i % 7) * 0.9;
    const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.22 + (i % 3) * 0.08, 8, 6), grassMat);
    tuft.scale.set(1.6, 0.35, 1.2);
    tuft.position.set(Math.cos(a) * r, 0.02, -2.4 + Math.sin(a) * r * 0.8 - 1.0);
    tuft.receiveShadow = true;
    group.add(tuft);
  }

  const well = buildStoneWell();
  well.position.set(...WELL_POS);
  well.rotation.y = 0.3;
  group.add(well);

  // Bamboo fence running behind the well
  const bambooMat = new THREE.MeshStandardMaterial({ color: "#8a7a4e", roughness: 0.85 });
  for (let i = 0; i < 14; i++) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.2, 8), bambooMat);
    post.position.set(-5.2 + i * 0.8, 0.6, -5.2 + i * 0.08);
    post.castShadow = true;
    group.add(post);
  }
  for (const y of [0.45, 0.95]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 11, 8), bambooMat);
    rail.rotation.z = Math.PI / 2;
    rail.rotation.y = -0.1;
    rail.position.set(0, y, -4.75);
    group.add(rail);
  }

  for (const [x, z, h, lean, seed] of [
    [-3.4, -6.2, 6.5, 0.16, 1],
    [3.9, -8.5, 7.5, -0.1, 2],
    [-6.5, -12, 8, 0.08, 3],
    [7.5, -16, 9, -0.14, 4],
    [-1.5, -20, 8.5, 0.05, 5],
  ]) {
    const palm = buildPalmTree(h, lean, seed);
    palm.position.set(x, 0, z);
    group.add(palm);
  }

  const church = buildChurchSilhouette();
  church.position.set(7.5, 0, -30);
  church.rotation.y = -0.35;
  group.add(church);
  for (const [x, z, rot] of [
    [-8.5, -19, 0.3],
    [-13, -26, -0.2],
    [12, -24, 0.6],
    [-3, -32, 0.1],
  ]) {
    const house = buildVillageHouse(4, 2.6, 4, true);
    house.position.set(x, 0, z);
    house.rotation.y = rot;
    group.add(house);
  }

  group.add(buildGroundMist());

  // Lighting: cold moon key light (long crisp shadows) + deep blue hemisphere + faint warm village bounce
  const keyLightPos = new THREE.Vector3(6.5, 9.5, -9.0);
  const moon = new THREE.DirectionalLight("#a9bdff", 2.1);
  moon.position.copy(keyLightPos);
  moon.target.position.set(0, 0.6, -0.5);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.camera.near = 0.5;
  moon.shadow.camera.far = 30;
  moon.shadow.camera.left = -7;
  moon.shadow.camera.right = 7;
  moon.shadow.camera.top = 7;
  moon.shadow.camera.bottom = -7;
  moon.shadow.bias = -0.0005;
  moon.shadow.normalBias = 0.025;
  moon.shadow.radius = 2.4;
  group.add(moon);
  group.add(moon.target);

  group.add(new THREE.HemisphereLight("#2e3f6e", "#0a0b10", 1.1));
  const fill = new THREE.DirectionalLight("#56679a", 1.1);
  fill.position.set(-4, 3, 6);
  group.add(fill);
  // Faint cold glow rising from the well mouth
  const wellGlow = new THREE.PointLight("#6f90ff", 2.4, 3.2, 1.8);
  wellGlow.position.set(WELL_POS[0], 1.15, WELL_POS[2]);
  group.add(wellGlow);

  return { group, keyLightPos, dispose: () => disposables.forEach((d) => d.dispose()) };
}
