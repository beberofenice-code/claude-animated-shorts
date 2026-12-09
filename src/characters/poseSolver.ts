// 2-bone analytical IK/FK limb solver, natural pose presets, micro-animation, and phoneme lip-sync.
import {
  CharacterFrameState,
  DialogueBeat,
  ExpressionName,
  P2,
  Phoneme,
  PoseName,
  RIG_METRICS as M,
  WordTiming,
} from "./types";

export interface ArmChain {
  shoulder: P2;
  elbow: P2;
  wrist: P2;
  /** True when the arm/hand should render in front of the pill torso (holding prop, gesturing across). */
  inFront: boolean;
}

export interface LegChain {
  hip: P2;
  knee: P2;
  ankle: P2;
  toe: P2;
  /** True for back/far leg (drawn slightly darker for depth clarity). */
  isFar: boolean;
}

export interface PropTransform {
  x: number;
  y: number;
  angleRad: number;
  leftGrip: P2;
  rightGrip: P2;
}

export interface SolvedSkeleton {
  /** Hip pivot center used for torso lean rotation. */
  hipCenter: P2;
  /** Torso pill center & bounding dimensions. */
  torsoCenter: P2;
  torsoTopY: number;
  torsoBottomY: number;
  /** Head oval center & chin pivot. */
  headCenter: P2;
  chinPivot: P2;
  headTiltRad: number;
  torsoLeanRad: number;
  leftArm: ArmChain;
  rightArm: ArmChain;
  leftLeg: LegChain;
  rightLeg: LegChain;
  prop?: PropTransform;
  /** Y coordinate in design space that corresponds to world y = 0 (sole or seat edge). */
  anchorY: number;
}

const deg2rad = (d: number) => (d * Math.PI) / 180;

export function rotatePoint(pt: P2, origin: P2, angleRad: number): P2 {
  if (Math.abs(angleRad) < 1e-6) return pt;
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  const dx = pt[0] - origin[0];
  const dy = pt[1] - origin[1];
  return [origin[0] + dx * c - dy * s, origin[1] + dx * s + dy * c];
}

/**
 * Analytical 2-bone inverse kinematics solver in 2D canvas coordinates (+X right, +Y down).
 * bendDir = +1 bends the mid-joint counter-clockwise relative to root->target; -1 bends clockwise.
 */
export function solveTwoBoneIK(
  root: P2,
  target: P2,
  L1: number,
  L2: number,
  bendDir: -1 | 1
): { root: P2; mid: P2; end: P2 } {
  const dx = target[0] - root[0];
  const dy = target[1] - root[1];
  const rawDist = Math.hypot(dx, dy);
  const minDist = Math.abs(L1 - L2) + 0.5;
  const maxDist = L1 + L2 - 0.5;
  const d = Math.max(minDist, Math.min(maxDist, rawDist || 1));

  const baseAngle = Math.atan2(dy, dx);
  const cosA = Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)));
  const angleA = Math.acos(cosA);
  const jointAngle = baseAngle + bendDir * angleA;

  const mid: P2 = [root[0] + Math.cos(jointAngle) * L1, root[1] + Math.sin(jointAngle) * L1];
  const ux = rawDist > 1e-4 ? dx / rawDist : 1;
  const uy = rawDist > 1e-4 ? dy / rawDist : 0;
  const clampedEnd: P2 = rawDist > maxDist ? [root[0] + ux * maxDist, root[1] + uy * maxDist] : target;
  return { root, mid, end: clampedEnd };
}

