// Master timeline for the starter short template (default delivery spec: 720x1280, 35s, 30fps CFR).
// IMPORTANT: Keep ONLY `import type` here so scripts/export_timeline.mjs can compile story.ts standalone.
// Every shot boundary, camera move, flash, kick, DOF cue, and beat locks 2-3 frames ahead of voice/words.json.
import type { LightMode } from "./lights";

export type WordTiming = { w: string; s: number; e: number; speaker?: string };
export const FPS = 30;
export const TOTAL = 1050; // 35.00 s default (~33-37 s, ~85-95 spoken words)
export type V3 = [number, number, number];

export type SetId = "highway_day" | "highway_dusk" | "cockpit_rain" | "garage_night";

export type ShotAngle =
  | "through_windshield_quarter"
  | "low_wheel_bumper"
  | "dashboard_pov"
  | "interior_ots"
  | "high_angle"
  | "micro_prop_closeup";

export type ShotDef = {
  id: number;
  a: number;
  b: number;
  light: LightMode;
  set: SetId;
  angle: ShotAngle;
  wet_road?: boolean;
  hud?: { mode: "dashcam" | "bodycam" | "cctv"; mph?: number; label?: string };
  xfade?: number;
  sunAz?: number;
  sunEl?: number;
};

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => {
  const x = clamp01(u);
  return x * x * x * (x * (6 * x - 15) + 10);
};

// 6 high-variety shots spanning all 4 named lighting presets (never two identical static wide shots in a row)
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 180, light: "daylight_vivid", set: "highway_day", angle: "through_windshield_quarter", sunAz: 132, sunEl: 42 },
  { id: 2, a: 180, b: 360, light: "daylight_vivid", set: "highway_day", angle: "high_angle", sunAz: 118, sunEl: 46 },
  { id: 3, a: 360, b: 555, light: "dusk_purple_gold", set: "highway_dusk", angle: "low_wheel_bumper", xfade: 6, sunAz: 2, sunEl: 9 },
  { id: 4, a: 555, b: 735, light: "rain_overcast", set: "cockpit_rain", angle: "interior_ots", wet_road: true, hud: { mode: "dashcam", mph: 48 }, xfade: 4 },
  { id: 5, a: 735, b: 885, light: "rain_overcast", set: "cockpit_rain", angle: "dashboard_pov", wet_road: true, hud: { mode: "dashcam", mph: 62 } },
  { id: 6, a: 885, b: TOTAL, light: "night_warm_spill", set: "garage_night", angle: "micro_prop_closeup", xfade: 6 },
];

export type FlashEvent = { f: number; curve: number[]; color?: string };
export const FLASHES: FlashEvent[] = [
  { f: 178, curve: [0.85, 0.55, 0.28, 0.10], color: "#ffffff" },
  { f: 553, curve: [0.90, 0.68, 0.36, 0.14], color: "#dcebff" },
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
export const F_MERGE = 195;
export const F_SUNSET = 372;
export const F_STORM = 564;
export const F_ALERT = 750;
export const F_TWIST = F_ALERT;
export const F_REVEAL = 915;

// Placeholder word timings for lower-third 1-3 word captions (replace with voice/words.json on real projects)
export const SAMPLE_WORDS: WordTiming[] = [
  { w: "HE", s: 0.2, e: 0.45 }, { w: "BOUGHT", s: 0.45, e: 0.85 }, { w: "THE", s: 0.85, e: 1.0 },
  { w: "CHEAPEST", s: 1.0, e: 1.5 }, { w: "CAR", s: 1.5, e: 1.9 },
  { w: "ON", s: 2.1, e: 2.3 }, { w: "THE", s: 2.3, e: 2.45 }, { w: "LOT.", s: 2.45, e: 2.95 },
  { w: "CLEAR", s: 6.2, e: 6.6 }, { w: "SKIES.", s: 6.6, e: 7.2 },
  { w: "EMPTY", s: 7.5, e: 7.95 }, { w: "HIGHWAY.", s: 7.95, e: 8.6 },
  { w: "BY", s: 12.2, e: 12.45 }, { w: "SUNSET,", s: 12.45, e: 13.05 },
  { w: "ZERO", s: 13.4, e: 13.85 }, { w: "BRAKES.", s: 13.85, e: 14.6 },
  { w: "THEN", s: 18.7, e: 19.0 }, { w: "THE", s: 19.0, e: 19.15 }, { w: "RAIN", s: 19.15, e: 19.55 }, { w: "HIT.", s: 19.55, e: 20.1 },
  { w: "SIXTY-TWO", s: 24.8, e: 25.4 }, { w: "MPH.", s: 25.4, e: 26.0 },
  { w: "FINAL", s: 30.2, e: 30.7 }, { w: "NOTICE.", s: 30.7, e: 31.6 },
];

// ---------------- camera engine ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type ShotCam = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => ShotCam };

const mixCam = (a: Cam, b: Cam, k: number): Cam => ({
  pos: [
    a.pos[0] + (b.pos[0] - a.pos[0]) * k,
    a.pos[1] + (b.pos[1] - a.pos[1]) * k,
    a.pos[2] + (b.pos[2] - a.pos[2]) * k,
  ],
  look: [
    a.look[0] + (b.look[0] - a.look[0]) * k,
    a.look[1] + (b.look[1] - a.look[1]) * k,
    a.look[2] + (b.look[2] - a.look[2]) * k,
  ],
  fov: a.fov + (b.fov - a.fov) * k,
  roll: a.roll + (b.roll - a.roll) * k,
});
const fullCam = (c: ShotCam): Cam => ({ fov: 42, roll: 0, ...c });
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
  pos: [
    look[0] + (pos[0] - look[0]) * k,
    look[1] + (pos[1] - look[1]) * k,
    look[2] + (pos[2] - look[2]) * k,
  ],
  look,
  ...rest,
});

