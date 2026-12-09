#!/usr/bin/env python3
"""Original horror score for "Ang Lalaking May Dalang Itim na Plastik — Bahagi 2".

Sections (seconds, from timeline frames):
  ring      0.0 - 11.7  continues Bahagi 1: low drone, the high cluster still hanging, ringtone on top
  phones   11.7 - 29.9  colder drone; a low music-box note lands on each date tag
  call     29.9 - 42.6  the call: heartbeat creeps in on the breathing and tightens (68 -> 112 bpm)
  whisper  42.6 - 50.0  heartbeat cuts on "Huwag kang lilingon", sub drop, cluster swells, the lamp dies
"""
import numpy as np
from dsp import SR, TAU, ns, rng, pan, place, make_ir, convolve_st, lp, hp, bp, fades, smooth_noise
from instruments import m2f, musicbox

MUSIC_TARGET = {
    "ring": -11.5,
    "phones": -12.0,
    "call": -10.6,
    "whisper": -9.0,
}


def build_sections(tl):
    fps = tl["fps"]
    dur = float(tl["duration_s"])
    return [
        ("ring", 0.0, 352 / fps),
        ("phones", 352 / fps, 898 / fps),
        ("call", 898 / fps, 1279 / fps),
        ("whisper", 1279 / fps, dur),
    ]


def drone(dur, r, root=37, bright=380.0):
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for midi, g in ((root, 1.0), (root + 7, 0.5), (root + 12, 0.35), (root + 13, 0.14)):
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
    dur = 0.5
    t = np.arange(ns(dur)) / SR

    def thump(t0, f0, a):
        tt = np.clip(t - t0, 0, None)
        return a * np.sin(TAU * f0 * tt * np.exp(-tt / 0.09)) * np.exp(-tt / 0.07) * (t >= t0)

    y = thump(0.0, 58, 1.0) + thump(0.16, 52, 0.7)
    return lp(y, 220, 2) * gain


def cluster(dur, r, notes=(86, 87, 91, 92, 98), rise=1.6):
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for m in notes:
        for d in (-0.25, 0.0, 0.31):
            f = m2f(m) * (1 + d / 100)
            y += np.sin(TAU * f * t + r.uniform(0, TAU)) * (1 + 0.25 * np.sin(TAU * r.uniform(4.5, 6.5) * t))
    env = np.clip(t / dur, 0, 1) ** rise
    y = bp(y, 900, 6000, 2) * env
    return y / (np.max(np.abs(y)) + 1e-9)


def low_hit(r, f0=41.0, length=1.6):
    n = ns(length)
    tt = np.arange(n) / SR
    hit = np.sin(TAU * f0 * tt * np.exp(-tt / 0.6)) * np.exp(-tt / 0.5) + 0.3 * hp(r.standard_normal(n), 2000) * np.exp(-tt / 0.03)
    return lp(hit, 900, 2)


def render_music(tl):
    r = rng(5151)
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

    # 1) drone bed; colder and a semitone lower once the bag is open
    d1 = fades(drone(352 / fps + 0.6, r, root=37, bright=520.0), 0.05, 0.6)
    add(np.stack([d1, np.roll(d1, 211)]), 0.0, 0.6, 0.0, 0.25)
    d2 = fades(drone(1279 / fps - 352 / fps + 0.4, r, root=36, bright=300.0), 0.5, 0.4)
    add(np.stack([d2, np.roll(d2, 173)]), 352 / fps - 0.2, 0.55, 0.0, 0.25)
    d3 = fades(drone(dur - 1279 / fps, r, root=35, bright=650.0), 0.05, 0.6)
    add(np.stack([d3, np.roll(d3, 97)]), 1279 / fps, 0.7, 0.0, 0.25)

    # 2) Bahagi 1's high cluster still hanging at the start, decaying away
    c0 = cluster(4.0, r, rise=0.2)
    c0 *= np.linspace(1.0, 0.0, len(c0)) ** 1.5
    add(c0, 0.0, 0.3, 0.0, 0.5)

    # 3) the bag opens: low hit + the music-box motif, slow and detuned
    add(low_hit(r, 44.0), 352 / fps, 0.7, 0.0, 0.3)
    motif = [(74, 0.0), (77, 0.42), (76, 0.84), (69, 1.4), (70, 2.1)]
    for m, dt in motif:
        add(musicbox(m2f(m) * 0.99, 0.5, r, dur=1.6), 400 / fps + dt * 1.2, 0.45, -0.25 if m % 2 else 0.25, 0.6)
    # one low, detuned music-box note on each date tag (and the last one for "Lahat ng gabing umuwi ako")
    for f, m in ((673, 62), (721, 61), (779, 60), (844, 55)):
        add(musicbox(m2f(m) * 0.992, 0.55, r, dur=2.0), f / fps + 0.05, 0.6, 0.0, 0.7)

    # 4) the call: heartbeat under the breathing, tightening until the whisper
    t = 1112 / fps
    stop = 1279 / fps
    while t < stop - 0.15:
        prog = (t - 1112 / fps) / (stop - 1112 / fps)
        bpm = 68 + 44 * prog ** 1.3
        add(heartbeat(r), t, 0.75 + 0.45 * prog, 0.0, 0.05)
        t += 60.0 / bpm

    # 5) the whisper: sub drop + rising cluster; a hit on the rustle; the lamp dies into silence
    add(low_hit(r, 36.0, 2.2), 1279 / fps, 0.85, 0.0, 0.35)
    cl = cluster(1480 / fps - 1279 / fps, r, notes=(85, 86, 90, 91, 97))
    add(cl, 1279 / fps, 0.38, 0.0, 0.5)
    add(low_hit(r, 39.0), 1378 / fps, 0.9, 0.0, 0.3)
    add(low_hit(r, 33.0, 2.0), 1462 / fps, 0.8, 0.0, 0.45)

    ir = make_ir(2.2, seed=23, pre=0.02, hf=1.3, density_lp=4500)
    out = dry + convolve_st(wet, ir) * 0.45
    # everything sinks into black with the dead lamp
    tail = np.ones(N)
    a, b = ns(1478 / fps), ns(1498 / fps)
    tail[a:b] = np.linspace(1.0, 0.0, b - a) ** 1.5
    tail[b:] = 0.0
    return fades(lp(out, 12000), 0.02, 0.05) * tail[None, :]
