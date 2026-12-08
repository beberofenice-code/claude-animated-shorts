#!/usr/bin/env python3
"""Fit a narration take into the 50 s Short by a mild uniform time-stretch (ffmpeg atempo) and
scale its word timestamps to match. Use when gen_voice_v4.py at speed 1.2 still overruns ~49.5 s.

Usage: python3 templates/scripts/fit_voice.py --voice-dir stories/<slug>/voice --target 49.4
Writes <voice-dir>/voice_fit.wav and <voice-dir>/words_fit.json (voice.wav / words.json are kept).
"""
import argparse
import json
import os
import subprocess
import wave


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--voice-dir", default="voice")
    ap.add_argument("--target", type=float, default=49.4, help="target duration in seconds (last word must end < 50 s)")
    args = ap.parse_args()

    src = os.path.join(args.voice_dir, "voice.wav")
    words_path = os.path.join(args.voice_dir, "words.json")
    with wave.open(src) as w:
        dur = w.getnframes() / w.getframerate()
    ratio = dur / args.target
    out_wav = os.path.join(args.voice_dir, "voice_fit.wav")
    out_words = os.path.join(args.voice_dir, "words_fit.json")
    if ratio <= 1.0:
        print(f"[fit_voice] {src} is {dur:.3f} s <= target {args.target} s; copying unchanged.")
        ratio = 1.0
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", out_wav], check=True)
    else:
        if ratio > 1.25:
            print(f"[fit_voice] WARNING: atempo {ratio:.3f} is aggressive; shorten the script instead if speech sounds rushed.")
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", src, "-af", f"atempo={ratio:.5f}", "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", out_wav],
            check=True,
        )
    words = json.load(open(words_path, encoding="utf-8"))
    for w in words:
        w["s"] = round(w["s"] / ratio, 3)
        w["e"] = round(w["e"] / ratio, 3)
    with open(out_words, "w", encoding="utf-8") as f:
        json.dump(words, f, indent=1, ensure_ascii=False)
    with wave.open(out_wav) as w:
        fit = w.getnframes() / w.getframerate()
    print(f"[fit_voice] {dur:.3f} s -> {fit:.3f} s (atempo {ratio:.4f}); last word ends {words[-1]['e']:.3f} s -> {out_wav}, {out_words}")


if __name__ == "__main__":
    main()
