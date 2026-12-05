#!/usr/bin/env python3
"""Procedural frame-locked SFX & ambience template driven by timeline.json events."""
import numpy as np
from dsp import SR, TAU, ns, tt, rng, lp, hp, bp, pan, place, fades, smooth_noise, modal, make_ir, convolve_st


def sfx_breeze(dur, r):
    n = ns(dur)
    nz = r.standard_normal(n)
    env = 0.65 + 0.35 * smooth_noise(n, r, 0.8)
    return fades(bp(nz, 240, 1500, 2) * env * 0.20, 0.15, 0.25)


def sfx_chime(r, f0=1046.5):
    dur = 1.15
    y = modal(dur, [(f0, 1.0, 0.75), (f0 * 1.5, 0.45, 0.60), (f0 * 2.0, 0.28, 0.45)], r)
    return fades(y * 0.45, 0.004, 0.10)


def sfx_whoosh(r, dur=0.55):
    t = tt(dur)
    nz = bp(r.standard_normal(len(t)), 260, 2800, 2)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.4
    return fades(nz * env * 0.48, 0.02, 0.08)


def sfx_thump(r):
    dur = 0.65
    t = tt(dur)
    body = np.sin(TAU * (110 * np.exp(-t / 0.06) + 42) * t) * np.exp(-t / 0.18)
    snap = hp(r.standard_normal(len(t)), 1400) * np.exp(-t / 0.02) * 0.30
    return fades(body * 0.85 + snap, 0.002, 0.08)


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

    def add(sig, t_s, label, gain=1.0, p=0.0, rev=0.24):
        if t_s < 0 or t_s >= dur - 0.02:
            return
        st_sig = pan(sig, p) if sig.ndim == 1 else sig
        place(dry, st_sig, t_s, gain)
        if rev > 0:
            place(wet, st_sig, t_s, gain * rev)
        cues.append((t_s, label, gain, p))

    # Bed across full duration
    add(sfx_breeze(dur, r), 0.0, "ambience_breeze", 0.45, 0.0, 0.20)

    # Shot transitions
    for s in shots[1:]:
        add(sfx_whoosh(r), s["a"] / fps - 0.08, f"shot_{s['id']}_transition", 0.55, 0.0, 0.26)

    # Event cues from timeline.json["events"]
    for idx, (name, frame) in enumerate(sorted(ev.items(), key=lambda kv: kv[1])):
        t_s = frame / fps
        if "FLASH" in name or "IMPACT" in name or "SNAP" in name:
            add(sfx_thump(r), t_s, name.lower(), 0.90, 0.0, 0.30)
        else:
            add(sfx_chime(r, 880.0 if idx % 2 == 0 else 1046.5), t_s, name.lower(), 0.52, -0.15 if idx % 2 else 0.15, 0.40)

    ir = make_ir(0.95, seed=31, pre=0.012, hf=1.0, density_lp=5000)
    out = dry + convolve_st(wet, ir) * 0.34
    return fades(out, 0.01, 0.12), cues
