"""Master Blender 4.2+ EEVEE Next starter short timeline & 3D scene driver.

Locked Output Spec:
  - 720x1280 (9:16 vertical), 35.0s (1050 frames), 30 fps CFR, 16-20 EEVEE Next samples
  - Strict shot variety across all 6 canonical angles (zero repeated consecutive wide shots)
  - Continuous creeping push-in camera motion (push_k >= 0.0018/f) so zero frames freeze
  - Strict visual split: 2.5D inverted-hull stickmen in realistic PBR 3D environments (zero world outlines)
"""
from __future__ import annotations

import math
from typing import Any

from blender.config import DEFAULT_EEVEE_SAMPLES, FPS, HEIGHT, TOTAL_FRAMES, WIDTH

SLUG = "starter"
TOTAL = TOTAL_FRAMES  # 1050 frames = 35.00 s @ 30 fps CFR
EEVEE_SAMPLES = DEFAULT_EEVEE_SAMPLES

F_HOOK = 12
F_MERGE = 195
F_SUNSET = 372
F_STORM = 564
F_ALERT = 750
F_TWIST = F_ALERT
F_REVEAL = 915

SHOTS: list[dict[str, Any]] = [
    {"id": 1, "a": 0, "b": 180, "light": "daylight_vivid", "set": "highway_day", "angle": "through_windshield_quarter", "sun_az": 225, "sun_el": 44},
    {"id": 2, "a": 180, "b": 360, "light": "daylight_vivid", "set": "highway_day", "angle": "high_angle", "sun_az": 210, "sun_el": 48},
    {"id": 3, "a": 360, "b": 555, "light": "dusk_purple_gold", "set": "highway_dusk", "angle": "low_wheel_bumper", "xfade": 6, "sun_az": 4, "sun_el": 7.5},
    {"id": 4, "a": 555, "b": 735, "light": "rain_overcast", "set": "cockpit_rain", "angle": "interior_ots", "wet_road": True, "hud": {"mode": "dashcam", "mph": 48}, "xfade": 4},
    {"id": 5, "a": 735, "b": 885, "light": "rain_overcast", "set": "cockpit_rain", "angle": "dashboard_pov", "wet_road": True, "hud": {"mode": "dashcam", "mph": 62}},
    {"id": 6, "a": 885, "b": TOTAL, "light": "night_warm_spill", "set": "garage_night", "angle": "micro_prop_closeup", "xfade": 6},
]

FLASHES = [
    {"f": 178, "curve": [0.85, 0.55, 0.28, 0.10], "color": "#ffffff"},
    {"f": 553, "curve": [0.90, 0.68, 0.36, 0.14], "color": "#dcebff"},
]

KICKS = [
    [F_SUNSET, 0.14],
    [F_STORM, 0.22],
    [F_ALERT, 0.16],
]

SAMPLE_WORDS = [
    {"w": "HE", "s": 0.2, "e": 0.45}, {"w": "BOUGHT", "s": 0.45, "e": 0.85}, {"w": "THE", "s": 0.85, "e": 1.0},
    {"w": "CHEAPEST", "s": 1.0, "e": 1.5}, {"w": "CAR", "s": 1.5, "e": 1.9},
    {"w": "ON", "s": 2.1, "e": 2.3}, {"w": "THE", "s": 2.3, "e": 2.45}, {"w": "LOT.", "s": 2.45, "e": 2.95},
    {"w": "CLEAR", "s": 6.2, "e": 6.6}, {"w": "SKIES.", "s": 6.6, "e": 7.2},
    {"w": "EMPTY", "s": 7.5, "e": 7.95}, {"w": "HIGHWAY.", "s": 7.95, "e": 8.6},
    {"w": "BY", "s": 12.2, "e": 12.45}, {"w": "SUNSET,", "s": 12.45, "e": 13.05},
    {"w": "ZERO", "s": 13.4, "e": 13.85}, {"w": "BRAKES.", "s": 13.85, "e": 14.6},
    {"w": "THEN", "s": 18.7, "e": 19.0}, {"w": "THE", "s": 19.0, "e": 19.15}, {"w": "RAIN", "s": 19.15, "e": 19.55}, {"w": "HIT.", "s": 19.55, "e": 20.1},
    {"w": "SIXTY-TWO", "s": 24.8, "e": 25.4}, {"w": "MPH.", "s": 25.4, "e": 26.0},
    {"w": "FINAL", "s": 30.2, "e": 30.7}, {"w": "NOTICE.", "s": 30.7, "e": 31.6},
]


