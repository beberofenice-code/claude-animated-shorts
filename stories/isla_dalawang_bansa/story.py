"""'Ang Isla na May Dalawang Magkaibang Bansa' — Blender 4.2+ EEVEE Next hybrid 2.5D short.

Saint Martin / Sint Maarten: a 87 km² Caribbean island split between France and the Netherlands
since the Treaty of Concordia (1648). Present-day tourists drive across the sign-only border,
intercut with the local legend of the Frenchman (wine) and the Dutchman (gin) who walked the
coast in opposite directions to draw the line.

Locked spec: 720x1280, 1050 frames (35.0 s) @ 30 fps CFR, 16 EEVEE Next samples.
Shot grammar: through_windshield_quarter -> high_angle -> low_wheel_bumper -> micro_prop_closeup
              -> dashboard_pov -> interior_ots (no consecutive repeats, 6 distinct angles).
"""
from __future__ import annotations

import math
from typing import Any

from blender.config import DEFAULT_EEVEE_SAMPLES, FPS, HEIGHT, TOTAL_FRAMES, WIDTH

SLUG = "isla_dalawang_bansa"
TOTAL = TOTAL_FRAMES  # 1050 frames = 35.00 s @ 30 fps CFR
EEVEE_SAMPLES = DEFAULT_EEVEE_SAMPLES

# Story beats (frames) — exported as timeline events for SFX/music cues
F_HOOK = 12
F_BORDER_CROSS = 311      # car passes between the two flags
F_FLASH_LEGEND = 378      # white-gold flash into the 1648 legend
F_SPLIT = 470             # the two walkers separate
F_SNORE = 745             # reveal of the sleeping Dutchman
F_IMPACT_PRESENT = 800    # snap back to present-day cockpit
F_SIGN = 988              # roadside border sign passes the window

Y_BORDER = 62.0
CAR_X = 1.8
CAR_SPEED = 0.27          # m / frame (~29 km/h island road)
WALK_SPEED = 0.022        # m / frame (legend walkers)

SHOTS: list[dict[str, Any]] = [
    {"id": 1, "a": 0, "b": 195, "light": "daylight_vivid", "set": "coast_drive", "angle": "through_windshield_quarter", "sun_az": 225, "sun_el": 44},
    {"id": 2, "a": 195, "b": 380, "light": "daylight_vivid", "set": "coast_drive", "angle": "high_angle", "sun_az": 205, "sun_el": 50, "xfade": 4},
    {"id": 3, "a": 380, "b": 690, "light": "dusk_purple_gold", "set": "beach", "angle": "low_wheel_bumper", "sun_az": 350, "sun_el": 6.5},
    {"id": 4, "a": 690, "b": 800, "light": "night_warm_spill", "set": "beach", "angle": "micro_prop_closeup", "sun_az": 320, "sun_el": 30, "xfade": 6},
    {"id": 5, "a": 800, "b": 960, "light": "daylight_vivid", "set": "coast_pov", "angle": "dashboard_pov", "sun_az": 150, "sun_el": 52},
    {"id": 6, "a": 960, "b": TOTAL, "light": "daylight_vivid", "set": "coast_pov", "angle": "interior_ots", "sun_az": 150, "sun_el": 52, "xfade": 4},
]

FLASHES = [
    {"f": 378, "curve": [0.88, 0.60, 0.30, 0.10], "color": "#ffe9b8"},
    {"f": 798, "curve": [0.85, 0.55, 0.26, 0.08], "color": "#ffffff"},
]

KICKS = [
    [F_IMPACT_PRESENT, 0.15],
]

SAMPLE_WORDS: list[dict[str, Any]] = []

SET_COLS = {
    "coast_drive": ("coast", "coast_car"),
    "coast_pov": ("coast", "coast_cockpit"),
    "beach": ("beach",),
}


# ----------------------------------------------------------------------------- camera helpers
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
        "look": tuple(look),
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


def _offset(c: dict[str, Any], dx: float, dy: float) -> dict[str, Any]:
    c["pos"] = (c["pos"][0] + dx, c["pos"][1] + dy, c["pos"][2])
    c["look"] = (c["look"][0] + dx, c["look"][1] + dy, c["look"][2])
    return c


def car_y(shot_id: int, f: int) -> float:
    """World Y of the tourists' car (drives +Y along the coast road)."""
    if shot_id == 1:
        return -22.0 + CAR_SPEED * f
    if shot_id == 2:
        return -22.0 + CAR_SPEED * f  # continuous: y=30.65 at f=195, crosses Y_BORDER at f~311
    if shot_id == 5:
        return 30.0 + CAR_SPEED * (f - 800)
    if shot_id == 6:
        return 30.0 + CAR_SPEED * (f - 800)  # y=73.2 at f=960, sign already passing
    return 0.0


