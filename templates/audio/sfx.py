#!/usr/bin/env python3
"""Procedural frame-synced SFX & room-tone engine driven by timeline.json events.

Synthesizes:
  - Room tone / exterior wind bed
  - Shot cut whooshes (fast 1.5-3.5s pacing)
  - Footsteps (wood/concrete taps)
  - Prop clinks (ceramic mug, metal wrench/clipboard, gold coin sparkle, lantern)
  - Impact thumps & chimes
"""
import numpy as np
from dsp import SR, TAU, ns, tt, rng, lp, hp, bp, pan, place, fades, smooth_noise, modal, make_ir, convolve_st, colored


def sfx_room_tone(dur, r):
    """Subtle warm-low room tone + air floor so silent gaps never feel digitally dead."""
    n = ns(dur)
    nz = r.standard_normal(n)
    low = lp(nz, 180, 2) * 0.14
    air = bp(nz, 280, 1400, 2) * (0.55 + 0.45 * smooth_noise(n, r, 0.7)) * 0.08
    return fades(low + air, 0.15, 0.25)


def sfx_whoosh(r, dur=0.38):
    """Snappy cut/camera-motion whoosh."""
    t = tt(dur)
    nz = bp(r.standard_normal(len(t)), 320, 3200, 2)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5
    return fades(nz * env * 0.44, 0.015, 0.06)


def sfx_footstep(r, surface="concrete"):
    """Crisp single footstep tap."""
    dur = 0.14
    t = tt(dur)
    f0 = 135.0 if surface == "concrete" else 105.0 if surface == "wood" else 92.0
    thud = np.sin(TAU * f0 * np.exp(-t / 0.028) * t) * np.exp(-t / 0.032) * 0.55
    grit_hi = 6500 if surface == "dirt" else 4200
    grit = bp(r.standard_normal(len(t)), 900, grit_hi, 2) * np.exp(-t / (0.03 if surface == "dirt" else 0.018)) * (0.5 if surface == "dirt" else 0.35)
    return fades(thud + grit, 0.002, 0.03)


def sfx_prop_clink(r, kind="metal"):
    """Frame-locked prop clink (ceramic mug, metal wrench/clipboard, gold coin sparkle)."""
    if kind == "gold":
        dur = 0.95
        y = modal(dur, [(2349.3, 1.0, 0.55), (3520.0, 0.65, 0.42), (4698.6, 0.45, 0.30)], r)
        return fades(y * 0.42, 0.003, 0.08)
    if kind == "ceramic":
        dur = 0.28
        y = modal(dur, [(1480.0, 0.85, 0.11), (2620.0, 0.55, 0.08), (3890.0, 0.3, 0.05)], r)
        return fades(y * 0.48, 0.002, 0.04)
    dur = 0.42
    y = modal(dur, [(1120.0, 0.9, 0.16), (2180.0, 0.55, 0.12), (3440.0, 0.3, 0.08)], r)
    return fades(y * 0.45, 0.002, 0.05)


def sfx_chime(r, f0=1046.5):
    dur = 1.1
    y = modal(dur, [(f0, 1.0, 0.72), (f0 * 1.5, 0.45, 0.58), (f0 * 2.0, 0.28, 0.44)], r)
    return fades(y * 0.44, 0.004, 0.10)


def sfx_thump(r):
    dur = 0.58
    t = tt(dur)
    body = np.sin(TAU * (115 * np.exp(-t / 0.055) + 42) * t) * np.exp(-t / 0.16)
    snap = hp(r.standard_normal(len(t)), 1400) * np.exp(-t / 0.02) * 0.32
    return fades(body * 0.86 + snap, 0.002, 0.07)




# ---------------------------------------------------------------- horror / barangay cue library
def sfx_knock(r, muffled=True):
    """Hollow wooden knock on a thick plank — from BELOW the ground: low boomy body, dull wood modes, soft click."""
    dur = 0.62
    t = tt(dur)
    body = np.sin(TAU * (62 * np.exp(-t / 0.09) + 48) * t) * np.exp(-t / 0.16) * 0.9
    wood = modal(0.32, [(168.0, 1.0, 0.07), (291.0, 0.55, 0.05), (517.0, 0.3, 0.03)], r)
    wood = np.pad(wood, (0, len(t) - len(wood)))
    click = bp(r.standard_normal(len(t)), 700, 2600, 2) * np.exp(-t / 0.012) * (0.14 if muffled else 0.3)
    y = body + wood * 0.8 + click
    if muffled:
        y = lp(y, 900, 2)
    return fades(y, 0.001, 0.08)


