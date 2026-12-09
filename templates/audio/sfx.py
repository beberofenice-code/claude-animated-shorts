#!/usr/bin/env python3
"""Procedural frame-synced SFX & room-tone engine driven by timeline.json events.

Synthesizes:
  - Room tone / exterior wind bed
  - Shot cut whooshes (fast 1.5-3.5s pacing)
  - Footsteps (wood/concrete taps)
  - Prop clinks (ceramic mug, metal wrench/clipboard, gold coin sparkle, lantern)
  - Impact thumps & chimes
  - Weather & water: thunder, splash/surge, shovel scrapes, rain and pour beds (paired *_ON/*_OFF events)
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


def sfx_thunder(r, dur=3.2):
    """Close lightning crack followed by a long low rumble."""
    n = ns(dur)
    t = tt(dur)
    nz = r.standard_normal(n)
    crack = hp(nz, 1800) * np.exp(-t / 0.05) * 0.55
    rumble = lp(nz, 140, 2) * (0.6 + 0.4 * smooth_noise(n, r, 3.0)) * np.exp(-t / 1.1) * 2.6
    mid = bp(nz, 120, 600, 2) * np.exp(-t / 0.45) * 0.9
    return fades(crack + rumble + mid, 0.003, 0.4)


def sfx_splash(r, dur=0.9):
    """Heavy water splash / surge."""
    t = tt(dur)
    nz = r.standard_normal(len(t))
    body = bp(nz, 250, 2600, 2) * np.exp(-t / 0.22) * 0.8
    drops = hp(nz, 3000) * np.exp(-t / 0.4) * (0.4 + 0.6 * (r.random(len(t)) > 0.985)) * 0.5
    low = lp(nz, 160, 2) * np.exp(-t / 0.12) * 0.9
    return fades(body + drops + low, 0.004, 0.12)


def sfx_shovel(r, dur=0.45):
    """Shovel bite into gravel/earth: short scrape + crunch."""
    t = tt(dur)
    nz = r.standard_normal(len(t))
    scrape = bp(nz, 700, 3800, 2) * np.clip(np.sin(np.pi * t / dur), 0, 1) ** 2 * 0.5
    crunch = bp(nz, 180, 900, 2) * (r.random(len(t)) > 0.92) * np.exp(-t / 0.2) * 0.9
    ting = modal(0.25, [(1850.0, 0.35, 0.05), (3100.0, 0.2, 0.04)], r)
    out = scrape + crunch
    out[: len(ting)] += ting
    return fades(out, 0.003, 0.05)


def sfx_rain_bed(dur, r):
    """Steady heavy rain hiss with patter, for a [on, off] span."""
    n = ns(dur)
    nz = r.standard_normal(n)
    hiss = bp(nz, 1800, 9000, 2) * (0.75 + 0.25 * smooth_noise(n, r, 1.5)) * 0.32
    low = bp(nz, 200, 900, 2) * 0.12
    patter = hp(nz * (r.random(n) > 0.996), 2500) * 0.9
    return fades(hiss + low + patter, 0.5, 0.8)


def sfx_pour_bed(dur, r):
    """Gushing channel / waterfall flow."""
    n = ns(dur)
    nz = r.standard_normal(n)
    gush = bp(nz, 300, 3200, 2) * (0.7 + 0.3 * smooth_noise(n, r, 4.0)) * 0.42
    bub = bp(nz, 500, 1500, 2) * (r.random(n) > 0.99) * 0.8
    return fades(gush + bub, 0.25, 0.5)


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

    # Continuous weather beds from paired *_ON / *_OFF events (e.g. RAIN_ON_1 / RAIN_OFF_1, POUR_ON_1 / POUR_OFF_1)
    for bed, fn, gain in (("RAIN", sfx_rain_bed, 0.75), ("POUR", sfx_pour_bed, 0.7)):
        ons = sorted(f for k, f in ev.items() if k.upper().startswith(bed + "_ON"))
        offs = sorted(f for k, f in ev.items() if k.upper().startswith(bed + "_OFF"))
        for a_f, b_f in zip(ons, offs):
            span = max(0.5, (b_f - a_f) / fps)
            add(fn(span, r), a_f / fps, f"{bed.lower()}_bed_{a_f}", gain, 0.0, 0.2)

    # Frame-locked story SFX cues from timeline.json["events"]
    for idx, (name, frame) in enumerate(sorted(ev.items(), key=lambda kv: kv[1])):
        t_s = frame / fps
        up = name.upper()
        if up.startswith("RAIN_") or up.startswith("POUR_"):
            continue
        if "THUNDER" in up:
            add(sfx_thunder(r), t_s, name.lower(), 1.0, -0.1 if idx % 2 else 0.1, 0.35)
        elif "SPLASH" in up or "SURGE" in up:
            add(sfx_splash(r), t_s, name.lower(), 0.85, 0.0, 0.25)
        elif "SHOVEL" in up or "DIG" in up:
            add(sfx_shovel(r), t_s, name.lower(), 0.7, -0.15 if idx % 2 else 0.15, 0.18)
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