def walker_x(f: int) -> float:
    """Separation of each legend walker from the start point (both start at f=380, back to back)."""
    return WALK_SPEED * max(0, f - 390)


def cam_at(shot_id: int, f: int) -> dict[str, Any]:
    if shot_id == 1:
        cy = car_y(1, f)
        c0 = _dolly((3.55, 4.85, 1.56), (-0.05, -0.20, 0.92), _push_k(f, 0, 0.0020), fov=42.0, roll=-0.9)
        if f >= 100:
            c1 = _dolly((2.65, 3.70, 1.38), (-0.25, -0.05, 0.98), _push_k(f, 100, 0.0024), fov=38.0, roll=0.8)
            c = _mix_cam(c0, c1, _glide((f - 100) / 30.0))
        else:
            c = c0
        c = _offset(c, CAR_X, cy)
    elif shot_id == 2:
        # Elevated crane above the left verge, looking down the road at the border flags + sign
        c = _dolly((-13.5, 30.0, 12.8), (0.6, Y_BORDER + 1.0, 0.5), _push_k(f, 195, 0.0021), fov=52.0, roll=0.7)
    elif shot_id == 3:
        # Low beach tracking: both walkers split from the start post, then glide to follow the Frenchman
        c0 = _dolly((0.0, -7.2, 0.62), (0.0, 0.6, 0.95), _push_k(f, 380, 0.0019), fov=50.0, roll=1.0)
        if f >= 430:
            fx = -0.45 - walker_x(f)
            c1 = _dolly((fx - 4.2, -4.4, 0.70), (fx + 0.30, 0.30, 0.90), _push_k(f, 430, 0.0018), fov=48.0, roll=-1.1)
            c = _mix_cam(c0, c1, _glide((f - 430) / 45.0))
        else:
            c = c0
    elif shot_id == 4:
        # Micro insert on the dropped gin bottle -> glide reveal to the snoring Dutchman under the tree
        c0 = _dolly((0.88, -0.47, 0.31), (0.74, 0.0, 0.07), _push_k(f, 690, 0.0020), fov=40.0, roll=-2.0)
        if f >= 722:
            c1 = _dolly((1.75, -2.70, 1.05), (0.0, 0.55, 0.62), _push_k(f, 722, 0.0021), fov=44.0, roll=1.0)
            c = _mix_cam(c0, c1, _glide((f - 722) / 38.0))
        else:
            c = c0
    elif shot_id == 5:
        cy = car_y(5, f)
        c = _dolly((-0.32, -0.30, 1.14), (-0.08, 1.10, 0.86), _push_k(f, 800, 0.0020), fov=56.0, roll=0.5)
        c = _offset(c, CAR_X, cy)
    else:
        cy = car_y(6, f)
        c0 = _dolly((0.02, -1.32, 1.33), (0.0, 0.40, 0.92), _push_k(f, 960, 0.0019), fov=68.0, roll=-0.6)
        if f >= 1000:
            c1 = _dolly((0.12, -1.18, 1.28), (0.22, 0.45, 0.96), _push_k(f, 1000, 0.0021), fov=62.0, roll=0.6)
            c = _mix_cam(c0, c1, _glide((f - 1000) / 30.0))
        else:
            c = c0
        c = _offset(c, CAR_X, cy)

    # Impact camera shake kicks
    for kf, amp in KICKS:
        k = f - kf
        if 0 <= k < 7:
            s = (-1 if k % 2 else 1) * amp * math.exp(-k * 0.42)
            dx = s * 0.28
            dz = s * 0.18
            c["pos"] = (c["pos"][0] + dx, c["pos"][1], c["pos"][2] + dz)
            c["look"] = (c["look"][0] + dx * 0.3, c["look"][1], c["look"][2] + dz * 0.3)
            c["roll"] += s * 2.8
    return c


