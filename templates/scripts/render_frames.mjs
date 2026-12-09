#!/usr/bin/env node
// Render an explicit list of frames as PNG stills from the cached bundle, each with its own shotId input prop.
// Usage: node templates/scripts/render_frames.mjs --comp VolcanoShort --list frames.json
//   frames.json: [{ "f": 481, "shotId": 7, "out": "out/volcano/repair/f0481.png" }, ...]
import fs from "node:fs";
import path from "node:path";
import { renderStill, selectComposition } from "@remotion/renderer";

const args = process.argv.slice(2);
const getArg = (flag, def) => {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};
const compId = getArg("--comp", "VolcanoShort");
const list = JSON.parse(fs.readFileSync(getArg("--list", "frames.json"), "utf8"));
const serveUrl = path.resolve(getArg("--bundle-dir", ".remotion-bundle"));
const browserExecutable = ["/usr/bin/google-chrome", "/usr/bin/chromium-browser", "/usr/bin/chromium"].find((p) =>
  fs.existsSync(p)
);
const chromiumOptions = { gl: process.env.REMOTION_GL || "swangle" };

const composition = await selectComposition({
  serveUrl,
  id: compId,
  browserExecutable,
  chromiumOptions,
  timeoutInMilliseconds: 180000,
});
for (const item of list) {
  if (fs.existsSync(item.out) && !args.includes("--force")) continue;
  fs.mkdirSync(path.dirname(item.out), { recursive: true });
  const t0 = Date.now();
  await renderStill({
    composition,
    serveUrl,
    frame: item.f,
    scale: 1,
    imageFormat: "png",
    output: item.out,
    inputProps: { shotId: item.shotId },
    browserExecutable,
    chromiumOptions,
    timeoutInMilliseconds: 180000,
  });
  console.log(`[frames] f=${item.f} shot=${item.shotId} -> ${item.out} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
}
