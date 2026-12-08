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


HORROR_TARGET = {
    "hook": -11.0,
    "scene": -12.5,
    "finale": -9.5,
}


def music_targets(tl):
    """Mood-aware music level targets (LU relative to voice) consumed by mix.py."""
    if tl.get("mood") == "horror":
        out = {}
        for name, _a, _b in build_sections(tl):
            if name.startswith("hook"):
                out[name] = HORROR_TARGET["hook"]
            elif name.startswith("finale"):
                out[name] = HORROR_TARGET["finale"]
            else:
                out[name] = HORROR_TARGET["scene"]
        return out
    return dict(MUSIC_TARGET)


def _scene_runs(tl):
    """Contiguous same-scene shot runs -> [(scene, t_a, t_b)]."""
    fps = tl["fps"]
    runs = []
    for s in sorted(tl["shots"], key=lambda x: x["a"]):
        sc = s.get("scene", "default")
        if runs and runs[-1][0] == sc:
            runs[-1][2] = s["b"] / fps
        else:
            runs.append([sc, s["a"] / fps, s["b"] / fps])
    return [(a, b, c) for a, b, c in runs]


def build_sections(tl):
    fps = tl["fps"]
    shots = {s["id"]: s for s in tl["shots"]}
    dur = float(tl["duration_s"])
    if tl.get("mood") == "horror" and len(shots) >= 3:
        # hook = first shot, then one section per scene run, last 4.5 s = finale
        runs = _scene_runs(tl)
        t1 = shots[1]["a"] / fps
        t2 = shots[2]["a"] / fps
        fin = max(t2 + 1.0, dur - 4.5)
        secs = [("hook", t1, t2)]
        for i, (sc, a, b) in enumerate(runs):
            a2, b2 = max(a, t2), min(b, fin)
            if b2 - a2 > 0.25:
                secs.append((f"scene_{i}_{sc}", a2, b2))
        secs.append(("finale", fin, dur))
        return secs
    if len(shots) >= 2:
        t1 = shots[1]["a"] / fps
        t2 = shots[2]["a"] / fps
        return [
            ("hook", t1, t2),
            ("body", t2, max(t2, dur - 4.0)),
            ("payoff", max(t2, dur - 4.0), dur),
        ]
    return [("hook", 0.0, dur)]


def _noise_swell(dur, r, f_lo=120.0, f_hi=900.0, curve=2.2):
    """Rising filtered-noise swell (dark wind -> hiss) used under stingers."""
    n = ns(dur)
    t = np.arange(n) / SR
    nz = r.standard_normal(n)
    y = np.zeros(n)
    # sweep the band upward in 8 steps for a cheap, deterministic rise
    steps = 8
    for k in range(steps):
        a, b = int(n * k / steps), int(n * (k + 1) / steps)
        lo = f_lo * (f_hi / f_lo) ** (k / (steps - 1))
        from dsp import bp
        seg = bp(nz, lo, min(lo * 3.2, SR * 0.44), 2)
        y[a:b] = seg[a:b]
    env = (t / dur) ** curve
    return fades(y * env, 0.01, 0.03)


