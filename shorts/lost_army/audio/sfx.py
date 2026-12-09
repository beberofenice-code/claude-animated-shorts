#!/usr/bin/env python3
"""Frame-locked SFX for "The Army That Vanished in the Desert" (driven by timeline.json events)."""
import numpy as np
from dsp import SR, TAU, ns, tt, rng, lp, hp, bp, pan, place, fades, smooth_noise, modal, make_ir, convolve_st, colored
from sfx_gen import breeze, column_stomp, whoosh, clink, splash_big, whoa, vox, vowel_track, _track, stroll_step

FPS = 30


def thump(r, f0=110, dur=0.6):
    t = tt(dur)
    body = np.sin(TAU * (f0 * np.exp(-t / 0.06) + 40) * t) * np.exp(-t / 0.17)
    snap = hp(r.standard_normal(len(t)), 1400) * np.exp(-t / 0.02) * 0.3
    return fades(body * 0.9 + snap, 0.002, 0.06)


def chime(r, f0=1046.5, dur=1.2):
    y = modal(dur, [(f0, 1.0, 0.75), (f0 * 1.5, 0.45, 0.6), (f0 * 2.0, 0.28, 0.45)], r)
    return fades(y * 0.44, 0.004, 0.1)


def ding(r):
    y = modal(1.0, [(1568.0, 1.0, 0.6), (3136.0, 0.4, 0.4), (4704.0, 0.2, 0.25)], r)
    return fades(y * 0.5, 0.002, 0.08)


def womp(r):
    """sad descending 'womp' (tuba-ish slide) for 'Unluckily'."""
    dur = 0.75
    t = tt(dur)
    f = 155 * np.exp(-t * 0.9)
    ph = TAU * np.cumsum(f) / SR
    y = (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)) * np.clip(t / 0.03, 0, 1) * np.exp(-t / 0.5)
    return fades(lp(y, 1800) * 0.55, 0.005, 0.08)


def crunch(r, dur=0.22):
    t = tt(dur)
    n = len(t)
    clicks = np.zeros(n)
    for _ in range(24):
        i = r.integers(0, n - 200)
        clicks[i : i + 120] += r.standard_normal(120) * np.exp(-np.arange(120) / 25) * r.uniform(0.3, 1)
    return fades(bp(clicks, 1200, 7000, 2) * 0.6, 0.002, 0.03)


def roar(r, dur):
    """sandstorm roar: low rumble + hissing grit, swelling."""
    n = ns(dur)
    t = np.arange(n) / SR
    env = np.clip(t / (dur * 0.35), 0, 1) ** 1.5 * np.clip((dur - t) / 0.4, 0, 1)
    out = np.zeros((2, n))
    for ch in range(2):
        low = lp(colored(n, r, 1.2), 260, 2) * 1.4
        grit = bp(colored(n, r, 0.3), 1800, 7000, 2) * (0.6 + 0.4 * smooth_noise(n, r, 3.0)) * 0.5
        out[ch] = (low + grit) * env
    return out


def honk(r):
    """two-tone car horn (traffic punchline)."""
    dur = 0.42
    t = tt(dur)
    y = np.zeros(len(t))
    for f in (392.0, 494.0):
        ph = TAU * f * t
        y += np.sign(np.sin(ph)) * 0.25 + np.sin(ph) * 0.2
    env = np.clip(t / 0.01, 0, 1) * np.clip((dur - t) / 0.03, 0, 1)
    return fades(lp(y * env, 3000) * 0.45, 0.003, 0.03)


def beeps(r, n=3, gap=0.16, f=1400.0):
    out = np.zeros(ns(gap * n + 0.1))
    for k in range(n):
        tb = tt(0.07)
        b = np.sin(TAU * (f + k * 120) * tb) * np.clip((0.07 - tb) / 0.01, 0, 1)
        i = ns(k * gap)
        out[i : i + len(b)] += b * 0.35
    return fades(out, 0.002, 0.02)


