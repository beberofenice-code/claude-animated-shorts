#!/usr/bin/env python3
"""Frame-synced synthesized SFX for "Ang Lalaking May Dalang Itim na Plastik — Bahagi 1".

Beds: night air + distant city hum, crickets (dry nights), sodium-lamp buzz with flicker crackles,
drizzle (from "Ngayong gabi") with tin-roof patter and eave drips.
Spots: narrator footsteps, the man's heavier steps with plastic-bag rustle ("kuskos, kaluskos"),
heavy round thuds of the bag, CCTV relay clicks, far dog barks, the bag set down on wet concrete,
fast steps receding into the dark, phone vibration buzzing the plastic against the concrete, and an
original marimba-style ringtone muffled inside the bag.
"""
import numpy as np
from dsp import SR, TAU, ns, tt, rng, lp, hp, bp, pan, place, fades, smooth_noise, colored, modal, make_ir, convolve_st
from sfx_gen import crickets

FPS = 30

# (shot a, shot b, move a, move b, metres walked, gain, wet, pan) — mirrors STAGE in src/videos/itim/story.ts
N_WALKS = [
    (0, 50, 0, 50, 1.6, 0.8, False, 0.0),
    (50, 108, 50, 108, 1.8, 0.35, False, 0.0),
    (108, 162, 108, 162, 1.8, 0.75, False, 0.2),
    (345, 436, 345, 436, 2.0, 0.6, False, 0.1),
    (436, 506, 436, 506, 2.2, 0.35, False, 0.0),
    (506, 566, 506, 566, 1.4, 0.18, False, 0.0),
    (888, 986, 888, 986, 1.4, 0.65, True, 0.1),
    (986, 1043, 986, 1014, 0.45, 0.75, True, 0.0),
    (1268, 1334, 1268, 1334, 1.3, 0.7, True, 0.2),
]
M_WALKS = [
    (162, 212, 162, 212, 0.7, 0.3, False, -0.1),
    (212, 280, 212, 280, 1.8, 0.85, False, 0.0),
    (280, 345, 280, 345, 1.6, 0.9, False, 0.0),
    (345, 436, 345, 436, 2.2, 0.22, False, -0.1),
    (436, 506, 436, 506, 1.7, 0.18, False, -0.1),
    (506, 566, 506, 566, 1.4, 0.45, False, -0.2),
    (750, 832, 750, 832, 1.8, 0.9, False, 0.0),
    (832, 888, 832, 888, 1.5, 0.85, False, 0.0),
    (888, 986, 888, 986, 1.2, 0.22, True, -0.1),
    (1043, 1132, 1043, 1062, 0.65, 0.6, True, -0.15),
]


def footstep(r, heavy=False, wet=False):
    dur = 0.2
    t = tt(dur)
    f0 = 95.0 if heavy else 130.0
    thud = np.sin(TAU * f0 * np.exp(-t / 0.03) * t) * np.exp(-t / (0.045 if heavy else 0.032)) * (0.75 if heavy else 0.55)
    grit = bp(r.standard_normal(len(t)), 1200, 5200, 2) * np.exp(-t / 0.016) * 0.3
    y = thud + grit
    if wet:
        sp = bp(r.standard_normal(len(t)), 1800, 7000, 2) * np.exp(-np.clip(t - 0.01, 0, None) / 0.05) * 0.38
        y = y + sp
    return fades(y, 0.002, 0.04)


def crinkle(r, dur=0.35, density=180.0, level=0.4):
    """Plastic bag rustle: dense random micro-clicks through a bright band, bursty envelope."""
    n = ns(dur)
    t = np.arange(n) / SR
    clicks = (r.random(n) < density / SR).astype(float) * r.uniform(0.3, 1.0, n)
    y = bp(np.convolve(clicks, np.exp(-np.arange(60) / 9.0), mode="same"), 1500, 9000, 2)
    y += bp(r.standard_normal(n), 2500, 8000, 2) * 0.05
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.8
    return fades(y * env * level, 0.003, 0.03)


def bag_thud(r, big=1.0):
    """Heavy round object knocking inside a plastic bag (dull, low, no clink)."""
    dur = 0.45
    t = tt(dur)
    body = np.sin(TAU * (70 * np.exp(-t / 0.05) + 48) * t) * np.exp(-t / 0.12)
    y = lp(body, 400, 2) * 0.9 * big + crinkle(r, dur, 260, 0.25)[: len(t)]
    return fades(y, 0.002, 0.06)


def dog_bark(r, f0=520.0):
    dur = 0.26
    t = tt(dur)
    pitch = f0 * (1.0 - 0.35 * t / dur)
    src = np.sign(np.sin(TAU * np.cumsum(pitch) / SR)) * 0.5 + r.standard_normal(len(t)) * 0.25
    y = bp(src, 500, 1600, 2) + 0.6 * bp(src, 1800, 2800, 2)
    env = np.exp(-t / 0.09) * (1 - np.exp(-t / 0.008))
    return lp(y * env, 1800, 2) * 0.6


