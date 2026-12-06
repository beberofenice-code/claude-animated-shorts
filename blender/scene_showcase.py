"""Render the 3 mandatory 720x1280 EEVEE Next verification stills into test_renders/:
  1) test_renders/blender_daylight_cockpit.jpg
  2) test_renders/blender_dusk_highway.jpg
  3) test_renders/blender_rain_wetroad.jpg

Usage:
  ./tools/blender/blender -b -P blender/scene_showcase.py -- --samples 16
"""
from __future__ import annotations

import argparse
import math
import sys
from pathlib import Path

import bpy  # type: ignore
from mathutils import Vector  # type: ignore

REPO_ROOT = Path(__file__).resolve().parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from blender.config import DEFAULT_EEVEE_SAMPLES, HEIGHT, WIDTH, clear_scene, ensure_collection, link_object  # noqa: E402
from blender.environments import (  # noqa: E402
    add_trees,
    build_highway_road,
    build_instanced_grass,
    build_rain_streaks,
    build_road_sign,
    build_suburban_house,
)
from blender.lighting_presets import apply_lighting_preset  # noqa: E402
from blender.materials import assert_no_world_outlines  # noqa: E402
from blender.overlays import apply_overlay_subprocess  # noqa: E402
from blender.rig_stickman import StickmanRig25D  # noqa: E402
from blender.vehicles import build_car_cockpit, build_detailed_car  # noqa: E402


def create_camera(
    name: str,
    pos: tuple[float, float, float],
    look_at: tuple[float, float, float],
    fov_deg: float = 42.0,
    roll_deg: float = 0.0,
    dof_target: tuple[float, float, float] | None = None,
    dof_fstop: float = 4.0,
    collection=None,
):
    cam_data = bpy.data.cameras.new(name)
    cam_data.sensor_fit = "VERTICAL"
    cam_data.sensor_height = 24.0
    cam_data.lens_unit = "FOV"
    cam_data.angle = math.radians(fov_deg)
    cam_data.clip_start = 0.1
    cam_data.clip_end = 1000.0
    if dof_target is not None:
        cam_data.dof.use_dof = True
        cam_data.dof.focus_distance = (Vector(dof_target) - Vector(pos)).length
        cam_data.dof.aperture_fstop = dof_fstop

    cam_obj = bpy.data.objects.new(name, cam_data)
    link_object(cam_obj, collection)
    cam_obj.location = pos
    direction = (Vector(look_at) - Vector(pos)).normalized()
    quat = direction.to_track_quat("-Z", "Y")
    cam_obj.rotation_euler = quat.to_euler()
    if abs(roll_deg) > 1e-4:
        cam_obj.rotation_euler.rotate_axis("Z", math.radians(roll_deg))
    bpy.context.scene.camera = cam_obj
    return cam_obj


def _render_to_file(out_path: Path, samples: int) -> None:
    scene = bpy.context.scene
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 94
    scene.render.filepath = str(out_path)
    assert_no_world_outlines(bpy.data.objects)
    bpy.ops.render.render(write_still=True)
    print(f"[scene_showcase] Rendered {out_path} ({samples} EEVEE Next samples)")


