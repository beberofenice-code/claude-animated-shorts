#!/usr/bin/env python3
"""Detect and repair isolated capture-glitch frames in a stitched (silent) short.

Software-GL (swangle) captures occasionally grab a mis-sized WebGL framebuffer: the frame shows a squashed,
tiled scene with no HTML overlay. Such a frame differs strongly from BOTH neighbours while the neighbours still
match each other, which separates it from real cuts and fast motion.

  detect:  python3 fix_glitch_frames.py detect  <video.mp4> <timeline.json> <out.json>
  repair:  python3 fix_glitch_frames.py repair  <video.mp4> <stills_dir> <out.mp4>   (stills named f0000.png)
"""
import json
import subprocess
import sys

import numpy as np

W, H = 90, 160


def read_small(path):
    cmd = ["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={W}:{H}:flags=area", "-f", "rawvideo", "-pix_fmt", "gray", "-"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)


def detect(video, timeline, out):
    fr = read_small(video)
    n = len(fr)
    tl = json.load(open(timeline))
    cuts = {s["a"] for s in tl["shots"]}
    d = lambda a, b: float(np.abs(fr[a] - fr[b]).mean())
    bad = []
    f = 1
    while f < n - 1:
        # isolated run of 1-2 glitch frames between good neighbours f-1 and f+k
        for k in (1, 2, 3):
            if f + k >= n:
                break
            if any(c in range(f, f + k + 1) for c in cuts):
                continue
            outer = d(f - 1, f + k)
            inner = min(d(f - 1, f + j) for j in range(k))
            if inner > 6.0 and inner > 3.5 * max(outer, 0.8):
                bad.extend(range(f, f + k))
                f += k
                break
        f += 1
    shots = tl["shots"]
    items = []
    for b in sorted(set(bad)):
        sh = next((s for s in shots if s["a"] <= b < s["b"]), shots[-1])
        items.append({"f": b, "shotId": sh["id"]})
    json.dump(items, open(out, "w"), indent=1)
    print(f"[glitch] {len(items)} suspect frames: {[i['f'] for i in items]}")


def repair(video, stills_dir, out):
    import os
    from PIL import Image

    probe = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=width,height", "-of", "csv=p=0", video],
        capture_output=True, text=True, check=True,
    ).stdout.strip().split(",")
    w, h = int(probe[0]), int(probe[1])
    dec = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-i", video, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE
    )
    enc = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}", "-r", "30", "-i", "-",
         "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p", "-r", "30", "-fps_mode", "cfr",
         "-movflags", "+faststart", out],
        stdin=subprocess.PIPE,
    )
    size = w * h * 3
    i = fixed = 0
    while True:
        buf = dec.stdout.read(size)
        if len(buf) < size:
            break
        p = os.path.join(stills_dir, f"f{i:04d}.png")
        if os.path.exists(p):
            buf = np.asarray(Image.open(p).convert("RGB").resize((w, h), Image.LANCZOS), np.uint8).tobytes()
            fixed += 1
        enc.stdin.write(buf)
        i += 1
    enc.stdin.close()
    enc.wait()
    dec.wait()
    print(f"[glitch] wrote {out}: {i} frames, {fixed} replaced")


if __name__ == "__main__":
    mode = sys.argv[1]
    if mode == "detect":
        detect(sys.argv[2], sys.argv[3], sys.argv[4])
    else:
        repair(sys.argv[2], sys.argv[3], sys.argv[4])
