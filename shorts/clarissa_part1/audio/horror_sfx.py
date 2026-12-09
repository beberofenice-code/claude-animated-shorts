#!/usr/bin/env python3
"""Frame-synced horror SFX & ambience beds for "Clarissa at Waken — Part 1" (own numpy synthesis).

Beds per act: night crickets + breeze (hook) -> birds + cold river water (flashback) -> silent-house room tone
(bedroom) -> fridge hum + stairwell draught (kitchen) -> dripping basement rumble (basement) -> black.
Story cues come from timeline.json["events"] (see src/shorts/clarissaPart1/story.ts SFX_EVENTS).
"""
import numpy as np
from dsp import SR, TAU, ns, tt, rng, lp, hp, bp, pan, place, fades, smooth_noise, modal, make_ir, convolve_st, colored
import sfx_gen as G


def ramp_env(n, fin, fout):
    e = np.ones(n)
    a, b = ns(fin), ns(fout)
    if a:
        e[:a] = np.linspace(0, 1, a)
    if b:
        e[-b:] *= np.linspace(1, 0, b)
    return e


def bed(sig, dur, fin=0.4, fout=0.4):
    n = ns(dur)
    s = sig[..., :n]
    return s * ramp_env(s.shape[-1], fin, fout)


def muffled_scream(r):
    """A woman's stifled scream heard through floorboards: formant voice, high f0, heavily low-passed."""
    d = 1.25
    n = ns(d)
    t = np.arange(n) / SR
    f0 = 560 * G._track(n, [(0, 0.85), (0.12, 1.15), (0.6, 1.2), (1.0, 1.05), (d, 0.8)], t)
    f0 *= 1 + 0.03 * np.sin(TAU * 6.5 * t)
    forms = G.vowel_track(n, [(0, "ae"), (0.3, "a"), (0.9, "A"), (d, "U")])
    amp = np.clip(t / 0.06, 0, 1) * np.clip((d - t) / 0.35, 0, 1)
    v = G.vox(f0, forms, amp, r, 1.18, tilt=0.9, breath=0.3)
    v = lp(v, 850, 4) * 1.6 + lp(v, 300, 2) * 0.5
    return fades(v, 0.01, 0.2)


def scrape(r, dur=0.8):
    """heavy object dragged across concrete below (stick-slip grind through a floor)"""
    n = ns(dur)
    env = G._track(n, [(0, 0), (0.08, 1.0), (dur * 0.7, 0.8), (dur, 0)], np.arange(n) / SR)
    x = G.stick_slip(dur, np.linspace(70, 45, 64), r, 0.35, env)
    grind = G.resbank(x, [(120, 4, 1.0), (260, 5, 0.8), (520, 6, 0.5), (900, 7, 0.3)])
    grit = bp(r.standard_normal(n), 300, 2200, 2) * env * 0.5
    return fades(lp(grind * 0.8 + grit, 1600, 2), 0.01, 0.06)


def knock(r):
    d = 0.6
    t = tt(d)
    body = modal(d, [(95, 1.0, 0.09), (170, 0.6, 0.06), (310, 0.3, 0.04)], r)
    hit = lp(r.standard_normal(len(t)), 900) * np.exp(-t / 0.01) * 0.8
    return fades(body + hit, 0.0, 0.1)


def click(r):
    d = 0.06
    t = tt(d)
    return modal(d, [(3200, 0.6, 0.004), (5200, 0.4, 0.003)], r) + hp(r.standard_normal(len(t)), 2000) * np.exp(-t / 0.002) * 0.6


def drip(r):
    d = 0.35
    t = tt(d)
    f = 1500 * (1 + 0.8 * np.exp(-t / 0.02))
    y = np.sin(TAU * np.cumsum(f) / SR) * np.exp(-t / 0.05)
    return fades(y * 0.6, 0.001, 0.05)


def boom(r, f=42, dur=1.8):
    t = tt(dur)
    body = np.sin(TAU * (f * (1 + 0.6 * np.exp(-t / 0.08))) * t) * np.exp(-t / 0.6)
    air = lp(r.standard_normal(len(t)), 300) * np.exp(-t / 0.15) * 0.4
    return fades(body + air, 0.002, 0.3)


def riser(r, dur=0.9):
    n = ns(dur)
    t = np.arange(n) / SR
    nz = r.standard_normal(n)
    sweep = np.zeros(n)
    lo = np.linspace(400, 5000, n)
    for k in range(0, n, ns(0.05)):
        seg = slice(k, min(n, k + ns(0.05)))
        sweep[seg] = bp(nz[seg], lo[k] * 0.6, lo[k], 1)
    return sweep * (t / dur) ** 2 * 0.8


