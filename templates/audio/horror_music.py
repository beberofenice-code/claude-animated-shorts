#!/usr/bin/env python3
"""Procedural psychological-horror score driven by timeline.json scenes (own numpy synthesis).

Layers: beating sub drone (A1 vs B♭1), dissonant tritone string pad that shifts per scene, a slow detuned
music-box lullaby (bedroom / well room), a heartbeat pulse that accelerates through the forest, rising
noise swells into each scene change, and a final high cluster screech + drone hit on the last line.
Use with: python3 templates/audio/mix.py --music-module horror_music --sfx-module horror_sfx ...
"""
import numpy as np
from dsp import SR, TAU, ns, rng, pan, place, make_ir, convolve_st, lp, hp, bp, fades, colored, smooth_noise
from instruments import m2f, pad, musicbox, timpani

MUSIC_TARGET = {
    "cold_open": -11.0,
    "unease": -11.5,
    "dread": -10.5,
    "climax": -9.5,
    "resolve": -13.0,
}


def _scene_spans(tl):
    fps = tl["fps"]
    spans = []
    for s in tl["shots"]:
        if spans and spans[-1][0] == s["scene"]:
            spans[-1][2] = s["b"] / fps
        else:
            spans.append([s["scene"], s["a"] / fps, s["b"] / fps])
    return spans


def build_sections(tl):
    dur = float(tl["duration_s"])
    fps = tl["fps"]
    shots = tl["shots"]
    t_store = next((s["a"] for s in shots if s["scene"] == "store"), 0) / fps
    t_forest = next((s["a"] for s in shots if s["scene"] == "forest"), 0) / fps
    t_well = next((s["a"] for s in shots if s["scene"] == "wellroom"), 0) / fps
    if any(s["scene"] == "town74" for s in shots):
        # Finale (Part 6): memory-world -> well shaft -> night escape -> quiet morning epilogue
        first = lambda name: next((s["a"] for s in shots if s["scene"] == name), None)
        t_shaft = (first("shaft") or 0) / fps
        t_night = (first("townnight") or 0) / fps
        t_res = (first("store") or first("townday") or int(dur * fps)) / fps
        return [
            ("cold_open", 0.0, shots[0]["b"] / fps),
            ("unease", shots[0]["b"] / fps, t_shaft),
            ("dread", t_shaft, t_night),
            ("climax", t_night, t_res),
            ("resolve", t_res, dur),
        ]
    if t_store <= 0 and t_forest <= 0:
        # Short opens directly in the forest (no store/bedroom act): unease up to the well room,
        # dread through the revelations, climax over the last ~25 %.
        t_open = shots[0]["b"] / fps
        t_climax = max(t_well + 1.0, dur * 0.74)
        return [
            ("cold_open", 0.0, t_open),
            ("unease", t_open, t_well),
            ("dread", t_well, t_climax),
            ("climax", t_climax, dur),
        ]
    return [
        ("cold_open", 0.0, t_store),
        ("unease", t_store, t_forest),
        ("dread", t_forest, t_well),
        ("climax", t_well, dur),
    ]


def drone(dur, r, f1=55.0, f2=58.27, vel=0.5):
    """Two close low sines beating against each other + filtered rumble, slow random swell."""
    n = ns(dur)
    t = np.arange(n) / SR
    sw = 0.75 + 0.25 * smooth_noise(n, r, 0.15)
    y = np.sin(TAU * f1 * t) + 0.8 * np.sin(TAU * f2 * t + 1.3) + 0.35 * np.sin(TAU * f1 * 2.0 * t + 0.4)
    rumble = lp(colored(n, r, 2.0), 140, 2) * 0.6
    return fades((y * 0.5 + rumble) * sw * vel, 1.5, 1.2)


def swell(dur, r, vel=0.6):
    """Reverse-style rising noise swell ending in a hard stop (into a cut / stinger)."""
    n = ns(dur)
    t = np.arange(n) / SR
    nz = colored(n, r, 1.0)
    env = (t / dur) ** 3.2
    y = bp(nz, 300, 5000, 2) * env + np.sin(TAU * (220 + 660 * (t / dur) ** 2) * t) * env * 0.25
    return fades(y * vel, 0.01, 0.015)


def heartbeat(r, vel=0.7):
    a = timpani(m2f(31), vel, r, dur=0.38)
    b = timpani(m2f(30), vel * 0.75, r, dur=0.42)
    out = np.zeros(len(a) + ns(0.22))
    out[: len(a)] += a
    out[ns(0.22): ns(0.22) + len(b)] += b[: len(out) - ns(0.22)]
    return lp(out, 220, 2)