def _clamp01(x: float) -> float:
    return max(0.0, min(1.0, x))


def _glide(u: float) -> float:
    x = _clamp01(u)
    return x * x * x * (x * (6.0 * x - 15.0) + 10.0)


def _push_k(f: int, f0: int, rate: float) -> float:
    return math.exp(-rate * max(0, f - f0))


def _dolly(pos, look, k: float, fov: float = 42.0, roll: float = 0.0) -> dict[str, Any]:
    return {
        "pos": (
            look[0] + (pos[0] - look[0]) * k,
            look[1] + (pos[1] - look[1]) * k,
            look[2] + (pos[2] - look[2]) * k,
        ),
        "look": look,
        "fov": fov,
        "roll": roll,
    }


def _mix_cam(a: dict[str, Any], b: dict[str, Any], k: float) -> dict[str, Any]:
    return {
        "pos": tuple(a["pos"][i] + (b["pos"][i] - a["pos"][i]) * k for i in range(3)),
        "look": tuple(a["look"][i] + (b["look"][i] - a["look"][i]) * k for i in range(3)),
        "fov": a["fov"] + (b["fov"] - a["fov"]) * k,
        "roll": a["roll"] + (b["roll"] - a["roll"]) * k,
    }


def cam_at(shot_id: int, f: int) -> dict[str, Any]:
    if shot_id == 1:
        c0 = _dolly((3.35, 4.35, 1.44), (0.05, -0.25, 0.90), _push_k(f, 0, 0.0020), fov=42.0, roll=-0.9)
        if f >= 96:
            c1 = _dolly((2.45, 3.35, 1.34), (-0.15, -0.10, 0.96), _push_k(f, 96, 0.0024), fov=38.0, roll=0.8)
            c = _mix_cam(c0, c1, _glide((f - 96) / 28.0))
        else:
            c = c0
    elif shot_id == 2:
        c = _dolly((-4.8, -5.8, 5.8), (0.2, 1.5, 0.8), _push_k(f, 180, 0.0024), fov=44.0, roll=0.8)
    elif shot_id == 3:
        c0 = _dolly((-0.65, -1.65, 0.98), (0.25, 18.0, 1.48), _push_k(f, 360, 0.0022), fov=47.0, roll=1.1)
        if f >= 465:
            c1 = _dolly((0.15, 0.65, 0.82), (1.35, 14.0, 1.10), _push_k(f, 465, 0.0026), fov=44.0, roll=-1.0)
            c = _mix_cam(c0, c1, _glide((f - 465) / 26.0))
        else:
            c = c0
    elif shot_id == 4:
        c = _dolly((0.04, -1.24, 1.21), (-0.28, 3.0, 0.84), _push_k(f, 555, 0.0018), fov=66.0, roll=-0.5)
    elif shot_id == 5:
        c = _dolly((-0.26, -0.18, 1.12), (-0.18, 5.6, 0.90), _push_k(f, 735, 0.0020), fov=54.0, roll=0.5)
    else:
        c0 = _dolly((-0.38, -0.45, 1.25), (-0.45, 1.45, 0.95), _push_k(f, 885, 0.0019), fov=36.0, roll=-1.0)
        if f >= 955:
            c1 = _dolly((0.35, -2.10, 1.44), (-0.05, 1.35, 1.05), _push_k(f, 955, 0.0021), fov=42.0, roll=0.4)
            c = _mix_cam(c0, c1, _glide((f - 955) / 32.0))
        else:
            c = c0

    # Impact camera shake kicks
    dx = dy = dr = 0.0
    for kf, amp in KICKS:
        k = f - kf
        if 0 <= k < 7:
            s = (-1 if k % 2 else 1) * amp * math.exp(-k * 0.42)
            dx += s * 0.28
            dz = s * 0.18
            dr += s * 2.8
            c["pos"] = (c["pos"][0] + dx, c["pos"][1], c["pos"][2] + dz)
            c["look"] = (c["look"][0] + dx * 0.3, c["look"][1], c["look"][2] + dz * 0.3)
            c["roll"] += dr
    return c


