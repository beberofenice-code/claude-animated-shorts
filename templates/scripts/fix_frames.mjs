// Usage: node templates/scripts/fix_frames.mjs <f1,f2,...> <outDir> [concurrency=1]  (comp LostArmyShort; edit id for others)
// Re-render given frames through renderMedia (same pipeline as the chunks), 3-frame windows, concurrency 1.
import { renderMedia, selectComposition } from "@remotion/renderer";
import path from "node:path";
import fs from "node:fs";
const serveUrl = path.resolve(".remotion-bundle");
const frames = process.argv[2].split(",").map(Number);
const outDir = path.resolve(process.argv[3]);
const conc = Number(process.argv[4] || 1);
fs.mkdirSync(outDir, { recursive: true });
const chromiumOptions = { gl: "swangle" };
const browserExecutable = "/usr/bin/google-chrome";
const composition = await selectComposition({ serveUrl, id: "LostArmyShort", inputProps: {}, browserExecutable, chromiumOptions });
// merge into windows
const wins = [];
for (const f of frames.sort((a, b) => a - b)) {
  const a = Math.max(0, f - 1), b = Math.min(1499, f + 1);
  const last = wins[wins.length - 1];
  if (last && a <= last[1] + 1) last[1] = Math.max(last[1], b); else wins.push([a, b]);
}
for (const [a, b] of wins) {
  const out = path.join(outDir, `w_${String(a).padStart(4, "0")}_${String(b).padStart(4, "0")}.mp4`);
  if (fs.existsSync(out)) continue;
  await renderMedia({ composition, serveUrl, codec: "h264", crf: 16, imageFormat: "jpeg", jpegQuality: 95,
    frameRange: [a, b], concurrency: conc, outputLocation: out, inputProps: {}, browserExecutable, chromiumOptions, timeoutInMilliseconds: 180000 });
  console.log("done", a, b);
}
