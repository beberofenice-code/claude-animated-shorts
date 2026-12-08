#!/usr/bin/env python3
"""Frame-synced horror SFX engine driven by timeline.json events (own numpy synthesis).

Beds: per-scene room tone (bedroom hush, store street murmur, house clock tick, dead-still forest air,
well-room sub hum). One-shots: soft cut whooshes, store door bell, running/leaf footsteps, three hollow
knocks from inside solid cement, a breathy child whisper, window creak, "shhh" hiss, leaf rustle,
impact stingers (sub boom + metallic scrape) on every *_IMPACT / *_STING cue.
"""
import numpy as np
from dsp import SR, TAU, ns, tt, rng, lp, hp, bp, pan, place, fades, smooth_noise, modal, make_ir, convolve_st, colored
from sfx_gen import creak, whoosh as soft_whoosh, WOOD


def bed(dur, r, kind):
    n = ns(dur)
    t = np.arange(n) / SR
    if kind == "store":
        y = bp(colored(n, r, 1.0), 200, 2500, 2) * (0.5 + 0.5 * smooth_noise(n, r, 0.6)) * 0.12
    elif kind == "nena":
        y = lp(colored(n, r, 1.5), 400) * 0.08
        for k in np.arange(0.3, dur, 1.0):  # old wall clock
            i = ns(k)
            click = modal(0.05, [(2400, 1.0, 0.004), (3900, 0.5, 0.003)], r)
            y[i: i + len(click)] += click[: max(0, min(len(click), n - i))] * 0.25
    elif kind == "forest":
        y = bp(colored(n, r, 1.2), 120, 900, 2) * (0.6 + 0.4 * smooth_noise(n, r, 0.25)) * 0.1
    elif kind in ("store", "townday"):
        y = bp(colored(n, r, 1.0), 300, 3000, 2) * (0.5 + 0.5 * smooth_noise(n, r, 0.6)) * 0.08
        for k in np.arange(0.4, dur, 0.9):  # morning birds
            if r.uniform() < 0.5:
                f0 = r.uniform(2600, 4200)
                i = ns(k)
                m = ns(0.12)
                tt_ = np.arange(m) / SR
                ch = np.sin(TAU * (f0 + 1800 * tt_ / 0.12) * tt_) * np.hanning(m) * 0.05
                y[i: i + m] += ch[: max(0, min(m, n - i))]
    elif kind in ("town74",):
        y = lp(colored(n, r, 1.5), 600) * (0.6 + 0.4 * smooth_noise(n, r, 0.2)) * 0.09
    elif kind in ("townnight",):
        y = bp(colored(n, r, 1.0), 2500, 6000, 2) * (0.4 + 0.6 * smooth_noise(n, r, 3.0)) * 0.05  # crickets
    elif kind in ("wellroom", "shaft"):
        y = np.sin(TAU * 41 * t) * 0.18 + bp(colored(n, r, 1.0), 60, 300, 2) * 0.12
    else:  # bedroom
        y = lp(colored(n, r, 1.0), 900) * 0.06
    return fades(y, 0.08, 0.08)


def bell(r):
    y = modal(1.2, [(2093, 1.0, 0.5), (2637, 0.6, 0.4), (3136, 0.4, 0.3), (4186, 0.25, 0.2)], r)
    return fades(y * 0.4, 0.002, 0.1)


def footstep(r, leaves=False):
    dur = 0.16
    t = tt(dur)
    thud = np.sin(TAU * 110 * np.exp(-t / 0.03) * t) * np.exp(-t / 0.035) * 0.5
    if leaves:
        crunch = bp(r.standard_normal(len(t)), 1500, 7000, 2) * np.exp(-t / 0.05) * (0.6 + 0.4 * r.random(len(t)))
        return fades(thud * 0.6 + crunch * 0.5, 0.002, 0.03)
    grit = bp(r.standard_normal(len(t)), 900, 4200, 2) * np.exp(-t / 0.018) * 0.35
    return fades(thud + grit, 0.002, 0.03)


def knock(r):
    """Hollow knuckle knock heard THROUGH solid cement: muffled low body, almost no click."""
    dur = 0.5
    t = tt(dur)
    body = modal(dur, [(92, 1.0, 0.11), (148, 0.7, 0.08), (233, 0.4, 0.05)], r)
    tap = lp(r.standard_normal(len(t)), 900) * np.exp(-t / 0.006) * 0.6
    return fades(lp(body + tap, 1200), 0.001, 0.05)