/** Compute an angled L-bend foot tip (35–45 deg ankle bend from lower shin direction). */
function computeFootToe(knee: P2, ankle: P2, dirSign: -1 | 1, bendDeg = 40, footLen: number = M.FOOT_LEN): P2 {
  const sx = ankle[0] - knee[0];
  const sy = ankle[1] - knee[1];
  const shinAngle = Math.atan2(sy, sx); // typically ~90 deg (+PI/2 straight down)
  // L-bend bends forward/outward from downward shin: ~90 - (35..45) => angled slightly downward/outward
  // Wait: in visual reference (short10, short12, short18), the foot forms a crisp ~105-120° angle with the shin
  // (i.e. 35–45° downward tilt from horizontal or 40° angled L-bend at the ankle).
  const horizDir = dirSign >= 0 ? 0 : Math.PI;
  const tiltRad = deg2rad(bendDeg * 0.32); // crisp slight forward/downward L-angle
  const footAngle = dirSign >= 0 ? horizDir + tiltRad : horizDir - tiltRad;
  // Blend gently with shin tilt during walk lift so feet roll naturally
  const shinDelta = (shinAngle - Math.PI / 2) * 0.25;
  const finalAngle = footAngle + shinDelta;
  return [ankle[0] + Math.cos(finalAngle) * footLen, ankle[1] + Math.sin(finalAngle) * footLen];
}

