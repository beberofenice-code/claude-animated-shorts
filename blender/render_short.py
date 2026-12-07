"""Unified Blender 4.2+ EEVEE Next production renderer & timeline exporter.

Modes:
  export        Validate shot-variety grammar & write <out>/timeline.json + shots_qa.json
  stills        Render 1 midpoint still per shot into <out>/stills/ (fast visual gate)
  render-shots  Render per-shot frame sequences in Blender EEVEE Next & assemble via FFmpeg

Invocation (always keep -b before -P):
  ./tools/blender/blender -b -P blender/render_short.py -- --story templates/starter/story_starter.py --mode export
  ./tools/blender/blender -b -P blender/render_short.py -- --story templates/starter/story_starter.py --mode stills
  ./tools/blender/blender -b -P blender/render_short.py -- --story templates/starter/story_starter.py --mode render-shots --audio audio/mix.wav
"""
from __future__ import annotations

import argparse
import importlib.util
import json
import sys
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from blender.config import CANONICAL_ANGLES, DEFAULT_EEVEE_SAMPLES, FPS, HEIGHT, TOTAL_FRAMES, WIDTH  # noqa: E402


def load_story_module(story_path: Path):
    spec = importlib.util.spec_from_file_location("story_mod", str(story_path))
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Could not load story module from {story_path}")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def validate_shot_variety(shots: list[dict[str, Any]]) -> None:
    """Enforce strict shot-variety rules so consecutive shots never repeat static wide framings."""
    if not shots:
        raise ValueError("Story SHOTS list cannot be empty.")
    prev_angle = None
    seen_angles = set()
    for s in shots:
        angle = s.get("angle")
        if angle not in CANONICAL_ANGLES:
            raise ValueError(
                f"Shot {s['id']} uses invalid angle '{angle}'. Must be one of {CANONICAL_ANGLES}."
            )
        if prev_angle is not None and angle == prev_angle:
            raise ValueError(
                f"Shot-variety violation: Shot {s['id']} repeats consecutive angle '{angle}'. Vary angle/height/FOV!"
            )
        prev_angle = angle
        seen_angles.add(angle)
    if len(shots) >= 3 and len(seen_angles) < 3:
        raise ValueError(f"Shot-variety violation: {len(shots)} shots only use {len(seen_angles)} distinct angles ({seen_angles}).")


def export_timeline(mod, out_dir: Path) -> tuple[Path, Path]:
    out_dir.mkdir(parents=True, exist_ok=True)
    fps = int(getattr(mod, "FPS", FPS))
    total = int(getattr(mod, "TOTAL", TOTAL_FRAMES))
    shots = list(mod.SHOTS)
    validate_shot_variety(shots)

    events = {
        k: int(v)
        for k, v in sorted(vars(mod).items(), key=lambda kv: kv[1] if isinstance(kv[1], int) else 0)
        if k.startswith("F_") and isinstance(v, int)
    }
    flashes = list(getattr(mod, "FLASHES", []))
    kicks = list(getattr(mod, "KICKS", []))
    sample_words = list(getattr(mod, "SAMPLE_WORDS", []))

    timeline = {
        "fps": fps,
        "total_frames": total,
        "duration_s": round(total / fps, 4),
        "width": int(getattr(mod, "WIDTH", WIDTH)),
        "height": int(getattr(mod, "HEIGHT", HEIGHT)),
        "samples": int(getattr(mod, "EEVEE_SAMPLES", DEFAULT_EEVEE_SAMPLES)),
        "shots": shots,
        "flashes": flashes,
        "kicks": kicks,
        "events": events,
        "sample_words": sample_words,
    }
    tl_path = out_dir / "timeline.json"
    tl_path.write_text(json.dumps(timeline, indent=2), encoding="utf-8")

    xfade_ranges = []
    for s in shots:
        xf = int(s.get("xfade", 0))
        if xf > 0:
            xfade_ranges.append([max(0, int(s["a"]) - xf), min(total, int(s["a"]) + xf)])

    planned = [[int(fl["f"]), int(fl["f"]) + len(fl.get("curve", [1, 1, 1, 1])) + 1] for fl in flashes]
    for k in kicks:
        kf = int(k[0] if isinstance(k, (list, tuple)) else k)
        planned.append([kf - 1, kf + 9])

    qa_meta = {
        "shots": [{"id": int(s["id"]), "a": int(s["a"]), "b": int(s["b"])} for s in shots],
        "xfade": xfade_ranges,
        "planned": planned,
    }
    qa_path = out_dir / "shots_qa.json"
    qa_path.write_text(json.dumps(qa_meta, indent=2), encoding="utf-8")
    print(f"[export] Wrote {tl_path} & {qa_path} ({len(shots)} shots, {total} frames = {total / fps:.2f}s @ {fps}fps)")
    return tl_path, qa_path


