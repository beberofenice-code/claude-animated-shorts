#!/usr/bin/env python3
"""SFX for "The Woman Who Fell From the Sky": all synthesized, frame-locked to timeline.json events."""
import numpy as np
from dsp import SR, TAU, ns, tt, rng, lp, hp, bp, pan, place, fades, smooth_noise, modal, make_ir, convolve_st
from instruments import brass, m2f


def wind(dur, r, rate=0.9, lo=180, hi=2400, rise=False):
    n = ns(dur)
    nz = r.standard_normal(n)
    body = bp(nz, lo, hi, 2)
    swirl = 0.55 + 0.45 * smooth_noise(n, r, rate)
    howl = bp(nz, 600, 900, 2) * (0.5 + 0.5 * smooth_noise(n, r, 0.4)) * 1.6
    env = np.linspace(0.6, 1.0, n) if rise else np.ones(n)
    return fades((body * swirl + howl) * env * 0.5, 0.25, 0.35)


def whoosh(r, dur=0.36):
    t = tt(dur)
    nz = bp(r.standard_normal(len(t)), 320, 3200, 2)
    return fades(nz * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5 * 0.42, 0.015, 0.06)


def cabin_chime(r):
    a = modal(1.2, [(659.3, 1.0, 0.9), (1318.5, 0.25, 0.6)], r)
    b = modal(1.4, [(523.3, 1.0, 1.0), (1046.5, 0.25, 0.7)], r)
    out = np.zeros(ns(1.9))
    out[: len(a)] += a
    out[ns(0.42): ns(0.42) + len(b)] += b[: len(out) - ns(0.42)]
    return fades(out * 0.4, 0.003, 0.2)


def blast(r):
    dur = 2.6
    t = tt(dur)
    boom = np.sin(TAU * (70 * np.exp(-t / 0.18) + 28) * t) * np.exp(-t / 0.55)
    crack = hp(r.standard_normal(len(t)), 900) * np.exp(-t / 0.05) * 0.9
    roar = lp(r.standard_normal(len(t)), 900, 2) * np.exp(-t / 0.7) * 1.2
    crackle = bp(r.standard_normal(len(t)) * (r.random(len(t)) > 0.997), 1500, 6000, 1) * np.exp(-t / 0.9) * 6
    return fades(boom * 1.1 + crack + roar + crackle, 0.001, 0.4)


def metal_tear(r):
    dur = 1.3
    t = tt(dur)
    f = 240 + 180 * np.sin(TAU * 1.3 * t) + 60 * smooth_noise(len(t), r, 9)
    ph = np.cumsum(TAU * f / SR)
    scream = np.sign(np.sin(ph)) * 0.25 + np.sin(ph * 2.01) * 0.4
    scream = bp(scream, 400, 4500, 2) * (0.6 + 0.4 * smooth_noise(len(t), r, 14))
    grind = bp(r.standard_normal(len(t)), 1200, 5000, 2) * 0.35
    return fades((scream + grind) * np.exp(-t / 0.8) * 0.6, 0.02, 0.2)


def clank(r):
    y = modal(0.6, [(420, 1.0, 0.2), (1130, 0.7, 0.14), (2650, 0.4, 0.08)], r)
    t = tt(0.6)
    return fades(y * 0.6 + hp(r.standard_normal(len(t)), 2000) * np.exp(-t / 0.01) * 0.3, 0.001, 0.05)


def snow_impact(r):
    dur = 2.2
    t = tt(dur)
    boom = np.sin(TAU * (55 * np.exp(-t / 0.12) + 30) * t) * np.exp(-t / 0.35) * 1.2
    crunch = bp(r.standard_normal(len(t)), 700, 5000, 2) * np.exp(-t / 0.25) * 0.9
    branches = bp(r.standard_normal(len(t)) * (r.random(len(t)) > 0.995), 1800, 7000, 1) * np.exp(-t / 0.6) * 5
    metal = modal(dur, [(180, 0.5, 0.6), (510, 0.3, 0.4)], r) * 0.6
    return fades(boom + crunch + branches + metal, 0.001, 0.3)


def snow_step(r):
    dur = 0.22
    t = tt(dur)
    grains = bp(r.standard_normal(len(t)) * (0.3 + (r.random(len(t)) > 0.9)), 1200, 6500, 2)
    env = np.exp(-((t - 0.05) / 0.045) ** 2)
    return fades(grains * env * 0.55 + lp(r.standard_normal(len(t)), 300) * env * 0.4, 0.002, 0.03)


