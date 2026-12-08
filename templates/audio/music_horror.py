#!/usr/bin/env python3
"""Procedural original psychological-horror score driven by timeline.json (drop-in for music.py via mix.py --music horror).

Palette (all own additive / modal synthesis from instruments.py + dsp.py):
  - Low minor-cluster drone pad (D2 / A2 / D3 with an Eb3 rub) swelling slowly under the whole short
  - Detuned, sparse music-box lullaby notes in D minor (irregular spacing, soft reverb)
  - Slow timpani heartbeat (lub-dub) that creeps faster after the first knock
  - Filtered-noise tension risers into the three knocks and into the blackout
  - Dissonant pad stabs on the "third person" and "thirteen" beats, a sub drop + rising stinger on the ending
Section targets are relative to the narration (dB LU) and read by mix.py.
"""
import numpy as np
from dsp import SR, TAU, ns, tt, rng, pan, place, make_ir, convolve_st, lp, hp, fades, colored, shape, smooth_noise
from instruments import m2f, pad, musicbox, timpani

MUSIC_TARGET = {
    "hook": -11.8,
    "body": -11.2,
    "payoff": -9.6,
}


def build_sections(tl):
    fps = tl["fps"]
    shots = {s["id"]: s for s in tl["shots"]}
    dur = float(tl["duration_s"])
    if len(shots) >= 2:
        t1 = shots[1]["a"] / fps
        t2 = shots[2]["a"] / fps
        return [
            ("hook", t1, t2),
            ("body", t2, max(t2, dur - 6.0)),
            ("payoff", max(t2, dur - 6.0), dur),
        ]
    return [("hook", 0.0, dur)]


def _riser(dur, r, f0=90.0, f1=2600.0, slope=1.0):
    """Band-swept noise riser: centre frequency glides up exponentially while the level swells."""
    n = ns(dur)
    nz = colored(n, r, slope)

    def gain(t, f):
        u = np.clip(t / max(dur, 1e-3), 0, 1)
        fc = f0 * (f1 / f0) ** u
        lf = np.log(np.maximum(f, 20.0))[:, None]
        return np.exp(-((lf - np.log(fc)[None, :]) ** 2) / (2 * 0.55 ** 2))

    y = shape(nz, gain)
    env = np.linspace(0, 1, n) ** 2.2
    return fades(y * env * 0.9, 0.05, 0.02)


def _sub_drop(dur, r, f0=70.0, f1=28.0):
    t = tt(dur)
    f = f0 * (f1 / f0) ** np.clip(t / dur, 0, 1)
    ph = TAU * np.cumsum(f) / SR
    env = np.exp(-t / (dur * 0.55)) * (1 - np.exp(-t / 0.01))
    return fades(np.sin(ph) * env, 0.002, 0.1)


def _stab(freqs, dur, r):
    y = pad(freqs, dur, 0.9, r, att=0.012, rel=0.5, warm=1400, detune=11.0)
    return y