def build_and_render_daylight_cockpit(out_dir: Path, samples: int) -> Path:
    clear_scene()
    col = ensure_collection("DaylightScene")
    apply_lighting_preset(
        bpy.context.scene,
        "daylight_vivid",
        collection=col,
        samples=samples,
        hdri_rot_override_deg=145.0,
        sun_az_override_deg=225.0,
        sun_el_override_deg=44.0,
    )

    build_highway_road(
        name="DayHighway",
        collection=col,
        width=14.4,
        length=180.0,
        y_start=-35.0,
        wet_road=False,
        guardrails=True,
        concrete_barriers=False,
        streetlamps=True,
        lamps_lit=False,
        lamp_spacing=26.0,
    )
    build_instanced_grass(
        name="DayGrass",
        collection=col,
        x_inner=7.9,
        x_outer=25.0,
        y_min=-12.0,
        y_max=40.0,
        distance_min=0.45,
        density_max=5.5,
        seed=101,
    )
    add_trees(
        col,
        [
            (-9.6, -24.0, 1.35),
            (-11.8, -12.0, 1.25),
            (-13.5, 4.0, 1.35),
            (-11.8, 18.0, 1.25),
            (10.2, -26.0, 1.40),
            (11.6, -12.0, 1.28),
            (13.2, 6.0, 1.35),
        ],
        preset="daylight_vivid",
    )
    build_suburban_house("DayHouseL1", collection=col, location=(-18.5, -24.0, 0.0), rotation_z=math.radians(16), wall_tint="#f2e6d0")
    build_suburban_house("DayHouseR1", collection=col, location=(19.5, -28.0, 0.0), rotation_z=math.radians(-18), wall_tint="#d8e3ed", roof_color="#495a72")

    # Hero glossy crimson clearcoat sedan facing +Y (angled cleanly so 3/4 camera sees grille + alloys + windshield)
    car = build_detailed_car(
        name="HeroSedan",
        collection=col,
        color="#c81d25",
        body_style="sedan",
        rim_color="#eef3fa",
        caliper_color="#f5b800",
        plate_text="DAY-25D",
        headlights_on=True,
        headlight_power=12.0,
        taillight_power=12.0,
        glass_alpha=0.09,
        mph=36.0,
    )
    car.root.location = (0.35, 0.0, 0.0)
    car.root.rotation_euler = (0.0, 0.0, math.radians(-10))
    car.set_front_steer(math.radians(-14))

    # Outlined 2.5D driver inside left seat (-0.38) looking slightly toward front-right camera
    driver = StickmanRig25D(
        "DayDriver",
        collection=col,
        parent=car.root,
        outfit="#1e6ef0",
        collar="#ffffff",
        belt="#1a1920",
        buckle_color="#f2c144",
        seatbelt=True,
        hair_style="swept",
        hair_color="#1a1412",
        glasses_on_forehead=True,
        earbuds=True,
        scale=0.66,
        outline_scale=1.25,
    )
    ds = car.driver_seat_pos
    sc = 0.66
    dy = ds[2] + 0.03
    driver.pose(
        pos=(ds[0], ds[1], dy),
        mode="seated",
        lean=0.05,
        head_yaw=math.radians(-22),
        head_roll=math.radians(4),
        expr="smug",
        look_x=-0.25,
        hand_l=((car.wheel_grip_l[0] - ds[0]) / sc, (car.wheel_grip_l[1] - ds[1]) / sc, (car.wheel_grip_l[2] - dy) / sc),
        hand_r=((car.wheel_grip_r[0] - ds[0]) / sc, (car.wheel_grip_r[1] - ds[1]) / sc, (car.wheel_grip_r[2] - dy) / sc),
    )

    # Companion passenger grinning cleanly through windshield
    passenger = StickmanRig25D(
        "DayPass",
        collection=col,
        parent=car.root,
        outfit="#f59e0b",
        hoodie=True,
        seatbelt=True,
        hair_style="bob",
        hair_color="#382018",
        scale=0.63,
        outline_scale=1.22,
    )
    ps = car.passenger_seat_pos
    passenger.pose(
        pos=(ps[0], ps[1], ps[2] + 0.03),
        mode="seated",
        lean=0.04,
        head_yaw=math.radians(-14),
        head_roll=math.radians(-4),
        expr="grin",
        look_x=-0.20,
    )

    # Opposing green SUV down the highway
    opp_car = build_detailed_car(
        name="OppSUV",
        collection=col,
        color="#1b9e68",
        body_style="suv",
        plate_text="HWY-09",
        headlights_on=True,
        headlight_power=7.0,
        glass_alpha=0.14,
    )
    opp_car.root.location = (-3.4, -20.0, 0.0)
    opp_car.root.rotation_euler = (0.0, 0.0, 0.0)

    # Through-windshield 3/4 front-quarter camera showing wheels, closed hardtop roof, driver & trees/houses behind
    create_camera(
        "DayCam",
        pos=(3.35, 4.35, 1.44),
        look_at=(0.05, -0.25, 0.90),
        fov_deg=42.0,
        roll_deg=-0.9,
        dof_target=(0.15, 0.30, 0.96),
        dof_fstop=5.0,
        collection=col,
    )

    out_path = out_dir / "blender_daylight_cockpit.jpg"
    _render_to_file(out_path, samples)
    return out_path


