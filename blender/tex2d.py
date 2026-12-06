"""Procedural 2D SDF expression generator & Pillow-backed diegetic texture helper.

Generates:
  - Mathematically anti-aliased 512x512 RGBA cartoon face expression textures via numpy SDFs
    (works natively inside Blender's bundled Python with zero PIL dependency).
  - Crisp typography textures (license plates, highway gantry signs, backlit speedometers,
    infotainment screens, desk calendars, framed photos) cached in `.asset_cache/generated_tex/`
    via system python3 + Pillow.
"""
from __future__ import annotations

import hashlib
import json
import os
import struct
import subprocess
import zlib
from pathlib import Path
from typing import Any

import numpy as np

from .config import ASSET_CACHE_DIR

GEN_TEX_DIR = ASSET_CACHE_DIR / "generated_tex"


def _write_png_rgba(path: Path, rgba_u8: np.ndarray) -> Path:
    """Write an (H, W, 4) uint8 array to PNG using stdlib zlib (zero external deps)."""
    path.parent.mkdir(parents=True, exist_ok=True)
    h, w, _ = rgba_u8.shape

    def chunk(tag: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack("!I", len(data)) + tag + data + struct.pack("!I", crc)

    raw_rows = b"".join(b"\x00" + rgba_u8[y].tobytes() for y in range(h))
    ihdr = struct.pack("!IIBBBBB", w, h, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw_rows, 6)) + chunk(b"IEND", b"")
    tmp = path.with_suffix(".png.tmp")
    tmp.write_bytes(png)
    tmp.replace(path)
    return path


# ---------------- Pure-Numpy Analytical AA SDF Primitives ----------------

def _sd_circle(px: np.ndarray, py: np.ndarray, cx: float, cy: float, r: float) -> np.ndarray:
    return np.hypot(px - cx, py - cy) - r


def _sd_ellipse(px: np.ndarray, py: np.ndarray, cx: float, cy: float, rx: float, ry: float) -> np.ndarray:
    dx = (px - cx) / max(rx, 1e-5)
    dy = (py - cy) / max(ry, 1e-5)
    k0 = np.hypot(dx, dy)
    k1 = np.hypot(dx / max(rx, 1e-5), dy / max(ry, 1e-5))
    return k0 * (k0 - 1.0) / np.maximum(k1, 1e-5)


def _sd_segment(px: np.ndarray, py: np.ndarray, ax: float, ay: float, bx: float, by: float) -> np.ndarray:
    pax, pay = px - ax, py - ay
    bax, bay = bx - ax, by - ay
    denom = bax * bax + bay * bay
    if denom < 1e-10:
        return np.hypot(pax, pay)
    h = np.clip((pax * bax + pay * bay) / denom, 0.0, 1.0)
    return np.hypot(pax - bax * h, pay - bay * h)


def _sd_polyline(px: np.ndarray, py: np.ndarray, pts: list[tuple[float, float]]) -> np.ndarray:
    d = np.full_like(px, 1e5, dtype=np.float32)
    for i in range(len(pts) - 1):
        d = np.minimum(d, _sd_segment(px, py, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]))
    return d


def _blend(canvas: np.ndarray, mask: np.ndarray, col_rgba: tuple[float, float, float, float]) -> None:
    a = np.clip(mask, 0.0, 1.0) * col_rgba[3]
    inv = 1.0 - a
    for c in range(3):
        canvas[..., c] = canvas[..., c] * inv + col_rgba[c] * a
    canvas[..., 3] = np.clip(canvas[..., 3] + a * (1.0 - canvas[..., 3]), 0.0, 1.0)


def _aa_fill(sd: np.ndarray, aa: float = 0.004) -> np.ndarray:
    return np.clip(0.5 - sd / aa, 0.0, 1.0)


def _aa_stroke(sd: np.ndarray, radius: float, aa: float = 0.004) -> np.ndarray:
    return np.clip(0.5 - (sd - radius) / aa, 0.0, 1.0)