def sfx_water_lap(r, dur=2.4):
    """Lagaslas: slow water lapping / something paddling deep inside a well + a few droplet pings."""
    n = ns(dur)
    t = tt(dur)
    nz = r.standard_normal(n)
    wash = bp(nz, 260, 1900, 2)
    env = 0.35 + 0.65 * (0.5 + 0.5 * np.sin(TAU * 0.85 * t + r.uniform(0, TAU))) * (0.6 + 0.4 * smooth_noise(n, r, 1.8))
    y = wash * env * 0.5
    # paddle strokes: three soft low swooshes
    for k in range(3):
        ts = 0.25 + k * 0.75 + r.uniform(-0.05, 0.05)
        i0 = ns(ts)
        seg = lp(nz, 420, 2) * np.exp(-np.maximum(0, t - ts) / 0.22) * (t >= ts)
        y += seg * 0.6
    # droplets
    for k in range(5):
        ts = r.uniform(0.2, dur - 0.4)
        f0 = r.uniform(1500, 3300)
        d = modal(0.35, [(f0, 1.0, 0.06), (f0 * 1.9, 0.3, 0.03)], r, glide=0.35, glide_tau=0.05)
        i0 = ns(ts)
        y[i0 : i0 + len(d)] += d[: max(0, min(len(d), n - i0))] * 0.22
    return fades(lp(y, 3800, 2), 0.08, 0.3)


def sfx_tick(r, tock=False):
    """Single wall-clock tick / tock (dry mechanical click)."""
    dur = 0.09
    t = tt(dur)
    f0 = 1850.0 if not tock else 1320.0
    y = modal(dur, [(f0, 1.0, 0.012), (f0 * 2.3, 0.35, 0.007)], r)
    y += hp(r.standard_normal(len(t)), 2500) * np.exp(-t / 0.004) * 0.45
    return fades(y * 0.7, 0.0005, 0.02)


def sfx_tick_train(r, dur, rate=1.0):
    n = ns(dur)
    y = np.zeros(n)
    k = 0
    t = 0.0
    while t < dur - 0.1:
        tk = sfx_tick(r, tock=bool(k % 2))
        i0 = ns(t)
        y[i0 : i0 + len(tk)] += tk[: max(0, min(len(tk), n - i0))]
        t += 1.0 / rate
        k += 1
    return y


def sfx_fluoro_die(r):
    """Fluorescent tube buzz with stuttering flicker, then a pop and a dying ring-down (lights out)."""
    dur = 1.35
    n = ns(dur)
    t = tt(dur)
    hum = np.zeros(n)
    for k, a in ((1, 1.0), (2, 0.55), (3, 0.32), (4, 0.18), (6, 0.08)):
        hum += a * np.sin(TAU * 120.0 * k * t + r.uniform(0, TAU))
    gate = 0.5 + 0.5 * np.sign(np.sin(TAU * 27.0 * t) + 0.35 * smooth_noise(n, r, 9.0))
    flick = 0.55 + 0.45 * gate
    crackle = bp(r.standard_normal(n), 1800, 7000, 2) * (gate > 0.9) * 0.22
    env = np.ones(n)
    t_pop = 0.95
    env[t >= t_pop] = np.exp(-(t[t >= t_pop] - t_pop) / 0.04)
    y = (hum * 0.18 * flick + crackle) * env
    pop = np.sin(TAU * (90 * np.exp(-(t - t_pop) / 0.05) + 55) * (t - t_pop)) * np.exp(-(t - t_pop) / 0.12) * (t >= t_pop) * 0.9
    ring = np.sin(TAU * 1240 * t) * np.exp(-(t - t_pop) / 0.35) * (t >= t_pop) * 0.06
    return fades(y + pop + ring, 0.01, 0.1)


def sfx_fluoro_on(r):
    """Relay click, two ignition stutters, then the tube settles into a steady hum that fades under."""
    dur = 1.1
    n = ns(dur)
    t = tt(dur)
    click = hp(r.standard_normal(n), 1500) * np.exp(-t / 0.003) * 0.7
    hum = np.zeros(n)
    for k, a in ((1, 1.0), (2, 0.5), (3, 0.28)):
        hum += a * np.sin(TAU * 120.0 * k * t)
    ign = ((t > 0.12) & (t < 0.2)) | ((t > 0.31) & (t < 0.36)) | (t > 0.48)
    settle = np.exp(-np.maximum(0, t - 0.5) / 0.45)
    return fades(click + hum * 0.16 * ign * settle + bp(r.standard_normal(n), 2000, 6000, 2) * ign * (t < 0.5) * 0.12, 0.001, 0.2)


