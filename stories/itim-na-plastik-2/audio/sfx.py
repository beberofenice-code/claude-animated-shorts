#!/usr/bin/env python3
"""Frame-synced synthesized SFX for "Ang Lalaking May Dalang Itim na Plastik — Bahagi 2".

Beds: night air, sodium-lamp buzz (cut when pole 2 dies), drizzle with tin-roof patter and drips.
Spots: the original marimba ringtone (muffled in the tied bag, open once the knot is undone, cut when
answered) + phone vibration; narrator steps and kneeling scuff; the knot squeaking loose; the bag
falling open; phones clacking; the pick-up, a call-connect blip, breathing through the earpiece;
a whispery double of the narrator's own voice; the man's wet steps and his new bag rustling right
behind; the lamp crackling out.
"""
import os
import wave

import numpy as np
from dsp import SR, TAU, ns, tt, rng, lp, hp, bp, pan, place, fades, smooth_noise, colored, modal, make_ir, convolve_st

FPS = 30
HERE = os.path.dirname(os.path.abspath(__file__))
ANSWER_F = 1000
OPEN_F = 342


def footstep(r, heavy=False, wet=False):
    dur = 0.2
    t = tt(dur)
    f0 = 95.0 if heavy else 130.0
    thud = np.sin(TAU * f0 * np.exp(-t / 0.03) * t) * np.exp(-t / (0.045 if heavy else 0.032)) * (0.75 if heavy else 0.55)
    grit = bp(r.standard_normal(len(t)), 1200, 5200, 2) * np.exp(-t / 0.016) * 0.3
    y = thud + grit
    if wet:
        y = y + bp(r.standard_normal(len(t)), 1800, 7000, 2) * np.exp(-np.clip(t - 0.01, 0, None) / 0.05) * 0.38
    return fades(y, 0.002, 0.04)


def crinkle(r, dur=0.35, density=180.0, level=0.4):
    n = ns(dur)
    t = np.arange(n) / SR
    clicks = (r.random(n) < density / SR).astype(float) * r.uniform(0.3, 1.0, n)
    y = bp(np.convolve(clicks, np.exp(-np.arange(60) / 9.0), mode="same"), 1500, 9000, 2)
    y += bp(r.standard_normal(n), 2500, 8000, 2) * 0.05
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.8
    return fades(y * env * level, 0.003, 0.03)


def squeak(r, f0=1700.0, f1=2600.0, dur=0.12):
    """Taut plastic knot squeak: a short resonant glide."""
    t = tt(dur)
    f = f0 + (f1 - f0) * (t / dur)
    y = np.sin(TAU * np.cumsum(f) / SR) * np.sin(np.pi * t / dur) ** 1.5
    y += bp(r.standard_normal(len(t)), 2000, 6000, 2) * 0.15 * np.sin(np.pi * t / dur)
    return y * 0.35


def phone_clack(r):
    """Glass/plastic phone knocking against another phone."""
    return modal(0.09, [(r.uniform(2300, 3300), 1.0, 0.012), (r.uniform(4800, 6200), 0.5, 0.008), (r.uniform(900, 1300), 0.6, 0.02)], r)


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
    n = ns(dur)
    out = np.zeros((2, n))
    for ch in range(2):
        hiss = bp(colored(n, r, 0.6), 1800, 9000, 2) * 0.09
        hiss *= 0.8 + 0.2 * smooth_noise(n, r, 0.25)
        ticks = (r.random(n) < 90 / SR).astype(float) * r.uniform(0.2, 1.0, n)
        patter = bp(np.convolve(ticks, np.exp(-np.arange(120) / 14.0), mode="same"), 2500, 8000, 2) * 0.35
        out[ch] = hiss + patter
    tin = np.zeros(n)
    for k in np.nonzero(r.random(n) < 14 / SR)[0]:
        tap = modal(0.08, [(r.uniform(2800, 4200), 1.0, 0.03), (r.uniform(5200, 6800), 0.5, 0.02)], r)
        tin[k : k + len(tap)] += tap[: n - k] * r.uniform(0.05, 0.16)
    out += pan(tin, 0.4) * 0.8
    drip = np.zeros(n)
    for k in np.nonzero(r.random(n) < 1.6 / SR)[0]:
        d = tt(0.06)
        blip = np.sin(TAU * (900 + 1400 * np.exp(-d / 0.01)) * d) * np.exp(-d / 0.015)
        drip[k : k + len(blip)] += blip[: n - k] * 0.18
    out += pan(drip, -0.35)
    return out