def screech(dur, r, base=1760.0, vel=0.4):
    """High dissonant string cluster with tremolo (sul ponticello feel)."""
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for k, c in enumerate([0, 1, 6, 11]):
        f = base * 2 ** (c / 12) * (1 + 0.004 * np.sin(TAU * (5.5 + k) * t))
        y += np.sin(TAU * f * t + k) * (1 + 0.6 * np.sin(TAU * (11 + 2 * k) * t))
    y += hp(colored(n, r, 0.5), 4000) * 0.25
    env = np.minimum(1, t / 0.4) * np.exp(-np.maximum(0, t - dur * 0.6) / 0.35)
    return fades(y * env * vel / 4, 0.01, 0.05)


def render_music(tl):
    r = rng(4444)
    dur = float(tl["duration_s"])
    N = ns(dur)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))
    fps = tl["fps"]

    def add(sig, t_s, gain=1.0, p=0.0, rev=0.4):
        if t_s >= dur - 0.02:
            return
        if t_s < 0:
            sig = sig[..., ns(-t_s):]
            t_s = 0.0
        st_sig = pan(sig, p) if sig.ndim == 1 else sig
        place(dry, st_sig, t_s, gain)
        if rev > 0:
            place(wet, st_sig, t_s, gain * rev)

    # 1. Continuous beating sub drone (whole piece)
    add(drone(dur, r), 0.0, 0.55, 0.0, 0.15)

    # 2. Dissonant pads per scene
    chords = {
        "bedroom": [45, 51, 56],     # A2 Eb3 Ab3
        "store": [43, 49, 54],       # G2 C#3 F#3
        "nena": [41, 47, 52],        # F2 B2 E3
        "forest": [40, 46, 51, 57],  # E2 Bb2 Eb3 A3
        "wellroom": [38, 44, 49, 55],
        "town74": [44, 50, 55],
        "shaft": [38, 44, 49, 55],
        "townnight": [40, 46, 51, 57],
        "store": [48, 52, 55, 59],      # C E G B: the first warm chord of the whole series
        "townday": [45, 48, 52, 55],
    }
    for scene, a, b in _scene_spans(tl):
        notes = chords.get(scene, [45, 51, 56])
        add(pad([m2f(m) for m in notes], max(0.6, b - a), 0.42, r, att=0.35, rel=0.6, warm=700, detune=14), a, 0.36, 0.0, 0.5)

    # 3. Detuned music-box lullaby (bedroom and well room)
    lull = [76, 74, 72, 71, 72, 74, 69, 68]
    for scene, a, b in _scene_spans(tl):
        if scene not in ("bedroom", "wellroom", "town74", "townday"):
            continue
        t = a + 0.25
        i = 0
        while t < b - 0.3:
            f = m2f(lull[i % len(lull)]) * (1 + r.uniform(-0.012, 0.004))
            add(musicbox(f, 0.5, r, dur=1.4), t, 0.3, 0.25 if i % 2 else -0.25, 0.7)
            t += 0.55 + r.uniform(-0.04, 0.08)
            i += 1

    # 4. Heartbeat: slow in the store/nena (unease), accelerating through the forest, racing at the end
    secs = {name: (a, b) for name, a, b in build_sections(tl)}
    ua, ub = secs["unease"]
    t = ua + 0.4
    while t < ub - 0.4:
        add(heartbeat(r, 0.5), t, 0.55, 0.0, 0.1)
        t += 1.25
    da, _ = secs["dread"]
    end = secs["resolve"][0] - 0.3 if "resolve" in secs else dur - 0.6
    t = da + 0.2
    while t < end:
        u = (t - da) / max(1.0, end - da)
        add(heartbeat(r, 0.6 + 0.3 * u), t, 0.7, 0.0, 0.1)
        t += 1.05 - 0.5 * u

    # 5. Rising swells into each scene change
    for scene, a, b in _scene_spans(tl)[1:]:
        add(swell(1.4, r), a - 1.4, 0.45, 0.0, 0.3)

    # 6. Final screech cluster over the last line + low hit
    last = tl["shots"][-1]
    add(screech(dur - last["a"] / fps, r), last["a"] / fps, 0.55, 0.0, 0.5)
    t_hit = tl.get("events", {}).get("FINAL_DRONE_HIT", int((dur - 0.8) * fps)) / fps
    hit = timpani(m2f(26), 1.0, r, dur=1.5) + lp(colored(ns(1.5), r, 2.0), 90) * np.exp(-np.arange(ns(1.5)) / SR / 0.5) * 0.5
    add(hit, t_hit, 0.9, 0.0, 0.4)

    ir = make_ir(2.2, seed=23, pre=0.02, hf=0.7, density_lp=4200)
    out = dry + convolve_st(wet, ir) * 0.42
    return fades(lp(out, 12000), 0.01, 0.35)
