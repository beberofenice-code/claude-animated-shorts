#!/usr/bin/env python3
"""Frame-synced horror SFX for Barangay Part 3 (all synthesized; names come from story.ts SFX_EVENTS)."""
import numpy as np
from dsp import SR, TAU, ns, tt, rng, lp, hp, bp, pan, place, fades, smooth_noise, modal, make_ir, convolve_st, widen

FPS = 30
F_DARK = 1224
F_LIGHT = 1460


def hum(dur, r, f=120.0, amp=1.0):
    t = tt(dur)
    y = sum((1 / k ** 1.3) * np.sin(TAU * f * k * t + r.uniform(0, TAU)) for k in range(1, 9))
    y = bp(y, 100, 2400, 2) * (0.85 + 0.15 * smooth_noise(len(t), r, 3.0))
    return y * amp


def room_bed(dur, r):
    n = ns(dur)
    nz = r.standard_normal(n)
    return lp(nz, 160, 2) * 0.12 + bp(nz, 300, 1500, 2) * (0.5 + 0.5 * smooth_noise(n, r, 0.5)) * 0.05


def paper(r, dur=0.5, n_crinkles=28):
    t = tt(dur)
    y = bp(r.standard_normal(len(t)), 1800, 7000, 2) * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.8 * 0.25
    for _ in range(n_crinkles):
        k = int(r.uniform(0, len(t) - 400))
        burst = bp(r.standard_normal(400), 2500, 9000, 2) * np.exp(-np.arange(400) / 60)
        y[k:k + 400] += burst * r.uniform(0.2, 0.7)
    return fades(y, 0.01, 0.05)


def creak(r, dur=0.9, f0=38.0, f1=70.0, res=(420, 980, 1650)):
    t = tt(dur)
    rate = f0 + (f1 - f0) * (0.5 - 0.5 * np.cos(np.pi * t / dur)) + 6 * smooth_noise(len(t), r, 6.0)
    ph = np.cumsum(rate) / SR
    pulses = (np.diff(np.floor(ph), prepend=0) > 0).astype(float)
    pulses *= 0.6 + 0.4 * r.random(len(t))
    y = np.zeros(len(t))
    for fr in res:
        y += bp(pulses, fr * 0.9, fr * 1.1, 2)
    y *= np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.6
    return fades(y / (np.max(np.abs(y)) + 1e-9) * 0.6, 0.01, 0.08)


def knock(r):
    dur = 0.35
    t = tt(dur)
    y = modal(dur, [(165, 1.0, 0.06), (370, 0.7, 0.04), (690, 0.45, 0.025), (1210, 0.25, 0.012)], r)
    y += bp(r.standard_normal(len(t)), 800, 4000, 2) * np.exp(-t / 0.006) * 0.8
    return fades(y * 0.8, 0.0005, 0.05)


def thud(r, f=70.0, dur=0.7):
    t = tt(dur)
    body = np.sin(TAU * (f * 1.8 * np.exp(-t / 0.05) + f) * t) * np.exp(-t / 0.18)
    snap = bp(r.standard_normal(len(t)), 300, 2500, 2) * np.exp(-t / 0.015) * 0.4
    return fades(body * 0.8 + snap, 0.002, 0.08)


def wind(r, dur=1.8):
    n = ns(dur)
    t = tt(dur)
    y = bp(r.standard_normal(n), 250, 1400, 2) * (0.6 + 0.4 * smooth_noise(n, r, 1.5))
    return fades(y * np.sin(np.pi * t / dur) ** 1.2 * 0.5, 0.05, 0.2)


def drip(r):
    dur = 0.3
    t = tt(dur)
    f = 1100 + 900 * (1 - np.exp(-t / 0.02))
    return fades(np.sin(np.cumsum(TAU * f) / SR) * np.exp(-t / 0.05) * 0.5, 0.001, 0.05)


def swell_hit(r, pre=0.7, post=2.2):
    """reverse-noise swell leading into a low hit; returns (signal, offset_s)"""
    n_pre = ns(pre)
    tp = np.arange(n_pre) / SR
    sw = bp(r.standard_normal(n_pre), 400, 6000, 2) * (tp / pre) ** 2.5 * 0.5
    hit = thud(r, 48.0, post) * 1.2
    sub = np.sin(TAU * 32 * tt(post)) * np.exp(-tt(post) / 0.6) * 0.6
    return np.concatenate([sw, hit + sub]), pre


def whisper(r, dur=1.8):
    n = ns(dur)
    t = tt(dur)
    syll = 0.5 + 0.5 * np.sin(TAU * 4.6 * t + 2 * smooth_noise(n, r, 2.0))
    y = (bp(r.standard_normal(n), 1100, 2600, 2) + 0.6 * bp(r.standard_normal(n), 3000, 6000, 2)) * syll ** 2
    return fades(y * np.sin(np.pi * t / dur) * 0.4, 0.1, 0.3)


def crackle(r, dur=0.5):
    n = ns(dur)
    y = np.zeros(n)
    for _ in range(40):
        k = int(r.uniform(0, n - 300))
        y[k:k + 300] += bp(r.standard_normal(300), 2000, 9000, 2) * np.exp(-np.arange(300) / 40) * r.uniform(0.3, 1)
    return y * 0.7


def power_down(r, dur=0.9):
    t = tt(dur)
    f = 120 * np.exp(-t / 0.35) + 30
    y = sum((1 / k) * np.sin(np.cumsum(TAU * f * k) / SR) for k in range(1, 6))
    return fades(bp(y, 40, 1500, 2) * np.exp(-t / 0.45) * 0.6, 0.002, 0.1)


def heartbeat(r):
    return thud(r, 52.0, 0.5) * 0.9


