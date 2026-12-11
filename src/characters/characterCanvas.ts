// High-DPI 2D vector canvas renderer for outlined characters in 3D space.
import { drawFace2D } from "./expressions";
import { ArmChain, LegChain, solveCharacterSkeleton } from "./poseSolver";
import { CharacterAppearance, CharacterFrameState, RIG_METRICS as M } from "./types";
import { drawEyewear2D, drawHair2D, drawHat2D, drawHeldProp2D, drawOutfitDetails } from "./wardrobe";

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  const n = parseInt(clean, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
}

function drawLegChain(ctx: CanvasRenderingContext2D, leg: LegChain) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = leg.isFar ? M.LIMB_FAR_COLOR : M.LIMB_COLOR;
  ctx.lineWidth = M.LIMB_W;

  // Articulated hip -> knee -> ankle stick leg
  ctx.beginPath();
  ctx.moveTo(leg.hip[0], leg.hip[1]);
  ctx.lineTo(leg.knee[0], leg.knee[1]);
  ctx.lineTo(leg.ankle[0], leg.ankle[1]);
  ctx.stroke();

  // Short angled L-bend line foot (35–45 deg ankle bend)
  ctx.lineWidth = M.FOOT_W;
  ctx.beginPath();
  ctx.moveTo(leg.ankle[0], leg.ankle[1]);
  ctx.lineTo(leg.toe[0], leg.toe[1]);
  ctx.stroke();
  ctx.restore();
}

