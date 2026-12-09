// Detailed interiors (ZERO environment outlines — 100% PBR + warm practical lights):
//   station — knotty-pine ranger station: storm window, oak desk, radio, filing cabinet, hat pegs, park map, hanging lamp
//   museum  — record exhibit hall: polished floor, spot-lit glass vitrines holding scorched 3D campaign hats, brass stanchions
import * as THREE from "three";
import { createConcreteFloorPBR, createPaintedWallPBR, createWoodPlankPBR, PBRMapSet } from "../pbrTextures";

export type InteriorVariant = "station" | "museum";

export interface InteriorWorld {
  group: THREE.Group;
  keyLightPos: THREE.Vector3;
  /** Storm window pane flash uniform (station). */
  windowFlash: { value: number };
  dispose: () => void;
}

function pbr(set: PBRMapSet, extra: THREE.MeshStandardMaterialParameters = {}) {
  return new THREE.MeshStandardMaterial({ map: set.map, roughnessMap: set.roughnessMap, normalMap: set.normalMap, roughness: 1, ...extra });
}

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** 3D felt "Montana peak" campaign hat with a scorched burn patch on brim & crown. */
export function buildCampaignHat3D(disposables: Array<{ dispose: () => void }>): THREE.Group {
  const g = new THREE.Group();
  const scorch = canvasTex(256, 256, (x) => {
    x.fillStyle = "#b08a5a";
    x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
      x.fillStyle = `rgba(${90 + Math.random() * 60},${70 + Math.random() * 40},40,0.25)`;
      x.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    const sg = x.createRadialGradient(176, 92, 4, 176, 92, 70);
    sg.addColorStop(0, "rgba(12,8,6,0.95)");
    sg.addColorStop(0.45, "rgba(40,22,10,0.8)");
    sg.addColorStop(1, "rgba(80,50,20,0)");
    x.fillStyle = sg;
    x.fillRect(0, 0, 256, 256);
  });
  const felt = new THREE.MeshStandardMaterial({ map: scorch, roughness: 0.92 });
  const band = new THREE.MeshStandardMaterial({ color: "#3a2618", roughness: 0.6 });
  disposables.push(scorch, felt, band);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.245, 0.014, 40), felt);
  brim.castShadow = true;
  g.add(brim);
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.17, 4, 1), felt);
  crown.position.y = 0.09;
  crown.rotation.y = Math.PI / 4;
  crown.castShadow = true;
  g.add(crown);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.122, 0.03, 24), band);
  b.position.y = 0.024;
  g.add(b);
  return g;
}

