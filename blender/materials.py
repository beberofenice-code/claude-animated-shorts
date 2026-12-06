"""Realistic PBR material builders and CC0 asset importers for Blender 4.2+ EEVEE Next.

CRITICAL VISUAL SPLIT RULE:
  World, vehicle, road, building, foliage, and prop materials MUST NEVER use inverted-hull
  outlines, Freestyle, Line Art, or flat toon shaders. Every world surface uses realistic
  Principled BSDF shaders with PBR texture maps, clearcoat, roughness/normal variation,
  and real lighting.
"""
from __future__ import annotations

import sys
from pathlib import Path
from typing import Iterable

import bpy  # type: ignore

from .config import ASSET_CACHE_DIR, REPO_ROOT, hex_to_linear, link_object, set_smooth

if str(REPO_ROOT / "tools") not in sys.path:
    sys.path.insert(0, str(REPO_ROOT / "tools"))

import fetch_assets  # noqa: E402


def _load_image(path: Path, colorspace: str = "sRGB"):
    img = bpy.data.images.load(str(path), check_existing=True)
    img.colorspace_settings.name = colorspace
    return img


def make_pbr_material(
    name: str,
    asset_or_role: str,
    uv_scale: tuple[float, float, float] = (1.0, 1.0, 1.0),
    box_mapping: bool = True,
    normal_strength: float = 1.0,
    bump_distance: float = 0.012,
    roughness_scale: float = 1.0,
    albedo_gain: float = 1.0,
    tint_hex: str | None = None,
    coat_weight: float = 0.0,
    coat_roughness: float = 0.05,
    subsurface_weight: float = 0.0,
):
    """Create a realistic Principled BSDF material backed by cached CC0 PBR maps."""
    existing = bpy.data.materials.get(name)
    if existing is not None:
        return existing

    maps = fetch_assets.get_texture_maps(asset_or_role, cache_dir=ASSET_CACHE_DIR)
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (680, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (320, 0)
    bsdf.inputs["Coat Weight"].default_value = coat_weight
    bsdf.inputs["Coat Roughness"].default_value = coat_roughness
    if subsurface_weight > 0.0:
        bsdf.inputs["Subsurface Weight"].default_value = subsurface_weight
        bsdf.inputs["Subsurface Scale"].default_value = 0.05
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    tex_coord.location = (-860, 0)
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.location = (-660, 0)
    mapping.inputs["Scale"].default_value = uv_scale
    nt.links.new(tex_coord.outputs["Object" if box_mapping else "UV"], mapping.inputs["Vector"])

    def add_tex(key: str, cs: str, y_loc: int):
        node = nt.nodes.new("ShaderNodeTexImage")
        node.image = _load_image(maps[key], cs)
        node.location = (-360, y_loc)
        if box_mapping:
            node.projection = "BOX"
            node.projection_blend = 0.25
        nt.links.new(mapping.outputs["Vector"], node.inputs["Vector"])
        return node

    # Albedo + optional AO + tint/gain
    if "albedo" in maps:
        alb = add_tex("albedo", "sRGB", 340)
        color_sock = alb.outputs["Color"]
        if "ao" in maps:
            ao = add_tex("ao", "Non-Color", 600)
            mix_ao = nt.nodes.new("ShaderNodeMix")
            mix_ao.data_type = "RGBA"
            mix_ao.blend_type = "MULTIPLY"
            mix_ao.inputs["Factor"].default_value = 0.55
            mix_ao.location = (-70, 400)
            nt.links.new(color_sock, mix_ao.inputs[6])
            nt.links.new(ao.outputs["Color"], mix_ao.inputs[7])
            color_sock = mix_ao.outputs[2]
        if tint_hex is not None or abs(albedo_gain - 1.0) > 1e-4:
            tint = hex_to_linear(tint_hex) if tint_hex else (1.0, 1.0, 1.0, 1.0)
            gain_col = (tint[0] * albedo_gain, tint[1] * albedo_gain, tint[2] * albedo_gain, 1.0)
            mix_t = nt.nodes.new("ShaderNodeMix")
            mix_t.data_type = "RGBA"
            mix_t.blend_type = "MULTIPLY"
            mix_t.inputs["Factor"].default_value = 1.0
            mix_t.inputs[7].default_value = gain_col
            mix_t.location = (110, 400)
            nt.links.new(color_sock, mix_t.inputs[6])
            color_sock = mix_t.outputs[2]
        nt.links.new(color_sock, bsdf.inputs["Base Color"])
    elif tint_hex is not None:
        bsdf.inputs["Base Color"].default_value = hex_to_linear(tint_hex)

    # Roughness
    if "roughness" in maps:
        r_node = add_tex("roughness", "Non-Color", 40)
        if abs(roughness_scale - 1.0) > 1e-4:
            mul_r = nt.nodes.new("ShaderNodeMath")
            mul_r.operation = "MULTIPLY"
            mul_r.use_clamp = True
            mul_r.inputs[1].default_value = roughness_scale
            mul_r.location = (20, 40)
            nt.links.new(r_node.outputs["Color"], mul_r.inputs[0])
            nt.links.new(mul_r.outputs["Value"], bsdf.inputs["Roughness"])
        else:
            nt.links.new(r_node.outputs["Color"], bsdf.inputs["Roughness"])

    # Normal + optional subtle Bump from displacement
    normal_out = None
    if "normal" in maps:
        n_node = add_tex("normal", "Non-Color", -240)
        nmap = nt.nodes.new("ShaderNodeNormalMap")
        nmap.location = (0, -240)
        nmap.inputs["Strength"].default_value = normal_strength
        nt.links.new(n_node.outputs["Color"], nmap.inputs["Color"])
        normal_out = nmap.outputs["Normal"]

    if "displacement" in maps and bump_distance > 0.0:
        d_node = add_tex("displacement", "Non-Color", -500)
        bump = nt.nodes.new("ShaderNodeBump")
        bump.location = (160, -340)
        bump.inputs["Strength"].default_value = 0.35
        bump.inputs["Distance"].default_value = bump_distance
        nt.links.new(d_node.outputs["Color"], bump.inputs["Height"])
        if normal_out is not None:
            nt.links.new(normal_out, bump.inputs["Normal"])
        normal_out = bump.outputs["Normal"]

    if normal_out is not None:
        nt.links.new(normal_out, bsdf.inputs["Normal"])

    return mat


def make_highway_asphalt_material(
    name: str,
    wet_road: bool = False,
    road_width: float = 14.4,
    road_length: float = 220.0,
):
    """Realistic granular PBR asphalt with crisp lane markings and optional puddle reflections."""
    existing = bpy.data.materials.get(name)
    if existing is not None:
        return existing

    tex_role = "asphalt_wet" if wet_road else "asphalt_dry"
    maps = fetch_assets.get_texture_maps(tex_role, cache_dir=ASSET_CACHE_DIR)

    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (1180, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (860, 0)
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    # UV coordinates: U in [0..1] across road_width, V in [0..1] along road_length
    tc = nt.nodes.new("ShaderNodeTexCoord")
    tc.location = (-1350, 0)

    # Tiled asphalt UV mapping (repeat ~3.2m x 3.2m tiles)
    map_tile = nt.nodes.new("ShaderNodeMapping")
    map_tile.location = (-1100, 200)
    map_tile.inputs["Scale"].default_value = (road_width / 3.4, road_length / 3.4, 1.0)
    nt.links.new(tc.outputs["UV"], map_tile.inputs["Vector"])

    def load_tiled(key: str, cs: str, y_loc: int):
        node = nt.nodes.new("ShaderNodeTexImage")
        node.image = _load_image(maps[key], cs)
        node.location = (-820, y_loc)
        nt.links.new(map_tile.outputs["Vector"], node.inputs["Vector"])
        return node

    alb_img = load_tiled("albedo", "sRGB", 480)
    rough_img = load_tiled("roughness", "Non-Color", 160)
    norm_img = load_tiled("normal", "Non-Color", -180)

    # Darken asphalt slightly for rich contrast under AgX & blend AO
    base_sock = alb_img.outputs["Color"]
    if "ao" in maps:
        ao_img = load_tiled("ao", "Non-Color", 720)
        m_ao = nt.nodes.new("ShaderNodeMix")
        m_ao.data_type = "RGBA"
        m_ao.blend_type = "MULTIPLY"
        m_ao.inputs["Factor"].default_value = 0.6
        m_ao.location = (-520, 520)
        nt.links.new(base_sock, m_ao.inputs[6])
        nt.links.new(ao_img.outputs["Color"], m_ao.inputs[7])
        base_sock = m_ao.outputs[2]

    # Subtle tire-track wear & wet puddle noise across world coordinates
    # Convert UV into meters (X_m = (U - 0.5) * road_width, Y_m = V * road_length)
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    sep.location = (-1100, -460)
    nt.links.new(tc.outputs["UV"], sep.inputs["Vector"])

    # Compute lane paint mask procedurally in shader so paint wears over asphalt grain & puddles!
    # Helper math builder
    def math_node(op, a=None, b=None, x=0, y=0, clamp=False):
        n = nt.nodes.new("ShaderNodeMath")
        n.operation = op
        n.use_clamp = clamp
        n.location = (x, y)
        if a is not None:
            if isinstance(a, (int, float)):
                n.inputs[0].default_value = a
            else:
                nt.links.new(a, n.inputs[0])
        if b is not None:
            if isinstance(b, (int, float)):
                n.inputs[1].default_value = b
            else:
                nt.links.new(b, n.inputs[1])
        return n

    def band_mask(coord_sock, center: float, half_w: float, x_loc: int, y_loc: int):
        sub = math_node("SUBTRACT", coord_sock, center, x_loc, y_loc)
        ab = math_node("ABSOLUTE", sub.outputs["Value"], None, x_loc + 160, y_loc)
        lt = math_node("LESS_THAN", ab.outputs["Value"], half_w, x_loc + 320, y_loc)
        return lt.outputs["Value"]

    # Outer white edge lines (U ~ 0.045 and 0.955)
    w_left = band_mask(sep.outputs["X"], 0.045, 0.0085, -720, -420)
    w_right = band_mask(sep.outputs["X"], 0.955, 0.0085, -720, -560)
    white_edge = math_node("MAXIMUM", w_left, w_right, -220, -480)

    # Dashed inner white lane dividers (U ~ 0.275 and 0.725, dashed along V)
    d_l = band_mask(sep.outputs["X"], 0.275, 0.0065, -720, -700)
    d_r = band_mask(sep.outputs["X"], 0.725, 0.0065, -720, -840)
    dash_lanes = math_node("MAXIMUM", d_l, d_r, -220, -760)

    # Dash repeat along road_length: 9m cycle -> dash 3.4m on, 5.6m off
    v_scaled = math_node("MULTIPLY", sep.outputs["Y"], road_length / 9.0, -720, -980)
    v_mod = math_node("FRACT", v_scaled.outputs["Value"], None, -540, -980)
    v_dash = math_node("LESS_THAN", v_mod.outputs["Value"], 0.36, -360, -980)
    white_dash = math_node("MULTIPLY", dash_lanes.outputs["Value"], v_dash.outputs["Value"], -60, -840)
    white_mask = math_node("MAXIMUM", white_edge.outputs["Value"], white_dash.outputs["Value"], 100, -640)

    # Double yellow center divider (U ~ 0.487 and 0.513)
    y_l = band_mask(sep.outputs["X"], 0.487, 0.006, -720, -1120)
    y_r = band_mask(sep.outputs["X"], 0.513, 0.006, -720, -1260)
    yellow_mask = math_node("MAXIMUM", y_l, y_r, -220, -1180)

    # Mix asphalt dark tint + white paint + yellow paint
    dark_factor = (0.38, 0.40, 0.44, 1.0) if wet_road else (0.62, 0.63, 0.66, 1.0)
    m_dark = nt.nodes.new("ShaderNodeMix")
    m_dark.data_type = "RGBA"
    m_dark.blend_type = "MULTIPLY"
    m_dark.inputs["Factor"].default_value = 1.0
    m_dark.inputs[7].default_value = dark_factor
    m_dark.location = (-320, 480)
    nt.links.new(base_sock, m_dark.inputs[6])

    white_col = (0.76, 0.78, 0.80, 1.0) if wet_road else (0.86, 0.87, 0.89, 1.0)
    yellow_col = (0.80, 0.52, 0.06, 1.0) if wet_road else (0.92, 0.62, 0.07, 1.0)

    mix_w = nt.nodes.new("ShaderNodeMix")
    mix_w.data_type = "RGBA"
    mix_w.location = (320, 420)
    mix_w.inputs[7].default_value = white_col
    nt.links.new(white_mask.outputs["Value"], mix_w.inputs["Factor"])
    nt.links.new(m_dark.outputs[2], mix_w.inputs[6])

    mix_y = nt.nodes.new("ShaderNodeMix")
    mix_y.data_type = "RGBA"
    mix_y.location = (520, 420)
    mix_y.inputs[7].default_value = yellow_col
    nt.links.new(yellow_mask.outputs["Value"], mix_y.inputs["Factor"])
    nt.links.new(mix_w.outputs[2], mix_y.inputs[6])
    nt.links.new(mix_y.outputs[2], bsdf.inputs["Base Color"])

    # Normal map (slightly softened inside deep puddles if wet_road)
    nmap = nt.nodes.new("ShaderNodeNormalMap")
    nmap.location = (480, -200)
    nmap.inputs["Strength"].default_value = 0.75 if wet_road else 1.15
    nt.links.new(norm_img.outputs["Color"], nmap.inputs["Color"])
    nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    if wet_road:
        # Procedural elongated puddle variation along road so headlights/taillights streak cleanly!
        map_puddle = nt.nodes.new("ShaderNodeMapping")
        map_puddle.location = (-1080, 40)
        map_puddle.inputs["Scale"].default_value = (road_width * 0.22, road_length * 0.055, 1.0)
        nt.links.new(tc.outputs["UV"], map_puddle.inputs["Vector"])

        puddle_noise = nt.nodes.new("ShaderNodeTexNoise")
        puddle_noise.location = (-600, 20)
        puddle_noise.inputs["Scale"].default_value = 2.4
        puddle_noise.inputs["Detail"].default_value = 5.0
        puddle_noise.inputs["Roughness"].default_value = 0.55
        nt.links.new(map_puddle.outputs["Vector"], puddle_noise.inputs["Vector"])

        puddle_ramp = nt.nodes.new("ShaderNodeValToRGB")
        puddle_ramp.location = (-320, 20)
        # 0 = deep mirror puddle (roughness 0.02), 1 = damp granular asphalt (roughness 0.24)
        e0 = puddle_ramp.color_ramp.elements[0]
        e0.position = 0.40
        e0.color = (0.025, 0.025, 0.025, 1.0)
        e1 = puddle_ramp.color_ramp.elements[1]
        e1.position = 0.68
        e1.color = (0.26, 0.26, 0.26, 1.0)
        nt.links.new(puddle_noise.outputs["Fac"], puddle_ramp.inputs["Fac"])

        # Combine texture roughness variation * puddle mask so wet road has authentic specular breakup
        r_mul = nt.nodes.new("ShaderNodeMath")
        r_mul.operation = "MULTIPLY"
        r_mul.use_clamp = True
        r_mul.location = (40, 80)
        nt.links.new(rough_img.outputs["Color"], r_mul.inputs[0])
        nt.links.new(puddle_ramp.outputs["Color"], r_mul.inputs[1])

        r_min = nt.nodes.new("ShaderNodeMath")
        r_min.operation = "MAXIMUM"
        r_min.use_clamp = True
        r_min.inputs[1].default_value = 0.018
        r_min.location = (260, 80)
        nt.links.new(r_mul.outputs["Value"], r_min.inputs[0])
        nt.links.new(r_min.outputs["Value"], bsdf.inputs["Roughness"])

        # Add water clearcoat film on top of wet asphalt
        bsdf.inputs["Coat Weight"].default_value = 0.72
        bsdf.inputs["Coat Roughness"].default_value = 0.035
        bsdf.inputs["Coat IOR"].default_value = 1.333
        bsdf.inputs["Specular IOR Level"].default_value = 0.65
    else:
        r_dry = nt.nodes.new("ShaderNodeMath")
        r_dry.operation = "MULTIPLY"
        r_dry.use_clamp = True
        r_dry.inputs[1].default_value = 0.92
        r_dry.location = (220, 120)
        nt.links.new(rough_img.outputs["Color"], r_dry.inputs[0])
        nt.links.new(r_dry.outputs["Value"], bsdf.inputs["Roughness"])

    return mat


def make_car_paint_material(
    name: str,
    color_hex: str,
    metallic: float = 0.32,
    roughness: float = 0.14,
    coat_weight: float = 1.0,
    coat_roughness: float = 0.025,
    coat_ior: float = 1.55,
):
    """Glossy clearcoat automotive paint material (Principled BSDF with Coat Weight)."""
    existing = bpy.data.materials.get(name)
    if existing is not None:
        return existing
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = hex_to_linear(color_hex)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Coat Weight"].default_value = coat_weight
    bsdf.inputs["Coat Roughness"].default_value = coat_roughness
    bsdf.inputs["Coat IOR"].default_value = coat_ior
    bsdf.inputs["Specular IOR Level"].default_value = 0.6
    return mat


def make_metal_material(name: str, color_hex: str = "#dbe2ec", roughness: float = 0.18, metallic: float = 0.95):
    existing = bpy.data.materials.get(name)
    if existing is not None:
        return existing
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = hex_to_linear(color_hex)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    return mat


def make_rubber_material(name: str = "CarRubber", roughness: float = 0.72):
    existing = bpy.data.materials.get(name)
    if existing is not None:
        return existing
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.022, 0.024, 0.028, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Specular IOR Level"].default_value = 0.35
    return mat


def make_glass_material(
    name: str,
    tint_rgba: tuple[float, float, float, float] = (0.10, 0.18, 0.28, 1.0),
    alpha: float = 0.09,
    roughness: float = 0.02,
    coat_weight: float = 1.0,
    rain_droplets: bool = False,
):
    """Reflective semi-transparent windshield glass keeping 2.5D white heads & black outlines crisp inside."""
    existing = bpy.data.materials.get(name)
    if existing is not None:
        return existing
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.surface_render_method = "BLENDED"
    mat.use_backface_culling = False
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (520, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (200, 0)
    bsdf.inputs["Base Color"].default_value = tint_rgba
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["IOR"].default_value = 1.52
    bsdf.inputs["Specular IOR Level"].default_value = 0.96
    bsdf.inputs["Coat Weight"].default_value = coat_weight
    bsdf.inputs["Coat Roughness"].default_value = 0.012
    bsdf.inputs["Alpha"].default_value = alpha
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    # Grazing-angle Fresnel reflection boost (center stays crystal clear for driver face + outlines)
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.22
    lw.location = (-280, -80)
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.location = (-60, -80)
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (alpha, alpha, alpha, 1.0)
    ramp.color_ramp.elements[1].position = 0.88
    ramp.color_ramp.elements[1].color = (min(0.46, alpha + 0.30), min(0.46, alpha + 0.30), min(0.46, alpha + 0.30), 1.0)
    nt.links.new(lw.outputs["Facing"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Alpha"])

    if rain_droplets:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        tc.location = (-720, -340)
        vor = nt.nodes.new("ShaderNodeTexVoronoi")
        vor.feature = "F1"
        vor.inputs["Scale"].default_value = 46.0
        vor.location = (-500, -340)
        nt.links.new(tc.outputs["Object"], vor.inputs["Vector"])

        drop_ramp = nt.nodes.new("ShaderNodeValToRGB")
        drop_ramp.location = (-280, -340)
        drop_ramp.color_ramp.elements[0].position = 0.0
        drop_ramp.color_ramp.elements[0].color = (1.0, 1.0, 1.0, 1.0)
        drop_ramp.color_ramp.elements[1].position = 0.22
        drop_ramp.color_ramp.elements[1].color = (0.0, 0.0, 0.0, 1.0)
        nt.links.new(vor.outputs["Distance"], drop_ramp.inputs["Fac"])

        bump = nt.nodes.new("ShaderNodeBump")
        bump.location = (-40, -340)
        bump.inputs["Strength"].default_value = 0.35
        bump.inputs["Distance"].default_value = 0.008
        nt.links.new(drop_ramp.outputs["Color"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def make_emissive_material(name: str, color_hex: str, strength: float = 16.0):
    existing = bpy.data.materials.get(name)
    if existing is not None:
        return existing
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    col = hex_to_linear(color_hex)
    bsdf.inputs["Base Color"].default_value = col
    bsdf.inputs["Emission Color"].default_value = col
    bsdf.inputs["Emission Strength"].default_value = strength
    bsdf.inputs["Roughness"].default_value = 0.1
    return mat


def make_texture_card_material(name: str, image_path: Path, roughness: float = 0.35, emission_strength: float = 0.0, coat_weight: float = 0.1):
    """PBR material driven by a crisp Pillow-generated PNG (signs, screens, gauges, plates, calendar)."""
    existing = bpy.data.materials.get(name)
    if existing is not None:
        return existing
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Coat Weight"].default_value = coat_weight
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = _load_image(image_path, "sRGB")
    tex.location = (-320, 160)
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    if emission_strength > 0.0:
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def make_leaf_canopy_material(
    name: str,
    color_a_hex: str = "#2b6e29",
    color_b_hex: str = "#4fa83b",
    subsurface: float = 0.42,
):
    """Organic translucent leaf-cluster shader (ZERO outlines, rich backlit foliage glow)."""
    existing = bpy.data.materials.get(name)
    if existing is not None:
        return existing
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (560, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (240, 0)
    bsdf.inputs["Roughness"].default_value = 0.74
    bsdf.inputs["Subsurface Weight"].default_value = subsurface
    bsdf.inputs["Subsurface Scale"].default_value = 0.12
    bsdf.inputs["Specular IOR Level"].default_value = 0.16
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    # Per-island / spatial organic color variation across leaf tufts
    tc = nt.nodes.new("ShaderNodeTexCoord")
    tc.location = (-560, -40)
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 3.6
    noise.inputs["Detail"].default_value = 4.0
    noise.location = (-320, 120)
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])

    leaf_noise = nt.nodes.new("ShaderNodeTexNoise")
    leaf_noise.inputs["Scale"].default_value = 15.0
    leaf_noise.inputs["Detail"].default_value = 6.0
    leaf_noise.inputs["Roughness"].default_value = 0.65
    leaf_noise.location = (-320, -160)
    nt.links.new(tc.outputs["Object"], leaf_noise.inputs["Vector"])

    mix_col = nt.nodes.new("ShaderNodeMix")
    mix_col.data_type = "RGBA"
    mix_col.inputs[6].default_value = hex_to_linear(color_a_hex)
    mix_col.inputs[7].default_value = hex_to_linear(color_b_hex)
    mix_col.location = (-20, 120)
    nt.links.new(noise.outputs["Fac"], mix_col.inputs["Factor"])
    nt.links.new(mix_col.outputs[2], bsdf.inputs["Base Color"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.82
    bump.inputs["Distance"].default_value = 0.06
    bump.location = (0, -160)
    nt.links.new(leaf_noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def make_rain_streak_material(name: str = "RainStreakGlass", opacity: float = 0.14):
    """Subtle translucent diagonal rain-streak shader (NOT opaque white sticks)."""
    existing = bpy.data.materials.get(name)
    if existing is not None:
        return existing
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.surface_render_method = "BLENDED"
    mat.use_backface_culling = False
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (420, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (120, 0)
    bsdf.inputs["Base Color"].default_value = (0.78, 0.88, 1.0, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.04
    bsdf.inputs["IOR"].default_value = 1.333
    bsdf.inputs["Specular IOR Level"].default_value = 0.95
    bsdf.inputs["Alpha"].default_value = opacity
    bsdf.inputs["Emission Color"].default_value = (0.72, 0.84, 0.98, 1.0)
    bsdf.inputs["Emission Strength"].default_value = 0.18
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def import_cached_model(
    asset_or_role: str,
    name_prefix: str,
    collection=None,
    location: tuple[float, float, float] = (0.0, 0.0, 0.0),
    rotation_z: float = 0.0,
    scale: float = 1.0,
):
    """Import a cached CC0 .gltf/.glb/.blend asset cleanly with zero world outlines."""
    path = fetch_assets.get_model_path(asset_or_role, cache_dir=ASSET_CACHE_DIR)
    ext = path.suffix.lower()

    before = set(bpy.data.objects)
    if ext in (".gltf", ".glb"):
        bpy.ops.import_scene.gltf(filepath=str(path))
    elif ext == ".blend":
        with bpy.data.libraries.load(str(path), link=False) as (data_from, data_to):
            data_to.objects = list(data_from.objects)
        for obj in data_to.objects:
            if obj is not None:
                bpy.context.scene.collection.objects.link(obj)
    else:
        raise ValueError(f"Unsupported model extension: {path}")

    new_objs = [o for o in bpy.data.objects if o not in before]
    root_empty = bpy.data.objects.new(name_prefix, None)
    link_object(root_empty, collection)
    root_empty.location = location
    root_empty.rotation_euler = (0.0, 0.0, rotation_z)
    root_empty.scale = (scale, scale, scale)

    for obj in new_objs:
        link_object(obj, collection)
        if obj.parent is None:
            obj.parent = root_empty
        if obj.type == "MESH":
            set_smooth(obj)
            # Ensure imported world props never carry stray solidify/outline modifiers
            for m in list(obj.modifiers):
                if m.type == "SOLIDIFY":
                    obj.modifiers.remove(m)
            for slot in obj.material_slots:
                if slot.material and slot.material.use_nodes:
                    # Keep PBR realistic; disable backface culling surprises
                    slot.material.use_backface_culling = False
    return root_empty


def assert_no_world_outlines(objects: Iterable) -> None:
    """Guardrail verifying zero world/environment/vehicle objects have outline modifiers or shaders."""
    for obj in objects:
        if obj.get("is_stickman_character") or obj.get("is_stickman_prop"):
            continue
        for mod in getattr(obj, "modifiers", ()):
            if mod.type == "SOLIDIFY" and "outline" in mod.name.lower() or mod.name == "InkHull":
                raise AssertionError(f"World object '{obj.name}' illegally has outline modifier '{mod.name}'")
        for slot in getattr(obj, "material_slots", ()):
            if slot.material and "Stickman_Ink_Outline" in slot.material.name:
                raise AssertionError(f"World object '{obj.name}' illegally uses outline shader '{slot.material.name}'")