function drawArmChain(ctx: CanvasRenderingContext2D, arm: ArmChain, isFar = false) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = isFar ? M.LIMB_FAR_COLOR : M.LIMB_COLOR;
  ctx.lineWidth = M.LIMB_W;

  // Articulated shoulder -> elbow -> wrist stick arm
  ctx.beginPath();
  ctx.moveTo(arm.shoulder[0], arm.shoulder[1]);
  ctx.lineTo(arm.elbow[0], arm.elbow[1]);
  ctx.lineTo(arm.wrist[0], arm.wrist[1]);
  ctx.stroke();

  // Small round black ball hand
  ctx.fillStyle = M.OUTLINE_COLOR;
  ctx.beginPath();
  ctx.arc(arm.wrist[0], arm.wrist[1], M.HAND_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPillPath(ctx: CanvasRenderingContext2D, cx: number, topY: number, w: number, h: number) {
  const r = w * 0.48;
  ctx.beginPath();
  ctx.roundRect(cx - w * 0.5, topY, w, h, r);
}

/**
 * Render a complete high-DPI 2D character rig onto a 900x1350 canvas.
 * Returns the canvas-space anchorY corresponding to world y = 0 (sole or seat edge).
 */
export function renderCharacterCanvas(
  ctx: CanvasRenderingContext2D,
  app: CharacterAppearance,
  state: CharacterFrameState
): { anchorY: number } {
  const skel = solveCharacterSkeleton(state);
  const facing = state.facing ?? 0;
  const light = state.light;
  const lrad = (light.lightAngleDeg * Math.PI) / 180;
  const ldx = Math.cos(lrad);
  const ldy = Math.sin(lrad);

  ctx.clearRect(0, 0, M.CANVAS_W, M.CANVAS_H);

  // 1. LEGS (far leg first for clean overlap)
  if (skel.leftLeg.isFar) {
    drawLegChain(ctx, skel.leftLeg);
    drawLegChain(ctx, skel.rightLeg);
  } else {
    drawLegChain(ctx, skel.rightLeg);
    drawLegChain(ctx, skel.leftLeg);
  }

  // 2. BACK ARMS (arms not reaching in front of torso)
  if (!skel.leftArm.inFront) drawArmChain(ctx, skel.leftArm, facing > 0);
  if (!skel.rightArm.inFront) drawArmChain(ctx, skel.rightArm, facing < 0);

  // 3. TORSO (compact pill capsule, zero neck, rotated around hipCenter)
  ctx.save();
  ctx.translate(skel.hipCenter[0], skel.hipCenter[1]);
  ctx.rotate(skel.torsoLeanRad);
  ctx.translate(-skel.hipCenter[0], -skel.hipCenter[1]);

  const tx = M.CX;
  const ty = skel.torsoTopY;
  const tw = M.TORSO_W;
  const th = M.TORSO_H;

  // Fill base outfit color & clip outfit details + directional shading inside pill
  drawPillPath(ctx, tx, ty, tw, th);
  ctx.fillStyle = app.outfitColor;
  ctx.fill();

  ctx.save();
  drawPillPath(ctx, tx, ty, tw, th);
  ctx.clip();

  drawOutfitDetails(ctx, app, tx, ty, tw, th, facing);

  // Directional soft shading across pill torso (lit side -> shadow side)
  const tcx = tx;
  const tcy = ty + th * 0.5;
  const torsoGrad = ctx.createLinearGradient(
    tcx + ldx * tw * 0.6,
    tcy + ldy * th * 0.4,
    tcx - ldx * tw * 0.65,
    tcy - ldy * th * 0.45
  );
  torsoGrad.addColorStop(0, hexToRgba(light.litColor, 0.16));
  torsoGrad.addColorStop(0.45, "rgba(0,0,0,0)");
  torsoGrad.addColorStop(1, hexToRgba(light.shadowColor, light.torsoShadeStrength));
  ctx.fillStyle = torsoGrad;
  ctx.fillRect(tx - tw, ty - 10, tw * 2, th + 20);

  // Optional warm/cool directional edge rim on lit side of torso
  if (light.rimColor && (light.rimStrength ?? 0) > 0.01) {
    const rs = light.rimStrength ?? 0.5;
    const rimGrad = ctx.createLinearGradient(
      tcx + ldx * tw * 0.52,
      tcy + ldy * th * 0.2,
      tcx + ldx * tw * 0.05,
      tcy
    );
    rimGrad.addColorStop(0, hexToRgba(light.rimColor, 0.55 * rs));
    rimGrad.addColorStop(1, hexToRgba(light.rimColor, 0));
    ctx.fillStyle = rimGrad;
    ctx.fillRect(tx - tw, ty - 10, tw * 2, th + 20);
  }

  // Soft chin drop-shadow onto top of pill torso (anchors zero-neck contact!)
  const chinShade = ctx.createRadialGradient(tx, ty + 6, 12, tx, ty + 16, tw * 0.62);
  chinShade.addColorStop(0, "rgba(18, 16, 26, 0.24)");
  chinShade.addColorStop(1, "rgba(18, 16, 26, 0)");
  ctx.fillStyle = chinShade;
  ctx.fillRect(tx - tw, ty - 10, tw * 2, 95);

  ctx.restore();

  // Thick uniform #141418 outline on pill torso
  drawPillPath(ctx, tx, ty, tw, th);
  ctx.strokeStyle = M.OUTLINE_COLOR;
  ctx.lineWidth = M.OUTLINE_W;
  ctx.lineJoin = "round";
  ctx.stroke();

  ctx.restore();

  // 3b. OPTIONAL RUFF COLLAR (pleated white disc where the chin meets the torso)
  if (app.ruff) {
    const rcx = skel.headCenter[0];
    const rcy = skel.torsoTopY + 8;
    ctx.save();
    ctx.fillStyle = "#F7F4EC";
    ctx.strokeStyle = M.OUTLINE_COLOR;
    ctx.lineWidth = M.OUTLINE_W * 0.8;
    ctx.beginPath();
    const n = 22;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = i % 2 === 0 ? 1.0 : 0.86;
      const x = rcx + Math.cos(a) * 124 * r;
      const y = rcy + Math.sin(a) * 34 * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "rgba(40,40,50,0.45)";
    for (let i = 0; i < n; i += 2) {
      const a = (i / n) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(rcx + Math.cos(a) * 40, rcy + Math.sin(a) * 11);
      ctx.lineTo(rcx + Math.cos(a) * 118, rcy + Math.sin(a) * 32);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 4. HEAD (1.12:1 wide white oval, zero neck, rotated around chinPivot)
  const totalHeadAngle = skel.torsoLeanRad + skel.headTiltRad;
  const hx = skel.headCenter[0];
  const hy = skel.headCenter[1];
  const rx = M.HEAD_RX;
  const ry = M.HEAD_RY;

  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(totalHeadAngle);
  ctx.translate(-hx, -hy);

  // Pure white head fill
  ctx.beginPath();
  ctx.ellipse(hx, hy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = app.headColor ?? "#FCFBFA";
  ctx.fill();

  // Soft subtle perimeter/crescent edge shading inside head clip (keeps center face flat 2D!)
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(hx, hy, rx, ry, 0, 0, Math.PI * 2);
  ctx.clip();

  // Off-center radial crescent: center shifted toward light stays 100% pure flat white,
  // far perimeter smoothly absorbs scene shadow tint!
  const litCx = hx + ldx * rx * 0.42;
  const litCy = hy + ldy * ry * 0.42;
  const headCrescent = ctx.createRadialGradient(litCx, litCy, rx * 0.58, litCx, litCy, rx * 1.52);
  headCrescent.addColorStop(0, "rgba(0,0,0,0)");
  headCrescent.addColorStop(0.62, hexToRgba(light.shadowColor, light.headShadeStrength * 0.25));
  headCrescent.addColorStop(1, hexToRgba(light.shadowColor, light.headShadeStrength));
  ctx.fillStyle = headCrescent;
  ctx.fillRect(hx - rx - 10, hy - ry - 10, rx * 2 + 20, ry * 2 + 20);

  // Subtle warm/colored directional light graze along the lit perimeter edge
  if (light.rimColor && (light.rimStrength ?? 0) > 0.01) {
    const rs = light.rimStrength ?? 0.5;
    const rimGrad = ctx.createLinearGradient(
      hx + ldx * rx * 1.02,
      hy + ldy * ry * 0.85,
      hx + ldx * rx * 0.18,
      hy + ldy * ry * 0.12
    );
    rimGrad.addColorStop(0, hexToRgba(light.rimColor, 0.48 * rs));
    rimGrad.addColorStop(0.5, hexToRgba(light.rimColor, 0.16 * rs));
    rimGrad.addColorStop(1, hexToRgba(light.rimColor, 0));
    ctx.fillStyle = rimGrad;
    ctx.fillRect(hx - rx - 10, hy - ry - 10, rx * 2 + 20, ry * 2 + 20);
  }

  ctx.restore();

  // Thick uniform #141418 head outline (~7.5% of head radius)
  ctx.beginPath();
  ctx.ellipse(hx, hy, rx, ry, 0, 0, Math.PI * 2);
  ctx.strokeStyle = M.OUTLINE_COLOR;
  ctx.lineWidth = M.OUTLINE_W;
  ctx.stroke();

  // 5. HAIR DOME (under hats if both set, otherwise standalone)
  const hair = app.hair ?? "none";
  if (hair !== "none") {
    drawHair2D(ctx, hair, app.hairColor ?? "#3A2921", hx, hy, facing, light);
  }

  // 6. HATS (campaign hat, top hat, captain cap, wide brim, conical)
  const hat = app.hat ?? "none";
  if (hat !== "none") {
    drawHat2D(ctx, hat, app.hatColor, hx, hy, facing, light);
  }

  // 7. FACE EXPRESSIONS & LIP-SYNC (drawn crisp on top so brows stay readable)
  drawFace2D(ctx, hx, hy, {
    expression: state.expression,
    phoneme: state.phoneme ?? "rest",
    facing,
    lookX: state.lookX ?? 0,
    lookY: state.lookY ?? 0,
    blink: Boolean(state.blink),
    browBounce: state.browBounce ?? 0,
    hasBrimHat: hat !== "none",
    facialHair: app.facialHair ?? "none",
    facialHairColor: app.facialHairColor ?? "#3A261C",
  });

  // 8. EYEWEAR (forehead sunglasses perched on forehead/hair, or round spectacles)
  const eyewear = app.eyewear ?? "none";
  if (eyewear !== "none") {
    drawEyewear2D(ctx, eyewear, app.sunglassTint ?? "#16202E", hx, hy, facing);
  }

  ctx.restore();

  // 9. HELD PROP + FRONT ARMS (ball hands gripping prop cleanly!)
  if (skel.prop && state.heldProp && state.heldProp !== "none") {
    // Draw prop right between arms and ball hands so hands wrap visibly over edges!
    drawHeldProp2D(ctx, state.heldProp, skel.prop.x, skel.prop.y, skel.prop.angleRad);
  }
  if (skel.leftArm.inFront) drawArmChain(ctx, skel.leftArm, false);
  if (skel.rightArm.inFront) drawArmChain(ctx, skel.rightArm, false);

  // 10. OPTIONAL GENTLE AMBIENT COHESION TINT (preserves crisp alpha & outlines)
  if (light.ambientTint && (light.ambientBlend ?? 0) > 0.005) {
    ctx.save();
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = hexToRgba(light.ambientTint, light.ambientBlend ?? 0.08);
    ctx.fillRect(0, 0, M.CANVAS_W, M.CANVAS_H);
    ctx.restore();
  }

  return { anchorY: skel.anchorY };
}
