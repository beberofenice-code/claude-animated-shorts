// Fast-paced Camera Director for 70s (1:10, 2,100-frame @ 30fps) vertical 720x1280 animated shorts.
// Enforces 1.5–3.5s cuts (~22–32 shots per 70s Short), low Dutch angles (3–8 deg), foreground-prop OTS,
// two-shots, close-up reactions, continuous push-in + subtle handheld drift + SFX-synced camera shake.
import * as THREE from "three";

export type V3 = [number, number, number];

export type ShotAngleType =
  | "low_dutch"
  | "foreground_ots"
  | "two_shot"
  | "closeup_reaction"
  | "medium_action"
  | "wide_establish";

export interface DirectorShot {
  id: number;
  /** Start frame (inclusive). */
  a: number;
  /** End frame (exclusive). Duration (b - a) should stay within 45–105 frames (1.5–3.5s). */
  b: number;
  /** Scene/environment slug ("garage" | "room" | "dusk_mine" | custom). */
  scene: string;
  angleType: ShotAngleType;
  /** Start camera position. */
  posFrom: V3;
  /** End camera position (guarantees continuous creeping push-in / glide). */
  posTo: V3;
  /** Start look-at target. */
  lookFrom: V3;
  /** End look-at target. */
  lookTo: V3;
  /** Field of view in degrees (typically 34–46). */
  fov?: number;
  /** Dutch tilt roll in degrees (typically 3°–8° on low_dutch, 0°–2° otherwise). */
  dutchDeg?: number;
  /** Subtle handheld float amplitude in meters (default 0.018). */
  handheldAmp?: number;
  /** Optional SFX-synced impact shake frames inside this shot. */
  shakeFrames?: number[];
  /** Shake intensity in meters (default 0.055). */
  shakeAmp?: number;
  /** Thin-lens Bokeh blur strength at infinity (px @ 720x1280). */
  bokehStrength: number;
  /** Optional explicit world focus point (defaults to interpolated look-at point). */
  focusPoint?: V3;
  /** Optional crossfade frames into this shot (0 = hard cut). */
  xfade?: number;
  /** Optional label for timeline export & QA. */
  label?: string;
}

export interface EvaluatedCamera {
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
  fov: number;
  rollRad: number;
  focusDistance: number;
  bokehStrength: number;
}

const smootherstep = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
};

/** Evaluate continuous camera motion, Dutch roll, handheld drift, SFX impact shake, and focus distance. */
export function evaluateShotCamera(shot: DirectorShot, frame: number, fps = 30): EvaluatedCamera {
  const dur = Math.max(1, shot.b - shot.a);
  const rawU = Math.max(0, Math.min(1, (frame - shot.a) / dur));
  // Blend linear + smootherstep so motion never stalls at start or end of a shot
  const u = rawU * 0.65 + smootherstep(rawU) * 0.35;
  const t = frame / fps;

  const pos = new THREE.Vector3(
    shot.posFrom[0] + (shot.posTo[0] - shot.posFrom[0]) * u,
    shot.posFrom[1] + (shot.posTo[1] - shot.posFrom[1]) * u,
    shot.posFrom[2] + (shot.posTo[2] - shot.posFrom[2]) * u
  );
  const look = new THREE.Vector3(
    shot.lookFrom[0] + (shot.lookTo[0] - shot.lookFrom[0]) * u,
    shot.lookFrom[1] + (shot.lookTo[1] - shot.lookFrom[1]) * u,
    shot.lookFrom[2] + (shot.lookTo[2] - shot.lookFrom[2]) * u
  );

  // Subtle organic handheld drift (layered irrational-ratio sines)
  const hh = shot.handheldAmp ?? 0.016;
  if (hh > 0) {
    pos.x += (Math.sin(t * 1.37 + shot.id * 2.1) * 0.65 + Math.cos(t * 2.71 + shot.id) * 0.35) * hh;
    pos.y += (Math.cos(t * 1.63 + shot.id * 1.4) * 0.65 + Math.sin(t * 3.09 + shot.id) * 0.35) * hh * 0.75;
    look.x += Math.sin(t * 1.19 + shot.id) * hh * 0.45;
    look.y += Math.cos(t * 1.51 + shot.id) * hh * 0.35;
  }

  // SFX-synced camera impact shake (crisp 7-frame damped impulse)
  let shakeRoll = 0;
  if (shot.shakeFrames && shot.shakeFrames.length > 0) {
    const amp = shot.shakeAmp ?? 0.055;
    for (const sf of shot.shakeFrames) {
      const df = frame - sf;
      if (df >= 0 && df < 9) {
        const decay = Math.exp(-df * 0.42);
        const sx = Math.sin(df * 2.9 + sf) * amp * decay;
        const sy = Math.cos(df * 3.7 + sf * 0.5) * amp * 0.8 * decay;
        pos.x += sx;
        pos.y += sy;
        look.x += sx * 0.5;
        look.y += sy * 0.5;
        shakeRoll += Math.sin(df * 4.1) * 0.025 * decay;
      }
    }
  }

  const rollRad = THREE.MathUtils.degToRad(shot.dutchDeg ?? 0) + shakeRoll;

  // Compute view-axis focus distance cleanly for ThinLensBokehEffect
  const fwd = look.clone().sub(pos).normalize();
  const fpt = shot.focusPoint ? new THREE.Vector3(...shot.focusPoint) : look.clone();
  const focusDistance = Math.max(0.4, fpt.sub(pos).dot(fwd));

  return {
    position: pos,
    lookAt: look,
    fov: shot.fov ?? 38,
    rollRad,
    focusDistance,
    bokehStrength: shot.bokehStrength,
  };
}