const CAMS: Record<number, Key[]> = {
  // Shot 1: Through-windshield front-quarter shot (daylight_vivid)
  1: [
    { f: 0, s: (f) => dolly([-2.72, 1.56, 5.20], [0.16, 0.96, -0.10], pushK(f, 0, 0.0020), { fov: 40, roll: -1.1 }) },
    { f: 96, dur: 28, s: (f) => dolly([-1.75, 1.38, 3.45], [0.22, 1.02, -0.10], pushK(f, 96, 0.0024, 0.0040, 20), { fov: 37, roll: 0.9 }) },
  ],
  // Shot 2: Elevated high-angle crane tracking shot (daylight_vivid)
  2: [
    { f: 180, s: (f) => dolly([4.6, 5.8, 7.2], [0.0, 0.9, -1.5], pushK(f, 180, 0.0024), { fov: 44, roll: 0.8 }) },
  ],
  // Shot 3: Low rear-quarter wheel/bumper chase angle (dusk_purple_gold)
  3: [
    { f: 360, s: (f) => dolly([-0.95, 0.96, -0.45], [0.12, 1.18, 16.5], pushK(f, 360, 0.0022), { fov: 46, roll: 1.2 }) },
    { f: 465, dur: 26, s: (f) => dolly([-0.32, 0.80, 1.25], [0.85, 1.08, 14.0], pushK(f, 465, 0.0026), { fov: 44, roll: -1.0 }) },
  ],
  // Shot 4: Interior over-the-shoulder cockpit shot (rain_overcast + wet_road)
  4: [
    { f: 555, s: (f) => dolly([0.04, 1.32, -1.32], [0.16, 0.96, 3.6], pushK(f, 555, 0.0016), { fov: 66, roll: -0.6 }) },
  ],
  // Shot 5: First-person dashboard POV pushing toward speedometer & wipers (rain_overcast + wet_road)
  5: [
    { f: 735, s: (f) => dolly([0.22, 1.16, -0.42], [0.14, 0.96, 5.5], pushK(f, 735, 0.0020), { fov: 56, roll: 0.5 }) },
  ],
  // Shot 6: Warm amber garage desk micro-prop close-up pulling back to reveal hero (night_warm_spill)
  6: [
    { f: 885, s: (f) => dolly([-0.38, 1.22, -0.35], [-0.45, 1.00, -1.45], pushK(f, 885, 0.0018), { fov: 36, roll: -1.0 }) },
    { f: 955, dur: 32, s: (f) => dolly([0.38, 1.46, 2.35], [-0.08, 1.05, -1.35], pushK(f, 955, 0.0020), { fov: 42, roll: 0.4 }) },
  ],
};

export const KICKS: [number, number][] = [
  [F_SUNSET, 0.14],
  [F_STORM, 0.22],
  [F_ALERT, 0.16],
];

export const camAt = (id: number, f: number): Cam => {
  const c = runKeys(CAMS[id] ?? CAMS[1], f);
  let dx = 0, dy = 0, dr = 0;
  for (const [kf, amp] of KICKS) {
    const k = f - kf;
    if (k >= 0 && k < 7) {
      const s = (k % 2 ? -1 : 1) * amp * Math.exp(-k * 0.42);
      dx += s * 0.35;
      dy += s * 0.22;
      dr += s * 3.2;
    }
  }
  return {
    pos: [c.pos[0] + dx, c.pos[1] + dy, c.pos[2]],
    look: [c.look[0] + dx * 0.3, c.look[1] + dy * 0.3, c.look[2]],
    fov: c.fov,
    roll: c.roll + dr,
  };
};

export type Dof = { cInf: number; focus?: (f: number) => V3 };
export const dofAt = (f: number): Dof => {
  if (f < 180) return { cInf: 3.5, focus: () => [0.22, 1.00, -0.10] };
  if (f >= 360 && f < 555) return { cInf: 2.5, focus: () => [0.92, 0.90, 6.2] };
  if (f >= 555 && f < 885) return { cInf: 0.0 };
  if (f >= 885) return { cInf: 3.5, focus: () => [-0.15, 1.05, -1.25] };
  return { cInf: 2 };
};