def sfx_whisper(r, dur=1.5):
    """Breathy, wordless whisper from inside the well (three shifting formant bands, slow pulses)."""
    n = ns(dur)
    t = tt(dur)
    nz = r.standard_normal(n)
    y = np.zeros(n)
    for (lo, hi, rate) in ((900, 1600, 2.1), (1700, 2900, 3.3), (3000, 5200, 1.6)):
        band = bp(nz, lo, hi, 2)
        y += band * (0.45 + 0.55 * (0.5 + 0.5 * np.sin(TAU * rate * t + r.uniform(0, TAU))))
    syll = 0.35 + 0.65 * np.clip(np.sin(TAU * 4.2 * t + 0.4) ** 2 + 0.25 * smooth_noise(n, r, 6.0), 0, 1)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.8
    return fades(lp(y * syll * env * 0.42, 5500, 2), 0.05, 0.2)


def sfx_sting(r):
    """Low dissonant hit + rising reversed hiss tail (shadow reveal)."""
    dur = 1.6
    t = tt(dur)
    y = modal(dur, [(55.0, 1.0, 0.9), (58.3, 0.8, 0.8), (82.4, 0.5, 0.6), (110.0, 0.35, 0.35)], r)
    y += lp(r.standard_normal(len(t)), 300, 2) * np.exp(-t / 0.05) * 0.8
    hiss = bp(r.standard_normal(len(t)), 2500, 9000, 2) * (t / dur) ** 3 * 0.18
    return fades(y * 0.9 + hiss, 0.002, 0.2)


def sfx_crickets_bed(dur, r, n_ind=5, density=1.0):
    """Kuliglig: several individual crickets (distinct carrier pitch & pan) chirping in pulsed bursts + night air."""
    n = ns(dur)
    t = tt(dur)
    out = np.zeros((2, n))
    for i in range(n_ind):
        f0 = r.uniform(3600, 4900)
        burst_rate = r.uniform(0.75, 1.25) * density
        pulse_rate = r.uniform(22, 34)
        pn = r.uniform(-0.7, 0.7)
        carrier = np.sin(TAU * f0 * t) * (0.6 + 0.4 * np.sin(TAU * f0 * 1.005 * t))
        pulses = 0.5 + 0.5 * np.sign(np.sin(TAU * pulse_rate * t))
        bursts = (np.sin(TAU * burst_rate * t + r.uniform(0, TAU)) > 0.25).astype(float)
        amp = carrier * pulses * bursts * (0.5 + 0.5 * smooth_noise(n, r, 0.4)) * r.uniform(0.045, 0.09)
        out += pan(bp(amp, 2500, 7000, 2), pn)
    air = lp(r.standard_normal(n), 420, 2) * 0.05 + bp(r.standard_normal(n), 900, 2600, 2) * 0.012
    out += pan(air, 0.0)
    return fades(out, 0.4, 0.5)


def sfx_interior_bed(dur, r, hum=False):
    """Quiet interior night air + optional 120 Hz fluorescent/transformer hum + faint distant crickets."""
    n = ns(dur)
    t = tt(dur)
    nz = r.standard_normal(n)
    air = lp(nz, 260, 2) * 0.09 + bp(nz, 600, 1800, 2) * 0.02 * (0.6 + 0.4 * smooth_noise(n, r, 0.5))
    y = pan(air, 0.0)
    if hum:
        h = np.zeros(n)
        for k, a in ((1, 1.0), (2, 0.4), (3, 0.2)):
            h += a * np.sin(TAU * 120.0 * k * t)
        y += pan(h * 0.035, 0.1)
    far = sfx_crickets_bed(dur, r, n_ind=2, density=0.8) * 0.22
    return fades(y + lp(far, 5000, 1), 0.3, 0.4)