# ----------------------------------------------------------------------------- world builders (PBR only, zero outlines)
def _make_ocean_material(name: str):
    import bpy  # type: ignore

    from blender.config import hex_to_linear

    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (600, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (300, 0)
    bsdf.inputs["Roughness"].default_value = 0.045
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Coat Weight"].default_value = 0.6
    bsdf.inputs["Coat Roughness"].default_value = 0.03
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = nt.nodes.new("ShaderNodeTexCoord")
    tc.location = (-900, 0)
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.location = (-700, 0)
    mapping.inputs["Scale"].default_value = (0.9, 0.9, 0.9)
    nt.links.new(tc.outputs["Object"], mapping.inputs["Vector"])

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.name = "OceanNoise"
    noise.noise_dimensions = "4D"
    noise.inputs["Scale"].default_value = 2.6
    noise.inputs["Detail"].default_value = 5.0
    noise.inputs["Roughness"].default_value = 0.55
    noise.location = (-480, 0)
    nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.14
    bump.inputs["Distance"].default_value = 0.025
    bump.location = (-120, -220)
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.location = (-200, 200)
    ramp.color_ramp.elements[0].position = 0.35
    ramp.color_ramp.elements[0].color = hex_to_linear("#0b5f78")
    ramp.color_ramp.elements[1].position = 0.75
    ramp.color_ramp.elements[1].color = hex_to_linear("#2bb3b1")
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def _build_ocean(name: str, collection, location, size=(300.0, 420.0)):
    import bpy  # type: ignore

    from blender.config import link_object, set_smooth
    from blender.environments import _box

    sea = _box(f"{name}_Sea", size[0], size[1], 0.06)
    sea.data.materials.append(_make_ocean_material(f"{name}_OceanMat"))
    set_smooth(sea)
    link_object(sea, collection)
    sea.location = location
    return sea


def _build_flag(name: str, collection, location, stripes, vertical: bool, side: float):
    """Realistic PBR cloth tri-colour flag on a steel pole (world prop: zero outlines)."""
    import bpy  # type: ignore

    from blender.config import link_object
    from blender.environments import _box
    from blender.materials import make_car_paint_material, make_metal_material

    root = bpy.data.objects.new(name, None)
    link_object(root, collection)
    root.location = location

    mat_pole = make_metal_material(f"{name}_Pole", "#c9d2dc", roughness=0.28, metallic=0.92)
    pole = _box(f"{name}_PoleMesh", 0.05, 0.05, 6.0, bevel=0.01)
    pole.data.materials.append(mat_pole)
    link_object(pole, collection)
    pole.parent = root
    pole.location = (0.0, 0.0, 3.0)

    fin = bpy.data.objects.new(f"{name}_Cloth", None)
    link_object(fin, collection)
    fin.parent = root
    fin.location = (0.0, 0.0, 5.3)

    fw, fh = 1.65, 1.10
    for i, hex_col in enumerate(stripes):
        mat = make_car_paint_material(f"{name}_Cloth_{i}", hex_col, metallic=0.0, roughness=0.62, coat_weight=0.0)
        if vertical:
            sx, sz = fw / 3.0, fh
            loc = (side * (0.03 + sx * (i + 0.5)), 0.0, 0.0)
        else:
            sx, sz = fw, fh / 3.0
            loc = (side * (0.03 + fw * 0.5), 0.0, fh * 0.5 - sz * (i + 0.5))
        strip = _box(f"{name}_Stripe_{i}", sx, 0.018, sz)
        strip.data.materials.append(mat)
        link_object(strip, collection)
        strip.parent = fin
        strip.location = loc
    return root, fin


def _build_post_sign(name: str, collection, location, rotation_z: float, header: str, main: str, sub: str, bg: str):
    import bpy  # type: ignore

    from blender.config import link_object
    from blender.environments import _box, build_road_sign
    from blender.materials import make_metal_material

    sign = build_road_sign(name, collection=collection, header=header, main=main, sub=sub, bg_color=bg, width=3.0, height=1.4, gantry=False)
    sign.location = location
    sign.rotation_euler = (0.0, 0.0, rotation_z)
    sign.scale = (0.55, 0.55, 0.55)
    mat_post = make_metal_material(f"{name}_PostSteel", "#7d8894", roughness=0.4, metallic=0.85)
    post = _box(f"{name}_Post", 0.16, 0.16, 2.0, bevel=0.01)
    post.data.materials.append(mat_post)
    link_object(post, collection)
    post.parent = sign
    post.location = (0.0, 0.1, 1.0)
    return sign


def _build_bottle(name: str, collection, parent, body_hex: str, label_bg: str, label_main: str, location, rotation=(0.0, 0.0, 0.0), scale=1.0, label_along_axis: bool = False):
    """Small held character prop: cel-shaded bottle with inverted-hull outline (prop_tag=True)."""
    import bpy  # type: ignore

    from blender.config import link_object
    from blender.materials import make_texture_card_material
    from blender.rig_stickman import _make_cube_or_cylinder, apply_inverted_hull, make_cel_material
    from blender.tex2d import generate_text_texture

    root = bpy.data.objects.new(name, None)
    link_object(root, collection)
    if parent is not None:
        root.parent = parent
    root.location = location
    root.rotation_euler = rotation
    root.scale = (scale, scale, scale)

    mat_body = make_cel_material(f"{name}_BodyMat", body_hex, shade_factor=0.72, ambient_floor=0.55)
    body = _make_cube_or_cylinder(f"{name}_Body", "cylinder", r1=0.042, r2=0.042, depth=0.21, segments=18)
    body.data.materials.append(mat_body)
    apply_inverted_hull(body, 0.0085, prop_tag=True)
    link_object(body, collection)
    body.parent = root
    body.location = (0.0, 0.0, 0.105)

    neck = _make_cube_or_cylinder(f"{name}_Neck", "cylinder", r1=0.016, r2=0.03, depth=0.09, segments=14)
    neck.data.materials.append(mat_body)
    apply_inverted_hull(neck, 0.0075, prop_tag=True)
    link_object(neck, collection)
    neck.parent = root
    neck.location = (0.0, 0.0, 0.25)

    mat_cork = make_cel_material(f"{name}_CorkMat", "#c99a5b", shade_factor=0.75, ambient_floor=0.55)
    cork = _make_cube_or_cylinder(f"{name}_Cork", "cylinder", r1=0.018, r2=0.018, depth=0.03, segments=12)
    cork.data.materials.append(mat_cork)
    apply_inverted_hull(cork, 0.006, prop_tag=True)
    link_object(cork, collection)
    cork.parent = root
    cork.location = (0.0, 0.0, 0.305)

    png = generate_text_texture({"kind": "road_sign", "header": "·  1648  ·", "main": label_main, "sub": "SAINT MARTIN", "bg": label_bg})
    mat_label = make_texture_card_material(f"{name}_LabelMat", png, roughness=0.5, coat_weight=0.05)
    from blender.environments import _create_uv_plane

    label = _create_uv_plane(f"{name}_Label", width=0.125, length=0.047, seg_x=1, seg_y=1, y_start=-0.0235)
    label.data.materials.append(mat_label)
    label["is_stickman_prop"] = True
    link_object(label, collection)
    label.parent = root
    label.location = (0.0, -0.0435, 0.105)
    label.rotation_euler = (math.radians(90), math.radians(-90) if label_along_axis else 0.0, 0.0)
    return root


def _box_uv_label_fix(obj):
    return obj


# ----------------------------------------------------------------------------- production sets
def build_production_sets(root_col, samples: int = EEVEE_SAMPLES) -> dict[str, Any]:
    import bpy  # type: ignore

    from blender.config import ensure_collection, link_object
    from blender.environments import (
        _box,
        add_trees,
        build_highway_road,
        build_instanced_grass,
        build_suburban_house,
    )
    from blender.materials import make_emissive_material, make_metal_material, make_pbr_material
    from blender.rig_stickman import StickmanRig25D
    from blender.vehicles import build_car_cockpit, build_detailed_car

    cols = {
        "coast": ensure_collection("Set_Coast"),
        "coast_car": ensure_collection("Set_CoastCar"),
        "coast_cockpit": ensure_collection("Set_CoastCockpit"),
        "beach": ensure_collection("Set_Beach"),
    }

    # ---------------------------------------------------------------- 1) Coast road (shared by drive + POV shots)
    c = cols["coast"]
    build_highway_road("CoastRoad", collection=c, width=10.0, length=190.0, y_start=-50.0, wet_road=False, guardrails=False, streetlamps=False)
    # Narrow the seaward (+X) grass shoulder so sand + ocean sit right beside the road
    sh = bpy.data.objects.get("CoastRoad_Shoulder_1")
    if sh is not None:
        sh.scale = (0.11, 1.0, 1.0)
        sh.location = (5.0 + 0.3 + 3.6, sh.location.y, sh.location.z)
    mat_sand = make_pbr_material("CoastSandPBR", "beach_sand", uv_scale=(0.28, 0.28, 0.28), roughness_scale=1.1, albedo_gain=1.08)
    sand = _box("CoastSandStrip", 6.0, 240.0, 0.14)
    sand.data.materials.append(mat_sand)
    link_object(sand, c)
    sand.location = (14.6, 45.0, -0.05)
    _build_ocean("CoastOcean", c, location=(165.0, 45.0, -0.26), size=(300.0, 420.0))

    build_instanced_grass("CoastGrass", collection=c, x_inner=5.6, x_outer=13.5, y_min=-30.0, y_max=100.0, distance_min=0.55, density_max=3.6, color_a="#3f8a2e", color_b="#86c23f", seed=707)
    add_trees(
        c,
        [(-9.4, -28.0, 1.45), (-10.6, -2.0, 1.35), (-9.0, 22.0, 1.40), (-10.8, 86.0, 1.55), (-9.6, 112.0, 1.40), (9.4, 8.0, 1.25), (9.8, 48.0, 1.30), (9.4, 96.0, 1.28)],
        preset="daylight_vivid",
    )
    build_suburban_house("CoastHouseA", collection=c, location=(-20.5, -14.0, 0.0), rotation_z=math.radians(14), wall_tint="#f7d9a3", roof_color="#b24a3a")
    build_suburban_house("CoastHouseB", collection=c, location=(-21.5, 36.0, 0.0), rotation_z=math.radians(-10), wall_tint="#a9dcea", roof_color="#4a6b8a")
    build_suburban_house("CoastHouseC", collection=c, location=(-20.0, 96.0, 0.0), rotation_z=math.radians(18), wall_tint="#f4b5c3", roof_color="#7b392c")

    # Border: French tricolour (north/left) and Dutch flag (south/right) + the one roadside sign
    _, fr_fin = _build_flag("FlagFrance", c, (-6.3, Y_BORDER, 0.0), ["#0055a4", "#f4f6f8", "#ef4135"], vertical=True, side=-1.0)
    _, nl_fin = _build_flag("FlagNetherlands", c, (6.3, Y_BORDER, 0.0), ["#ae1c28", "#f4f6f8", "#21468b"], vertical=False, side=1.0)
    _build_post_sign("BorderSign", c, (6.9, Y_BORDER + 0.6, 0.0), 0.0, "BIENVENUE  •  WELKOM", "SINT MAARTEN", "SAINT-MARTIN (FR)  ↑  |  ↓  (NL)", "#1b4f9c")
    _build_post_sign("BorderSignBack", c, (-6.9, Y_BORDER - 0.6, 0.0), math.radians(180), "WELKOM  •  BIENVENUE", "SAINT-MARTIN", "FRANCE  •  87 KM²  •  2 BANSA", "#1b3d8f")

    # ---------------------------------------------------------------- 2) Tourists' car (exterior)
    cc = cols["coast_car"]
    car = build_detailed_car("TourCar", collection=cc, color="#f2b705", body_style="sedan", plate_text="SXM-648", headlight_power=6.0, taillight_power=10.0, glass_alpha=0.09, mph=18.0, infotainment_title="MAHO BEACH", infotainment_sub="4.2 KM • SUNNY")
    car.root.location = (CAR_X, -22.0, 0.0)
    sc = 0.66
    driver = StickmanRig25D("TourDriver", collection=cc, parent=car.root, outfit="#ff6f3c", collar="#ffffff", seatbelt=True, hair_style="spiky", hair_color="#2a1a14", glasses_on_forehead=True, scale=sc, outline_scale=1.25)
    passenger = StickmanRig25D("TourPass", collection=cc, parent=car.root, outfit="#e63f8b", seatbelt=True, hair_style="bob", hair_color="#3b2418", hand_prop={"side": "R", "kind": "phone"}, scale=0.63, outline_scale=1.22)

    # ---------------------------------------------------------------- 3) Cockpit (dashboard POV + OTS)
    ck_col = cols["coast_cockpit"]
    cockpit = build_car_cockpit("TourCockpit", collection=ck_col, hood_color="#f2b705", mph=18.0, rpm=1650.0, screen_title="BORDER  •  0.2 KM", screen_subtitle="FRANCE  →  NEDERLAND", screen_clock="10:48", screen_mode="nav", rain_drops=False, glass_alpha=0.08, hide_passenger_seat=False)
    cockpit.root.location = (CAR_X, 30.0, 0.0)
    ck_driver = StickmanRig25D("CkDriver", collection=ck_col, parent=cockpit.root, outfit="#ff6f3c", collar="#ffffff", seatbelt=True, hair_style="spiky", hair_color="#2a1a14", glasses_on_forehead=True, scale=0.62, outline_scale=1.18)
    ck_pass = StickmanRig25D("CkPass", collection=ck_col, parent=cockpit.root, outfit="#e63f8b", seatbelt=True, hair_style="bob", hair_color="#3b2418", scale=0.60, outline_scale=1.18)

    # ---------------------------------------------------------------- 4) 1648 legend beach (dusk -> night)
    b = cols["beach"]
    mat_beach = make_pbr_material("BeachSandPBR", "beach_sand", uv_scale=(0.33, 0.33, 0.33), roughness_scale=1.05, albedo_gain=1.0)
    beach = _box("BeachSand", 90.0, 26.0, 0.12)
    beach.data.materials.append(mat_beach)
    link_object(beach, b)
    beach.location = (0.0, -3.0, -0.06)
    _build_ocean("BeachOcean", b, location=(0.0, 190.0, -0.22), size=(420.0, 360.0))
    add_trees(b, [(-7.5, 5.8, 1.45), (4.2, 7.2, 1.60), (14.5, 5.0, 1.35), (-19.0, 6.5, 1.50)], preset="dusk_purple_gold")
    # Lean-to palm trunk the Dutchman naps against (real PBR bark, world prop)
    mat_bark = make_pbr_material("NapTrunkBark", "tree_bark", uv_scale=(1.4, 1.4, 1.4))
    trunk = _box("NapTrunk", 0.22, 0.22, 2.6, bevel=0.06)
    trunk.data.materials.append(mat_bark)
    link_object(trunk, b)
    trunk.location = (0.0, 1.2, 1.0)
    trunk.rotation_euler = (math.radians(-40), 0.0, 0.0)
    # Small amber lantern on the sand (warm practical for the night reveal)
    mat_lant = make_emissive_material("LanternGlow", "#ffb347", strength=9.0)
    lantern = _box("Lantern", 0.11, 0.11, 0.16, bevel=0.01)
    lantern.data.materials.append(mat_lant)
    link_object(lantern, b)
    lantern.location = (-0.75, 0.35, 0.08)
    mat_lcap = make_metal_material("LanternCap", "#3a3f48", roughness=0.4, metallic=0.8)
    lcap = _box("LanternCap", 0.13, 0.13, 0.025, bevel=0.005)
    lcap.data.materials.append(mat_lcap)
    link_object(lcap, b)
    lcap.location = (-0.75, 0.35, 0.175)
    # Starting post where the two walkers set off back to back
    mat_post = make_pbr_material("StartPostWood", "wood_grain", uv_scale=(1.0, 1.0, 1.0), tint_hex="#8a6a48")
    post = _box("StartPost", 0.12, 0.12, 1.4, bevel=0.01)
    post.data.materials.append(mat_post)
    link_object(post, b)
    post.location = (0.0, 0.9, 0.7)

    frenchman = StickmanRig25D("Frenchman", collection=b, outfit="#1f4fd1", collar="#ffffff", tie="#e63946", belt="#1a1920", hair_style="parted", hat="fedora", hat_color="#1b1d2a", scale=0.95, outline_scale=1.1)
    dutchman = StickmanRig25D("Dutchman", collection=b, outfit="#f07c1a", collar="#f5efe0", belt="#3b2a1a", hair_style="none", hat="cap", hat_color="#21468b", scale=0.97, outline_scale=1.1)
    wine = _build_bottle("WineBottle", b, frenchman.hand_l_mesh, "#1f5a2e", "#7a1f2b", "VIN", location=(0.0, 0.02, -0.02), rotation=(math.radians(-18), 0.0, 0.0))
    gin_held = _build_bottle("GinBottle", b, dutchman.hand_r_mesh, "#6e4b2a", "#1f3b63", "GIN", location=(0.0, 0.02, -0.02), rotation=(math.radians(-18), 0.0, 0.0))
    gin_dropped = _build_bottle("GinBottleDropped", b, None, "#6e4b2a", "#1f3b63", "GIN", location=(0.62, 0.0, 0.045), rotation=(math.radians(-35), math.radians(90), 0.0), scale=1.0, label_along_axis=True)
    gin_dropped.rotation_mode = "YXZ"

    cam_data = bpy.data.cameras.new("MainCam")
    cam_data.sensor_fit = "VERTICAL"
    cam_data.sensor_height = 24.0
    cam_data.lens_unit = "FOV"
    cam_data.clip_start = 0.05
    cam_data.clip_end = 1200.0
    cam_obj = bpy.data.objects.new("MainCam", cam_data)
    bpy.context.scene.collection.objects.link(cam_obj)
    bpy.context.scene.camera = cam_obj

    ocean_noises = [m.node_tree.nodes["OceanNoise"] for m in bpy.data.materials if m.name.endswith("_OceanMat")]

    return {
        "cols": cols,
        "cam": cam_obj,
        "last_light": None,
        "car": car,
        "driver": driver,
        "passenger": passenger,
        "cockpit": cockpit,
        "ck_driver": ck_driver,
        "ck_pass": ck_pass,
        "frenchman": frenchman,
        "dutchman": dutchman,
        "wine": wine,
        "gin_held": gin_held,
        "gin_dropped": gin_dropped,
        "fr_fin": fr_fin,
        "nl_fin": nl_fin,
        "ocean_noises": ocean_noises,
    }


def _set_visible(root_obj, visible: bool) -> None:
    """Toggle render visibility of an object and its whole hierarchy."""
    stack = [root_obj]
    while stack:
        o = stack.pop()
        o.hide_render = not visible
        o.hide_viewport = not visible
        stack.extend(o.children)


def update_production_frame(state: dict[str, Any], shot: dict[str, Any], f: int, samples: int = EEVEE_SAMPLES) -> None:
    import bpy  # type: ignore
    from mathutils import Vector  # type: ignore

    from blender.lighting_presets import apply_lighting_preset

    set_id = shot["set"]
    active = set(SET_COLS[set_id])
    for k, col in state["cols"].items():
        col.hide_render = k not in active
        col.hide_viewport = k not in active

    light = shot["light"]
    if state["last_light"] != light:
        is_night = light == "night_warm_spill"
        apply_lighting_preset(
            bpy.context.scene,
            light,
            samples=samples,
            sun_az_override_deg=shot.get("sun_az"),
            sun_el_override_deg=shot.get("sun_el"),
            warm_spill_pos=(-0.75, 0.35, 0.55) if is_night else None,
            warm_spill_energy=140.0 if is_night else 0.0,
        )
        # Cheaper EEVEE Next raytrace denoise for CPU rendering (keeps raytraced reflections + GTAO on)
        ee = bpy.context.scene.eevee
        if hasattr(ee, "ray_tracing_options"):
            ee.ray_tracing_options.denoise_temporal = False
            ee.ray_tracing_options.screen_trace_quality = 0.1
        if hasattr(ee, "fast_gi_resolution"):
            ee.fast_gi_resolution = "4"
        for o in bpy.data.objects:
            if o.type == "LIGHT" and o.data.type != "SUN" and not o.name.startswith("PresetLight_WarmSpill"):
                o.data.use_shadow = False
        state["last_light"] = light

    sid = int(shot["id"])
    c = cam_at(sid, f)
    cam = state["cam"]
    cam.data.angle = math.radians(c["fov"])
    cam.location = c["pos"]
    direction = (Vector(c["look"]) - Vector(c["pos"])).normalized()
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    if abs(c["roll"]) > 1e-4:
        cam.rotation_euler.rotate_axis("Z", math.radians(c["roll"]))

    for nz in state["ocean_noises"]:
        nz.inputs["W"].default_value = f * 0.035

    blink = 1.0 if (f % 97 >= 93) else 0.0
    flutter = math.sin(f * 0.21) * 0.11
    state["fr_fin"].rotation_euler = (0.0, 0.0, flutter)
    state["nl_fin"].rotation_euler = (0.0, 0.0, -flutter * 0.9)

    if set_id == "coast_drive":
        car = state["car"]
        cy = car_y(sid, f)
        car.root.location = (CAR_X, cy, 0.0)
        car.set_wheel_spin(f * 0.79)
        car.set_front_steer(math.radians(math.sin(f * 0.05) * 1.5))
        ds = car.driver_seat_pos
        sc = 0.66
        dz = ds[2] + 0.03 + math.sin(f * 0.45) * 0.005
        near_border = abs(cy - Y_BORDER) < 14.0
        state["driver"].pose(
            pos=(ds[0], ds[1], dz),
            mode="seated",
            lean=0.05,
            head_yaw=math.radians((-20 if sid == 1 else -8) + math.sin(f * 0.06) * 4.0),
            expr="grin" if (sid == 1 and f > 80) or near_border else "smug",
            look_x=-0.2,
            blink=blink,
            mouth_open=0.2 + 0.2 * math.sin(f * 0.55) if 10 < f < 170 else 0.0,
            hand_l=((car.wheel_grip_l[0] - ds[0]) / sc, (car.wheel_grip_l[1] - ds[1]) / sc, (car.wheel_grip_l[2] - dz) / sc),
            hand_r=((car.wheel_grip_r[0] - ds[0]) / sc, (car.wheel_grip_r[1] - ds[1]) / sc, (car.wheel_grip_r[2] - dz) / sc),
        )
        ps = car.passenger_seat_pos
        state["passenger"].pose(
            pos=(ps[0], ps[1], ps[2] + 0.03),
            mode="seated",
            lean=0.04,
            head_yaw=math.radians(28 + math.sin(f * 0.07) * 6.0),
            head_roll=math.radians(-5),
            expr="laugh" if near_border else "grin",
            look_x=0.2,
            blink=blink,
            hand_r=(0.30, 0.42, 0.62),
        )
    elif set_id == "coast_pov":
        ck = state["cockpit"]
        cy = car_y(sid, f)
        ck.root.location = (CAR_X, cy, 0.0)
        ck.set_steer(math.radians(math.sin(f * 0.09) * 4.0))
        ck.set_wiper_phase(0.0)
        _set_visible(state["ck_driver"].head, sid != 5)
        cs = ck.driver_seat_pos
        csc = 0.62
        cz = cs[2] + 0.11 + math.sin(f * 0.7) * 0.005
        state["ck_driver"].pose(
            pos=(cs[0], cs[1] + 0.06, cz),
            mode="seated",
            lean=0.07,
            head_yaw=math.radians(-12 + math.sin(f * 0.08) * 4.0) if sid == 5 else math.radians(-150 + math.sin(f * 0.08) * 5.0),
            head_roll=math.radians(-3),
            expr="grin",
            look_x=-0.15,
            blink=blink,
            hand_l=((ck.wheel_grip_l[0] - cs[0]) / csc, (ck.wheel_grip_l[1] - (cs[1] + 0.06)) / csc, (ck.wheel_grip_l[2] - cz) / csc),
            hand_r=((ck.wheel_grip_r[0] - cs[0]) / csc, (ck.wheel_grip_r[1] - (cs[1] + 0.06)) / csc, (ck.wheel_grip_r[2] - cz) / csc),
        )
        pz = cs[2] + 0.11
        point_up = _glide((f - 965) / 25.0) if sid == 6 else 0.0
        state["ck_pass"].pose(
            pos=(-cs[0], cs[1] + 0.06, pz),
            mode="seated",
            lean=0.05,
            head_yaw=math.radians(-55 * point_up + 12 * (1.0 - point_up)) if sid == 6 else math.radians(10 + math.sin(f * 0.07) * 5.0),
            head_roll=math.radians(4),
            expr="laugh" if sid == 6 else "grin",
            look_x=0.25,
            blink=blink,
            hand_r=(0.30 + 0.25 * point_up, 0.40 + 0.25 * point_up, 0.50 + 0.35 * point_up),
            hand_l=(-0.22, 0.30, 0.42),
        )
    elif set_id == "beach":
        fr = state["frenchman"]
        du = state["dutchman"]
        if sid == 3:
            _set_visible(state["gin_dropped"].parent or state["gin_dropped"], False)
            _set_visible(state["gin_held"], True)
            x = walker_x(f)
            wp = (f - 390) * 0.075
            walking = f >= 390
            fr.pose(
                pos=(-0.45 - x, 0.15, 0.0),
                yaw=math.radians(90),
                mode="walk" if walking else "stand",
                walk_phase=wp,
                lean=0.06,
                head_yaw=math.radians(-14 if f < 470 else 24),
                expr="smug" if f < 470 else "grin",
                look_x=-0.3,
                blink=blink,
                hand_l=(-0.28, 0.22, 0.30),
            )
            du.pose(
                pos=(0.45 + x, 0.15, 0.0),
                yaw=math.radians(-90),
                mode="walk" if walking else "stand",
                walk_phase=wp + 0.5,
                lean=0.04 if f < 560 else -0.05,
                head_yaw=math.radians(18 if f < 560 else 10),
                head_pitch=math.radians(0 if f < 560 else 14),
                expr="grin" if f < 560 else "relief",
                look_x=0.25,
                blink=1.0 if f >= 600 and (f // 30) % 2 == 0 else blink,
                hand_r=(0.26, 0.36, 0.52) if f < 560 else (0.26, 0.42, 0.78),
            )
        else:
            _set_visible(state["gin_dropped"], True)
            _set_visible(state["gin_held"], False)
            # Snoring Dutchman reclined against the leaning trunk (eyes shut, chest heave), gin bottle dropped in the sand
            heave = math.sin(f * 0.11) * 0.012
            du.pose(
                pos=(0.0, 0.0, 0.0),
                yaw=0.0,
                mode="stand",
                lean=-0.06,
                head_yaw=math.radians(12),
                head_pitch=math.radians(-14),
                head_roll=math.radians(8),
                expr="relief",
                blink=1.0,
                mouth_open=0.35 + 0.2 * math.sin(f * 0.11),
                hand_r=(0.40, 0.30, -0.10),
                hand_l=(-0.26, 0.12, 0.28 + heave),
            )
            du.root.rotation_euler = (math.radians(35), 0.0, math.radians(180))
            du.root.location = (0.0, 0.2, 0.02 + heave * 0.5)
            # Frenchman keeps walking far down the beach, tiny in the background
            fx = -(6.6 + WALK_SPEED * (f - 690))
            fr.pose(pos=(fx, 0.5, 0.0), yaw=math.radians(90), mode="walk", walk_phase=(f - 690) * 0.075, lean=0.06, expr="grin", blink=blink, hand_l=(-0.28, 0.22, 0.30))
