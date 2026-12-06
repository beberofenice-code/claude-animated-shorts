"""Four named EEVEE Next lighting & weather presets backed by real Poly Haven CC0 HDRIs,
AgX tone mapping, raytraced reflections/AO, and Compositor Glare (Fog Glow) + Mist haze.
"""
from __future__ import annotations

import math
import sys
from typing import Any

import bpy  # type: ignore
from mathutils import Vector  # type: ignore

from .config import (
    ASSET_CACHE_DIR,
    DEFAULT_EEVEE_SAMPLES,
    FPS,
    HEIGHT,
    REPO_ROOT,
    WIDTH,
    get_eevee_engine,
    hex_to_linear,
    link_object,
)

if str(REPO_ROOT / "tools") not in sys.path:
    sys.path.insert(0, str(REPO_ROOT / "tools"))

import fetch_assets  # noqa: E402

LEGACY_ALIASES = {
    "day": "daylight_vivid",
    "golden": "dusk_purple_gold",
    "dusk": "dusk_purple_gold",
    "interior": "night_warm_spill",
    "night": "night_warm_spill",
    "storm": "rain_overcast",
    "rain": "rain_overcast",
}


def resolve_preset(name: str) -> str:
    if name in PRESETS:
        return name
    return LEGACY_ALIASES.get(name, "daylight_vivid")


PRESETS: dict[str, dict[str, Any]] = {
    "daylight_vivid": {
        "hdri_role": "daylight_vivid",
        "hdri_strength": 1.15,
        "hdri_rot_z_deg": 40.0,
        "hdri_sat": 1.16,
        "sun_color": "#fff5de",
        "sun_energy": 4.2,
        "sun_az_deg": 135.0,
        "sun_el_deg": 42.0,
        "sun_angle_deg": 1.4,
        "fill_color": "#9ec8ff",
        "fill_energy": 0.55,
        "agx_look": "AgX - Medium High Contrast",
        "exposure": 0.05,
        "glare_threshold": 1.65,
        "glare_mix": -0.65,
        "glare_size": 6,
        "mist_enabled": False,
        "sky_gradient_tint": None,
        "saturation": 1.12,
    },
    "dusk_purple_gold": {
        "hdri_role": "dusk_purple_gold",
        "hdri_strength": 0.78,
        "hdri_rot_z_deg": 180.0,
        "hdri_sat": 1.18,
        "sun_color": "#ff9e4a",
        "sun_energy": 3.4,
        "sun_az_deg": 184.0,
        "sun_el_deg": 7.5,
        "sun_angle_deg": 2.2,
        "fill_color": "#6b50b8",
        "fill_energy": 0.65,
        "agx_look": "AgX - Medium High Contrast",
        "exposure": 0.04,
        "glare_threshold": 1.48,
        "glare_mix": -0.45,
        "glare_size": 7,
        "mist_enabled": True,
        "mist_color": "#945a7e",
        "mist_start": 42.0,
        "mist_depth": 150.0,
        "mist_factor": 0.25,
        "sky_gradient_tint": ("#ffae5c", "#bf4f86", "#2c1c64"),  # horizon gold -> mid rose -> upper dusk purple
        "sky_tint_mix": 0.86,
        "saturation": 1.18,
    },
    "night_warm_spill": {
        "hdri_role": "night_warm_spill",
        "hdri_strength": 0.55,
        "hdri_rot_z_deg": 35.0,
        "hdri_sat": 1.05,
        "sun_color": "#7ca6f0",
        "sun_energy": 1.15,
        "sun_az_deg": 45.0,
        "sun_el_deg": 28.0,
        "sun_angle_deg": 2.5,
        "fill_color": "#1e3260",
        "fill_energy": 0.35,
        "agx_look": "AgX - Medium High Contrast",
        "exposure": 0.15,
        "glare_threshold": 1.15,
        "glare_mix": -0.38,
        "glare_size": 7,
        "mist_enabled": True,
        "mist_color": "#0d1a38",
        "mist_start": 18.0,
        "mist_depth": 95.0,
        "mist_factor": 0.35,
        "sky_gradient_tint": ("#1b2e5a", "#0d1a3a", "#060b1c"),
        "sky_tint_mix": 0.72,
        "saturation": 1.06,
    },
    "rain_overcast": {
        "hdri_role": "rain_overcast",
        "hdri_strength": 0.90,
        "hdri_rot_z_deg": 110.0,
        "hdri_sat": 0.85,
        "sun_color": "#c8daf0",
        "sun_energy": 1.55,
        "sun_az_deg": 150.0,
        "sun_el_deg": 34.0,
        "sun_angle_deg": 12.0,  # soft diffused overcast clouds
        "fill_color": "#6c84a2",
        "fill_energy": 0.45,
        "agx_look": "AgX - Medium High Contrast",
        "exposure": 0.04,
        "glare_threshold": 1.10,
        "glare_mix": -0.35,
        "glare_size": 7,
        "mist_enabled": True,
        "mist_color": "#586b82",
        "mist_start": 16.0,
        "mist_depth": 90.0,
        "mist_factor": 0.58,
        "sky_gradient_tint": ("#7b8fa6", "#50647a", "#2b3b4e"),
        "sky_tint_mix": 0.65,
        "saturation": 0.94,
    },
}


