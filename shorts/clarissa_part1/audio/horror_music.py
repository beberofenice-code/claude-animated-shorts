#!/usr/bin/env python3
"""Original procedural horror score for "Clarissa at Waken — Part 1" (numpy synthesis via templates/audio).

Sections (seconds, from the shot timeline):
  hook       0.00 - 7.27   low D drone + detuned high tone + slow double heartbeat
  flashback  7.27 - 24.27  bright-but-fragile kundiman-style music box & plucks in D major; a sour minor-2nd
                           creeps in as Mang Antonio hurries away
  night     24.27 - 38.77  cold cluster pad, sparse low pulses, a ticking clock; drops out under "Kaskas…"
  basement  38.77 - 47.90  rising semitone cluster + accelerating heartbeat
  payoff    47.90 - 50.00  stinger on "nakatayo." then a sub-bass tail into black
"""
import numpy as np
from dsp import SR, TAU, ns, tt, rng, pan, place, make_ir, convolve_st, lp, hp, bp, fades, smooth_noise
from instruments import m2f, pad, pluck, musicbox, vibes, timpani, glock

MUSIC_TARGET = {
    "hook": -11.5,
    "flashback": -11.0,
    "night": -12.5,
    "basement": -10.5,
    "payoff": -8.5,
}


def build_sections(tl):
    fps = tl["fps"]
    shots = {s["id"]: s for s in tl["shots"]}
    dur = float(tl["duration_s"])
    t_fb = shots[4]["a"] / fps
    t_night = shots[11]["a"] / fps
    t_base = shots[17]["a"] / fps
    t_pay = tl.get("events", {}).get("REVEAL_STING", int(dur * fps - 63)) / fps
    return [
        ("hook", 0.0, t_fb),
        ("flashback", t_fb, t_night),
        ("night", t_night, t_base),
        ("basement", t_base, t_pay),
        ("payoff", t_pay, dur),
    ]


def drone(f, dur, r, bright=500.0, beat=0.35):
    """breathing sine/saw drone with slow beating partner"""
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for k, a in [(1, 1.0), (2, 0.45), (3, 0.22), (4, 0.12)]:
        y += a * np.sin(TAU * f * k * t + r.uniform(0, TAU)) / (1 + (f * k / bright) ** 2)
        y += a * 0.7 * np.sin(TAU * (f + beat) * k * t + r.uniform(0, TAU)) / (1 + (f * k / bright) ** 2)
    sw = 0.7 + 0.3 * smooth_noise(n, r, 0.25)
    return y * sw


def heartbeat(r, gain=1.0):
    d = 0.5
    t = tt(d)
    lub = np.sin(TAU * 55 * t) * np.exp(-t / 0.06) * (1 - np.exp(-t / 0.004))
    t2 = np.clip(t - 0.22, 0, None)
    dub = np.sin(TAU * 48 * t2) * np.exp(-t2 / 0.05) * (t > 0.22) * 0.7
    return lp(lub + dub, 180, 2) * gain


def tick(r):
    d = 0.05
    t = tt(d)
    return hp(r.standard_normal(len(t)), 2500) * np.exp(-t / 0.004) * 0.5


