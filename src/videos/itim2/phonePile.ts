// 3D props for "Ang Lalaking May Dalang Itim na Plastik — Bahagi 2": the opened black bag full of
// identical cracked phones, phones laid on the wet concrete with taped paper date tags, the one
// ringing phone (tagged with tonight's date), and the phone in the narrator's hand showing the call
// screen. PBR only (no outlines): glossy glass screens, gunmetal bodies, matte paper tags.
import * as THREE from "three";
import { BAG_SPOT } from "../../scenes/environments/NightAlleyEnv";

function rand32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SW = 320;
const SH = 640;

function drawCrack(g: CanvasRenderingContext2D, color: string) {
  // spider crack in the top-right corner (every phone has the same one)
  g.save();
  g.strokeStyle = color;
  g.lineCap = "round";
  const cx = SW - 46;
  const cy = 58;
  const rays: Array<[number, number]> = [
    [SW + 4, 20],
    [SW + 6, 110],
    [SW - 120, 30],
    [SW - 150, 140],
    [SW - 60, 200],
    [SW - 10, -6],
  ];
  g.lineWidth = 2.6;
  for (const [x, y] of rays) {
    g.beginPath();
    g.moveTo(cx, cy);
    const mx = (cx + x) / 2 + (y - cy) * 0.08;
    const my = (cy + y) / 2 - (x - cx) * 0.08;
    g.quadraticCurveTo(mx, my, x, y);
    g.stroke();
  }
  g.lineWidth = 1.4;
  for (const r of [16, 30]) {
    g.beginPath();
    g.arc(cx, cy, r, Math.PI * 0.55, Math.PI * 1.25);
    g.stroke();
  }
  g.restore();
}