def build_and_render_dusk_highway(out_dir: Path, samples: int) -> Path:
    clear_scene()
    col = ensure_collection("DuskScene")
    apply_lighting_preset(
        bpy.context.scene,
        "dusk_purple_gold",
        collection=col,
        samples=samples,
        hdri_rot_override_deg=178.0,
        sun_az_override_deg=4.0,
        sun_el_override_deg=7.5,
    )

    build_highway_road(
        name="DuskHighway",
        collection=col,
        width=14.8,
        length=200.0,
        y_start=-25.0,
        wet_road=False,
        guardrails=True,
        concrete_barriers=True,
        streetlamps=True,
        lamps_lit=True,
        lamp_color="#ffb85c",
        lamp_spacing=24.0,
    )
    build_instanced_grass(
        name="DuskGrass",
        collection=col,
        x_inner=8.1,
        x_outer=16.5,
        y_min=-6.0,
        y_max=46.0,
        distance_min=0.48,
        density_max=4.5,
        color_a="#233d33",
        color_b="#4b5e39",
        seed=202,
    )
    add_trees(
        col,
        [
            (-11.8, 10.0, 1.38),
            (-14.2, 24.0, 1.65),
            (-12.0, 40.0, 1.50),
            (-16.0, 56.0, 1.80),
            (11.8, 12.0, 1.40),
            (14.0, 26.0, 1.68),
            (12.2, 42.0, 1.52),
            (16.2, 58.0, 1.85),
        ],
        preset="dusk_purple_gold",
    )

    sign = build_road_sign(
        name="DuskExitGantry",
        collection=col,
        header="EXIT 42",
        main="PACIFIC HWY",
        sub="WEST  •  1/2 MILE  ↑",
        bg_color="#0e6641",
        gantry=True,
    )
    sign.location = (0.0, 34.0, 0.0)

    # Hero sapphire coupe in right-center lane showing full blazing ruby taillight bar + driver silhouette inside
    hero_car = build_detailed_car(
        name="DuskHeroCoupe",
        collection=col,
        color="#102960",
        body_style="coupe",
        rim_color="#e8eef8",
        caliper_color="#ff332b",
        plate_text="DUSK-77",
        headlights_on=True,
        headlight_power=26.0,
        taillight_power=26.0,
        headlight_beams=True,
        glass_alpha=0.22,
    )
    hero_car.root.location = (1.22, 4.9, 0.0)
    hero_car.root.rotation_euler = (0.0, 0.0, math.radians(-2))

    dusk_driver = StickmanRig25D(
        "DuskDriver",
        collection=col,
        parent=hero_car.root,
        outfit="#e63946",
        hair_style="spiky",
        hair_color="#1b161b",
        glasses_on_forehead=True,
        scale=0.64,
        outline_scale=1.15,
    )
    ds = hero_car.driver_seat_pos
    dusk_driver.pose(pos=(ds[0], ds[1], ds[2] + 0.02), mode="seated", expr="focused", head_yaw=math.radians(8))

    # Opposing crimson sedan in left lane with blazing HDR LED headlights + spotlight beams
    opp_car = build_detailed_car(
        name="DuskOppSedan",
        collection=col,
        color="#9e1e26",
        body_style="sedan",
        plate_text="SUN-99",
        headlights_on=True,
        headlight_power=28.0,
        taillight_power=16.0,
        headlight_beams=True,
        glass_alpha=0.26,
    )
    opp_car.root.location = (-2.35, 16.5, 0.0)
    opp_car.root.rotation_euler = (0.0, 0.0, math.radians(178))

    # Lead dark-charcoal SUV further ahead so red LED taillights pop against sleek dark metal
    lead_car = build_detailed_car(
        name="DuskLeadSUV",
        collection=col,
        color="#283446",
        body_style="suv",
        plate_text="HWY-88",
        headlights_on=True,
        headlight_power=20.0,
        taillight_power=28.0,
        glass_alpha=0.28,
    )
    lead_car.root.location = (2.15, 25.0, 0.0)

    # Low rear-quarter highway chase camera looking down +Y toward purple-gold sunset & Exit 42 gantry
    create_camera(
        "DuskCam",
        pos=(-0.38, -2.55, 1.12),
        look_at=(0.55, 16.0, 1.38),
        fov_deg=48.0,
        roll_deg=1.1,
        dof_target=(1.2, 5.2, 0.95),
        dof_fstop=4.2,
        collection=col,
    )

    raw_path = out_dir / ".tmp_dusk_raw.jpg"
    final_path = out_dir / "blender_dusk_highway.jpg"
    _render_to_file(raw_path, samples)
    apply_overlay_subprocess({
        "width": WIDTH,
        "height": HEIGHT,
        "base_image_path": str(raw_path),
        "out_path": str(final_path),
        "caption_text": "ZERO BRAKES.",
        "caption_bottom_pct": 14.0,
    })
    raw_path.unlink(missing_ok=True)
    return final_path