def configure_eevee_next(
    scene,
    samples: int = DEFAULT_EEVEE_SAMPLES,
    width: int = WIDTH,
    height: int = HEIGHT,
    fps: int = FPS,
) -> None:
    """Lock EEVEE Next quality, raytracing/AO, AgX tone mapping, and 720x1280 @ 30fps."""
    scene.render.engine = get_eevee_engine()
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.fps = fps
    scene.render.fps_base = 1.0

    ee = scene.eevee
    ee.taa_render_samples = max(16, min(20, int(samples)))
    ee.use_shadows = True
    if hasattr(ee, "use_soft_shadows"):
        ee.use_soft_shadows = True
    if hasattr(ee, "shadow_cascade_size"):
        ee.shadow_cascade_size = "1024"
    if hasattr(ee, "shadow_resolution_scale"):
        ee.shadow_resolution_scale = 0.75
    if hasattr(ee, "shadow_step_count"):
        ee.shadow_step_count = 4
    if hasattr(ee, "use_gtao"):
        ee.use_gtao = True
        ee.gtao_distance = 0.40
        ee.gtao_factor = 1.0
    if hasattr(ee, "use_raytracing"):
        ee.use_raytracing = True
    if hasattr(ee, "ray_tracing_options"):
        rto = ee.ray_tracing_options
        rto.resolution_scale = "4"  # quarter-res screen trace + spatial/temporal denoise for fast CPU renders
        rto.use_denoise = True
        rto.denoise_spatial = True
        rto.denoise_temporal = True
        rto.trace_max_roughness = 0.60
        rto.screen_trace_quality = 0.25
    if hasattr(ee, "fast_gi_step_count"):
        ee.fast_gi_step_count = 4
        ee.fast_gi_ray_count = 1

    scene.view_settings.view_transform = "AgX"
    scene.view_settings.exposure = 0.0
    scene.view_settings.gamma = 1.0