export function buildInterior(variant: InteriorVariant): InteriorWorld {
  const group = new THREE.Group();
  group.name = `env_interior_${variant}`;
  const disposables: Array<{ dispose: () => void }> = [];
  const windowFlash = { value: 0 };

  const W = 7;
  const D = 6;
  const Hh = 3.2;

  if (variant === "station") {
    const pine = createWoodPlankPBR("#a5774a", "#6b4527", 3, 2);
    const floorP = createWoodPlankPBR("#5d3d26", "#2e1c10", 4, 4);
    [pine, floorP].forEach((s) => disposables.push(s.map, s.roughnessMap, s.normalMap));
    const wallMat = pbr(pine, { roughness: 0.78 });
    const floorMat = pbr(floorP, { roughness: 0.55 });
    const oak = new THREE.MeshStandardMaterial({ color: "#6b4528", roughness: 0.5 });
    const metal = new THREE.MeshStandardMaterial({ color: "#5d6b5e", metalness: 0.6, roughness: 0.4 });
    disposables.push(wallMat, floorMat, oak, metal);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), wallMat);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = Hh;
    group.add(ceil);

    // Back wall with a storm window opening (built from 4 slabs around the hole)
    const backZ = -2.6;
    const winX = -1.1;
    const winW = 1.6;
    const winY0 = 1.0;
    const winY1 = 2.3;
    const slab = (w: number, h: number, x: number, y: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), wallMat);
      m.position.set(x, y, backZ);
      m.receiveShadow = true;
      group.add(m);
    };
    const leftW = winX - winW / 2 + W / 2;
    const rightW = W / 2 - (winX + winW / 2);
    slab(leftW, Hh, -W / 2 + leftW / 2, Hh / 2);
    slab(rightW, Hh, W / 2 - rightW / 2, Hh / 2);
    slab(winW, winY0, winX, winY0 / 2);
    slab(winW, Hh - winY1, winX, (Hh + winY1) / 2);
    for (const s of [-1, 1]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.12, Hh, D), wallMat);
      side.position.set((s * W) / 2, Hh / 2, backZ + D / 2);
      side.receiveShadow = true;
      group.add(side);
    }
    // Window frame + muntins
    const frameMat = new THREE.MeshStandardMaterial({ color: "#e9e2d2", roughness: 0.5 });
    disposables.push(frameMat);
    const bar = (w: number, h: number, x: number, y: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.16), frameMat);
      m.position.set(x, y, backZ + 0.02);
      group.add(m);
    };
    bar(winW + 0.12, 0.08, winX, winY0);
    bar(winW + 0.12, 0.08, winX, winY1);
    bar(0.08, winY1 - winY0, winX - winW / 2, (winY0 + winY1) / 2);
    bar(0.08, winY1 - winY0, winX + winW / 2, (winY0 + winY1) / 2);
    bar(0.05, winY1 - winY0, winX, (winY0 + winY1) / 2);
    bar(winW, 0.05, winX, (winY0 + winY1) / 2);
    // Storm view beyond the window: rainy dark sky + flash uniform
    const stormMat = new THREE.ShaderMaterial({
      uniforms: { uFlash: windowFlash },
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
      fragmentShader: `
        uniform float uFlash; varying vec2 vUv;
        float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
        void main(){
          vec3 c = mix(vec3(0.05,0.07,0.1), vec3(0.16,0.2,0.27), vUv.y);
          float ridge = step(vUv.y, 0.28 + 0.06*sin(vUv.x*9.0) + 0.03*sin(vUv.x*23.0));
          c = mix(c, vec3(0.03,0.05,0.05), ridge);
          float streak = step(0.985, h(vec2(floor(vUv.x*140.0), floor(vUv.y*14.0 + vUv.x*3.0))));
          c += streak*0.08;
          c += vec3(1.6,1.8,2.6)*uFlash*(1.0-ridge*0.7);
          gl_FragColor = vec4(c,1.0);
        }`,
    });
    disposables.push(stormMat);
    const view = new THREE.Mesh(new THREE.PlaneGeometry(winW + 0.6, winY1 - winY0 + 0.6), stormMat);
    view.position.set(winX, (winY0 + winY1) / 2, backZ - 0.4);
    group.add(view);

    // Desk with radio, lamp, papers
    const desk = new THREE.Group();
    desk.position.set(1.4, 0, -1.6);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.07, 0.85), oak);
    top.position.y = 0.78;
    top.castShadow = true;
    top.receiveShadow = true;
    desk.add(top);
    for (const [x, z] of [[-0.82, -0.36], [0.82, -0.36], [-0.82, 0.36], [0.82, 0.36]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.78, 0.07), oak);
      leg.position.set(x, 0.39, z);
      leg.castShadow = true;
      desk.add(leg);
    }
    const drawers = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.78), oak);
    drawers.position.set(0.55, 0.42, 0);
    drawers.castShadow = true;
    desk.add(drawers);
    const radio = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.3), metal);
    radio.position.set(-0.45, 0.95, -0.15);
    radio.castShadow = true;
    desk.add(radio);
    const dialMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.8, 0.6), toneMapped: false });
    disposables.push(dialMat);
    const dial = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.06), dialMat);
    dial.position.set(-0.45, 0.98, 0.006);
    desk.add(dial);
    const paperMat = new THREE.MeshStandardMaterial({ color: "#efe8d8", roughness: 0.9 });
    disposables.push(paperMat);
    for (let i = 0; i < 3; i++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.005, 0.22), paperMat);
      p.position.set(0.1 + i * 0.05, 0.82 + i * 0.006, 0.1);
      p.rotation.y = i * 0.25;
      desk.add(p);
    }
    group.add(desk);

    // Filing cabinet + water cooler jug
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.35, 0.6), metal);
    cab.position.set(-2.9, 0.675, -2.15);
    cab.castShadow = true;
    group.add(cab);

    // Park map on wall (canvas texture)
    const mapTex = canvasTex(512, 360, (x) => {
      x.fillStyle = "#e9dfc4";
      x.fillRect(0, 0, 512, 360);
      x.strokeStyle = "#5b7a4a";
      x.lineWidth = 3;
      for (let i = 0; i < 9; i++) {
        x.beginPath();
        x.moveTo(0, 40 + i * 36);
        for (let k = 0; k <= 512; k += 32) x.lineTo(k, 40 + i * 36 + Math.sin(k * 0.03 + i) * 14);
        x.stroke();
      }
      x.strokeStyle = "#b0402c";
      x.lineWidth = 6;
      x.beginPath();
      x.moveTo(40, 300);
      x.bezierCurveTo(160, 200, 300, 280, 470, 60);
      x.stroke();
      x.fillStyle = "#2c3a2a";
      x.font = "bold 34px Georgia, serif";
      x.fillText("SKYLINE PARK", 30, 44);
    });
    const mapMat = new THREE.MeshStandardMaterial({ map: mapTex, roughness: 0.85 });
    disposables.push(mapTex, mapMat);
    const map = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.88), mapMat);
    map.position.set(1.35, 1.75, backZ + 0.07);
    group.add(map);

    // Hat pegs with a spare campaign hat
    const hat = buildCampaignHat3D(disposables);
    hat.position.set(3.35, 1.85, -1.2);
    hat.rotation.z = Math.PI / 2;
    hat.rotation.y = -Math.PI / 2;
    group.add(hat);

    // Hanging lamp (warm practical)
    const shadeMat = new THREE.MeshStandardMaterial({ color: "#2f4a35", metalness: 0.5, roughness: 0.4, side: THREE.DoubleSide });
    const bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 4.4, 2.4), toneMapped: false });
    disposables.push(shadeMat, bulbMat);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.22, 24, 1, true), shadeMat);
    shade.position.set(0.3, 2.62, -0.6);
    group.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), bulbMat);
    bulb.position.set(0.3, 2.52, -0.6);
    group.add(bulb);
    const lampLight = new THREE.PointLight("#ffbf78", 16, 9, 1.4);
    lampLight.position.set(0.3, 2.4, -0.6);
    lampLight.castShadow = true;
    lampLight.shadow.mapSize.set(1024, 1024);
    lampLight.shadow.bias = -0.002;
    group.add(lampLight);

    const keyLightPos = new THREE.Vector3(-1.1, 2.6, -4.5);
    const winLight = new THREE.DirectionalLight("#9fb6e0", 0.9);
    winLight.position.copy(keyLightPos);
    winLight.target.position.set(0.2, 0.4, 0.6);
    winLight.castShadow = true;
    winLight.shadow.mapSize.set(2048, 2048);
    winLight.shadow.camera.left = -4;
    winLight.shadow.camera.right = 4;
    winLight.shadow.camera.top = 4;
    winLight.shadow.camera.bottom = -4;
    winLight.shadow.bias = -0.0006;
    group.add(winLight, winLight.target);
    group.add(new THREE.HemisphereLight("#ffd9a8", "#3a2414", 0.85));

    return { group, keyLightPos, windowFlash, dispose: () => disposables.forEach((d) => d.dispose()) };
  }

  // ---------------- MUSEUM ----------------
  const conc = createConcreteFloorPBR(4, 4);
  const wallP = createPaintedWallPBR("#1f3340", 3, 2);
  [conc, wallP].forEach((s) => disposables.push(s.map, s.roughnessMap, s.normalMap));
  const floorMat = pbr(conc, { color: "#5a5048", roughness: 0.22, metalness: 0.05, envMapIntensity: 1.4 });
  const wallMat = pbr(wallP, { roughness: 0.85 });
  const plinthMat = new THREE.MeshStandardMaterial({ color: "#e8e2d6", roughness: 0.35 });
  const glass = new THREE.MeshPhysicalMaterial({ color: "#dfeaf0", roughness: 0.02, metalness: 0, transparent: true, opacity: 0.18, clearcoat: 1, envMapIntensity: 2 });
  const brass = new THREE.MeshStandardMaterial({ color: "#c7a052", metalness: 0.95, roughness: 0.22 });
  const rope = new THREE.MeshStandardMaterial({ color: "#7a1f24", roughness: 0.7 });
  disposables.push(floorMat, wallMat, plinthMat, glass, brass, rope);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(14, 5), wallMat);
  back.position.set(0, 2.5, -3.5);
  back.receiveShadow = true;
  group.add(back);
  for (const s of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.PlaneGeometry(10, 5), wallMat);
    side.position.set(s * 5, 2.5, 1.5);
    side.rotation.y = -s * Math.PI / 2;
    group.add(side);
  }

  const vitrine = (x: number, z: number, hatScale: number, rotY: number) => {
    const v = new THREE.Group();
    v.position.set(x, 0, z);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.05, 0.8), plinthMat);
    plinth.position.y = 0.525;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    v.add(plinth);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.62, 0.74), glass);
    box.position.y = 1.36;
    box.renderOrder = 4;
    v.add(box);
    const hat = buildCampaignHat3D(disposables);
    hat.scale.setScalar(hatScale);
    hat.position.y = 1.1;
    hat.rotation.set(0.12, rotY, 0.05);
    v.add(hat);
    const spot = new THREE.SpotLight("#fff1d6", 55, 7, 0.32, 0.45, 1.3);
    spot.position.set(0, 4.2, 0.6);
    spot.target.position.set(0, 1.1, 0);
    spot.castShadow = true;
    spot.shadow.mapSize.set(1024, 1024);
    spot.shadow.bias = -0.0008;
    v.add(spot, spot.target);
    // Ceiling can-light housing (HDR lens glints → bloom)
    const lensMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 6.4, 5), toneMapped: false });
    disposables.push(lensMat);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.09, 20), lensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 4.2, 0.6);
    v.add(lens);
    group.add(v);
    return v;
  };
  vitrine(-0.85, -1.2, 1.25, 0.6);
  vitrine(1.35, -2.2, 1.25, -0.9);

  // Plaque on the back wall
  const plaqueTex = canvasTex(640, 240, (x) => {
    x.fillStyle = "#1a1a1e";
    x.fillRect(0, 0, 640, 240);
    x.strokeStyle = "#c7a052";
    x.lineWidth = 8;
    x.strokeRect(12, 12, 616, 216);
    x.fillStyle = "#e9cf88";
    x.textAlign = "center";
    x.font = "bold 46px Georgia, serif";
    x.fillText("STRUCK BY LIGHTNING", 320, 96);
    x.font = "bold 74px Georgia, serif";
    x.fillText("7 TIMES", 320, 180);
  });
  const plaqueMat = new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.4, metalness: 0.3 });
  disposables.push(plaqueTex, plaqueMat);
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.6), plaqueMat);
  plaque.position.set(-0.2, 2.6, -3.48);
  group.add(plaque);
  const plaqueSpot = new THREE.SpotLight("#ffe7c0", 30, 6, 0.4, 0.5, 1.4);
  plaqueSpot.position.set(-0.2, 4.2, -1.8);
  plaqueSpot.target.position.set(-0.2, 2.6, -3.48);
  group.add(plaqueSpot, plaqueSpot.target);

  // Brass stanchions with velvet rope
  const postsX = [-2.4, -0.8, 0.8, 2.4];
  for (const x of postsX) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 12), brass);
    post.position.set(x, 0.475, 0.6);
    post.castShadow = true;
    group.add(post);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.04, 20), brass);
    base.position.set(x, 0.02, 0.6);
    group.add(base);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), brass);
    knob.position.set(x, 0.97, 0.6);
    group.add(knob);
  }
  for (let i = 0; i < postsX.length - 1; i++) {
    const a = new THREE.Vector3(postsX[i], 0.9, 0.6);
    const b = new THREE.Vector3(postsX[i + 1], 0.9, 0.6);
    const mid = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, -0.22, 0));
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const geo = new THREE.TubeGeometry(curve, 20, 0.025, 8, false);
    disposables.push(geo);
    const r = new THREE.Mesh(geo, rope);
    r.castShadow = true;
    group.add(r);
  }

  const keyLightPos = new THREE.Vector3(2.5, 5.5, 4.5);
  const key = new THREE.DirectionalLight("#cfdcff", 0.6);
  key.position.copy(keyLightPos);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -5;
  key.shadow.camera.right = 5;
  key.shadow.camera.top = 5;
  key.shadow.camera.bottom = -5;
  key.shadow.bias = -0.0006;
  group.add(key);
  group.add(new THREE.HemisphereLight("#5c7690", "#241c16", 0.55));

  return { group, keyLightPos, windowFlash, dispose: () => disposables.forEach((d) => d.dispose()) };
}