function makeDarkScreen(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = SW;
  c.height = SH;
  const g = c.getContext("2d")!;
  const gr = g.createLinearGradient(0, 0, SW, SH);
  gr.addColorStop(0, "#151a24");
  gr.addColorStop(1, "#05070b");
  g.fillStyle = gr;
  g.fillRect(0, 0, SW, SH);
  // faint diagonal reflection
  g.fillStyle = "rgba(160,180,210,0.07)";
  g.beginPath();
  g.moveTo(0, 220);
  g.lineTo(SW, 60);
  g.lineTo(SW, 140);
  g.lineTo(0, 300);
  g.fill();
  drawCrack(g, "rgba(215,225,240,0.75)");
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Call screen: "incoming" (ringing) or "active" with a running timer. */
function drawCallScreen(g: CanvasRenderingContext2D, mode: "incoming" | "active", seconds: number) {
  const gr = g.createLinearGradient(0, 0, 0, SH);
  gr.addColorStop(0, "#14435a");
  gr.addColorStop(1, "#061620");
  g.fillStyle = gr;
  g.fillRect(0, 0, SW, SH);
  g.textAlign = "center";
  g.fillStyle = "rgba(200,240,255,0.85)";
  g.font = "600 24px sans-serif";
  g.fillText(mode === "incoming" ? "Papasok na tawag" : "Konektado", SW / 2, 92);
  // avatar
  g.fillStyle = "rgba(190,230,250,0.25)";
  g.beginPath();
  g.arc(SW / 2, 196, 58, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "rgba(225,245,255,0.75)";
  g.beginPath();
  g.arc(SW / 2, 180, 22, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.ellipse(SW / 2, 232, 36, 20, 0, Math.PI, 0);
  g.fill();
  g.fillStyle = "#ffffff";
  g.font = "800 76px sans-serif";
  g.fillText("AKO", SW / 2, 340);
  g.fillStyle = "rgba(215,240,255,0.9)";
  g.font = "600 30px sans-serif";
  g.fillText("0917 482 1066", SW / 2, 390);
  if (mode === "active") {
    const mm = Math.floor(seconds / 60);
    const ss = Math.floor(seconds % 60);
    g.font = "600 34px sans-serif";
    g.fillStyle = "#9ff0c0";
    g.fillText(`${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`, SW / 2, 446);
    g.fillStyle = "#e0433a";
    g.beginPath();
    g.arc(SW / 2, 560, 38, 0, Math.PI * 2);
    g.fill();
  } else {
    g.fillStyle = "#e0433a";
    g.beginPath();
    g.arc(SW / 2 - 78, 560, 36, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#2fbf62";
    g.beginPath();
    g.arc(SW / 2 + 78, 560, 36, 0, Math.PI * 2);
    g.fill();
  }
  drawCrack(g, "rgba(10,30,45,0.9)");
}

function makeTagTexture(day: string, date: string, time: string, seed: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 384;
  c.height = 240;
  const g = c.getContext("2d")!;
  const r = rand32(seed);
  const pg = g.createLinearGradient(0, 0, 384, 240);
  pg.addColorStop(0, "#efe8d6");
  pg.addColorStop(1, "#d9d0b9");
  g.fillStyle = pg;
  g.fillRect(0, 0, 384, 240);
  // paper speckle
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(90,80,60,${0.04 + r() * 0.06})`;
    g.fillRect(r() * 384, r() * 240, 2, 2);
  }
  // masking tape strip across the top
  g.fillStyle = "rgba(214,196,150,0.85)";
  g.save();
  g.translate(192, 22);
  g.rotate((r() - 0.5) * 0.08);
  g.fillRect(-150, -20, 300, 40);
  g.restore();
  // ballpoint handwriting
  g.save();
  g.translate(192, 128);
  g.rotate((r() - 0.5) * 0.07);
  g.textAlign = "center";
  g.fillStyle = "#1d2a66";
  g.font = "italic 800 64px sans-serif";
  g.fillText(day, 0, 4);
  g.font = "italic 700 44px sans-serif";
  g.fillStyle = "#24316e";
  g.fillText(`${date}  ${time}`, 0, 70);
  g.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

interface TagSpec {
  day: string;
  date: string;
  time: string;
}

const PHONE_W = 0.074;
const PHONE_L = 0.154;
const PHONE_T = 0.009;

export interface PhonePileOpts {
  /** Show the opened bag (with phones in its mouth) instead of the tied one. */
  openBag: boolean;
  /** Show the phones laid out on the concrete. */
  spilled: boolean;
  /** Show the ringing phone sitting on top of the pile in the bag mouth. */
  ringInBag: boolean;
  /** 0..1 vibration of the ringing phone. */
  ringBuzz: number;
  /** 0..1 screen glow of the ringing phone. */
  ringGlow: number;
  /** Show the handheld phone (call screen) for the POV macro shot. */
  handPhone: boolean;
  /** Seconds the call has been connected (handheld screen timer). */
  callSeconds: number;
}

export interface PhonePile {
  group: THREE.Group;
  update: (frame: number, o: PhonePileOpts) => void;
  /** World positions of the hero tagged phones (for the macro shots). */
  spots: { lunes: THREE.Vector3; martes: THREE.Vector3; huwebes: THREE.Vector3; ring: THREE.Vector3; hand: THREE.Vector3 };
  dispose: () => void;
}

export function buildPhonePile(): PhonePile {
  const group = new THREE.Group();
  group.name = "itim2_phone_pile";
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(x: T) => {
    disposables.push(x);
    return x;
  };

  const bodyGeo = track(new THREE.BoxGeometry(PHONE_W, PHONE_T, PHONE_L));
  const screenGeo = track(new THREE.PlaneGeometry(PHONE_W - 0.006, PHONE_L - 0.008));
  const tagGeo = track(new THREE.PlaneGeometry(0.062, 0.039));
  const bodyMat = track(
    new THREE.MeshPhysicalMaterial({ color: "#2a2d34", metalness: 0.6, roughness: 0.32, clearcoat: 0.5, envMapIntensity: 1.2 })
  );
  const darkTex = track(makeDarkScreen());
  const darkScreenMat = track(
    new THREE.MeshPhysicalMaterial({ map: darkTex, roughness: 0.08, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: 1.6 })
  );

  const makePhone = (screenMat: THREE.Material, tag?: TagSpec, seed = 1): THREE.Group => {
    const p = new THREE.Group();
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.castShadow = true;
    body.receiveShadow = true;
    p.add(body);
    const scr = new THREE.Mesh(screenGeo, screenMat);
    scr.rotation.x = -Math.PI / 2;
    scr.position.y = PHONE_T / 2 + 0.0004;
    p.add(scr);
    if (tag) {
      const tex = track(makeTagTexture(tag.day, tag.date, tag.time, seed));
      const tm = track(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0, envMapIntensity: 0.5 }));
      const t = new THREE.Mesh(tagGeo, tm);
      t.rotation.x = -Math.PI / 2;
      t.rotation.z = (rand32(seed)() - 0.5) * 0.22;
      t.position.set(0, PHONE_T / 2 + 0.0009, 0.036);
      t.receiveShadow = true;
      p.add(t);
    }
    return p;
  };

  // ---------- open bag ----------
  const openBag = new THREE.Group();
  openBag.position.copy(BAG_SPOT);
  group.add(openBag);
  const prof: THREE.Vector2[] = [
    [0.0, 0.0],
    [0.16, 0.005],
    [0.25, 0.05],
    [0.285, 0.13],
    [0.27, 0.21],
    [0.235, 0.27],
    [0.215, 0.3],
    [0.235, 0.33],
    [0.27, 0.345],
    [0.3, 0.335],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const bagGeo = track(new THREE.LatheGeometry(prof, 64));
  {
    const pos = bagGeo.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const a = Math.atan2(v.z, v.x);
      const h = v.y;
      const k =
        1 +
        0.05 * Math.sin(a * 7 + h * 30) * Math.min(1, h * 5) +
        0.025 * Math.sin(a * 17 - h * 50) +
        (h > 0.29 ? 0.08 * Math.sin(a * 5 + 1.3) : 0);
      v.x *= k;
      v.z *= k;
      v.y += h > 0.3 ? 0.02 * Math.sin(a * 6) : 0;
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    bagGeo.computeVertexNormals();
  }
  const bagMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#0e0e12",
      roughness: 0.42,
      clearcoat: 0.6,
      clearcoatRoughness: 0.25,
      envMapIntensity: 1.1,
      side: THREE.DoubleSide,
    })
  );
  const bagMesh = new THREE.Mesh(bagGeo, bagMat);
  bagMesh.castShadow = true;
  bagMesh.receiveShadow = true;
  openBag.add(bagMesh);
  // dark fill just below the phones so the hollow never shows through
  const fill = new THREE.Mesh(track(new THREE.CircleGeometry(0.235, 32)), track(new THREE.MeshStandardMaterial({ color: "#050507", roughness: 1 })));
  fill.rotation.x = -Math.PI / 2;
  fill.position.y = 0.255;
  openBag.add(fill);
  // phones heaped in the mouth
  {
    const r = rand32(4242);
    for (let i = 0; i < 13; i++) {
      const ph = makePhone(darkScreenMat);
      const ang = r() * Math.PI * 2;
      const rad = r() * 0.15;
      ph.position.set(Math.cos(ang) * rad, 0.265 + r() * 0.05, Math.sin(ang) * rad);
      ph.rotation.set((r() - 0.5) * 0.9, r() * Math.PI * 2, (r() - 0.5) * 0.9);
      openBag.add(ph);
    }
  }

  // ---------- the ringing phone (top of the pile, tilted toward the narrator) ----------
  const ringTexCanvas = document.createElement("canvas");
  ringTexCanvas.width = SW;
  ringTexCanvas.height = SH;
  drawCallScreen(ringTexCanvas.getContext("2d")!, "incoming", 0);
  const ringTex = track(new THREE.CanvasTexture(ringTexCanvas));
  ringTex.colorSpace = THREE.SRGBColorSpace;
  ringTex.anisotropy = 8;
  const ringMat = track(
    new THREE.MeshStandardMaterial({ color: "#000000", emissive: "#ffffff", emissiveMap: ringTex, emissiveIntensity: 1.1, roughness: 0.3 })
  );
  const ringPhone = makePhone(ringMat, { day: "BIYERNES", date: "11/20", time: "10:00 PM" }, 77);
  const ringBase = new THREE.Vector3(BAG_SPOT.x + 0.02, 0.335, BAG_SPOT.z + 0.07);
  ringPhone.position.copy(ringBase);
  ringPhone.rotation.set(0.5, 0.15, 0.04);
  group.add(ringPhone);
  const ringLight = new THREE.PointLight("#9fe2ff", 0, 1.6, 2);
  ringLight.position.set(ringBase.x + 0.15, ringBase.y + 0.4, ringBase.z + 0.1);
  group.add(ringLight);

  // ---------- phones laid out on the concrete (right of the bag) ----------
  const spilled = new THREE.Group();
  group.add(spilled);
  const layout: Array<{ x: number; z: number; ry: number; tag: TagSpec }> = [
    { x: -0.02, z: -12.8, ry: 0.25, tag: { day: "LUNES", date: "11/16", time: "10:00 PM" } },
    { x: 0.16, z: -13.02, ry: -0.18, tag: { day: "MARTES", date: "11/17", time: "10:30 PM" } },
    { x: 0.0, z: -13.27, ry: 0.42, tag: { day: "HUWEBES", date: "11/19", time: "9:30 PM" } },
    { x: 0.32, z: -12.82, ry: 0.6, tag: { day: "BIYERNES", date: "11/13", time: "10:02 PM" } },
    { x: 0.3, z: -13.3, ry: -0.5, tag: { day: "MIYERKULES", date: "11/11", time: "10:31 PM" } },
    { x: 0.14, z: -12.6, ry: -0.1, tag: { day: "MARTES", date: "11/10", time: "9:58 PM" } },
    { x: -0.18, z: -12.62, ry: 0.85, tag: { day: "LUNES", date: "11/09", time: "10:00 PM" } },
    { x: 0.46, z: -13.08, ry: 0.15, tag: { day: "HUWEBES", date: "11/12", time: "10:04 PM" } },
  ];
  const heroPos: THREE.Vector3[] = [];
  layout.forEach((l, i) => {
    const ph = makePhone(darkScreenMat, l.tag, 100 + i * 17);
    ph.position.set(l.x, PHONE_T / 2 + 0.002, l.z);
    ph.rotation.y = l.ry;
    spilled.add(ph);
    heroPos.push(ph.position.clone());
  });

  // ---------- handheld phone (POV macro: the call is connected) ----------
  const handCanvas = document.createElement("canvas");
  handCanvas.width = SW;
  handCanvas.height = SH;
  const handCtx = handCanvas.getContext("2d")!;
  drawCallScreen(handCtx, "active", 0);
  const handTex = track(new THREE.CanvasTexture(handCanvas));
  handTex.colorSpace = THREE.SRGBColorSpace;
  handTex.anisotropy = 8;
  const handMat = track(
    new THREE.MeshStandardMaterial({ color: "#000000", emissive: "#ffffff", emissiveMap: handTex, emissiveIntensity: 1.0, roughness: 0.3 })
  );
  const handPhone = makePhone(handMat);
  const handPos = new THREE.Vector3(BAG_SPOT.x, 0.86, BAG_SPOT.z + 0.42);
  handPhone.position.copy(handPos);
  // screen faces the narrator (+z), tipped back a little
  handPhone.rotation.set(Math.PI / 2 - 0.45, 0, 0);
  group.add(handPhone);
  const handLight = new THREE.PointLight("#9fe2ff", 0, 1.2, 2);
  handLight.position.set(handPos.x + 0.2, handPos.y + 0.35, handPos.z - 0.1);
  group.add(handLight);
  let lastSec = -1;

  const update = (frame: number, o: PhonePileOpts) => {
    openBag.visible = o.openBag;
    spilled.visible = o.spilled;
    ringPhone.visible = o.ringInBag;
    ringLight.visible = o.ringInBag;
    if (o.ringInBag) {
      const b = o.ringBuzz;
      const j = (k: number) => Math.sin(frame * k) * b;
      ringPhone.position.set(ringBase.x + j(9.7) * 0.004, ringBase.y + Math.abs(j(14.1)) * 0.003, ringBase.z + j(7.9) * 0.003);
      ringPhone.rotation.set(0.5 + j(12.3) * 0.03, 0.15 + j(6.1) * 0.05, 0.04);
      ringMat.emissiveIntensity = 0.2 + 0.95 * o.ringGlow;
      ringLight.intensity = 0.35 * o.ringGlow;
    }
    handPhone.visible = o.handPhone;
    handLight.visible = o.handPhone;
    if (o.handPhone) {
      handLight.intensity = 0.25;
      const sec = Math.floor(o.callSeconds);
      if (sec !== lastSec) {
        lastSec = sec;
        drawCallScreen(handCtx, "active", sec);
        handTex.needsUpdate = true;
      }
    }
  };

  return {
    group,
    update,
    spots: { lunes: heroPos[0], martes: heroPos[1], huwebes: heroPos[2], ring: ringBase.clone(), hand: handPos.clone() },
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