def vibrate(dur, r):
    """Phone vibration (mirrors ringBuzzAt: 20-frame cycle, 62% on), absolute frame 0 aligned."""
    n = ns(dur)
    t = np.arange(n) / SR
    cyc = ((t * FPS) % 20) / 20
    gate = lp((cyc < 0.62).astype(float), 60, 2)
    motor = np.sign(np.sin(TAU * 172 * t)) * 0.5 + np.sin(TAU * 344 * t) * 0.3
    rattle = bp(r.standard_normal(n), 1800, 6500, 2) * (0.5 + 0.5 * np.sign(np.sin(TAU * 86 * t)))
    y = lp(motor, 900, 2) * 0.55 + rattle * 0.18
    return fades(y * gate, 0.005, 0.03)


def ringtone(dur, r):
    """Same original 2-bar marimba-style phrase as Bahagi 1 (not any phone maker's tune), looped."""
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
            tone = np.sin(TAU * f * d) + 0.35 * np.sin(TAU * 4.0 * f * d) * np.exp(-d / 0.03) + 0.12 * np.sin(TAU * 9.9 * f * d) * np.exp(-d / 0.01)
            tone *= np.exp(-d / 0.16) * (1 - np.exp(-d / 0.002))
            k = ns(t0)
            seg = tone[: max(0, n - k)]
            y[k : k + len(seg)] += seg
        t0 += step
        i += 1
        if i % len(notes) == 0:
            t0 += 0.25
    return y


def breathing(dur, r):
    """Slow close breaths heard through a phone earpiece (band-limited, a little line hiss)."""
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.zeros(n)
    period = 1.9
    k = 0.15
    while k < dur:
        for (off, length, f_lo, f_hi, g) in ((0.0, 0.75, 500, 2800, 0.9), (0.95, 0.85, 350, 2200, 0.7)):
            a = ns(k + off)
            m = ns(length)
            if a + m > n:
                continue
            seg = bp(r.standard_normal(m), f_lo, f_hi, 2) * np.sin(np.pi * np.linspace(0, 1, m)) ** 1.6 * g
            y[a : a + m] += seg
        k += period * r.uniform(0.92, 1.08)
    hiss = hp(r.standard_normal(n), 3000) * 0.02
    y = bp(y + hiss, 300, 3400, 2)
    return fades(y * 0.5, 0.2, 0.3)


def whisper_double(t_a, t_b):
    """A whispery double of the narrator's own voice: band-passed noise carried by the voice's envelope."""
    path = os.path.join(HERE, "..", "voice", "voice.wav")
    with wave.open(path, "rb") as w:
        sr = w.getframerate()
        raw = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768.0
        if w.getnchannels() > 1:
            raw = raw.reshape(-1, w.getnchannels()).mean(axis=1)
    seg = raw[int(t_a * sr) : int(t_b * sr)]
    if sr != SR:
        idx = np.linspace(0, len(seg) - 1, int(len(seg) * SR / sr))
        seg = np.interp(idx, np.arange(len(seg)), seg)
    env = lp(np.abs(seg), 30, 2)
    env /= np.max(env) + 1e-9
    r = rng(99)
    noise = bp(r.standard_normal(len(seg)), 2200, 8500, 2)
    # keep a little of the voice's own top end so the words ghost through
    ghost = hp(seg, 2500) * 3.0
    y = noise * env * 0.5 + ghost
    return fades(y, 0.03, 0.2)