/** Compute complete articulated skeleton for any pose + upperPose + micro-animation state. */
export function solveCharacterSkeleton(state: CharacterFrameState): SolvedSkeleton {
  const pose = state.pose;
  const upperPose: PoseName = state.upperPose ?? pose;
  const facing = state.facing ?? 0;
  const side = state.gestureSide ?? (facing === 0 ? 1 : facing);
  const phase = state.walkPhase ?? 0;
  const twoPi = Math.PI * 2;
  const breath = state.breathOffset ?? 0;
  const carrying = state.heldProp === "black_bag";
  const carrySide = (state.carrySide ?? 1) as -1 | 1;
  // A heavy hanging bag drops that shoulder: lean the pill a few degrees toward the carrying side.
  const leanRad = deg2rad((state.torsoLeanDeg ?? 0) + (carrying ? carrySide * 3.5 : 0));
  const headTiltRad = deg2rad(state.headTiltDeg ?? 0);

  const isSitting = pose === "sitting_bent_knees";
  const isCrouch = pose === "crouch";
  const walkBob = pose === "walk_stride" ? Math.abs(Math.sin(twoPi * phase)) * -14 : 0;

  const legDrop = M.UPPER_LEG + M.LOWER_LEG - 4; // Sleek natural standing height (~304) without exaggerated bow-knees
  const torsoBottomY = isSitting
    ? M.SEAT_Y + breath * 0.5
    : isCrouch
      ? M.SOLE_Y - 130 + breath * 0.6
      : M.SOLE_Y - legDrop + walkBob + breath;
  const torsoTopY = torsoBottomY - M.TORSO_H;
  const torsoCenter: P2 = [M.CX, torsoTopY + M.TORSO_H * 0.5];
  const hipCenter: P2 = [M.CX, torsoBottomY - 22];

  // Zero-neck head placement directly atop pill torso
  const chinY = torsoTopY + M.CHIN_OVERLAP;
  const rawChin: P2 = [M.CX, chinY];
  const rawHeadCenter: P2 = [M.CX, chinY - M.HEAD_RY];

  const chinPivot = rotatePoint(rawChin, hipCenter, leanRad);
  const headCenter = rotatePoint(rotatePoint(rawHeadCenter, hipCenter, leanRad), chinPivot, headTiltRad);

  // ---------------- LEGS (2-bone IK) ----------------
  let leftLeg: LegChain;
  let rightLeg: LegChain;

  if (isSitting) {
    // Crisp Z-folded knees perched cleanly over a 3D bed edge, chair, or bridge beam!
    const sitDir = (facing !== 0 ? facing : 1) as -1 | 1;
    const hipL: P2 = [M.CX - 22 * sitDir, torsoBottomY - 14];
    const hipR: P2 = [M.CX + 26 * sitDir, torsoBottomY - 10];

    // Near/front leg: thigh angles forward/slightly down, knee bends cleanly, shin drops to angled L-bend foot
    const kneeR: P2 = [hipR[0] + sitDir * 124, hipR[1] + 24];
    const ankleR: P2 = [kneeR[0] - sitDir * 14, kneeR[1] + 158];
    const kneeL: P2 = [hipL[0] + sitDir * 108, hipL[1] + 18];
    const ankleL: P2 = [kneeL[0] - sitDir * 12, kneeL[1] + 152];

    leftLeg = {
      hip: hipL,
      knee: kneeL,
      ankle: ankleL,
      toe: computeFootToe(kneeL, ankleL, sitDir, 42),
      isFar: sitDir > 0,
    };
    rightLeg = {
      hip: hipR,
      knee: kneeR,
      ankle: ankleR,
      toe: computeFootToe(kneeR, ankleR, sitDir, 38),
      isFar: sitDir < 0,
    };
  } else if (isCrouch) {
    // Low squat / kneel-crouch: feet flat on the ground, thighs near horizontal, shins near vertical.
    if (facing === 0) {
      const hipL: P2 = [M.CX - 28, torsoBottomY - 14];
      const hipR: P2 = [M.CX + 28, torsoBottomY - 14];
      const kneeL: P2 = [M.CX - 116, torsoBottomY - 6];
      const kneeR: P2 = [M.CX + 116, torsoBottomY - 6];
      const ankleL: P2 = [M.CX - 62, M.SOLE_Y - 8];
      const ankleR: P2 = [M.CX + 62, M.SOLE_Y - 8];
      leftLeg = { hip: hipL, knee: kneeL, ankle: ankleL, toe: computeFootToe(kneeL, ankleL, -1, 40, M.FOOT_LEN * 0.7), isFar: false };
      rightLeg = { hip: hipR, knee: kneeR, ankle: ankleR, toe: computeFootToe(kneeR, ankleR, 1, 40, M.FOOT_LEN * 0.7), isFar: false };
    } else {
      const d = facing as -1 | 1;
      const hipN: P2 = [M.CX + d * 8, torsoBottomY - 14];
      const hipF: P2 = [M.CX - d * 8, torsoBottomY - 16];
      const kneeN: P2 = [M.CX + d * 150, torsoBottomY - 26];
      const kneeF: P2 = [M.CX + d * 126, torsoBottomY - 8];
      const ankleN: P2 = [M.CX + d * 104, M.SOLE_Y - 8];
      const ankleF: P2 = [M.CX + d * 70, M.SOLE_Y - 8];
      const near = { hip: hipN, knee: kneeN, ankle: ankleN, toe: computeFootToe(kneeN, ankleN, d, 40), isFar: false };
      const far = { hip: hipF, knee: kneeF, ankle: ankleF, toe: computeFootToe(kneeF, ankleF, d, 40), isFar: true };
      if (d > 0) {
        leftLeg = far;
        rightLeg = near;
      } else {
        leftLeg = near;
        rightLeg = far;
      }
    }
  } else if (pose === "walk_stride" && facing === 0) {
    // Frontal / back-view walk (toward or away from camera): feet stay under the hips and
    // alternate lifting, knees flex forward, a little side-to-side weight shift.
    const sL = Math.sin(twoPi * phase);
    const liftL = Math.max(0, sL) * 40;
    const liftR = Math.max(0, -sL) * 40;
    const shift = sL * 7;
    const hipL: P2 = [M.CX - 28 + shift, torsoBottomY - 16];
    const hipR: P2 = [M.CX + 28 + shift, torsoBottomY - 16];
    const ankleL: P2 = [M.CX - 34, M.SOLE_Y - 8 - liftL];
    const ankleR: P2 = [M.CX + 34, M.SOLE_Y - 8 - liftR];
    const kneeL: P2 = [(hipL[0] + ankleL[0]) * 0.5 - 6 - liftL * 0.25, (hipL[1] + ankleL[1]) * 0.5 - liftL * 0.2];
    const kneeR: P2 = [(hipR[0] + ankleR[0]) * 0.5 + 6 + liftR * 0.25, (hipR[1] + ankleR[1]) * 0.5 - liftR * 0.2];
    leftLeg = { hip: hipL, knee: kneeL, ankle: ankleL, toe: computeFootToe(kneeL, ankleL, -1, 40, M.FOOT_LEN * 0.7), isFar: false };
    rightLeg = { hip: hipR, knee: kneeR, ankle: ankleR, toe: computeFootToe(kneeR, ankleR, 1, 40, M.FOOT_LEN * 0.7), isFar: false };
  } else if (pose === "walk_stride") {
    const strideDir = (facing !== 0 ? facing : 1) as -1 | 1;
    const sL = Math.sin(twoPi * phase);
    const sR = Math.sin(twoPi * (phase + 0.5));
    const liftL = Math.max(0, Math.cos(twoPi * phase)) * 46;
    const liftR = Math.max(0, Math.cos(twoPi * (phase + 0.5))) * 46;

    const hipL: P2 = [M.CX - 26, torsoBottomY - 16];
    const hipR: P2 = [M.CX + 26, torsoBottomY - 16];
    const ankleLTarget: P2 = [M.CX - 20 + sL * 88 * strideDir, M.SOLE_Y - 10 - liftL];
    const ankleRTarget: P2 = [M.CX + 20 + sR * 88 * strideDir, M.SOLE_Y - 10 - liftR];

    const bend = strideDir > 0 ? -1 : 1;
    const ikL = solveTwoBoneIK(hipL, ankleLTarget, M.UPPER_LEG, M.LOWER_LEG, bend);
    const ikR = solveTwoBoneIK(hipR, ankleRTarget, M.UPPER_LEG, M.LOWER_LEG, bend);

    leftLeg = {
      hip: ikL.root,
      knee: ikL.mid,
      ankle: ikL.end,
      toe: computeFootToe(ikL.mid, ikL.end, strideDir, 40),
      isFar: sL < 0,
    };
    rightLeg = {
      hip: ikR.root,
      knee: ikR.mid,
      ankle: ikR.end,
      toe: computeFootToe(ikR.mid, ikR.end, strideDir, 40),
      isFar: sR < 0,
    };
  } else {
    // Grounded sleek standing A-stance (subtle organic 4–6 deg knee articulation, never bow-legged!)
    const hipL: P2 = [M.CX - 30, torsoBottomY - 14];
    const hipR: P2 = [M.CX + 30, torsoBottomY - 14];
    const footSpread = pose === "hand_on_hip" ? 48 : 42;
    const ankleLTarget: P2 = [M.CX - footSpread, M.SOLE_Y - 8];
    const ankleRTarget: P2 = [M.CX + footSpread, M.SOLE_Y - 8];

    // Subtle forward knee bend in facing direction (gives organic stance without diamond bowing)
    const kneeBias = facing !== 0 ? facing * 8 : 0;
    const kneeL: P2 = [(hipL[0] + ankleLTarget[0]) * 0.5 + kneeBias - 3, (hipL[1] + ankleLTarget[1]) * 0.5];
    const kneeR: P2 = [(hipR[0] + ankleRTarget[0]) * 0.5 + kneeBias + 3, (hipR[1] + ankleRTarget[1]) * 0.5];

    const toeDirL: -1 | 1 = facing > 0 ? 1 : -1;
    const toeDirR: -1 | 1 = facing < 0 ? -1 : 1;
    leftLeg = {
      hip: hipL,
      knee: kneeL,
      ankle: ankleLTarget,
      toe: computeFootToe(kneeL, ankleLTarget, toeDirL, 40),
      isFar: facing > 0,
    };
    rightLeg = {
      hip: hipR,
      knee: kneeR,
      ankle: ankleRTarget,
      toe: computeFootToe(kneeR, ankleRTarget, toeDirR, 40),
      isFar: facing < 0,
    };
  }

  // ---------------- ARMS (2-bone IK/FK) ----------------
  const shoulderOffsetX = M.TORSO_W * 0.45;
  const shoulderY = torsoTopY + 54;
  const rawShL: P2 = [M.CX - shoulderOffsetX, shoulderY];
  const rawShR: P2 = [M.CX + shoulderOffsetX, shoulderY];
  const shL = rotatePoint(rawShL, hipCenter, leanRad);
  const shR = rotatePoint(rawShR, hipCenter, leanRad);

  const armL1 = M.UPPER_ARM;
  const armL2 = M.LOWER_ARM;
  let leftArm: ArmChain;
  let rightArm: ArmChain;
  let prop: PropTransform | undefined;

  const held = state.heldProp ?? "none";

  if (upperPose === "two_hand_hold_prop") {
    // Sleek cozy two-hand grip: elbows drop naturally downward along the sides and forearms curve in to hold cup/prop!
    const dir = facing !== 0 ? facing : 1;
    const propCenterX = M.CX + dir * (isSitting ? 46 : 32);
    const propCenterY = torsoTopY + (isSitting ? 168 : 158) + breath * 0.6;
    const propPt = rotatePoint([propCenterX, propCenterY], hipCenter, leanRad);

    const gripHalfW = held === "clipboard" ? 36 : held === "rod" ? 32 : 25;
    const leftGrip: P2 = [propPt[0] - gripHalfW, propPt[1] + 8];
    const rightGrip: P2 = [propPt[0] + gripHalfW, propPt[1] + 6];

    // Compact natural elbow drop (shoulder -> down-outward elbow -> inward wrist gripping prop)
    const elbowL = rotatePoint([M.CX - shoulderOffsetX - 24, torsoTopY + 148], hipCenter, leanRad);
    const elbowR = rotatePoint([M.CX + shoulderOffsetX + 26 + dir * 10, torsoTopY + 148], hipCenter, leanRad);

    leftArm = { shoulder: shL, elbow: elbowL, wrist: leftGrip, inFront: true };
    rightArm = { shoulder: shR, elbow: elbowR, wrist: rightGrip, inFront: true };
    prop = {
      x: propPt[0],
      y: propPt[1],
      angleRad: leanRad * 0.5,
      leftGrip,
      rightGrip,
    };
  } else if (upperPose === "hand_on_hip") {
    // Primary arm: crisp classic sassy/authoritative elbow bent out, ball hand planted squarely on pill hip edge
    const hipEdge = rotatePoint([M.CX + side * (M.TORSO_W * 0.48), torsoBottomY - 62], hipCenter, leanRad);
    const primarySh = side < 0 ? shL : shR;
    const primaryIK = solveTwoBoneIK(primarySh, hipEdge, armL1, armL2, side < 0 ? 1 : -1);

    // Secondary arm: drops gracefully down from shoulder, forearm curves gently forward/up to hold prop (never pokes up!)
    const secSide = -side as -1 | 1;
    const secSh = secSide < 0 ? shL : shR;
    const secTarget =
      held !== "none"
        ? rotatePoint([M.CX + secSide * 130, torsoTopY + 150], hipCenter, leanRad)
        : rotatePoint([M.CX + secSide * 104, torsoBottomY + 4], hipCenter, leanRad);
    const secElbow =
      held !== "none"
        ? rotatePoint([M.CX + secSide * (shoulderOffsetX + 24), torsoTopY + 146], hipCenter, leanRad)
        : rotatePoint([M.CX + secSide * (shoulderOffsetX + 26), torsoTopY + 132], hipCenter, leanRad);

    const primaryChain: ArmChain = {
      shoulder: primaryIK.root,
      elbow: primaryIK.mid,
      wrist: primaryIK.end,
      inFront: true,
    };
    const secChain: ArmChain = {
      shoulder: secSh,
      elbow: secElbow,
      wrist: secTarget,
      inFront: held !== "none",
    };

    if (side < 0) {
      leftArm = primaryChain;
      rightArm = secChain;
    } else {
      leftArm = secChain;
      rightArm = primaryChain;
    }

    if (held !== "none") {
      prop = {
        x: secTarget[0] + secSide * 6,
        y: secTarget[1] - 6,
        angleRad: secSide * 0.12,
        leftGrip: secTarget,
        rightGrip: secTarget,
      };
    }
  } else if (upperPose === "point_or_present") {
    // Primary arm extends out & slightly up with natural soft downward elbow bend presenting/pointing!
    const primarySh = side < 0 ? shL : shR;
    const pointTarget = rotatePoint([M.CX + side * 212, torsoTopY + 76], hipCenter, leanRad);
    const primaryIK = solveTwoBoneIK(primarySh, pointTarget, armL1, armL2, side < 0 ? -1 : 1);

    // Secondary arm rests naturally on hip OR holds prop cleanly downward
    const secSide = -side as -1 | 1;
    const secSh = secSide < 0 ? shL : shR;
    const secTarget =
      held !== "none"
        ? rotatePoint([M.CX + secSide * 116, torsoTopY + 158], hipCenter, leanRad)
        : rotatePoint([M.CX + secSide * (M.TORSO_W * 0.49), torsoBottomY - 62], hipCenter, leanRad);
    const secElbow =
      held !== "none"
        ? rotatePoint([M.CX + secSide * (shoulderOffsetX + 24), torsoTopY + 144], hipCenter, leanRad)
        : solveTwoBoneIK(secSh, secTarget, armL1, armL2, secSide < 0 ? 1 : -1).mid;

    const primaryChain: ArmChain = {
      shoulder: primaryIK.root,
      elbow: primaryIK.mid,
      wrist: primaryIK.end,
      inFront: true,
    };
    const secChain: ArmChain = {
      shoulder: secSh,
      elbow: secElbow,
      wrist: secTarget,
      inFront: true,
    };

    if (side < 0) {
      leftArm = primaryChain;
      rightArm = secChain;
    } else {
      leftArm = secChain;
      rightArm = primaryChain;
    }

    if (held !== "none") {
      prop = {
        x: secTarget[0],
        y: secTarget[1] - 4,
        angleRad: secSide * 0.14,
        leftGrip: secTarget,
        rightGrip: secTarget,
      };
    }
  } else if (upperPose === "walk_stride") {
    const sw = Math.sin(twoPi * phase);
    const dir = facing !== 0 ? facing : 1;
    const tgtL = rotatePoint([M.CX - 90 - sw * 58 * dir, torsoBottomY + 4 - Math.abs(sw) * 22], hipCenter, leanRad);
    const tgtR = rotatePoint([M.CX + 90 + sw * 58 * dir, torsoBottomY + 4 - Math.abs(sw) * 22], hipCenter, leanRad);
    const ikL = solveTwoBoneIK(shL, tgtL, armL1, armL2, 1);
    const ikR = solveTwoBoneIK(shR, tgtR, armL1, armL2, -1);
    leftArm = { shoulder: ikL.root, elbow: ikL.mid, wrist: ikL.end, inFront: sw * dir < 0 };
    rightArm = { shoulder: ikR.root, elbow: ikR.mid, wrist: ikR.end, inFront: sw * dir >= 0 };
  } else {
    // idle_relaxed (or sitting with hands resting gently on lap/bed)
    const sway = Math.sin(twoPi * phase) * 6;
    const tgtL = isSitting
      ? rotatePoint([M.CX - 72, torsoBottomY - 8], hipCenter, leanRad)
      : rotatePoint([M.CX - 104 + sway, torsoBottomY + 4], hipCenter, leanRad);
    const tgtR = isSitting
      ? rotatePoint([M.CX + 72, torsoBottomY - 8], hipCenter, leanRad)
      : rotatePoint([M.CX + 104 - sway, torsoBottomY + 4], hipCenter, leanRad);
    const ikL = solveTwoBoneIK(shL, tgtL, armL1, armL2, 1);
    const ikR = solveTwoBoneIK(shR, tgtR, armL1, armL2, -1);
    leftArm = { shoulder: ikL.root, elbow: ikL.mid, wrist: ikL.end, inFront: isSitting };
    rightArm = { shoulder: ikR.root, elbow: ikR.mid, wrist: ikR.end, inFront: isSitting };
  }

  // Heavy hanging bag: the carrying arm hangs nearly straight down, slightly out from the pill,
  // the bag knot sits in the ball hand and the bag hangs below it.
  if (carrying) {
    const drop = state.carryDrop ?? 0;
    const sh = carrySide < 0 ? shL : shR;
    const wrist: P2 = [M.CX + carrySide * (M.TORSO_W * (facing === 0 ? 0.6 : 0.3)), torsoBottomY + 24 + drop];
    const ik = solveTwoBoneIK(sh, wrist, armL1, armL2, carrySide < 0 ? 1 : -1);
    const chain: ArmChain = { shoulder: ik.root, elbow: ik.mid, wrist: ik.end, inFront: true };
    if (carrySide < 0) leftArm = chain;
    else rightArm = chain;
    prop = {
      x: ik.end[0],
      y: ik.end[1],
      angleRad: state.carrySwing ?? 0,
      leftGrip: ik.end,
      rightGrip: ik.end,
    };
  }

  // Phone in one hand: held up in front of the chest (reading) or pressed to the ear.
  if (held === "phone" || held === "phone_lit") {
    const ps = (state.gestureSide ?? (facing === 0 ? 1 : facing)) as -1 | 1;
    const r = Math.max(0, Math.min(1, state.phoneRaise ?? 0));
    const sh = ps < 0 ? shL : shR;
    const front = rotatePoint([M.CX + ps * 46, torsoTopY + 128], hipCenter, leanRad);
    const ear: P2 = [headCenter[0] + ps * (M.HEAD_RX + 4), headCenter[1] + 40];
    const tgt: P2 = [front[0] + (ear[0] - front[0]) * r, front[1] + (ear[1] - front[1]) * r];
    const ik = solveTwoBoneIK(sh, tgt, armL1, armL2, ps < 0 ? (r > 0.5 ? -1 : 1) : r > 0.5 ? 1 : -1);
    const chain: ArmChain = { shoulder: ik.root, elbow: ik.mid, wrist: ik.end, inFront: true };
    if (ps < 0) leftArm = chain;
    else rightArm = chain;
    prop = {
      x: ik.end[0],
      y: ik.end[1],
      angleRad: ps * 0.38 * r,
      leftGrip: ik.end,
      rightGrip: ik.end,
    };
  }

  return {
    hipCenter,
    torsoCenter,
    torsoTopY,
    torsoBottomY,
    headCenter,
    chinPivot,
    headTiltRad,
    torsoLeanRad: leanRad,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    prop,
    anchorY: state.anchorMode === "seat" || isSitting ? M.SEAT_Y : M.SOLE_Y,
  };
}

