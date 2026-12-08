// Procedural painted photographs for "Ang Barangay na Nakalimot — Bahagi 3".
// Every photo is a Canvas2D texture mapped onto a thin 3D photo prop (PBR paper, no world ink).
// Figures inside photos use the same 2D character language (white oval heads, dark outlines, pill torsos).

export type Rand = () => number;
export function mulberry(seed: number): Rand {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mk(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
}

const HAND_FONT = "'DejaVu Serif', 'Liberation Serif', Georgia, serif";

interface MiniOpts {
  hair?: "short" | "long_bangs" | "bald" | "cap";
  shirt?: string;
  skin?: string;
  ink?: string;
  face?: "neutral" | "stare" | "smile" | "none";
  shorts?: boolean;
  lookX?: number;
}

/** A small 2D figure in the house style (bean head, outline, pill torso, stick legs). Anchor = feet. */
export function drawMini(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, o: MiniOpts = {}) {
  const ink = o.ink ?? "#151518";
  const skin = o.skin ?? "#f2efe8";
  const hw = 26 * s;
  const hh = 23 * s;
  const tw = hw * 1.4;
  const th = hh * 2.3;
  const legH = 30 * s;
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = ink;
  // legs
  ctx.lineWidth = 3.2 * s;
  ctx.beginPath();
  ctx.moveTo(x - 7 * s, y - legH);
  ctx.lineTo(x - 8 * s, y);
  ctx.lineTo(x - 15 * s, y + 2 * s);
  ctx.moveTo(x + 7 * s, y - legH);
  ctx.lineTo(x + 8 * s, y);
  ctx.lineTo(x + 15 * s, y + 2 * s);
  ctx.stroke();
  // long hair back
  const hy = y - legH - th - hh * 0.75;
  if (o.hair === "long_bangs") {
    ctx.fillStyle = "#1c1a1c";
    ctx.beginPath();
    ctx.moveTo(x - hw * 0.95, hy - hh * 0.4);
    ctx.quadraticCurveTo(x - hw * 1.25, hy + hh * 1.4, x - hw * 1.05, hy + hh * 2.1);
    ctx.lineTo(x + hw * 1.05, hy + hh * 2.1);
    ctx.quadraticCurveTo(x + hw * 1.25, hy + hh * 1.4, x + hw * 0.95, hy - hh * 0.4);
    ctx.closePath();
    ctx.fill();
  }
  // torso pill
  ctx.lineWidth = 2.6 * s;
  ctx.fillStyle = o.shirt ?? "#e9e6df";
  ctx.beginPath();
  ctx.roundRect(x - tw / 2, y - legH - th, tw, th, tw * 0.45);
  ctx.fill();
  ctx.stroke();
  if (o.shorts) {
    ctx.fillStyle = "#3b3a3a";
    ctx.fillRect(x - tw / 2 + 2 * s, y - legH - th * 0.28, tw - 4 * s, th * 0.24);
  }
  // arms
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(x - tw * 0.45, y - legH - th * 0.8);
  ctx.lineTo(x - tw * 0.62, y - legH - th * 0.25);
  ctx.moveTo(x + tw * 0.45, y - legH - th * 0.8);
  ctx.lineTo(x + tw * 0.62, y - legH - th * 0.25);
  ctx.stroke();
  // head
  ctx.lineWidth = 2.8 * s;
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(x, hy, hw, hh, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // hair
  ctx.fillStyle = "#1c1a1c";
  if (o.hair === "short" || o.hair === undefined) {
    ctx.beginPath();
    ctx.ellipse(x, hy, hw * 1.03, hh * 1.03, 0, Math.PI * 1.05, Math.PI * 1.95);
    ctx.quadraticCurveTo(x, hy - hh * 0.25, x - hw, hy - hh * 0.2);
    ctx.fill();
  } else if (o.hair === "long_bangs") {
    ctx.beginPath();
    ctx.ellipse(x, hy, hw * 1.05, hh * 1.08, 0, Math.PI * 1.0, Math.PI * 2.0);
    ctx.lineTo(x + hw * 0.8, hy - hh * 0.15);
    ctx.lineTo(x - hw * 0.8, hy - hh * 0.15);
    ctx.closePath();
    ctx.fill();
  } else if (o.hair === "cap") {
    ctx.fillStyle = "#2a2a30";
    ctx.beginPath();
    ctx.ellipse(x, hy - hh * 0.35, hw * 1.05, hh * 0.75, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - hw * 1.15, hy - hh * 0.4, hw * 2.3, 4 * s);
  }
  // face
  const lx = (o.lookX ?? 0) * 3 * s;
  ctx.fillStyle = ink;
  if (o.face !== "none") {
    const eyeR = o.face === "stare" ? 3.8 * s : 2.6 * s;
    for (const ex of [-8 * s, 8 * s]) {
      ctx.beginPath();
      ctx.arc(x + ex + lx, hy + 2 * s, eyeR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    if (o.face === "smile") ctx.arc(x + lx, hy + 8 * s, 6 * s, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (o.face === "stare") {
      ctx.moveTo(x - 4 * s + lx, hy + 13 * s);
      ctx.lineTo(x + 4 * s + lx, hy + 13 * s);
    } else {
      ctx.moveTo(x - 5 * s + lx, hy + 12 * s);
      ctx.lineTo(x + 5 * s + lx, hy + 12 * s);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** Aging pass: tone (sepia / bw / faded colour), grain, vignette, scratches, wear, border. */
function agePhoto(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  r: Rand,
  tone: "sepia" | "bw" | "faded",
  border = 34,
  wet = false
) {
  const img = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const y = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
    const n = (r() - 0.5) * 26;
    if (tone === "sepia") {
      d[i] = Math.min(255, y * 1.02 + 22 + n);
      d[i + 1] = Math.min(255, y * 0.9 + 12 + n);
      d[i + 2] = Math.min(255, y * 0.7 + n);
    } else if (tone === "bw") {
      const v = y * 0.92 + 14 + n;
      d[i] = v + 4;
      d[i + 1] = v + 2;
      d[i + 2] = v - 3;
    } else {
      d[i] = Math.min(255, d[i] * 0.78 + 42 + n);
      d[i + 1] = Math.min(255, d[i + 1] * 0.74 + 30 + n);
      d[i + 2] = Math.min(255, d[i + 2] * 0.6 + 22 + n);
    }
  }
  ctx.putImageData(img, 0, 0);
  // vignette
  const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.7);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(30,18,8,0.55)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);
  // scratches + dust
  ctx.strokeStyle = "rgba(255,248,230,0.35)";
  for (let i = 0; i < 26; i++) {
    ctx.lineWidth = 0.6 + r() * 1.4;
    const x0 = r() * w;
    const y0 = r() * h;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(x0 + (r() - 0.5) * 80, y0 + r() * 60, x0 + (r() - 0.5) * 160, y0 + r() * 140);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(20,12,6,0.5)";
  for (let i = 0; i < 160; i++) {
    ctx.beginPath();
    ctx.arc(r() * w, r() * h, r() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // crease
  ctx.strokeStyle = "rgba(255,250,236,0.45)";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  const cy = h * (0.3 + r() * 0.4);
  ctx.moveTo(0, cy);
  ctx.bezierCurveTo(w * 0.3, cy + 20, w * 0.6, cy - 25, w, cy + 8);
  ctx.stroke();
  if (wet) {
    for (let i = 0; i < 9; i++) {
      const x0 = r() * w;
      const len = h * (0.25 + r() * 0.6);
      const g = ctx.createLinearGradient(x0, 0, x0, len);
      g.addColorStop(0, "rgba(10,14,20,0.55)");
      g.addColorStop(1, "rgba(10,14,20,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x0 - 5 - r() * 8, 0, 10 + r() * 16, len);
    }
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = `rgba(40,32,24,${0.25 + r() * 0.25})`;
      ctx.beginPath();
      ctx.ellipse(r() * w, r() * h, 30 + r() * 70, 20 + r() * 50, r() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // white deckled border
  ctx.fillStyle = tone === "faded" ? "#f1ece1" : "#ece3cf";
  ctx.fillRect(0, 0, w, border);
  ctx.fillRect(0, h - border, w, border);
  ctx.fillRect(0, 0, border, h);
  ctx.fillRect(w - border, 0, border, h);
  ctx.strokeStyle = "rgba(90,70,40,0.35)";
  ctx.lineWidth = 2;
  ctx.strokeRect(border, border, w - border * 2, h - border * 2);
  // edge wear
  ctx.fillStyle = "rgba(120,92,52,0.35)";
  for (let i = 0; i < 70; i++) {
    const side = Math.floor(r() * 4);
    const t = r();
    const px = side === 0 ? t * w : side === 1 ? w - r() * 8 : side === 2 ? t * w : r() * 8;
    const py = side === 0 ? r() * 8 : side === 1 ? t * h : side === 2 ? h - r() * 8 : t * h;
    ctx.fillRect(px, py, 3 + r() * 9, 2 + r() * 5);
  }
}

function sky(ctx: CanvasRenderingContext2D, w: number, h: number, top: string, bot: string) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, top);
  g.addColorStop(1, bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function tree(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, c: string, r: Rand) {
  ctx.fillStyle = c;
  ctx.fillRect(x - 5 * s, y - 70 * s, 10 * s, 70 * s);
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.arc(x + (r() - 0.5) * 70 * s, y - 80 * s - r() * 60 * s, (22 + r() * 22) * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function palm(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, c: string) {
  ctx.strokeStyle = c;
  ctx.lineCap = "round";
  ctx.lineWidth = 7 * s;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 18 * s, y - 80 * s, x + 6 * s, y - 160 * s);
  ctx.stroke();
  ctx.lineWidth = 5 * s;
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI + (i / 6) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(x + 6 * s, y - 160 * s);
    ctx.quadraticCurveTo(
      x + 6 * s + Math.cos(a) * 40 * s,
      y - 175 * s + Math.sin(a) * 30 * s,
      x + 6 * s + Math.cos(a) * 75 * s,
      y - 140 * s + Math.sin(a) * 10 * s
    );
    ctx.stroke();
  }
}

/** Archimedean spiral path centred at (cx, cy) drawn up to progress p (0..1). */
export function spiral(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  maxR: number,
  turns: number,
  p: number,
  color: string,
  width: number
) {
  if (p <= 0) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.beginPath();
  const steps = Math.floor(600 * p) + 2;
  const thMax = turns * Math.PI * 2 * p;
  for (let i = 0; i <= steps; i++) {
    const th = (i / steps) * thMax;
    const rr = (th / (turns * Math.PI * 2)) * maxR;
    const x = cx + Math.cos(th) * rr;
    const y = cy + Math.sin(th) * rr * 0.92;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- childhood snapshot (Frank alone)
export function paintChildPhoto(): HTMLCanvasElement {
  const W = 900;
  const H = 640;
  const [c, ctx] = mk(W, H);
  const r = mulberry(21);
  sky(ctx, W, H, "#8fb3d6", "#e8dcc0");
  // nipa house + yard
  ctx.fillStyle = "#8a6a45";
  ctx.fillRect(470, 230, 330, 200);
  ctx.fillStyle = "#6b5236";
  ctx.beginPath();
  ctx.moveTo(440, 240);
  ctx.lineTo(635, 130);
  ctx.lineTo(830, 240);
  ctx.fill();
  ctx.fillStyle = "#3a2d20";
  ctx.fillRect(560, 300, 70, 130);
  ctx.fillRect(680, 280, 70, 60);
  tree(ctx, 180, 420, 1.3, "#4c6a3a", r);
  ctx.fillStyle = "#b9a477";
  ctx.fillRect(0, 420, W, H - 420);
  // kid Frank (left) and an EMPTY place beside him with only a faint shadow
  drawMini(ctx, 330, 520, 2.1, { hair: "short", shirt: "#d65a4a", shorts: true, face: "smile", lookX: 0.4 });
  // the missing girl's shadow on the ground and a ghost-faint outline
  ctx.fillStyle = "rgba(40,30,20,0.45)";
  ctx.beginPath();
  ctx.ellipse(545, 528, 70, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(60,45,35,0.16)";
  ctx.beginPath();
  ctx.ellipse(520, 330, 46, 42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(492, 372, 56, 120);
  agePhoto(ctx, W, H, r, "faded", 30);
  ctx.fillStyle = "#ff8a2a";
  ctx.font = `bold 34px 'DejaVu Sans Mono', monospace`;
  ctx.fillText("'09 4 12", W - 210, H - 56);
  return c;
}

// ---------------------------------------------------------------- 1974 class photo (front)
export interface ClassPhotoState {
  thirteen: boolean;
  spiral: number; // 0..1
}

export function paintClassPhoto(ctx: CanvasRenderingContext2D, W: number, H: number, st: ClassPhotoState) {
  const r = mulberry(1974);
  sky(ctx, W, H, "#9a9a9a", "#d9d9d9");
  // faint spiral in the sky (always there, faint)
  spiral(ctx, W * 0.5, H * 0.16, 110, 4, 1, "rgba(40,40,40,0.35)", 6);
  // school + bell tower
  ctx.fillStyle = "#cfcfcf";
  ctx.fillRect(250, 170, 700, 330);
  ctx.fillStyle = "#8d8d8d";
  ctx.beginPath();
  ctx.moveTo(220, 180);
  ctx.lineTo(600, 90);
  ctx.lineTo(980, 180);
  ctx.fill();
  ctx.fillStyle = "#b7b7b7";
  ctx.fillRect(540, 40, 120, 160);
  ctx.fillStyle = "#6d6d6d";
  ctx.beginPath();
  ctx.moveTo(530, 45);
  ctx.lineTo(600, -10);
  ctx.lineTo(670, 45);
  ctx.fill();
  ctx.fillStyle = "#3c3c3c";
  for (let i = 0; i < 6; i++) ctx.fillRect(290 + i * 110, 230, 55, 80);
  tree(ctx, 110, 520, 1.6, "#5b5b5b", r);
  tree(ctx, 1110, 520, 1.5, "#626262", r);
  ctx.fillStyle = "#a9a9a9";
  ctx.fillRect(0, 520, W, H - 520);
  // back row (6) then front row (6)
  const backY = 600;
  const frontY = 760;
  const backXs = [280, 400, 520, 680, 800, 940];
  const frontXs = [250, 380, 510, 640, 770, 900];
  backXs.forEach((x, i) => {
    const last = i === backXs.length - 1;
    drawMini(ctx, x, backY, 1.75, {
      hair: last ? "long_bangs" : i % 2 ? "short" : "short",
      shirt: "#efefef",
      face: last ? "stare" : "neutral",
      lookX: last ? 0 : (r() - 0.5) * 0.8,
    });
  });
  frontXs.forEach((x, i) => {
    drawMini(ctx, x, frontY, 1.8, {
      hair: i === 1 || i === 4 ? "long_bangs" : "short",
      shirt: "#f4f4f4",
      shorts: i % 2 === 0,
      face: "neutral",
      lookX: (r() - 0.5) * 0.6,
    });
  });
  // the Mela look-alike's eyebrow scar (tiny)
  ctx.strokeStyle = "#202020";
  ctx.lineWidth = 2;
  const mx = backXs[5];
  const mHeadY = backY - 30 * 1.75 - 23 * 1.75 * 2.3 - 23 * 1.75 * 0.75;
  ctx.beginPath();
  ctx.moveTo(mx + 9, mHeadY - 9);
  ctx.lineTo(mx + 15, mHeadY - 3);
  ctx.stroke();

  // 13th person: pale face between back-row 3 and 4, looking straight at us, ring around head
  if (st.thirteen) {
    const fx = 600;
    const fy = 405;
    ctx.fillStyle = "rgba(240,240,240,0.92)";
    ctx.strokeStyle = "#111";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(fx, fy, 40, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#050505";
    for (const ex of [-13, 13]) {
      ctx.beginPath();
      ctx.arc(fx + ex, fy + 2, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(fx - 6, fy + 20);
    ctx.lineTo(fx + 6, fy + 20);
    ctx.stroke();
    // ring
    ctx.strokeStyle = "rgba(20,20,20,0.8)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(fx, fy, 58, 54, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // date
  ctx.fillStyle = "#1b1b1b";
  ctx.font = `italic 54px ${HAND_FONT}`;
  ctx.fillText("1974", W - 210, H - 62);
  agePhoto(ctx, W, H, r, "bw", 36);
  // the spreading spiral, drawn AFTER aging so it sits on the paper surface
  if (st.spiral > 0) {
    spiral(ctx, W * 0.5, H * 0.47, Math.hypot(W, H) * 0.55, 7, st.spiral, "rgba(12,10,10,0.85)", 4.5);
  }
}

// ---------------------------------------------------------------- generic handwritten backs
export function paintPhotoBack(
  W: number,
  H: number,
  seed: number,
  lines: Array<{ text: string; size: number; weight?: string; color?: string; x?: number; y: number; italic?: boolean; center?: boolean }>,
  wet = false
): HTMLCanvasElement {
  const [c, ctx] = mk(W, H);
  const r = mulberry(seed);
  ctx.fillStyle = "#e7dcc4";
  ctx.fillRect(0, 0, W, H);
  // paper fibre + foxing
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = `rgba(110,85,50,${r() * 0.08})`;
    ctx.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 2);
  }
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = `rgba(150,105,50,${0.08 + r() * 0.12})`;
    ctx.beginPath();
    ctx.arc(r() * W, r() * H, 6 + r() * 26, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.textBaseline = "middle";
  for (const L of lines) {
    ctx.save();
    ctx.fillStyle = L.color ?? "rgba(40,36,48,0.78)";
    ctx.font = `${L.italic === false ? "" : "italic "}${L.weight ?? "400"} ${L.size}px ${HAND_FONT}`;
    ctx.textAlign = L.center ? "center" : "left";
    ctx.translate(L.center ? W / 2 : L.x ?? 60, L.y);
    ctx.rotate((r() - 0.5) * 0.04);
    ctx.fillText(L.text, 0, 0);
    ctx.restore();
  }
  if (wet) {
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = `rgba(70,58,40,${0.12 + r() * 0.16})`;
      ctx.beginPath();
      ctx.ellipse(r() * W, r() * H, 40 + r() * 90, 30 + r() * 60, r() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.7);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(90,60,20,0.35)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
  return c;
}

export function paintClassBack(): HTMLCanvasElement {
  const names = [
    "Rosario D.", "Tomas B.", "Ligaya M.", "Ernesto C.", "Delia P.", "Romeo S.",
    "Nena A.", "Isidro V.", "Corazon T.", "Lito G.", "Pilar R.",
  ];
  const lines = names.map((n, i) => ({
    text: n,
    size: 30,
    x: i < 6 ? 290 : 640,
    y: 120 + (i % 6) * 50,
  }));
  return paintPhotoBack(1200, 860, 74, [
    { text: "Ika-6 na Baitang — 1974", size: 38, y: 60, center: true },
    ...lines,
    { text: "MELA", size: 170, weight: "700", color: "rgba(25,18,22,0.95)", y: 560, italic: false, center: true },
    { text: "Siya ang unang bumalik.", size: 56, color: "rgba(110,16,16,0.88)", y: 730, center: true },
  ]);
}

// ---------------------------------------------------------------- wet night photo of the hall
export function paintWetPhoto(): HTMLCanvasElement {
  const W = 900;
  const H = 640;
  const [c, ctx] = mk(W, H);
  const r = mulberry(333);
  sky(ctx, W, H, "#0d1220", "#1d2433");
  // facade
  ctx.fillStyle = "#3f4650";
  ctx.fillRect(90, 150, 720, 420);
  ctx.fillStyle = "#2a2f37";
  ctx.fillRect(70, 130, 760, 34);
  // lit window
  const wx = 360;
  const wy = 250;
  const ww = 300;
  const wh = 230;
  ctx.fillStyle = "#e9e2b8";
  ctx.fillRect(wx, wy, ww, wh);
  // Mela & Frank inside, looking DOWN (at the box)
  drawMini(ctx, wx + 105, wy + wh + 70, 1.6, { hair: "short", shirt: "#c9c4b4", face: "neutral" });
  drawMini(ctx, wx + 195, wy + wh + 70, 1.5, { hair: "long_bangs", shirt: "#eeeeee", face: "neutral" });
  // third person: tall dark silhouette standing right behind them
  ctx.fillStyle = "rgba(14,12,16,0.92)";
  ctx.beginPath();
  ctx.ellipse(wx + 150, wy + 62, 34, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(wx + 118, wy + 88, 64, 150, 26);
  ctx.fill();
  ctx.fillStyle = "rgba(245,245,240,0.95)";
  for (const ex of [-9, 9]) {
    ctx.beginPath();
    ctx.arc(wx + 150 + ex, wy + 64, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // window frame
  ctx.strokeStyle = "#1a1d22";
  ctx.lineWidth = 12;
  ctx.strokeRect(wx, wy, ww, wh);
  ctx.beginPath();
  ctx.moveTo(wx + ww / 2, wy);
  ctx.lineTo(wx + ww / 2, wy + wh);
  ctx.stroke();
  // door (dark)
  ctx.fillStyle = "#1d2026";
  ctx.fillRect(150, 300, 120, 270);
  // street + lamp glow
  ctx.fillStyle = "#14161b";
  ctx.fillRect(0, 570, W, 70);
  const lg = ctx.createRadialGradient(780, 90, 4, 780, 90, 160);
  lg.addColorStop(0, "rgba(255,190,110,0.9)");
  lg.addColorStop(1, "rgba(255,160,80,0)");
  ctx.fillStyle = lg;
  ctx.fillRect(0, 0, W, H);
  agePhoto(ctx, W, H, r, "faded", 30, true);
  return c;
}

export function paintWetBack(): HTMLCanvasElement {
  return paintPhotoBack(
    900,
    640,
    909,
    [
      { text: "HUWAG NINYONG", size: 56, weight: "700", color: "rgba(30,20,24,0.9)", y: 220, italic: false, center: true },
      { text: "BILANGIN ANG MGA", size: 56, weight: "700", color: "rgba(30,20,24,0.9)", y: 320, italic: false, center: true },
      { text: "TAO SA LARAWAN.", size: 56, weight: "700", color: "rgba(30,20,24,0.9)", y: 420, italic: false, center: true },
    ],
    true
  );
}

// ---------------------------------------------------------------- the future photo at the old well
export function paintWellPhoto(): HTMLCanvasElement {
  const W = 900;
  const H = 640;
  const [c, ctx] = mk(W, H);
  const r = mulberry(1209);
  sky(ctx, W, H, "#7f8a96", "#c7c2b4");
  spiral(ctx, 450, 110, 90, 4, 1, "rgba(40,40,46,0.45)", 5);
  palm(ctx, 120, 470, 1.4, "#3d4638");
  palm(ctx, 800, 470, 1.2, "#3d4638");
  ctx.fillStyle = "#857a64";
  ctx.fillRect(0, 460, W, H - 460);
  // stone well
  ctx.fillStyle = "#77736b";
  ctx.beginPath();
  ctx.roundRect(330, 330, 240, 150, 10);
  ctx.fill();
  ctx.strokeStyle = "#3b3833";
  ctx.lineWidth = 3;
  for (let row = 0; row < 4; row++) {
    for (let k = 0; k < 6; k++) {
      ctx.strokeRect(330 + k * 40 + (row % 2) * 20, 330 + row * 37, 40, 37);
    }
  }
  ctx.fillStyle = "#1c1a18";
  ctx.beginPath();
  ctx.ellipse(450, 332, 118, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#4a3b2a";
  ctx.fillRect(338, 190, 14, 145);
  ctx.fillRect(548, 190, 14, 145);
  ctx.fillRect(330, 182, 240, 16);
  drawMini(ctx, 230, 520, 1.9, { hair: "short", shirt: "#c4c0b2", face: "stare" });
  drawMini(ctx, 680, 520, 1.8, { hair: "long_bangs", shirt: "#ededed", face: "stare" });
  agePhoto(ctx, W, H, r, "faded", 30);
  ctx.fillStyle = "#ff8a2a";
  ctx.font = `bold 36px 'DejaVu Sans Mono', monospace`;
  ctx.fillText("12 09 2026", W - 270, H - 54);
  return c;
}

// ---------------------------------------------------------------- filler barangay photos (pista, binyag...)
export function paintFillerPhoto(seed: number): HTMLCanvasElement {
  const W = 640;
  const H = 460;
  const [c, ctx] = mk(W, H);
  const r = mulberry(seed);
  sky(ctx, W, H, "#a6a6a6", "#dedede");
  // banderitas
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = i % 2 ? "#7a7a7a" : "#cfcfcf";
    ctx.beginPath();
    const x = 20 + i * 44;
    ctx.moveTo(x, 60 + Math.sin(i) * 6);
    ctx.lineTo(x + 36, 60 + Math.sin(i + 1) * 6);
    ctx.lineTo(x + 18, 92);
    ctx.fill();
  }
  ctx.fillStyle = "#9a9a9a";
  ctx.fillRect(0, 330, W, H - 330);
  const n = 3 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) {
    drawMini(ctx, 90 + i * ((W - 180) / Math.max(1, n - 1)), 400, 1.1 + r() * 0.4, {
      hair: r() > 0.6 ? "long_bangs" : r() > 0.5 ? "cap" : "short",
      shirt: r() > 0.5 ? "#dcdcdc" : "#7c7c7c",
      face: r() > 0.5 ? "smile" : "neutral",
    });
  }
  agePhoto(ctx, W, H, r, r() > 0.5 ? "sepia" : "bw", 26);
  return c;
}

// ---------------------------------------------------------------- painted wall spiral stain (hall wall)
export function paintWallSpiral(): HTMLCanvasElement {
  const [c, ctx] = mk(512, 512);
  ctx.clearRect(0, 0, 512, 512);
  spiral(ctx, 256, 240, 200, 4.5, 1, "rgba(28,22,20,0.75)", 16);
  // drips
  const r = mulberry(55);
  for (let i = 0; i < 14; i++) {
    const x = 110 + r() * 290;
    const y = 300 + r() * 80;
    const g = ctx.createLinearGradient(x, y, x, y + 60 + r() * 120);
    g.addColorStop(0, "rgba(28,22,20,0.6)");
    g.addColorStop(1, "rgba(28,22,20,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x, y, 4 + r() * 5, 60 + r() * 120);
  }
  return c;
}

/** Notice board paper sheets / sign for the hall. */
export function paintSign(text: string, w = 1024, h = 192): HTMLCanvasElement {
  const [c, ctx] = mk(w, h);
  ctx.fillStyle = "#1f4f8a";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#f0e6c8";
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.fillStyle = "#f4ecd2";
  ctx.font = `bold ${Math.round(h * 0.42)}px 'DejaVu Sans', sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, w / 2, h / 2 + 4);
  return c;
}

export function paintCalendar(): HTMLCanvasElement {
  const [c, ctx] = mk(256, 360);
  ctx.fillStyle = "#f2eee4";
  ctx.fillRect(0, 0, 256, 360);
  ctx.fillStyle = "#b8322a";
  ctx.fillRect(0, 0, 256, 70);
  ctx.fillStyle = "#fff";
  ctx.font = "bold 34px 'DejaVu Sans', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("DISYEMBRE", 128, 46);
  ctx.fillStyle = "#333";
  ctx.font = "20px 'DejaVu Sans', sans-serif";
  for (let i = 0; i < 31; i++) {
    const col = (i + 1) % 7;
    const row = Math.floor((i + 1) / 7);
    ctx.fillText(String(i + 1), 24 + col * 35, 110 + row * 44);
  }
  ctx.strokeStyle = "#c22";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(24 + (9 % 7) * 35, 103 + Math.floor(9 / 7) * 44, 16, 0, Math.PI * 2);
  ctx.stroke();
  return c;
}

export function paintNotice(seed: number): HTMLCanvasElement {
  const [c, ctx] = mk(256, 330);
  const r = mulberry(seed);
  ctx.fillStyle = r() > 0.5 ? "#efe9da" : "#e8eef0";
  ctx.fillRect(0, 0, 256, 330);
  ctx.fillStyle = "#2a2a2a";
  ctx.font = "bold 26px 'DejaVu Sans', sans-serif";
  ctx.fillText(["PAALALA", "ABISO", "PULONG"][seed % 3], 22, 44);
  ctx.fillStyle = "#777";
  for (let i = 0; i < 9; i++) ctx.fillRect(22, 70 + i * 26, 160 + r() * 50, 8);
  return c;
}