def generate_face_texture(
    expr: str = "neutral",
    look_x: float = 0.0,
    look_y: float = 0.0,
    blink: float = 0.0,
    mouth_open: float = 0.0,
    sweat: bool = False,
    size: int = 512,
) -> Path:
    """Render a crisp 2D cartoon face expression RGBA PNG into .asset_cache/generated_tex/."""
    GEN_TEX_DIR.mkdir(parents=True, exist_ok=True)
    key = f"face_v2_{expr}_{look_x:.2f}_{look_y:.2f}_{blink:.2f}_{mouth_open:.2f}_{int(sweat)}_{size}"
    digest = hashlib.md5(key.encode()).hexdigest()[:12]
    out_path = GEN_TEX_DIR / f"{key}_{digest}.png"
    if out_path.exists():
        return out_path

    # Normalized UV coords: x in [-1, 1] (left to right from viewer), y in [-1, 1] (bottom to top)
    lin = np.linspace(-1.0, 1.0, size, dtype=np.float32)
    px, py = np.meshgrid(lin, lin[::-1])  # row 0 = top (+1), row H-1 = bottom (-1)
    aa = 3.2 / size

    canvas = np.zeros((size, size, 4), dtype=np.float32)
    INK = (0.045, 0.038, 0.065, 1.0)
    WHITE = (0.99, 0.985, 0.975, 1.0)
    MOUTH_DARK = (0.28, 0.09, 0.13, 1.0)
    TONGUE = (0.88, 0.38, 0.44, 1.0)
    SWEAT_BLUE = (0.58, 0.84, 1.0, 0.92)

    lx = float(np.clip(look_x, -1.0, 1.0)) * 0.055
    ly = float(np.clip(look_y, -1.0, 1.0)) * 0.042

    eye_x = 0.295
    eye_y = 0.065
    brow_y = 0.325

    is_blink = blink > 0.55

    # ---- Eyes & Brows ----
    for side in (-1.0, 1.0):
        ex = side * eye_x
        ey = eye_y

        if is_blink:
            sd_e = _sd_segment(px, py, ex - 0.11, ey, ex + 0.11, ey)
            _blend(canvas, _aa_stroke(sd_e, 0.032, aa), INK)
        elif expr in ("shock", "angry", "nervous"):
            r_sclera = 0.165 if expr == "shock" else 0.145
            sd_sc = _sd_circle(px, py, ex, ey, r_sclera)
            _blend(canvas, _aa_fill(sd_sc, aa), WHITE)
            _blend(canvas, _aa_stroke(np.abs(sd_sc), 0.025, aa), INK)
            # Pupil
            pr = 0.046 if expr == "shock" else 0.052
            sd_p = _sd_circle(px, py, ex + lx * 0.9, ey + ly * 0.9, pr)
            _blend(canvas, _aa_fill(sd_p, aa), INK)
            if expr == "angry":
                lid_slope = -0.068 * side
                pts = [(ex - 0.165, ey + 0.068 - lid_slope), (ex + 0.165, ey + 0.068 + lid_slope)]
                _blend(canvas, _aa_stroke(_sd_polyline(px, py, pts), 0.028, aa), INK)
        elif expr in ("grin", "laugh", "relief"):
            if expr == "laugh":
                pts = [
                    (ex + side * 0.102, ey + 0.080),
                    (ex - side * 0.086, ey),
                    (ex + side * 0.102, ey - 0.080),
                ]
                _blend(canvas, _aa_stroke(_sd_polyline(px, py, pts), 0.032, aa), INK)
            else:
                ts = np.linspace(0.22, np.pi - 0.22, 12)
                pts = [(ex + np.cos(t) * 0.128, ey - 0.026 + np.sin(t) * 0.100) for t in ts]
                _blend(canvas, _aa_stroke(_sd_polyline(px, py, pts), 0.032, aa), INK)
        elif expr in ("neutral", "focused", "stern", "smug", "suspicious"):
            half_h = 0.076 if expr in ("neutral", "smug") else 0.064
            top_cut = ey + (0.022 if expr == "smug" else 0.008)
            sd_half = _sd_ellipse(px, py, ex + lx, top_cut - 0.018, 0.102, half_h)
            mask = _aa_fill(sd_half, aa) * (py <= top_cut).astype(np.float32)
            _blend(canvas, mask, INK)
            tilt = (0.032 * side) if expr == "stern" else (0.024 if expr == "suspicious" and side > 0 else 0.0)
            _blend(
                canvas,
                _aa_stroke(_sd_segment(px, py, ex - 0.135, top_cut - tilt, ex + 0.135, top_cut + tilt), 0.030, aa),
                INK,
            )
        else:
            sd_dot = _sd_ellipse(px, py, ex + lx, ey + ly, 0.068, 0.096)
            _blend(canvas, _aa_fill(sd_dot, aa), INK)

        # Eyebrows
        by = brow_y
        if expr == "shock":
            ts = np.linspace(0.22, np.pi - 0.22, 10)
            bpts = [(ex + np.cos(t) * 0.13, by + 0.048 + np.sin(t) * 0.060) for t in ts]
        elif expr in ("stern", "angry"):
            bpts = [(ex - side * 0.125, by - 0.075), (ex + side * 0.125, by + 0.028)]
        elif expr in ("nervous", "pained"):
            bpts = [(ex - side * 0.125, by + 0.060), (ex + side * 0.125, by - 0.048)]
        elif expr in ("smug", "suspicious"):
            lift = 0.060 if side > 0 else -0.022
            bpts = [(ex - side * 0.125, by + lift), (ex + side * 0.125, by + lift + 0.014)]
        elif expr in ("grin", "laugh", "relief"):
            bpts = [(ex - side * 0.115, by + 0.038), (ex + side * 0.115, by + 0.038)]
        else:
            bpts = [(ex - side * 0.115, by), (ex + side * 0.115, by + 0.014)]
        _blend(canvas, _aa_stroke(_sd_polyline(px, py, bpts), 0.032, aa), INK)

    # ---- Mouth ----
    my = -0.255
    open_amt = float(np.clip(mouth_open, 0.0, 1.0))

    if open_amt > 0.15 and expr not in ("shock", "laugh", "grin", "pained"):
        sd_m = _sd_ellipse(px, py, 0.0, my, 0.095 + open_amt * 0.04, 0.048 + open_amt * 0.065)
        _blend(canvas, _aa_fill(sd_m, aa), MOUTH_DARK)
        _blend(canvas, _aa_stroke(np.abs(sd_m), 0.022, aa), INK)
    elif expr in ("grin", "laugh"):
        mw = 0.215 if expr == "laugh" else 0.175
        mh = 0.145 if expr == "laugh" else 0.112
        sd_d = _sd_ellipse(px, py, 0.0, my + 0.025, mw, mh)
        d_mask = _aa_fill(sd_d, aa) * (py <= my + 0.030).astype(np.float32)
        _blend(canvas, d_mask, MOUTH_DARK)
        teeth_mask = d_mask * (py >= my - 0.016).astype(np.float32)
        _blend(canvas, teeth_mask, WHITE)
        if expr == "laugh":
            sd_t = _sd_ellipse(px, py, 0.025, my - mh * 0.45, mw * 0.42, mh * 0.28)
            _blend(canvas, _aa_fill(sd_t, aa) * d_mask, TONGUE)
        ts = np.linspace(np.pi, 2 * np.pi, 18)
        arc_pts = [(np.cos(t) * mw, my + 0.025 + np.sin(t) * mh) for t in ts] + [(-mw, my + 0.025)]
        _blend(canvas, _aa_stroke(_sd_polyline(px, py, arc_pts), 0.022, aa), INK)
    elif expr == "shock":
        sd_o = _sd_ellipse(px, py, 0.0, my - 0.01, 0.105, 0.132)
        _blend(canvas, _aa_fill(sd_o, aa), MOUTH_DARK)
        _blend(canvas, _aa_stroke(np.abs(sd_o), 0.024, aa), INK)
    elif expr in ("smile", "relief"):
        w_s = 0.165 if expr == "relief" else 0.125
        ts = np.linspace(np.pi + 0.35, 2 * np.pi - 0.35, 14)
        pts = [(np.cos(t) * w_s, my + 0.025 + np.sin(t) * 0.085) for t in ts]
        _blend(canvas, _aa_stroke(_sd_polyline(px, py, pts), 0.026, aa), INK)
    elif expr == "smug":
        ts = np.linspace(np.pi + 0.65, 2 * np.pi - 0.22, 12)
        pts = [(0.025 + np.cos(t) * 0.128, my + 0.025 + np.sin(t) * 0.072) for t in ts]
        _blend(canvas, _aa_stroke(_sd_polyline(px, py, pts), 0.026, aa), INK)
    elif expr in ("nervous", "pained"):
        if expr == "pained":
            in_box = (np.abs(px) <= 0.165) & (np.abs(py - my) <= 0.056)
            _blend(canvas, in_box.astype(np.float32), WHITE)
            box_pts = [(-0.165, my - 0.056), (0.165, my - 0.056), (0.165, my + 0.056), (-0.165, my + 0.056), (-0.165, my - 0.056)]
            _blend(canvas, _aa_stroke(_sd_polyline(px, py, box_pts), 0.020, aa), INK)
            for kx in (-0.082, 0.0, 0.082):
                _blend(canvas, _aa_stroke(_sd_segment(px, py, kx, my - 0.056, kx, my + 0.056), 0.013, aa), INK)
        else:
            xs = np.linspace(-0.145, 0.145, 15)
            pts = [(float(x), my + 0.028 * float(np.sin(i * 1.4))) for i, x in enumerate(xs)]
            _blend(canvas, _aa_stroke(_sd_polyline(px, py, pts), 0.026, aa), INK)
    elif expr in ("stern", "angry"):
        ts = np.linspace(0.35, np.pi - 0.35, 12)
        pts = [(np.cos(t) * 0.115, my - 0.035 + np.sin(t) * 0.062) for t in ts]
        _blend(canvas, _aa_stroke(_sd_polyline(px, py, pts), 0.026, aa), INK)
    else:
        _blend(canvas, _aa_stroke(_sd_segment(px, py, -0.095, my, 0.095, my + 0.010), 0.026, aa), INK)

    # ---- Sweat Drop ----
    if sweat or expr == "nervous":
        sx, sy = 0.50, 0.34
        dy_s = py - sy
        r_drop = 0.056 * np.clip(1.0 - dy_s / 0.14, 0.15, 1.15)
        sd_sw = np.hypot(px - sx, np.clip(dy_s, -0.075, 0.115) * 0.8) - r_drop
        in_y = (py >= sy - 0.075) & (py <= sy + 0.125)
        drop_mask = _aa_fill(sd_sw, aa) * in_y.astype(np.float32)
        _blend(canvas, drop_mask, SWEAT_BLUE)
        _blend(canvas, _aa_stroke(np.abs(sd_sw), 0.016, aa) * in_y.astype(np.float32), INK)

    rgba_u8 = np.clip(np.round(canvas * 255.0), 0, 255).astype(np.uint8)
    return _write_png_rgba(out_path, rgba_u8)