def lamp_buzz(dur, r):
    n = ns(dur)
    t = np.arange(n) / SR
    hum = sum(np.sin(TAU * 120 * k * t) / k for k in range(1, 7))
    hum = bp(hum, 100, 2400, 2) * (0.6 + 0.4 * smooth_noise(n, r, 0.3))
    return hum * 0.05


def crackle(r, dur=0.18):
    n = ns(dur)
    z = (r.random(n) < 0.02).astype(float) * r.standard_normal(n)
    return hp(z, 1500) * 0.6


def drizzle(dur, r):
    """Fine rain bed + tin-roof patter + slow eave drips (stereo)."""
    n = ns(dur)
    out = np.zeros((2, n))
    for ch in range(2):
        hiss = bp(colored(n, r, 0.6), 1800, 9000, 2) * 0.09
        hiss *= 0.8 + 0.2 * smooth_noise(n, r, 0.25)
        ticks = (r.random(n) < 90 / SR).astype(float) * r.uniform(0.2, 1.0, n)
        patter = bp(np.convolve(ticks, np.exp(-np.arange(120) / 14.0), mode="same"), 2500, 8000, 2) * 0.35
        out[ch] = hiss + patter
    # tin roof (metallic) taps
    tin = np.zeros(n)
    for k in np.nonzero(r.random(n) < 14 / SR)[0]:
        tap = modal(0.08, [(r.uniform(2800, 4200), 1.0, 0.03), (r.uniform(5200, 6800), 0.5, 0.02)], r)
        tin[k : k + len(tap)] += tap[: n - k] * r.uniform(0.05, 0.16)
    out += pan(tin, 0.4) * 0.8
    # eave drips
    drip = np.zeros(n)
    for k in np.nonzero(r.random(n) < 1.6 / SR)[0]:
        d = tt(0.06)
        blip = np.sin(TAU * (900 + 1400 * np.exp(-d / 0.01)) * d) * np.exp(-d / 0.015)
        drip[k : k + len(blip)] += blip[: n - k] * 0.18
    out += pan(drip, -0.35)
    return out


def vibrate(dur, frame0, r):
    """Phone vibration pattern (mirrors bagBuzzAt: 20-frame cycle, 62% on) rattling plastic on concrete."""
    n = ns(dur)
    t = np.arange(n) / SR
    cyc = ((t * FPS) % 20) / 20
    gate = lp((cyc < 0.62).astype(float), 60, 2)
    motor = np.sign(np.sin(TAU * 172 * t)) * 0.5 + np.sin(TAU * 344 * t) * 0.3
    rattle = bp(r.standard_normal(n), 1800, 6500, 2) * (0.5 + 0.5 * np.sign(np.sin(TAU * 86 * t)))
    y = lp(motor, 900, 2) * 0.55 + rattle * 0.18
    return fades(y * gate, 0.005, 0.05)


def ringtone(dur, r):
    """Original 2-bar marimba-style phrase (not any phone maker's tune), looped, muffled by the bag."""
    notes = [76, 83, 81, 83, 88, None, 86, 83, 79, 81, 83, None, 76, 79, 83, 86]
    step = 0.125
    n = ns(dur)
    y = np.zeros(n)
    t0 = 0.0
    i = 0
    while t0 < dur:
        m = notes[i % len(notes)]
        if m is not None:
            f = 440.0 * 2 ** ((m - 69) / 12)
            d = tt(0.42)
            tone = (np.sin(TAU * f * d) + 0.35 * np.sin(TAU * 4.0 * f * d) * np.exp(-d / 0.03) + 0.12 * np.sin(TAU * 9.9 * f * d) * np.exp(-d / 0.01))
            tone *= np.exp(-d / 0.16) * (1 - np.exp(-d / 0.002))
            k = ns(t0)
            seg = tone[: max(0, n - k)]
            y[k : k + len(seg)] += seg
        t0 += step
        i += 1
        if i % len(notes) == 0:
            t0 += 0.25
    # muffled through thick plastic + a bit of the plastic's own buzz
    y = lp(y, 2600, 2) * 0.55
    return fades(y, 0.01, 0.05)


