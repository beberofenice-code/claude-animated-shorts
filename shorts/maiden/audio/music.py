#!/usr/bin/env python3
"""Original score for the Maiden short: a cheeky Scots-flavoured fife-and-tabor jig in D mixolydian,
a dark night cue for Kirk o' Field, a fanfare for the court, a hard stop on the drop, and a music-box button."""
import numpy as np
from dsp import SR, ns, rng, pan, place, make_ir, convolve_st, lp, fades
from instruments import m2f, pad, pluck, musicbox, vibes, timpani, brush, fife, brass, snare, snare_roll, glock, cymbal

FPS = 30
# Section boundaries (frames) locked to story.ts shot frames
SECS = [
    ("hook", 0, 155),
    ("jig", 155, 431),
    ("halifax", 431, 770),
    ("court", 770, 879),
    ("night", 879, 1211),
    ("sentence", 1211, 1396),
    ("drop", 1396, 1568),
    ("explain", 1568, 1778),
    ("twist", 1778, 1996),
    ("payoff", 1996, 2100),
]
MUSIC_TARGET = {"hook": -10.0, "jig": -10.4, "halifax": -10.4, "court": -9.8, "night": -10.6, "sentence": -10.0,
                "drop": -11.5, "explain": -10.4, "twist": -10.4, "payoff": -9.6}


def build_sections(tl):
    return [(n, a / FPS, b / FPS) for n, a, b in SECS]


BPM = 116
BEAT = 60 / BPM
# D mixolydian jig-ish tune (beat, midi, beats)
TUNE = [
    (0, 74, 0.5), (0.5, 76, 0.5), (1, 78, 1), (2, 76, 0.5), (2.5, 74, 0.5), (3, 72, 1),
    (4, 74, 0.5), (4.5, 72, 0.5), (5, 69, 1), (6, 67, 0.5), (6.5, 69, 0.5), (7, 74, 1),
    (8, 74, 0.5), (8.5, 76, 0.5), (9, 78, 1), (10, 81, 0.5), (10.5, 79, 0.5), (11, 78, 1),
    (12, 76, 0.5), (12.5, 74, 0.5), (13, 72, 0.5), (13.5, 76, 0.5), (14, 74, 2),
]
BASS = [50, 50, 48, 50]  # D D C D (mixolydian flat 7)


