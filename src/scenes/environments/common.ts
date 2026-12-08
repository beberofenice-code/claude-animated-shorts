// Shared detailed 3D set-dressing helpers for the "Ang Barangay na Nakalimot" environments.
// STRICT VISUAL SPLIT: everything here is PBR 3D world geometry with ZERO cartoon outlines.
import * as THREE from "three";

export function makeCanvasTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
  isColor = true
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("makeCanvasTexture: no 2D context");
  draw(ctx);
  const tex = new THREE.CanvasTexture(c);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Deep tropical night sky dome: indigo zenith, dusty teal horizon, faint village glow. */
export function buildNightSkyDome(radius = 70): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color("#050812") },
      uMid: { value: new THREE.Color("#0f1a35") },
      uHorizon: { value: new THREE.Color("#2a3a52") },
    },
    vertexShader: /* glsl */ `
      varying vec3 vPos;
      void main() {
        vPos = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      varying vec3 vPos;
      void main() {
        float h = clamp(vPos.y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.18, h));
        col = mix(col, uZenith, smoothstep(0.14, 0.6, h));
        // Sparse procedural stars
        vec3 p = floor(vPos * 160.0);
        float s = fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        float star = step(0.9965, s) * smoothstep(0.08, 0.3, h);
        col += vec3(star) * 0.9;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 24), mat);
}

/** Bright HDR full moon disc (blooms) plus a soft halo sprite. */
export function buildMoon(radius = 2.2, pos: [number, number, number] = [6, 18, -40]): THREE.Group {
  const g = new THREE.Group();
  const moonTex = makeCanvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = "#e9eef8";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "rgba(150,160,185,0.55)";
    for (const [x, y, r] of [
      [80, 90, 30],
      [160, 70, 18],
      [120, 170, 26],
      [190, 160, 14],
      [60, 180, 12],
    ]) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  const disc = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 28, 20),
    new THREE.MeshBasicMaterial({ map: moonTex, color: new THREE.Color(2.4, 2.5, 2.9) })
  );
  disc.position.set(...pos);
  g.add(disc);

  const haloTex = makeCanvasTexture(256, 256, (ctx) => {
    const gr = ctx.createRadialGradient(128, 128, 20, 128, 128, 128);
    gr.addColorStop(0, "rgba(200,215,255,0.55)");
    gr.addColorStop(0.4, "rgba(170,190,240,0.18)");
    gr.addColorStop(1, "rgba(150,170,230,0)");
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, 256, 256);
  });
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  halo.position.set(...pos);
  halo.scale.setScalar(radius * 7);
  g.add(halo);
  return g;
}

function frondTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(256, 64, (ctx) => {
    ctx.clearRect(0, 0, 256, 64);
    ctx.strokeStyle = "#3f5a30";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 32);
    ctx.lineTo(250, 32);
    ctx.stroke();
    ctx.fillStyle = "#35512a";
    for (let x = 10; x < 250; x += 9) {
      const len = 26 * (1 - Math.abs(x - 110) / 190);
      ctx.beginPath();
      ctx.moveTo(x, 32);
      ctx.lineTo(x + 11, 32 - len);
      ctx.lineTo(x + 5, 32);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, 32);
      ctx.lineTo(x + 11, 32 + len);
      ctx.lineTo(x + 5, 32);
      ctx.closePath();
      ctx.fill();
    }
  });
}

let sharedFrondTex: THREE.CanvasTexture | null = null;

/** Coconut palm: segmented leaning trunk + alpha-tested frond planes drooping from the crown. */
export function buildPalmTree(height = 6, lean = 0.12, seed = 1): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: "#5a4a3a", roughness: 0.92 });
  const segs = 6;
  let x = 0;
  let y = 0;
  for (let i = 0; i < segs; i++) {
    const segH = height / segs;
    const r0 = 0.16 - i * 0.012;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(r0 - 0.012, r0, segH, 10), trunkMat);
    seg.position.set(x, y + segH * 0.5, 0);
    seg.rotation.z = -lean * (0.6 + i * 0.15);
    seg.castShadow = true;
    g.add(seg);
    x += Math.sin(lean * (0.6 + i * 0.15)) * segH;
    y += Math.cos(lean * (0.6 + i * 0.15)) * segH;
  }
  if (!sharedFrondTex) sharedFrondTex = frondTexture();
  const frondMat = new THREE.MeshStandardMaterial({
    map: sharedFrondTex,
    transparent: true,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.85,
    color: "#7f9a63",
  });
  const n = 9;
  for (let i = 0; i < n; i++) {
    const frond = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), frondMat);
    frond.position.set(x, y, 0);
    const yaw = (i / n) * Math.PI * 2 + seed * 0.7;
    const pivot = new THREE.Group();
    pivot.position.set(x, y + 0.05, 0);
    frond.position.set(1.25, -0.2, 0);
    frond.rotation.z = -0.55 - ((i * 7) % 3) * 0.12;
    pivot.rotation.y = yaw;
    pivot.add(frond);
    frond.castShadow = true;
    g.add(pivot);
  }
  return g;
}

/** Distant Spanish-era stone church with bell tower and cross (dark silhouette under moonlight). */
export function buildChurchSilhouette(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: "#2b2f3a", roughness: 0.95 });
  const roofMat = new THREE.MeshStandardMaterial({ color: "#20232c", roughness: 0.95 });
  const nave = new THREE.Mesh(new THREE.BoxGeometry(6, 3.2, 10), mat);
  nave.position.set(0, 1.6, 0);
  g.add(nave);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0, 4.4, 2.2, 4, 1), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1, 1, 1.75);
  roof.position.set(0, 4.3, 0);
  g.add(roof);
  const tower = new THREE.Mesh(new THREE.BoxGeometry(2.2, 7.5, 2.2), mat);
  tower.position.set(-3.4, 3.75, 3.2);
  g.add(tower);
  const belfry = new THREE.Mesh(new THREE.CylinderGeometry(0, 1.7, 1.8, 4, 1), roofMat);
  belfry.rotation.y = Math.PI / 4;
  belfry.position.set(-3.4, 8.4, 3.2);
  g.add(belfry);
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, 0.12), mat);
  crossV.position.set(-3.4, 9.8, 3.2);
  g.add(crossV);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.12), mat);
  crossH.position.set(-3.4, 10.0, 3.2);
  g.add(crossH);
  const winMat = new THREE.MeshStandardMaterial({ color: "#2c2a26", emissive: "#f0b060", emissiveIntensity: 1.4 });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.4), winMat);
  win.position.set(0, 2.0, 5.02);
  g.add(win);
  return g;
}

/** Simple provincial house: plaster box + pitched corrugated roof + a dim lit window. */
export function buildVillageHouse(w = 4, h = 2.6, d = 4, lit = true): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: "#6f6a60", roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: "#3b3f48", roughness: 0.7, metalness: 0.35 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h * 0.5;
  body.castShadow = true;
  g.add(body);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0, w * 0.78, h * 0.55, 4, 1), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1, 1, d / w);
  roof.position.y = h + h * 0.27;
  g.add(roof);
  if (lit) {
    const win = new THREE.Mesh(
      new THREE.PlaneGeometry(0.7, 0.9),
      new THREE.MeshStandardMaterial({ color: "#3a2c1c", emissive: "#ffb860", emissiveIntensity: 2.2 })
    );
    win.position.set(0, h * 0.55, d * 0.5 + 0.01);
    g.add(win);
  }
  return g;
}

export interface WallClock {
  group: THREE.Group;
  hourHand: THREE.Mesh;
  minuteHand: THREE.Mesh;
  /** Set time (hours as float, e.g. 12.25 = 12:15). */
  setTime: (hours: number) => void;
}

/** Old round wooden wall clock with stained yellowed face (reads 12:15 by default). */
export function buildWallClock(radius = 0.42): WallClock {
  const group = new THREE.Group();
  const faceTex = makeCanvasTexture(512, 512, (ctx) => {
    const cx = 256;
    const cy = 256;
    const gr = ctx.createRadialGradient(cx, cy, 20, cx, cy, 250);
    gr.addColorStop(0, "#efe6cf");
    gr.addColorStop(0.75, "#d9c9a4");
    gr.addColorStop(1, "#b59e73");
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, 512, 512);
    // age stains
    ctx.fillStyle = "rgba(90,60,30,0.16)";
    for (const [x, y, r] of [
      [120, 150, 70],
      [360, 330, 90],
      [300, 120, 40],
    ]) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "#2a2420";
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const major = i % 5 === 0;
      ctx.lineWidth = major ? 6 : 2.5;
      const r0 = major ? 205 : 220;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * 236, cy + Math.sin(a) * 236);
      ctx.stroke();
    }
    ctx.fillStyle = "#1e1a18";
    ctx.font = "bold 54px 'DejaVu Serif', 'Liberation Serif', serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let h = 1; h <= 12; h++) {
      const a = (h / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.fillText(String(h), cx + Math.cos(a) * 168, cy + Math.sin(a) * 168);
    }
    // hairline cracks across the glass
    ctx.strokeStyle = "rgba(40,30,20,0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(60, 400);
    ctx.lineTo(210, 300);
    ctx.lineTo(260, 330);
    ctx.lineTo(420, 180);
    ctx.stroke();
  });
  const rimMat = new THREE.MeshStandardMaterial({ color: "#4a3320", roughness: 0.55 });
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.12, radius * 1.12, 0.07, 48), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.castShadow = true;
  group.add(rim);
  const face = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 48),
    new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.7 })
  );
  face.position.z = 0.036;
  group.add(face);
  const handMat = new THREE.MeshStandardMaterial({ color: "#15120f", roughness: 0.4, metalness: 0.5 });
  const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.035, radius * 0.56, 0.01), handMat);
  hourHand.geometry.translate(0, radius * 0.22, 0);
  hourHand.position.z = 0.045;
  group.add(hourHand);
  const minuteHand = new THREE.Mesh(new THREE.BoxGeometry(0.026, radius * 0.86, 0.01), handMat);
  minuteHand.geometry.translate(0, radius * 0.36, 0);
  minuteHand.position.z = 0.052;
  group.add(minuteHand);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 12), handMat);
  pin.rotation.x = Math.PI / 2;
  pin.position.z = 0.06;
  group.add(pin);
  const glass = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 1.02, 48),
    new THREE.MeshPhysicalMaterial({
      color: "#dfe8f0",
      transparent: true,
      opacity: 0.14,
      roughness: 0.08,
      clearcoat: 1,
      metalness: 0.1,
    })
  );
  glass.position.z = 0.068;
  group.add(glass);

  const setTime = (hours: number) => {
    const h = ((hours % 12) + 12) % 12;
    const m = (hours - Math.floor(hours)) * 60;
    hourHand.rotation.z = -(h / 12) * Math.PI * 2;
    minuteHand.rotation.z = -(m / 60) * Math.PI * 2;
  };
  setTime(12.25);
  return { group, hourHand, minuteHand, setTime };
}

/** Faint dark spiral stain seeping through plaster (the recurring mark). */
export function createSpiralStainTexture(size = 512, strength = 0.55): THREE.CanvasTexture {
  return makeCanvasTexture(size, size, (ctx) => {
    ctx.clearRect(0, 0, size, size);
    const cx = size / 2;
    const cy = size / 2;
    for (let pass = 0; pass < 3; pass++) {
      ctx.strokeStyle = `rgba(35, 25, 20, ${(strength * (0.18 + pass * 0.14)).toFixed(3)})`;
      ctx.lineWidth = 26 - pass * 7;
      ctx.lineCap = "round";
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 7; a += 0.08) {
        const r = 6 + a * (size * 0.0195) + Math.sin(a * 3.1) * 3;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (a === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });
}

/** Philippine flag on a brass-tipped wooden pole, resting against a wall. */
export function buildFlagOnPole(): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: "#6e4b2c", roughness: 0.6 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 2.3, 12), poleMat);
  pole.position.y = 1.15;
  pole.castShadow = true;
  g.add(pole);
  const finial = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 14, 10),
    new THREE.MeshStandardMaterial({ color: "#d1a83c", metalness: 0.85, roughness: 0.3 })
  );
  finial.position.y = 2.33;
  g.add(finial);
  const flagTex = makeCanvasTexture(256, 160, (ctx) => {
    ctx.fillStyle = "#1f4fb2";
    ctx.fillRect(0, 0, 256, 80);
    ctx.fillStyle = "#c8282e";
    ctx.fillRect(0, 80, 256, 80);
    ctx.fillStyle = "#f3f1ea";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(118, 80);
    ctx.lineTo(0, 160);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#e8c23a";
    ctx.beginPath();
    ctx.arc(42, 80, 16, 0, Math.PI * 2);
    ctx.fill();
    for (const [x, y] of [
      [14, 14],
      [14, 146],
      [96, 80],
    ]) {
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  // Flag hangs limp (folded drape) along the pole
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 1.05, 4, 10),
    new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.8 })
  );
  const pos = flag.geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setZ(i, Math.sin(x * 14) * 0.03 + Math.cos(pos.getY(i) * 9) * 0.02);
  }
  flag.geometry.computeVertexNormals();
  flag.rotation.z = -0.08;
  flag.position.set(0.2, 1.72, 0);
  flag.castShadow = true;
  g.add(flag);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.06, 16), poleMat);
  base.position.y = 0.03;
  g.add(base);
  return g;
}

/** Yellowed paper texture with handwritten-style text lines. */
export function createPaperTexture(
  w: number,
  h: number,
  lines: Array<{ text: string; x: number; y: number; size?: number; color?: string; strike?: boolean; font?: string }>,
  spiralAt?: [number, number, number]
): THREE.CanvasTexture {
  return makeCanvasTexture(w, h, (ctx) => {
    const gr = ctx.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, "#e6d9b6");
    gr.addColorStop(1, "#c9b78c");
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(110,80,40,0.12)";
    for (let i = 0; i < 40; i++) {
      const x = (i * 97) % w;
      const y = (i * 61) % h;
      ctx.beginPath();
      ctx.arc(x, y, 10 + (i % 5) * 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(90,70,50,0.28)";
    ctx.lineWidth = 1.5;
    for (let y = 70; y < h; y += 44) {
      ctx.beginPath();
      ctx.moveTo(30, y);
      ctx.lineTo(w - 30, y);
      ctx.stroke();
    }
    ctx.textBaseline = "alphabetic";
    for (const l of lines) {
      ctx.fillStyle = l.color ?? "#2b2219";
      ctx.font = l.font ?? `${l.size ?? 30}px 'DejaVu Serif', 'Liberation Serif', serif`;
      ctx.textAlign = "left";
      ctx.fillText(l.text, l.x, l.y);
      if (l.strike) {
        const m = ctx.measureText(l.text);
        ctx.strokeStyle = l.color ?? "#2b2219";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(l.x - 4, l.y - (l.size ?? 30) * 0.32);
        ctx.lineTo(l.x + m.width + 4, l.y - (l.size ?? 30) * 0.36);
        ctx.stroke();
      }
    }
    if (spiralAt) {
      const [sx, sy, sr] = spiralAt;
      ctx.strokeStyle = "rgba(40,28,20,0.85)";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 6; a += 0.12) {
        const r = 1 + (a / (Math.PI * 6)) * sr;
        const x = sx + Math.cos(a) * r;
        const y = sy + Math.sin(a) * r;
        if (a === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });
}

/** Warm practical bulb: small emissive sphere + point light. */
export function buildBareBulb(color = "#ffc27a", intensity = 9, distance = 7): THREE.Group {
  const g = new THREE.Group();
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 14, 10),
    new THREE.MeshStandardMaterial({ color: "#fff2dc", emissive: color, emissiveIntensity: 5.5 })
  );
  g.add(bulb);
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, 0.6, 6),
    new THREE.MeshStandardMaterial({ color: "#1c1a18" })
  );
  cord.position.y = 0.32;
  g.add(cord);
  const pt = new THREE.PointLight(color, intensity, distance, 1.7);
  pt.position.y = -0.04;
  g.add(pt);
  return g;
}
