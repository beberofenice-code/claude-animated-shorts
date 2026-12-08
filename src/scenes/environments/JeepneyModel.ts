// Detailed 3D Philippine passenger jeepney (ZERO environment outlines, 100% PBR + chrome + HDR neon signboard).
// Local axes: jeep faces -Z (front bumper at z ~ -2.7), rear estribo entrance at z ~ +2.4, floor at y = 0.
import * as THREE from "three";

export interface JeepneyBundle {
  group: THREE.Group;
  /** Neon signboard mesh (MeshBasicMaterial with HDR color for selective bloom). */
  signMat: THREE.MeshBasicMaterial;
  /** Red taillight emissive material + glow point light at the rear. */
  tailMat: THREE.MeshStandardMaterial;
  tailLight: THREE.PointLight;
  headlightMat: THREE.MeshStandardMaterial;
  headLight: THREE.SpotLight;
  wheels: THREE.Mesh[];
  dispose: () => void;
}

function makeSignTexture(text: string, hue: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 224;
  const g = c.getContext("2d")!;
  g.fillStyle = "#0a0608";
  g.fillRect(0, 0, c.width, c.height);
  // Soft neon halo
  g.shadowColor = hue;
  g.shadowBlur = 42;
  g.font = "900 150px 'Inter', 'Liberation Sans', 'DejaVu Sans', Arial, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = hue;
  g.fillText(text, c.width / 2, c.height / 2 + 6);
  g.shadowBlur = 0;
  g.fillStyle = "#fff4f8";
  g.font = "900 138px 'Inter', 'Liberation Sans', 'DejaVu Sans', Arial, sans-serif";
  g.fillText(text, c.width / 2, c.height / 2 + 6);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function buildJeepney(opts: { signText?: string; neonHex?: string; stripeHexes?: string[] } = {}): JeepneyBundle {
  const signText = opts.signText ?? "PAGBALIK";
  const neonHex = opts.neonHex ?? "#ff4fa0";
  const stripes = opts.stripeHexes ?? ["#e23b3b", "#f2c230", "#2a7fd4", "#38b26a"];
  const group = new THREE.Group();
  group.name = "jeepney";
  const disposables: Array<{ dispose: () => void }> = [];

  const steelMat = new THREE.MeshStandardMaterial({
    color: "#c9ccd2",
    metalness: 0.92,
    roughness: 0.28,
    envMapIntensity: 1.6,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: "#e4e8ee",
    metalness: 0.96,
    roughness: 0.12,
    envMapIntensity: 1.9,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: "#1c1e24", roughness: 0.55, metalness: 0.3 });
  const floorMat = new THREE.MeshStandardMaterial({ color: "#3a3d44", roughness: 0.82, metalness: 0.2 });
  const tireMat = new THREE.MeshStandardMaterial({ color: "#17181c", roughness: 0.88 });
  const vinylMat = new THREE.MeshStandardMaterial({ color: "#8a2d2d", roughness: 0.62 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: "#14202e",
    metalness: 0.1,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.7,
    envMapIntensity: 2.0,
  });

  const addBox = (
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    shadow = true
  ) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = shadow;
    group.add(m);
    return m;
  };

  // 1. Chassis floor + lower side panels (stainless) + rear estribo step
  addBox(1.9, 0.14, 5.0, floorMat, 0, 0.47, 0);
  addBox(0.06, 0.78, 3.4, steelMat, -0.95, 0.85, 0.75);
  addBox(0.06, 0.78, 3.4, steelMat, 0.95, 0.85, 0.75);
  addBox(1.9, 0.78, 0.06, steelMat, 0, 0.85, -0.95); // cab front bulkhead (below windshield)
  addBox(1.0, 0.1, 0.5, steelMat, 0, 0.3, 2.55); // estribo step
  for (const sx of [-0.62, 0.62]) addBox(0.06, 0.4, 0.08, chromeMat, sx, 0.98, 2.44); // rear grab posts

  // Colorful painted stripes along both lower side panels
  for (const sx of [-0.985, 0.985]) {
    stripes.forEach((hex, i) => {
      const m = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.42, metalness: 0.25 });
      disposables.push(m);
      addBox(0.02, 0.07, 3.3, m, sx, 0.62 + i * 0.1, 0.75, false);
    });
  }

  // 2. Hood, fenders, grille, bumpers, headlights
  addBox(1.56, 0.54, 1.5, steelMat, 0, 0.82, -1.85);
  for (const sx of [-0.84, 0.84]) {
    const fender = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.3, 20, 1, false, 0, Math.PI), steelMat);
    fender.rotation.z = Math.PI / 2;
    fender.rotation.y = Math.PI / 2;
    fender.position.set(sx, 0.62, -1.95);
    fender.castShadow = true;
    group.add(fender);
  }
  addBox(1.9, 0.16, 0.14, chromeMat, 0, 0.5, -2.68);
  addBox(1.9, 0.16, 0.14, chromeMat, 0, 0.5, 2.62);
  // Grille slats
  for (let i = 0; i < 7; i++) addBox(0.9, 0.025, 0.04, chromeMat, 0, 0.66 + i * 0.055, -2.61, false);
  const headlightMat = new THREE.MeshStandardMaterial({
    color: "#fff6e0",
    emissive: "#ffe2a8",
    emissiveIntensity: 3.0,
    roughness: 0.15,
  });
  for (const sx of [-0.62, 0.62]) {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 20), headlightMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(sx, 0.86, -2.62);
    group.add(hl);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 10, 24), chromeMat);
    ring.position.set(sx, 0.86, -2.63);
    group.add(ring);
  }
  const headLight = new THREE.SpotLight("#ffe6b4", 18, 14, 0.62, 0.55, 1.2);
  headLight.position.set(0, 0.9, -2.5);
  headLight.target.position.set(0, 0.2, -8);
  group.add(headLight);
  group.add(headLight.target);

  // 3. Windshield (raked glass) + chrome frame + side mirrors
  const wsh = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.8), glassMat);
  wsh.position.set(0, 1.62, -1.02);
  wsh.rotation.x = -0.18;
  group.add(wsh);
  addBox(1.78, 0.05, 0.05, chromeMat, 0, 2.02, -1.1, false);
  addBox(1.78, 0.05, 0.05, chromeMat, 0, 1.24, -0.96, false);
  for (const sx of [-1.08, 1.08]) addBox(0.06, 0.16, 0.22, chromeMat, sx, 1.5, -1.0, false);

  // 4. Roof + pillars (open side windows between pillars) + roof rack rails
  addBox(2.08, 0.07, 3.7, steelMat, 0, 2.08, 0.7);
  for (const sx of [-0.95, 0.95]) {
    for (const pz of [-0.95, -0.2, 0.55, 1.3, 2.05, 2.42]) addBox(0.06, 0.84, 0.07, steelMat, sx, 1.66, pz);
  }
  for (const sx of [-0.8, 0.8]) addBox(0.04, 0.06, 3.4, chromeMat, sx, 2.17, 0.7, false);
  for (const rz of [-0.9, 0.2, 1.3, 2.3]) addBox(1.64, 0.04, 0.04, chromeMat, 0, 2.17, rz, false);
  // Rolled canvas window tarps (red vinyl) under the roof edge
  for (const sx of [-0.99, 0.99]) {
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.3, 12), vinylMat);
    roll.rotation.x = Math.PI / 2;
    roll.position.set(sx, 2.0, 0.75);
    group.add(roll);
  }

  // 5. Interior benches (long padded seats along both sides) + ceiling handrail
  const seatMat = new THREE.MeshStandardMaterial({ color: "#7a2a2a", roughness: 0.68 });
  for (const sx of [-0.68, 0.68]) {
    addBox(0.44, 0.1, 3.2, seatMat, sx, 0.47, 0.85);
    addBox(0.44, 0.34, 3.2, darkMat, sx, 0.26, 0.85);
    addBox(0.06, 0.36, 3.2, seatMat, sx + Math.sign(sx) * 0.2, 0.72, 0.85);
  }
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 3.3, 10), chromeMat);
  rail.rotation.x = Math.PI / 2;
  rail.position.set(0, 1.92, 0.75);
  group.add(rail);

  // 6. Neon signboard above the windshield: HDR color so the selective bloom glows
  const signTex = makeSignTexture(signText, neonHex);
  disposables.push(signTex);
  const signMat = new THREE.MeshBasicMaterial({ map: signTex, color: new THREE.Color(2.4, 2.4, 2.4), toneMapped: true });
  const signBox = addBox(1.7, 0.4, 0.1, darkMat, 0, 2.38, -1.02);
  signBox.castShadow = false;
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 0.34), signMat);
  signFace.position.set(0, 2.38, -1.075);
  signFace.rotation.y = Math.PI;
  group.add(signFace);
  const signGlow = new THREE.PointLight(neonHex, 9, 5.5, 1.6);
  signGlow.position.set(0, 2.3, -1.4);
  group.add(signGlow);

  // 7. Rear taillights (red HDR emissive) + glow
  const tailMat = new THREE.MeshStandardMaterial({
    color: "#ff3b3b",
    emissive: "#ff2020",
    emissiveIntensity: 3.6,
    roughness: 0.25,
  });
  for (const sx of [-0.78, 0.78]) addBox(0.16, 0.12, 0.05, tailMat, sx, 0.98, 2.66, false);
  const tailLight = new THREE.PointLight("#ff3030", 7, 5, 1.6);
  tailLight.position.set(0, 1.0, 2.9);
  group.add(tailLight);

  // 8. Wheels (tires + chrome hubs)
  const wheels: THREE.Mesh[] = [];
  const tireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.26, 22);
  const hubGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.28, 16);
  for (const [sx, sz] of [
    [-0.86, -1.9],
    [0.86, -1.9],
    [-0.86, 1.55],
    [0.86, 1.55],
  ]) {
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(sx, 0.42, sz);
    tire.castShadow = true;
    group.add(tire);
    const hub = new THREE.Mesh(hubGeo, chromeMat);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(sx, 0.42, sz);
    group.add(hub);
    wheels.push(tire, hub);
  }

  // Undercarriage shadow box so the jeep sits visually on the ground
  addBox(1.7, 0.2, 4.6, darkMat, 0, 0.3, 0, false);

  disposables.push(steelMat, chromeMat, darkMat, floorMat, tireMat, vinylMat, glassMat, headlightMat, tailMat, seatMat, signMat);
  return {
    group,
    signMat,
    tailMat,
    tailLight,
    headlightMat,
    headLight,
    wheels,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
