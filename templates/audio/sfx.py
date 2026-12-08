#!/usr/bin/env python3
"""Procedural frame-synced SFX & room-tone engine driven by timeline.json events.

Synthesizes:
  - Room tone / exterior wind bed
  - Shot cut whooshes (fast 1.5-3.5s pacing)
  - Footsteps (wood/concrete taps)
  - Prop clinks (ceramic mug, metal wrench/clipboard, gold coin sparkle, lantern)
  - Impact thumps & chimes
"""
import numpy as np
from dsp import SR, TAU, ns, tt, rng, lp, hp, bp, pan, place, fades, smooth_noise, modal, make_ir, convolve_st


def sfx_room_tone(dur, r):
    """Subtle warm-low room tone + air floor so silent gaps never feel digitally dead."""
    n = ns(dur)
    nz = r.standard_normal(n)
    low = lp(nz, 180, 2) * 0.14
    air = bp(nz, 280, 1400, 2) * (0.55 + 0.45 * smooth_noise(n, r, 0.7)) * 0.08
    return fades(low + air, 0.15, 0.25)


def sfx_whoosh(r, dur=0.38):
    """Snappy cut/camera-motion whoosh."""
    t = tt(dur)
    nz = bp(r.standard_normal(len(t)), 320, 3200, 2)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5
    return fades(nz * env * 0.44, 0.015, 0.06)


def sfx_footstep(r, surface="concrete"):
    """Crisp single footstep tap."""
    dur = 0.14
    t = tt(dur)
    f0 = 135.0 if surface == "concrete" else 105.0
    thud = np.sin(TAU * f0 * np.exp(-t / 0.028) * t) * np.exp(-t / 0.032) * 0.55
    grit = bp(r.standard_normal(len(t)), 900, 4200, 2) * np.exp(-t / 0.018) * 0.35
    return fades(thud + grit, 0.002, 0.03)


def sfx_prop_clink(r, kind="metal"):
    """Frame-locked prop clink (ceramic mug, metal wrench/clipboard, gold coin sparkle)."""
    if kind == "gold":
        dur = 0.95
        y = modal(dur, [(2349.3, 1.0, 0.55), (3520.0, 0.65, 0.42), (4698.6, 0.45, 0.30)], r)
        return fades(y * 0.42, 0.003, 0.08)
    if kind == "ceramic":
        dur = 0.28
        y = modal(dur, [(1480.0, 0.85, 0.11), (2620.0, 0.55, 0.08), (3890.0, 0.3, 0.05)], r)
        return fades(y * 0.48, 0.002, 0.04)
    dur = 0.42
    y = modal(dur, [(1120.0, 0.9, 0.16), (2180.0, 0.55, 0.12), (3440.0, 0.3, 0.08)], r)
    return fades(y * 0.45, 0.002, 0.05)


def sfx_chime(r, f0=1046.5):
    dur = 1.1
    y = modal(dur, [(f0, 1.0, 0.72), (f0 * 1.5, 0.45, 0.58), (f0 * 2.0, 0.28, 0.44)], r)
    return fades(y * 0.44, 0.004, 0.10)


def sfx_thump(r):
    dur = 0.58
    t = tt(dur)
    body = np.sin(TAU * (115 * np.exp(-t / 0.055) + 42) * t) * np.exp(-t / 0.16)
    snap = hp(r.standard_normal(len(t)), 1400) * np.exp(-t / 0.02) * 0.32
    return fades(body * 0.86 + snap, 0.002, 0.07)


def sfx_knock(r):
    """Knuckles on a wooden door: short hollow wood thud with a crisp click."""
    dur = 0.3
    t = tt(dur)
    body = modal(dur, [(165.0, 1.0, 0.055), (410.0, 0.55, 0.035), (880.0, 0.3, 0.016)], r)
    click = lp(r.standard_normal(len(t)), 2800, 2) * np.exp(-t / 0.006) * 0.6
    return fades((body + click) * 0.9, 0.001, 0.05)


def sfx_creak(r, dur=0.75):
    """Slow stick-slip hinge creak (wobbling pitch, rising then sagging)."""
    t = tt(dur)
    f = 310.0 * (1 + 0.35 * np.sin(np.pi * t / dur)) * (1 + 0.08 * smooth_noise(len(t), r, 18.0))
    ph = TAU * np.cumsum(f) / SR
    y = np.sign(np.sin(ph)) * 0.35 + np.sin(ph) * 0.65
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.7 * (0.7 + 0.3 * smooth_noise(len(t), r, 30.0))
    return fades(bp(y * env, 180, 3600, 2) * 0.38, 0.02, 0.08)


def sfx_paper(r, dur=0.5):
    """Old photo paper handled / flipped: crackly high-band noise bursts."""
    t = tt(dur)
    nz = bp(r.standard_normal(len(t)), 1400, 7000, 2)
    bursts = np.clip(smooth_noise(len(t), r, 22.0), 0, 1) ** 1.6
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.8
    return fades(nz * bursts * env * 0.5, 0.01, 0.06)


