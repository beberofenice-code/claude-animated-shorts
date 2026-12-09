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


def sfx_thunder(r, dur=3.2, close=True):
    """Lightning strike: sharp electrical crack + tearing mid snap + long low rolling rumble."""
    t = tt(dur)
    n = len(t)
    crack = hp(r.standard_normal(n), 1800) * np.exp(-t / (0.012 if close else 0.05)) * (0.4 if close else 0.15)
    tear = bp(r.standard_normal(n), 300, 4000, 2) * np.exp(-t / 0.18) * smooth_noise(n, r, 30.0) * (0.5 if close else 0.25)
    rumble_env = (1 - np.exp(-t / 0.08)) * np.exp(-t / (1.1 if close else 1.6))
    rumble = lp(r.standard_normal(n), 140, 4) * rumble_env * (0.5 + 0.5 * smooth_noise(n, r, 3.0)) * 3.2
    boom = np.sin(TAU * (55 * np.exp(-t / 0.4) + 32) * t) * np.exp(-t / 0.5) * (0.7 if close else 0.2)
    return fades(crack + tear + rumble + boom, 0.001, 0.3)


def sfx_fire(r, dur=1.4):
    """Hair-ignite whoosh + crackle."""
    t = tt(dur)
    n = len(t)
    whoosh = bp(r.standard_normal(n), 200, 2400, 2) * np.sin(np.pi * np.clip(t / 0.5, 0, 1)) * 0.6
    pops = np.zeros(n)
    for _ in range(26):
        i = int(r.uniform(0.05, dur - 0.05) * SR)
        k = min(n - i, int(0.006 * SR))
        pops[i:i + k] += r.standard_normal(k) * np.exp(-np.arange(k) / (0.0012 * SR)) * r.uniform(0.3, 0.9)
    return fades(whoosh + hp(pops, 1500) * 0.8, 0.005, 0.2)


def sfx_splash(r, dur=1.3):
    """Water poured from a can over a head: gurgle + splash + steam hiss."""
    t = tt(dur)
    n = len(t)
    gurgle = bp(r.standard_normal(n), 400, 1800, 2) * (0.5 + 0.5 * np.sin(TAU * 11 * t)) * np.exp(-t / 0.7) * 0.6
    splash = bp(r.standard_normal(n), 1200, 7000, 2) * np.exp(-t / 0.25) * 0.7
    hiss = hp(r.standard_normal(n), 4000) * np.clip((t - 0.3) / 0.2, 0, 1) * np.exp(-(t - 0.3).clip(0) / 0.45) * 0.35
    return fades(gurgle + splash + hiss, 0.004, 0.15)


def sfx_growl(r, dur=1.1):
    """Low comedic bear grumble."""
    t = tt(dur)
    f = 85 + 18 * np.sin(TAU * 2.2 * t)
    voiced = np.sign(np.sin(TAU * np.cumsum(f) / SR)) * 0.4
    rough = bp(r.standard_normal(len(t)), 80, 600, 2) * 0.6
    body = lp(voiced + rough, 900, 2) * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.7
    return fades(body * 0.9, 0.02, 0.15)


def sfx_rain_bed(dur, r):
    n = ns(dur)
    nz = r.standard_normal(n)
    hiss = bp(nz, 1800, 9000, 2) * 0.16
    drops = hp(nz * (r.random(n) > 0.9993), 2500) * 1.8
    low = lp(nz, 300, 2) * 0.08
    return fades(hiss + drops + low, 0.2, 0.4)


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
        if "RAIN_BED" in up:
            bed = sfx_rain_bed(dur, r)
            gate = np.zeros(ns(dur))
            indoor_gain = {"station": 0.25, "museum": 0.0}
            for sh in shots:
                gate[ns(sh["a"] / fps):ns(sh["b"] / fps)] = indoor_gain.get(sh.get("scene"), 1.0)
            from scipy import ndimage as _nd
            gate = _nd.uniform_filter1d(gate, ns(0.12))
            add(np.stack([bed * gate, np.roll(bed, 311) * gate]), 0.0, name.lower(), 0.55, 0.0, 0.1)
            continue
        if "THUNDER" in up:
            close = "DISTANT" not in up
            add(sfx_thunder(r, close=close), t_s, name.lower(), 0.55 if close else 0.35, 0.0, 0.3)
            continue
        if "FIRE" in up or "SIZZLE" in up:
            add(sfx_fire(r, 1.4 if "FIRE" in up else 0.9), t_s, name.lower(), 0.7 if "FIRE" in up else 0.4, 0.1, 0.2)
            continue
        if "WATER" in up or "SPLASH" in up:
            add(sfx_splash(r), t_s, name.lower(), 0.8, 0.0, 0.25)
            continue
        if "GROWL" in up or "BEAR" in up:
            add(sfx_growl(r), t_s, name.lower(), 0.75, 0.25, 0.25)
            continue
        if "FOOTSTEP" in up or "STEP" in up:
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