def _setup_world_hdri(scene, cfg: dict[str, Any], hdri_rot_override_deg: float | None = None) -> None:
    world = scene.world or bpy.data.worlds.new("World")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputWorld")
    out.location = (680, 0)
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = cfg["hdri_strength"]
    bg.location = (440, 0)
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])

    tc = nt.nodes.new("ShaderNodeTexCoord")
    tc.location = (-860, 0)
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.location = (-640, 0)
    rot_z = math.radians(hdri_rot_override_deg if hdri_rot_override_deg is not None else cfg["hdri_rot_z_deg"])
    mapping.inputs["Rotation"].default_value = (0.0, 0.0, rot_z)
    nt.links.new(tc.outputs["Generated"], mapping.inputs["Vector"])

    hdri_path = fetch_assets.get_hdri_path(cfg["hdri_role"], cache_dir=ASSET_CACHE_DIR)
    env = nt.nodes.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(str(hdri_path), check_existing=True)
    env.location = (-360, 120)
    nt.links.new(mapping.outputs["Vector"], env.inputs["Vector"])

    hsv = nt.nodes.new("ShaderNodeHueSaturation")
    hsv.inputs["Saturation"].default_value = cfg["hdri_sat"]
    hsv.location = (-80, 120)
    nt.links.new(env.outputs["Color"], hsv.inputs["Color"])
    color_sock = hsv.outputs["Color"]

    # Optional horizon-to-zenith artistic tint blend (World Generated Z = sin(el): 0 at horizon, ~0.35 top of 9:16 frame)
    if cfg.get("sky_gradient_tint"):
        tint_stops = cfg["sky_gradient_tint"]
        hor_hex, mid_hex, zen_hex = tint_stops if len(tint_stops) == 3 else (tint_stops[0], tint_stops[0], tint_stops[1])
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        sep.location = (-640, -240)
        nt.links.new(tc.outputs["Generated"], sep.inputs["Vector"])

        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.location = (-340, -240)
        e0 = ramp.color_ramp.elements[0]
        e0.position = 0.01
        e0.color = hex_to_linear(hor_hex)
        e1 = ramp.color_ramp.elements[1]
        e1.position = 0.28
        e1.color = hex_to_linear(zen_hex)
        emid = ramp.color_ramp.elements.new(0.11)
        emid.color = hex_to_linear(mid_hex)
        nt.links.new(sep.outputs["Z"], ramp.inputs["Fac"])

        mix_sky = nt.nodes.new("ShaderNodeMix")
        mix_sky.data_type = "RGBA"
        mix_sky.blend_type = "MULTIPLY"
        mix_sky.inputs["Factor"].default_value = float(cfg.get("sky_tint_mix", 0.75))
        mix_sky.location = (180, 40)
        nt.links.new(color_sock, mix_sky.inputs[6])
        nt.links.new(ramp.outputs["Color"], mix_sky.inputs[7])
        color_sock = mix_sky.outputs[2]

    nt.links.new(color_sock, bg.inputs["Color"])

    if cfg.get("mist_enabled"):
        world.mist_settings.use_mist = True
        world.mist_settings.start = cfg["mist_start"]
        world.mist_settings.depth = cfg["mist_depth"]
        world.mist_settings.falloff = "QUADRATIC"


def _setup_compositor(scene, cfg: dict[str, Any]) -> None:
    scene.use_nodes = True
    view_layer = scene.view_layers[0]
    view_layer.use_pass_mist = bool(cfg.get("mist_enabled", False))

    nt = scene.node_tree
    nt.nodes.clear()

    rl = nt.nodes.new("CompositorNodeRLayers")
    rl.location = (-520, 0)
    comp = nt.nodes.new("CompositorNodeComposite")
    comp.location = (640, 0)

    img_sock = rl.outputs["Image"]

    # Optional depth mist haze (used cleanly for rain_overcast & dusk distance perspective)
    if cfg.get("mist_enabled"):
        mist_fac = nt.nodes.new("CompositorNodeMath")
        mist_fac.operation = "MULTIPLY"
        mist_fac.use_clamp = True
        mist_fac.inputs[1].default_value = cfg.get("mist_factor", 0.45)
        mist_fac.location = (-220, -200)
        nt.links.new(rl.outputs["Mist"], mist_fac.inputs[0])

        mix_mist = nt.nodes.new("CompositorNodeMixRGB")
        mix_mist.blend_type = "MIX"
        mix_mist.inputs[2].default_value = hex_to_linear(cfg.get("mist_color", "#586b82"))
        mix_mist.location = (0, 0)
        nt.links.new(mist_fac.outputs["Value"], mix_mist.inputs["Fac"])
        nt.links.new(img_sock, mix_mist.inputs[1])
        img_sock = mix_mist.outputs["Image"]

    # EEVEE Next HDR Bloom via Compositor Glare (FOG_GLOW)
    glare = nt.nodes.new("CompositorNodeGlare")
    glare.glare_type = "FOG_GLOW"
    glare.quality = "HIGH"
    glare.threshold = cfg["glare_threshold"]
    glare.size = cfg["glare_size"]
    glare.mix = cfg["glare_mix"]
    glare.location = (220, 0)
    nt.links.new(img_sock, glare.inputs["Image"])
    img_sock = glare.outputs["Image"]

    # Subtle saturation polish
    sat = cfg.get("saturation", 1.0)
    if abs(sat - 1.0) > 1e-3:
        hsv = nt.nodes.new("CompositorNodeHueSat")
        hsv.inputs["Saturation"].default_value = sat
        hsv.location = (440, 0)
        nt.links.new(img_sock, hsv.inputs["Image"])
        img_sock = hsv.outputs["Image"]

    nt.links.new(img_sock, comp.inputs["Image"])