def render_sfx(tl):
    r = rng(1909)
    dur = float(tl["duration_s"])
    N = ns(dur)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))
    cues = []

    def add(sig, t_s, label, gain=1.0, p=0.0, rev=0.25, cue=True):
        if t_s < 0 or t_s >= dur - 0.02:
            return
        s = pan(sig, p) if np.ndim(sig) == 1 else sig
        place(dry, s, t_s, gain)
        if rev > 0:
            place(wet, s, t_s, gain * rev)
        if cue:
            cues.append((t_s, label, gain, p))

    rain_t = 888 / FPS
    # --- beds
    n_air = ns(dur)
    air = lp(colored(n_air, r, 1.6), 260, 2) * 0.12 * (0.8 + 0.2 * smooth_noise(n_air, r, 0.15))
    add(np.stack([air, np.roll(air, 377)]), 0.0, "night_air_city_hum", 0.9, 0.0, 0.1)
    cr = crickets(rain_t + 0.5, r, voices=3)
    cr = fades(cr, 0.8, 0.8) * 0.06
    add(np.stack([cr, np.roll(cr, 1201)]), 0.0, "crickets_dry_nights", 0.8, 0.0, 0.3)
    add(lamp_buzz(dur, r), 0.0, "sodium_lamp_buzz", 0.9, 0.25, 0.1)
    for f in (62, 140, 301, 477, 702, 905, 1110, 1203):
        add(crackle(r), f / FPS, f"lamp_flicker_crackle_f{f}", 0.5, 0.3, 0.2)
    dz = drizzle(dur - rain_t + 0.4, r)
    dz = fades(dz, 0.6, 0.3)
    add(dz, rain_t - 0.3, "drizzle_bed_tin_roof_drips", 1.0, 0.0, 0.2)

    # --- far dog barks
    for t0, f0, g in ((3.6, 560, 0.5), (3.95, 540, 0.42), (11.2, 470, 0.35), (21.8, 600, 0.3)):
        add(lp(dog_bark(r, f0), 1300, 2), t0, "far_dog_bark", g, -0.6, 0.9)

    # --- footsteps
    def walk(table, heavy, bag):
        for a, b, ma, mb, dist, g, wetf, p in table:
            steps = max(1, int(round(dist / 0.65)))
            gap = (mb - ma) / steps
            for k in range(steps):
                f = ma + gap * (k + 0.5)
                if f >= b:
                    continue
                gg = 1.6 * g * (0.9 + 0.2 * r.random())
                add(footstep(r, heavy, wetf), f / FPS, "man_step" if heavy else "narrator_step", gg, p + (0.08 if k % 2 else -0.08), 0.2, cue=(k == 0))
                if bag and f < 1180:
                    add(crinkle(r, 0.3, 200, 0.5), f / FPS + 0.03, "bag_rustle_kuskos", gg * 0.9, p, 0.15, cue=(k == 0))
    walk(N_WALKS, False, False)
    walk(M_WALKS, True, True)

    ev = tl.get("events", {})
    # --- story spots
    for name in ("BAG_THUD_HEAVY", "BAG_THUMP_1", "BAG_THUMP_2"):
        if name in ev:
            add(bag_thud(r, 1.2 if "HEAVY" in name else 0.9), ev[name] / FPS - 0.02, name.lower(), 0.95, 0.0, 0.2)
    for name in ("CCTV_CLICK_1", "CCTV_CLICK_2"):
        if name in ev:
            d = tt(0.05)
            click = hp(r.standard_normal(len(d)), 2500) * np.exp(-d / 0.004) + np.sin(TAU * 1900 * d) * np.exp(-d / 0.01) * 0.3
            add(click, ev[name] / FPS, name.lower(), 0.6, 0.0, 0.05)
    if "STEPS_STOP" in ev:
        add(crinkle(r, 0.25, 150, 0.4), ev["STEPS_STOP"] / FPS + 0.3, "steps_stop_bag_settles", 0.7, -0.1, 0.2)
    if "BAG_SET_DOWN" in ev:
        t0 = ev["BAG_SET_DOWN"] / FPS
        add(crinkle(r, 0.9, 140, 0.45), t0 - 0.8, "bag_lowered_rustle", 0.8, 0.0, 0.2)
        add(bag_thud(r, 1.3), t0, "bag_set_down_wet_concrete", 1.0, 0.0, 0.25)
        d = tt(0.25)
        splash = bp(r.standard_normal(len(d)), 1500, 6000, 2) * np.exp(-d / 0.05) * 0.35
        add(splash, t0 + 0.01, "bag_splash", 0.8, 0.0, 0.2)
    if "FAST_STEPS_AWAY" in ev:
        f0 = ev["FAST_STEPS_AWAY"]
        k = 0
        f = f0
        while f < 1262:
            prog = (f - f0) / (1262 - f0)
            g = 0.9 * (1 - prog) ** 1.5 + 0.05
            s = lp(footstep(r, True, True), 6000 - 4500 * prog, 2)
            add(s, f / FPS, "fast_steps_away", g, -0.1, 0.35 + 0.4 * prog, cue=(k == 0))
            f += 11
            k += 1
    if "PHONE_VIBRATE" in ev:
        t0 = ev["PHONE_VIBRATE"] / FPS - 2 / FPS
        add(vibrate(dur - t0, 1350, r), t0, "phone_vibrate_in_bag", 0.85, -0.05, 0.12)
    if "RINGTONE_START" in ev:
        t0 = ev["RINGTONE_START"] / FPS
        add(ringtone(dur - t0, r), t0, "ringtone_muffled_in_bag", 0.95, -0.05, 0.3)

    ir = make_ir(1.4, seed=77, pre=0.01, hf=1.2, density_lp=6000, early=((0.011, 0.5, -0.8), (0.017, 0.45, 0.8)))
    out = dry + convolve_st(wet, ir) * 0.38
    return fades(out, 0.01, 0.1), cues
