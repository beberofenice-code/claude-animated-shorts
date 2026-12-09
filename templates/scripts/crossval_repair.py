#!/usr/bin/env python3
"""Cross-validate two independent renders of every shot chunk and repair capture glitches.

Software-GL (swangle) captures sometimes return a corrupt, tiled page screenshot at random frames. Clean
frames are deterministic, so two render passes agree everywhere except where either pass glitched. For each
disagreeing frame, a fresh PNG still is rendered and the video frame closest to it is kept; the still itself
is used when neither pass matches it.

  python3 templates/scripts/crossval_repair.py --timeline out/volcano/timeline.json \
      --a out/volcano/chunks --b out/volcano_b/chunks --out out/volcano/chunks_fixed --comp VolcanoShort
Then stitch from --out with stitch_2k.py --chunks-dir.
"""
import argparse
import json
import os
import subprocess

import numpy as np
from PIL import Image

W, H = 720, 1280
SW, SH = 90, 160


def decode(path):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True
    ).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3)


def small(fr):
    return np.asarray(Image.fromarray(fr).convert("L").resize((SW, SH), Image.BILINEAR), np.float32)


def encode(frames, out):
    enc = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", "30", "-i", "-",
         "-c:v", "libx264", "-preset", "medium", "-crf", "14", "-pix_fmt", "yuv420p", "-color_range", "tv", out],
        stdin=subprocess.PIPE,
    )
    for f in frames:
        enc.stdin.write(f.tobytes())
    enc.stdin.close()
    enc.wait()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--timeline", required=True)
    ap.add_argument("--a", required=True)
    ap.add_argument("--b", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--comp", default="VolcanoShort")
    ap.add_argument("--thresh", type=float, default=3.0)
    args = ap.parse_args()

    tl = json.load(open(args.timeline))
    os.makedirs(args.out, exist_ok=True)
    stills_dir = os.path.join(args.out, "stills")
    plan = {}
    todo = []
    # Pass 1: find disagreements
    for s in tl["shots"]:
        name = f"shot_{s['id']:02d}.mp4"
        A = decode(os.path.join(args.a, name))
        B = decode(os.path.join(args.b, name))
        n = min(len(A), len(B))
        bad = [i for i in range(n) if np.abs(small(A[i]) - small(B[i])).mean() > args.thresh]
        plan[s["id"]] = bad
        for i in bad:
            todo.append({"f": s["a"] + i, "shotId": s["id"], "out": os.path.join(stills_dir, f"s{s['id']:02d}_f{s['a'] + i:04d}.png")})
        print(f"[crossval] shot {s['id']:02d}: {n} frames, {len(bad)} disagree {[(s['a'] + i) for i in bad]}", flush=True)
    json.dump(todo, open(os.path.join(args.out, "frames.json"), "w"), indent=1)
    print(f"[crossval] rendering {len(todo)} referee stills ...", flush=True)
    if todo:
        subprocess.run(
            ["node", "templates/scripts/render_frames.mjs", "--comp", args.comp, "--list", os.path.join(args.out, "frames.json")],
            check=True,
        )
    # Pass 2: rebuild chunks from A, choosing the referee-closest frame where passes disagree
    report = []
    for s in tl["shots"]:
        name = f"shot_{s['id']:02d}.mp4"
        A = decode(os.path.join(args.a, name))
        B = decode(os.path.join(args.b, name))
        frames = [f for f in A]
        for i in plan[s["id"]]:
            ref = np.asarray(Image.open(os.path.join(stills_dir, f"s{s['id']:02d}_f{s['a'] + i:04d}.png")).convert("RGB"), np.uint8)
            rs = small(ref)
            da = np.abs(small(A[i]) - rs).mean()
            db = np.abs(small(B[i]) - rs).mean() if i < len(B) else 1e9
            if min(da, db) <= args.thresh:
                pick = "A" if da <= db else "B"
                frames[i] = A[i] if pick == "A" else B[i]
            else:
                pick = "still"
                frames[i] = ref
            report.append((s["a"] + i, pick, round(float(da), 2), round(float(db), 2)))
        encode(frames, os.path.join(args.out, name))
    with open(os.path.join(args.out, "report.txt"), "w") as fh:
        for r in report:
            fh.write(f"f={r[0]} pick={r[1]} dA={r[2]} dB={r[3]}\n")
    picks = [r[1] for r in report]
    print(f"[crossval] repaired: A={picks.count('A')} B={picks.count('B')} still={picks.count('still')}")


if __name__ == "__main__":
    main()