def render_music(tl):
    r = rng(1581)
    dur = float(tl["duration_s"])
    N = ns(dur)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))

    def add(sig, t_s, gain=1.0, p=0.0, rev=0.28):
        if t_s < 0 or t_s >= dur - 0.02:
            return
        st_sig = pan(sig, p) if np.asarray(sig).ndim == 1 else sig
        place(dry, st_sig, t_s, gain)
        if rev > 0:
            place(wet, st_sig, t_s, gain * rev)

    S = {n: (a / FPS, b / FPS) for n, a, b in SECS}

    def jig(a, b, fife_on=True, tabor=True, tune_gain=0.32, bass_gain=0.4, octave=0):
        t = a
        bar = 0
        while t < b - 0.05:
            # bass drone + plucked bass on beats 1/3
            for k in range(4):
                tb = t + k * BEAT
                if tb >= b:
                    break
                note = BASS[bar % 4]
                if k in (0, 2):
                    add(pluck(m2f(note - 12), 0.6, r, dur=0.5), tb, bass_gain, -0.1, 0.2)
                else:
                    add(pluck(m2f(note + 7 - 12), 0.45, r, dur=0.3), tb, bass_gain * 0.7, 0.1, 0.2)
                if tabor:
                    if k in (0, 2):
                        add(timpani(m2f(45), 0.35, r, dur=0.3), tb, 0.25, 0.0, 0.15)
                    else:
                        add(snare(0.35, r, dur=0.18, snappy=0.6), tb, 0.18, 0.15, 0.15)
                    add(brush(0.25, r, dur=0.1), tb + BEAT / 2, 0.12, -0.15, 0.1)
            t += 4 * BEAT
            bar += 1
        if fife_on:
            loop = 16 * BEAT
            t0 = a
            while t0 < b - 0.1:
                for bt, m, ln in TUNE:
                    ts = t0 + bt * BEAT
                    if ts + ln * BEAT > b:
                        break
                    add(fife(m2f(m + octave), ln * BEAT * 0.92, 0.6, r), ts, tune_gain, 0.15, 0.35)
                t0 += loop

    # HOOK: drone + rising roll, timpani hit
    a, b = S["hook"]
    add(pad([m2f(38), m2f(45), m2f(50)], b - a + 0.3, 0.5, r, att=0.05, rel=0.4, warm=700), a, 0.5, 0, 0.3)
    add(timpani(m2f(38), 0.9, r, dur=2.0), a, 0.6)
    for ts, v in snare_roll(a + 2.5, b - 0.1, 0.1, 0.6, r):
        add(snare(v, r, dur=0.12, buzz=True), ts, 0.25, 0.0, 0.2)
    add(cymbal(0.6, r, dur=2.0), b, 0.25, 0.0, 0.4)
    # JIG (1564 council) + HALIFAX (lighter, plucked tune)
    a, b = S["jig"]
    jig(a, b)
    a, b = S["halifax"]
    jig(a, b, fife_on=False, tune_gain=0.0)
    t0 = a
    while t0 < b - 0.1:
        for bt, m, ln in TUNE:
            ts = t0 + bt * BEAT
            if ts > b - 0.2:
                break
            add(glock(m2f(m + 12), 0.4, r, dur=0.7), ts, 0.18, 0.25, 0.4)
        t0 += 16 * BEAT
    # COURT: fanfare + pad
    a, b = S["court"]
    for k, (m, d) in enumerate([(62, 0.18), (62, 0.18), (62, 0.18), (69, 0.6), (66, 0.25), (69, 0.9)]):
        add(brass(m2f(m), d, 0.8, r, kind="horn"), a + [0, 0.2, 0.4, 0.6, 1.25, 1.5][k], 0.35, 0.1, 0.35)
        add(brass(m2f(m - 12), d, 0.7, r, kind="tuba"), a + [0, 0.2, 0.4, 0.6, 1.25, 1.5][k], 0.25, -0.1, 0.3)
    add(pad([m2f(50), m2f(57), m2f(62), m2f(66)], b - a, 0.4, r, att=0.4, rel=0.5, warm=900), a + 1.8, 0.35, 0, 0.4)
    # NIGHT: dark pad + heartbeat; silence ducked around explosion
    a, b = S["night"]
    boom = 1045 / FPS
    add(pad([m2f(38), m2f(41), m2f(45)], boom - a, 0.45, r, att=1.0, rel=0.3, warm=600), a, 0.5, 0, 0.4)
    t = a + 0.4
    while t < boom - 0.3:
        add(timpani(m2f(33), 0.5, r, dur=0.4), t, 0.35)
        add(timpani(m2f(33), 0.35, r, dur=0.4), t + 0.22, 0.25)
        t += 1.0
    add(pad([m2f(37), m2f(44), m2f(50)], b - boom - 0.8, 0.45, r, att=0.6, rel=0.6, warm=650, trem=lambda t: 1 - 0.25 * (0.5 + 0.5 * __import__("numpy").sin(2 * 3.14159 * 5.5 * t))), boom + 0.8, 0.45, 0, 0.45)
    for k, tk in enumerate([1069, 1097, 1131]):
        add(timpani(m2f(31 + k), 0.8, r, dur=1.2), tk / FPS, 0.45)
    add(vibes(m2f(70), 0.5, r, dur=2.0), 1160 / FPS, 0.3, 0.2, 0.6)
    add(vibes(m2f(69), 0.5, r, dur=2.0), 1172 / FPS, 0.3, -0.2, 0.6)
    # SENTENCE: building roll, brass stab on "hang", then cheeky "upgrade" trumpet
    a, b = S["sentence"]
    for ts, v in snare_roll(a, 1288 / FPS, 0.1, 0.55, r, rate=22):
        add(snare(v, r, dur=0.12, buzz=True), ts, 0.2)
    add(brass(m2f(50), 0.6, 0.9, r, kind="stab"), 1288 / FPS, 0.45)
    add(brass(m2f(38), 0.6, 0.9, r, kind="tuba"), 1288 / FPS, 0.4)
    for k, m in enumerate([69, 74, 78, 81]):
        add(brass(m2f(m), 0.16 if k < 3 else 0.7, 0.75, r, kind="horn"), 1337 / FPS + k * 0.15, 0.32, 0.2, 0.35)
    # DROP: hard stop at the blade, then deadpan plucked jig at half energy
    a, b = S["drop"]
    t1 = 1420 / FPS
    jig(t1, b, fife_on=False, tabor=False, bass_gain=0.32)
    add(pad([m2f(50), m2f(57), m2f(60)], b - 1471 / FPS, 0.3, r, att=1.0, rel=0.5, warm=700), 1471 / FPS, 0.3, 0, 0.5)
    # EXPLAIN: pizzicato bounce
    a, b = S["explain"]
    jig(a, b, fife_on=False, tabor=True, bass_gain=0.42)
    for k in range(int((b - a) / (BEAT / 2))):
        if k % 2 == 0:
            add(pluck(m2f([74, 78, 81, 78][(k // 2) % 4]), 0.4, r, dur=0.2, bright=0.8), a + k * BEAT / 2, 0.16, 0.25, 0.2)
    # TWIST: stop on the scratch, then sneaky staccato
    a, b = S["twist"]
    t = a + 0.7
    k = 0
    while t < b - 0.1:
        m = [50, 53, 55, 56, 55, 53, 50, 49][k % 8]
        add(brass(m2f(m), 0.12, 0.6, r, kind="tuba"), t, 0.3, 0, 0.2)
        if k % 2 == 0:
            add(pluck(m2f(m + 24), 0.5, r, dur=0.2), t, 0.15, 0.2, 0.3)
        t += BEAT / 2 * (1 if k % 4 != 3 else 2)
        k += 1
    # PAYOFF: full jig reprise + music-box button
    a, b = S["payoff"]
    jig(a, b - 0.6, tune_gain=0.34)
    add(musicbox(m2f(86), 0.6, r, dur=1.4), 2022 / FPS, 0.4, 0.0, 0.5)
    add(musicbox(m2f(81), 0.6, r, dur=1.4), 2022 / FPS + 0.18, 0.35, 0.0, 0.5)
    add(timpani(m2f(38), 0.8, r, dur=1.6), b - 1.0, 0.45)
    add(cymbal(0.4, r, dur=1.4), b - 1.0, 0.18, 0, 0.4)

    ir = make_ir(1.0, seed=17, pre=0.012, hf=1.0, density_lp=5200)
    out = dry + convolve_st(wet, ir) * 0.32
    return fades(lp(out, 14000), 0.01, 0.3)
