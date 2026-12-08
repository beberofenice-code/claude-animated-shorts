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


def sfx_clock_tick(r, backward=False):
    """Dry wooden escapement tick of an old wall clock (slightly detuned when running backward)."""
    dur = 0.09
    t = tt(dur)
    f0 = 2600.0 if not backward else 2150.0
    click = np.sin(TAU * f0 * t) * np.exp(-t / 0.006) * 0.5
    body = np.sin(TAU * 420.0 * t) * np.exp(-t / 0.018) * 0.35
    wood = bp(r.standard_normal(len(t)), 1200, 5200, 2) * np.exp(-t / 0.009) * 0.3
    return fades(click + body + wood, 0.001, 0.02)


def sfx_water_swirl(r, dur=2.4):
    """Slow spiralling water swirl inside a glass: filtered noise with a rising whirl LFO + glassy ring."""
    t = tt(dur)
    n = len(t)
    nz = bp(r.standard_normal(n), 500, 3800, 2)
    lfo = 0.5 + 0.5 * np.sin(TAU * (0.9 + 1.6 * t / dur) * t)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.8
    ring = modal(dur, [(1840.0, 0.35, 0.9), (2760.0, 0.2, 0.7)], r) * np.linspace(0.2, 1.0, n)
    return fades(nz * lfo * env * 0.3 + ring * 0.25, 0.05, 0.3)


def sfx_glass_shatter(r):
    """Drinking glass hitting a wooden floor: impact crack + bright shard spray + skittering tail."""
    dur = 0.9
    t = tt(dur)
    n = len(t)
    crack = hp(r.standard_normal(n), 2500) * np.exp(-t / 0.012) * 0.55
    shards = modal(dur, [(4200.0, 0.8, 0.22), (5600.0, 0.6, 0.18), (7300.0, 0.45, 0.14), (3100.0, 0.5, 0.3)], r)
    spray = bp(r.standard_normal(n), 3000, 11000, 2) * np.exp(-t / 0.12) * 0.4
    skitter = bp(r.standard_normal(n), 2500, 9000, 2) * (0.5 + 0.5 * np.sin(TAU * 23 * t)) * np.exp(-t / 0.3) * 0.18
    thud = np.sin(TAU * 140 * np.exp(-t / 0.03) * t) * np.exp(-t / 0.05) * 0.5
    return fades(crack + shards * 0.7 + spray + skitter + thud, 0.001, 0.1)


def sfx_page_flip(r):
    """Dry old paper page turning in a dusty ledger."""
    dur = 0.32
    t = tt(dur)
    n = len(t)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2.2
    paper = bp(r.standard_normal(n), 900, 7000, 2) * env * 0.38
    snap = hp(r.standard_normal(n), 3000) * np.exp(-np.abs(t - dur * 0.55) / 0.006) * 0.3
    return fades(paper + snap, 0.01, 0.05)


def sfx_creak(r):
    """Slow door-hinge creak: resonant sawtooth-ish squeal gliding down."""
    dur = 1.1
    t = tt(dur)
    f = 620 * np.exp(-t / 1.4) + 180
    ph = np.cumsum(TAU * f / SR)
    tone = (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)) / 1.75
    grit = 1.0 + 0.35 * np.sin(TAU * 31 * t) * np.sin(TAU * 7.3 * t)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.7
    return fades(tone * grit * env * 0.22, 0.02, 0.15)


def sfx_breath_whisper(r, dur=1.4):
    """Close airy breath / whisper bed (no words): shaped noise with formant-like band sweeps."""
    t = tt(dur)
    n = len(t)
    a = bp(r.standard_normal(n), 700, 1600, 2) * (0.6 + 0.4 * np.sin(TAU * 5.1 * t))
    b = bp(r.standard_normal(n), 2200, 4200, 2) * (0.6 + 0.4 * np.cos(TAU * 3.7 * t))
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.6
    return fades((a + 0.6 * b) * env * 0.16, 0.05, 0.2)


def sfx_drip(r):
    """Single water drip echoing in a stone well."""
    dur = 0.6
    t = tt(dur)
    f = 1900 * np.exp(-t / 0.02) + 650
    ph = np.cumsum(TAU * f / SR)
    drop = np.sin(ph) * np.exp(-t / 0.035) * 0.5
    return fades(drop, 0.001, 0.08)


def sfx_wind_gust(r, dur=3.2):
    """Low exterior night wind through palms."""
    t = tt(dur)
    n = len(t)
    nz = lp(r.standard_normal(n), 900, 2)
    lfo = 0.55 + 0.45 * smooth_noise(n, r, 0.35)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.6
    return fades(nz * lfo * env * 0.22, 0.2, 0.5)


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
        if "CLOCK_TICK" in up or up.startswith("TICK"):
            add(sfx_clock_tick(r, backward=True), t_s, name.lower(), 0.78, 0.22, 0.42)
        elif "SWIRL" in up or "WATER" in up:
            add(sfx_water_swirl(r), t_s, name.lower(), 0.6, 0.05, 0.3)
        elif "SHATTER" in up or "GLASS" in up:
            add(sfx_glass_shatter(r), t_s, name.lower(), 0.7, -0.05, 0.4)
        elif "PAGE" in up or "FLIP" in up or "PAPER" in up:
            add(sfx_page_flip(r), t_s, name.lower(), 0.6, 0.1 if idx % 2 else -0.1, 0.22)
        elif "CREAK" in up or "DOOR" in up:
            add(sfx_creak(r), t_s, name.lower(), 0.55, 0.45, 0.5)
        elif "WHISPER" in up or "BREATH" in up:
            add(sfx_breath_whisper(r), t_s, name.lower(), 0.7, -0.3, 0.55)
        elif "DRIP" in up:
            add(sfx_drip(r), t_s, name.lower(), 0.55, 0.0, 0.85)
        elif "WIND" in up:
            add(sfx_wind_gust(r), t_s, name.lower(), 0.7, 0.0, 0.3)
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