/** Underdamped spring ease (0 -> 1 with crisp slight cartoon overshoot). */
export function springEase(t: number, stiffness = 14, damping = 5.5): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const decay = Math.exp(-damping * t);
  return 1 - decay * (Math.cos(stiffness * t) + (damping / stiffness) * Math.sin(stiffness * t));
}

/** Map an English word & local 0..1 progress inside that word to crisp 2D lip-sync phoneme shapes. */
export function phonemeFromWord(word: string, progress: number): Phoneme {
  const clean = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!clean) return "rest";
  const idx = Math.min(clean.length - 1, Math.floor(progress * clean.length));
  const ch = clean[idx];
  if ("bmpfv".includes(ch)) return "M";
  if ("ouwq".includes(ch)) return "O";
  if ("eiy".includes(ch)) return "E";
  if ("a".includes(ch)) return "A";
  // Consonants between vowels stay slightly open on alternating beats so talking feels lively
  return idx % 2 === 0 ? "A" : "E";
}

export interface MicroAnimResult {
  breathOffset: number;
  headTiltDeg: number;
  torsoLeanDeg: number;
  browBounce: number;
  blink: boolean;
  phoneme: Phoneme;
  expressionOverride?: ExpressionName;
}

/**
 * Evaluate continuous micro-animation for a character at a given frame:
 * - Subtle idle breathing bob
 * - Snappy spring-eased head tilts (10–20°) & torso leans on dialogue beats
 * - Eyebrow bounces on stressed words
 * - Voiceover-synced phoneme lip-sync + natural periodic blinks
 */
