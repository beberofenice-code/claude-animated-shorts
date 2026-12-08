// Detailed 3D Night Auto Garage Environment (ZERO environment outlines, 100% PBR + practical lighting).
// Features: glowing hexagonal ceiling LED grid (HDR bloom), sculpted glossy clearcoat coupe with
// alloy rims/headlights, textured oil-sheen concrete floor, cinderblock/corrugated walls, rolling
// red tool chest, pegboard & wrenches, stacked tires, steel shelving, and warm amber work lamp.
import * as THREE from "three";
import { createCinderBlockPBR, createConcreteFloorPBR } from "../pbrTextures";

export interface BuiltEnvironment {
  group: THREE.Group;
  keyLightPos: THREE.Vector3;
  dispose: () => void;
}

/** Helper: build a smooth sculpted glossy clearcoat sports coupe (zero outlines). */
function buildGlossyCar(): THREE.Group {
  const car = new THREE.Group();
  car.name = "garage_car";

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: "#8f1924",
    metalness: 0.42,
    roughness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.035,
    envMapIntensity: 1.85,
  });
  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: "#181b22",
    roughness: 0.42,
    metalness: 0.35,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: "#d8e0eb",
    metalness: 0.94,
    roughness: 0.12,
    envMapIntensity: 1.6,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: "#101a28",
    metalness: 0.12,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.88,
    envMapIntensity: 2.2,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: "#1a1c20",
    roughness: 0.84,
    metalness: 0.05,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: "#c8d0dc",
    metalness: 0.9,
    roughness: 0.18,
    envMapIntensity: 1.7,
  });
  const caliperMat = new THREE.MeshStandardMaterial({
    color: "#cc2222",
    roughness: 0.3,
    metalness: 0.5,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: "#fff8e8",
    emissive: "#ffe9bc",
    emissiveIntensity: 3.6,
    roughness: 0.1,
  });
  const drlMat = new THREE.MeshStandardMaterial({
    color: "#e6f6ff",
    emissive: "#bfeaff",
    emissiveIntensity: 3.2,
  });

  // Sculpted side-profile extruded chassis (smooth hood, cabin roof, fastback rear!)
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-2.12, 0.34);
  bodyShape.lineTo(-2.16, 0.62);
  bodyShape.quadraticCurveTo(-2.12, 0.84, -1.78, 0.89);
  bodyShape.lineTo(-0.88, 0.95); // hood line
  bodyShape.lineTo(-0.34, 1.38); // A-pillar windshield rake
  bodyShape.quadraticCurveTo(0.18, 1.44, 0.72, 1.37); // roofline
  bodyShape.lineTo(1.52, 0.98); // fastback rear window
  bodyShape.quadraticCurveTo(2.02, 0.95, 2.1, 0.78);
  bodyShape.lineTo(2.14, 0.36);
  bodyShape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 1.74,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.08,
    bevelSegments: 5,
    curveSegments: 16,
  });
  bodyGeo.translate(0, 0, -0.87);
  const bodyMesh = new THREE.Mesh(bodyGeo, paintMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  car.add(bodyMesh);

  // Lower rocker skirt & front splitter
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(4.32, 0.16, 1.94), darkTrimMat);
  skirt.position.set(0, 0.3, 0);
  skirt.castShadow = true;
  skirt.receiveShadow = true;
  car.add(skirt);

  // Sleek dark tinted greenhouse (windshield + side windows + rear glass)
  const glassShape = new THREE.Shape();
  glassShape.moveTo(-0.84, 0.96);
  glassShape.lineTo(-0.32, 1.35);
  glassShape.quadraticCurveTo(0.18, 1.4, 0.7, 1.34);
  glassShape.lineTo(1.44, 0.98);
  glassShape.closePath();
  const glassGeo = new THREE.ExtrudeGeometry(glassShape, {
    depth: 1.56,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 3,
  });
  glassGeo.translate(0, 0, -0.78);
  const glassMesh = new THREE.Mesh(glassGeo, glassMat);
  car.add(glassMesh);

  // Front recessed grille + chrome surround
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.3, 1.02), darkTrimMat);
  grille.position.set(-2.22, 0.56, 0);
  car.add(grille);
  const grilleBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 1.06), chromeMat);
  grilleBar.position.set(-2.23, 0.58, 0);
  car.add(grilleBar);

  // Dual HDR projector headlights & sleek LED DRL strips on front (-X face)
  for (const sz of [-1, 1]) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.17, 0.42), darkTrimMat);
    housing.position.set(-2.19, 0.72, sz * 0.66);
    car.add(housing);

    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 12), headlightMat);
    lamp.scale.set(0.5, 0.85, 1.15);
    lamp.position.set(-2.25, 0.73, sz * 0.64);
    car.add(lamp);

    const drl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.028, 0.38), drlMat);
    drl.position.set(-2.25, 0.66, sz * 0.66);
    car.add(drl);

    // Side mirrors
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.18), paintMat);
    mirror.position.set(-0.62, 1.04, sz * 1.02);
    mirror.castShadow = true;
    car.add(mirror);
  }

  // 4 Detailed wheels (wide rubber tires, recessed rims, 5 twin metallic spokes, brake calipers)
  const wheelCoords: [number, number][] = [
    [-1.34, 0.94],
    [-1.34, -0.94],
    [1.34, 0.94],
    [1.34, -0.94],
  ];
  const tireGeo = new THREE.CylinderGeometry(0.37, 0.37, 0.28, 28);
  tireGeo.rotateX(Math.PI / 2);
  const rimOuterGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.295, 24);
  rimOuterGeo.rotateX(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.31, 16);
  hubGeo.rotateX(Math.PI / 2);

  for (const [wx, wz] of wheelCoords) {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.37, wz);
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    tire.receiveShadow = true;
    wg.add(tire);

    const rim = new THREE.Mesh(rimOuterGeo, darkTrimMat);
    wg.add(rim);

    // 5 metallic alloy spokes
    for (let k = 0; k < 5; k++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.44, 0.03), rimMat);
      sp.rotation.z = (k * Math.PI) / 5;
      sp.position.z = Math.sign(wz) * 0.138;
      wg.add(sp);
    }
    const hub = new THREE.Mesh(hubGeo, chromeMat);
    wg.add(hub);

    const cal = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.08), caliperMat);
    cal.position.set(0.1, 0.05, Math.sign(wz) * 0.08);
    wg.add(cal);

    car.add(wg);
  }

  return car;
}

