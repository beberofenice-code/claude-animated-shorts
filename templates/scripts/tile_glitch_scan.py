#!/usr/bin/env python3
"""Find capture-glitch frames by their signature: the page repeats itself vertically with a fixed period.

Usage: python3 tile_glitch_scan.py <video.mp4|image.png ...>  -> prints JSON list of glitched frame indices / files
"""
import json
import subprocess
import sys

import numpy as np
from PIL import Image

SW, SH = 180, 320


def tile_score(g):
    """Min mean-abs-diff between the frame and itself shifted down by s rows (s ~ 15-45% of height)."""
    best = 1e9
    for s in range(int(SH * 0.15), int(SH * 0.45)):
        d = np.abs(g[:-s] - g[s:]).mean()
        best = min(best, d)
    return best


def frames(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={SW}:{SH}", "-f", "rawvideo", "-pix_fmt", "gray", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, SH, SW).astype(np.float32)


if __name__ == "__main__":
    thr = 2.5
    if sys.argv[1].endswith(".mp4"):
        F = frames(sys.argv[1])
        sc = [tile_score(f) for f in F]
        bad = [i for i, v in enumerate(sc) if v < thr]
        if len(sys.argv) > 2:
            np.save(sys.argv[2], np.array(sc))
        print(json.dumps(bad))
    else:
        out = []
        for p in sys.argv[1:]:
            g = np.asarray(Image.open(p).convert("L").resize((SW, SH)), np.float32)
            if tile_score(g) < thr:
                out.append(p)
        print(json.dumps(out))
