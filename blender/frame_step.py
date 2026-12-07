"""Half-rate (frame-step) rendering helpers: render every Nth frame, then rebuild the rest.

Stdlib + FFmpeg only (no bpy, numpy or PIL) so it runs inside Blender's bundled Python.

Rules that keep quality:
  * Every shot's first and last frame is always rendered (interpolation anchors).
  * Frames inside "full-rate" windows are always rendered: flashes, kicks (expression pops /
    snaps) and cross-fade ranges, where motion is not smooth.
  * Missing frames are rebuilt from their rendered neighbours with FFmpeg `minterpolate`
    (motion-compensated) or a plain linear `blend`. `minterpolate` falls back to `blend`
    for any frame it fails to produce.
"""
from __future__ import annotations

import shutil
import subprocess
import tempfile
from pathlib import Path
from typing import Any, Callable



def full_rate_ranges(mod: Any, total: int) -> list[tuple[int, int]]:
    """[lo, hi) frame windows that must always be rendered at full rate."""
    ranges: list[tuple[int, int]] = []
    for s in mod.SHOTS:
        xf = int(s.get("xfade", 0))
        if xf > 0:
            ranges.append((max(0, int(s["a"]) - xf), min(total, int(s["a"]) + xf + 1)))
    for fl in getattr(mod, "FLASHES", []):
        ranges.append((int(fl["f"]), int(fl["f"]) + len(fl.get("curve", [1, 1, 1, 1])) + 2))
    for k in getattr(mod, "KICKS", []):
        kf = int(k[0] if isinstance(k, (list, tuple)) else k)
        ranges.append((kf - 1, kf + 10))
    return ranges


def make_keyframe_test(mod: Any, total: int, step: int) -> Callable[[int, int, int], bool]:
    """Return is_rendered(shot_start, shot_end_inclusive, f) for the given step."""
    windows = full_rate_ranges(mod, total)

    def is_rendered(start: int, end: int, f: int) -> bool:
        if step <= 1 or f == start or f == end or (f - start) % step == 0:
            return True
        return any(lo <= f < hi for lo, hi in windows)

    return is_rendered


def _frame_path(shot_dir: Path, f: int) -> Path:
    return shot_dir / f"frame_{f:04d}.png"


def _blend(a: Path, b: Path, t: float, out: Path) -> None:
    """Linear mix of two frames via FFmpeg (Blender's bundled Python has no PIL)."""
    cmd = [
        "ffmpeg", "-y", "-v", "error", "-i", str(a), "-i", str(b),
        "-filter_complex", f"[0:v][1:v]blend=all_expr='A*(1-{t:.6f})+B*{t:.6f}'", "-frames:v", "1", str(out),
    ]
    subprocess.run(cmd, check=True, capture_output=True)


def _minterpolate_run(shot_dir: Path, run: list[int], gap: int, fps: int) -> int:
    """Interpolate one uniform-gap run via FFmpeg; return how many missing frames were written."""
    with tempfile.TemporaryDirectory(prefix="mint_") as td:
        tdp = Path(td)
        for i, f in enumerate(run):
            (tdp / f"in_{i:05d}.png").symlink_to(_frame_path(shot_dir, f).resolve())
        (tdp / "out").mkdir()
        cmd = [
            "ffmpeg", "-y", "-v", "error", "-framerate", str(fps / gap), "-i", str(tdp / "in_%05d.png"),
            "-vf", f"minterpolate=fps={fps}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1",
            str(tdp / "out" / "o_%05d.png"),
        ]
        if subprocess.run(cmd, capture_output=True).returncode != 0:
            return 0
        written = 0
        for j in range(len(run) * gap):
            f = run[0] + j
            src = tdp / "out" / f"o_{j + 1:05d}.png"
            dst = _frame_path(shot_dir, f)
            if f <= run[-1] and not dst.exists() and src.exists():
                shutil.copyfile(src, dst)
                written += 1
        return written


def fill_missing_frames(out_dir: Path, shots: list[dict[str, Any]], total: int, fps: int, method: str = "minterpolate") -> int:
    """Create every frame in each shot's render range that was skipped by --frame-step."""
    created = 0
    for idx, s in enumerate(shots):
        next_xf = int(shots[idx + 1].get("xfade", 0)) if idx + 1 < len(shots) else 0
        start, end = int(s["a"]), min(total - 1, int(s["b"]) - 1 + next_xf)
        shot_dir = out_dir / "frames" / f"shot_{int(s['id']):02d}"
        have = sorted(f for f in range(start, end + 1) if _frame_path(shot_dir, f).exists())
        if not have:
            continue
        # group consecutive anchors that share the same gap into runs for motion-compensated interpolation
        gaps = [(a, b) for a, b in zip(have, have[1:]) if b - a > 1]
        if method == "minterpolate" and gaps:
            i = 0
            while i < len(gaps):
                gap = gaps[i][1] - gaps[i][0]
                j = i
                while j + 1 < len(gaps) and gaps[j + 1][0] == gaps[j][1] and gaps[j + 1][1] - gaps[j + 1][0] == gap:
                    j += 1
                run = [gaps[i][0]] + [g[1] for g in gaps[i : j + 1]]
                if len(run) >= 2:
                    created += _minterpolate_run(shot_dir, run, gap, fps)
                i = j + 1
        for a, b in gaps:  # blend fallback (and the 'blend' method)
            for f in range(a + 1, b):
                dst = _frame_path(shot_dir, f)
                if not dst.exists():
                    _blend(_frame_path(shot_dir, a), _frame_path(shot_dir, b), (f - a) / (b - a), dst)
                    created += 1
    return created