def whisper(dur, r, syll=9):
    """Breathy formant-ish noise whisper with syllable envelope (no intelligible words)."""
    n = ns(dur)
    t = np.arange(n) / SR
    nz = colored(n, r, 0.3)
    env = np.zeros(n)
    edges = np.sort(r.uniform(0, dur, syll))
    for e0 in edges:
        env += np.exp(-0.5 * ((t - e0) / 0.06) ** 2)
    env = np.minimum(1, env) * np.minimum(1, t / 0.2) * np.minimum(1, (dur - t) / 0.3)
    y = bp(nz, 1800, 6500, 2) + 0.6 * bp(nz, 700, 1300, 2)
    return fades(y * env * 0.5, 0.02, 0.08)


def shhh(r, dur=0.9):
    n = ns(dur)
    t = np.arange(n) / SR
    env = np.minimum(1, t / 0.08) * np.exp(-np.maximum(0, t - 0.35) / 0.25)
    return fades(bp(colored(n, r, 0.2), 2500, 9000, 2) * env * 0.6, 0.005, 0.05)


def rustle(dur, r):
    n = ns(dur)
    y = bp(r.standard_normal(n), 1200, 8000, 2) * (0.3 + 0.7 * np.abs(smooth_noise(n, r, 8.0)))
    return fades(y * 0.35, 0.05, 0.2)


def salt(dur, r):
    n = ns(dur)
    y = np.zeros(n)
    for k in r.uniform(0, dur * 0.8, 140):
        i = ns(k)
        g = hp(r.standard_normal(ns(0.008)), 5000) * np.exp(-np.arange(ns(0.008)) / SR / 0.002)
        y[i: i + len(g)] += g[: max(0, min(len(g), n - i))] * r.uniform(0.1, 0.4)
    return fades(y, 0.005, 0.1)


def stinger(r, big=1.0):
    """Horror hit: sub boom + reversed-air suck + scraping metallic cluster."""
    dur = 2.2
    t = tt(dur)
    boom = np.sin(TAU * (48 + 60 * np.exp(-t / 0.08)) * t) * np.exp(-t / 0.55)
    scrape = np.zeros_like(t)
    for f in (1240, 1312, 1863, 2475):
        scrape += np.sin(TAU * f * t * (1 + 0.01 * np.sin(TAU * 7 * t))) * np.exp(-t / 0.7)
    scrape = scrape / 4 * (0.6 + 0.4 * np.abs(np.sin(TAU * 13 * t)))
    air = hp(colored(len(t), r, 0.8), 2000) * np.exp(-t / 0.25) * 0.3
    return fades((boom * 0.9 + scrape * 0.35 * big + air) * 0.8, 0.002, 0.2)


def soft_sting(r):
    """Quieter cue: pitched-down bell + breath."""
    y = modal(1.6, [(311, 1.0, 0.9), (466, 0.5, 0.7), (659, 0.3, 0.5)], r)
    return fades(y * 0.5 + hp(colored(ns(1.6), r, 0.8), 3000) * np.exp(-tt(1.6) / 0.3) * 0.15, 0.003, 0.2)


def rush(dur, r):
    """Rising swirling water/air rush: band-passed noise sweeping upward with a slow swirl tremolo."""
    n = ns(dur)
    t = np.arange(n) / SR
    y = colored(n, r, 1.0)
    lo = bp(y, 120, 700, 2)
    hi = bp(y, 900, 3500, 2)
    ramp = (t / dur) ** 1.6
    swirl = 0.65 + 0.35 * np.sin(TAU * (1.5 + 4.0 * ramp) * t)
    out = (lo * (0.6 + 0.4 * ramp) + hi * ramp * 0.8) * swirl * ramp
    return fades(out * 0.9, 0.05, 0.08)


def collapse(r, dur=2.2):
    """Stone floor giving way: sharp crack cluster + falling-debris rattle + deep sub drop."""
    n = ns(dur)
    t = np.arange(n) / SR
    crack = hp(colored(ns(0.09), r, 0.0), 1200) * np.exp(-np.arange(ns(0.09)) / ns(0.02))
    out = np.zeros(n)
    for k, g in [(0.0, 1.0), (0.05, 0.7), (0.13, 0.55), (0.26, 0.4)]:
        i = ns(k)
        out[i: i + len(crack)] += crack[: max(0, min(len(crack), n - i))] * g
    rattle = bp(colored(n, r, 0.5), 400, 3000, 2) * (smooth_noise(n, r, 18.0) > 0.35) * np.exp(-t / 0.7) * 0.5
    sub = np.sin(TAU * (60 * np.exp(-t / 0.8) + 24) * t) * np.exp(-t / 0.9) * 0.9
    return fades(out + rattle + sub, 0.002, 0.3)


