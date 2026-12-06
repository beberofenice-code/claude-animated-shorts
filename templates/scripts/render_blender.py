#!/usr/bin/env python3
"""Invoke headless Blender 4.2+ EEVEE Next safely (always keeping -b before -P).

Usage:
  python3 templates/scripts/render_blender.py --story templates/starter/story_starter.py --mode stills
  python3 templates/scripts/render_blender.py --story templates/starter/story_starter.py --mode render-shots --audio audio/mix.wav
"""
from __future__ import annotations

import argparse
import os
import subprocess
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from blender.config import BLENDER_BIN, DEFAULT_EEVEE_SAMPLES  # noqa: E402


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--story", default=str(REPO_ROOT / "templates" / "starter" / "story_starter.py"))
    ap.add_argument("--mode", default="stills", choices=["export", "stills", "render-shots"])
    ap.add_argument("--out-dir", default="")
    ap.add_argument("--samples", type=int, default=DEFAULT_EEVEE_SAMPLES)
    ap.add_argument("--shots", default="")
    ap.add_argument("--max-frames", type=int, default=0)
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--audio", default="")
    ap.add_argument("--words", default="")
    ap.add_argument("--out-mp4", default="")
    ap.add_argument("--no-stitch", action="store_true")
    ap.add_argument("--no-captions", action="store_true")
    args = ap.parse_args()

    if not os.path.exists(BLENDER_BIN):
        sys.exit(f"Blender binary not found at {BLENDER_BIN}. Run: bash tools/setup_blender.sh")

    # CRITICAL: always place -b before -P script.py
    cmd = [
        BLENDER_BIN,
        "-b",
        "-P",
        str(REPO_ROOT / "blender" / "render_short.py"),
        "--",
        "--story",
        str(Path(args.story).resolve()),
        "--mode",
        args.mode,
        "--samples",
        str(args.samples),
    ]
    if args.out_dir:
        cmd += ["--out-dir", args.out_dir]
    if args.shots:
        cmd += ["--shots", args.shots]
    if args.max_frames > 0:
        cmd += ["--max-frames", str(args.max_frames)]
    if args.force:
        cmd.append("--force")
    if args.audio:
        cmd += ["--audio", args.audio]
    if args.words:
        cmd += ["--words", args.words]
    if args.out_mp4:
        cmd += ["--out-mp4", args.out_mp4]
    if args.no_stitch:
        cmd.append("--no-stitch")
    if args.no_captions:
        cmd.append("--no-captions")

    print(f"[render_blender] Running: {' '.join(cmd)}")
    subprocess.run(cmd, check=True)


if __name__ == "__main__":
    main()