def render_sfx(tl):
    r = rng(901)
    dur = float(tl["duration_s"])
    fps = tl["fps"]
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

    horror = tl.get("mood") == "horror"

    # Subtle continuous room tone bed (quieter under horror ambience beds)
    add(sfx_room_tone(dur, r), 0.0, "room_tone_bed", 0.22 if horror else 0.42, 0.0, 0.18)

    # Scene ambience beds from timeline.json["ambience"]: [{kind, a, b}] (frames)
    for amb in tl.get("ambience", []):
        a_s, b_s = amb["a"] / fps, amb["b"] / fps
        d = max(0.5, b_s - a_s)
        kind = str(amb.get("kind", "")).lower()
        if "cricket" in kind or "exterior" in kind:
            add(sfx_crickets_bed(d, r), a_s, f"amb_{kind}", 0.75, 0.0, 0.12)
        elif "store" in kind or "hum" in kind:
            add(sfx_interior_bed(d, r, hum=True), a_s, f"amb_{kind}", 0.8, 0.0, 0.1)
        else:
            add(sfx_interior_bed(d, r, hum=False), a_s, f"amb_{kind}", 0.8, 0.0, 0.1)

    # Frame-synced cut whooshes on every fast-paced shot change (darker & softer for horror)
    for idx, s in enumerate(shots[1:], start=1):
        pan_dir = -0.18 if idx % 2 else 0.18
        wh = lp(sfx_whoosh(r, 0.46), 1600, 2) * 1.4 if horror else sfx_whoosh(r)
        add(wh, s["a"] / fps - 0.06, f"cut_{s['id']}_whoosh", 0.3 if horror else 0.48, pan_dir, 0.3 if horror else 0.24)

    # Frame-locked story SFX cues from timeline.json["events"]
    tick_stop = next((f / fps for n_, f in ev.items() if "TICK_STOP" in n_.upper()), None)
    for idx, (name, frame) in enumerate(sorted(ev.items(), key=lambda kv: kv[1])):
        t_s = frame / fps
        up = name.upper()
        if "TICK_STOP" in up:
            continue
        if "KNOCK" in up:
            add(sfx_knock(r), t_s, name.lower(), 1.0, 0.0, 0.5)
        elif "WATER" in up or "LAGASLAS" in up:
            add(sfx_water_lap(r), t_s, name.lower(), 0.7, 0.1, 0.45)
        elif "TICK" in up:
            d = (tick_stop - t_s) if (tick_stop is not None and tick_stop > t_s) else 3.0
            add(sfx_tick_train(r, d), t_s, name.lower(), 0.55, -0.25, 0.2)
        elif "LIGHTS_OUT" in up or "FLUORO_DIE" in up or "BUZZ" in up:
            add(sfx_fluoro_die(r), t_s - 0.95, name.lower(), 0.85, 0.0, 0.2)
        elif "LIGHTS_ON" in up:
            add(sfx_fluoro_on(r), t_s, name.lower(), 0.7, 0.0, 0.2)
        elif "WHISPER" in up or "BOSES" in up:
            add(sfx_whisper(r), t_s, name.lower(), 0.55, 0.0, 0.55)
        elif "STING" in up or "REVEAL" in up:
            add(sfx_sting(r), t_s, name.lower(), 0.95, 0.0, 0.35)
        elif "DIRT_STEP" in up or "DIRTSTEP" in up:
            add(sfx_footstep(r, "dirt"), t_s, name.lower(), 0.6, -0.12 if idx % 2 else 0.12, 0.18)
        elif "FOOTSTEP" in up or "STEP" in up:
            add(sfx_footstep(r), t_s, name.lower(), 0.72, -0.12 if idx % 2 else 0.12, 0.16)
        elif "GOLD" in up or "SPARKLE" in up or "COIN" in up:
            add(sfx_prop_clink(r, "gold"), t_s, name.lower(), 0.65, 0.15, 0.36)
        elif "MUG" in up or "CUP" in up or "COFFEE" in up:
            add(sfx_prop_clink(r, "ceramic"), t_s, name.lower(), 0.62, 0.0, 0.22)
        elif "CLINK" in up or "WRENCH" in up or "CLIPBOARD" in up or "LANTERN" in up:
            add(sfx_prop_clink(r, "metal"), t_s, name.lower(), 0.62, -0.15 if idx % 2 else 0.15, 0.25)
        elif "FLASH" in up or "IMPACT" in up or "SNAP" in up or "SHOUT" in up:
            add(sfx_thump(r), t_s, name.lower(), 0.88, 0.0, 0.28)
        else:
            add(sfx_chime(r, 880.0 if idx % 2 == 0 else 1046.5), t_s, name.lower(), 0.50, 0.0, 0.38)

    ir = make_ir(0.9, seed=31, pre=0.012, hf=1.0, density_lp=5000)
    out = dry + convolve_st(wet, ir) * 0.32
    return fades(out, 0.01, 0.12), cues
