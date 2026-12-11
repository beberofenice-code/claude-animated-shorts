// High-DPI 2D Outfit, Hair Dome, Hat, Eyewear & Held Prop vector library.
// Every silhouette carries a bold uniform #141418 outline matching the character head and torso.
import {
  CharacterAppearance,
  EyewearKind,
  HairKind,
  HatKind,
  HeldPropKind,
  LightShading2D,
  RIG_METRICS as M,
} from "./types";

const INK = M.OUTLINE_COLOR;
const OW = M.OUTLINE_W;

function shadeHex(hex: string, factor: number): string {
  const n = parseInt(hex.replace("#", ""), 16);
  const r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * factor)));
  const b = Math.max(0, Math.min(255, Math.round((n & 255) * factor)));
  return `rgb(${r},${g},${b})`;
}

/**
 * Draw detailed 2D outfit inside the ALREADY-CLIPPED pill torso rectangle
 * [tx - tw/2 .. tx + tw/2, ty .. ty + th].
 */
export function drawOutfitDetails(
  ctx: CanvasRenderingContext2D,
  app: CharacterAppearance,
  tx: number,
  ty: number,
  tw: number,
  th: number,
  facing: -1 | 0 | 1
) {
  const shift = facing * 10;
  const cx = tx + shift;
  const primary = app.outfitColor;
  const secondary = app.outfitSecondary ?? shadeHex(primary, 0.72);
  const accent = app.outfitAccent ?? "#E4B94A";
  const thinInk = OW * 0.42;

  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  switch (app.outfit) {
    case "collared_shirt": {
      // Crisp shirt placket
      ctx.strokeStyle = INK;
      ctx.lineWidth = thinInk;
      ctx.beginPath();
      ctx.moveTo(cx, ty + 28);
      ctx.lineTo(cx, ty + th - 64);
      ctx.stroke();

      // Left & right pointed shirt collar flaps directly under chin
      ctx.fillStyle = shadeHex(primary, 1.12);
      ctx.strokeStyle = INK;
      ctx.lineWidth = thinInk;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx, ty + 30);
        ctx.lineTo(cx + s * 36, ty + 14);
        ctx.lineTo(cx + s * 44, ty + 52);
        ctx.lineTo(cx + s * 10, ty + 58);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Buttons down placket
      ctx.fillStyle = "#F2EFE9";
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(cx + 8, ty + 78 + i * 34, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Chest pocket
      const px = cx - 44 * (facing >= 0 ? 1 : -1);
      ctx.fillStyle = shadeHex(primary, 0.92);
      ctx.beginPath();
      ctx.roundRect(px - 17, ty + 78, 34, 34, 4);
      ctx.fill();
      ctx.stroke();

      // Belt & buckle near bottom of pill torso
      const by = ty + th - 68;
      ctx.fillStyle = "#2A201A";
      ctx.fillRect(tx - tw, by, tw * 2, 24);
      ctx.strokeStyle = INK;
      ctx.lineWidth = thinInk;
      ctx.beginPath();
      ctx.moveTo(tx - tw, by);
      ctx.lineTo(tx + tw, by);
      ctx.moveTo(tx - tw, by + 24);
      ctx.lineTo(tx + tw, by + 24);
      ctx.stroke();

      // Metallic belt buckle
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(cx - 17, by - 4, 34, 32, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#2A201A";
      ctx.fillRect(cx - 7, by + 5, 14, 14);
      break;
    }

    case "sheriff_uniform": {
      // Lower darker uniform trousers strip below duty belt
      const by = ty + th - 70;
      ctx.fillStyle = secondary;
      ctx.fillRect(tx - tw, by + 22, tw * 2, 85);

      // Dark necktie centered under collar
      ctx.fillStyle = "#222630";
      ctx.strokeStyle = INK;
      ctx.lineWidth = thinInk;
      ctx.beginPath();
      ctx.moveTo(cx - 8, ty + 28);
      ctx.lineTo(cx + 8, ty + 28);
      ctx.lineTo(cx + 12, ty + 140);
      ctx.lineTo(cx, ty + 158);
      ctx.lineTo(cx - 12, ty + 140);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Uniform collar flaps
      ctx.fillStyle = shadeHex(primary, 1.08);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx, ty + 32);
        ctx.lineTo(cx + s * 42, ty + 14);
        ctx.lineTo(cx + s * 50, ty + 54);
        ctx.lineTo(cx + s * 14, ty + 62);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Dual buttoned breast pockets
      for (const s of [-1, 1]) {
        const px = cx + s * 42;
        ctx.fillStyle = shadeHex(primary, 0.9);
        ctx.beginPath();
        ctx.roundRect(px - 22, ty + 82, 44, 44, 5);
        ctx.fill();
        ctx.stroke();
        // Scalloped pocket flap
        ctx.fillStyle = shadeHex(primary, 1.04);
        ctx.beginPath();
        ctx.moveTo(px - 22, ty + 82);
        ctx.lineTo(px + 22, ty + 82);
        ctx.lineTo(px + 22, ty + 96);
        ctx.lineTo(px, ty + 104);
        ctx.lineTo(px - 22, ty + 96);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Gold pocket button
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(px, ty + 96, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Gold 6-point sheriff star badge above left pocket!
      const bx = cx + 40;
      const byBadge = ty + 66;
      ctx.fillStyle = accent;
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const r = i % 2 === 0 ? 15 : 7.5;
        const a = (i * Math.PI) / 6 - Math.PI / 2;
        const x = bx + Math.cos(a) * r;
        const y = byBadge + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Heavy leather duty belt & brass buckle
      ctx.fillStyle = "#241914";
      ctx.fillRect(tx - tw, by, tw * 2, 26);
      ctx.beginPath();
      ctx.moveTo(tx - tw, by);
      ctx.lineTo(tx + tw, by);
      ctx.moveTo(tx - tw, by + 26);
      ctx.lineTo(tx + tw, by + 26);
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(cx - 20, by - 4, 40, 34, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#241914";
      ctx.fillRect(cx - 8, by + 5, 16, 16);
      break;
    }

    case "suit_waistcoat": {
      // Inner crisp white dress shirt V
      ctx.fillStyle = "#FAF8F4";
      ctx.strokeStyle = INK;
      ctx.lineWidth = thinInk;
      ctx.beginPath();
      ctx.moveTo(cx - 34, ty + 14);
      ctx.lineTo(cx + 34, ty + 14);
      ctx.lineTo(cx, ty + 124);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Waistcoat V-vest inside suit jacket
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.moveTo(cx - 42, ty + 68);
      ctx.lineTo(cx, ty + 114);
      ctx.lineTo(cx + 42, ty + 68);
      ctx.lineTo(cx + 46, ty + th - 26);
      ctx.lineTo(cx - 46, ty + th - 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Necktie / cravat
      ctx.fillStyle = "#8C2232";
      ctx.beginPath();
      ctx.moveTo(cx - 9, ty + 28);
      ctx.lineTo(cx + 9, ty + 28);
      ctx.lineTo(cx + 12, ty + 96);
      ctx.lineTo(cx, ty + 112);
      ctx.lineTo(cx - 12, ty + 96);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Suit jacket lapels
      ctx.fillStyle = shadeHex(primary, 0.84);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + s * 34, ty + 14);
        ctx.lineTo(cx + s * 56, ty + 54);
        ctx.lineTo(cx + s * 40, ty + 76);
        ctx.lineTo(cx + s * 52, ty + 94);
        ctx.lineTo(cx + s * 22, ty + 148);
        ctx.lineTo(cx + s * 10, ty + 128);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Gold waistcoat buttons
      ctx.fillStyle = accent;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(cx, ty + 132 + i * 28, 4.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Curved gold pocket watch chain!
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(cx, ty + 160);
      ctx.quadraticCurveTo(cx + 26, ty + 188, cx + 48, ty + 174);
      ctx.stroke();

      // Metallic lapel pin
      ctx.fillStyle = accent;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx + 38, ty + 68, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case "hospital_gown": {
      // Subtle geometric hospital diamond/cross print across gown
      ctx.fillStyle = shadeHex(primary, 0.84);
      for (let row = 0; row < 5; row++) {
        for (let col = -2; col <= 2; col++) {
          const px = tx + col * 36 + (row % 2) * 18;
          const py = ty + 48 + row * 40;
          ctx.beginPath();
          ctx.moveTo(px, py - 8);
          ctx.lineTo(px + 8, py);
          ctx.lineTo(px, py + 8);
          ctx.lineTo(px - 8, py);
          ctx.closePath();
          ctx.fill();
        }
      }
      // Soft neckline binding
      ctx.strokeStyle = shadeHex(primary, 0.65);
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(cx, ty + 18, 46, 26, 0, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = thinInk;
      ctx.stroke();
      break;
    }

    case "flight_attendant": {
      // 1970s airline cabin-crew jacket: white blouse V, knotted neck scarf, gold wings badge, two buttons
      ctx.fillStyle = "#FAF8F4";
      ctx.strokeStyle = INK;
      ctx.lineWidth = thinInk;
      ctx.beginPath();
      ctx.moveTo(cx - 40, ty + 12);
      ctx.lineTo(cx + 40, ty + 12);
      ctx.lineTo(cx, ty + 112);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(cx - 30, ty + 18);
      ctx.quadraticCurveTo(cx, ty + 44, cx + 30, ty + 18);
      ctx.lineTo(cx + 12, ty + 50);
      ctx.lineTo(cx + 22, ty + 86);
      ctx.lineTo(cx + 4, ty + 60);
      ctx.lineTo(cx - 12, ty + 84);
      ctx.lineTo(cx - 8, ty + 50);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = shadeHex(primary, 0.82);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + s * 40, ty + 12);
        ctx.lineTo(cx + s * 62, ty + 64);
        ctx.lineTo(cx + s * 8, ty + 128);
        ctx.lineTo(cx + s * 2, ty + 112);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Belt line
      ctx.strokeStyle = secondary;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(tx - tw, ty + th - 70);
      ctx.lineTo(tx + tw, ty + th - 70);
      ctx.stroke();
      ctx.fillStyle = "#E9C45A";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.arc(cx, ty + 142 + i * 34, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Wings badge
      ctx.beginPath();
      ctx.moveTo(cx + 26, ty + 74);
      ctx.quadraticCurveTo(cx + 42, ty + 64, cx + 58, ty + 70);
      ctx.quadraticCurveTo(cx + 42, ty + 80, cx + 26, ty + 74);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case "winter_coat": {
      // Heavy wool village coat with knitted scarf and wooden toggles
      ctx.strokeStyle = INK;
      ctx.lineWidth = thinInk;
      ctx.beginPath();
      ctx.moveTo(cx, ty + 30);
      ctx.lineTo(cx, ty + th);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(tx - tw / 2 - 4, ty + 4, tw + 8, 40, 16);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(cx - 34, ty + 30, 28, 86, 10);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = shadeHex(accent, 0.7);
      ctx.lineWidth = 4;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(cx - 32, ty + 52 + i * 16);
        ctx.lineTo(cx - 8, ty + 52 + i * 16);
        ctx.stroke();
      }
      ctx.fillStyle = "#B88A52";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.roundRect(cx + 6, ty + 120 + i * 38, 22, 9, 4);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = secondary;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.roundRect(cx + s * 52 - 20, ty + th - 92, 40, 34, 5);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case "patterned_robe": {
      // Layered diagonal surplice robe wrap with gold embroidered trim
      ctx.fillStyle = secondary;
      ctx.strokeStyle = INK;
      ctx.lineWidth = thinInk;
      ctx.beginPath();
      ctx.moveTo(cx - 48, ty + 10);
      ctx.lineTo(cx + 68, ty + 176);
      ctx.lineTo(cx + 68, ty + th);
      ctx.lineTo(cx - 95, ty + th);
      ctx.closePath();
      ctx.fill();

      // Gold embroidered robe trim band
      ctx.strokeStyle = accent;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(cx - 42, ty + 14);
      ctx.lineTo(cx + 42, ty + 148);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = thinInk;
      ctx.beginPath();
      ctx.moveTo(cx - 49, ty + 18);
      ctx.lineTo(cx + 35, ty + 152);
      ctx.moveTo(cx - 35, ty + 10);
      ctx.lineTo(cx + 49, ty + 144);
      ctx.stroke();

      // Wide cloth sash belt
      const by = ty + th - 84;
      ctx.fillStyle = accent;
      ctx.fillRect(tx - tw, by, tw * 2, 30);
      ctx.strokeStyle = INK;
      ctx.lineWidth = thinInk;
      ctx.beginPath();
      ctx.moveTo(tx - tw, by);
      ctx.lineTo(tx + tw, by);
      ctx.moveTo(tx - tw, by + 30);
      ctx.lineTo(tx + tw, by + 30);
      ctx.stroke();
      break;
    }

    case "armor_tunic": {
      // Brushed metal breastplate overlay with center ridge & rivets
      ctx.fillStyle = "#9BA4B0";
      ctx.strokeStyle = INK;
      ctx.lineWidth = thinInk;
      ctx.beginPath();
      ctx.roundRect(tx - tw * 0.44, ty + 32, tw * 0.88, 134, 24);
      ctx.fill();
      ctx.stroke();
      // Specular metallic diagonal sheen
      ctx.fillStyle = "rgba(255,255,255,0.28)";
      ctx.beginPath();
      ctx.moveTo(tx - 44, ty + 36);
      ctx.lineTo(tx - 10, ty + 36);
      ctx.lineTo(tx - 54, ty + 162);
      ctx.lineTo(tx - 74, ty + 162);
      ctx.closePath();
      ctx.fill();
      // Leather cross-strap & belt
      ctx.strokeStyle = "#5B3620";
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(tx - 70, ty + 28);
      ctx.lineTo(tx + 72, ty + 178);
      ctx.stroke();
      ctx.fillStyle = "#3E2416";
      ctx.fillRect(tx - tw, ty + th - 72, tw * 2, 24);
      ctx.strokeStyle = INK;
      ctx.lineWidth = thinInk;
      ctx.strokeRect(tx - tw, ty + th - 72, tw * 2, 24);
      break;
    }

    case "mechanic_jacket": {
      // Open casual mechanic/varsity jacket over inner graphic/solid tee + belt
      ctx.fillStyle = secondary;
      ctx.fillRect(cx - 32, ty + 14, 64, th - 64);

      // Center zipper seams
      ctx.strokeStyle = INK;
      ctx.lineWidth = thinInk;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + s * 32, ty + 18);
        ctx.lineTo(cx + s * 32, ty + th - 64);
        ctx.stroke();
      }
      // Jacket collar lapels
      ctx.fillStyle = shadeHex(primary, 1.14);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + s * 32, ty + 22);
        ctx.lineTo(cx + s * 56, ty + 48);
        ctx.lineTo(cx + s * 32, ty + 72);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Name patch on chest
      ctx.fillStyle = "#F4F1EA";
      ctx.beginPath();
      ctx.roundRect(cx + 38, ty + 82, 34, 18, 4);
      ctx.fill();
      ctx.stroke();
      // Red/accent stripe on patch
      ctx.fillStyle = accent;
      ctx.fillRect(cx + 42, ty + 88, 26, 6);

      // Belt & buckle
      const by = ty + th - 62;
      ctx.fillStyle = "#222024";
      ctx.fillRect(tx - tw, by, tw * 2, 22);
      ctx.strokeRect(tx - tw, by, tw * 2, 22);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(cx - 16, by - 3, 32, 28, 4);
      ctx.fill();
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

/** Draw bold-outlined 2D hair dome directly fitting the 1.12:1 head oval. */
export function drawHair2D(
  ctx: CanvasRenderingContext2D,
  hair: HairKind,
  color: string,
  hx: number,
  hy: number,
  facing: -1 | 0 | 1,
  light: LightShading2D
) {
  if (hair === "none") return;
  const rx = M.HEAD_RX * 1.03;
  const ry = M.HEAD_RY * 1.03;
  const dir = facing === 0 ? 1 : facing;

  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = INK;
  ctx.lineWidth = OW * 0.94;

  const fillWithShade = () => {
    const grad = ctx.createLinearGradient(
      hx + Math.cos((light.lightAngleDeg * Math.PI) / 180) * rx,
      hy + Math.sin((light.lightAngleDeg * Math.PI) / 180) * ry,
      hx - Math.cos((light.lightAngleDeg * Math.PI) / 180) * rx,
      hy - Math.sin((light.lightAngleDeg * Math.PI) / 180) * ry
    );
    grad.addColorStop(0, shadeHex(color, 1.18));
    grad.addColorStop(0.55, color);
    grad.addColorStop(1, shadeHex(color, 0.72));
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.stroke();
  };

  if (hair === "dome_short") {
    // Classic clean curved dome with subtle bangs notch
    ctx.beginPath();
    ctx.ellipse(hx, hy, rx, ry, 0, Math.PI * 1.06, Math.PI * 1.94);
    ctx.quadraticCurveTo(hx + dir * 48, hy - ry * 0.28, hx + dir * 14, hy - ry * 0.42);
    ctx.lineTo(hx + dir * 2, hy - ry * 0.24);
    ctx.quadraticCurveTo(hx - dir * 58, hy - ry * 0.34, hx - rx * 0.98, hy - ry * 0.18);
    ctx.closePath();
    fillWithShade();
  } else if (hair === "swept_tuft") {
    // Sleek unified tousled protagonist hair (single bold-outlined silhouette with side-swept bangs & soft cowlick)
    ctx.beginPath();
    ctx.moveTo(hx - rx * 0.98, hy - ry * 0.14);
    ctx.bezierCurveTo(hx - rx * 1.04, hy - ry * 0.78, hx - rx * 0.48, hy - ry * 1.24, hx + dir * 24, hy - ry * 1.18);
    ctx.quadraticCurveTo(hx + dir * 56, hy - ry * 1.14, hx + dir * 82, hy - ry * 0.92);
    ctx.quadraticCurveTo(hx + rx * 1.02, hy - ry * 0.72, hx + rx * 0.98, hy - ry * 0.16);
    ctx.quadraticCurveTo(hx + 66, hy - ry * 0.42, hx + 26, hy - ry * 0.34);
    ctx.lineTo(hx + 12, hy - ry * 0.54);
    ctx.quadraticCurveTo(hx - 20, hy - ry * 0.34, hx - 58, hy - ry * 0.44);
    ctx.quadraticCurveTo(hx - 86, hy - ry * 0.3, hx - rx * 0.98, hy - ry * 0.14);
    ctx.closePath();
    fillWithShade();
  } else if (hair === "parted") {
    ctx.beginPath();
    ctx.ellipse(hx, hy, rx, ry, 0, Math.PI * 1.03, Math.PI * 1.97);
    ctx.quadraticCurveTo(hx + 58, hy - ry * 0.22, hx + 26 * dir, hy - ry * 0.56);
    ctx.quadraticCurveTo(hx - 48, hy - ry * 0.24, hx - rx * 0.99, hy - ry * 0.1);
    ctx.closePath();
    fillWithShade();
  } else if (hair === "bob") {
    // 1970s rounded bouffant bob: full volume dome flaring to chin-length side curls
    ctx.beginPath();
    ctx.moveTo(hx - rx * 1.12, hy + ry * 0.62);
    ctx.bezierCurveTo(hx - rx * 1.32, hy - ry * 0.2, hx - rx * 1.0, hy - ry * 1.34, hx, hy - ry * 1.3);
    ctx.bezierCurveTo(hx + rx * 1.0, hy - ry * 1.34, hx + rx * 1.32, hy - ry * 0.2, hx + rx * 1.12, hy + ry * 0.62);
    ctx.quadraticCurveTo(hx + rx * 0.98, hy + ry * 0.76, hx + rx * 0.84, hy + ry * 0.5);
    ctx.quadraticCurveTo(hx + rx * 0.9, hy - ry * 0.1, hx + rx * 0.5, hy - ry * 0.42);
    ctx.quadraticCurveTo(hx + dir * 10, hy - ry * 0.2, hx - rx * 0.5, hy - ry * 0.46);
    ctx.quadraticCurveTo(hx - rx * 0.9, hy - ry * 0.1, hx - rx * 0.84, hy + ry * 0.5);
    ctx.quadraticCurveTo(hx - rx * 0.98, hy + ry * 0.76, hx - rx * 1.12, hy + ry * 0.62);
    ctx.closePath();
    fillWithShade();
  } else if (hair === "mop_top") {
    // 1960s mop-top: rounded helmet with straight fringe over the brows
    ctx.beginPath();
    ctx.moveTo(hx - rx * 1.08, hy + ry * 0.2);
    ctx.bezierCurveTo(hx - rx * 1.2, hy - ry * 0.9, hx - rx * 0.6, hy - ry * 1.3, hx, hy - ry * 1.28);
    ctx.bezierCurveTo(hx + rx * 0.6, hy - ry * 1.3, hx + rx * 1.2, hy - ry * 0.9, hx + rx * 1.08, hy + ry * 0.2);
    ctx.lineTo(hx + rx * 0.86, hy + ry * 0.12);
    ctx.lineTo(hx + rx * 0.8, hy - ry * 0.3);
    ctx.quadraticCurveTo(hx, hy - ry * 0.22, hx - rx * 0.8, hy - ry * 0.3);
    ctx.lineTo(hx - rx * 0.86, hy + ry * 0.12);
    ctx.closePath();
    fillWithShade();
  } else if (hair === "bun") {
    ctx.beginPath();
    ctx.arc(hx, hy - ry * 1.08, 34, 0, Math.PI * 2);
    fillWithShade();
    ctx.beginPath();
    ctx.ellipse(hx, hy, rx, ry, 0, Math.PI * 1.05, Math.PI * 1.95);
    ctx.quadraticCurveTo(hx, hy - ry * 0.32, hx - rx * 0.98, hy - ry * 0.16);
    ctx.closePath();
    fillWithShade();
  }

  ctx.restore();
}

/** Draw bold-outlined 2D hats seated naturally on the head crown. */
export function drawHat2D(
  ctx: CanvasRenderingContext2D,
  hat: HatKind,
  hatColor: string | undefined,
  hx: number,
  hy: number,
  facing: -1 | 0 | 1,
  light: LightShading2D
) {
  if (hat === "none") return;
  const rx = M.HEAD_RX;
  const ry = M.HEAD_RY;
  const crownY = hy - ry;
  const baseCol =
    hatColor ??
    (hat === "campaign_hat"
      ? "#B89566"
      : hat === "top_hat"
      ? "#262832"
      : hat === "captain_cap"
      ? "#23324D"
      : hat === "wide_brim_hat"
      ? "#C7A370"
      : "#C8A464");

  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = INK;
  ctx.lineWidth = OW * 0.94;

  const makeGrad = (x0: number, y0: number, x1: number, y1: number, col: string) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    const lrad = (light.lightAngleDeg * Math.PI) / 180;
    const isLeftLit = Math.cos(lrad) < 0;
    g.addColorStop(0, shadeHex(col, isLeftLit ? 1.16 : 0.76));
    g.addColorStop(0.5, col);
    g.addColorStop(1, shadeHex(col, isLeftLit ? 0.74 : 1.16));
    return g;
  };

  if (hat === "campaign_hat") {
    // Ranger / Sheriff Montana-peak campaign hat with crisp flat wide brim & ribbon band!
    const brimY = crownY + 42;
    // Back underside of flat brim
    ctx.fillStyle = shadeHex(baseCol, 0.72);
    ctx.beginPath();
    ctx.ellipse(hx, brimY + 2, rx * 1.48, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tall pinched 4-dent crown
    ctx.fillStyle = makeGrad(hx - 78, crownY - 96, hx + 78, brimY, baseCol);
    ctx.beginPath();
    ctx.moveTo(hx - 82, brimY - 2);
    ctx.lineTo(hx - 54, crownY - 74);
    ctx.quadraticCurveTo(hx - 24, crownY - 98, hx, crownY - 76);
    ctx.quadraticCurveTo(hx + 24, crownY - 98, hx + 54, crownY - 74);
    ctx.lineTo(hx + 82, brimY - 2);
    ctx.quadraticCurveTo(hx, brimY + 14, hx - 82, brimY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dark hatband ribbon
    ctx.fillStyle = "#3A271B";
    ctx.beginPath();
    ctx.moveTo(hx - 78, brimY - 24);
    ctx.quadraticCurveTo(hx, brimY - 12, hx + 78, brimY - 24);
    ctx.lineTo(hx + 82, brimY - 3);
    ctx.quadraticCurveTo(hx, brimY + 11, hx - 82, brimY - 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crisp crown center crease line
    ctx.strokeStyle = shadeHex(baseCol, 0.52);
    ctx.lineWidth = OW * 0.45;
    ctx.beginPath();
    ctx.moveTo(hx, crownY - 74);
    ctx.lineTo(hx, brimY - 24);
    ctx.stroke();

    // Front brim edge lip
    ctx.strokeStyle = INK;
    ctx.lineWidth = OW * 0.9;
    ctx.beginPath();
    ctx.moveTo(hx - rx * 1.48, brimY + 1);
    ctx.quadraticCurveTo(hx, brimY + 28, hx + rx * 1.48, brimY + 1);
    ctx.stroke();
  } else if (hat === "top_hat") {
    const brimY = crownY + 34;
    // Curved brim
    ctx.fillStyle = shadeHex(baseCol, 0.82);
    ctx.beginPath();
    ctx.ellipse(hx, brimY, rx * 1.18, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Flared cylinder crown
    ctx.fillStyle = makeGrad(hx - 76, crownY - 132, hx + 76, brimY, baseCol);
    ctx.beginPath();
    ctx.moveTo(hx - 70, brimY - 2);
    ctx.lineTo(hx - 82, crownY - 126);
    ctx.quadraticCurveTo(hx, crownY - 140, hx + 82, crownY - 126);
    ctx.lineTo(hx + 70, brimY - 2);
    ctx.quadraticCurveTo(hx, brimY + 14, hx - 70, brimY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Satin ribbon band
    ctx.fillStyle = "#8C2634";
    ctx.beginPath();
    ctx.moveTo(hx - 72, brimY - 32);
    ctx.quadraticCurveTo(hx, brimY - 18, hx + 72, brimY - 32);
    ctx.lineTo(hx + 70, brimY - 4);
    ctx.quadraticCurveTo(hx, brimY + 12, hx - 70, brimY - 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hat === "captain_cap") {
    const brimY = crownY + 46;
    // Structured octagonal/peaked officer crown
    ctx.fillStyle = makeGrad(hx - 96, crownY - 66, hx + 96, brimY, baseCol);
    ctx.beginPath();
    ctx.moveTo(hx - 92, brimY - 12);
    ctx.lineTo(hx - 108, crownY - 34);
    ctx.quadraticCurveTo(hx, crownY - 68, hx + 108, crownY - 34);
    ctx.lineTo(hx + 92, brimY - 12);
    ctx.quadraticCurveTo(hx, brimY + 10, hx - 92, brimY - 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold braided band
    ctx.fillStyle = "#E4B94A";
    ctx.beginPath();
    ctx.moveTo(hx - 90, brimY - 20);
    ctx.quadraticCurveTo(hx, brimY - 4, hx + 90, brimY - 20);
    ctx.lineTo(hx + 92, brimY - 6);
    ctx.quadraticCurveTo(hx, brimY + 10, hx - 92, brimY - 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glossy dark visor peak shifted slightly toward facing
    const vx = hx + facing * 14;
    ctx.fillStyle = "#181C24";
    ctx.beginPath();
    ctx.ellipse(vx, brimY + 4, 84, 22, 0, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold emblem on crown front
    ctx.fillStyle = "#F0C852";
    ctx.beginPath();
    ctx.arc(hx + facing * 6, crownY - 22, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hat === "wide_brim_hat") {
    const brimY = crownY + 40;
    // Upturned cowboy/explorer curved brim
    ctx.fillStyle = shadeHex(baseCol, 0.78);
    ctx.beginPath();
    ctx.moveTo(hx - rx * 1.56, brimY - 8);
    ctx.quadraticCurveTo(hx, brimY + 34, hx + rx * 1.56, brimY - 8);
    ctx.quadraticCurveTo(hx, brimY - 14, hx - rx * 1.56, brimY - 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Creased pinch crown
    ctx.fillStyle = makeGrad(hx - 78, crownY - 86, hx + 78, brimY, baseCol);
    ctx.beginPath();
    ctx.moveTo(hx - 78, brimY);
    ctx.quadraticCurveTo(hx - 74, crownY - 72, hx - 34, crownY - 76);
    ctx.quadraticCurveTo(hx, crownY - 56, hx + 34, crownY - 76);
    ctx.quadraticCurveTo(hx + 74, crownY - 72, hx + 78, brimY);
    ctx.quadraticCurveTo(hx, brimY + 14, hx - 78, brimY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Leather hatband
    ctx.fillStyle = "#5B3420";
    ctx.beginPath();
    ctx.moveTo(hx - 76, brimY - 22);
    ctx.quadraticCurveTo(hx, brimY - 8, hx + 76, brimY - 22);
    ctx.lineTo(hx + 78, brimY - 2);
    ctx.quadraticCurveTo(hx, brimY + 12, hx - 78, brimY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hat === "pillbox_hat") {
    // Small cabin-crew pillbox cap perched on the crown, tilted toward facing side
    const px = hx + facing * 22 + 12;
    const py = crownY - 10;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-0.12);
    ctx.fillStyle = makeGrad(-62, -44, 62, 12, baseCol);
    ctx.beginPath();
    ctx.roundRect(-62, -42, 124, 52, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#E9C45A";
    ctx.beginPath();
    ctx.ellipse(0, -16, 13, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (hat === "head_bandage") {
    // White gauze wrap around the skull with a small taped knot
    ctx.fillStyle = "#F4F1EA";
    ctx.beginPath();
    ctx.ellipse(hx, hy - ry * 0.18, rx * 1.04, ry * 0.95, 0, Math.PI * 1.02, Math.PI * 1.98);
    ctx.quadraticCurveTo(hx, hy - ry * 0.5, hx - rx * 1.02, hy - ry * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(150,140,128,0.7)";
    ctx.lineWidth = 3;
    for (const k of [0.45, 0.72]) {
      ctx.beginPath();
      ctx.ellipse(hx, hy - ry * 0.18, rx * 0.98, ry * k * 1.1, 0, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }
    ctx.fillStyle = "#F4F1EA";
    ctx.strokeStyle = INK;
    ctx.lineWidth = OW * 0.7;
    ctx.beginPath();
    ctx.ellipse(hx + rx * 0.92, hy - ry * 0.4, 18, 26, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hat === "fur_hat") {
    // Fluffy winter fur hat with ear flaps
    ctx.fillStyle = makeGrad(hx - 120, crownY - 70, hx + 120, crownY + 60, baseCol);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.roundRect(hx + s * rx * 0.98 - 28, hy - ry * 0.5, 56, ry * 0.95, 24);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(hx - rx * 1.12, crownY + 64);
    ctx.bezierCurveTo(hx - rx * 1.2, crownY - 70, hx + rx * 1.2, crownY - 70, hx + rx * 1.12, crownY + 64);
    ctx.quadraticCurveTo(hx, crownY + 44, hx - rx * 1.12, crownY + 64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = shadeHex(baseCol, 1.25);
    ctx.beginPath();
    ctx.roundRect(hx - rx * 1.16, crownY + 30, rx * 2.32, 42, 20);
    ctx.fill();
    ctx.stroke();
  } else if (hat === "conical_hat") {
    const brimY = crownY + 46;
    ctx.fillStyle = makeGrad(hx - 170, crownY - 82, hx + 170, brimY, baseCol);
    ctx.beginPath();
    ctx.moveTo(hx - 178, brimY + 8);
    ctx.quadraticCurveTo(hx - 46, crownY - 38, hx, crownY - 84);
    ctx.quadraticCurveTo(hx + 46, crownY - 38, hx + 178, brimY + 8);
    ctx.quadraticCurveTo(hx, brimY + 26, hx - 178, brimY + 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle radial bamboo weave lines
    ctx.strokeStyle = "rgba(40,26,14,0.35)";
    ctx.lineWidth = 2.6;
    for (const s of [-0.65, -0.32, 0.32, 0.65]) {
      ctx.beginPath();
      ctx.moveTo(hx, crownY - 80);
      ctx.lineTo(hx + s * 170, brimY + 12);
      ctx.stroke();
    }
  }

  ctx.restore();
}

/** Draw eyewear (forehead sunglasses perched on hair/forehead, or round spectacles). */
export function drawEyewear2D(
  ctx: CanvasRenderingContext2D,
  eyewear: EyewearKind,
  sunglassTint: string,
  hx: number,
  hy: number,
  facing: -1 | 0 | 1
) {
  if (eyewear === "none") return;
  const shift = facing * 14;
  const cx = hx + shift;

  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  if (eyewear === "forehead_sunglasses") {
    // Perched high on the forehead / hair edge with bold #141418 frame and crisp glossy lens sheen!
    const sy = hy - M.HEAD_RY * 0.56;
    const lensW = 42;
    const lensH = 29;
    const gap = 14;

    // Frame temples wrapping gently to sides of head
    ctx.strokeStyle = INK;
    ctx.lineWidth = OW * 0.85;
    ctx.beginPath();
    ctx.moveTo(cx - gap - lensW - 22, sy + 5);
    ctx.lineTo(cx - gap - lensW + 2, sy - 2);
    ctx.moveTo(cx + gap + lensW - 2, sy - 2);
    ctx.lineTo(cx + gap + lensW + 22, sy + 5);
    ctx.stroke();

    // Bridge bar
    ctx.beginPath();
    ctx.moveTo(cx - gap, sy - 4);
    ctx.quadraticCurveTo(cx, sy - 11, cx + gap, sy - 4);
    ctx.stroke();

    for (const s of [-1, 1]) {
      const lx = cx + s * (gap + lensW * 0.5);
      // Dark tinted lens
      ctx.fillStyle = sunglassTint;
      ctx.strokeStyle = INK;
      ctx.lineWidth = OW * 0.78;
      ctx.beginPath();
      ctx.roundRect(lx - lensW * 0.5, sy - lensH * 0.5, lensW, lensH, [9, 9, 15, 15]);
      ctx.fill();
      ctx.stroke();

      // Diagonal crisp cyan-white lens reflection streaks
      ctx.save();
      ctx.clip();
      ctx.fillStyle = "rgba(180, 230, 255, 0.36)";
      ctx.beginPath();
      ctx.moveTo(lx - 14, sy - 18);
      ctx.lineTo(lx - 3, sy - 18);
      ctx.lineTo(lx - 18, sy + 18);
      ctx.lineTo(lx - 26, sy + 18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
      ctx.beginPath();
      ctx.moveTo(lx + 1, sy - 18);
      ctx.lineTo(lx + 7, sy - 18);
      ctx.lineTo(lx - 8, sy + 18);
      ctx.lineTo(lx - 13, sy + 18);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else if (eyewear === "round_glasses") {
    const gy = hy - 2;
    const sp = 36;
    ctx.strokeStyle = INK;
    ctx.lineWidth = OW * 0.52;
    for (const s of [-1, 1]) {
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.beginPath();
      ctx.arc(cx + s * sp, gy, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx - sp + 24, gy);
    ctx.lineTo(cx + sp - 24, gy);
    ctx.stroke();
  }

  ctx.restore();
}

/** Draw bold-outlined held 2D character prop gripped by the ball hands. */
export function drawHeldProp2D(
  ctx: CanvasRenderingContext2D,
  prop: HeldPropKind,
  x: number,
  y: number,
  angleRad: number
) {
  if (prop === "none") return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleRad);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = INK;
  ctx.lineWidth = OW * 0.72;

  if (prop === "coffee_cup") {
    // Soft curling steam wisps above warm ceramic mug
    ctx.save();
    ctx.strokeStyle = "rgba(255, 248, 235, 0.55)";
    ctx.lineWidth = 4.5;
    for (const dx of [-10, 8]) {
      ctx.beginPath();
      ctx.moveTo(dx, -38);
      ctx.bezierCurveTo(dx - 9, -56, dx + 10, -70, dx - 2, -88);
      ctx.stroke();
    }
    ctx.restore();

    // Ceramic mug handle
    ctx.strokeStyle = INK;
    ctx.lineWidth = OW * 0.7;
    ctx.beginPath();
    ctx.arc(27, -2, 13, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();

    // Mug body (warm off-white / cream ceramic with soft shading & crisp outline)
    const g = ctx.createLinearGradient(-28, -26, 28, 26);
    g.addColorStop(0, "#FFF9EE");
    g.addColorStop(0.6, "#EDE3D2");
    g.addColorStop(1, "#C9BDA9");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(-27, -28, 54, 58, [5, 5, 13, 13]);
    ctx.fill();
    ctx.stroke();

    // Dark rich coffee surface ellipse at rim
    ctx.fillStyle = "#4A2C1C";
    ctx.beginPath();
    ctx.ellipse(0, -25, 23, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (prop === "clipboard") {
    // Wooden clipboard with white checklist paper & silver clip
    ctx.fillStyle = "#9C693F";
    ctx.beginPath();
    ctx.roundRect(-38, -48, 76, 98, 9);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#FAF8F2";
    ctx.lineWidth = OW * 0.42;
    ctx.beginPath();
    ctx.roundRect(-28, -34, 56, 72, 3);
    ctx.fill();
    ctx.stroke();

    // Lined text rows on paper
    ctx.strokeStyle = "#8C93A0";
    ctx.lineWidth = 3.2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-18, -14 + i * 14);
      ctx.lineTo(18, -14 + i * 14);
      ctx.stroke();
    }

    // Metal clip
    ctx.fillStyle = "#CBD3DE";
    ctx.strokeStyle = INK;
    ctx.lineWidth = OW * 0.55;
    ctx.beginPath();
    ctx.roundRect(-18, -54, 36, 20, 5);
    ctx.fill();
    ctx.stroke();
  } else if (prop === "rod") {
    // Wooden/iron rod or pickaxe handle gripped across two hands
    ctx.fillStyle = "#7B5030";
    ctx.beginPath();
    ctx.roundRect(-8, -98, 16, 196, 6);
    ctx.fill();
    ctx.stroke();
  } else if (prop === "wrench") {
    // Classic chrome open-end C-jaw mechanic wrench
    ctx.fillStyle = "#C6D0DC";
    ctx.beginPath();
    ctx.roundRect(-8, -56, 16, 106, 6);
    ctx.fill();
    ctx.stroke();
    // Open U-shaped wrench jaw at top
    ctx.beginPath();
    ctx.moveTo(-14, -52);
    ctx.quadraticCurveTo(-28, -68, -16, -90);
    ctx.lineTo(-7, -86);
    ctx.lineTo(-9, -68);
    ctx.lineTo(9, -68);
    ctx.lineTo(7, -86);
    ctx.lineTo(16, -90);
    ctx.quadraticCurveTo(28, -68, 14, -52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (prop === "lantern_mini") {
    ctx.fillStyle = "#32353E";
    ctx.beginPath();
    ctx.roundRect(-22, -26, 44, 58, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#FFE084";
    ctx.beginPath();
    ctx.roundRect(-14, -14, 28, 34, 5);
    ctx.fill();
    ctx.stroke();
  } else if (prop === "egg") {
    ctx.fillStyle = "#FBF4E6";
    ctx.beginPath();
    ctx.ellipse(0, -10, 26, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.beginPath();
    ctx.ellipse(-9, -22, 6, 10, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop === "egg_broken") {
    // Yolk splat dripping through the fingers + jagged shell halves
    ctx.fillStyle = "#FFF8EC";
    ctx.beginPath();
    ctx.ellipse(0, 4, 44, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#F7B524";
    ctx.beginPath();
    ctx.arc(4, 2, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6, 20);
    ctx.quadraticCurveTo(-2, 46, 4, 58);
    ctx.quadraticCurveTo(10, 44, 8, 20);
    ctx.fill();
    ctx.fillStyle = "#FBF4E6";
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 34, -6);
      ctx.lineTo(s * 30, -34);
      ctx.lineTo(s * 40, -26);
      ctx.lineTo(s * 46, -40);
      ctx.lineTo(s * 54, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (prop === "certificate") {
    ctx.fillStyle = "#FBF6E4";
    ctx.beginPath();
    ctx.roundRect(-58, -44, 116, 84, 4);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#B8933E";
    ctx.lineWidth = 4;
    ctx.strokeRect(-48, -34, 96, 64);
    ctx.strokeStyle = "#7E8696";
    ctx.lineWidth = 3.2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-32, -16 + i * 13);
      ctx.lineTo(32, -16 + i * 13);
      ctx.stroke();
    }
    ctx.fillStyle = "#D23B3B";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(30, 26, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (prop === "serving_tray") {
    ctx.fillStyle = "#C9CED6";
    ctx.beginPath();
    ctx.ellipse(0, 0, 62, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#FFF9EE";
    for (const dx of [-26, 22]) {
      ctx.beginPath();
      ctx.roundRect(dx - 11, -30, 22, 28, [3, 3, 7, 7]);
      ctx.fill();
      ctx.stroke();
    }
  } else if (prop === "gold_nugget") {
    ctx.fillStyle = "#F5C642";
    ctx.beginPath();
    ctx.moveTo(-24, 6);
    ctx.lineTo(-14, -20);
    ctx.lineTo(14, -22);
    ctx.lineTo(26, 2);
    ctx.lineTo(10, 22);
    ctx.lineTo(-16, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}