def _sun_rotation_from_az_el(az_deg: float, el_deg: float) -> tuple[float, float, float]:
    """Convert azimuth (deg from +Y forward) and elevation (deg above horizon) into Euler rotation for a SUN light."""
    az = math.radians(az_deg)
    el = math.radians(el_deg)
    # Direction FROM origin TOWARD sun
    sx = math.sin(az) * math.cos(el)
    sy = math.cos(az) * math.cos(el)
    sz = math.sin(el)
    # SUN lamp shines along local -Z -> point local +Z toward sun vector (sx, sy, sz)
    sun_vec = Vector((sx, sy, sz)).normalized()
    quat = sun_vec.to_track_quat("Z", "Y")
    return tuple(quat.to_euler())


def apply_lighting_preset(
    scene,
    preset_name: str,
    collection=None,
    samples: int = DEFAULT_EEVEE_SAMPLES,
    hdri_rot_override_deg: float | None = None,
    sun_az_override_deg: float | None = None,
    sun_el_override_deg: float | None = None,
    warm_spill_pos: tuple[float, float, float] | None = None,
    warm_spill_energy: float = 0.0,
):
    """Apply one of the 4 named presets (HDRI + Sun + Fill + AgX + Glare/Mist)."""
    preset = resolve_preset(preset_name)
    cfg = PRESETS[preset]

    configure_eevee_next(scene, samples=samples)
    try:
        scene.view_settings.look = cfg["agx_look"]
    except Exception:
        scene.view_settings.look = "None"
    scene.view_settings.exposure = cfg["exposure"]

    _setup_world_hdri(scene, cfg, hdri_rot_override_deg=hdri_rot_override_deg)
    _setup_compositor(scene, cfg)

    # Clear old preset lights
    for obj in list(bpy.data.objects):
        if obj.name.startswith("PresetLight_"):
            bpy.data.objects.remove(obj, do_unlink=True)

    az = sun_az_override_deg if sun_az_override_deg is not None else cfg["sun_az_deg"]
    el = sun_el_override_deg if sun_el_override_deg is not None else cfg["sun_el_deg"]

    # Main key SUN
    sun_data = bpy.data.lights.new(f"PresetLight_Sun_{preset}", type="SUN")
    sun_data.color = hex_to_linear(cfg["sun_color"])[:3]
    sun_data.energy = cfg["sun_energy"]
    sun_data.angle = math.radians(cfg["sun_angle_deg"])
    sun_obj = bpy.data.objects.new(f"PresetLight_SunObj_{preset}", sun_data)
    link_object(sun_obj, collection)
    sun_obj.rotation_euler = _sun_rotation_from_az_el(az, el)

    # Soft opposite cool fill SUN (no shadows)
    fill_data = bpy.data.lights.new(f"PresetLight_Fill_{preset}", type="SUN")
    fill_data.color = hex_to_linear(cfg["fill_color"])[:3]
    fill_data.energy = cfg["fill_energy"]
    fill_data.use_shadow = False
    fill_obj = bpy.data.objects.new(f"PresetLight_FillObj_{preset}", fill_data)
    link_object(fill_obj, collection)
    fill_obj.rotation_euler = _sun_rotation_from_az_el(az + 165.0, max(20.0, el + 15.0))

    # Optional warm amber tungsten interior/garage spill light
    if warm_spill_pos is not None and warm_spill_energy > 0.0:
        sp = bpy.data.lights.new(f"PresetLight_WarmSpill_{preset}", type="POINT")
        sp.color = (1.0, 0.58, 0.22)
        sp.energy = warm_spill_energy
        sp.shadow_soft_size = 0.25
        sp_obj = bpy.data.objects.new(f"PresetLight_WarmSpillObj_{preset}", sp)
        link_object(sp_obj, collection)
        sp_obj.location = warm_spill_pos

    return preset
