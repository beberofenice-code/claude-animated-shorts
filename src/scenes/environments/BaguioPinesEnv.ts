// Detailed 3D Golden-Hour Baguio Pine Park Overlook — ZERO environment outlines, 100% PBR.
// Features: stone-paved park terrace, low cobblestone parapet railing, wooden park bench,
// tall Benguet pine trees with textured bark & emerald needle tiers, misty Cordillera mountains,
// glowing golden sunset sky & sun disc.
import * as THREE from "three";
import { createConcreteFloorPBR, createWoodPlankPBR } from "../pbrTextures";
import { BuiltEnvironment } from "./GarageEnv";

function createSkyDome(): THREE.Mesh {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, "#2f4e82");
  g.addColorStop(0.35, "#7885a8");
  g.addColorStop(0.56, "#f2a668");
  g.addColorStop(0.66, "#ffda8c");
  g.addColorStop(1.0, "#755a52");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.SphereGeometry(58, 28, 18),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false })
  );
}

function buildPineTree(barkMat: THREE.Material, needleMat: THREE.Material, scale = 1.0): THREE.Group {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * scale, 0.19 * scale, 4.4 * scale, 10), barkMat);
  trunk.position.y = 2.2 * scale;
  trunk.castShadow = true;
  tree.add(trunk);

  const tiers = [
    { y: 2.4, r: 1.35, h: 1.6 },
    { y: 3.4, r: 1.15, h: 1.5 },
    { y: 4.3, r: 0.9, h: 1.35 },
    { y: 5.1, r: 0.62, h: 1.15 },
  ];
  for (const t of tiers) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r * scale, t.h * scale, 9), needleMat);
    cone.position.y = t.y * scale;
    cone.castShadow = true;
    tree.add(cone);
  }
  return tree;
}

export function buildBaguioPinesEnvironment(): BuiltEnvironment {
  const group = new THREE.Group();
  group.name = "env_baguio_pines";
  const disposables: Array<{ dispose: () => void }> = [];

  const stonePBR = createConcreteFloorPBR(5, 5);
  const woodPBR = createWoodPlankPBR("#754b2c", "#3e2310", 2, 2);
  disposables.push(
    stonePBR.map, stonePBR.roughnessMap, stonePBR.normalMap,
    woodPBR.map, woodPBR.roughnessMap, woodPBR.normalMap
  );

  // 1. Golden Sunset Sky Dome + Glowing Sun Disc
  group.add(createSkyDome());
  const sunDisc = new THREE.Mesh(
    new THREE.CircleGeometry(3.2, 32),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.9, 1.15) })
  );
  sunDisc.position.set(4.5, 9.2, -38);
  group.add(sunDisc);

  // 2. Stone-Paved Overlook Terrace & Cobblestone Parapet Wall
  const terrace = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 12),
    new THREE.MeshStandardMaterial({
      map: stonePBR.map,
      roughnessMap: stonePBR.roughnessMap,
      normalMap: stonePBR.normalMap,
      color: "#a89d8e",
      roughness: 0.78,
    })
  );
  terrace.rotation.x = -Math.PI / 2;
  terrace.receiveShadow = true;
  group.add(terrace);

  const parapetMat = new THREE.MeshStandardMaterial({
    map: stonePBR.map,
    normalMap: stonePBR.normalMap,
    color: "#8e8476",
    roughness: 0.85,
  });
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(16, 0.82, 0.42), parapetMat);
  parapet.position.set(0, 0.41, -2.55);
  parapet.castShadow = true;
  parapet.receiveShadow = true;
  group.add(parapet);

  // 3. Wooden Park Bench (Behind Characters)
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodPBR.map,
    roughnessMap: woodPBR.roughnessMap,
    roughness: 0.62,
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: "#22262b", metalness: 0.7, roughness: 0.35 });
  const bench = new THREE.Group();
  bench.position.set(-1.35, 0, -1.7);
  bench.rotation.y = 0.25;
  const bSeat = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.06, 0.48), woodMat);
  bSeat.position.set(0, 0.48, 0);
  bSeat.castShadow = true;
  bench.add(bSeat);
  const bBack = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.38, 0.06), woodMat);
  bBack.position.set(0, 0.78, -0.22);
  bBack.rotation.x = -0.15;
  bench.add(bBack);
  for (const lx of [-0.66, 0.66]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 0.44), ironMat);
    leg.position.set(lx, 0.24, 0);
    bench.add(leg);
  }
  group.add(bench);

  // 4. Benguet Pine Trees framing Left & Right Overlook
  const barkMat = new THREE.MeshStandardMaterial({ color: "#4e3422", roughness: 0.92 });
  const needleMat = new THREE.MeshStandardMaterial({ color: "#274e32", roughness: 0.8 });
  const pineCoords: Array<[number, number, number, number]> = [
    [-3.6, 0, -3.5, 1.15],
    [-2.4, -0.4, -6.2, 1.3],
    [3.5, 0, -3.2, 1.2],
    [2.1, -0.5, -6.8, 1.35],
    [-5.2, -0.8, -8.5, 1.5],
    [5.4, -0.8, -8.0, 1.45],
  ];
  for (const [px, py, pz, sc] of pineCoords) {
    const pine = buildPineTree(barkMat, needleMat, sc);
    pine.position.set(px, py, pz);
    group.add(pine);
  }

  // 5. Distant Cordillera Mountain Ridges
  const mtn1Mat = new THREE.MeshStandardMaterial({ color: "#485a5e", roughness: 0.95 });
  const mtn2Mat = new THREE.MeshStandardMaterial({ color: "#686c82", roughness: 0.95 });
  const ridge1 = new THREE.Mesh(new THREE.ConeGeometry(16, 11, 6), mtn1Mat);
  ridge1.position.set(-10, 3.2, -24);
  group.add(ridge1);
  const ridge2 = new THREE.Mesh(new THREE.ConeGeometry(18, 12.5, 6), mtn2Mat);
  ridge2.position.set(11, 3.8, -28);
  group.add(ridge2);

  // 6. Warm Golden-Hour Mountain Lighting
  const keyPos = new THREE.Vector3(3.2, 4.4, -4.5);
  const sun = new THREE.DirectionalLight("#ffd488", 2.8);
  sun.position.copy(keyPos);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 24;
  sun.shadow.camera.left = -6;
  sun.shadow.camera.right = 6;
  sun.shadow.camera.top = 6;
  sun.shadow.camera.bottom = -6;
  sun.shadow.bias = -0.0005;
  group.add(sun);

  const fill = new THREE.DirectionalLight("#ffe4b8", 1.15);
  fill.position.set(-2.5, 2.8, 4.2);
  group.add(fill);

  const hemi = new THREE.HemisphereLight("#ffddb0", "#465a44", 0.95);
  group.add(hemi);

  return {
    group,
    keyLightPos: keyPos,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
