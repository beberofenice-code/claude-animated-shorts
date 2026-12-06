#!/usr/bin/env python3
"""Assemble rendered Blender EEVEE Next frames into 720x1280 @ 30fps CFR MP4 via FFmpeg.

Applies crossfades, flash frames, optional diegetic HUD (● REC, timestamp, MPH),
lower-third 1-3 word bold white outlined captions, and -14 LUFS AAC audio.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from blender.assemble_video import main  # noqa: E402

if __name__ == "__main__":
    main()
