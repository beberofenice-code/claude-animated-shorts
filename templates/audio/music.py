#!/usr/bin/env python3
"""Procedural original score template driven by timeline.json sections and events."""
import numpy as np
from dsp import SR, ns, rng, pan, place, make_ir, convolve_st, lp, fades
from instruments import m2f, pad, pluck, musicbox, vibes, timpani, brush

MUSIC_TARGET = {
    "hook": -10.2,
    "body": -10.6,
    "payoff": -10.0,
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
            ("body", t2, max(t2, dur - 4.0)),
            ("payoff", max(t2, dur - 4.0), dur),
        ]
    return [("hook", 0.0, dur)]


def render_music(tl):
    r = rng(4242)
    dur = float(tl["duration_s"])
    N = ns(dur)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))

    def add(sig, t_s, gain=1.0, p=0.0, rev=0.28):
        if t_s < 0 or t_s >= dur - 0.02:
            return
        st_sig = pan(sig, p) if sig.ndim == 1 else sig
        place(dry, st_sig, t_s, gain)
        if rev > 0:
            place(wet, st_sig, t_s, gain * rev)

    # Warm storybook pulse across the short (customize per story sections/mood)
    secs = dict((name, (a, b)) for name, a, b in build_sections(tl))
    a0, b0 = secs.get("hook", (0.0, dur))
    add(pad([m2f(53), m2f(60), m2f(65)], max(0.5, b0 - a0), 0.45, r, att=0.25, rel=0.3, warm=850), a0, 0.38, 0.0, 0.35)

    step = 0.5  # 120 bpm quarter pulse
    t = 0.0
    prog = [65, 69, 72, 69, 67, 70, 74, 70]
    i = 0
    while t < dur - 0.3:
        note = prog[i % len(prog)]
        add(pluck(m2f(note - 12), 0.55, r, dur=0.40), t, 0.42, -0.15 if i % 2 == 0 else 0.15, 0.25)
        if i % 2 == 0:
            add(timpani(m2f(41), 0.40, r, dur=0.45), t, 0.28, 0.0, 0.20)
        else:
            add(brush(0.32, r, dur=0.14), t, 0.22, 0.1, 0.15)
        if i % 4 == 0:
            add(vibes(m2f(note + 12), 0.48, r, dur=0.9), t, 0.28, 0.2, 0.42)
        t += step
        i += 1

    if "payoff" in secs:
        pa, pb = secs["payoff"]
        add(musicbox(m2f(77), 0.55, r, dur=1.2), pa + 0.1, 0.35, 0.0, 0.45)

    ir = make_ir(0.95, seed=17, pre=0.012, hf=1.0, density_lp=5200)
    out = dry + convolve_st(wet, ir) * 0.34
    return fades(lp(out, 14000), 0.01, 0.15)
