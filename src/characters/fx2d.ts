// Crisp outlined 2D cartoon gag effects for character cards: hair fire, smoke wisps, soot smudges, water drench.
// Drawn on the character's own 2D canvas (characters + small held props are the ONLY things that get ink outlines).
import { CharacterFX, RIG_METRICS as M } from "./types";

const INK = M.OUTLINE_COLOR;
const OW = M.OUTLINE_W;

function flameTongue(ctx: CanvasRenderingContext2D, x: number, baseY: number, w: number, h: number, lean: number) {
  ctx.beginPath();
  ctx.moveTo(x - w * 0.5, baseY);
  ctx.bezierCurveTo(x - w * 0.62, baseY - h * 0.45, x - w * 0.1 + lean * 0.4, baseY - h * 0.62, x + lean, baseY - h);
  ctx.bezierCurveTo(x + w * 0.15 + lean * 0.5, baseY - h * 0.6, x + w * 0.66, baseY - h * 0.42, x + w * 0.5, baseY);
  ctx.closePath();
}

/** Dark soot smudges across cheeks & forehead after a strike. */
export function drawSoot(ctx: CanvasRenderingContext2D, hx: number, hy: number) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(hx, hy, M.HEAD_RX - 4, M.HEAD_RY - 4, 0, 0, Math.PI * 2);
  ctx.clip();
  const spots: Array<[number, number, number, number, number]> = [
    [-62, 34, 30, 15, 0.3],
    [58, 40, 26, 13, -0.2],
    [20, -62, 34, 12, 0.1],
    [-30, -48, 16, 8, -0.4],
    [78, -10, 14, 9, 0.6],
  ];
  for (const [dx, dy, rx, ry, rot] of spots) {
    const g = ctx.createRadialGradient(hx + dx, hy + dy, 1, hx + dx, hy + dy, rx);
    g.addColorStop(0, "rgba(46,40,44,0.5)");
    g.addColorStop(1, "rgba(46,40,44,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(hx + dx, hy + dy, rx, ry, rot, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Hair fire, smoke wisps and water drench anchored at the crown (topX, topY) in head space. */
export function drawCharacterFX(ctx: CanvasRenderingContext2D, topX: number, topY: number, fx: CharacterFX) {
  const ph = fx.phase ?? 0;
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // 1. Smoke wisps (soft gray puffs with thin ink outline, rising & drifting)
  const smoke = Math.max(0, Math.min(1, fx.smoke ?? 0));
  if (smoke > 0.02) {
    for (let i = 0; i < 4; i++) {
      const life = ((ph * 0.035 + i * 0.25) % 1 + 1) % 1;
      const px = topX + (i % 2 ? 26 : -22) + Math.sin(ph * 0.11 + i * 1.7) * 18 + life * 30;
      const py = topY - 10 - life * 170;
      const r = (14 + life * 30) * smoke;
      ctx.globalAlpha = (1 - life) * 0.85 * smoke;
      ctx.fillStyle = "#b9b6b8";
      ctx.strokeStyle = "#3a383e";
      ctx.lineWidth = OW * 0.45;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.arc(px + r * 0.8, py + r * 0.2, r * 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // 2. Hair fire (three flickering outlined tongues: orange shell + yellow core)
  const fire = Math.max(0, Math.min(1, fx.hairFire ?? 0));
  if (fire > 0.02) {
    const tongues: Array<[number, number, number]> = [
      [-58, 0.72, 0.0],
      [0, 1.0, 1.3],
      [56, 0.8, 2.6],
      [-26, 0.62, 3.7],
      [30, 0.66, 4.4],
    ];
    for (const [dx, hs, off] of tongues) {
      const flick = 0.82 + 0.18 * Math.sin(ph * 0.9 + off) + 0.08 * Math.sin(ph * 2.3 + off * 2.0);
      const h = 150 * hs * fire * flick;
      const w = 64 * (0.7 + 0.3 * hs) * (0.6 + 0.4 * fire);
      const lean = Math.sin(ph * 0.6 + off) * 16;
      ctx.fillStyle = "#ff6a1c";
      ctx.strokeStyle = INK;
      ctx.lineWidth = OW * 0.72;
      flameTongue(ctx, topX + dx, topY + 22, w, h, lean);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffd447";
      flameTongue(ctx, topX + dx, topY + 18, w * 0.52, h * 0.58, lean * 0.6);
      ctx.fill();
    }
  }

  // 3. Water drench: chunky outlined blue stream pouring from above + splash droplets
  const drench = Math.max(0, Math.min(1, fx.drench ?? 0));
  if (drench > 0.02) {
    const streamTop = topY - 260;
    ctx.fillStyle = "#59b6ff";
    ctx.strokeStyle = INK;
    ctx.lineWidth = OW * 0.6;
    const sw = 34 * drench;
    ctx.beginPath();
    ctx.moveTo(topX - sw * 0.5 + 20, streamTop);
    ctx.quadraticCurveTo(topX - sw, topY - 90, topX - sw * 1.2, topY + 10);
    ctx.lineTo(topX + sw * 1.2, topY + 10);
    ctx.quadraticCurveTo(topX + sw, topY - 90, topX + sw * 0.5 + 20, streamTop);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const life = ((ph * 0.09 + i / 7) % 1 + 1) % 1;
      const ang = -Math.PI * 0.5 + (i - 3) * 0.42;
      const dist = 40 + life * 120;
      const dx = Math.cos(ang) * dist * 1.4;
      const dy = topY + 10 - Math.sin(-ang) * dist * 0.5 + life * life * 160;
      ctx.globalAlpha = (1 - life) * drench;
      ctx.beginPath();
      ctx.ellipse(topX + dx, dy, 9, 13, ang + Math.PI * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}