/** Build the iconic hexagonal LED light grid mounted across the garage ceiling (HDR blooming!). */
function buildHexCeilingGrid(): THREE.Group {
  const grid = new THREE.Group();
  const tubeMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    emissive: "#cceeff",
    emissiveIntensity: 3.4,
    roughness: 0.15,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: "#1c2028",
    metalness: 0.6,
    roughness: 0.45,
  });

  const R = 0.74;
  const dx = R * 1.5;
  const dy = R * Math.sqrt(3);

  const edgeGeo = new THREE.BoxGeometry(R * 0.96, 0.055, 0.065);
  const backingGeo = new THREE.BoxGeometry(R * 0.98, 0.04, 0.095);

  for (let row = -2; row <= 2; row++) {
    for (let col = -3; col <= 3; col++) {
      const cx = col * dx;
      const cz = row * dy + (Math.abs(col) % 2) * (dy * 0.5);
      for (let e = 0; e < 6; e++) {
        const a1 = (e * Math.PI) / 3;
        const a2 = ((e + 1) * Math.PI) / 3;
        const mx = cx + ((Math.cos(a1) + Math.cos(a2)) * R) / 2;
        const mz = cz + ((Math.sin(a1) + Math.sin(a2)) * R) / 2;
        const ang = Math.atan2(Math.sin(a2) - Math.sin(a1), Math.cos(a2) - Math.cos(a1));

        const tube = new THREE.Mesh(edgeGeo, tubeMat);
        tube.position.set(mx, 0, mz);
        tube.rotation.y = -ang;
        grid.add(tube);

        const back = new THREE.Mesh(backingGeo, frameMat);
        back.position.set(mx, 0.045, mz);
        back.rotation.y = -ang;
        grid.add(back);
      }
    }
  }
  return grid;
}