def monitor_beeps(r, n=3, gap=0.62):
    out = np.zeros(ns(gap * n + 0.3))
    for i in range(n):
        t = tt(0.16)
        b = np.sin(TAU * 988 * t) * np.minimum(1, (0.16 - t) / 0.03) * np.minimum(1, t / 0.005)
        out[ns(i * gap): ns(i * gap) + len(b)] += b * 0.32
    return out


def bonk(r, f0=180):
    dur = 0.45
    t = tt(dur)
    body = np.sin(TAU * (f0 * np.exp(-t / 0.05) + 60) * t) * np.exp(-t / 0.12)
    crack = hp(r.standard_normal(len(t)), 2500) * np.exp(-t / 0.008) * 0.5
    return fades(body * 0.9 + crack, 0.001, 0.05)


def egg_crack(r):
    dur = 0.7
    t = tt(dur)
    crack = np.zeros(len(t))
    for k in range(5):
        i = ns(0.004 * k + r.random() * 0.01)
        seg = hp(r.standard_normal(ns(0.012)), 2500) * np.exp(-np.arange(ns(0.012)) / (SR * 0.003))
        crack[i: i + len(seg)] += seg
    splat = lp(r.standard_normal(len(t)), 1400, 2) * np.exp(-((t - 0.08) / 0.07) ** 2) * 0.8
    drip = np.sin(TAU * (900 + 1400 * np.exp(-(t - 0.4).clip(0) / 0.02)) * t) * np.exp(-((t - 0.42) / 0.02) ** 2) * 0.3
    return fades(crack * 0.9 + splat + drip, 0.001, 0.05)


def ding(r, f0=1568):
    return fades(modal(1.2, [(f0, 1.0, 0.6), (f0 * 2.0, 0.3, 0.4)], r) * 0.45, 0.003, 0.1)


def slide(r, dur=2.0):
    t = tt(dur)
    rush = bp(r.standard_normal(len(t)), 250, 4200, 2) * (0.6 + 0.4 * smooth_noise(len(t), r, 6))
    rumble = lp(r.standard_normal(len(t)), 160, 2) * 1.4
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.7
    snaps = bp(r.standard_normal(len(t)) * (r.random(len(t)) > 0.9993), 1500, 7000, 1) * 8
    return fades((rush * 0.6 + rumble) * env + snaps, 0.05, 0.25)


def fanfare(r):
    notes = [(m2f(67), 0.0, 0.16), (m2f(72), 0.18, 0.16), (m2f(76), 0.36, 0.16), (m2f(79), 0.54, 0.7)]
    out = np.zeros(ns(1.6))
    for f, t0, d in notes:
        b = brass(f, d, 0.8, r, kind="horn")
        i = ns(t0)
        out[i: i + len(b)] += b[: len(out) - i]
    return fades(out * 0.35, 0.003, 0.15)


def camera_flash(r):
    t = tt(0.9)
    pop = hp(r.standard_normal(len(t)), 1800) * np.exp(-t / 0.012) * 0.8
    whine = np.sin(TAU * (2000 + 3500 * t) * t) * np.exp(-t / 0.35) * 0.07
    return fades(pop + whine, 0.001, 0.05)


def typewriter(r, dur=0.9):
    out = np.zeros(ns(dur))
    tm = 0.0
    while tm < dur - 0.05:
        k = modal(0.05, [(2100 + r.random() * 400, 1.0, 0.012), (4300, 0.4, 0.008)], r)
        i = ns(tm)
        out[i: i + len(k)] += k[: len(out) - i] * (0.6 + 0.4 * r.random())
        tm += 0.07 + r.random() * 0.06
    return out * 0.6


def stamp(r):
    t = tt(0.35)
    return fades(np.sin(TAU * (140 * np.exp(-t / 0.03) + 70) * t) * np.exp(-t / 0.07) + bp(r.standard_normal(len(t)), 500, 3000) * np.exp(-t / 0.015) * 0.4, 0.001, 0.04)