# ---------------- Pillow-Backed Typography Texture Generator ----------------

_PIL_RENDERER_SCRIPT = r"""
import json, math, sys
from PIL import Image, ImageDraw, ImageFont

spec = json.loads(sys.argv[1])
kind = spec["kind"]
out = spec["out"]

def get_font(size, bold=True):
    cands = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        "/usr/share/fonts/truetype/freefont/FreeSansBold.ttf",
    ]
    for p in cands:
        try:
            return ImageFont.truetype(p, size)
        except Exception:
            pass
    return ImageFont.load_default()

if kind == "plate":
    im = Image.new("RGBA", (512, 256), (242, 244, 248, 255))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 512, 54], fill=(24, 72, 166, 255))
    d.rectangle([6, 6, 505, 249], outline=(24, 28, 36, 255), width=10)
    d.text((256, 28), "STATE MOTOR", fill=(215, 232, 255, 255), font=get_font(26), anchor="mm")
    d.text((256, 152), spec.get("text", "CAR-25D"), fill=(20, 34, 66, 255), font=get_font(94), anchor="mm")
    im.save(out)

elif kind == "road_sign":
    im = Image.new("RGBA", (1024, 384), spec.get("bg", "#0e6641"))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([14, 14, 1010, 370], radius=24, outline=(245, 248, 245, 255), width=14)
    d.text((512, 74), spec.get("header", "EXIT 42"), fill=(245, 250, 245, 255), font=get_font(46), anchor="mm")
    d.text((512, 186), spec.get("main", "PACIFIC HWY"), fill=(255, 255, 255, 255), font=get_font(96), anchor="mm")
    d.text((512, 298), spec.get("sub", "WEST • 1/2 MILE ↑"), fill=(235, 246, 238, 255), font=get_font(42), anchor="mm")
    im.save(out)

elif kind == "gauge":
    im = Image.new("RGBA", (1024, 512), (10, 14, 22, 255))
    d = ImageDraw.Draw(im)
    accent = spec.get("accent", "#3ce8ff")
    mph = float(spec.get("mph", 48))
    rpm = float(spec.get("rpm", 2400))
    gear = spec.get("gear", "D")
    # Speedometer (left) and Tachometer (right)
    for cx, cy, val, max_v, unit, label in [
        (280, 265, mph, 120.0, "MPH", f"{int(round(mph))}"),
        (744, 265, rpm / 1000.0, 8.0, "RPM x1000", f"{rpm/1000:.1f}"),
    ]:
        r = 185
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(38, 48, 68, 255), width=10)
        for deg in range(-215, 36, 15):
            a = math.radians(deg)
            x0, y0 = cx + math.cos(a) * (r - 28), cy + math.sin(a) * (r - 28)
            x1, y1 = cx + math.cos(a) * (r - 10), cy + math.sin(a) * (r - 10)
            col = (255, 72, 72, 255) if deg > -10 else accent
            d.line([(x0, y0), (x1, y1)], fill=col, width=5)
        ang = math.radians(-215 + 250 * min(1.0, max(0.0, val / max_v)))
        d.line([(cx, cy), (cx + math.cos(ang) * (r - 40), cy + math.sin(ang) * (r - 40))], fill=(255, 92, 64, 255), width=9)
        d.ellipse([cx - 18, cy - 18, cx + 18, cy + 18], fill=(220, 232, 245, 255))
        d.text((cx, cy + 72), label, fill=(245, 252, 255, 255), font=get_font(56), anchor="mm")
        d.text((cx, cy + 118), unit, fill=accent, font=get_font(24), anchor="mm")
    d.rounded_rectangle([470, 210, 554, 300], radius=12, fill=(20, 32, 48, 255), outline=accent, width=4)
    d.text((512, 255), gear, fill=(130, 248, 175, 255), font=get_font(52), anchor="mm")
    im.save(out)

elif kind == "infotainment":
    mode = spec.get("mode", "alert")
    bg = (48, 12, 16, 255) if mode == "alert" else (14, 24, 42, 255)
    bd = (230, 58, 52, 255) if mode == "alert" else (60, 200, 255, 255)
    im = Image.new("RGBA", (1024, 576), bg)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 1024, 68], fill=(12, 16, 26, 255))
    d.text((42, 34), spec.get("clock", "18:42"), fill=(235, 242, 255, 255), font=get_font(30), anchor="lm")
    d.text((982, 34), "5G  88%", fill=(180, 225, 255, 255), font=get_font(28), anchor="rm")
    d.rounded_rectangle([32, 96, 992, 540], radius=24, outline=bd, width=10)
    if mode == "alert":
        d.polygon([(512, 140), (442, 260), (582, 260)], fill=(255, 208, 64, 255))
        d.text((512, 214), "!", fill=(20, 18, 22, 255), font=get_font(66), anchor="mm")
    d.text((512, 346), spec.get("title", "WET ROAD"), fill=(255, 255, 255, 255), font=get_font(86), anchor="mm")
    d.text((512, 456), spec.get("subtitle", "0.6 MI • SLOW DOWN"), fill=(255, 218, 190, 255), font=get_font(44), anchor="mm")
    im.save(out)

elif kind == "calendar":
    im = Image.new("RGBA", (512, 640), (246, 242, 232, 255))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 512, 148], fill=(214, 48, 52, 255))
    d.text((256, 82), spec.get("month", "NOV"), fill=(255, 255, 255, 255), font=get_font(84), anchor="mm")
    d.text((256, 330), spec.get("day", "14"), fill=(28, 30, 38, 255), font=get_font(220), anchor="mm")
    d.text((256, 490), spec.get("weekday", "FRIDAY"), fill=(70, 74, 86, 255), font=get_font(42), anchor="mm")
    d.rectangle([42, 536, 470, 606], fill=(214, 48, 52, 255))
    d.text((256, 571), spec.get("note", "FINAL NOTICE"), fill=(255, 255, 255, 255), font=get_font(42), anchor="mm")
    im.save(out)

elif kind == "photo":
    im = Image.new("RGBA", (512, 512), spec.get("bg", "#8ec5f4"))
    d = ImageDraw.Draw(im)
    d.ellipse([156, 76, 356, 276], fill=(252, 251, 250, 255), outline=(14, 14, 18, 255), width=12)
    d.rounded_rectangle([176, 272, 336, 430], radius=64, fill=spec.get("shirt", "#1f62cc"), outline=(14, 14, 18, 255), width=12)
    d.ellipse([212, 152, 236, 182], fill=(14, 14, 18, 255))
    d.ellipse([276, 152, 300, 182], fill=(14, 14, 18, 255))
    d.arc([218, 178, 294, 234], start=15, end=165, fill=(14, 14, 18, 255), width=10)
    d.rectangle([0, 420, 512, 512], fill=(244, 242, 236, 255))
    d.text((256, 466), spec.get("title", "EMPLOYEE #1"), fill=(22, 26, 36, 255), font=get_font(40), anchor="mm")
    im.save(out)
"""


def generate_text_texture(spec: dict[str, Any]) -> Path:
    """Generate and cache a crisp typography/UI PNG via system python3 + Pillow."""
    GEN_TEX_DIR.mkdir(parents=True, exist_ok=True)
    canon = json.dumps(spec, sort_keys=True)
    digest = hashlib.md5(canon.encode()).hexdigest()[:12]
    kind = spec["kind"]
    out_path = GEN_TEX_DIR / f"{kind}_{digest}.png"
    if out_path.exists():
        return out_path

    payload = dict(spec)
    payload["out"] = str(out_path)
    res = subprocess.run(
        ["python3", "-c", _PIL_RENDERER_SCRIPT, json.dumps(payload)],
        capture_output=True,
        text=True,
    )
    if res.returncode != 0 or not out_path.exists():
        # Minimal fallback solid PNG if system PIL unavailable
        arr = np.full((64, 64, 4), [220, 224, 230, 255], dtype=np.uint8)
        _write_png_rgba(out_path, arr)
    return out_path