def build_production_sets(root_col, samples: int = EEVEE_SAMPLES) -> dict[str, Any]:
    import bpy  # type: ignore

    from blender.config import ensure_collection
    from blender.environments import (
        add_trees,
        build_desk_micro_props,
        build_highway_road,
        build_instanced_grass,
        build_rain_streaks,
        build_road_sign,
        build_suburban_house,
    )
    from blender.rig_stickman import StickmanRig25D
    from blender.vehicles import build_car_cockpit, build_detailed_car

    cols = {
        "highway_day": ensure_collection("Set_HighwayDay"),
        "highway_dusk": ensure_collection("Set_HighwayDusk"),
        "cockpit_rain": ensure_collection("Set_CockpitRain"),
        "garage_night": ensure_collection("Set_GarageNight"),
    }

    # 1) highway_day
    c_day = cols["highway_day"]
    build_highway_road("DayRoad", collection=c_day, width=14.4, length=180.0, y_start=-35.0, wet_road=False, guardrails=True, streetlamps=True)
    build_instanced_grass("DayGrass", collection=c_day, x_inner=7.9, x_outer=16.5, y_min=-12.0, y_max=40.0, seed=101)
    add_trees(c_day, [(-9.6, -24.0, 1.35), (-11.8, -12.0, 1.25), (-13.5, 4.0, 1.35), (10.2, -26.0, 1.40), (11.6, -12.0, 1.28)], preset="daylight_vivid")
    build_suburban_house("DayHouseL", collection=c_day, location=(-18.5, -24.0, 0.0), rotation_z=math.radians(16))
    day_car = build_detailed_car("DayCar", collection=c_day, color="#c81d25", body_style="sedan", plate_text="DAY-25D", headlight_power=7.5, glass_alpha=0.09)
    day_car.root.location = (0.35, 0.0, 0.0)
    day_car.root.rotation_euler = (0.0, 0.0, math.radians(-10))
    day_driver = StickmanRig25D("DayDriver", collection=c_day, parent=day_car.root, outfit="#1e6ef0", collar="#ffffff", belt="#1a1920", seatbelt=True, hair_style="swept", glasses_on_forehead=True, earbuds=True, scale=0.66, outline_scale=1.25)
    day_pass = StickmanRig25D("DayPass", collection=c_day, parent=day_car.root, outfit="#f59e0b", hoodie=True, seatbelt=True, hair_style="bob", hair_color="#382018", scale=0.63, outline_scale=1.22)

    # 2) highway_dusk
    c_dusk = cols["highway_dusk"]
    build_highway_road("DuskRoad", collection=c_dusk, width=14.8, length=200.0, y_start=-25.0, wet_road=False, guardrails=True, concrete_barriers=True, streetlamps=True, lamps_lit=True)
    build_instanced_grass("DuskGrass", collection=c_dusk, x_inner=8.1, x_outer=16.5, y_min=-6.0, y_max=46.0, color_a="#233d33", color_b="#4b5e39", seed=202)
    add_trees(c_dusk, [(-11.8, 10.0, 1.38), (-14.2, 24.0, 1.65), (11.8, 12.0, 1.40), (14.0, 26.0, 1.68)], preset="dusk_purple_gold")
    sign = build_road_sign("DuskExit", collection=c_dusk, header="EXIT 42", main="PACIFIC HWY", sub="WEST • 1/2 MILE ↑")
    sign.location = (0.0, 34.0, 0.0)
    dusk_car = build_detailed_car("DuskCar", collection=c_dusk, color="#143884", body_style="coupe", plate_text="DUSK-77", headlight_power=26.0, taillight_power=42.0, headlight_beams=True, glass_alpha=0.20)
    dusk_car.root.location = (1.65, 5.2, 0.0)
    dusk_driver = StickmanRig25D("DuskDriver", collection=c_dusk, parent=dusk_car.root, outfit="#e63946", hair_style="spiky", glasses_on_forehead=True, scale=0.64)
    dusk_opp = build_detailed_car("DuskOpp", collection=c_dusk, color="#b8242e", body_style="sedan", plate_text="SUN-99", headlight_power=38.0, headlight_beams=True)
    dusk_opp.root.location = (-2.35, 16.5, 0.0)
    dusk_opp.root.rotation_euler = (0.0, 0.0, math.radians(178))

    # 3) cockpit_rain
    c_rain = cols["cockpit_rain"]
    build_highway_road("RainRoad", collection=c_rain, width=15.0, length=190.0, y_start=-20.0, wet_road=True, guardrails=True, sound_walls=True, streetlamps=True, lamps_lit=True)
    add_trees(c_rain, [(-12.2, 14.0, 1.45), (-13.8, 30.0, 1.70), (12.2, 16.0, 1.50), (13.8, 32.0, 1.75)], preset="rain_overcast")
    cockpit = build_car_cockpit("RainCockpit", collection=c_rain, mph=48.0, rpm=2450.0, screen_title="WET ROAD", screen_subtitle="0.6 MI • SLOW DOWN", screen_mode="alert", rain_drops=True, glass_alpha=0.14)
    rain_driver = StickmanRig25D("RainDriver", collection=c_rain, parent=cockpit.root, outfit="#e85d2a", collar="#f4f6fa", seatbelt=True, hair_style="parted", glasses_on_forehead=True, earbuds=True, scale=0.62, outline_scale=1.18)
    lead_rain = build_detailed_car("RainLead", collection=c_rain, color="#232b3a", body_style="suv", plate_text="WET-404", taillight_power=48.0)
    lead_rain.root.location = (0.10, 14.5, 0.0)
    build_rain_streaks("RainStreaks", collection=c_rain, count=380, center=(0.0, 14.0, 3.4), span=(16.0, 20.0, 8.0), opacity=0.14)

    # 4) garage_night
    c_night = cols["garage_night"]
    build_desk_micro_props("GarageProps", collection=c_night, location=(0.0, 1.5, 0.0))
    night_hero = StickmanRig25D("NightHero", collection=c_night, outfit="#1e3a5f", suit=True, tie="#d62828", belt=True, hair_style="swept", glasses=True, hand_prop={"side": "R", "kind": "coffee"}, scale=0.95)

    cam_data = bpy.data.cameras.new("MainCam")
    cam_data.sensor_fit = "VERTICAL"
    cam_data.sensor_height = 24.0
    cam_data.lens_unit = "FOV"
    cam_data.clip_start = 0.1
    cam_data.clip_end = 1000.0
    cam_obj = bpy.data.objects.new("MainCam", cam_data)
    bpy.context.scene.collection.objects.link(cam_obj)
    bpy.context.scene.camera = cam_obj

    return {
        "cols": cols,
        "cam": cam_obj,
        "last_light": None,
        "day_car": day_car,
        "day_driver": day_driver,
        "day_pass": day_pass,
        "dusk_car": dusk_car,
        "dusk_opp": dusk_opp,
        "dusk_driver": dusk_driver,
        "cockpit": cockpit,
        "rain_driver": rain_driver,
        "night_hero": night_hero,
    }