def sfx_buzz(r, dur=0.6):
    """Fluorescent tube electrical buzz, gated so it flickers."""
    t = tt(dur)
    y = np.zeros_like(t)
    for k, a in [(120.0, 1.0), (240.0, 0.5), (360.0, 0.35), (480.0, 0.25), (600.0, 0.18)]:
        y += a * np.sign(np.sin(TAU * k * t + k)) * 0.5
    gate = (smooth_noise(len(t), r, 26.0) > -0.15).astype(float)
    y = y * gate + hp(r.standard_normal(len(t)), 3000) * gate * 0.12
    return fades(bp(y, 90, 5200, 2) * 0.28, 0.005, 0.08)


def sfx_drone(r, dur=2.6):
    """Low eerie drone with a slow swell (wind in a well / something turning)."""
    t = tt(dur)
    y = np.sin(TAU * 52.0 * t) * 0.6 + np.sin(TAU * 78.5 * t + 1.0) * 0.3 + lp(r.standard_normal(len(t)), 240, 2) * 0.25
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.3
    return fades(y * env * 0.5, 0.1, 0.3)


def sfx_vanish(r):
    """Reverse swell that snaps to silence, then a sub thud: someone is simply gone."""
    dur = 0.9
    t = tt(dur)
    sw = bp(r.standard_normal(len(t)), 500, 6000, 2) * np.clip(t / 0.62, 0, 1) ** 3 * (t < 0.62)
    thud = np.sin(TAU * (70 * np.exp(-(t - 0.62) / 0.08) + 38) * (t - 0.62)) * np.exp(-(t - 0.62) / 0.2) * (t >= 0.62)
    return fades(sw * 0.5 + thud * 0.9, 0.01, 0.1)


def render_sfx(tl):
    r = rng(901)
    dur = float(tl["duration_s"])
    fps = tl["fps"]
    ev = tl.get("events", {})
    shots = tl.get("shots", [])
    N = ns(dur)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))
    cues = []

    def add(sig, t_s, label, gain=1.0, p=0.0, rev=0.22):
        if t_s < 0 or t_s >= dur - 0.02:
            return
        st_sig = pan(sig, p) if sig.ndim == 1 else sig
        place(dry, st_sig, t_s, gain)
        if rev > 0:
            place(wet, st_sig, t_s, gain * rev)
        cues.append((t_s, label, gain, p))

    # Subtle continuous room tone bed
    add(sfx_room_tone(dur, r), 0.0, "room_tone_bed", 0.42, 0.0, 0.18)

    # Frame-synced cut whooshes on every fast-paced shot change
    for idx, s in enumerate(shots[1:], start=1):
        pan_dir = -0.18 if idx % 2 else 0.18
        add(sfx_whoosh(r), s["a"] / fps - 0.06, f"cut_{s['id']}_whoosh", 0.48, pan_dir, 0.24)

    # Frame-locked story SFX cues from timeline.json["events"]
    for idx, (name, frame) in enumerate(sorted(ev.items(), key=lambda kv: kv[1])):
        t_s = frame / fps
        up = name.upper()
        if "KNOCK" in up:
            add(sfx_knock(r), t_s, name.lower(), 0.95, 0.1, 0.34)
        elif "CREAK" in up:
            add(sfx_creak(r), t_s, name.lower(), 0.62, -0.2 if idx % 2 else 0.2, 0.3)
        elif "PAPER" in up:
            add(sfx_paper(r), t_s, name.lower(), 0.6, 0.0, 0.18)
        elif "BUZZ" in up or "FLICKER" in up:
            add(sfx_buzz(r), t_s, name.lower(), 0.55, 0.0, 0.2)
        elif "DRONE" in up:
            add(sfx_drone(r), t_s, name.lower(), 0.5, 0.0, 0.4)
        elif "VANISH" in up:
            add(sfx_vanish(r), t_s, name.lower(), 0.85, 0.0, 0.3)
        elif "FOOTSTEP" in up or "STEP" in up:
            add(sfx_footstep(r), t_s, name.lower(), 0.72, -0.12 if idx % 2 else 0.12, 0.16)
        elif "GOLD" in up or "SPARKLE" in up or "COIN" in up:
            add(sfx_prop_clink(r, "gold"), t_s, name.lower(), 0.65, 0.15, 0.36)
        elif "MUG" in up or "CUP" in up or "COFFEE" in up:
            add(sfx_prop_clink(r, "ceramic"), t_s, name.lower(), 0.62, 0.0, 0.22)
        elif "CLINK" in up or "WRENCH" in up or "CLIPBOARD" in up or "LANTERN" in up:
            add(sfx_prop_clink(r, "metal"), t_s, name.lower(), 0.62, -0.15 if idx % 2 else 0.15, 0.25)
        elif "FLASH" in up or "IMPACT" in up or "SNAP" in up or "SHOUT" in up:
            add(sfx_thump(r), t_s, name.lower(), 0.88, 0.0, 0.28)
        else:
            add(sfx_chime(r, 880.0 if idx % 2 == 0 else 1046.5), t_s, name.lower(), 0.50, 0.0, 0.38)

    ir = make_ir(0.9, seed=31, pre=0.012, hf=1.0, density_lp=5000)
    out = dry + convolve_st(wet, ir) * 0.32
    return fades(out, 0.01, 0.12), cues