def jet_flyby(r, dur=3.4):
    t = tt(dur)
    x = (t / dur - 0.5) * 2
    dist = np.sqrt(x ** 2 + 0.08)
    amp = 1 / dist
    amp /= amp.max()
    base = bp(r.standard_normal(len(t)), 120, 3000, 2)
    whine_f = 1800 * (1 - 0.18 * np.tanh(x * 3))
    whine = np.sin(np.cumsum(TAU * whine_f / SR)) * 0.08
    return fades((base * 0.7 + whine) * amp * 0.7, 0.3, 0.4)


def render_sfx(tl):
    r = rng(1972)
    dur = float(tl["duration_s"])
    fps = tl["fps"]
    ev = tl.get("events", {})
    shots = tl.get("shots", [])
    N = ns(dur)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))
    cues = []

    def add(sig, t_s, label, gain=1.0, p=0.0, rev=0.2):
        if t_s < 0 or t_s >= dur - 0.02:
            return
        st_sig = pan(sig, p) if sig.ndim == 1 else sig
        place(dry, st_sig, t_s, gain)
        if rev > 0:
            place(wet, st_sig, t_s, gain * rev)
        cues.append((t_s, label, gain, p))

    # scene beds
    sec = {s["id"]: (s["a"] / fps, s["b"] / fps) for s in shots}
    for sid in (1, 2, 8, 9):
        a, b = sec[sid]
        add(wind(b - a + 0.3, r, rate=1.4, rise=True), a, f"fall_wind_{sid}", 0.95, 0.0, 0.1)
    for sid in (6, 7):
        a, b = sec[sid]
        add(wind(b - a, r, rate=0.5, lo=120, hi=900), a, f"cruise_air_{sid}", 0.55, 0.0, 0.1)
    for sid in (4, 5, 15, 16, 17):
        a, b = sec[sid]
        n = ns(b - a)
        hum = lp(r.standard_normal(n), 220, 2) * 0.35 + np.sin(TAU * 118 * np.arange(n) / SR) * 0.02
        add(fades(hum, 0.05, 0.05), a, f"cabin_hum_{sid}", 0.7, 0.0, 0.05)
    for sid in (10, 11, 18):
        a, b = sec[sid]
        add(wind(b - a, r, rate=0.3, lo=300, hi=1800) * 0.5, a, f"forest_wind_{sid}", 0.5, 0.0, 0.2)

    # cut whooshes
    for idx, s in enumerate(shots[1:], start=1):
        add(whoosh(r), s["a"] / fps - 0.06, f"cut_{s['id']}_whoosh", 0.4, -0.18 if idx % 2 else 0.18, 0.2)

    table = {
        "CABIN_CHIME": (cabin_chime, 0.7, 0.0),
        "BOMB_BLAST": (blast, 1.3, 0.0),
        "METAL_TEAR": (metal_tear, 0.8, 0.2),
        "CART_CLANK": (clank, 0.8, 0.1),
        "SNOW_IMPACT": (snow_impact, 1.25, 0.0),
        "HEART_MONITOR": (monitor_beeps, 0.6, 0.25),
        "EGG_CRACK": (egg_crack, 1.0, 0.0),
        "EGG_SAFE": (ding, 0.6, 0.0),
        "SNOW_SLIDE": (slide, 0.95, -0.1),
        "RECORD_FANFARE": (fanfare, 0.9, 0.0),
        "CAMERA_FLASH": (camera_flash, 0.7, 0.2),
        "TYPEWRITER": (typewriter, 0.7, 0.2),
        "STAMP": (stamp, 0.9, 0.0),
        "JET_FLYBY": (jet_flyby, 0.8, 0.0),
    }
    for name, frame in sorted(ev.items(), key=lambda kv: kv[1]):
        t_s = frame / fps
        up = name.upper()
        if up.startswith("FOOTSTEP"):
            add(snow_step(r), t_s, name.lower(), 0.8, 0.15, 0.1)
        elif up.startswith("BONE_HIT"):
            add(bonk(r, 160 + 40 * int(up[-1])), t_s, name.lower(), 0.85, 0.0, 0.15)
        elif up.startswith("WIND_FALL"):
            continue
        elif up in table:
            fn, g, p = table[up]
            add(fn(r), t_s, name.lower(), g, p, 0.25)

    ir = make_ir(0.9, seed=31, pre=0.012, hf=1.0, density_lp=5000)
    out = dry + convolve_st(wet, ir) * 0.3
    return fades(out, 0.01, 0.12), cues