def light_on(r):
    dur = 0.6
    t = tt(dur)
    clunk = thud(r, 90.0, 0.25)
    ping = modal(dur, [(2400, 0.3, 0.05), (3700, 0.2, 0.03)], r)
    y = ping.copy()
    y[: len(clunk)] += clunk
    return fades(y, 0.001, 0.05)


def render_sfx(tl):
    r = rng(3003)
    dur = float(tl["duration_s"])
    fps = tl["fps"]
    ev = tl.get("events", {})
    shots = tl.get("shots", [])
    N = ns(dur)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))
    cues = []

    def add(sig, t_s, label, gain=1.0, p=0.0, rev=0.25):
        if t_s >= dur - 0.02:
            return
        x = pan(sig, p) if np.ndim(sig) == 1 else sig
        if t_s < 0:
            x = x[:, ns(-t_s):]
            t_s = 0.0
        place(dry, x, t_s, gain)
        if rev > 0:
            place(wet, x, t_s, gain * rev)
        cues.append((t_s, label, gain, p))

    t_dark, t_light = F_DARK / fps, F_LIGHT / fps
    # room bed + fluorescent hum (on while the lights are on; gated by the flicker pattern)
    add(room_bed(dur, r), 0.0, "room_bed", 0.5, 0.0, 0.1)
    h = hum(dur, r, 120.0, 0.16)
    flick = [1, 0.1, 0.8, 0.05, 0, 0.6, 0, 0, 0.3, 0, 0, 0, 0.15, 0]
    g = np.ones(N)
    for i, v in enumerate(flick):
        a = ns((F_DARK + i) / fps)
        g[a: a + ns(1 / fps)] = v
    g[ns((F_DARK + len(flick)) / fps): ns(t_light)] = 0.0
    g[ns(t_light): ns(t_light + 0.4)] = np.linspace(0, 1, ns(0.4) if ns(t_light + 0.4) <= N else N - ns(t_light))[: len(g[ns(t_light): ns(t_light + 0.4)])]
    from scipy import ndimage
    g = ndimage.uniform_filter1d(g, ns(0.006))
    add(widen(h * g, r), 0.0, "fluorescent_hum", 1.0, 0.0, 0.05)

    # soft cut whooshes (horror: low, airy)
    for s in shots[1:]:
        t0 = s["a"] / fps
        n = ns(0.35)
        w = bp(r.standard_normal(n), 200, 1600, 2) * np.sin(np.pi * np.arange(n) / n) ** 2 * 0.25
        add(w, t0 - 0.12, f"cut_{s['id']}", 0.4, 0.0, 0.2)

    for name, frame in sorted(ev.items(), key=lambda kv: kv[1]):
        t = frame / fps
        u = name.upper()
        if u.startswith("STING"):
            sig, off = swell_hit(r)
            add(sig, t - off, name.lower(), 0.9, 0.0, 0.35)
        elif u.startswith("PAPER"):
            add(paper(r, 0.55 if "FLIP" in u else 0.45), t, name.lower(), 0.7, 0.15, 0.2)
        elif u == "CABINET_CREAK":
            add(creak(r, 1.1, 30, 55, (380, 900, 1500)), t, name.lower(), 0.6, 0.35, 0.3)
        elif u == "BOX_THUD":
            add(thud(r, 85.0, 0.5), t, name.lower(), 0.8, 0.1, 0.2)
        elif u.startswith("KNOCK"):
            add(knock(r), t, name.lower(), 1.0, -0.35, 0.45)
        elif u == "LAMP_BUZZ":
            add(hum(2.6, r, 120.0, 0.25) * np.sin(np.pi * tt(2.6) / 2.6), t, name.lower(), 0.6, -0.2, 0.15)
        elif u == "DOOR_CREAK":
            add(creak(r, 1.2, 26, 60, (300, 720, 1300)), t, name.lower(), 0.85, -0.3, 0.35)
        elif u == "WIND_GUST":
            add(widen(wind(r, 2.2), r), t, name.lower(), 0.8, 0.0, 0.2)
        elif u == "WATER_DRIP":
            for k in range(4):
                add(drip(r), t + k * 0.55, f"{name.lower()}_{k}", 0.5, -0.2, 0.5)
        elif u == "SPIRAL_WHISPER":
            add(whisper(r, 2.6), t, name.lower(), 0.6, 0.4, 0.6)
            add(whisper(r, 2.2), t + 0.4, name.lower() + "_b", 0.5, -0.4, 0.6)
        elif u == "LIGHT_FLICKER":
            add(crackle(r, 0.5), t, name.lower(), 0.6, 0.0, 0.2)
        elif u == "POWER_DOWN":
            add(power_down(r), t - 0.4, name.lower(), 0.8, 0.0, 0.3)
        elif u == "VOICE_BOX":
            n = ns(3.0)
            rum = lp(r.standard_normal(n), 90, 2) * np.sin(np.pi * np.arange(n) / n) * 0.6
            add(rum, t - 0.2, name.lower(), 0.7, 0.0, 0.3)
        elif u.startswith("HEARTBEAT"):
            add(heartbeat(r), t, name.lower(), 0.9, 0.0, 0.1)
            add(heartbeat(r) * 0.7, t + 0.24, name.lower() + "_dub", 0.8, 0.0, 0.1)
        elif u == "LIGHT_ON":
            add(light_on(r), t, name.lower(), 0.9, 0.0, 0.25)
        else:
            add(knock(r), t, name.lower(), 0.4, 0.0, 0.3)

    ir = make_ir(1.4, seed=41, pre=0.012, hf=1.2, density_lp=5000)
    out = dry + convolve_st(wet, ir) * 0.4
    return fades(out, 0.01, 0.2), cues
