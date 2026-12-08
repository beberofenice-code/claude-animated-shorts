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


def render_suspense(tl, add, r, dur, secs):
    """Brooding minor-key suspense bed: low drone, slow 72 bpm heartbeat, sparse plucks, eerie music-box payoff."""
    hook_a, hook_b = secs.get("hook", (0.0, dur))
    pay_a, pay_b = secs.get("payoff", (max(0.0, dur - 4.0), dur))
    # Low D-minor drone (D2 / A2 / D3) humming under the whole short
    add(pad([m2f(38), m2f(45), m2f(50)], dur, 0.42, r, att=1.4, rel=1.6, warm=520), 0.0, 0.40, 0.0, 0.45)
    # Slow heartbeat + muted minor arpeggio (72 bpm)
    step = 60.0 / 72.0
    prog = [62, 65, 69, 65, 60, 63, 68, 65]
    t, i = 0.0, 0
    while t < dur - 0.3:
        if i % 2 == 0:
            add(timpani(m2f(38), 0.36, r, dur=0.55), t, 0.27, 0.0, 0.22)
            add(timpani(m2f(38), 0.22, r, dur=0.4), t + 0.17, 0.16, 0.0, 0.2)
        add(pluck(m2f(prog[i % 8] - 12), 0.5, r, dur=0.55), t, 0.26, -0.22 if i % 2 == 0 else 0.22, 0.34)
        if i % 4 == 2:
            add(vibes(m2f(prog[i % 8] + 12), 0.4, r, dur=1.2), t, 0.19, 0.25, 0.5)
        if i % 8 == 7:
            add(brush(0.3, r, dur=0.18), t + step * 0.5, 0.14, -0.1, 0.2)
        t += step
        i += 1
    # Rising unease toward the payoff: semitone-clashing music box & darker drone
    add(musicbox(m2f(86), 0.5, r, dur=1.7), pay_a + 0.15, 0.32, 0.0, 0.55)
    add(musicbox(m2f(85), 0.46, r, dur=1.7), pay_a + 1.05, 0.30, 0.12, 0.55)
    add(musicbox(m2f(86), 0.42, r, dur=1.6), pay_a + 2.0, 0.26, -0.1, 0.55)
    add(pad([m2f(37), m2f(44), m2f(49)], max(0.6, pay_b - pay_a), 0.5, r, att=0.7, rel=0.5, warm=420), pay_a, 0.36, 0.0, 0.45)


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

    secs = dict((name, (a, b)) for name, a, b in build_sections(tl))
    mood = str(tl.get("music_mood", "storybook")).lower()
    if mood == "suspense":
        render_suspense(tl, add, r, dur, secs)
        ir = make_ir(1.35, seed=19, pre=0.016, hf=0.8, density_lp=3800)
        out = dry + convolve_st(wet, ir) * 0.42
        return fades(lp(out, 11000), 0.01, 0.2)

    # Warm storybook pulse across the short (default mood)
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
