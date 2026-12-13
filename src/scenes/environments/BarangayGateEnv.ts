// Detailed 3D Filipino House Gate & Barangay Street Exterior — ZERO environment outlines, 100% PBR.
// Features: asphalt barangay road, concrete sidewalk & curb, cream stucco fence with wrought-iron
// gate bars, potted bougainvillea bushes, parked silver-white MPV van with glowing headlights,
// ancestral house facade behind the gate, and warm morning tropical sunlight.
import * as THREE from "three";
import { createConcreteFloorPBR, createPaintedWallPBR, createWoodPlankPBR } from "../pbrTextures";
import { BuiltEnvironment } from "./GarageEnv";

export function buildBarangayGateEnvironment(): BuiltEnvironment {
  const group = new THREE.Group();
  group.name = "env_barangay_gate";
  const disposables: Array<{ dispose: () => void }> = [];

  const roadPBR = createConcreteFloorPBR(6, 4);
  const stuccoPBR = createPaintedWallPBR("#e8d9be", 3, 2);
  const woodDoorPBR = createWoodPlankPBR("#6b3f22", "#3b1f0e", 2, 2);
  disposables.push(
    roadPBR.map, roadPBR.roughnessMap, roadPBR.normalMap,
    stuccoPBR.map, stuccoPBR.roughnessMap, stuccoPBR.normalMap,
    woodDoorPBR.map, woodDoorPBR.roughnessMap, woodDoorPBR.normalMap
  );

  // 1. Asphalt Barangay Street + Concrete Sidewalk & Curb
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadPBR.map,
    roughnessMap: roadPBR.roughnessMap,
    normalMap: roadPBR.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    color: "#525760",
    roughness: 0.86,
  });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(24, 14), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, 2.2);
  road.receiveShadow = true;
  group.add(road);

  const sidewalk = new THREE.Mesh(
    new THREE.BoxGeometry(24, 0.14, 2.6),
    new THREE.MeshStandardMaterial({ color: "#b9b3a8", roughness: 0.88 })
  );
  sidewalk.position.set(0, 0.07, -1.65);
  sidewalk.receiveShadow = true;
  group.add(sidewalk);

  // 2. Concrete & Wrought-Iron Filipino House Fence + Open Gate
  const wallMat = new THREE.MeshStandardMaterial({
    map: stuccoPBR.map,
    roughnessMap: stuccoPBR.roughnessMap,
    normalMap: stuccoPBR.normalMap,
    roughness: 0.82,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: "#20332b",
    metalness: 0.65,
    roughness: 0.36,
  });

  // Left & Right Concrete Pillars + Low Fence Walls
  for (const sx of [-1.45, 1.45]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.25, 0.42), wallMat);
    pillar.position.set(sx, 1.125, -2.45);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    group.add(pillar);

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.1, 0.5),
      new THREE.MeshStandardMaterial({ color: "#9c8b74", roughness: 0.72 })
    );
    cap.position.set(sx, 2.3, -2.45);
    group.add(cap);

    // Warm gate pillar lamp
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 14, 12),
      new THREE.MeshStandardMaterial({
        color: "#fff2cc",
        emissive: new THREE.Color("#ffd480"),
        emissiveIntensity: 1.3,
        roughness: 0.25,
      })
    );
    globe.position.set(sx, 2.46, -2.45);
    group.add(globe);
  }

  for (const wx of [-4.2, 4.2]) {
    const lowWall = new THREE.Mesh(new THREE.BoxGeometry(5.1, 1.15, 0.26), wallMat);
    lowWall.position.set(wx, 0.575, -2.45);
    lowWall.castShadow = true;
    lowWall.receiveShadow = true;
    group.add(lowWall);

    // Iron fence bars above low wall
    for (let i = -2.2; i <= 2.2; i += 0.28) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.92, 8), ironMat);
      bar.position.set(wx + i, 1.6, -2.45);
      group.add(bar);
    }
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.05, 0.05), ironMat);
    topRail.position.set(wx, 2.05, -2.45);
    group.add(topRail);
  }

  // Ancestral House Facade behind gate
  const house = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.8, 3.2), wallMat);
  house.position.set(0, 2.4, -6.2);
  house.receiveShadow = true;
  group.add(house);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(5.6, 1.8, 4),
    new THREE.MeshStandardMaterial({ color: "#7d3528", roughness: 0.7 })
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.set(0, 5.65, -6.2);
  group.add(roof);

  const frontDoor = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 2.15, 0.12),
    new THREE.MeshStandardMaterial({
      map: woodDoorPBR.map,
      roughnessMap: woodDoorPBR.roughnessMap,
      roughness: 0.55,
    })
  );
  frontDoor.position.set(0, 1.15, -4.58);
  group.add(frontDoor);

  // 3. Potted Bougainvillea Shrubs (Vibrant Philippine Magenta Blossoms)
  const potMat = new THREE.MeshStandardMaterial({ color: "#a15435", roughness: 0.78 });
  const leafMat = new THREE.MeshStandardMaterial({ color: "#366832", roughness: 0.68 });
  const bloomMat = new THREE.MeshStandardMaterial({ color: "#d4337a", roughness: 0.6 });
  for (const bx of [-1.95, 1.95]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.36, 12), potMat);
    pot.position.set(bx, 0.32, -2.0);
    pot.castShadow = true;
    group.add(pot);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 1), leafMat);
    bush.position.set(bx, 0.72, -2.0);
    bush.castShadow = true;
    group.add(bush);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const bl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), bloomMat);
      bl.position.set(bx + Math.cos(a) * 0.24, 0.82 + (k % 2) * 0.12, -2.0 + Math.sin(a) * 0.22);
      group.add(bl);
    }
  }

  // 4. Parked Silver-White Family MPV / Van on Right Side of Street (Realistic PBR Clearcoat)
  const van = new THREE.Group();
  van.position.set(2.15, 0, 0.65);
  van.rotation.y = -0.18;

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: "#dfe5ec",
    metalness: 0.38,
    roughness: 0.22,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: "#1b2838",
    metalness: 0.1,
    roughness: 0.08,
    clearcoat: 1.0,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: "#1d1f24", roughness: 0.82 });

  const bodyLower = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.72, 3.85), paintMat);
  bodyLower.position.set(0, 0.68, 0);
  bodyLower.castShadow = true;
  bodyLower.receiveShadow = true;
  van.add(bodyLower);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.68, 2.55), paintMat);
  cabin.position.set(0, 1.32, -0.25);
  cabin.castShadow = true;
  van.add(cabin);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.56, 2.38), glassMat);
  windshield.position.set(0, 1.32, -0.22);
  van.add(windshield);

  for (const wx of [-0.82, 0.82]) {
    for (const wz of [-1.18, 1.18]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 18), tireMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.34, wz);
      wheel.castShadow = true;
      van.add(wheel);
    }
  }

  // Glowing warm headlights
  const hlMat = new THREE.MeshStandardMaterial({
    color: "#fff8dd",
    emissive: new THREE.Color("#ffe599"),
    emissiveIntensity: 1.6,
  });
  for (const hx of [-0.62, 0.62]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), hlMat);
    hl.position.set(hx, 0.72, 1.93);
    van.add(hl);
  }
  group.add(van);

  // 5. Tropical Morning Lighting
  const keyPos = new THREE.Vector3(-4.2, 6.2, 4.5);
  const sun = new THREE.DirectionalLight("#fff0d4", 2.75);
  sun.position.copy(keyPos);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 22;
  sun.shadow.camera.left = -6.5;
  sun.shadow.camera.right = 6.5;
  sun.shadow.camera.top = 6.5;
  sun.shadow.camera.bottom = -6.5;
  sun.shadow.bias = -0.0005;
  group.add(sun);

  const hemi = new THREE.HemisphereLight("#b8daf8", "#786652", 1.05);
  group.add(hemi);

  return {
    group,
    keyLightPos: keyPos,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
