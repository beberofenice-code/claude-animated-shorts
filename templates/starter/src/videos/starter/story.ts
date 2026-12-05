// Master timeline for the starter short template.
// Every shot boundary, camera move, flash, kick, DOF cue, and character beat is locked
// 2-3 frames ahead of voice/words.json.
import type { LightMode } from "./lights";

export const FPS = 30;
export const TOTAL = 360; // 12.00 s starter skeleton (expand per script duration)
export type V3 = [number, number, number];

export type SetId = "plaza_day" | "alley_golden";

export type ShotDef = {
  id: number;
  a: number;
  b: number;
  light: LightMode;
  set: SetId;
  xfade?: number;
  sunAz?: number;
  sunEl?: number;
};

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 180, light: "day", set: "plaza_day" },
  { id: 2, a: 180, b: TOTAL, light: "golden", set: "alley_golden", xfade: 6 },
];

export type FlashEvent = { f: number; curve: number[]; color?: string };
export const FLASHES: FlashEvent[] = [
  { f: 178, curve: [0.92, 0.72, 0.42, 0.16], color: "#ffffff" },
];

export const flashAt = (f: number): { opacity: number; color: string } => {
  let opacity = 0;
  let color = "#ffffff";
  for (const fl of FLASHES) {
    const k = f - fl.f;
    if (k >= 0 && k < fl.curve.length && fl.curve[k] > opacity) {
      opacity = fl.curve[k];
      color = fl.color ?? "#ffffff";
    }
  }
  return { opacity, color };
};

export const shotAt = (f: number): ShotDef =>
  SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];

export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = s.xfade;
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) {
      return [
        { id: s.id - 1, alpha: 1 },
        { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) },
      ];
    }
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- story key timings (auto-exported as timeline.json events) ----------------
export const F_HOOK = 12;
export const F_REVEAL = 96;
export const F_TWIST = 240;

// ---------------- camera engine ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type ShotCam = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => ShotCam };

const mixCam = (a: Cam, b: Cam, k: number): Cam => ({
  pos: [a.pos[0] + (b.pos[0] - a.pos[0]) * k, a.pos[1] + (b.pos[1] - a.pos[1]) * k, a.pos[2] + (b.pos[2] - a.pos[2]) * k],
  look: [a.look[0] + (b.look[0] - a.look[0]) * k, a.look[1] + (b.look[1] - a.look[1]) * k, a.look[2] + (b.look[2] - a.look[2]) * k],
  fov: a.fov + (b.fov - a.fov) * k,
  roll: a.roll + (b.roll - a.roll) * k,
});
const fullCam = (c: ShotCam): Cam => ({ fov: 40, roll: 0, ...c });
const runKeys = (keys: Key[], f: number): Cam => {
  let cur = fullCam(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? fullCam(k.s(f)) : mixCam(cur, fullCam(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};

/** Continuous creeping push-in so zero frames are static (>= 0.25 %/f) */
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 24) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) {
    for (let i = 0; i < Math.min(x, n); i++) {
      s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
    }
  }
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): ShotCam => ({
  pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k],
  look,
  ...rest,
});

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: (f) => dolly([-3.2, 2.5, 10.6], [0.0, 1.7, 0.0], pushK(f, 0, 0.0028), { fov: 42, roll: -1.4 }) },
    { f: 88, dur: 28, s: (f) => dolly([1.4, 2.2, 7.2], [0.0, 1.65, 0.2], pushK(f, 88, 0.0032, 0.0052, 22), { fov: 38, roll: 2.2 }) },
  ],
  2: [
    { f: 180, s: (f) => dolly([-2.8, 2.3, 9.2], [0.0, 1.65, 0.0], pushK(f, 180, 0.0028), { fov: 41, roll: -1.2 }) },
    { f: 236, dur: 26, s: (f) => dolly([0.8, 2.1, 6.2], [0.0, 1.65, 0.2], pushK(f, 236, 0.0034, 0.0056, 22), { fov: 36, roll: 2.0 }) },
  ],
};

export const KICKS: [number, number][] = [
  [F_TWIST, 0.18],
];

export const camAt = (id: number, f: number): Cam => {
  const c = runKeys(CAMS[id], f);
  let dx = 0, dy = 0, dr = 0;
  for (const [kf, amp] of KICKS) {
    const k = f - kf;
    if (k >= 0 && k < 7) {
      const s = (k % 2 ? -1 : 1) * amp * Math.exp(-k * 0.42);
      dx += s * 0.45; dy += s * 0.28; dr += s * 3.8;
    }
  }
  return {
    pos: [c.pos[0] + dx, c.pos[1] + dy, c.pos[2]],
    look: [c.look[0] + dx * 0.35, c.look[1] + dy * 0.35, c.look[2]],
    fov: c.fov,
    roll: c.roll + dr,
  };
};

export type Dof = { cInf: number; focus?: (f: number) => V3 };
export const dofAt = (f: number): Dof => {
  if (f >= 92 && f < 180) return { cInf: 11, focus: () => [0.0, 1.65, 0.2] };
  if (f >= 236) return { cInf: 12, focus: () => [0.0, 1.65, 0.2] };
  return { cInf: 0 };
};
