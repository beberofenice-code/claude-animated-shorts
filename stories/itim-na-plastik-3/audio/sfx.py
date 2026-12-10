#!/usr/bin/env python3
"""Frame-synced synthesized SFX for "Ang Lalaking May Dalang Itim na Plastik — Bahagi 3" (finale).

Tonight: drizzle, the man's slow breathing at the narrator's nape, his own voice whispering again
(ghost double), the count, the run (fast wet steps, panting, splashes), rain on the tin roof at home,
the door creaking open, indoor steps, the bag crinkling on the table, the phone buzzing in his pocket,
the message typing in. The next night: dry alley, crickets, CCTV click, his heavy steps with the bag,
the next walker's steps slowing, a far dog, the lamps.
"""
import os
import wave

import numpy as np
from sfx_gen import crickets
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



def creak(r, dur=0.9):
    """Old wooden door hinge creak: slow stick-slip pulses through a resonant band."""
    n = ns(dur)
    t = np.arange(n) / SR
    rate = 38 + 30 * np.sin(np.pi * t / dur) + 8 * smooth_noise(n, r, 2.0)
    ph = np.cumsum(rate) / SR
    pulses = (np.sin(TAU * ph) > 0.92).astype(float)
    y = bp(np.convolve(pulses, np.exp(-np.arange(200) / 30.0), mode="same"), 500, 2600, 2)
    y += bp(r.standard_normal(n), 800, 1600, 2) * 0.05
    return fades(y * np.sin(np.pi * t / dur) ** 0.6 * 0.5, 0.02, 0.1)


def dog_bark(r, f0=520.0):
    dur = 0.26
    t = tt(dur)
    pitch = f0 * (1.0 - 0.35 * t / dur)
    src = np.sign(np.sin(TAU * np.cumsum(pitch) / SR)) * 0.5 + r.standard_normal(len(t)) * 0.25
    y = bp(src, 500, 1600, 2) + 0.6 * bp(src, 1800, 2800, 2)
    env = np.exp(-t / 0.09) * (1 - np.exp(-t / 0.008))
    return lp(y * env, 1800, 2) * 0.6


def pant(r, dur):
    """Running breath: fast ragged in/out puffs."""
    n = ns(dur)
    y = np.zeros(n)
    k = 0.0
    while k < dur - 0.2:
        m = ns(0.16)
        a = ns(k)
        if a + m <= n:
            y[a : a + m] += bp(r.standard_normal(m), 600, 3000, 2) * np.sin(np.pi * np.linspace(0, 1, m)) ** 1.2
        k += r.uniform(0.24, 0.3)
    return y * 0.35


def tick(r):
    d = tt(0.03)
    return hp(r.standard_normal(len(d)), 3000) * np.exp(-d / 0.004) * 0.3


