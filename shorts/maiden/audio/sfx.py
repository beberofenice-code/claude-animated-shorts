#!/usr/bin/env python3
"""Frame-locked synthesized SFX for the Maiden short (own numpy synthesis, no samples)."""
import numpy as np
from dsp import SR, TAU, ns, tt, rng, lp, hp, bp, fades, pan, place, make_ir, convolve_st, colored, smooth_noise, st
import sfx_gen as G


def whoosh_cut(r):
    return G.whoosh(0.34, r, peak=0.14, f_lo=500, f_hi=2600, width=0.7, tail=0.15, air=0.12)


def blade_drop(r):
    # rope-pin pull clack + rushing iron in wooden grooves (fast rising friction scrape)
    d = 0.26
    t = tt(d)
    n = r.standard_normal(len(t))
    scrape = bp(n, 900, 4200) * (t / d) ** 2 * 0.7
    clack = G.clink(r, f0=1800, dur=0.06, bright=1.2)
    out = scrape.copy()
    out[: len(clack)] += clack * 0.6
    return fades(out, 0.002, 0.02)


def blade_thud(r):
    # heavy wood + lead impact: low body, crack, short rattle
    d = 0.9
    t = tt(d)
    body = np.sin(TAU * (70 * np.exp(-t / 0.08) + 38) * t) * np.exp(-t / 0.22)
    crack = hp(r.standard_normal(len(t)), 1200) * np.exp(-t / 0.018) * 0.55
    wood = G.wood_crack(r)
    out = body * 1.0 + crack
    out[: len(wood)] += wood[: len(out)] * 0.5 if wood.ndim == 1 else wood.mean(0)[: len(out)] * 0.5
    return fades(out, 0.001, 0.12)


def explosion(r):
    d = 3.2
    t = tt(d)
    n = colored(len(t), r, slope=-1.0)
    boom = lp(n, 220) * np.exp(-t / 0.9) * 3.0
    crack = hp(r.standard_normal(len(t)), 900) * np.exp(-t / 0.08) * 1.2
    sub = np.sin(TAU * (48 * np.exp(-t / 0.4) + 28) * t) * np.exp(-t / 0.7) * 1.4
    debris = np.zeros(len(t))
    for k in range(40):
        tk = 0.25 + r.uniform(0, 2.4)
        c = G.clink(r, f0=r.uniform(300, 1400), dur=0.05, bright=0.6) * r.uniform(0.1, 0.35)
        i = ns(tk)
        debris[i: i + len(c)] += c[: max(0, len(t) - i)]
    return fades(boom + crack + sub + debris, 0.001, 0.4)


def gulp(r):
    d = 0.22
    t = tt(d)
    f = 180 + 260 * np.exp(-((t - 0.06) / 0.04) ** 2)
    y = np.sin(TAU * np.cumsum(f) / SR) * np.exp(-((t - 0.07) / 0.05) ** 2)
    return fades(lp(y, 1200) * 0.8, 0.003, 0.03)


def glint(r):
    d = 1.2
    t = tt(d)
    y = sum(np.sin(TAU * f * t) * np.exp(-t / (0.5 / k)) / k for k, f in enumerate([2637, 3520, 5274], start=1))
    return fades(y * 0.35, 0.002, 0.2)


def hammering(r, n=4):
    out = np.zeros(ns(1.6))
    for k in range(n):
        h = G.hammer_hit(r, big=0.7)
        h = h.mean(0) if h.ndim == 2 else h
        i = ns(k * 0.36)
        out[i: i + len(h)] += h[: len(out) - i]
    return out


def splash(r, size=0.4):
    s = G.splash_big(r)
    s = s.mean(0) if s.ndim == 2 else s
    s = s[: ns(0.9)] * size
    return fades(s, 0.002, 0.2)


def crowd(r, kind="jeer", dur=1.4):
    out = np.zeros(ns(dur))
    for k in range(7):
        base = r.uniform(100, 190)
        v = G.babble(dur, r, base, r.uniform(0.9, 1.15), rate=5.5 if kind == "jeer" else 3.0)
        v = v.mean(0) if v.ndim == 2 else v
        out[: len(v)] += v[: len(out)] * 0.3
    if kind == "gasp":
        t = tt(dur)
        out *= np.exp(-t / 0.35)
        out += bp(r.standard_normal(len(t)), 600, 3500) * np.exp(-((t - 0.08) / 0.12) ** 2) * 0.6
    return fades(out, 0.01, 0.2)


def owl(r):
    out = np.zeros(ns(1.6))
    for k, (t0, d) in enumerate([(0.0, 0.35), (0.55, 0.22), (0.85, 0.5)]):
        t = tt(d)
        f = 390 * (1 - 0.06 * t / d)
        y = np.sin(TAU * np.cumsum(np.full(len(t), f)) / SR) * np.sin(np.pi * t / d) ** 1.5
        y += bp(r.standard_normal(len(t)), 300, 800) * 0.08 * np.sin(np.pi * t / d)
        i = ns(t0)
        out[i: i + len(y)] += y * 0.5
    return out


