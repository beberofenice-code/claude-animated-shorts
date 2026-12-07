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
import os
import subprocess
import sys
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from blender.frame_step import fill_missing_frames, make_keyframe_test  # noqa: E402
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


def plan_frame_jobs(mod, out_dir: Path, only_shots: set[int] | None, max_frames: int, force: bool, frame_step: int = 1) -> list[tuple[int, int]]:
    """Ordered (shot_id, frame) jobs still missing on disk (no bpy needed)."""
    shots = list(mod.SHOTS)
    total = int(getattr(mod, "TOTAL", TOTAL_FRAMES))
    jobs: list[tuple[int, int]] = []
    is_rendered = make_keyframe_test(mod, total, frame_step)
    for idx, s in enumerate(shots):
        sid = int(s["id"])
        if only_shots and sid not in only_shots:
            continue
        next_xf = int(shots[idx + 1].get("xfade", 0)) if idx + 1 < len(shots) else 0
        start_f = int(s["a"])
        end_f = min(total - 1, int(s["b"]) - 1 + next_xf)
        if max_frames > 0:
            end_f = min(end_f, start_f + max_frames - 1)
        shot_dir = out_dir / "frames" / f"shot_{sid:02d}"
        for f in range(start_f, end_f + 1):
            if not is_rendered(start_f, end_f, f):
                continue
            if force or not (shot_dir / f"frame_{f:04d}.png").exists():
                jobs.append((sid, f))
    return jobs


def run_parallel_render(args, story_path: Path, mod, out_dir: Path, only_shots: set[int] | None) -> None:
    """Fan the missing frames out to N independent Blender processes (contiguous chunks)."""
    import bpy  # type: ignore

    jobs = plan_frame_jobs(mod, out_dir, only_shots, args.max_frames, args.force, args.frame_step)
    if not jobs:
        print("[parallel] Nothing to render (all frames exist; use --force to redo).")
        return
    n = max(1, min(args.workers, len(jobs)))
    threads = args.threads or max(1, (os.cpu_count() or n) // n)
    jobs_dir = out_dir / "_jobs"
    jobs_dir.mkdir(parents=True, exist_ok=True)
    procs: list[tuple[int, subprocess.Popen]] = []
    for i in range(n):
        chunk = jobs[i * len(jobs) // n : (i + 1) * len(jobs) // n]  # contiguous keeps temporal denoise coherent
        jf = jobs_dir / f"worker_{i}.json"
        jf.write_text(json.dumps(chunk), encoding="utf-8")
        cmd = [
            bpy.app.binary_path, "-b", "-t", str(threads), "-P", str(Path(__file__).resolve()), "--",
            "--story", str(story_path), "--mode", "render-shots", "--out-dir", str(out_dir),
            "--samples", str(args.samples), "--jobs-file", str(jf), "--no-stitch", "--force",
        ]
        log = open(jobs_dir / f"worker_{i}.log", "w")
        procs.append((i, subprocess.Popen(cmd, stdout=log, stderr=subprocess.STDOUT)))
        print(f"[parallel] worker {i}: {len(chunk)} frames, {threads} thread(s), log {jobs_dir / f'worker_{i}.log'}")
    failed = [i for i, p in procs if p.wait() != 0]
    # Blender exits 0 even when a -P script raises, so also verify the frames really exist.
    missing = [(sid, f) for sid, f in jobs if not (out_dir / "frames" / f"shot_{sid:02d}" / f"frame_{f:04d}.png").exists()]
    if missing and not failed:
        failed = [i for i, _ in procs]
        print(f"[parallel] {len(missing)} frames missing, first: {missing[0]}")
    if failed:
        raise SystemExit(f"[parallel] workers {failed} failed; see {jobs_dir}/worker_N.log (re-run to resume)")
    print(f"[parallel] {len(jobs)} frames rendered by {n} workers")


def run_blender_render(mod, out_dir: Path, mode: str, samples: int, only_shots: set[int] | None, max_frames: int, force: bool, jobs_file: str = "", frame_step: int = 1) -> None:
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

    if mode == "render-shots" and jobs_file:
        by_id = {int(s["id"]): s for s in shots}
        scene.render.image_settings.file_format = "PNG"
        scene.render.image_settings.compression = 15  # PNG encode cost matters at 720x1280
        for sid, f in json.loads(Path(jobs_file).read_text(encoding="utf-8")):
            shot_dir = out_dir / "frames" / f"shot_{sid:02d}"
            shot_dir.mkdir(parents=True, exist_ok=True)
            mod.update_production_frame(state, by_id[sid], f, samples=samples)
            scene.render.filepath = str(shot_dir / f"frame_{f:04d}.png")
            bpy.ops.render.render(write_still=True)
        print(f"[worker] done {jobs_file}")
        return

    if mode == "render-shots":
        frames_root = out_dir / "frames"
        frames_root.mkdir(parents=True, exist_ok=True)
        scene.render.image_settings.file_format = "PNG"
        is_rendered = make_keyframe_test(mod, total, frame_step)
        for idx, s in enumerate(shots):
            sid = int(s["id"])
            if only_shots and sid not in only_shots:
                continue
            next_xf = int(shots[idx + 1].get("xfade", 0)) if idx + 1 < len(shots) else 0
            start_f = int(s["a"])
            end_f = min(total - 1, int(s["b"]) - 1 + next_xf)
            if max_frames > 0:
                end_f = min(end_f, start_f + max_frames - 1)

            shot_dir = frames_root / f"shot_{sid:02d}"
            shot_dir.mkdir(parents=True, exist_ok=True)
            for f in range(start_f, end_f + 1):
                fpath = shot_dir / f"frame_{f:04d}.png"
                if not is_rendered(start_f, end_f, f):
                    continue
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
    ap.add_argument("--workers", type=int, default=1, help="Parallel Blender processes for render-shots (1 = single process)")
    ap.add_argument("--threads", type=int, default=0, help="Threads per worker (0 = cpu_count // workers)")
    ap.add_argument("--frame-step", type=int, default=1, help="Render every Nth frame (anchors, flashes, kicks, xfades stay full-rate); rebuild the rest")
    ap.add_argument("--interp", default="minterpolate", choices=["minterpolate", "blend"], help="How skipped frames are rebuilt")
    ap.add_argument("--jobs-file", default="", help=argparse.SUPPRESS)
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

    tl_path = out_dir / "timeline.json"
    if not args.jobs_file:  # workers must not rewrite the shared timeline concurrently
        tl_path, _ = export_timeline(mod, out_dir)
    if args.mode == "export":
        return

    only_shots = {int(x.strip()) for x in args.shots.split(",") if x.strip()} if args.shots else None
    if args.mode == "render-shots" and args.workers > 1 and not args.jobs_file:
        run_parallel_render(args, story_path, mod, out_dir, only_shots)
    else:
        run_blender_render(mod, out_dir, args.mode, args.samples, only_shots, args.max_frames, args.force, args.jobs_file, args.frame_step)

    if args.mode == "render-shots" and args.frame_step > 1 and not args.jobs_file:
        n = fill_missing_frames(out_dir, list(mod.SHOTS), int(getattr(mod, "TOTAL", TOTAL_FRAMES)), int(getattr(mod, "FPS", FPS)), args.interp)
        print(f"[frame-step] rebuilt {n} skipped frames via {args.interp}")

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