def boing(r):
    dur = 0.5
    t = tt(dur)
    f = 220 + 160 * np.sin(TAU * 7 * t) * np.exp(-t / 0.18)
    y = np.sin(TAU * np.cumsum(f) / SR) * np.exp(-t / 0.25)
    return fades(y * 0.4, 0.003, 0.05)


def poof(r):
    return whoosh(0.35, r, peak=0.05, f_lo=300, f_hi=1400, width=0.9, tail=0.12, air=0.05) * 0.8


def crackle(r, dur=1.6):
    n = ns(dur)
    y = np.zeros(n)
    for _ in range(int(dur * 22)):
        i = r.integers(0, n - 300)
        y[i : i + 240] += hp(r.standard_normal(240), 2000) * np.exp(-np.arange(240) / 30) * r.uniform(0.2, 1)
    y += lp(colored(n, r, 1.0), 400) * 0.25
    return fades(y * 0.4, 0.05, 0.2)


def choir(r, dur=1.6):
    """'aah' choir chord on 'son of a god'."""
    n = ns(dur)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for base in (146.8, 220.0, 293.7, 370.0):
        f0 = base * (1 + 0.004 * np.sin(TAU * 5.2 * t + base))
        forms = vowel_track(n, [(0, "a"), (dur, "a")])
        amp = np.clip(t / 0.25, 0, 1) * np.clip((dur - t) / 0.4, 0, 1)
        out += vox(f0, forms, amp, r, 1.0, tilt=1.1, breath=0.1)
    return fades(out * 0.3, 0.01, 0.1)