def crow(r):
    out = np.zeros(ns(1.3))
    for t0 in [0.0, 0.45]:
        d = 0.32
        t = tt(d)
        f0 = 520 * (1 - 0.25 * t / d)
        saw = sum(np.sin(TAU * k * np.cumsum(f0) / SR) / k for k in range(1, 12))
        y = bp(saw, 600, 2600) * np.sin(np.pi * t / d) ** 0.7
        y += bp(r.standard_normal(len(t)), 1000, 3000) * 0.25 * np.sin(np.pi * t / d)
        i = ns(t0)
        out[i: i + len(y)] += y * 0.35
    return out


def gavel(r):
    out = np.zeros(ns(0.9))
    for k in range(2):
        h = G.hammer_hit(r, big=1.0)
        h = h.mean(0) if h.ndim == 2 else h
        i = ns(k * 0.22)
        out[i: i + len(h)] += h[: len(out) - i] * (1.0 if k else 0.6)
    return out


def spoon_tap(r):
    return G.clink(r, f0=r.uniform(2300, 2600), dur=0.18, bright=1.0) * 0.5


def crunch(r, big=1.0):
    d = 0.5
    t = tt(d)
    y = np.zeros(len(t))
    for k in range(int(25 * big)):
        tk = r.uniform(0, 0.12) ** 1.4
        i = ns(tk)
        g = hp(r.standard_normal(ns(0.012)), 1500) * r.uniform(0.3, 1.0)
        y[i: i + len(g)] += g[: len(y) - i]
    body = np.sin(TAU * (140 * np.exp(-t / 0.04) + 60) * t) * np.exp(-t / 0.08) * 0.8
    return fades((y + body) * big, 0.001, 0.1)


def record_scratch(r):
    d = 0.45
    t = tt(d)
    f = 300 + 1500 * np.abs(np.sin(TAU * 2.2 * t))
    y = bp(r.standard_normal(len(t)), 400, 4000) * 0.4 + np.sin(TAU * np.cumsum(f) / SR) * 0.25
    return fades(y * np.exp(-t / 0.3), 0.002, 0.05)


def page_flip(r):
    d = 0.35
    t = tt(d)
    y = bp(r.standard_normal(len(t)), 1500, 7000) * np.sin(np.pi * t / d) ** 2 * 0.35
    return y


def low_hit(r, dur=1.5):
    t = tt(dur)
    y = np.sin(TAU * (60 * np.exp(-t / 0.3) + 36) * t) * np.exp(-t / 0.5)
    y += lp(r.standard_normal(len(t)), 300) * np.exp(-t / 0.12) * 0.4
    return fades(y, 0.001, 0.2)


def wind(r, dur, level=1.0):
    return G.breeze(dur, r, level=level)


