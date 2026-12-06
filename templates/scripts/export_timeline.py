#!/usr/bin/env python3
"""Validate shot variety and export <out>/<slug>/timeline.json + shots_qa.json.

Usage:
  python3 templates/scripts/export_timeline.py --story templates/starter/story_starter.py --out-dir out/starter
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from blender.render_short import export_timeline, load_story_module  # noqa: E402


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--story", default=str(REPO_ROOT / "templates" / "starter" / "story_starter.py"))
    ap.add_argument("--out-dir", default="")
    args = ap.parse_args()

    story_path = Path(args.story).resolve()
    mod = load_story_module(story_path)
    slug = getattr(mod, "SLUG", story_path.stem.replace("story_", ""))
    out_dir = Path(args.out_dir) if args.out_dir else (REPO_ROOT / "out" / slug)
    export_timeline(mod, out_dir)


if __name__ == "__main__":
    main()
