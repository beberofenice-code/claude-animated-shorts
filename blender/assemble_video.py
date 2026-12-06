"""Frame-exact FFmpeg assembly + Pillow HUD & lower-third caption compositing.

Reads rendered Blender shot frames, applies crossfades, flash events, optional diegetic
CameraHUD (● REC, timestamp, MPH), and centered lower-third 1-3 word bold white
sans-serif captions with heavy black outline, then encodes 720x1280 @ 30fps CFR H.264 + AAC.
"""
from __future__ import annotations

import argparse
import json
import subprocess
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from .config import FPS, HEIGHT, WIDTH
from .overlays import group_caption_beats


def _find_font(size: int, mono: bool = False):
    cands = (
        [
            "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf",
            "/usr/share/fonts/truetype/liberation/LiberationMono-Bold.ttf",
        ]
        if mono
        else [
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
            "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
            "/usr/share/fonts/truetype/freefont/FreeSansBold.ttf",
        ]
    )
    for p in cands:
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def _render_hud_layer(width: int, height: int, hud: dict[str, Any], frame_idx: int, fps: int) -> Image.Image:
    overlay = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    k = width / 720.0
    mode = hud.get("mode", "dashcam")
    mph = int(round(float(hud.get("mph", 0))))
    ts_prefix = str(hud.get("timestamp", "2026/11/14  18:42:"))
    sec = frame_idx // max(1, fps)
    timestamp = f"{ts_prefix}{(18 + sec) % 60:02d}" if ts_prefix.endswith(":") else ts_prefix
    rec_on = (frame_idx // 15) % 2 == 0
    label = hud.get("label") or ("CAM-01  FRONT" if mode == "dashcam" else "AXON  BODY 3" if mode == "bodycam" else "CH-04  CCTV")

    pad, br, bw = int(round(28 * k)), int(round(28 * k)), max(2, int(round(3 * k)))
    bcol = (255, 255, 255, 188)
    for cx, cy, sx, sy in [(pad, pad, 1, 1), (width - pad, pad, -1, 1), (pad, height - pad, 1, -1), (width - pad, height - pad, -1, -1)]:
        draw.line([(cx, cy), (cx + sx * br, cy)], fill=bcol, width=bw)
        draw.line([(cx, cy), (cx, cy + sy * br)], fill=bcol, width=bw)

    f_hud = _find_font(int(round(20 * k)), mono=True)
    f_small = _find_font(int(round(18 * k)), mono=True)
    dot_x, dot_y, dr = int(round(52 * k)), int(round(56 * k)), int(round(7 * k))
    draw.ellipse([dot_x - dr, dot_y - dr, dot_x + dr, dot_y + dr], fill=(255, 44, 44, 255) if rec_on else (90, 20, 20, 255))
    draw.text((dot_x + int(round(18 * k)), dot_y), "REC", fill=(244, 247, 251, 255), font=f_hud, anchor="lm", stroke_width=2, stroke_fill=(0, 0, 0, 220))
    draw.text((width - int(round(48 * k)), dot_y), label, fill=(244, 247, 251, 235), font=f_small, anchor="rm", stroke_width=2, stroke_fill=(0, 0, 0, 220))

    bot_y = height - int(round(52 * k))
    draw.text((int(round(48 * k)), bot_y), timestamp, fill=(244, 247, 251, 255), font=f_small, anchor="lm", stroke_width=2, stroke_fill=(0, 0, 0, 220))
    if mode == "dashcam":
        mph_col = (255, 216, 89, 255) if mph == 0 else (157, 247, 196, 255)
        draw.text((width - int(round(48 * k)), bot_y), f"{mph:02d} MPH", fill=mph_col, font=f_small, anchor="rm", stroke_width=2, stroke_fill=(0, 0, 0, 220))
    return overlay


def _render_caption_layer(
    width: int,
    height: int,
    text: str,
    accent: bool,
    pop_scale: float,
    bottom_pct: float = 16.0,
) -> Image.Image:
    overlay = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    k = width / 720.0
    font_sz = max(16, int(round(50 * k * pop_scale)))
    stroke_w = max(3, int(round(9 * k * pop_scale)))
    font = _find_font(font_sz, mono=False)
    cy = int(round(height * (1.0 - bottom_pct / 100.0)))
    cx = width // 2
    fill_col = (255, 227, 110, 255) if accent else (255, 255, 255, 255)
    draw.text((cx, cy + int(round(4 * k))), text, fill=(0, 0, 0, 165), font=font, anchor="mm", stroke_width=stroke_w + 1, stroke_fill=(0, 0, 0, 165))
    draw.text((cx, cy), text, fill=fill_col, font=font, anchor="mm", stroke_width=stroke_w, stroke_fill=(8, 8, 12, 255))
    return overlay


def _load_frame(path: Path, width: int, height: int) -> np.ndarray:
    im = Image.open(path).convert("RGB")
    if im.size != (width, height):
        im = im.resize((width, height), Image.LANCZOS)
    return np.asarray(im, dtype=np.uint8)


def _find_frame_file(shot_dir: Path, frame_idx: int) -> Path:
    for ext in ("png", "jpg", "jpeg"):
        p = shot_dir / f"frame_{frame_idx:04d}.{ext}"
        if p.exists():
            return p
    raise FileNotFoundError(f"Missing rendered frame {frame_idx:04d} in {shot_dir}")


def assemble_video(
    timeline_path: Path,
    frames_dir: Path,
    out_path: Path,
    audio_path: Path | None = None,
    words_path: Path | None = None,
    show_captions: bool = True,
    out_width: int = WIDTH,
    out_height: int = HEIGHT,
) -> Path:
    tl = json.loads(timeline_path.read_text(encoding="utf-8"))
    fps = int(tl.get("fps", FPS))
    total = int(tl["total_frames"])
    shots = tl["shots"]
    flashes = tl.get("flashes", [])

    words = []
    if words_path and words_path.exists():
        words = json.loads(words_path.read_text(encoding="utf-8"))
    elif tl.get("sample_words"):
        words = tl["sample_words"]
    beats = group_caption_beats(words, max_words=3, max_chars=18) if (show_captions and words) else []

    out_path.parent.mkdir(parents=True, exist_ok=True)
    has_audio = bool(audio_path and audio_path.exists())

    cmd = [
        "ffmpeg", "-y", "-v", "warning",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{out_width}x{out_height}", "-r", str(fps), "-i", "pipe:0",
    ]
    if has_audio:
        cmd += ["-i", str(audio_path), "-map", "0:v:0", "-map", "1:a:0"]
    else:
        cmd += ["-map", "0:v:0", "-an"]
    cmd += [
        "-frames:v", str(total), "-t", f"{total / fps:.6f}", "-r", str(fps), "-fps_mode", "cfr",
        "-c:v", "libx264", "-preset", "fast", "-crf", "16", "-pix_fmt", "yuv420p",
    ]
    if has_audio:
        cmd += ["-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-ac", "2"]
    cmd += ["-movflags", "+faststart", str(out_path)]

    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    assert proc.stdin is not None

    cap_cache: dict[tuple[str, bool, float], Image.Image] = {}

    def get_cap_overlay(text: str, accent: bool, pop_scale: float) -> Image.Image:
        key = (text, accent, round(pop_scale, 2))
        if key not in cap_cache:
            cap_cache[key] = _render_caption_layer(out_width, out_height, text, accent, pop_scale)
        return cap_cache[key]

    def flash_alpha_at(f: int) -> tuple[float, tuple[int, int, int]]:
        op = 0.0
        col = (255, 255, 255)
        for fl in flashes:
            curve = fl.get("curve") or [0.85, 0.55, 0.28, 0.10]
            k = f - int(fl["f"])
            if 0 <= k < len(curve) and curve[k] > op:
                op = float(curve[k])
                hx = str(fl.get("color", "#ffffff")).lstrip("#")
                if len(hx) == 6:
                    col = (int(hx[0:2], 16), int(hx[2:4], 16), int(hx[4:6], 16))
        return op, col

    # Stream each global frame 0..total-1
    written = 0
    for f in range(total):
        # Find active shot (and possible xfade overlap with previous shot)
        active_shot = next((s for s in shots if s["a"] <= f < s["b"]), shots[-1])
        prev_shot = None
        xf_alpha = 1.0
        for idx, s in enumerate(shots):
            xf = int(s.get("xfade", 0))
            if idx > 0 and xf > 0 and (s["a"] - xf // 2) <= f < (s["a"] + (xf - xf // 2)):
                prev_shot = shots[idx - 1]
                active_shot = s
                pos_in_xf = f - (s["a"] - xf // 2)
                xf_alpha = (pos_in_xf + 1) / (xf + 1)
                break

        shot_dir = frames_dir / f"shot_{int(active_shot['id']):02d}"
        rgb = _load_frame(_find_frame_file(shot_dir, f), out_width, out_height)

        if prev_shot is not None:
            prev_dir = frames_dir / f"shot_{int(prev_shot['id']):02d}"
            rgb_prev = _load_frame(_find_frame_file(prev_dir, f), out_width, out_height)
            rgb = np.clip(
                np.round(rgb_prev.astype(np.float32) * (1.0 - xf_alpha) + rgb.astype(np.float32) * xf_alpha),
                0,
                255,
            ).astype(np.uint8)

        # Flash overlay
        fl_op, fl_col = flash_alpha_at(f)
        if fl_op > 0.0:
            fl_arr = np.array(fl_col, dtype=np.float32)
            rgb = np.clip(np.round(rgb.astype(np.float32) * (1.0 - fl_op) + fl_arr * fl_op), 0, 255).astype(np.uint8)

        # HUD + Captions compositing
        hud_cfg = active_shot.get("hud")
        t_s = f / fps
        active_beat = next((b for b in beats if b["s"] <= t_s < b["e"]), None)
        if hud_cfg or active_beat:
            im = Image.fromarray(rgb).convert("RGBA")
            if hud_cfg:
                im = Image.alpha_composite(im, _render_hud_layer(out_width, out_height, hud_cfg, f, fps))
            if active_beat:
                age_f = (t_s - active_beat["s"]) * fps
                pop_scale = 1.09 - 0.09 * (age_f / 3.0) if age_f < 3.0 else 1.0
                im = Image.alpha_composite(im, get_cap_overlay(active_beat["text"], active_beat["accent"], pop_scale))
            rgb = np.asarray(im.convert("RGB"), dtype=np.uint8)

        proc.stdin.write(rgb.tobytes())
        written += 1

    proc.stdin.close()
    rc = proc.wait()
    if rc != 0:
        raise RuntimeError(f"FFmpeg assembly exited with code {rc}")
    assert written == total, f"Expected {total} frames, wrote {written}"
    print(f"[assemble_video] SUCCESS: {out_path} ({written} frames = {written/fps:.2f}s @ {out_width}x{out_height} CFR, audio={'yes' if has_audio else 'no'})")
    return out_path


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--timeline", required=True)
    ap.add_argument("--frames-dir", required=True)
    ap.add_argument("--audio", default="")
    ap.add_argument("--words", default="")
    ap.add_argument("--out", required=True)
    ap.add_argument("--no-captions", action="store_true")
    ap.add_argument("--width", type=int, default=WIDTH)
    ap.add_argument("--height", type=int, default=HEIGHT)
    args = ap.parse_args()

    assemble_video(
        timeline_path=Path(args.timeline),
        frames_dir=Path(args.frames_dir),
        out_path=Path(args.out),
        audio_path=Path(args.audio) if args.audio else None,
        words_path=Path(args.words) if args.words else None,
        show_captions=not args.no_captions,
        out_width=args.width,
        out_height=args.height,
    )


if __name__ == "__main__":
    main()