def update_production_frame(state: dict[str, Any], shot: dict[str, Any], f: int, samples: int = EEVEE_SAMPLES) -> None:
    import bpy  # type: ignore
    from mathutils import Vector  # type: ignore

    from blender.lighting_presets import apply_lighting_preset

    set_id = shot["set"]
    for k, col in state["cols"].items():
        col.hide_render = (k != set_id)
        col.hide_viewport = (k != set_id)

    light = shot["light"]
    light_key = (light, shot.get("sun_az"), shot.get("sun_el"))  # sun overrides must retrigger the preset
    if state["last_light"] != light_key:
        warm_pos = (0.0, 1.85, 2.1) if light == "night_warm_spill" else None
        warm_e = 260.0 if light == "night_warm_spill" else 0.0
        apply_lighting_preset(
            bpy.context.scene,
            light,
            samples=samples,
            sun_az_override_deg=shot.get("sun_az"),
            sun_el_override_deg=shot.get("sun_el"),
            warm_spill_pos=warm_pos,
            warm_spill_energy=warm_e,
        )
        state["last_light"] = light_key

    c = cam_at(int(shot["id"]), f)
    cam = state["cam"]
    cam.data.angle = math.radians(c["fov"])
    cam.location = c["pos"]
    direction = (Vector(c["look"]) - Vector(c["pos"])).normalized()
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    if abs(c["roll"]) > 1e-4:
        cam.rotation_euler.rotate_axis("Z", math.radians(c["roll"]))

    blink = 1.0 if (f % 95 >= 91) else 0.0
    if set_id == "highway_day":
        car = state["day_car"]
        car.set_wheel_spin(f * 0.26)
        ds = car.driver_seat_pos
        sc = 0.66
        dy = ds[2] + 0.03 + math.sin(f * 0.45) * 0.006
        state["day_driver"].pose(
            pos=(ds[0], ds[1], dy),
            mode="seated",
            lean=0.05,
            head_yaw=math.radians(-22 + math.sin(f * 0.06) * 4.0),
            expr="grin" if f > 96 else "smug",
            look_x=-0.25,
            blink=blink,
            mouth_open=0.25 + 0.25 * math.sin(f * 0.6) if 20 < f < 140 else 0.0,
            hand_l=((car.wheel_grip_l[0] - ds[0]) / sc, (car.wheel_grip_l[1] - ds[1]) / sc, (car.wheel_grip_l[2] - dy) / sc),
            hand_r=((car.wheel_grip_r[0] - ds[0]) / sc, (car.wheel_grip_r[1] - ds[1]) / sc, (car.wheel_grip_r[2] - dy) / sc),
        )
        ps = car.passenger_seat_pos
        state["day_pass"].pose(pos=(ps[0], ps[1], ps[2] + 0.03), mode="seated", expr="grin", blink=blink)
    elif set_id == "highway_dusk":
        state["dusk_car"].set_wheel_spin(f * 0.48)
        state["dusk_opp"].set_wheel_spin(f * 0.52)
        ds = state["dusk_car"].driver_seat_pos
        state["dusk_driver"].pose(pos=(ds[0], ds[1], ds[2] + 0.02), mode="seated", expr="focused", blink=blink)
    elif set_id == "cockpit_rain":
        ck = state["cockpit"]
        ck.set_wiper_phase((f * 0.024) % 1.0)
        ck.set_steer(math.radians(-5 + math.sin(f * 0.14) * 5.0))
        cs = ck.driver_seat_pos
        csc = 0.62
        cy = cs[2] + 0.11 + math.sin(f * 0.7) * 0.006
        state["rain_driver"].pose(
            pos=(cs[0], cs[1] + 0.06, cy),
            mode="seated",
            lean=0.07,
            head_yaw=math.radians(-124 + math.sin(f * 0.08) * 5.0),
            head_roll=math.radians(-4),
            expr="shock" if f >= 735 else "nervous",
            look_x=-0.25,
            sweat=True,
            blink=blink,
            hand_l=((ck.wheel_grip_l[0] - cs[0]) / csc, (ck.wheel_grip_l[1] - (cs[1] + 0.06)) / csc, (ck.wheel_grip_l[2] - cy) / csc),
            hand_r=((ck.wheel_grip_r[0] - cs[0]) / csc, (ck.wheel_grip_r[1] - (cs[1] + 0.06)) / csc, (ck.wheel_grip_r[2] - cy) / csc),
        )
    elif set_id == "garage_night":
        state["night_hero"].pose(
            pos=(0.05, 0.85, 0.0),
            yaw=math.radians(8 + math.sin(f * 0.04) * 3.0),
            mode="stand",
            expr="pained" if f > 955 else "suspicious",
            sweat=True,
            blink=blink,
            hand_r=(0.24, 0.28, 0.42 + math.sin(f * 0.08) * 0.03),
            hand_l=(-0.24, 0.16, 0.10),
        )