def _scrape(dur, r, f0=1400.0, f1=380.0):
    """Falling metallic resonant scrape (horror stinger tail)."""
    from dsp import reson, TAU
    n = ns(dur)
    t = np.arange(n) / SR
    nz = r.standard_normal(n)
    f = f0 * (f1 / f0) ** (t / dur)
    y = np.zeros(n)
    blocks = 12
    for k in range(blocks):
        a, b = int(n * k / blocks), int(n * (k + 1) / blocks)
        fc = float(f[(a + b) // 2])
        y[a:b] = reson(nz, fc, 18.0)[a:b]
    y *= np.exp(-t / (dur * 0.45)) * 3.0
    return fades(y, 0.005, 0.05)


def render_music_horror(tl):
    """Original psychological-horror score: detuned low drone, irregular heartbeat, eerie detuned music-box
    lullaby, dissonant swells into every kick/flash, metallic stingers, and a tension rise that cuts dead
    on the final word."""
    r = rng(1313)
    dur = float(tl["duration_s"])
    fps = tl["fps"]
    N = ns(dur)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))

    def add(sig, t_s, gain=1.0, p=0.0, rev=0.4):
        if t_s < 0 or t_s >= dur - 0.02:
            return
        st_sig = pan(sig, p) if sig.ndim == 1 else sig
        place(dry, st_sig, t_s, gain)
        if rev > 0:
            place(wet, st_sig, t_s, gain * rev)

    secs = build_sections(tl)
    runs = _scene_runs(tl)
    fin_a = next((a for n_, a, b in secs if n_ == "finale"), dur - 4.5)
    last_word = float(tl.get("voice_end_s", dur - 0.45))
    cut_t = min(dur - 0.15, max(fin_a + 1.0, last_word - 0.05))

    # 1. Dark detuned drone bed (D2 + Eb2 minor-second rub + A2) with slow breathing tremolo, cut dead at the end
    drone_dur = cut_t
    drone = pad(
        [m2f(38), m2f(39) * 1.004, m2f(45), m2f(50) * 0.996], drone_dur, 0.5, r,
        att=1.6, rel=0.12, warm=460, detune=11.0,
        trem=lambda t: 0.78 + 0.22 * np.sin(2 * np.pi * 0.11 * t + 1.1),
    )
    add(drone, 0.0, 0.42, 0.0, 0.5)
    # sub rumble layer
    from dsp import colored, lp
    rum = lp(colored(ns(drone_dur), r, 2.0), 90, 2)
    rum /= np.max(np.abs(rum)) + 1e-9
    add(fades(rum * 0.35, 0.8, 0.1), 0.0, 0.35, 0.0, 0.0)

    # 2. Eerie detuned music-box lullaby (D minor) in the quiet "interior" scenes + a slower, darker reprise late
    motif = [74, 77, 76, 74, 69, 70, 69, 65]
    for i, (sc, a, b) in enumerate(runs):
        if i == 0 or (b - a) < 3.0:
            continue
        if sc in ("street", "store"):
            continue
        tpos = a + 0.9
        step = 0.62 if sc != "well" else 0.78
        k = 0
        while tpos < b - 0.8 and k < len(motif):
            note = motif[k]
            detune = 1.0 + (0.006 if k % 3 == 2 else -0.003)
            add(musicbox(m2f(note) * detune, 0.5, r, dur=1.7), tpos, 0.5, -0.25 + 0.5 * (k % 2), 0.62)
            tpos += step * (1.0 + 0.12 * r.standard_normal())
            k += 1

    # 3. Irregular heartbeat (lub-dub) in blackout / finale scenes, accelerating toward the end
    hb_zones = [(a, b, sc) for sc, a, b in runs if sc in ("store", "well")]
    for a, b, sc in hb_zones:
        t = a + (3.2 if sc == "store" else 0.4)
        while t < min(b, cut_t) - 0.3:
            prog = (t - a) / max(0.5, b - a)
            period = (1.55 - 0.55 * prog) if sc == "well" else 1.35
            v = 0.55 + 0.35 * prog
            add(timpani(m2f(31), v, r, dur=0.6), t, 0.55, 0.0, 0.18)
            add(timpani(m2f(31), v * 0.7, r, dur=0.45), t + 0.19, 0.45, 0.0, 0.15)
            t += period * (1.0 + 0.06 * r.standard_normal())

    # 4. Dissonant cluster swells rising into every kick / flash + metallic stinger on impact
    impacts_all = sorted(set([k[0] if isinstance(k, list) else k for k in tl.get("kicks", [])] + [fl["f"] for fl in tl.get("flashes", [])]))
    impacts = []
    for f_imp in impacts_all:
        if not impacts or (f_imp - impacts[-1]) / fps > 2.5:
            impacts.append(f_imp)
    for f_imp in impacts:
        t_imp = f_imp / fps
        if t_imp > cut_t:
            continue
        sw = pad([m2f(58), m2f(59), m2f(60), m2f(65)], 2.1, 0.55, r, att=1.75, rel=0.25, warm=1400, detune=14.0)
        add(sw, t_imp - 1.95, 0.42, 0.0, 0.45)
        add(_noise_swell(1.4, r), t_imp - 1.35, 0.26, 0.1, 0.3)
        add(timpani(m2f(26), 0.95, r, dur=1.4), t_imp, 0.7, 0.0, 0.3)
        add(_scrape(1.1, r), t_imp + 0.02, 0.22, -0.2 if f_imp % 2 else 0.2, 0.55)

    # 5. Finale tension: rising high cluster + accelerating pulse that stops dead at cut_t, then a cold tail
    rise_dur = max(0.8, cut_t - fin_a)
    rise = pad([m2f(70), m2f(71), m2f(77) * 1.003, m2f(82)], rise_dur, 0.62, r, att=rise_dur * 0.85, rel=0.08, warm=2200, detune=16.0)
    add(rise, fin_a, 0.5, 0.0, 0.5)
    tail = musicbox(m2f(62) * 0.994, 0.45, r, dur=min(2.4, max(0.6, dur - cut_t - 0.1)))
    add(tail, cut_t + 0.08, 0.38, 0.15, 0.7)

    ir = make_ir(2.6, seed=77, pre=0.02, hf=1.4, density_lp=4200)
    out = dry + convolve_st(wet, ir) * 0.42
    return fades(lp(out, 12500), 0.01, 0.12)


def render_music(tl):
    if tl.get("mood") == "horror":
        return render_music_horror(tl)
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