def render_sfx(tl):
    r = rng(2828)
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

    ev = tl.get("events", {})
    die_t = ev.get("LAMP_DIE", 1462) / FPS

    # --- beds
    air = lp(colored(N, r, 1.6), 260, 2) * 0.12 * (0.8 + 0.2 * smooth_noise(N, r, 0.15))
    add(np.stack([air, np.roll(air, 377)]), 0.0, "night_air_city_hum", 0.9, 0.0, 0.1)
    buzz = lamp_buzz(die_t + 0.6, r)
    buzz[ns(die_t) :] *= np.linspace(1, 0, len(buzz) - ns(die_t)) ** 3
    add(buzz, 0.0, "sodium_lamp_buzz", 0.9, 0.25, 0.1)
    dz = fades(drizzle(dur, r), 0.05, 0.6)
    add(dz, 0.0, "drizzle_bed_tin_roof_drips", 1.0, 0.0, 0.2)
    for f in (88, 410, 760, 1150):
        add(crackle(r), f / FPS, f"lamp_flicker_crackle_f{f}", 0.4, 0.3, 0.2)

    # --- the ringtone: muffled in the tied bag, open once untied, cut on the answer
    ans_t = ANSWER_F / FPS
    rt = ringtone(ans_t + 0.05, r)
    muff = lp(rt, 2600, 2) * 0.55
    opn = lp(rt, 7500, 2) * 0.62
    x = np.clip((np.arange(len(rt)) / SR - OPEN_F / FPS) / 0.35, 0, 1)
    ring = muff * (1 - x) + opn * x
    ring[ns(ans_t - 0.03) :] *= np.linspace(1, 0, len(ring) - ns(ans_t - 0.03))
    add(ring, 0.0, "ringtone_bag_then_open_until_answer", 0.85, -0.05, 0.3)
    vb = vibrate(ans_t, r)
    vb *= np.where(np.arange(len(vb)) / SR < OPEN_F / FPS, 1.0, 0.75)
    add(vb, 0.0, "phone_vibrate", 0.75, -0.05, 0.12)

    # --- narrator: steps to the bag, kneels on wet concrete
    for k, f in enumerate((231, 241)):
        add(footstep(r, False, True), f / FPS, "narrator_step", 1.1, 0.08 if k else -0.08, 0.2, cue=(k == 0))
    t0 = ev.get("KNEEL_SCUFF", 246) / FPS
    add(lp(footstep(r, True, True), 3000, 2), t0, "kneel_on_wet_concrete", 0.9, 0.0, 0.2)
    add(bp(r.standard_normal(ns(0.35)), 300, 2500, 2) * np.exp(-tt(0.35) / 0.1) * 0.25, t0 + 0.04, "cloth_scuff", 0.8, 0.0, 0.1)

    # --- untying the knot, the bag falls open, phones clack
    t0 = ev.get("KNOT_UNTIE", 300) / FPS
    for k in range(7):
        tk = t0 + k * 0.19 + r.uniform(-0.03, 0.03)
        add(crinkle(r, 0.22, 260, 0.5), tk, "knot_crinkle", 0.85, 0.0, 0.15, cue=(k == 0))
        if k in (1, 3, 5):
            add(squeak(r, r.uniform(1500, 1900), r.uniform(2400, 3000)), tk + 0.05, "knot_squeak", 0.8, 0.0, 0.15, cue=(k == 1))
    add(crinkle(r, 0.9, 220, 0.6), ev.get("BAG_OPEN", OPEN_F) / FPS, "bag_falls_open", 1.0, 0.0, 0.25)
    tc = ev.get("PHONES_CLATTER", 354) / FPS
    for k in range(9):
        add(phone_clack(r), tc + k * r.uniform(0.04, 0.09), "phones_clack", 0.7 * (1 - k / 12), r.uniform(-0.3, 0.3), 0.2, cue=(k == 0))

    # --- pick up, answer, connect blip, breathing on the line
    tp = ev.get("PICK_UP", ANSWER_F) / FPS
    add(crinkle(r, 0.3, 160, 0.4), tp - 0.25, "reach_into_bag", 0.8, 0.0, 0.15)
    add(phone_clack(r), tp - 0.05, "phone_lifted", 0.6, 0.0, 0.1)
    d = tt(0.18)
    blip = (np.sin(TAU * 880 * d) * (d < 0.08) + np.sin(TAU * 1320 * d) * (d >= 0.09)) * 0.25
    add(bp(blip, 400, 3400, 2), ev.get("CALL_CONNECT", 1004) / FPS, "call_connect_blip", 0.8, 0.1, 0.05)
    tb = ev.get("BREATH_LINE", 1112) / FPS
    br = breathing(1279 / FPS - tb, r)
    add(br, tb, "breathing_through_earpiece", 1.0, 0.25, 0.05)

    # --- his own voice, whispering (ghost double under the narration line)
    tw = ev.get("WHISPER_STING", 1279) / FPS
    add(whisper_double(tw - 0.05, 1347 / FPS), tw - 0.05, "whisper_double_own_voice", 0.8, 0.3, 0.6)

    # --- the man behind: wet heavy steps + new bag rustling close
    for name in ("STEP_BEHIND_1", "STEP_BEHIND_2", "STEP_BEHIND_3"):
        if name in ev:
            add(footstep(r, True, True), ev[name] / FPS, name.lower(), 1.0, 0.35, 0.2)
            add(crinkle(r, 0.3, 200, 0.5), ev[name] / FPS + 0.03, "bag_rustle_behind", 0.8, 0.35, 0.15, cue=False)
    tr = ev.get("RUSTLE_BEHIND", 1376) / FPS
    add(crinkle(r, 1.1, 300, 0.7), tr, "new_bag_rustle_kumaluskos", 1.15, 0.3, 0.2)

    # --- pole 2 crackles out
    for f in (1462, 1463, 1466, 1470, 1474, 1478):
        add(crackle(r, 0.12), f / FPS, f"lamp_dying_crackle_f{f}", 0.9, 0.25, 0.25, cue=(f == 1462))

    ir = make_ir(1.4, seed=81, pre=0.01, hf=1.2, density_lp=6000, early=((0.011, 0.5, -0.8), (0.017, 0.45, 0.8)))
    out = dry + convolve_st(wet, ir) * 0.38
    tail = np.ones(N)
    a, b = ns(1478 / FPS), ns(1499 / FPS)
    tail[a:b] = np.linspace(1.0, 0.0, b - a) ** 1.2
    tail[b:] = 0.0
    return fades(out, 0.01, 0.05) * tail[None, :], cues