def render_sfx(tl):
    r = rng(3939)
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

    F = lambda f: f / FPS
    home_a, home_b = F(618), F(1104)

    # --- beds
    air = lp(colored(N, r, 1.6), 260, 2) * 0.12 * (0.8 + 0.2 * smooth_noise(N, r, 0.15))
    add(np.stack([air, np.roll(air, 377)]), 0.0, "night_air_city_hum", 0.9, 0.0, 0.1)
    dz = drizzle(home_b, r)
    env = np.ones(dz.shape[1])
    a, b = ns(home_a), ns(home_b)
    env[ns(home_a - 0.1) : a] = np.linspace(1, 0.35, a - ns(home_a - 0.1))
    env[a:b] = 0.35
    env[ns(home_b - 0.3) :] *= np.linspace(1, 0, len(env) - ns(home_b - 0.3))
    dz_out = dz * env[None, :]
    add(dz_out, 0.0, "drizzle_alley_then_on_the_roof", 1.0, 0.0, 0.2)
    # muffled roof rain inside (low-passed tin patter)
    roof = lp(drizzle(home_b - home_a, r), 1400, 2) * 1.6
    add(fades(roof, 0.1, 0.3), home_a, "rain_on_tin_roof_inside", 0.9, 0.0, 0.15)
    # lamp buzz: alley only (pole 1 far, then the next night's lamps)
    lb = lamp_buzz(dur, r)
    lb[ns(home_a) : ns(home_b)] = 0
    lb[: ns(home_a)] *= 0.4
    add(lb, 0.0, "sodium_lamp_buzz", 0.8, 0.25, 0.1)
    cr = fades(crickets(dur - home_b, r, voices=3), 0.8, 0.6) * 0.06
    add(np.stack([cr, np.roll(cr, 1201)]), home_b, "crickets_next_night", 0.8, 0.0, 0.3)

    # --- the man breathing at the nape, the whisper again
    br = breathing(F(245) - F(150), r)
    add(lp(br, 1800, 2), F(150), "breath_on_nape", 1.3, 0.2, 0.15)
    add(whisper_double(F(325), F(405)), F(325), "whisper_double_own_voice", 0.8, 0.3, 0.6)

    # --- the run: fast wet steps, splashes, panting
    f = 472.0
    k = 0
    while f < 612:
        g = 1.2 if f < 535 else 0.9
        add(footstep(r, False, True), F(f), "run_step", g, 0.12 if k % 2 else -0.12, 0.2, cue=(k == 0))
        f += 8.5
        k += 1
    add(pant(r, F(618) - F(468)), F(468), "panting", 0.9, 0.0, 0.1)
    # --- home: door creak, steps inside, bag crinkle
    add(creak(r, 0.95), F(628), "door_creak_open", 1.0, 0.25, 0.3)
    for k, f in enumerate((656, 668, 680, 706, 722, 738)):
        add(lp(footstep(r, False, False), 5000, 2), F(f), "room_step", 0.8, 0.1, 0.3, cue=(k == 0))
    add(crinkle(r, 0.5, 140, 0.35), F(764), "bag_table_crinkle", 0.7, -0.1, 0.25)
    # --- phone buzzing in his pocket (muffled), then in his hand
    vb = vibrate(F(1000) - F(900), r)
    t = np.arange(vb.shape[0]) / SR
    vb = np.where(t < F(918) - F(900), lp(vb, 500, 2) * 1.4, vb)
    add(vb, F(900), "phone_buzz_pocket_then_hand", 0.8, 0.05, 0.1)
    # message: soft pop when the bubble appears, key ticks as it types
    d = tt(0.12)
    pop = np.sin(TAU * (600 + 500 * d / 0.12) * d) * np.exp(-d / 0.04) * 0.3
    add(pop, F(1050), "message_bubble_pop", 0.8, 0.0, 0.1)
    for k in range(29):
        add(tick(r), F(1050 + k * 42 / 29), "message_typing_tick", 0.5, 0.0, 0.0, cue=(k == 0))

    # --- the next night
    dd = tt(0.05)
    click = hp(r.standard_normal(len(dd)), 2500) * np.exp(-dd / 0.004) + np.sin(TAU * 1900 * dd) * np.exp(-dd / 0.01) * 0.3
    add(click, F(1104), "cctv_click", 0.6, 0.0, 0.05)
    # his steps (heavy now) + the bag rustle, through 1104-1282
    for (a0, b0, dist, g, p) in ((1104, 1170, 2.2, 0.35, 0.0), (1170, 1236, 1.8, 0.85, 0.0), (1236, 1282, 1.6, 0.9, 0.0), (1420, 1450, 0.45, 0.7, 0.0)):
        steps = max(1, int(round(dist / 0.65)))
        gap = (b0 - a0) / steps
        for k in range(steps):
            ff = a0 + gap * (k + 0.5)
            add(footstep(r, True, False), F(ff), "my_heavy_step", 1.5 * g, p + (0.08 if k % 2 else -0.08), 0.2, cue=(k == 0))
            add(crinkle(r, 0.3, 200, 0.5), F(ff) + 0.03, "bag_rustle_kuskos", 1.3 * g, p, 0.15, cue=False)
    # the walker: steps that slow down and stop
    f = 1284.0
    gap = 17.0
    k = 0
    while f < 1390:
        g = 0.55 if f < 1355 else 0.9
        add(footstep(r, False, False), F(f), "walker_step", g, 0.1 if k % 2 else -0.1, 0.3, cue=(k == 0))
        if f > 1350:
            gap *= 1.22
        f += gap
        k += 1
    for t0, f0, g in ((F(1140), 560, 0.45), (F(1152), 540, 0.38)):
        add(lp(dog_bark(r, f0), 1300, 2), t0, "far_dog_bark", g, -0.6, 0.9)
    for f in (1180, 1300, 1460):
        add(crackle(r), F(f), f"lamp_flicker_crackle_f{f}", 0.4, 0.3, 0.2)

    ir = make_ir(1.4, seed=91, pre=0.01, hf=1.2, density_lp=6000, early=((0.011, 0.5, -0.8), (0.017, 0.45, 0.8)))
    out = dry + convolve_st(wet, ir) * 0.38
    tail = np.ones(N)
    a, b = ns(F(1478)), ns(F(1499))
    tail[a:b] = np.linspace(1.0, 0.0, b - a) ** 1.2
    tail[b:] = 0.0
    # dip into the next night
    a, b = ns(F(1096)), ns(F(1106))
    tail[a:b] *= np.linspace(1.0, 0.2, b - a)
    return fades(out, 0.01, 0.05) * tail[None, :], cues
