"""Crisp 2D lower-third captions (1-3 words per beat, bold white + heavy black outline)
and optional diegetic CameraHUD (● REC, timestamp, MPH) using system Python + Pillow.
"""
from __future__ import annotations

import json
import subprocess
from pathlib import Path
from typing import Any


def group_caption_beats(words: list[dict[str, Any]], max_words: int = 3, max_chars: int = 18) -> list[dict[str, Any]]:
    """Group word timestamps into punchy 1-3 word lower-third caption beats."""
    beats: list[dict[str, Any]] = []
    buf: list[dict[str, Any]] = []

    def flush() -> None:
        if not buf:
            return
        beats.append({
            "text": " ".join(str(x["w"]) for x in buf),
            "s": float(buf[0]["s"]),
            "e": float(buf[-1]["e"]),
            "accent": bool(buf[0].get("speaker") and buf[0]["speaker"] != "narrator"),
        })
        buf.clear()

    for w in words:
        next_text = " ".join([*(str(x["w"]) for x in buf), str(w["w"])])
        gap = (float(w["s"]) - float(buf[-1]["e"])) if buf else 0.0
        prev_end = bool(buf and str(buf[-1]["w"])[-1:] in ".!?,;:—")
        spk_changed = bool(buf and buf[0].get("speaker") != w.get("speaker"))
        if len(buf) >= max_words or len(next_text) > max_chars or gap > 0.28 or prev_end or spk_changed:
            flush()
        buf.append(w)
    flush()
    return beats


def render_overlay_pil(
    width: int,
    height: int,
    out_path: Path,
    caption_text: str = "",
    caption_accent: bool = False,
    caption_scale: float = 1.0,
    caption_bottom_pct: float = 16.0,
    hud: dict[str, Any] | None = None,
    base_image_path: Path | None = None,
    jpeg_quality: int = 94,
) -> Path:
    """Render transparent RGBA overlay (or composite over base_image_path) via system python3 + PIL."""
    from PIL import Image, ImageDraw, ImageFont  # noqa: PLC0415

    if base_image_path is not None:
        base = Image.open(base_image_path).convert("RGBA")
        if base.size != (width, height):
            base = base.resize((width, height), Image.LANCZOS)
    else:
        base = Image.new("RGBA", (width, height), (0, 0, 0, 0))

    overlay = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    k = width / 720.0

    def find_font(size: int, mono: bool = False):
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

    # 1) Optional Diegetic CameraHUD (● REC, timestamp, MPH, corner brackets)
    if hud and hud.get("enabled", True):
        mode = hud.get("mode", "dashcam")
        mph = int(round(float(hud.get("mph", 0))))
        timestamp = str(hud.get("timestamp", "2026/11/14  18:42:18"))
        rec_on = bool(hud.get("rec_on", True))
        label = hud.get("label") or (
            "CAM-01  FRONT" if mode == "dashcam" else "AXON  BODY 3" if mode == "bodycam" else "CH-04  CCTV"
        )

        # Subtle corner brackets
        pad = int(round(28 * k))
        br = int(round(28 * k))
        bw = max(2, int(round(3 * k)))
        bcol = (255, 255, 255, 188)
        for (cx, cy, sx, sy) in [
            (pad, pad, 1, 1),
            (width - pad, pad, -1, 1),
            (pad, height - pad, 1, -1),
            (width - pad, height - pad, -1, -1),
        ]:
            draw.line([(cx, cy), (cx + sx * br, cy)], fill=bcol, width=bw)
            draw.line([(cx, cy), (cx, cy + sy * br)], fill=bcol, width=bw)

        f_hud = find_font(int(round(20 * k)), mono=True)
        f_small = find_font(int(round(18 * k)), mono=True)
        # Top-left ● REC
        dot_x = int(round(52 * k))
        dot_y = int(round(56 * k))
        dr = int(round(7 * k))
        dot_col = (255, 44, 44, 255) if rec_on else (90, 20, 20, 255)
        draw.ellipse([dot_x - dr, dot_y - dr, dot_x + dr, dot_y + dr], fill=dot_col)
        draw.text((dot_x + int(round(18 * k)), dot_y), "REC", fill=(244, 247, 251, 255), font=f_hud, anchor="lm", stroke_width=2, stroke_fill=(0, 0, 0, 220))
        draw.text((width - int(round(48 * k)), dot_y), label, fill=(244, 247, 251, 235), font=f_small, anchor="rm", stroke_width=2, stroke_fill=(0, 0, 0, 220))

        # Bottom telemetry bar
        bot_y = height - int(round(52 * k))
        draw.text((int(round(48 * k)), bot_y), timestamp, fill=(244, 247, 251, 255), font=f_small, anchor="lm", stroke_width=2, stroke_fill=(0, 0, 0, 220))
        if mode == "dashcam":
            mph_col = (255, 216, 89, 255) if mph == 0 else (157, 247, 196, 255)
            draw.text((width - int(round(48 * k)), bot_y), f"{mph:02d} MPH", fill=mph_col, font=f_small, anchor="rm", stroke_width=2, stroke_fill=(0, 0, 0, 220))

    # 2) Centered lower-third 1-3 word bold white sans-serif caption with heavy black outline
    if caption_text:
        font_sz = max(16, int(round(50 * k * caption_scale)))
        stroke_w = max(3, int(round(9 * k * caption_scale)))
        font = find_font(font_sz, mono=False)
        cy = int(round(height * (1.0 - caption_bottom_pct / 100.0)))
        cx = width // 2
        fill_col = (255, 227, 110, 255) if caption_accent else (255, 255, 255, 255)
        # Soft drop shadow + heavy black stroke
        draw.text(
            (cx, cy + int(round(4 * k))),
            caption_text,
            fill=(0, 0, 0, 165),
            font=font,
            anchor="mm",
            stroke_width=stroke_w + 1,
            stroke_fill=(0, 0, 0, 165),
        )
        draw.text(
            (cx, cy),
            caption_text,
            fill=fill_col,
            font=font,
            anchor="mm",
            stroke_width=stroke_w,
            stroke_fill=(8, 8, 12, 255),
        )

    out_path.parent.mkdir(parents=True, exist_ok=True)
    comp = Image.alpha_composite(base, overlay)
    if out_path.suffix.lower() in (".jpg", ".jpeg"):
        comp.convert("RGB").save(out_path, quality=jpeg_quality)
    else:
        comp.save(out_path)
    return out_path


def apply_overlay_subprocess(payload: dict[str, Any]) -> Path:
    """Invoke system python3 + PIL safely even when called from inside Blender's Python."""
    code = (
        "import json, sys; from pathlib import Path; "
        "sys.path.insert(0, str(Path('.').resolve())); "
        "from blender.overlays import render_overlay_pil; "
        "p = json.loads(sys.argv[1]); "
        "render_overlay_pil("
        "width=p['width'], height=p['height'], out_path=Path(p['out_path']), "
        "caption_text=p.get('caption_text',''), caption_accent=p.get('caption_accent', False), "
        "caption_scale=p.get('caption_scale', 1.0), caption_bottom_pct=p.get('caption_bottom_pct', 16.0), "
        "hud=p.get('hud'), base_image_path=Path(p['base_image_path']) if p.get('base_image_path') else None, "
        "jpeg_quality=p.get('jpeg_quality', 94))"
    )
    subprocess.run(["python3", "-c", code, json.dumps(payload)], check=True)
    return Path(payload["out_path"])
