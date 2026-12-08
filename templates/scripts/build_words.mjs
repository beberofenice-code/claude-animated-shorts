#!/usr/bin/env node
// Build speaker-tagged word timings (WordTiming[]) for a story composition from stories/<slug>/lines.json.
//   lines.json: [{ "t": <line start seconds>, "segments": [{ "speaker": "narrator"|"<characterId>", "text": "..." }] }]
// Synthetic mode (no voiceover yet; timings estimated from the line start times):
//   node templates/scripts/build_words.mjs --lines stories/hapunan/lines.json --out src/scenes/stories/hapunanWords.json --duration 50
// Voice mode (real ElevenLabs word timestamps from gen_voice_v4.py):
//   node templates/scripts/build_words.mjs --lines stories/hapunan/lines.json --voice stories/hapunan/voice/words.json --out src/scenes/stories/hapunanWords.json
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const getArg = (flag, def) => {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};
const linesPath = path.resolve(getArg("--lines", "stories/hapunan/lines.json"));
const voicePath = getArg("--voice", "");
const outPath = path.resolve(getArg("--out", "src/scenes/stories/hapunanWords.json"));
const duration = Number(getArg("--duration", "50"));

const lines = JSON.parse(fs.readFileSync(linesPath, "utf8"));
const letters = (w) => w.replace(/[^\p{L}\p{N}]/gu, "");
const isStress = (w) => /[!?.…]$/.test(w) || letters(w).length >= 8;

const flat = [];
lines.forEach((ln, li) => {
  for (const seg of ln.segments) {
    for (const w of seg.text.split(/\s+/).filter(Boolean)) flat.push({ w, speaker: seg.speaker, line: li });
  }
});

const out = [];
if (voicePath && fs.existsSync(voicePath)) {
  const vw = JSON.parse(fs.readFileSync(voicePath, "utf8"));
  if (vw.length !== flat.length) {
    console.warn(`[build_words] WARNING: voice has ${vw.length} words but lines.json has ${flat.length}; aligning proportionally.`);
  }
  for (let i = 0; i < flat.length; i++) {
    const j = Math.min(vw.length - 1, Math.round((i * (vw.length - 1)) / Math.max(1, flat.length - 1)));
    out.push({ w: flat[i].w, s: vw[j].s, e: vw[j].e, speaker: flat[i].speaker, stress: isStress(flat[i].w) });
  }
  console.log(`[build_words] Used real voice timestamps from ${voicePath}`);
} else {
  lines.forEach((ln, li) => {
    const words = flat.filter((f) => f.line === li);
    const nextT = li + 1 < lines.length ? lines[li + 1].t - 0.14 : duration - 0.3;
    const span = Math.max(0.6, nextT - ln.t);
    // Weight each word by its length (Tagalog syllables ~ letters / 2.6) plus a pause after punctuation
    const weights = words.map((x) => 0.55 + letters(x.w).length / 3.0 + (/[,.!?…]$/.test(x.w) ? 0.55 : 0));
    const total = weights.reduce((a, b) => a + b, 0);
    let t = ln.t;
    words.forEach((x, i) => {
      const d = (span * weights[i]) / total;
      out.push({ w: x.w, s: Number(t.toFixed(3)), e: Number((t + d * 0.9).toFixed(3)), speaker: x.speaker, stress: isStress(x.w) });
      t += d;
    });
  });
  console.log(`[build_words] Synthetic timings (no voice file) for ${flat.length} words across ${lines.length} lines`);
}

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(out, null, 1) + "\n", "utf8");
console.log(`[build_words] Wrote ${outPath} (${out.length} words, ${out[0].s}s -> ${out[out.length - 1].e}s)`);