def run_blender_render(mod, out_dir: Path, mode: str, samples: int, only_shots: set[int] | None, max_frames: int, force: bool) -> None:
    import bpy  # type: ignore
    from blender.config import clear_scene, ensure_collection  # noqa: E402
    from blender.materials import assert_no_world_outlines  # noqa: E402

    clear_scene()
    col = ensure_collection("ShortProduction")
    state = mod.build_production_sets(col, samples=samples)
    assert_no_world_outlines(bpy.data.objects)

    scene = bpy.context.scene
    shots = list(mod.SHOTS)
    total = int(getattr(mod, "TOTAL", TOTAL_FRAMES))

    if mode == "stills":
        stills_dir = out_dir / "stills"
        stills_dir.mkdir(parents=True, exist_ok=True)
        scene.render.image_settings.file_format = "JPEG"
        scene.render.image_settings.quality = 92
        for s in shots:
            sid = int(s["id"])
            if only_shots and sid not in only_shots:
                continue
            mid_f = (int(s["a"]) + int(s["b"])) // 2
            mod.update_production_frame(state, s, mid_f, samples=samples)
            out_file = stills_dir / f"shot_{sid:02d}_f{mid_f:04d}.jpg"
            scene.render.filepath = str(out_file)
            bpy.ops.render.render(write_still=True)
            print(f"[stills] Shot {sid:02d} f={mid_f} -> {out_file}")
        return

    if mode == "render-shots":
        frames_root = out_dir / "frames"
        frames_root.mkdir(parents=True, exist_ok=True)
        scene.render.image_settings.file_format = "PNG"
        for idx, s in enumerate(shots):
            sid = int(s["id"])
            if only_shots and sid not in only_shots:
                continue
            next_xf = int(shots[idx + 1].get("xfade", 0)) if idx + 1 < len(shots) else 0
            # assemble_video blends the incoming shot from (a - xfade//2), so render that lead-in too.
            own_xf = int(s.get("xfade", 0)) if idx > 0 else 0
            start_f = max(0, int(s["a"]) - own_xf // 2)
            end_f = min(total - 1, int(s["b"]) - 1 + next_xf)
            if max_frames > 0:
                end_f = min(end_f, start_f + max_frames - 1)

            shot_dir = frames_root / f"shot_{sid:02d}"
            shot_dir.mkdir(parents=True, exist_ok=True)
            for f in range(start_f, end_f + 1):
                fpath = shot_dir / f"frame_{f:04d}.png"
                if fpath.exists() and not force:
                    continue
                mod.update_production_frame(state, s, f, samples=samples)
                scene.render.filepath = str(fpath)
                bpy.ops.render.render(write_still=True)
            print(f"[render-shots] Shot {sid:02d} frames {start_f}..{end_f} ready in {shot_dir}")


def main() -> None:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--story", default=str(REPO_ROOT / "templates" / "starter" / "story_starter.py"))
    ap.add_argument("--mode", default="export", choices=["export", "stills", "render-shots"])
    ap.add_argument("--out-dir", default="")
    ap.add_argument("--samples", type=int, default=DEFAULT_EEVEE_SAMPLES)
    ap.add_argument("--shots", default="", help="Comma-separated shot IDs to render")
    ap.add_argument("--max-frames", type=int, default=0, help="Optional cap per shot for quick tests")
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--audio", default="")
    ap.add_argument("--words", default="")
    ap.add_argument("--out-mp4", default="")
    ap.add_argument("--no-stitch", action="store_true")
    ap.add_argument("--no-captions", action="store_true")
    args = ap.parse_args(argv)

    story_path = Path(args.story).resolve()
    mod = load_story_module(story_path)
    slug = getattr(mod, "SLUG", story_path.stem.replace("story_", ""))
    out_dir = Path(args.out_dir) if args.out_dir else (REPO_ROOT / "out" / slug)

    tl_path, _ = export_timeline(mod, out_dir)
    if args.mode == "export":
        return

    only_shots = {int(x.strip()) for x in args.shots.split(",") if x.strip()} if args.shots else None
    run_blender_render(mod, out_dir, args.mode, args.samples, only_shots, args.max_frames, args.force)

    if args.mode == "render-shots" and not args.no_stitch and not only_shots:
        from blender.assemble_video import assemble_video  # noqa: E402

        audio_p = Path(args.audio) if args.audio else (story_path.parent / "audio" / "mix.wav")
        words_p = Path(args.words) if args.words else (story_path.parent / "voice" / "words.json")
        out_mp4 = Path(args.out_mp4) if args.out_mp4 else (out_dir / f"{slug}-720p.mp4")
        assemble_video(
            timeline_path=tl_path,
            frames_dir=out_dir / "frames",
            out_path=out_mp4,
            audio_path=audio_p if audio_p.exists() else None,
            words_path=words_p if words_p.exists() else None,
            show_captions=not args.no_captions,
        )


if __name__ == "__main__":
    main()
