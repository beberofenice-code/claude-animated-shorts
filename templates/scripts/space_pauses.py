#!/usr/bin/env python3
"""Re-space dramatic pauses in a tightened ElevenLabs take and tag words with speakers.

gen_voice_v4.py collapses every long silence; horror / mystery pacing wants deliberate beats back.
This inserts clean silence AFTER chosen word indices (room tone is added later by mix.py), remaps
word timestamps, optionally adds a lead-in, and assigns a `speaker` per narration line so the
composition can lip-sync characters and tint dialogue captions.

Usage:
  python3 templates/scripts/space_pauses.py --voice voice/voice.wav --words voice/words.json \
      --spec pauses.json --out-voice voice/voice_spaced.wav --out-words src/scenes/xWords.json
spec.json: {"lead": 0.1, "pauses": {"9": 0.6, "15": 0.5}, "lines": [[0, 9, "narrator"], ...]}
  pauses: extra silence (s) inserted after word index N; lines: [firstWordIdx, lastWordIdx, speaker]
"""
import argparse
import json
import wave
import numpy as np

SR = 48000


def read_wav(path):
    with wave.open(path, "rb") as wf:
        assert wf.getframerate() == SR and wf.getnchannels() == 1 and wf.getsampwidth() == 2
        return np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float64)


def write_wav(path, x):
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(np.clip(np.round(x), -32768, 32767).astype(np.int16).tobytes())


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--voice", required=True)
    ap.add_argument("--words", required=True)
    ap.add_argument("--spec", required=True)
    ap.add_argument("--out-voice", required=True)
    ap.add_argument("--out-words", required=True)
    args = ap.parse_args()

    x = read_wav(args.voice)
    words = json.load(open(args.words, encoding="utf-8"))
    spec = json.load(open(args.spec, encoding="utf-8"))
    lead = float(spec.get("lead", 0.0))
    pauses = {int(k): float(v) for k, v in spec.get("pauses", {}).items()}
    lines = spec.get("lines", [])

    # Cut points: the acoustic midpoint between word i end and word i+1 start.
    segments = []
    out_words = []
    cursor = 0.0  # source time already emitted
    shift = lead
    pieces = [np.zeros(int(lead * SR))]
    for i, w in enumerate(words):
        nw = {"w": w["w"], "s": round(w["s"] + shift, 3), "e": round(w["e"] + shift, 3)}
        out_words.append(nw)
        if i in pauses and i + 1 < len(words):
            cut = 0.5 * (w["e"] + words[i + 1]["s"])
            a, b = int(cursor * SR), int(cut * SR)
            seg = x[a:b].copy()
            fo = min(int(0.02 * SR), len(seg))
            if fo > 0:
                seg[-fo:] *= np.linspace(1.0, 0.0, fo)
            pieces.append(seg)
            pieces.append(np.zeros(int(pauses[i] * SR)))
            cursor = cut
            shift += pauses[i]
    tail = x[int(cursor * SR):].copy()
    fi = min(int(0.02 * SR), len(tail))
    if fi > 0 and cursor > 0:
        tail[:fi] *= np.linspace(0.0, 1.0, fi)
    pieces.append(tail)
    y = np.concatenate(pieces)

    for a, b, spk in lines:
        for i in range(a, b + 1):
            if 0 <= i < len(out_words):
                out_words[i]["speaker"] = spk
    for w in out_words:
        w["stress"] = bool(w["w"].rstrip().endswith((".", "!", "?", ":", "...")) or len(w["w"]) >= 8)

    write_wav(args.out_voice, y)
    json.dump(out_words, open(args.out_words, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print(f"[space_pauses] {len(x)/SR:.3f}s -> {len(y)/SR:.3f}s ({int(round(len(y)/SR*30))} frames); "
          f"first word {out_words[0]['s']:.2f}s, last word ends {out_words[-1]['e']:.2f}s; {len(pauses)} pauses inserted")


if __name__ == "__main__":
    main()