def render_sfx(tl):
    r = rng(1564)
    dur = float(tl["duration_s"])
    fps = tl["fps"]
    ev = tl.get("events", {})
    shots = tl.get("shots", [])
    N = ns(dur)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))
    cues = []

    def add(sig, t_s, label, gain=1.0, p=0.0, rev=0.2):
        if t_s < 0 or t_s >= dur - 0.02:
            return
        sig = np.asarray(sig)
        st_sig = pan(sig, p) if sig.ndim == 1 else sig
        place(dry, st_sig, t_s, gain)
        if rev > 0:
            place(wet, st_sig, t_s, gain * rev)
        cues.append((t_s, label, gain, p))

    F = lambda name: ev[name] / fps
    # Ambience beds per scene (street murmur, hill wind + brook, hall room tone, night crickets + fire)
    scene_spans = []
    for s in shots:
        if scene_spans and scene_spans[-1][0] == s["scene"]:
            scene_spans[-1][2] = s["b"] / fps
        else:
            scene_spans.append([s["scene"], s["a"] / fps, s["b"] / fps])
    for scene, a, b in scene_spans:
        d = b - a
        if scene == "mile":
            add(crowd(r, "murmur", d) * 0.25, a, f"bed_street_{a:.1f}", 0.5, 0.0, 0.25)
        elif scene == "halifax":
            add(wind(r, d, 0.8), a, f"bed_wind_{a:.1f}", 0.45, 0.0, 0.1)
            w = G.water_bed(d, r, close=0.6)
            add(w, a, f"bed_brook_{a:.1f}", 0.35, 0.2, 0.1)
            add(G.bird_chirps(d, r, density=0.4), a, f"bed_birds_{a:.1f}", 0.25, -0.3, 0.2)
        elif scene == "court":
            t = tt(d)
            add(lp(colored(len(t), r, slope=-1.0), 400) * 0.08, a, f"bed_hall_{a:.1f}", 0.5, 0.0, 0.5)
        elif scene == "kirk":
            add(G.crickets(d, r), a, f"bed_crickets_{a:.1f}", 0.3, 0.0, 0.15)

    # Cut whooshes (soft) on scene changes only + every 2nd cut
    prev = None
    for idx, s in enumerate(shots):
        if idx == 0:
            prev = s["scene"]
            continue
        if s["scene"] != prev or idx % 2 == 0:
            add(whoosh_cut(r), s["a"] / fps - 0.08, f"cut_{s['id']}", 0.5 if s["scene"] != prev else 0.3, -0.2 if idx % 2 else 0.2, 0.2)
        prev = s["scene"]

    add(low_hit(r), F("STING_HOOK"), "sting_hook", 0.6)
    add(glint(r), F("BLADE_GLINT"), "blade_glint", 0.35, 0.2, 0.4)
    add(gulp(r), F("GULP"), "gulp", 0.8)
    add(low_hit(r, 1.0), F("FLASH_1564"), "flash_1564", 0.7)
    add(hammering(r), F("HAMMERING"), "hammering", 0.6, -0.3)
    add(G.creak(0.8, r), F("WOOD_CREAK"), "wood_creak", 0.5, -0.2)
    add(G.clink(r, f0=900, dur=0.8, bright=0.7), F("METAL_RING"), "metal_ring", 0.4, 0.2, 0.4)
    add(blade_thud(r) * 0.8, F("LEAD_THUD"), "lead_thud", 0.8)
    add(glint(r), F("REVEAL_CHIME"), "reveal_chime", 0.45, 0, 0.5)
    for k in ["EMPTY", "JOB", "MORTON"]:
        add(blade_drop(r), F(f"BLADE_DROP_{k}"), f"blade_drop_{k.lower()}", 0.7)
        add(blade_thud(r), F(f"BLADE_THUD_{k}"), f"blade_thud_{k.lower()}", 1.0 if k == "MORTON" else 0.85)
    for i in (1, 2, 3):
        add(splash(r, 0.35), F(f"SPLASH_{i}"), f"splash_{i}", 0.7, 0.1 * i)
    add(crowd(r, "jeer", 1.6), F("CROWD_JEER"), "guards_jeer", 0.6, -0.3)
    for k in range(5):
        add(G.stroll_step(r), F("FOOTSTEPS_RETURN") + k * 0.42, "step", 0.5, -0.2)
    add(G.clink(r, f0=1200, dur=0.3), F("LANTERN_CREAK"), "lantern", 0.4)
    add(owl(r), F("NIGHT_OWL"), "owl", 0.35, -0.4, 0.5)
    add(explosion(r), F("EXPLOSION"), "explosion", 1.0, 0.0, 0.35)
    add(G.timber_tear(r, 1.0), F("RUMBLE_DEBRIS"), "debris", 0.5, 0.1)
    for k in ["HIT_NO", "HIT_NO2"]:
        add(low_hit(r, 0.6) * 0.6, F(k), k.lower(), 0.6)
    add(low_hit(r, 1.2), F("HIT_STRANGLED"), "hit_strangled", 0.9)
    add(gavel(r), F("GAVEL"), "gavel", 0.9, 0.2, 0.4)
    add(crowd(r, "gasp", 1.2), F("CROWD_GASP"), "crowd_gasp", 0.7)
    add(wind(r, 1.8, 1.4), F("WIND_HIGH"), "wind_high", 0.6)
    add(crow(r), F("CROW_CAW"), "crow", 0.6, 0.2, 0.3)
    add(G.whoosh(1.2, r, peak=0.6, f_lo=200, f_hi=1500), F("SEASONS_WHOOSH"), "seasons", 0.5)
    for i in (1, 2, 3):
        add(spoon_tap(r), F(f"SPOON_TAP_{i}"), f"spoon_{i}", 0.7, 0.1)
    add(G.whoosh(0.4, r, peak=0.3, f_lo=300, f_hi=1800), F("HAMMER_WHOOSH"), "hammer_whoosh", 0.6)
    add(crunch(r, 1.3), F("NUT_CRUNCH"), "nut_crunch", 1.0)
    add(crunch(r, 0.8), F("CRUNCH_ACCENT"), "crunch_accent", 0.6)
    add(record_scratch(r), F("RECORD_SCRATCH"), "record_scratch", 0.55)
    add(page_flip(r), F("PAGE_FLIP"), "page_flip", 0.6)
    add(low_hit(r, 1.0), F("TWIST_HIT"), "twist_hit", 0.6)

    ir = make_ir(1.1, seed=31, pre=0.012, hf=1.0, density_lp=5000)
    out = dry + convolve_st(wet, ir) * 0.3
    return fades(out, 0.01, 0.2), cues