export function evaluateMicroAnim(
  frame: number,
  fps: number,
  opts: {
    seed?: number;
    speakerId?: string;
    words?: WordTiming[];
    beats?: DialogueBeat[];
    baseHeadTiltDeg?: number;
    baseTorsoLeanDeg?: number;
    speakingFallback?: boolean;
  } = {}
): MicroAnimResult {
  const t = frame / fps;
  const seed = opts.seed ?? 1;

  // 1. Continuous idle breathing bob (zero frozen frames)
  const breathOffset = Math.sin(t * 2.5 + seed * 1.7) * 3.8;

  // 2. Natural periodic blinks (~every 3.1s, 3 frames long, staggered per character)
  const blinkCycle = 94 + (seed % 5) * 11;
  const blinkPhase = (frame + seed * 29) % blinkCycle;
  const blink = blinkPhase >= 0 && blinkPhase < 3;

  // 3. Spring-eased dialogue beats (snappy 10–20° head tilts & torso leans)
  let headTiltDeg = (opts.baseHeadTiltDeg ?? 0) + Math.sin(t * 1.4 + seed * 2.3) * 1.8;
  let torsoLeanDeg = (opts.baseTorsoLeanDeg ?? 0) + Math.sin(t * 1.1 + seed * 0.9) * 1.1;
  let expressionOverride: ExpressionName | undefined;

  if (opts.beats && opts.beats.length > 0) {
    let prevTilt = opts.baseHeadTiltDeg ?? 0;
    let prevLean = opts.baseTorsoLeanDeg ?? 0;
    for (const beat of opts.beats) {
      if (frame >= beat.frame) {
        const dt = (frame - beat.frame) / (fps * 0.28); // snappy ~0.28s settle
        const k = springEase(Math.min(1, dt));
        const targetTilt = beat.headTiltDeg ?? prevTilt;
        const targetLean = beat.torsoLeanDeg ?? prevLean;
        headTiltDeg = prevTilt + (targetTilt - prevTilt) * k + Math.sin(t * 1.5 + seed) * 1.2;
        torsoLeanDeg = prevLean + (targetLean - prevLean) * k + Math.sin(t * 1.1 + seed) * 0.8;
        prevTilt = targetTilt;
        prevLean = targetLean;
        if (beat.expression) expressionOverride = beat.expression;
      }
    }
  }

  // 4. Voiceover lip-sync + eyebrow bounces on stressed words
  let phoneme: Phoneme = "rest";
  let browBounce = 0;

  if (opts.words && opts.words.length > 0) {
    const active = opts.words.find(
      (w) => t >= w.s && t < w.e && (!opts.speakerId || !w.speaker || w.speaker === opts.speakerId)
    );
    if (active) {
      const dur = Math.max(0.05, active.e - active.s);
      const localP = Math.max(0, Math.min(0.999, (t - active.s) / dur));
      phoneme = phonemeFromWord(active.w, localP);
      const isStressed = Boolean(active.stress) || active.w.length >= 6 || /[!?.]$/.test(active.w);
      if (isStressed) {
        browBounce = Math.sin(Math.min(1, localP * 1.8) * Math.PI);
      }
    }
  } else if (opts.speakingFallback) {
    const seq: Phoneme[] = ["A", "E", "O", "M", "A", "E", "rest"];
    phoneme = seq[Math.floor(frame / 4 + seed) % seq.length];
    browBounce = Math.max(0, Math.sin(t * 5.2 + seed) ** 4);
  }

  return {
    breathOffset,
    headTiltDeg,
    torsoLeanDeg,
    browBounce,
    blink,
    phoneme,
    expressionOverride,
  };
}