/** Build a red mechanic rolling tool chest with drawers & chrome pulls. */
function buildToolChest(): THREE.Group {
  const g = new THREE.Group();
  const redMat = new THREE.MeshPhysicalMaterial({
    color: "#b02026",
    metalness: 0.38,
    roughness: 0.24,
    clearcoat: 0.7,
    clearcoatRoughness: 0.14,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: "#d9e0ea",
    metalness: 0.92,
    roughness: 0.16,
  });
  const blackMat = new THREE.MeshStandardMaterial({ color: "#191c22", roughness: 0.7 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.06, 0.62), redMat);
  body.position.y = 0.62;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // 5 drawers + chrome pulls
  const heights = [0.22, 0.39, 0.56, 0.74, 0.94];
  for (const hy of heights) {
    const face = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.13, 0.04), redMat);
    face.position.set(0, hy, 0.31);
    g.add(face);
    const pull = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.025, 0.03), chromeMat);
    pull.position.set(0, hy + 0.03, 0.34);
    g.add(pull);
  }

  // Rubber top mat & caster wheels
  const topMat = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.02, 0.58), blackMat);
  topMat.position.y = 1.16;
  g.add(topMat);

  for (const sx of [-0.46, 0.46]) {
    for (const sz of [-0.22, 0.22]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 14), blackMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(sx, 0.055, sz);
      g.add(wheel);
    }
  }
  return g;
}