def render_music(tl):
    r = rng(1313)
    dur = float(tl["duration_s"])
    fps = tl["fps"]
    N = ns(dur)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))
    ev = tl.get("events", {})

    def add(sig, t_s, gain=1.0, p=0.0, rev=0.3):
        if t_s < 0 or t_s >= dur - 0.02:
            return
        st_sig = pan(sig, p) if sig.ndim == 1 else sig
        place(dry, st_sig, t_s, gain)
        if rev > 0:
            place(wet, st_sig, t_s, gain * rev)

    def ev_t(name, default):
        return ev[name] / fps if name in ev else default

    t_knock = ev_t("KNOCK_1", 19.3)
    t_blackout = ev_t("BLACKOUT_IMPACT", 38.0)
    t_return = ev_t("LIGHT_RETURN_BUZZ", 41.2)
    t_ghost = ev_t("GHOST_IMPACT", 29.1)
    t_count = ev_t("COUNT_IMPACT", 34.4)
    t_vanish = ev_t("VANISH_IMPACT", 49.5)
    t_spiral = ev_t("SPIRAL_DRONE", 35.9)

    # 1. Low minor drone pad in two halves (cut hard at the blackout, creep back after the lights return)
    drone_notes = [m2f(38), m2f(45), m2f(50), m2f(51)]
    first_len = max(1.0, t_blackout - 0.08)
    swell = lambda t: 0.72 + 0.28 * np.sin(TAU * 0.07 * t + 1.1)  # noqa: E731
    add(pad(drone_notes, first_len, 0.5, r, att=1.8, rel=0.12, warm=520, detune=9.0, trem=swell), 0.0, 0.42, 0.0, 0.4)
    second_start = t_return + 0.35
    if second_start < dur - 1.0:
        add(
            pad([m2f(38), m2f(45), m2f(49), m2f(50)], dur - second_start - 0.3, 0.5, r, att=1.4, rel=0.3, warm=600, detune=10.0),
            second_start,
            0.46,
            0.0,
            0.42,
        )
    # Blackout: only a sub rumble breathes in the dark
    add(pad([m2f(26)], max(0.5, t_return - t_blackout - 0.2), 0.7, r, att=0.4, rel=0.4, warm=160, detune=4.0), t_blackout + 0.1, 0.5, 0.0, 0.1)

    # 2. Detuned music-box lullaby (D minor), irregular, never during the blackout
    lull = [74, 77, 81, 70, 76, 74, 72, 77, 69, 81, 74, 70]
    t = 0.9
    i = 0
    while t < dur - 1.5:
        if not (t_blackout - 0.3 < t < t_return + 0.3):
            cents = r.uniform(-22, 22)
            f = m2f(lull[i % len(lull)]) * 2 ** (cents / 1200)
            vel = 0.42 + 0.18 * r.uniform()
            add(musicbox(f, vel, r, dur=2.2), t, 0.34, r.uniform(-0.45, 0.45), 0.6)
            if i % 4 == 3:
                add(musicbox(f * 0.5 * 2 ** (r.uniform(-30, 30) / 1200), vel * 0.7, r, dur=2.4), t + 0.18, 0.26, 0.2, 0.6)
        t += 1.7 + r.uniform(0.3, 1.6)
        i += 1

    # 3. Timpani heartbeat creeping faster after the first knock (silent during the blackout)
    t = t_knock - 2.4
    while t < dur - 0.6:
        if not (t_blackout - 0.2 < t < t_return + 0.2):
            u = np.clip((t - t_knock) / max(1.0, dur - t_knock), 0, 1)
            vel = 0.5 + 0.35 * u
            add(timpani(m2f(31), vel, r, dur=1.2), t, 0.36, -0.08, 0.2)
            add(timpani(m2f(31), vel * 0.72, r, dur=0.9), t + 0.19, 0.3, 0.08, 0.2)
        period = 1.25 - 0.5 * np.clip((t - t_knock) / max(1.0, dur - t_knock), 0, 1)
        t += max(0.72, period)

    # 4. Tension risers into the knocks, the blackout and the ending
    add(_riser(3.2, r, 80, 2200), t_knock - 3.2, 0.5, 0.0, 0.35)
    add(_riser(2.4, r, 100, 3600), t_blackout - 2.4, 0.62, 0.0, 0.3)
    add(_riser(2.1, r, 70, 3000), t_vanish - 2.1, 0.58, 0.0, 0.35)

    # 5. Spiral drone: a slowly rising shimmer while the spiral turns
    sp_len = max(0.6, t_blackout - t_spiral - 0.1)
    sp_t = tt(sp_len)
    sp_f = m2f(62) * 2 ** (np.clip(sp_t / sp_len, 0, 1) * 7 / 12)
    sp = np.sin(TAU * np.cumsum(sp_f) / SR) * 0.5 + np.sin(TAU * np.cumsum(sp_f * 1.503) / SR) * 0.25
    sp *= (0.6 + 0.4 * np.sin(TAU * 6.5 * sp_t)) * np.linspace(0.15, 1.0, len(sp_t)) ** 1.5
    add(fades(lp(sp, 3200), 0.2, 0.05), t_spiral, 0.2, 0.15, 0.55)

    # 6. Stabs & stingers
    add(_stab([m2f(50), m2f(51), m2f(56)], 0.9, r), t_ghost, 0.5, 0.0, 0.4)
    add(_stab([m2f(50), m2f(56), m2f(57)], 1.1, r), t_count, 0.52, 0.0, 0.4)
    add(_sub_drop(1.6, r, 80, 26), t_blackout, 0.6, 0.0, 0.1)
    add(_sub_drop(2.0, r, 64, 22), t_vanish, 0.7, 0.0, 0.15)
    add(_stab([m2f(38), m2f(45), m2f(51)], 1.4, r), t_vanish, 0.45, 0.0, 0.45)

    ir = make_ir(1.9, seed=23, pre=0.02, hf=0.8, density_lp=4200)
    out = dry + convolve_st(wet, ir) * 0.38
    return fades(lp(out, 12000), 0.01, 0.2)
