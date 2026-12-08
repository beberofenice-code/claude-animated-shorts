#!/usr/bin/env python3
"""Original horror score for "Ang Lalaking May Dalang Itim na Plastik — Bahagi 1".

Sections (seconds, from timeline frames):
  hook     0.0 - 7.2   cold low drone + detuned music-box motif
  routine  7.2 - 29.6  drone with slow filter breathing, motif returns on the CCTV nights
  tonight 29.6 - 44.5  drizzle: heartbeat sub pulse that tightens as the narrator closes in
  bag     44.5 - 50.0  heartbeat stops on the vibration, high dissonant cluster swells under the ringtone
"""
import numpy as np
from dsp import SR, TAU, ns, rng, pan, place, make_ir, convolve_st, lp, hp, bp, fades, smooth_noise
from instruments import m2f, musicbox

MUSIC_TARGET = {
    "hook": -11.0,
    "routine": -12.0,
    "tonight": -10.4,
    "bag": -8.6,
}


def build_sections(tl):
    fps = tl["fps"]
    dur = float(tl["duration_s"])
    return [
        ("hook", 0.0, 216 / fps),
        ("routine", 216 / fps, 888 / fps),
        ("tonight", 888 / fps, 1334 / fps),
        ("bag", 1334 / fps, dur),
    ]


def drone(dur, r, root=38, bright=380.0):
    """Two detuned saw-ish stacks a fifth apart, low-passed with a slowly breathing cutoff."""
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for midi, g in ((root, 1.0), (root + 7, 0.5), (root + 12, 0.35), (root + 13, 0.12)):
        f = m2f(midi)
        for det in (-0.11, 0.0, 0.13):
            ph = r.uniform(0, TAU)
            ff = f * (1 + det / 100.0 * 6)
            for k in range(1, 9):
                y += g * np.sin(TAU * ff * k * t + ph * k) / k * 0.3
    breathe = 0.55 + 0.45 * smooth_noise(n, r, 0.12)
    y = lp(y * (0.7 + 0.3 * breathe), bright, 2)
    return y / (np.max(np.abs(y)) + 1e-9)


def heartbeat(r, gain=1.0):
    """Lub-dub sub thump."""
    dur = 0.5
    t = np.arange(ns(dur)) / SR
    def thump(t0, f0, a):
        tt = np.clip(t - t0, 0, None)
        return a * np.sin(TAU * f0 * tt * np.exp(-tt / 0.09)) * np.exp(-tt / 0.07) * (t >= t0)
    y = thump(0.0, 58, 1.0) + thump(0.16, 52, 0.7)
    return lp(y, 220, 2) * gain


def cluster(dur, r, notes=(86, 87, 91, 92, 98)):
    """High dissonant string-like cluster: many detuned sines with slow tremolo, swelling in."""
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for m in notes:
        for d in (-0.25, 0.0, 0.31):
            f = m2f(m) * (1 + d / 100)
            y += np.sin(TAU * f * t + r.uniform(0, TAU)) * (1 + 0.25 * np.sin(TAU * r.uniform(4.5, 6.5) * t))
    env = np.clip(t / dur, 0, 1) ** 1.6
    y = bp(y, 900, 6000, 2) * env
    return y / (np.max(np.abs(y)) + 1e-9)


def render_music(tl):
    r = rng(4747)
    fps = tl["fps"]
    dur = float(tl["duration_s"])
    N = ns(dur)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))

    def add(sig, t_s, gain=1.0, p=0.0, rev=0.3):
        if t_s < 0 or t_s >= dur - 0.02:
            return
        s = pan(sig, p) if sig.ndim == 1 else sig
        place(dry, s, t_s, gain)
        if rev > 0:
            place(wet, s, t_s, gain * rev)

    # 1) the drone bed under everything (darker until "tonight", then a touch brighter and tenser)
    d1 = drone(888 / fps + 0.6, r, root=38, bright=320.0)
    d1 = fades(d1, 0.8, 0.6)
    add(np.stack([d1, np.roll(d1, 211)]), 0.0, 0.55, 0.0, 0.25)
    d2 = drone(dur - 888 / fps, r, root=37, bright=520.0)
    d2 = fades(d2, 0.5, 0.4)
    add(np.stack([d2, np.roll(d2, 173)]), 888 / fps - 0.2, 0.6, 0.0, 0.25)

    # 2) detuned music-box motif (original 5-note minor figure), eerie and sparse
    motif = [(74, 0.0), (77, 0.42), (76, 0.84), (69, 1.4), (70, 2.1)]
    for t0, g in ((0.35, 0.6), (436 / fps + 0.1, 0.45), (566 / fps + 0.3, 0.5)):
        for m, dt in motif:
            mb = musicbox(m2f(m) * 0.994, 0.5, r, dur=1.6)
            add(mb, t0 + dt, g, -0.25 if m % 2 else 0.25, 0.6)

    # 3) "tonight": heartbeat pulse speeding up from ~62 to ~96 bpm until the bag starts buzzing
    t = 888 / fps + 0.4
    stop = 1350 / fps
    while t < stop - 0.2:
        prog = (t - 888 / fps) / (stop - 888 / fps)
        bpm = 62 + 34 * prog ** 1.4
        add(heartbeat(r), t, 0.9 + 0.3 * prog, 0.0, 0.05)
        t += 60.0 / bpm

    # 4) the bag: a rising high cluster under the vibration and ringtone, plus a low hit on the buzz
    add(cluster(dur - 1350 / fps, r), 1350 / fps, 0.35, 0.0, 0.5)
    n = ns(1.6)
    tt = np.arange(n) / SR
    hit = np.sin(TAU * 41 * tt * np.exp(-tt / 0.6)) * np.exp(-tt / 0.5) + 0.3 * hp(r.standard_normal(n), 2000) * np.exp(-tt / 0.03)
    add(lp(hit, 900, 2), 1352 / fps, 0.9, 0.0, 0.3)

    ir = make_ir(2.2, seed=19, pre=0.02, hf=1.3, density_lp=4500)
    out = dry + convolve_st(wet, ir) * 0.45
    return fades(lp(out, 12000), 0.02, 0.25)
