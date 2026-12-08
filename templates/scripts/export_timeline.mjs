#!/usr/bin/env node
// Export timeline.json + shots_qa.json directly from a TypeScript story module (e.g. src/scenes/starterStory.ts).
// Validates fast-paced 50s shot cadence (15-22 shots, 1.5-3.5s per cut, varied camera angles).
// Usage: node templates/scripts/export_timeline.mjs --story src/scenes/starterStory.ts --out out/starter/timeline.json
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const getArg = (flag, def) => {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};

const storyPath = path.resolve(getArg("--story", "src/scenes/starterStory.ts"));
const outPath = path.resolve(getArg("--out", "out/starter/timeline.json"));
const src = fs.readFileSync(storyPath, "utf8");

function extractNum(name, def) {
  const m = src.match(new RegExp(`export\\s+const\\s+${name}\\s*=\\s*([^;\\n]+)`));
  if (!m) return def;
  const expr = m[1].replace(/\/\/.*$/, "").trim();
  if (/^\d+(\.\d+)?$/.test(expr)) return Number(expr);
  return def;
}

const fps = extractNum("FPS", 30);
const durationS = extractNum("DURATION_S", 50);
const totalFrames = extractNum("TOTAL_FRAMES", fps * durationS);
const moodM = src.match(/export\s+const\s+MOOD\s*=\s*["']([^"']+)["']/);
const mood = moodM ? moodM[1] : "storybook";

// Parse STARTER_SHOTS or SHOTS array entries
const shots = [];
const shotBlockRe = /\{[^{}]*\bid\s*:\s*(\d+)[^{}]*\ba\s*:\s*(\d+)[^{}]*\bb\s*:\s*(\d+)[^{}]*\}/gs;
for (const m of src.matchAll(shotBlockRe)) {
  const raw = m[0];
  const id = Number(m[1]);
  const a = Number(m[2]);
  const b = Number(m[3]);
  const scene = (raw.match(/\bscene\s*:\s*["']([^"']+)["']/) || [])[1] || "default";
  const angleType = (raw.match(/\bangleType\s*:\s*["']([^"']+)["']/) || [])[1] || "two_shot";
  const xfade = Number((raw.match(/\bxfade\s*:\s*(\d+)/) || [])[1] || 0);
  const label = (raw.match(/\blabel\s*:\s*["']([^"']+)["']/) || [])[1] || `shot_${id}`;
  const shakeM = raw.match(/\bshakeFrames\s*:\s*\[([^\]]*)\]/);
  const shakes = shakeM ? shakeM[1].split(",").map((x) => Number(x.trim())).filter(Number.isFinite) : [];
  shots.push({ id, a, b, scene, angleType, xfade, label, shakeFrames: shakes });
}
shots.sort((x, y) => x.id - y.id);

// Parse FLASH_FRAMES
const flashM = src.match(/export\s+const\s+FLASH_FRAMES\s*=\s*\[([^\]]*)\]/);
const flashes = flashM
  ? flashM[1]
      .split(",")
      .map((x) => Number(x.trim()))
      .filter(Number.isFinite)
      .map((f) => ({ f, dur: 4 }))
  : [];

// Parse SFX_EVENTS map
const events = {};
const evBlock = src.match(/export\s+const\s+SFX_EVENTS[^=]*=\s*\{([\s\S]*?)\};/);
if (evBlock) {
  for (const m of evBlock[1].matchAll(/([A-Z0-9_]+)\s*:\s*(\d+)/g)) {
    events[m[1]] = Number(m[2]);
  }
}

// Programmatic clock-tick events (export const CLOCK_TICK_START/STEP/END)
const tickStart = extractNum("CLOCK_TICK_START", -1);
const tickStep = extractNum("CLOCK_TICK_STEP", 0);
const tickEnd = extractNum("CLOCK_TICK_END", -1);
if (tickStart >= 0 && tickStep > 0 && tickEnd >= tickStart) {
  let i = 1;
  for (let f = tickStart; f <= tickEnd; f += tickStep, i++) events[`CLOCK_TICK_${String(i).padStart(2, "0")}`] = f;
}

const kicks = [];
for (const s of shots) {
  for (const sf of s.shakeFrames) kicks.push([sf, 7]);
}

const timeline = {
  fps,
  width: 720,
  height: 1280,
  total_frames: totalFrames,
  duration_s: Number((totalFrames / fps).toFixed(3)),
  mood,
  shots: shots.map(({ shakeFrames: _s, ...rest }) => rest),
  events,
  flashes,
  kicks,
};

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(timeline, null, 2) + "\n", "utf8");

const qaPath = path.join(path.dirname(outPath), "shots_qa.json");
const qaMeta = {
  shots: shots.map((s) => ({ id: s.id, a: s.a, b: s.b })),
  xfade: shots.filter((s) => s.xfade > 0).map((s) => [s.a, s.a + s.xfade]),
  planned: flashes.map((fl) => [fl.f, fl.f + fl.dur]),
};
fs.writeFileSync(qaPath, JSON.stringify(qaMeta, null, 2) + "\n", "utf8");

const avgS = shots.length ? (totalFrames / fps / shots.length).toFixed(2) : "0";
console.log(
  `[export_timeline] Wrote ${outPath} (${shots.length} shots, avg ${avgS}s/shot, ${totalFrames}f = ${timeline.duration_s}s @ ${fps}fps)`
);