/** Apply an EvaluatedCamera directly onto a Three.js PerspectiveCamera (including Dutch roll). */
export function applyCameraState(cam: THREE.PerspectiveCamera, state: EvaluatedCamera) {
  cam.position.copy(state.position);
  cam.fov = state.fov;
  cam.up.set(0, 1, 0);
  cam.lookAt(state.lookAt);
  if (Math.abs(state.rollRad) > 1e-5) {
    cam.rotateZ(state.rollRad);
  }
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
}

export interface ShotValidationReport {
  ok: boolean;
  warnings: string[];
  shotCount: number;
  avgShotSeconds: number;
  distinctAngleTypes: number;
}

/** Validate 70s (1:10) Short shot cadence (22–32 shots, 1.5–3.5s per cut, varied angles, continuous motion). */
export function validateShotSchedule(shots: DirectorShot[], totalFrames: number, fps = 30): ShotValidationReport {
  const warnings: string[] = [];
  const distinct = new Set<ShotAngleType>();

  for (let i = 0; i < shots.length; i++) {
    const s = shots[i];
    distinct.add(s.angleType);
    const durS = (s.b - s.a) / fps;
    if (durS < 1.35 || durS > 3.8) {
      warnings.push(`Shot ${s.id} duration ${durS.toFixed(2)}s outside 1.5–3.5s fast-cut target.`);
    }
    if (i > 0 && shots[i - 1].angleType === s.angleType && shots[i - 1].scene === s.scene) {
      warnings.push(`Shots ${shots[i - 1].id} & ${s.id} repeat identical angleType "${s.angleType}" in same scene.`);
    }
    const moveDist = Math.hypot(
      s.posTo[0] - s.posFrom[0],
      s.posTo[1] - s.posFrom[1],
      s.posTo[2] - s.posFrom[2]
    );
    if (moveDist < 0.04) {
      warnings.push(`Shot ${s.id} has static camera (posFrom == posTo); add continuous push-in/glide.`);
    }
  }

  const totalDur = totalFrames / fps;
  const minShots = Math.max(15, Math.round(totalDur / 3.5));
  const maxShots = Math.max(24, Math.round(totalDur / 2.1));
  if (totalDur >= 45 && (shots.length < minShots || shots.length > maxShots)) {
    warnings.push(`${Math.round(totalDur)}s Short has ${shots.length} shots; target is ${minShots}–${maxShots} shots (1.5–3.5s cuts).`);
  }

  return {
    ok: warnings.length === 0,
    warnings,
    shotCount: shots.length,
    avgShotSeconds: shots.length ? totalDur / shots.length : 0,
    distinctAngleTypes: distinct.size,
  };
}