def render_sfx(tl):
    r = rng(2207)
    dur = float(tl["duration_s"])
    fps = tl["fps"]
    ev = tl.get("events", {})
    shots = tl.get("shots", [])
    sh = {s["id"]: s for s in shots}
    N = ns(dur)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))
    cues = []

    def add(sig, t_s, label, gain=1.0, p=0.0, rev=0.2):
        if t_s < 0 or t_s >= dur - 0.02:
            return
        s = pan(sig, p) if sig.ndim == 1 else sig
        place(dry, s, t_s, gain)
        if rev > 0:
            place(wet, s, t_s, gain * rev)
        cues.append((t_s, label, gain, p))

    T = lambda sid: sh[sid]["a"] / fps
    t_fb, t_river, t_bed, t_kit, t_base = T(4), T(6), T(11), T(14), T(17)
    t_black = ev.get("BLACKOUT_HIT", 1480) / fps

    # ---------------- ambience beds
    night_len = t_fb + 0.3
    add(bed(G.breeze(night_len, r, 0.5, 0.15, 700), night_len, 0.3, 0.4), 0.0, "bed_night_breeze", 0.5, 0.0, 0.0)
    add(bed(G.crickets(night_len, r, 4), night_len, 0.5, 0.4), 0.0, "bed_crickets", 0.16, 0.25, 0.2)
    day_len = t_bed - t_fb + 0.2
    add(bed(G.bird_chirps(day_len, r, 0.6), day_len, 0.3, 0.3), t_fb, "bed_birds", 0.28, -0.3, 0.3)
    add(bed(G.breeze(day_len, r, 0.35, 0.2, 1100), day_len, 0.3, 0.3), t_fb, "bed_day_breeze", 0.35, 0.0, 0.0)
    river_len = 4.2
    add(bed(G.water_bed(river_len, r, 0.6, 0.5), river_len, 0.8, 1.0), t_river - 0.4, "bed_river", 0.5, 0.0, 0.1)
    room_len = t_base - t_bed
    tone = lp(colored(ns(room_len), r, 1.6), 160, 2) * 0.5
    add(bed(tone, room_len, 0.3, 0.3), t_bed, "bed_house_tone", 0.6, 0.0, 0.0)
    kit_len = t_base - t_kit
    n_k = ns(kit_len)
    tk = np.arange(n_k) / SR
    hum = (np.sin(TAU * 60 * tk) + 0.4 * np.sin(TAU * 120 * tk)) * 0.12 + lp(colored(n_k, r, 1.0), 400) * 0.15
    add(bed(hum, kit_len, 0.2, 0.3), t_kit, "bed_fridge_hum", 0.5, 0.3, 0.0)
    base_len = t_black - t_base
    rum = lp(colored(ns(base_len), r, 2.0), 110, 2) * 1.2
    add(bed(rum, base_len, 0.4, 0.05), t_base, "bed_basement_rumble", 0.6, 0.0, 0.0)
    for k in range(int(base_len / 0.9)):
        add(drip(r), t_base + 0.3 + k * 0.9 + r.uniform(-0.2, 0.2), "bg_drip", 0.18, r.uniform(-0.6, 0.6), 0.5)

    # ---------------- soft cut swishes (horror-subtle)
    for s in shots[1:]:
        add(G.whoosh(0.32, r, 0.25, 300, 1800, 0.6, 0.15, 0.1), s["a"] / fps - 0.08, f"cut_{s['id']}", 0.18, 0.0, 0.2)

    # ---------------- story cues
    for name, frame in sorted(ev.items(), key=lambda kv: kv[1]):
        t_s = frame / fps
        u = name.upper()
        lab = name.lower()
        if u.startswith("NIGHT_FOOTSTEP"):
            add(G.stroll_step(r, 0.8), t_s, lab, 0.55, -0.2, 0.1)
        elif u.startswith("HURRY_STEP"):
            add(G.stroll_step(r, 0.4), t_s, lab, 0.6, 0.2, 0.1)
        elif u.startswith("KITCHEN_STEP"):
            add(G.stroll_step(r, 0.2), t_s, lab, 0.4, 0.1, 0.3)
        elif u == "MUFFLED_SCREAM":
            add(muffled_scream(r), t_s, lab, 0.75, 0.15, 0.6)
        elif u == "FLASH_MEMORY":
            add(riser(r, 0.7), t_s - 0.7, "memory_riser", 0.5, 0.0, 0.4)
            add(modal(2.0, [(1318.5, 0.6, 0.8), (1975.5, 0.4, 0.6), (2637.0, 0.25, 0.4)], r), t_s, lab, 0.35, 0.0, 0.7)
        elif u == "KEY_JINGLE":
            for k in range(4):
                add(G.clink(r, None, 0.15), t_s + k * 0.07, f"{lab}_{k}", 0.45, -0.1, 0.2)
        elif u == "DIP_NIGHT":
            add(boom(r, 38, 2.0), t_s, lab, 0.8, 0.0, 0.4)
        elif u.startswith("SCRAPE"):
            add(scrape(r, 0.75), t_s, lab, 0.9, -0.1, 0.45)
        elif u == "KNOCK_TOK":
            add(knock(r), t_s, lab, 1.0, 0.0, 0.5)
        elif u == "FLASHLIGHT_CLICK":
            add(click(r), t_s, lab, 0.7, 0.15, 0.1)
        elif u == "DOOR_CREAK":
            add(G.creak(1.3, r, 55, 140, G.WOOD, [(0, 0), (0.1, 1), (0.8, 0.8), (1, 0)], 0.15, 0.04, 0.8), t_s - 0.1, lab, 0.8, 0.2, 0.4)
        elif u == "COLD_GUST":
            add(bed(G.breeze(1.8, r, 1.0, 0.6, 600), 1.8, 0.5, 0.8), t_s, lab, 0.7, 0.0, 0.4)
        elif u.startswith("STAIR_CREAK"):
            add(G.creak(0.45, r, 90, 150, G.TIMBER, None, 0.14, 0.04, 1.0), t_s, lab, 0.75, -0.2, 0.5)
        elif u.startswith("WATER_DRIP"):
            add(drip(r), t_s, lab, 0.5, 0.3, 0.6)
        elif u == "REVEAL_STING":
            add(riser(r, 0.5), t_s - 0.5, "reveal_riser", 0.5, 0.0, 0.3)
            add(boom(r, 46, 2.2), t_s, lab, 1.0, 0.0, 0.5)
        elif u == "BLACKOUT_HIT":
            add(boom(r, 34, 0.7), t_s, lab, 0.6, 0.0, 0.2)

    ir = make_ir(1.6, seed=55, pre=0.015, hf=1.3, density_lp=4500)
    out = dry + convolve_st(wet, ir) * 0.38
    return fades(out, 0.01, 0.12), cues