def render_sfx(tl):
    r = rng(911)
    dur = float(tl["duration_s"])
    ev = tl.get("events", {})
    shots = tl.get("shots", [])
    N = ns(dur)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))
    cues = []

    def add(sig, t_s, label, gain=1.0, p=0.0, rev=0.22):
        if t_s < 0 or t_s >= dur - 0.02:
            return
        st_sig = pan(sig, p) if sig.ndim == 1 else sig
        place(dry, st_sig, t_s, gain)
        if rev > 0:
            place(wet, st_sig, t_s, gain * rev)
        cues.append((t_s, label, gain, p))

    f = lambda name: ev.get(name, -999) / FPS

    # desert wind beds (ancient scenes), quieter for the modern dig, warm air for the palace
    add(breeze(24.0, r, level=0.5, gust=0.25, bright=800), 0.0, "desert_wind_bed", 0.35, 0.0, 0.1)
    add(breeze(26.0, r, level=0.35, gust=0.2, bright=1000), 24.0, "modern_wind_bed", 0.28, 0.0, 0.1)

    # marching column: boots on the stride beat during the march shots
    for a, b in ((0.1, 129 / FPS), (337 / FPS, 392 / FPS)):
        t = a
        k = 0
        while t < b - 0.1:
            cs, pre = column_stomp(r, intensity=0.8, foot=k % 2, boots=20, boom_gain=0.3)
            add(cs, max(0.0, t - pre), "march_stomp", 0.32, -0.1 if k % 2 else 0.1, 0.12)
            t += 0.5
            k += 1

    # cut whooshes (soft) on hard cuts without a bigger cue
    big = {int(v) for v in ev.values()}
    for idx, s in enumerate(shots[1:], start=1):
        if any(abs(s["a"] - b) <= 3 for b in big):
            continue
        add(whoosh(0.36, r, peak=0.22, f_lo=400, f_hi=2600, width=0.8, tail=0.1, air=0.1), s["a"] / FPS - 0.2, f"cut_{s['id']}", 0.22, -0.15 if idx % 2 else 0.15, 0.15)

    add(whoosh(0.5, r, peak=0.3, f_lo=300, f_hi=3200), f("FLASH_WHOOSH") - 0.3, "flash_whoosh", 0.5, 0.0, 0.2)
    add(whoosh(0.5, r, peak=0.3, f_lo=300, f_hi=3200), f("FLASH_WHOOSH_2") - 0.3, "flash_whoosh_2", 0.5, 0.0, 0.2)
    add(clink(r, f0=2300, dur=0.4, bright=1.2), f("CROWN_CLINK"), "crown_clink", 0.4, -0.1, 0.3)
    add(thump(r, 120), f("ORDER_BURN_IMPACT"), "order_burn_impact", 0.7, 0.0, 0.25)
    add(crackle(r, 1.4), f("ORDER_BURN_IMPACT") + 0.05, "torch_crackle_camp", 0.32, 0.25, 0.15)
    add(chime(r, 880.0), f("TEMPLE_CHIME"), "temple_chime", 0.45, 0.0, 0.4)
    add(splash_big(r)[: ns(0.6)], f("WATER_SPLASH"), "water_splash", 0.25, 0.2, 0.2)
    add(crunch(r), f("BREAD_CRUNCH"), "bread_crunch", 0.55, -0.1, 0.1)
    add(crunch(r), f("BREAD_CRUNCH") + 0.3, "bread_crunch_2", 0.45, 0.15, 0.1)
    add(whoosh(1.9, r, peak=1.5, f_lo=200, f_hi=1500, width=1.0, tail=0.6, air=0.2), f("WIND_RISE"), "wind_rise", 0.55, -0.2, 0.2)
    add(roar(r, 588 / FPS - f("SANDSTORM_ROAR") + 0.1), f("SANDSTORM_ROAR") - 0.4, "sandstorm_roar", 0.6, 0.0, 0.15)
    add(thump(r, 80, 0.9), f("BURY_IMPACT"), "bury_impact", 0.85, 0.0, 0.3)
    add(ding(r), f("LUCKILY_DING"), "luckily_ding", 0.45, 0.0, 0.35)
    add(womp(r), f("UNLUCKILY_THUD"), "unluckily_womp", 0.6, 0.0, 0.25)
    add(stroll_step(r, scuff=0.9), f("BRUSH_SCRAPE"), "brush_scrape", 0.45, 0.1, 0.1)
    add(stroll_step(r, scuff=0.9), f("BRUSH_SCRAPE") + 0.35, "brush_scrape_2", 0.4, 0.1, 0.1)
    add(chime(r, 1174.7), f("REVEAL_CHIME"), "reveal_chime", 0.45, 0.0, 0.4)
    add(crackle(r, 2.3), f("TORCH_CRACKLE"), "torch_crackle", 0.4, -0.2, 0.15)
    add(thump(r, 100), f("AMBUSH_HIT"), "ambush_hit", 0.8, 0.0, 0.25)
    add(whoa(r), f("AMBUSH_HIT") + 0.05, "ambush_whoa", 0.35, -0.3, 0.2)
    add(poof(r), f("CLOUD_POOF"), "cloud_poof", 0.4, -0.2, 0.2)
    add(honk(r), f("CAR_HORN_TRAFFIC"), "traffic_honk", 0.5, 0.25, 0.2)
    add(beeps(r), f("DETECTOR_BEEP"), "detector_beep", 0.35, -0.2, 0.15)
    add(beeps(r, 4, 0.12, 1700), f("DETECTOR_BEEP") + 1.0, "detector_beep_2", 0.3, -0.2, 0.15)
    add(clink(r, f0=900, dur=0.2, bright=0.6), f("BONE_CLINK"), "bone_clink", 0.45, 0.0, 0.15)
    add(boing(r), f("SHRUG_BOING"), "shrug_boing", 0.35, 0.1, 0.2)
    add(chime(r, 987.8, 1.4), f("ORACLE_CHIME"), "oracle_chime", 0.45, 0.0, 0.45)
    add(choir(r, 1.6), f("CHOIR_GOD") - 0.15, "choir_god", 0.5, 0.0, 0.5)
    add(thump(r, 90, 0.9), f("CROWN_IMPACT"), "crown_impact", 0.8, 0.0, 0.3)
    add(clink(r, f0=2600, dur=0.5, bright=1.3), f("CROWN_IMPACT") + 0.02, "crown_ring", 0.4, 0.0, 0.35)

    ir = make_ir(0.9, seed=31, pre=0.012, hf=1.0, density_lp=5000)
    out = dry + convolve_st(wet, ir) * 0.3
    return fades(out, 0.01, 0.12), cues