def build_and_render_rain_wetroad(out_dir: Path, samples: int) -> Path:
    clear_scene()
    col = ensure_collection("RainScene")
    apply_lighting_preset(
        bpy.context.scene,
        "rain_overcast",
        collection=col,
        samples=samples,
        hdri_rot_override_deg=95.0,
        sun_az_override_deg=140.0,
        sun_el_override_deg=32.0,
    )

    build_highway_road(
        name="RainHighway",
        collection=col,
        width=15.0,
        length=190.0,
        y_start=-20.0,
        wet_road=True,
        guardrails=True,
        concrete_barriers=False,
        sound_walls=True,
        streetlamps=True,
        lamps_lit=True,
        lamp_color="#ffd088",
        lamp_spacing=20.0,
    )
    add_trees(
        col,
        [
            (-12.2, 14.0, 1.45),
            (-13.8, 30.0, 1.70),
            (-12.5, 46.0, 1.60),
            (12.2, 16.0, 1.50),
            (13.8, 32.0, 1.75),
            (12.5, 50.0, 1.65),
        ],
        preset="rain_overcast",
    )

    # Detailed interior cockpit with rain-beaded glass, animated wipers, glowing gauges & WET ROAD screen
    cockpit = build_car_cockpit(
        name="RainCockpit",
        collection=col,
        hood_color="#1a3058",
        dash_color="#161b25",
        seat_color="#252b38",
        mph=48.0,
        rpm=2450.0,
        gear="D",
        gauge_accent="#3ce8ff",
        screen_title="WET ROAD",
        screen_subtitle="0.6 MI • SLOW DOWN",
        screen_clock="18:42",
        screen_mode="alert",
        rain_drops=True,
        glass_alpha=0.14,
        dome_light_energy=24.0,
        hide_passenger_seat=True,
    )
    cockpit.set_steer(math.radians(-6))
    cockpit.set_wiper_phase(0.32)

    # Outlined 2.5D driver seated on left (-0.38) framed cleanly in left-third glancing toward center-right
    rain_driver = StickmanRig25D(
        "RainDriver",
        collection=col,
        parent=cockpit.root,
        outfit="#e85d2a",
        collar="#f4f6fa",
        seatbelt=True,
        hair_style="parted",
        hair_color="#201919",
        glasses_on_forehead=True,
        earbuds=True,
        scale=0.62,
        outline_scale=1.18,
    )
    cs = cockpit.driver_seat_pos
    csc = 0.62
    cy = cs[2] + 0.11
    rain_driver.pose(
        pos=(cs[0], cs[1] + 0.06, cy),
        mode="seated",
        lean=0.07,
        head_yaw=math.radians(-124),
        head_pitch=math.radians(-2),
        head_roll=math.radians(-4),
        expr="nervous",
        look_x=-0.25,
        sweat=True,
        hand_l=((cockpit.wheel_grip_l[0] - cs[0]) / csc, (cockpit.wheel_grip_l[1] - (cs[1] + 0.06)) / csc, (cockpit.wheel_grip_l[2] - cy) / csc),
        hand_r=((cockpit.wheel_grip_r[0] - cs[0]) / csc, (cockpit.wheel_grip_r[1] - (cs[1] + 0.06)) / csc, (cockpit.wheel_grip_r[2] - cy) / csc),
    )

    # Lead vehicles ahead with bright HDR ruby taillights reflecting across the wet puddle asphalt
    lead1 = build_detailed_car(
        name="RainLeadSUV",
        collection=col,
        color="#232b3a",
        body_style="suv",
        plate_text="WET-404",
        headlights_on=True,
        headlight_power=20.0,
        taillight_power=38.0,
        glass_alpha=0.28,
    )
    lead1.root.location = (-1.15, 15.0, 0.0)

    lead2 = build_detailed_car(
        name="RainLeadSedan",
        collection=col,
        color="#8e2228",
        body_style="sedan",
        plate_text="R-812",
        headlights_on=True,
        headlight_power=18.0,
        taillight_power=34.0,
        glass_alpha=0.28,
    )
    lead2.root.location = (2.15, 20.5, 0.0)

    opp = build_detailed_car(
        name="RainOppSedan",
        collection=col,
        color="#6a7788",
        body_style="sedan",
        plate_text="ON-21",
        headlights_on=True,
        headlight_power=28.0,
        taillight_power=16.0,
        headlight_beams=True,
        glass_alpha=0.28,
    )
    opp.root.location = (-4.45, 20.5, 0.0)
    opp.root.rotation_euler = (0.0, 0.0, math.radians(180))

    # Subtle translucent diagonal rain streaks strictly outside the windshield (y >= 3.0m)
    build_rain_streaks(
        name="RainAtmosphere",
        collection=col,
        count=380,
        center=(0.0, 14.0, 3.4),
        span=(16.0, 20.0, 8.0),
        tilt_rad=0.22,
        opacity=0.14,
        seed=909,
    )

    # Interior rear-seat panoramic OTS cockpit camera framing stickman driver + gauges + WET ROAD screen + wet highway
    create_camera(
        "RainCam",
        pos=(0.04, -1.24, 1.21),
        look_at=(-0.28, 3.0, 0.84),
        fov_deg=66.0,
        roll_deg=-0.5,
        collection=col,
    )

    raw_path = out_dir / ".tmp_rain_raw.jpg"
    final_path = out_dir / "blender_rain_wetroad.jpg"
    _render_to_file(raw_path, samples)
    apply_overlay_subprocess({
        "width": WIDTH,
        "height": HEIGHT,
        "base_image_path": str(raw_path),
        "out_path": str(final_path),
        "hud": {
            "enabled": True,
            "mode": "dashcam",
            "mph": 48,
            "timestamp": "2026/11/14  18:42:18",
            "rec_on": True,
        },
    })
    raw_path.unlink(missing_ok=True)
    return final_path


def main() -> None:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out-dir", default=str(REPO_ROOT / "test_renders"))
    ap.add_argument("--samples", type=int, default=DEFAULT_EEVEE_SAMPLES)
    ap.add_argument("--only", default="", help="Optional single still: daylight | dusk | rain")
    args = ap.parse_args(argv)

    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    targets = [args.only] if args.only else ["daylight", "dusk", "rain"]
    if "daylight" in targets:
        build_and_render_daylight_cockpit(out_dir, args.samples)
    if "dusk" in targets:
        build_and_render_dusk_highway(out_dir, args.samples)
    if "rain" in targets:
        build_and_render_rain_wetroad(out_dir, args.samples)


if __name__ == "__main__":
    main()