def shatter(r, dur=2.0):
    """Sky-sized glass shatter: bright crack + cascade of tiny tinkling shards with a long airy tail."""
    n = ns(dur)
    t = np.arange(n) / SR
    out = hp(colored(n, r, 0.0), 2500) * np.exp(-t / 0.08) * 0.8
    for _ in range(46):
        k = r.uniform(0.02, dur * 0.8)
        f = r.uniform(2500, 7500)
        tink = modal(0.25, [(f, 1.0, 0.05), (f * 1.53, 0.5, 0.03)], r)
        i = ns(k)
        out[i: i + len(tink)] += tink[: max(0, min(len(tink), n - i))] * r.uniform(0.05, 0.22) * np.exp(-k / 0.9)
    out += np.sin(TAU * 38 * t) * np.exp(-t / 0.6) * 0.5
    return fades(out, 0.002, 0.4)


def tick(r):
    """One heavy tower-clock tick: wooden knock + metallic ring."""
    return modal(0.6, [(1800, 1.0, 0.02), (2650, 0.6, 0.05), (640, 0.7, 0.08), (3900, 0.3, 0.03)], r) * 0.9


def render_sfx(tl):
    r = rng(1974)
    dur = float(tl["duration_s"])
    fps = tl["fps"]
    ev = tl.get("events", {})
    shots = tl.get("shots", [])
    N = ns(dur)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))
    cues = []

    def add(sig, t_s, label, gain=1.0, p=0.0, rev=0.25):
        if t_s < 0 or t_s >= dur - 0.02:
            return
        st_sig = pan(sig, p) if sig.ndim == 1 else sig
        place(dry, st_sig, t_s, gain)
        if rev > 0:
            place(wet, st_sig, t_s, gain * rev)
        cues.append((t_s, label, gain, p))

    # Per-scene ambience beds
    spans = []
    for s in shots:
        if spans and spans[-1][0] == s["scene"]:
            spans[-1][2] = s["b"] / fps
        else:
            spans.append([s["scene"], s["a"] / fps, s["b"] / fps])
    for scene, a, b in spans:
        add(bed(b - a + 0.1, r, scene), a, f"bed_{scene}", 0.5, 0.0, 0.1)

    # Soft cut whooshes (quieter than comedy pacing)
    for idx, s in enumerate(shots[1:], start=1):
        add(soft_whoosh(0.32, r, peak=0.22, f_lo=250, f_hi=1500, tail=0.12), s["a"] / fps - 0.2, f"cut_{s['id']}", 0.22,
            -0.2 if idx % 2 else 0.2, 0.2)

    for name, frame in sorted(ev.items(), key=lambda kv: kv[1]):
        t_s = frame / fps
        up = name.upper()
        if "SHATTER" in up:
            add(shatter(r), t_s, name.lower(), 0.8, 0.0, 0.5)
        elif "TICK" in up:
            add(tick(r), t_s, name.lower(), 0.9, 0.0, 0.45)
        elif "SWIRL" in up or "RUSH" in up:
            add(rush(2.6, r), t_s, name.lower(), 0.55, 0.0, 0.4)
        elif "COLLAPSE" in up:
            add(collapse(r), t_s, name.lower(), 0.9, 0.0, 0.35)
        elif up.startswith("KNOCK"):
            add(knock(r), t_s, name.lower(), 1.0, -0.15, 0.35)
        elif "FOOTSTEP" in up:
            add(footstep(r, leaves="LEAF" in up), t_s, name.lower(), 0.7, -0.1 if frame % 2 else 0.1, 0.15)
        elif "BELL" in up:
            add(bell(r), t_s, name.lower(), 0.5, 0.35, 0.3)
        elif "WHISPER" in up:
            add(whisper(2.4, r), t_s, name.lower(), 0.45, -0.35, 0.5)
        elif "CREAK" in up:
            add(creak(0.9, r, rate0=70, rate1=130, modes=WOOD), t_s, name.lower(), 0.55, 0.3, 0.3)
        elif "SHHH" in up:
            add(shhh(r), t_s, name.lower(), 0.6, 0.0, 0.5)
        elif "RUSTLE" in up or "LEAVES" in up:
            add(rustle(1.2, r), t_s, name.lower(), 0.5, 0.3, 0.2)
        elif "SALT" in up:
            add(salt(1.0, r), t_s, name.lower(), 0.5, -0.2, 0.2)
        elif "IMPACT" in up or "HIT" in up:
            add(stinger(r, 1.0), t_s, name.lower(), 0.62, 0.0, 0.45)
        elif "STING" in up:
            add(soft_sting(r), t_s, name.lower(), 0.6, 0.0, 0.5)
        else:
            add(soft_sting(r), t_s, name.lower(), 0.4, 0.0, 0.4)

    ir = make_ir(1.6, seed=77, pre=0.015, hf=0.8, density_lp=4500)
    out = dry + convolve_st(wet, ir) * 0.36
    return fades(out, 0.01, 0.3), cues