def render_music(tl):
    r = rng(1313)
    dur = float(tl["duration_s"])
    N = ns(dur)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))
    secs = {name: (a, b) for name, a, b in build_sections(tl)}

    def add(sig, t_s, gain=1.0, p=0.0, rev=0.3):
        if t_s < 0 or t_s >= dur - 0.02:
            return
        s = pan(sig, p) if sig.ndim == 1 else sig
        place(dry, s, t_s, gain)
        if rev > 0:
            place(wet, s, t_s, gain * rev)

    # ---- HOOK: D1/A1 drone + eerie high detuned pair + slow heartbeat
    a, b = secs["hook"]
    L = b - a + 0.6
    d1 = drone(m2f(38), L, r, 420, 0.3)
    add(fades(d1, 0.6, 0.5) * 0.5, a, 1.0, 0.0, 0.25)
    hi = drone(m2f(86), L, r, 3000, 2.2) * 0.08
    add(fades(hi, 1.5, 0.4), a, 1.0, 0.3, 0.6)
    t = a + 0.4
    while t < b - 0.3:
        add(heartbeat(r), t, 0.55, 0.0, 0.1)
        t += 1.35

    # ---- FLASHBACK: music box kundiman in D major, plucked guitar-like arpeggio, warm pad
    a, b = secs["flashback"]
    add(pad([m2f(50), m2f(57), m2f(62), m2f(66)], b - a, 0.38, r, att=0.6, rel=0.6, warm=900), a, 0.55, 0.0, 0.35)
    beat = 60 / 84
    arp_prog = [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 55, 59], [45, 52, 57, 61]]
    melody = [74, 73, 71, 69, 71, 74, 76, 74, 73, 69, 66, 69, 71, 69, 66, 64]
    i = 0
    t = a + 0.05
    while t < b - 0.2:
        bar = (i // 8) % len(arp_prog)
        note = arp_prog[bar][i % 4]
        add(pluck(m2f(note), 0.5, r, dur=0.9, bright=0.35), t, 0.5, -0.25 if i % 2 else 0.25, 0.3)
        if i % 2 == 0:
            mel = melody[(i // 2) % len(melody)]
            # sour minor second creeping in during Antonio's hurried exit (last ~3.5 s)
            add(musicbox(m2f(mel), 0.55, r, dur=1.4), t, 0.42, 0.15, 0.5)
            if t > b - 3.6:
                add(musicbox(m2f(mel + 1), 0.45, r, dur=1.2), t + 0.02, 0.3, -0.2, 0.6)
        t += beat / 2
        i += 1

    # ---- NIGHT: cold cluster pad + clock ticks + sparse low pulses (drops out under the scraping)
    a, b = secs["night"]
    fps = tl["fps"]
    ev = tl.get("events", {})
    scrape0 = ev.get("SCRAPE_1", 806) / fps
    knock = ev.get("KNOCK_TOK", 858) / fps
    p1 = pad([m2f(50), m2f(51), m2f(57)], scrape0 - a, 0.35, r, att=0.8, rel=0.25, warm=650)
    add(p1, a, 0.6, 0.0, 0.4)
    p2 = pad([m2f(49), m2f(50), m2f(56), m2f(63)], b - knock - 0.3, 0.38, r, att=1.6, rel=0.6, warm=700)
    add(p2, knock + 0.3, 0.6, 0.0, 0.45)
    t = a + 0.3
    while t < b - 0.1:
        if not (scrape0 - 0.2 < t < knock + 0.5):
            add(tick(r), t, 0.6, 0.35, 0.15)
        t += 1.0
    for tp in np.arange(knock + 1.2, b, 2.4):
        add(timpani(m2f(38), 0.45, r, dur=1.4), tp, 0.5, 0.0, 0.3)

    # ---- BASEMENT: rising semitone cluster + accelerating heartbeat
    a, b = secs["basement"]
    L = b - a
    n = ns(L)
    tt_ = np.arange(n) / SR
    rise = np.zeros(n)
    for base in [50, 51, 56, 57]:
        f = m2f(base) * (1 + 0.06 * (tt_ / L) ** 2)
        ph = TAU * np.cumsum(f) / SR
        rise += np.sin(ph) + 0.4 * np.sin(2 * ph + 1.0) + 0.2 * np.sin(3 * ph + 0.3)
    rise *= (0.25 + 0.75 * (tt_ / L) ** 1.6) * 0.18
    add(fades(lp(rise, 2400), 0.8, 0.05), a, 1.0, 0.0, 0.45)
    t = a + 0.2
    gap = 1.1
    while t < b - 0.2:
        add(heartbeat(r), t, 0.7, 0.0, 0.1)
        t += gap
        gap = max(0.48, gap * 0.9)

    # ---- PAYOFF: dissonant stinger + sub-bass tail
    a, b = secs["payoff"]
    st_n = ns(b - a)
    t2 = np.arange(st_n) / SR
    sting = np.zeros(st_n)
    for f in [m2f(62), m2f(63), m2f(68), m2f(74), m2f(75)]:
        sting += np.sin(TAU * f * t2 + r.uniform(0, TAU)) + 0.5 * np.sin(TAU * 2 * f * t2)
    sting *= np.exp(-t2 / 0.9) * 0.22
    sub = np.sin(TAU * 36 * t2) * np.exp(-t2 / 1.6) * 0.9
    add(fades(sting + lp(sub, 120), 0.003, 0.3), a, 1.0, 0.0, 0.55)
    add(glock(m2f(87), 0.5, r, dur=1.8), a + 0.01, 0.35, 0.2, 0.7)

    ir = make_ir(2.2, seed=77, pre=0.02, hf=1.2, density_lp=4800)
    out = dry + convolve_st(wet, ir) * 0.42
    return fades(lp(out, 13000), 0.01, 0.2)