export function buildGarageEnvironment(): BuiltEnvironment {
  const group = new THREE.Group();
  group.name = "env_night_garage";
  const disposables: Array<{ dispose: () => void }> = [];

  const concrete = createConcreteFloorPBR(5, 5);
  const cinder = createCinderBlockPBR("#2d333d", 5, 2.5);
  disposables.push(
    concrete.map,
    concrete.roughnessMap,
    concrete.normalMap,
    cinder.map,
    cinder.roughnessMap,
    cinder.normalMap
  );

  // 1. Concrete floor (textured, subtly reflective, receives crisp 3D shadows!)
  const floorMat = new THREE.MeshStandardMaterial({
    map: concrete.map,
    roughnessMap: concrete.roughnessMap,
    normalMap: concrete.normalMap,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.72,
    metalness: 0.1,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // 2. Garage walls & ceiling shell
  const wallMat = new THREE.MeshStandardMaterial({
    map: cinder.map,
    roughnessMap: cinder.roughnessMap,
    normalMap: cinder.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.88,
  });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(16, 5.2), wallMat);
  backWall.position.set(0, 2.6, -5.8);
  backWall.receiveShadow = true;
  group.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 5.2), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-5.2, 2.6, -0.5);
  leftWall.receiveShadow = true;
  group.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 5.2), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(5.2, 2.6, -0.5);
  rightWall.receiveShadow = true;
  group.add(rightWall);

  const ceilingMat = new THREE.MeshStandardMaterial({ color: "#141820", roughness: 0.9 });
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(16, 14), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 4.15, -0.8);
  group.add(ceiling);

  // Corrugated steel roll-up bay door on back wall
  const doorMat = new THREE.MeshStandardMaterial({ color: "#39424f", metalness: 0.55, roughness: 0.42 });
  for (let i = 0; i < 11; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.25, 0.08), doorMat);
    slat.position.set(0.2, 0.2 + i * 0.27, -5.72);
    slat.receiveShadow = true;
    group.add(slat);
  }

  // Painted yellow safety stripe along back wall wainscot
  const stripeMat = new THREE.MeshStandardMaterial({ color: "#c9962c", roughness: 0.6 });
  const stripeL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 12), stripeMat);
  stripeL.position.set(-5.16, 1.15, -0.5);
  group.add(stripeL);
  const stripeR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 12), stripeMat);
  stripeR.position.set(5.16, 1.15, -0.5);
  group.add(stripeR);

  // 3. Glowing Hexagonal Ceiling LED Grid!
  const hexGrid = buildHexCeilingGrid();
  hexGrid.position.set(0, 3.82, -1.6);
  group.add(hexGrid);

  // 4. Sculpted Glossy Clearcoat Car parked cleanly behind the characters
  const car = buildGlossyCar();
  car.position.set(0.18, 0, -2.35);
  car.rotation.y = THREE.MathUtils.degToRad(30);
  group.add(car);

  // 5. Garage props: red tool chest, steel shelving, stacked tires, hydraulic lift post, warm work lamp
  const chest = buildToolChest();
  chest.position.set(-2.35, 0, -3.25);
  chest.rotation.y = THREE.MathUtils.degToRad(26);
  group.add(chest);

  // Industrial steel storage shelf on right back wall
  const shelfFrameMat = new THREE.MeshStandardMaterial({ color: "#2b3038", metalness: 0.72, roughness: 0.4 });
  const shelfGroup = new THREE.Group();
  shelfGroup.position.set(3.05, 0, -4.15);
  shelfGroup.rotation.y = THREE.MathUtils.degToRad(-18);
  for (const sx of [-0.82, 0.82]) {
    for (const sz of [-0.28, 0.28]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.35, 0.05), shelfFrameMat);
      post.position.set(sx, 1.175, sz);
      post.castShadow = true;
      shelfGroup.add(post);
    }
  }
  const boxColors = ["#a67c52", "#2d608a", "#b8362a", "#d6a63c", "#426a48"];
  for (let lv = 0; lv < 4; lv++) {
    const sy = 0.35 + lv * 0.56;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.04, 0.62), shelfFrameMat);
    plank.position.y = sy;
    plank.receiveShadow = true;
    shelfGroup.add(plank);
    for (let k = 0; k < 3; k++) {
      const item = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.28 + ((lv + k) % 2) * 0.1, 0.34),
        new THREE.MeshStandardMaterial({ color: boxColors[(lv * 3 + k) % boxColors.length], roughness: 0.65 })
      );
      item.position.set(-0.52 + k * 0.52, sy + 0.18, 0);
      item.castShadow = true;
      shelfGroup.add(item);
    }
  }
  group.add(shelfGroup);

  // Stacked spare tires near back left
  const spareTireMat = new THREE.MeshStandardMaterial({ color: "#191b1f", roughness: 0.85 });
  for (let i = 0; i < 3; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.12, 12, 22), spareTireMat);
    t.rotation.x = Math.PI / 2;
    t.position.set(-3.15, 0.12 + i * 0.23, -1.65);
    t.castShadow = true;
    t.receiveShadow = true;
    group.add(t);
  }

  // Warm amber corner work lamp (practical warm accent contrasting cool overhead hex LEDs!)
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-2.25, 0, -1.45);
  const standMat = new THREE.MeshStandardMaterial({ color: "#252930", metalness: 0.7, roughness: 0.4 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 1.85, 12), standMat);
  pole.position.y = 0.92;
  lampGroup.add(pole);
  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.22, 0.14),
    new THREE.MeshStandardMaterial({ color: "#d49b24", metalness: 0.4, roughness: 0.35 })
  );
  head.position.set(0, 1.88, 0);
  head.rotation.y = THREE.MathUtils.degToRad(40);
  lampGroup.add(head);
  const bulb = new THREE.Mesh(
    new THREE.PlaneGeometry(0.22, 0.16),
    new THREE.MeshStandardMaterial({ color: "#fff2cc", emissive: "#ffae42", emissiveIntensity: 4.5 })
  );
  bulb.position.set(0.05, 1.88, 0.06);
  bulb.rotation.y = THREE.MathUtils.degToRad(40);
  lampGroup.add(bulb);
  group.add(lampGroup);

  // 6. Lighting: directional key light positioned to throw bold visible 3D character shadows onto concrete floor!
  const keyLightPos = new THREE.Vector3(-2.4, 4.6, 4.8);
  const keyLight = new THREE.DirectionalLight("#e8f4ff", 3.4);
  keyLight.position.copy(keyLightPos);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 18;
  keyLight.shadow.camera.left = -5.5;
  keyLight.shadow.camera.right = 5.5;
  keyLight.shadow.camera.top = 5.5;
  keyLight.shadow.camera.bottom = -5.5;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.02;
  keyLight.shadow.radius = 2.4;
  group.add(keyLight);

  const hemi = new THREE.HemisphereLight("#9cc6f4", "#282e3b", 1.15);
  group.add(hemi);

  // Overhead cool-white hex LED fill point lights
  const hexLight1 = new THREE.PointLight("#d0ecff", 16, 15, 1.5);
  hexLight1.position.set(0, 3.45, -1.2);
  group.add(hexLight1);

  const hexLight2 = new THREE.PointLight("#c6e6ff", 14, 14, 1.5);
  hexLight2.position.set(0.4, 3.45, 1.6);
  group.add(hexLight2);

  // Warm amber practical work lamp casting warm rim & glow across concrete and red car!
  const warmWork = new THREE.PointLight("#ffa23e", 20, 11, 1.6);
  warmWork.position.set(-1.95, 1.85, -1.15);
  group.add(warmWork);

  // Car headlight glow pool onto concrete floor
  const carGlow = new THREE.PointLight("#ffe2b0", 8.5, 7.0, 1.7);
  carGlow.position.set(-1.35, 0.72, -1.0);
  group.add(carGlow);

  return {
    group,
    keyLightPos,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
