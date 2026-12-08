// Crisp high-DPI 2D facial expressions, mustaches/facial hair, and lip-sync phonemes.
// Follows the viral clean look: NO blush circles, NO eye catchlights on standard eyes, bold readable lines.
import { ExpressionName, FacialHairKind, Phoneme, RIG_METRICS as M } from "./types";

const INK = M.OUTLINE_COLOR;
const MOUTH_DARK = "#521E28";
const TONGUE_PINK = "#E56D78";
const WHITE = "#FFFFFF";
const STAR_GOLD = "#FFE670";

function drawTaperedBrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  w1: number,
  w2: number
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(x1 + nx * w1 * 0.5, y1 + ny * w1 * 0.5);
  ctx.lineTo(x2 + nx * w2 * 0.5, y2 + ny * w2 * 0.5);
  ctx.lineTo(x2 - nx * w2 * 0.5, y2 - ny * w2 * 0.5);
  ctx.lineTo(x1 - nx * w1 * 0.5, y1 - ny * w1 * 0.5);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.arc(x1, y1, w1 * 0.5, 0, Math.PI * 2);
  ctx.arc(x2, y2, w2 * 0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawSpiral(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, turns: number, rot: number) {
  ctx.beginPath();
  const steps = 64;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = rot + t * turns * Math.PI * 2;
    const rr = r * t;
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

export { drawSpiral };

function drawFourPointStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, outerR: number, innerR: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function drawFacialHair(
  ctx: CanvasRenderingContext2D,
  kind: FacialHairKind,
  mx: number,
  my: number,
  color: string,
  u: number
) {
  if (kind === "none") return;
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2 * u;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  if (kind === "mustache_bushy") {
    // Classic rounded walrus/sheriff mustache sitting cleanly over the upper lip
    ctx.beginPath();
    ctx.moveTo(mx - 22 * u, my + 3 * u);
    ctx.bezierCurveTo(mx - 24 * u, my - 12 * u, mx - 6 * u, my - 15 * u, mx, my - 9 * u);
    ctx.bezierCurveTo(mx + 6 * u, my - 15 * u, mx + 24 * u, my - 12 * u, mx + 22 * u, my + 3 * u);
    ctx.quadraticCurveTo(mx + 10 * u, my - 2 * u, mx, my + 1 * u);
    ctx.quadraticCurveTo(mx - 10 * u, my - 2 * u, mx - 22 * u, my + 3 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Subtle vertical hair tick details inside mustache
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1.6 * u;
    for (const dx of [-12, -5, 5, 12]) {
      ctx.beginPath();
      ctx.moveTo(mx + dx * u, my - 9 * u);
      ctx.lineTo(mx + dx * 1.08 * u, my - 2 * u);
      ctx.stroke();
    }
  } else if (kind === "mustache_handlebar") {
    ctx.beginPath();
    ctx.moveTo(mx, my - 7 * u);
    ctx.bezierCurveTo(mx + 12 * u, my - 13 * u, mx + 26 * u, my - 2 * u, mx + 30 * u, my - 9 * u);
    ctx.bezierCurveTo(mx + 33 * u, my - 1 * u, mx + 18 * u, my + 6 * u, mx, my - 1 * u);
    ctx.bezierCurveTo(mx - 18 * u, my + 6 * u, mx - 33 * u, my - 1 * u, mx - 30 * u, my - 9 * u);
    ctx.bezierCurveTo(mx - 26 * u, my - 2 * u, mx - 12 * u, my - 13 * u, mx, my - 7 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (kind === "mustache_chevron") {
    ctx.beginPath();
    ctx.moveTo(mx - 19 * u, my + 1 * u);
    ctx.lineTo(mx - 14 * u, my - 9 * u);
    ctx.quadraticCurveTo(mx, my - 12 * u, mx + 14 * u, my - 9 * u);
    ctx.lineTo(mx + 19 * u, my + 1 * u);
    ctx.quadraticCurveTo(mx, my - 4 * u, mx - 19 * u, my + 1 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (kind === "beard_full") {
    ctx.beginPath();
    ctx.arc(mx, my - 8 * u, 42 * u, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.quadraticCurveTo(mx, my + 16 * u, mx + 40 * u, my - 1 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawOpenDMouth(
  ctx: CanvasRenderingContext2D,
  mx: number,
  my: number,
  rx: number,
  ry: number,
  u: number,
  withTongue: boolean
) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(mx, my, rx, ry, 0, 0, Math.PI);
  ctx.closePath();
  ctx.fillStyle = MOUTH_DARK;
  ctx.fill();

  // Clip interior for crisp white teeth bar + tongue
  ctx.save();
  ctx.clip();
  ctx.fillStyle = WHITE;
  ctx.fillRect(mx - rx - 2, my - 1, rx * 2 + 4, 4.4 * u);
  if (withTongue) {
    ctx.fillStyle = TONGUE_PINK;
    ctx.beginPath();
    ctx.ellipse(mx + 2 * u, my + ry * 0.72, rx * 0.48, ry * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.4 * u;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.ellipse(mx, my, rx, ry, 0, 0, Math.PI);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

export function drawFace2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  opts: {
    expression: ExpressionName;
    phoneme: Phoneme;
    facing: -1 | 0 | 1;
    lookX: number;
    lookY: number;
    blink: boolean;
    browBounce: number;
    hasBrimHat: boolean;
    facialHair: FacialHairKind;
    facialHairColor: string;
    browScar?: boolean;
    foreheadWound?: boolean;
  }
) {
  const u = M.HEAD_W / 100; // 2.46 design px per % of head width
  const shiftX = opts.facing * 9.5 * u;
  const fx = cx + shiftX;
  const ey = cy - 1.5 * u;
  const eyeSpacing = opts.expression === "surprised_wide" ? 13.5 * u : 14.5 * u;
  const browBaseY = ey - (opts.hasBrimHat ? 12.6 : 16.5) * u - opts.browBounce * 4.0 * u;
  const lw = 3.9 * u;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // ---------------- EYES & BROWS ----------------
  for (const side of [-1, 1] as const) {
    const ex = fx + side * eyeSpacing;
    const lx = ex + opts.lookX * 3.2 * u;
    const ly = ey + opts.lookY * 2.2 * u;

    if (opts.blink) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(ex - 8.5 * u, ey);
      ctx.lineTo(ex + 8.5 * u, ey);
      ctx.stroke();
    } else {
      switch (opts.expression) {
        case "deadpan_half_lid":
        case "skeptical_smirk": {
          // Iconic flat upper eyelid bar + dark half-disc underneath (matches viral reference!)
          ctx.fillStyle = INK;
          ctx.beginPath();
          ctx.ellipse(lx, ly - 0.8 * u, 7.2 * u, 6.6 * u, 0, 0, Math.PI);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = INK;
          ctx.lineWidth = lw;
          ctx.beginPath();
          ctx.moveTo(ex - 9.4 * u, ey - 1.2 * u);
          ctx.lineTo(ex + 9.4 * u, ey - 1.2 * u);
          ctx.stroke();
          break;
        }
        case "angry_furrow": {
          // Narrowed fierce lidded eye tilted inward
          ctx.fillStyle = INK;
          ctx.beginPath();
          ctx.ellipse(lx, ly + 0.5 * u, 6.8 * u, 6.0 * u, 0, 0, Math.PI);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = INK;
          ctx.lineWidth = lw * 1.05;
          ctx.beginPath();
          ctx.moveTo(ex - side * 9.5 * u, ey + 2.2 * u);
          ctx.lineTo(ex + side * 9.5 * u, ey - 2.6 * u);
          ctx.stroke();
          break;
        }
        case "happy_mustache_laugh":
        case "warm_smile": {
          // Expressive joyful upward arc (^ ^)
          ctx.strokeStyle = INK;
          ctx.lineWidth = lw * 1.1;
          ctx.beginPath();
          ctx.ellipse(ex, ey + 4 * u, 8.2 * u, 6.8 * u, 0, Math.PI * 1.12, Math.PI * 1.88);
          ctx.stroke();
          break;
        }
        case "starry_excited_grin": {
          // Big dark oval eye with bright 4-point golden star sparkle inside!
          ctx.fillStyle = INK;
          ctx.beginPath();
          ctx.ellipse(lx, ly, 8.6 * u, 10.2 * u, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = STAR_GOLD;
          drawFourPointStar(ctx, lx, ly - 0.5 * u, 7.6 * u, 2.5 * u);
          ctx.fillStyle = WHITE;
          drawFourPointStar(ctx, lx, ly - 0.5 * u, 4.4 * u, 1.5 * u);
          break;
        }
        case "worried_grimace": {
          // Compact tense oval dots slightly squinted
          ctx.fillStyle = INK;
          ctx.beginPath();
          ctx.ellipse(lx, ly, 4.8 * u, 6.4 * u, 0, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case "spiral_eyes": {
          // Uncanny copy: no dark pupils, only two slowly turning spiral marks inside white sclera discs
          ctx.fillStyle = WHITE;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 3.0 * u;
          ctx.beginPath();
          ctx.arc(ex, ey, 10.8 * u, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.lineWidth = 2.3 * u;
          drawSpiral(ctx, ex, ey, 8.6 * u, 2.6, side * 1.3 + opts.lookX * 6);
          break;
        }
        case "creepy_wide_smile": {
          // Wide unblinking stare: white sclera, tiny pinprick pupils
          ctx.fillStyle = WHITE;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 3.0 * u;
          ctx.beginPath();
          ctx.ellipse(ex, ey, 10.4 * u, 9.4 * u, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = INK;
          ctx.beginPath();
          ctx.arc(lx, ly, 1.7 * u, 0, Math.PI * 2);
          ctx.fill();
          // hollow under-eye bags
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.5 * u;
          ctx.beginPath();
          ctx.ellipse(ex, ey + 12.5 * u, 7.5 * u, 2.6 * u, 0, 0.15 * Math.PI, 0.85 * Math.PI);
          ctx.stroke();
          break;
        }
        case "surprised_wide": {
          // Big wide white sclera circles with bold outline and focused pupils
          ctx.fillStyle = WHITE;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 3.2 * u;
          ctx.beginPath();
          ctx.arc(ex, ey, 11.2 * u, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = INK;
          ctx.beginPath();
          ctx.arc(lx, ly, 3.6 * u, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
      }
    }

    // Eyebrows (tapered thick-to-thin strokes)
    let innerOff = 0;
    let outerOff = -1;
    if (opts.expression === "deadpan_half_lid") {
      innerOff = side === 1 ? -1.5 : 0.5;
      outerOff = side === 1 ? -1.5 : 0.2;
    } else if (opts.expression === "skeptical_smirk") {
      innerOff = side === 1 ? -4.5 : 1.0;
      outerOff = side === 1 ? -3.0 : -0.5;
    } else if (opts.expression === "angry_furrow") {
      innerOff = 6.2;
      outerOff = -3.8;
    } else if (opts.expression === "happy_mustache_laugh" || opts.expression === "warm_smile") {
      innerOff = -3.2;
      outerOff = -1.6;
    } else if (opts.expression === "starry_excited_grin") {
      innerOff = -5.5;
      outerOff = -3.0;
    } else if (opts.expression === "worried_grimace") {
      innerOff = -4.2;
      outerOff = 3.2;
    } else if (opts.expression === "surprised_wide") {
      innerOff = -7.0;
      outerOff = -5.5;
    } else if (opts.expression === "spiral_eyes") {
      innerOff = -1.0;
      outerOff = -1.0;
    } else if (opts.expression === "creepy_wide_smile") {
      innerOff = -6.0;
      outerOff = -4.2;
    }

    drawTaperedBrow(
      ctx,
      ex - side * 8.6 * u,
      browBaseY + innerOff * u,
      ex + side * 8.6 * u,
      browBaseY + outerOff * u,
      4.9 * u,
      2.6 * u
    );

    // Fresh forehead cut above the screen-right brow (drawn once, on the right-side pass)
    if (opts.foreheadWound && side === 1) {
      const wx = ex - 2.0 * u;
      const wy = browBaseY - 9.0 * u;
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = "#141418";
      ctx.lineWidth = 3.4 * u;
      ctx.beginPath();
      ctx.moveTo(wx - 5.0 * u, wy + 1.6 * u);
      ctx.quadraticCurveTo(wx, wy - 1.4 * u, wx + 5.2 * u, wy + 0.6 * u);
      ctx.stroke();
      ctx.strokeStyle = "#C4262E";
      ctx.lineWidth = 2.0 * u;
      ctx.stroke();
      ctx.fillStyle = "#B01F27";
      ctx.beginPath();
      ctx.ellipse(wx + 1.2 * u, wy + 3.4 * u, 0.9 * u, 1.8 * u, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Story identity mark: small pale diagonal scar notch cutting through the screen-left eyebrow
    if (opts.browScar && side === -1) {
      const scx = ex - side * 3.5 * u;
      const scy = browBaseY + (innerOff + outerOff) * 0.5 * u + 1.0 * u;
      ctx.save();
      ctx.strokeStyle = "#FCFBFA";
      ctx.lineWidth = 1.9 * u;
      ctx.beginPath();
      ctx.moveTo(scx - 1.4 * u, scy - 2.8 * u);
      ctx.lineTo(scx + 1.4 * u, scy + 2.8 * u);
      ctx.stroke();
      ctx.strokeStyle = "#C98088";
      ctx.lineWidth = 0.9 * u;
      ctx.beginPath();
      ctx.moveTo(scx - 1.7 * u, scy - 1.2 * u);
      ctx.lineTo(scx + 1.0 * u, scy + 4.6 * u);
      ctx.stroke();
      ctx.restore();
    }
  }

  // ---------------- MOUTH & PHONEMES ----------------
  const mx = cx + shiftX * 1.1;
  const my = cy + 20.5 * u;
  const mw = 4.0 * u;

  // Draw mouth first, then mustache over upper lip so laughing/speaking mouths pop out naturally under it!
  if (opts.phoneme !== "rest") {
    if (opts.phoneme === "A") {
      drawOpenDMouth(ctx, mx, my - 2 * u, 13.5 * u, 10.5 * u, u, true);
    } else if (opts.phoneme === "E") {
      // Wide crisp teeth grin rectangle
      ctx.fillStyle = WHITE;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.3 * u;
      ctx.beginPath();
      ctx.roundRect(mx - 14 * u, my - 4.8 * u, 28 * u, 9.6 * u, 4 * u);
      ctx.fill();
      ctx.stroke();
    } else if (opts.phoneme === "O") {
      ctx.fillStyle = MOUTH_DARK;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5 * u;
      ctx.beginPath();
      ctx.ellipse(mx, my + 1.5 * u, 8.2 * u, 10.2 * u, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (opts.phoneme === "M") {
      ctx.strokeStyle = INK;
      ctx.lineWidth = mw;
      ctx.beginPath();
      ctx.moveTo(mx - 9.5 * u, my);
      ctx.quadraticCurveTo(mx, my + 1.2 * u, mx + 9.5 * u, my);
      ctx.stroke();
    }
  } else {
    switch (opts.expression) {
      case "deadpan_half_lid": {
        ctx.strokeStyle = INK;
        ctx.lineWidth = mw;
        ctx.beginPath();
        ctx.moveTo(mx - 7.5 * u, my + 0.5 * u);
        ctx.lineTo(mx + 7.5 * u, my - 1.2 * u);
        ctx.stroke();
        break;
      }
      case "skeptical_smirk": {
        ctx.strokeStyle = INK;
        ctx.lineWidth = mw;
        ctx.beginPath();
        ctx.moveTo(mx - 8 * u, my + 1 * u);
        ctx.quadraticCurveTo(mx + 2 * u, my + 2.5 * u, mx + 9.5 * u, my - 3.2 * u);
        ctx.stroke();
        break;
      }
      case "angry_furrow": {
        ctx.strokeStyle = INK;
        ctx.lineWidth = mw;
        ctx.beginPath();
        ctx.ellipse(mx, my + 5.5 * u, 9.5 * u, 4.8 * u, 0, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        break;
      }
      case "happy_mustache_laugh": {
        drawOpenDMouth(ctx, mx, my - 0.5 * u, 16.5 * u, 12.2 * u, u, true);
        break;
      }
      case "starry_excited_grin": {
        drawOpenDMouth(ctx, mx, my - 2 * u, 17.5 * u, 12.5 * u, u, true);
        break;
      }
      case "warm_smile": {
        ctx.strokeStyle = INK;
        ctx.lineWidth = mw;
        ctx.beginPath();
        ctx.ellipse(mx, my - 3.5 * u, 10.5 * u, 6.2 * u, 0, Math.PI * 0.14, Math.PI * 0.86);
        ctx.stroke();
        break;
      }
      case "worried_grimace": {
        // Gritted wavy/boxy grimace teeth + sweat drop
        ctx.fillStyle = WHITE;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.2 * u;
        ctx.beginPath();
        ctx.roundRect(mx - 14.5 * u, my - 4.8 * u, 29 * u, 9.6 * u, 4.5 * u);
        ctx.fill();
        ctx.stroke();
        ctx.lineWidth = 1.9 * u;
        for (const k of [-7.5, 0, 7.5]) {
          ctx.beginPath();
          ctx.moveTo(mx + k * u, my - 4.6 * u);
          ctx.lineTo(mx + k * u, my + 4.6 * u);
          ctx.stroke();
        }
        // Subtle blue sweat drop at temple
        const sx = cx + (opts.facing <= 0 ? 35 : -35) * u;
        const sy = cy - 16 * u;
        ctx.fillStyle = "#9CD6FF";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4 * u;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 7.5 * u);
        ctx.quadraticCurveTo(sx + 5.5 * u, sy + 1 * u, sx, sy + 6.5 * u);
        ctx.quadraticCurveTo(sx - 5.5 * u, sy + 1 * u, sx, sy - 7.5 * u);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }
      case "spiral_eyes": {
        ctx.strokeStyle = INK;
        ctx.lineWidth = mw * 0.9;
        ctx.beginPath();
        ctx.moveTo(mx - 6.5 * u, my);
        ctx.lineTo(mx + 6.5 * u, my);
        ctx.stroke();
        break;
      }
      case "creepy_wide_smile": {
        // Too-wide crescent grin packed with flat teeth, corners hooked up toward the cheeks
        ctx.fillStyle = WHITE;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.3 * u;
        ctx.beginPath();
        ctx.moveTo(mx - 27 * u, my - 7 * u);
        ctx.quadraticCurveTo(mx, my + 3 * u, mx + 27 * u, my - 7 * u);
        ctx.quadraticCurveTo(mx, my + 20 * u, mx - 27 * u, my - 7 * u);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.lineWidth = 1.7 * u;
        for (const k of [-16, -8, 0, 8, 16]) {
          ctx.beginPath();
          ctx.moveTo(mx + k * u, my - 1.5 * u + Math.abs(k) * -0.18 * u);
          ctx.lineTo(mx + k * u, my + 8.5 * u - Math.abs(k) * 0.32 * u);
          ctx.stroke();
        }
        ctx.lineWidth = 2.6 * u;
        for (const sd of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(mx + sd * 27 * u, my - 7 * u);
          ctx.lineTo(mx + sd * 30.5 * u, my - 11 * u);
          ctx.stroke();
        }
        break;
      }
      case "surprised_wide": {
        ctx.fillStyle = MOUTH_DARK;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.4 * u;
        ctx.beginPath();
        ctx.ellipse(mx, my + 2 * u, 8.5 * u, 11 * u, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }
    }
  }

  // Facial hair (happy_mustache_laugh guarantees a crisp expressive mustache even if none set!)
  const activeFacialHair: FacialHairKind =
    opts.facialHair !== "none"
      ? opts.facialHair
      : opts.expression === "happy_mustache_laugh"
      ? "mustache_bushy"
      : "none";
  if (activeFacialHair !== "none") {
    drawFacialHair(ctx, activeFacialHair, mx, my - 2.5 * u, opts.facialHairColor, u);
  }

  ctx.restore();
}
