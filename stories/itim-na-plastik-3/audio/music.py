#!/usr/bin/env python3
"""Original horror score for "Ang Lalaking May Dalang Itim na Plastik — Bahagi 3" (finale).

Sections (seconds, from timeline frames):
  dark   0.0 - 15.7  low drone, Bahagi 2's high cluster still hanging; a slow heartbeat under the breath;
                     three hard sub hits on "Isa. Dalawa. Tatlo."
  run   15.7 - 20.6  driving low pulse (frame drums + sub) and a rising string cluster, cut dead at the door
  home  20.6 - 36.8  near-silence: thin cold drone, one music-box note on the bag and one on the jacket,
                     a swell under the message
  next  36.8 - 50.0  Bahagi 1's music-box motif returns over the same cold drone; final sub hit, fade
"""
import numpy as np
from dsp import SR, TAU, ns, rng, pan, place, make_ir, convolve_st, lp, hp, bp, fades, smooth_noise
from instruments import m2f, musicbox

MUSIC_TARGET = {
    "dark": -11.0,
    "run": -8.5,
    "home": -13.5,
    "next": -11.0,
}


def build_sections(tl):
    fps = tl["fps"]
    dur = float(tl["duration_s"])
    return [
        ("dark", 0.0, 470 / fps),
        ("run", 470 / fps, 618 / fps),
        ("home", 618 / fps, 1104 / fps),
        ("next", 1104 / fps, dur),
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
    t = np.arange(ns(0.5)) / SR

    def thump(t0, f0, a):
        tt = np.clip(t - t0, 0, None)
        return a * np.sin(TAU * f0 * tt * np.exp(-tt / 0.09)) * np.exp(-tt / 0.07) * (t >= t0)

    return lp(thump(0.0, 58, 1.0) + thump(0.16, 52, 0.7), 220, 2) * gain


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


def drum(r, f0=70.0):
    n = ns(0.35)
    tt = np.arange(n) / SR
    body = np.sin(TAU * f0 * tt * np.exp(-tt / 0.08)) * np.exp(-tt / 0.12)
    skin = bp(r.standard_normal(n), 300, 1800, 2) * np.exp(-tt / 0.02) * 0.4
    return lp(body + skin, 2500, 2)


def render_music(tl):
    r = rng(6262)
    fps = tl["fps"]
    dur = float(tl["duration_s"])
    N = ns(dur)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))
    F = lambda f: f / fps

    def add(sig, t_s, gain=1.0, p=0.0, rev=0.3):
        if t_s < 0 or t_s >= dur - 0.02:
            return
        s = pan(sig, p) if sig.ndim == 1 else sig
        place(dry, s, t_s, gain)
        if rev > 0:
            place(wet, s, t_s, gain * rev)

    # 1) the dark: drone + the hanging cluster from Bahagi 2, decaying
    d1 = fades(drone(F(618) + 0.3, r, root=35, bright=520.0), 0.3, 0.05)
    add(np.stack([d1, np.roll(d1, 211)]), 0.0, 0.6, 0.0, 0.25)
    c0 = cluster(F(470), r, notes=(85, 86, 90, 91, 97), rise=0.2)
    c0 *= np.linspace(1.0, 0.25, len(c0))
    add(c0, 0.0, 0.3, 0.0, 0.5)
    t = F(150)
    while t < F(405):
        prog = (t - F(150)) / (F(405) - F(150))
        add(heartbeat(r), t, 0.7 + 0.4 * prog, 0.0, 0.05)
        t += 60.0 / (62 + 40 * prog)
    for f in (412, 431, 451):
        add(low_hit(r, 40.0, 1.2), F(f), 0.9, 0.0, 0.35)

    # 2) the run: driving pulse + rising cluster, cut dead at the door (618)
    t = F(470)
    k = 0
    while t < F(614):
        add(drum(r, 68 if k % 2 == 0 else 92), t, 0.9 if k % 4 == 0 else 0.6, -0.2 if k % 2 else 0.2, 0.2)
        t += 60.0 / 150 / 2
        k += 1
    cr = cluster(F(618) - F(470), r, notes=(74, 75, 79, 80, 86), rise=1.2)
    cr[-ns(0.03) :] *= np.linspace(1, 0, ns(0.03))
    add(cr, F(470), 0.45, 0.0, 0.3)

    # 3) home: thin cold drone, a note on the bag and on the jacket, swell under the message
    d2 = fades(drone(F(1104) - F(618), r, root=34, bright=260.0), 0.8, 0.3)
    add(np.stack([d2, np.roll(d2, 173)]), F(618), 0.45, 0.0, 0.3)
    for f, m in ((746, 62), (863, 58)):
        add(musicbox(m2f(m) * 0.992, 0.55, r, dur=2.2), F(f), 0.6, 0.0, 0.7)
    sw = cluster(F(1100) - F(962), r, notes=(81, 82, 86, 87), rise=2.2)
    add(sw, F(962), 0.32, 0.0, 0.5)
    add(low_hit(r, 37.0, 1.8), F(1044), 0.7, 0.0, 0.4)

    # 4) the next night: Bahagi 1's motif returns, colder
    d3 = fades(drone(dur - F(1104), r, root=37, bright=360.0), 0.6, 0.4)
    add(np.stack([d3, np.roll(d3, 97)]), F(1104), 0.55, 0.0, 0.25)
    motif = [(74, 0.0), (77, 0.42), (76, 0.84), (69, 1.4), (70, 2.1)]
    for t0, g in ((F(1110), 0.55), (F(1290), 0.5)):
        for m, dt in motif:
            add(musicbox(m2f(m) * 0.994, 0.5, r, dur=1.6), t0 + dt, g, -0.25 if m % 2 else 0.25, 0.6)
    add(cluster(F(1478) - F(1355), r, notes=(86, 87, 91, 92, 98)), F(1355), 0.3, 0.0, 0.5)
    add(low_hit(r, 36.0, 2.0), F(1452), 0.85, 0.0, 0.4)

    ir = make_ir(2.2, seed=29, pre=0.02, hf=1.3, density_lp=4500)
    out = dry + convolve_st(wet, ir) * 0.45
    tail = np.ones(N)
    a, b = ns(F(1478)), ns(F(1498))
    tail[a:b] = np.linspace(1.0, 0.0, b - a) ** 1.5
    tail[b:] = 0.0
    # the run cuts dead at the door
    a = ns(F(618))
    tail[a : a + ns(0.02)] *= np.linspace(1, 0.2, ns(0.02))
    return fades(lp(out, 12000), 0.02, 0.05) * tail[None, :]
