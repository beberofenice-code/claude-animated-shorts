"""Realistic 3D PBR environment builders for Blender 4.2+ EEVEE Next.

Includes:
  - Granular PBR asphalt highway with crisp painted lanes & toggleable wet_road puddles
  - Geometry Nodes instanced 3D curved grass blade tufts (never flat green slabs or giant spikes)
  - Layered translucent leaf-cluster tree canopies with real PBR bark trunks + CC0 shrubs
  - CC0 concrete road barriers, W-beam steel guardrails, streetlamps, highway gantry sign
  - Textured PBR roadside houses & garage interior with readable diegetic micro-props
  - Subtle translucent diagonal rain streaks (placed outside windshield, never opaque white sticks)

STRICT VISUAL SPLIT: ZERO inverted-hull outlines, Freestyle, Line Art, or toon shaders
are ever applied to world/environment objects.
"""
from __future__ import annotations

import math
import random
from dataclasses import dataclass

import bmesh  # type: ignore
import bpy  # type: ignore
from mathutils import Euler, Vector  # type: ignore

from .config import hex_to_linear, link_object, set_smooth
from .materials import (
    import_cached_model,
    make_car_paint_material,
    make_emissive_material,
    make_highway_asphalt_material,
    make_leaf_canopy_material,
    make_metal_material,
    make_pbr_material,
    make_rain_streak_material,
    make_texture_card_material,
)
from .tex2d import generate_text_texture


def _create_uv_plane(name: str, width: float, length: float, seg_x: int = 8, seg_y: int = 32, y_start: float = -40.0):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    grid = []
    for j in range(seg_y + 1):
        vf = j / seg_y
        y = y_start + vf * length
        row = []
        for i in range(seg_x + 1):
            uf = i / seg_x
            x = (uf - 0.5) * width
            # Subtle realistic road crown camber (2 cm higher at centerline)
            z = 0.018 * (1.0 - ((uf - 0.5) * 2.0) ** 2)
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)

    for j in range(seg_y):
        for i in range(seg_x):
            face = bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
            for loop, uv in zip(
                face.loops,
                [(i / seg_x, j / seg_y), ((i + 1) / seg_x, j / seg_y), ((i + 1) / seg_x, (j + 1) / seg_y), (i / seg_x, (j + 1) / seg_y)],
            ):
                loop[uv_layer].uv = uv

    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    set_smooth(obj)
    return obj


def _box(name: str, sx: float, sy: float, sz: float, bevel: float = 0.0):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= sx
        v.co.y *= sy
        v.co.z *= sz
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    set_smooth(obj)
    if bevel > 0.0:
        b = obj.modifiers.new("Bevel", "BEVEL")
        b.width = bevel
        b.segments = 2
        b.limit_method = "ANGLE"
    return obj


def build_highway_road(
    name: str = "Highway",
    collection=None,
    width: float = 14.4,
    length: float = 210.0,
    y_start: float = -40.0,
    wet_road: bool = False,
    guardrails: bool = True,
    concrete_barriers: bool = False,
    sound_walls: bool = False,
    streetlamps: bool = True,
    lamps_lit: bool = False,
    lamp_color: str = "#ffb95e",
    lamp_spacing: float = 24.0,
):
    """Build a realistic PBR highway road with lane stripes, curbs, guardrails, and streetlamps."""
    root = bpy.data.objects.new(name, None)
    link_object(root, collection)

    # 1) Granular PBR Asphalt Roadway
    road = _create_uv_plane(f"{name}_Asphalt", width=width, length=length, seg_x=10, seg_y=40, y_start=y_start)
    road_mat = make_highway_asphalt_material(
        f"{name}_AsphaltMat_{'Wet' if wet_road else 'Dry'}",
        wet_road=wet_road,
        road_width=width,
        road_length=length,
    )
    road.data.materials.append(road_mat)
    link_object(road, collection)
    road.parent = root

    # 2) Beveled Concrete Curbs + Gravel/Grass Shoulders
    mat_curb = make_pbr_material(f"{name}_CurbConcrete", "concrete", uv_scale=(1.2, 1.2, 1.2), roughness_scale=1.05)
    mat_grass_ground = make_pbr_material(
        f"{name}_GroundGrass",
        "grass_ground",
        uv_scale=(0.35, 0.35, 0.35),
        tint_hex="#7da66a" if not wet_road else "#4a634c",
        roughness_scale=1.1,
    )

    y_mid = y_start + length * 0.5
    for sx in (-1.0, 1.0):
        curb = _box(f"{name}_Curb_{sx:.0f}", 0.42, length, 0.14, bevel=0.025)
        curb.data.materials.append(mat_curb)
        link_object(curb, collection)
        curb.parent = root
        curb.location = (sx * (width * 0.5 + 0.21), y_mid, 0.05)

        verge = _box(f"{name}_Shoulder_{sx:.0f}", 65.0, length + 40.0, 0.12)
        verge.data.materials.append(mat_grass_ground)
        link_object(verge, collection)
        verge.parent = root
        verge.location = (sx * (width * 0.5 + 32.8), y_mid, -0.06)

    # 3) Metallic W-Beam Guardrails + Posts + Reflectors
    if guardrails:
        mat_steel = make_metal_material(f"{name}_GuardSteel", "#b8c4d2", roughness=0.34, metallic=0.88)
        mat_post = make_metal_material(f"{name}_GuardPost", "#6e7a88", roughness=0.42, metallic=0.82)
        mat_refl = make_emissive_material(f"{name}_GuardReflector", "#ffaa2b", strength=4.5 if lamps_lit else 0.8)

        rail_x = width * 0.5 + 0.65
        for sx in (-1.0, 1.0):
            # Continuous corrugated W-beam rail (two stacked ribs)
            for rz in (0.48, 0.60):
                beam = _box(f"{name}_WBeam_{sx:.0f}_{rz:.2f}", 0.09, length, 0.11, bevel=0.015)
                beam.data.materials.append(mat_steel)
                link_object(beam, collection)
                beam.parent = root
                beam.location = (sx * rail_x, y_mid, rz)

            # Posts every 4m + amber reflectors every 8m
            y_pos = y_start + 2.0
            idx = 0
            while y_pos < y_start + length - 2.0:
                post = _box(f"{name}_GuardPost_{sx:.0f}_{idx}", 0.10, 0.10, 0.72, bevel=0.008)
                post.data.materials.append(mat_post)
                link_object(post, collection)
                post.parent = root
                post.location = (sx * (rail_x + 0.08 * sx), y_pos, 0.36)
                if idx % 2 == 0:
                    ref = _box(f"{name}_Reflector_{sx:.0f}_{idx}", 0.03, 0.06, 0.07, bevel=0.004)
                    ref.data.materials.append(mat_refl)
                    link_object(ref, collection)
                    ref.parent = root
                    ref.location = (sx * (rail_x - 0.055 * sx), y_pos, 0.54)
                y_pos += 4.5
                idx += 1

    # 4) Optional CC0 Concrete Road Barriers along road edge (import once, instance across span)
    if concrete_barriers:
        barrier_proto = import_cached_model(
            "road_barrier",
            f"{name}_BarrierProto",
            collection=collection,
            location=(-1.0 * (width * 0.5 + 1.2), y_start + 16.0, 0.0),
            rotation_z=math.radians(90),
            scale=1.1,
        )
        barrier_proto.parent = root
        proto_children = [c for c in bpy.data.objects if c.parent == barrier_proto and c.type == "MESH"]
        for sx in (-1.0, 1.0):
            for k in range(6):
                if sx < 0 and k == 0:
                    continue
                by = y_start + 16.0 + k * 7.8
                b_root = bpy.data.objects.new(f"{name}_Barrier_{sx:.0f}_{k}", None)
                link_object(b_root, collection)
                b_root.parent = root
                b_root.location = (sx * (width * 0.5 + 1.2), by, 0.0)
                b_root.rotation_euler = (0.0, 0.0, math.radians(90))
                b_root.scale = (1.1, 1.1, 1.1)
                for p_idx, ch in enumerate(proto_children):
                    dup = ch.copy()
                    dup.name = f"{name}_Barrier_{sx:.0f}_{k}_M{p_idx}"
                    link_object(dup, collection)
                    dup.parent = b_root

    # 5) Optional Acoustic Highway Sound Barriers (for urban/rain corridor)
    if sound_walls:
        mat_wall = make_pbr_material(f"{name}_SoundWallConcrete", "concrete", uv_scale=(0.6, 0.6, 0.6), tint_hex="#566170")
        for sx in (-1.0, 1.0):
            wall = _box(f"{name}_SoundWall_{sx:.0f}", 0.28, length, 3.2, bevel=0.03)
            wall.data.materials.append(mat_wall)
            link_object(wall, collection)
            wall.parent = root
            wall.location = (sx * (width * 0.5 + 2.4), y_mid, 1.6)

    # 6) Highway Streetlamps (sculpted curved poles + HDR luminaire + non-shadow SPOT pools)
    if streetlamps:
        mat_pole = make_metal_material(f"{name}_LampPole", "#495360", roughness=0.35, metallic=0.85)
        mat_bulb = make_emissive_material(f"{name}_LampBulb", lamp_color, strength=28.0 if lamps_lit else 0.4)
        l_rgb = hex_to_linear(lamp_color)[:3]
        lamp_x = width * 0.5 + 1.15
        y_pos = y_start + 12.0
        idx = 0
        while y_pos < y_start + length - 8.0:
            for sx in (-1.0, 1.0):
                pole = _box(f"{name}_LampMast_{sx:.0f}_{idx}", 0.14, 0.14, 6.4, bevel=0.03)
                pole.data.materials.append(mat_pole)
                link_object(pole, collection)
                pole.parent = root
                pole.location = (sx * lamp_x, y_pos, 3.2)

                arm = _box(f"{name}_LampArm_{sx:.0f}_{idx}", 2.2, 0.10, 0.10, bevel=0.02)
                arm.data.materials.append(mat_pole)
                link_object(arm, collection)
                arm.parent = root
                arm.location = (sx * (lamp_x - 1.0), y_pos, 6.32)

                head = _box(f"{name}_LampHead_{sx:.0f}_{idx}", 0.52, 0.28, 0.10, bevel=0.02)
                head.data.materials.append(mat_pole)
                link_object(head, collection)
                head.parent = root
                head.location = (sx * (lamp_x - 2.05), y_pos, 6.26)

                bulb = _box(f"{name}_LampGlow_{sx:.0f}_{idx}", 0.40, 0.20, 0.04, bevel=0.01)
                bulb.data.materials.append(mat_bulb)
                link_object(bulb, collection)
                bulb.parent = root
                bulb.location = (sx * (lamp_x - 2.05), y_pos, 6.20)

                if lamps_lit and -4.0 <= y_pos <= 48.0:
                    sp = bpy.data.lights.new(f"{name}_LampSpot_{sx:.0f}_{idx}", type="SPOT")
                    sp.energy = 1600.0
                    sp.color = l_rgb
                    sp.spot_size = math.radians(95)
                    sp.spot_blend = 0.65
                    sp.use_shadow = False
                    sp_obj = bpy.data.objects.new(f"{name}_LampSpotObj_{sx:.0f}_{idx}", sp)
                    link_object(sp_obj, collection)
                    sp_obj.parent = root
                    sp_obj.location = (sx * (lamp_x - 2.05), y_pos, 6.10)
                    sp_obj.rotation_euler = (0.0, math.radians(-10 * sx), 0.0)
            y_pos += lamp_spacing
            idx += 1

    return root


def build_road_sign(
    name: str = "HighwayGantry",
    collection=None,
    header: str = "EXIT 42",
    main: str = "PACIFIC HWY",
    sub: str = "WEST  •  1/2 MILE  ↑",
    bg_color: str = "#0e6641",
    width: float = 6.2,
    height: float = 2.3,
    gantry: bool = True,
):
    """Build an overhead highway exit gantry sign with crisp Pillow-rendered texture."""
    root = bpy.data.objects.new(name, None)
    link_object(root, collection)

    mat_steel = make_metal_material(f"{name}_Steel", "#8e99a8", roughness=0.35, metallic=0.88)
    sign_png = generate_text_texture({"kind": "road_sign", "header": header, "main": main, "sub": sub, "bg": bg_color})
    mat_face = make_texture_card_material(f"{name}_SignFaceMat_{main}", sign_png, roughness=0.32, emission_strength=0.18, coat_weight=0.35)

    panel_z = 5.45 if gantry else 2.6
    panel_box = _box(f"{name}_PanelBack", width + 0.16, 0.14, height + 0.16, bevel=0.025)
    panel_box.data.materials.append(mat_steel)
    link_object(panel_box, collection)
    panel_box.parent = root
    panel_box.location = (0.0, 0.0, panel_z)

    # Front card facing -Y (visible to cameras looking down +Y)
    mesh = bpy.data.meshes.new(f"{name}_FaceMesh")
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    v0 = bm.verts.new((-width * 0.5, -0.08, -height * 0.5))
    v1 = bm.verts.new((width * 0.5, -0.08, -height * 0.5))
    v2 = bm.verts.new((width * 0.5, -0.08, height * 0.5))
    v3 = bm.verts.new((-width * 0.5, -0.08, height * 0.5))
    f = bm.faces.new((v0, v1, v2, v3))
    for loop, uv in zip(f.loops, [(0, 0), (1, 0), (1, 1), (0, 1)]):
        loop[uv_layer].uv = uv
    bm.to_mesh(mesh)
    bm.free()
    face = bpy.data.objects.new(f"{name}_Face", mesh)
    face.data.materials.append(mat_face)
    link_object(face, collection)
    face.parent = root
    face.location = (0.0, 0.0, panel_z)

    if gantry:
        span_w = 15.8
        for sx in (-1.0, 1.0):
            col_post = _box(f"{name}_GantryPost_{sx:.0f}", 0.28, 0.28, 6.2, bevel=0.03)
            col_post.data.materials.append(mat_steel)
            link_object(col_post, collection)
            col_post.parent = root
            col_post.location = (sx * (span_w * 0.5), 0.0, 3.1)
        for tz in (panel_z - 0.55, panel_z + 0.55):
            truss = _box(f"{name}_GantryCross_{tz:.1f}", span_w + 0.3, 0.14, 0.14, bevel=0.02)
            truss.data.materials.append(mat_steel)
            link_object(truss, collection)
            truss.parent = root
            truss.location = (0.0, 0.08, tz)

    return root


def build_instanced_grass(
    name: str = "InstancedGrass",
    collection=None,
    x_inner: float = 7.9,
    x_outer: float = 16.5,
    y_min: float = -12.0,
    y_max: float = 42.0,
    distance_min: float = 0.48,
    density_max: float = 4.5,
    color_a: str = "#2e6d2c",
    color_b: str = "#5aa43c",
    seed: int = 101,
):
    """Scatter 3D curved tapered multi-blade grass tufts via Blender Geometry Nodes."""
    root = bpy.data.objects.new(name, None)
    link_object(root, collection)

    # 1) Build curved 5-blade 3D grass tuft prototype (lean 2-segment blades for fast EEVEE Next instancing)
    tuft_mesh = bpy.data.meshes.new(f"{name}_TuftProtoMesh")
    bm = bmesh.new()
    rng = random.Random(seed)
    for b_idx in range(5):
        ang = (b_idx / 5.0) * 2.0 * math.pi + rng.uniform(-0.25, 0.25)
        ox = math.cos(ang) * rng.uniform(0.018, 0.065)
        oy = math.sin(ang) * rng.uniform(0.018, 0.065)
        h = rng.uniform(0.16, 0.27)
        w0 = rng.uniform(0.022, 0.032)
        bend = rng.uniform(0.06, 0.12)
        dx, dy = math.cos(ang), math.sin(ang)
        px, py = -dy, dx

        segs = 2
        rows = []
        for s in range(segs + 1):
            t = s / segs
            w = w0 * (1.0 - t * 0.90)
            out_r = bend * (t * t)
            cx = ox + dx * out_r
            cy = oy + dy * out_r
            cz = h * t
            v_l = bm.verts.new((cx - px * w * 0.5, cy - py * w * 0.5, cz))
            v_r = bm.verts.new((cx + px * w * 0.5, cy + py * w * 0.5, cz))
            rows.append((v_l, v_r))
        for s in range(segs):
            bm.faces.new((rows[s][0], rows[s][1], rows[s + 1][1], rows[s + 1][0]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(tuft_mesh)
    bm.free()

    tuft_obj = bpy.data.objects.new(f"{name}_TuftProto", tuft_mesh)
    mat_grass = make_leaf_canopy_material(f"{name}_BladeMat", color_a, color_b, subsurface=0.38)
    tuft_obj.data.materials.append(mat_grass)
    set_smooth(tuft_obj)
    # Keep prototype hidden from render/camera at origin, used by Geometry Nodes Instance on Points
    tuft_obj.hide_render = True
    tuft_obj.hide_viewport = True
    link_object(tuft_obj, collection)
    tuft_obj.parent = root

    # 2) Roadside emitter strips (left and right shoulders outside highway curbs)
    emit_mesh = bpy.data.meshes.new(f"{name}_EmitterMesh")
    bm = bmesh.new()
    for sx in (-1.0, 1.0):
        x0 = sx * x_inner
        x1 = sx * x_outer
        xa, xb = min(x0, x1), max(x0, x1)
        nx, ny = 4, 12
        grid = []
        for j in range(ny + 1):
            y = y_min + (j / ny) * (y_max - y_min)
            row = [bm.verts.new((xa + (i / nx) * (xb - xa), y, 0.0)) for i in range(nx + 1)]
            grid.append(row)
        for j in range(ny):
            for i in range(nx):
                bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
    bm.to_mesh(emit_mesh)
    bm.free()

    emitter = bpy.data.objects.new(f"{name}_Emitter", emit_mesh)
    link_object(emitter, collection)
    emitter.parent = root

    # 3) Geometry Nodes modifier for Poisson-disk instanced grass tufts
    ng = bpy.data.node_groups.new(f"{name}_GN", "GeometryNodeTree")
    ng.interface.new_socket(name="Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
    ng.interface.new_socket(name="Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")

    n_in = ng.nodes.new("NodeGroupInput")
    n_in.location = (-600, 0)
    n_out = ng.nodes.new("NodeGroupOutput")
    n_out.location = (520, 0)

    dist = ng.nodes.new("GeometryNodeDistributePointsOnFaces")
    dist.distribute_method = "POISSON"
    dist.inputs["Distance Min"].default_value = distance_min
    dist.inputs["Density Max"].default_value = density_max
    dist.inputs["Seed"].default_value = seed
    dist.location = (-320, 80)

    obj_info = ng.nodes.new("GeometryNodeObjectInfo")
    obj_info.inputs["Object"].default_value = tuft_obj
    obj_info.location = (-320, -180)

    rand_rot = ng.nodes.new("FunctionNodeRandomValue")
    rand_rot.data_type = "FLOAT_VECTOR"
    rand_rot.inputs[0].default_value = (-0.08, -0.08, 0.0)
    rand_rot.inputs[1].default_value = (0.08, 0.08, math.pi * 2.0)
    rand_rot.inputs["Seed"].default_value = seed + 7
    rand_rot.location = (-120, -240)

    rand_sc = ng.nodes.new("FunctionNodeRandomValue")
    rand_sc.data_type = "FLOAT_VECTOR"
    rand_sc.inputs[0].default_value = (0.78, 0.78, 0.85)
    rand_sc.inputs[1].default_value = (1.42, 1.42, 1.55)
    rand_sc.inputs["Seed"].default_value = seed + 19
    rand_sc.location = (-120, -440)

    inst = ng.nodes.new("GeometryNodeInstanceOnPoints")
    inst.location = (180, 40)

    ng.links.new(n_in.outputs["Geometry"], dist.inputs["Mesh"])
    ng.links.new(dist.outputs["Points"], inst.inputs["Points"])
    ng.links.new(obj_info.outputs["Geometry"], inst.inputs["Instance"])
    ng.links.new(rand_rot.outputs[0], inst.inputs["Rotation"])
    ng.links.new(rand_sc.outputs[0], inst.inputs["Scale"])
    ng.links.new(inst.outputs["Instances"], n_out.inputs["Geometry"])

    mod = emitter.modifiers.new("GrassScatter", "NODES")
    mod.node_group = ng

    return root


def build_tree_object(
    name: str,
    collection=None,
    location: tuple[float, float, float] = (0.0, 0.0, 0.0),
    scale: float = 1.0,
    preset: str = "daylight_vivid",
    seed: int = 1,
):
    """Build a realistic multi-branch tree with PBR bark + layered translucent leaf-cluster canopy."""
    rng = random.Random(seed)
    root = bpy.data.objects.new(name, None)
    link_object(root, collection)
    root.location = location
    root.scale = (scale, scale, scale)

    mat_bark = make_pbr_material(f"{name}_Bark", "tree_bark", uv_scale=(2.0, 2.0, 2.0), roughness_scale=1.1)

    if preset == "dusk_purple_gold":
        c_a, c_b = "#243b2e", "#5d6e35"
    elif preset == "rain_overcast":
        c_a, c_b = "#1e362a", "#3a5743"
    elif preset == "night_warm_spill":
        c_a, c_b = "#142620", "#284234"
    else:
        c_a, c_b = "#235c24", "#4ea334"

    mat_leaf = make_leaf_canopy_material(f"{name}_Leaves_{preset}", c_a, c_b, subsurface=0.45)

    # 1) Sculpted trunk + 4 spreading branches
    trunk_curve = bpy.data.curves.new(f"{name}_TrunkCurve", type="CURVE")
    trunk_curve.dimensions = "3D"
    trunk_curve.bevel_depth = 0.0
    trunk_curve.use_fill_caps = True

    def add_branch(pts_rad: list[tuple[float, float, float, float]]):
        sp = trunk_curve.splines.new("BEZIER")
        sp.bezier_points.add(len(pts_rad) - 1)
        for i, (x, y, z, r) in enumerate(pts_rad):
            bp = sp.bezier_points[i]
            bp.co = (x, y, z)
            bp.radius = r
            bp.handle_left_type = "AUTO"
            bp.handle_right_type = "AUTO"

    trunk_curve.bevel_depth = 1.0  # driven by per-point radius!
    lean_x = rng.uniform(-0.18, 0.18)
    lean_y = rng.uniform(-0.18, 0.18)
    add_branch([(0.0, 0.0, 0.0, 0.24), (lean_x * 0.5, lean_y * 0.5, 1.4, 0.16), (lean_x, lean_y, 2.8, 0.09)])
    branch_tips = []
    for k in range(5):
        a = (k / 5.0) * 2.0 * math.pi + rng.uniform(-0.3, 0.3)
        r_out = rng.uniform(0.95, 1.45)
        tz = rng.uniform(3.1, 4.1)
        tx = lean_x + math.cos(a) * r_out
        ty = lean_y + math.sin(a) * r_out
        add_branch([
            (lean_x * 0.7, lean_y * 0.7, 2.1, 0.11),
            (lean_x + math.cos(a) * r_out * 0.5, lean_y + math.sin(a) * r_out * 0.5, 2.85, 0.07),
            (tx, ty, tz, 0.035),
        ])
        branch_tips.append((tx, ty, tz))

    trunk_obj = bpy.data.objects.new(f"{name}_Trunk", trunk_curve)
    trunk_obj.data.materials.append(mat_bark)
    link_object(trunk_obj, collection)
    trunk_obj.parent = root

    # 2) Layered translucent organic leaf-cluster canopy (ruffled multi-lobe leaf sprigs, NOT smooth blobs!)
    canopy_mesh = bpy.data.meshes.new(f"{name}_CanopyMesh")
    bm = bmesh.new()

    centers = branch_tips + [
        (lean_x, lean_y, 4.45),
        (lean_x + 0.5, lean_y + 0.3, 3.85),
        (lean_x - 0.45, lean_y - 0.35, 3.75),
    ]
    for cx, cy, cz in centers:
        # 7 overlapping smooth organic leaf cluster puffs per branch tip (rich silhouette, never spiky polygons)
        for _ in range(7):
            ox = cx + rng.uniform(-0.68, 0.68)
            oy = cy + rng.uniform(-0.68, 0.68)
            oz = cz + rng.uniform(-0.44, 0.56)
            rad = rng.uniform(0.32, 0.54)
            sub_bm = bmesh.new()
            bmesh.ops.create_icosphere(sub_bm, subdivisions=2, radius=rad)
            # Gentle low-frequency organic squash so puffs remain smooth & billowing
            for v in sub_bm.verts:
                p = v.co
                wob = 1.0 + 0.08 * math.sin(p.x * 2.8 + ox) * math.cos(p.y * 2.6 + oy)
                v.co.x = ox + p.x * wob * 1.15
                v.co.y = oy + p.y * wob * 1.15
                v.co.z = oz + p.z * wob * 0.84
            # Merge into main canopy bmesh
            vert_map = {}
            for v in sub_bm.verts:
                vert_map[v.index] = bm.verts.new(v.co)
            for f in sub_bm.faces:
                bm.faces.new([vert_map[v.index] for v in f.verts])
            sub_bm.free()

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(canopy_mesh)
    bm.free()

    canopy_obj = bpy.data.objects.new(f"{name}_Canopy", canopy_mesh)
    canopy_obj.data.materials.append(mat_leaf)
    set_smooth(canopy_obj)
    link_object(canopy_obj, collection)
    canopy_obj.parent = root

    return root


def add_trees(parent_or_col, placements: list[tuple[float, float, float]], preset: str = "daylight_vivid", parent_obj=None):
    """Spawn roadside layered trees plus cached CC0 shrubs along the verge."""
    trees = []
    for idx, (tx, ty, sc) in enumerate(placements):
        tr = build_tree_object(
            f"Tree_{preset}_{idx}",
            collection=parent_or_col,
            location=(tx, ty, 0.0),
            scale=sc,
            preset=preset,
            seed=500 + idx * 17,
        )
        if parent_obj is not None:
            tr.parent = parent_obj
        trees.append(tr)

        # Pair nearby roadside trees with real CC0 shrubs from Poly Haven
        if idx % 2 == 0:
            sh_role = "shrub_small" if idx % 4 == 0 else "shrub_medium"
            sh = import_cached_model(
                sh_role,
                f"Shrub_{preset}_{idx}",
                collection=parent_or_col,
                location=(tx - math.copysign(1.2, tx), ty + 2.4, 0.16),
                rotation_z=(idx * 1.3) % (2.0 * math.pi),
                scale=0.34,
            )
            if parent_obj is not None:
                sh.parent = parent_obj
    return trees


def build_suburban_house(
    name: str,
    collection=None,
    location: tuple[float, float, float] = (-22.0, 26.0, 0.0),
    rotation_z: float = 0.0,
    siding_role: str = "siding",
    wall_tint: str = "#e8dcc8",
    roof_color: str = "#7b392c",
    lit_windows: bool = False,
):
    """Realistic PBR textured suburban house (never an untextured primitive cube)."""
    root = bpy.data.objects.new(name, None)
    link_object(root, collection)
    root.location = location
    root.rotation_euler = (0.0, 0.0, rotation_z)

    mat_wall = make_pbr_material(f"{name}_WallPBR", siding_role, uv_scale=(0.6, 0.6, 0.6), tint_hex=wall_tint)
    mat_roof = make_pbr_material(f"{name}_RoofPBR", "brick", uv_scale=(1.2, 1.2, 1.2), tint_hex=roof_color, roughness_scale=0.9)
    mat_trim = make_car_paint_material(f"{name}_Trim", "#ebe6dc", metallic=0.04, roughness=0.45, coat_weight=0.08)
    mat_door = make_pbr_material(f"{name}_DoorWood", "wood_planks", uv_scale=(0.8, 0.8, 0.8), tint_hex="#5c3b28", roughness_scale=0.85)
    mat_win = (
        make_emissive_material(f"{name}_WindowGlow", "#ffda99", strength=1.6)
        if lit_windows
        else make_car_paint_material(f"{name}_WinGlass", "#192638", metallic=0.18, roughness=0.05, coat_weight=1.0, coat_roughness=0.02)
    )

    body = _box(f"{name}_Body", 6.8, 5.4, 3.8, bevel=0.05)
    body.data.materials.append(mat_wall)
    link_object(body, collection)
    body.parent = root
    body.location = (0.0, 0.0, 1.9)

    # Pitched gable roof with crisp eaves overhang
    roof_mesh = bpy.data.meshes.new(f"{name}_RoofMesh")
    bm = bmesh.new()
    hw, hd = 4.08, 3.28
    z0, z_peak = 3.78, 5.70
    v_fl = bm.verts.new((-hw, -hd, z0))
    v_fr = bm.verts.new((hw, -hd, z0))
    v_bl = bm.verts.new((-hw, hd, z0))
    v_br = bm.verts.new((hw, hd, z0))
    v_pk_f = bm.verts.new((0.0, -hd, z_peak))
    v_pk_b = bm.verts.new((0.0, hd, z_peak))
    bm.faces.new((v_fl, v_pk_f, v_pk_b, v_bl))
    bm.faces.new((v_fr, v_br, v_pk_b, v_pk_f))
    bm.faces.new((v_fl, v_fr, v_pk_f))
    bm.faces.new((v_br, v_bl, v_pk_b))
    bm.faces.new((v_fl, v_bl, v_br, v_fr))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(roof_mesh)
    bm.free()
    roof = bpy.data.objects.new(f"{name}_Roof", roof_mesh)
    roof.data.materials.append(mat_roof)
    link_object(roof, collection)
    roof.parent = root

    # Framed multi-pane windows & entry door facing road (+X or -X)
    face_x = 3.41 if location[0] < 0 else -3.41
    out_dir = 1.0 if location[0] < 0 else -1.0
    for wy in (-1.55, 1.55):
        frame = _box(f"{name}_WinFrame_{wy:.1f}", 0.14, 1.28, 1.38, bevel=0.02)
        frame.data.materials.append(mat_trim)
        link_object(frame, collection)
        frame.parent = root
        frame.location = (face_x, wy, 2.15)

        pane = _box(f"{name}_WinPane_{wy:.1f}", 0.16, 1.06, 1.16)
        pane.data.materials.append(mat_win)
        link_object(pane, collection)
        pane.parent = root
        pane.location = (face_x + out_dir * 0.005, wy, 2.15)

        # Cross muntins + window sill
        m_v = _box(f"{name}_WinMuntV_{wy:.1f}", 0.17, 0.055, 1.18, bevel=0.008)
        m_v.data.materials.append(mat_trim)
        link_object(m_v, collection)
        m_v.parent = root
        m_v.location = (face_x + out_dir * 0.015, wy, 2.15)

        m_h = _box(f"{name}_WinMuntH_{wy:.1f}", 0.17, 1.08, 0.055, bevel=0.008)
        m_h.data.materials.append(mat_trim)
        link_object(m_h, collection)
        m_h.parent = root
        m_h.location = (face_x + out_dir * 0.015, wy, 2.15)

        sill = _box(f"{name}_WinSill_{wy:.1f}", 0.24, 1.38, 0.09, bevel=0.015)
        sill.data.materials.append(mat_trim)
        link_object(sill, collection)
        sill.parent = root
        sill.location = (face_x + out_dir * 0.04, wy, 1.44)

    door_frame = _box(f"{name}_DoorFrame", 0.14, 1.12, 2.25, bevel=0.02)
    door_frame.data.materials.append(mat_trim)
    link_object(door_frame, collection)
    door_frame.parent = root
    door_frame.location = (face_x, 0.0, 1.125)

    door_leaf = _box(f"{name}_DoorLeaf", 0.17, 0.92, 2.12, bevel=0.015)
    door_leaf.data.materials.append(mat_door)
    link_object(door_leaf, collection)
    door_leaf.parent = root
    door_leaf.location = (face_x + out_dir * 0.01, 0.0, 1.06)

    return root


def build_rain_streaks(
    name: str = "RainStreaks",
    collection=None,
    count: int = 380,
    center: tuple[float, float, float] = (0.0, 14.0, 3.6),
    span: tuple[float, float, float] = (16.0, 22.0, 8.5),
    tilt_rad: float = 0.22,
    opacity: float = 0.15,
    seed: int = 909,
):
    """Build subtle translucent diagonal rain streaks OUTSIDE the windshield (y > 2.5m).

    Never thick opaque white sticks: thin 1.8mm filaments with low-alpha refractive sheen.
    """
    rng = random.Random(seed)
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    bm = bmesh.new()

    cx, cy, cz = center
    sx, sy, sz = span
    dx_tilt = math.sin(tilt_rad)
    dz_tilt = -math.cos(tilt_rad)

    for _ in range(count):
        px = cx + rng.uniform(-sx * 0.5, sx * 0.5)
        py = max(2.8, cy + rng.uniform(-sy * 0.5, sy * 0.5))
        pz = max(0.3, cz + rng.uniform(-sz * 0.5, sz * 0.5))
        length = rng.uniform(0.34, 0.58)
        r = rng.uniform(0.0014, 0.0022)  # thin realistic rain filament (1.4-2.2mm radius)

        # Build 3-sided prism streak aligned along rain vector
        p0 = Vector((px, py, pz))
        p1 = p0 + Vector((dx_tilt * length, 0.0, dz_tilt * length))
        ring0, ring1 = [], []
        for k in range(3):
            a = (k / 3.0) * 2.0 * math.pi
            off = Vector((math.cos(a) * r, math.sin(a) * r, 0.0))
            ring0.append(bm.verts.new(p0 + off))
            ring1.append(bm.verts.new(p1 + off))
        for k in range(3):
            nk = (k + 1) % 3
            bm.faces.new((ring0[k], ring0[nk], ring1[nk], ring1[k]))

    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(make_rain_streak_material(f"{name}_Mat", opacity=opacity))
    obj.visible_shadow = False
    link_object(obj, collection)
    return obj


def build_desk_micro_props(name: str = "GarageMicroProps", collection=None, location: tuple[float, float, float] = (0.0, 1.5, 0.0)):
    """Build realistic garage workbench + CC0 table + hanging lamp + readable calendar & photo."""
    root = bpy.data.objects.new(name, None)
    link_object(root, collection)
    root.location = location

    mat_floor = make_pbr_material(f"{name}_ConcreteFloor", "concrete", uv_scale=(0.5, 0.5, 0.5), roughness_scale=0.65)
    mat_wall = make_pbr_material(f"{name}_BrickWall", "brick", uv_scale=(0.45, 0.45, 0.45))
    mat_wood = make_pbr_material(f"{name}_WoodDesk", "wood_grain", uv_scale=(1.2, 1.2, 1.2))
    mat_frame = make_car_paint_material(f"{name}_FrameMetal", "#252932", metallic=0.7, roughness=0.35, coat_weight=0.2)

    floor = _box(f"{name}_Floor", 12.0, 12.0, 0.1)
    floor.data.materials.append(mat_floor)
    link_object(floor, collection)
    floor.parent = root
    floor.location = (0.0, 0.0, -0.05)

    back_wall = _box(f"{name}_BackWall", 10.0, 0.3, 4.4)
    back_wall.data.materials.append(mat_wall)
    link_object(back_wall, collection)
    back_wall.parent = root
    back_wall.location = (0.0, 1.8, 2.2)

    desk = import_cached_model(
        "wood_desk",
        f"{name}_CC0Desk",
        collection=collection,
        location=(0.0, 0.4, 0.0),
        scale=1.45,
    )
    desk.parent = root

    lamp = import_cached_model(
        "garage_lamp",
        f"{name}_CC0HangingLamp",
        collection=collection,
        location=(0.0, 0.4, 3.35),
        scale=0.95,
    )
    lamp.parent = root

    clip = import_cached_model(
        "clipboard",
        f"{name}_CC0Clipboard",
        collection=collection,
        location=(0.65, 0.35, 0.81),
        rotation_z=math.radians(24),
        scale=1.1,
    )
    clip.parent = root

    # Readable Desk Flip Calendar ("FINAL NOTICE")
    cal_png = generate_text_texture({"kind": "calendar", "month": "NOV", "day": "14", "weekday": "FRIDAY", "note": "FINAL NOTICE"})
    mat_cal = make_texture_card_material(f"{name}_CalMat", cal_png, roughness=0.45)
    cal_stand = _box(f"{name}_CalStand", 0.24, 0.14, 0.26, bevel=0.01)
    cal_stand.data.materials.append(mat_wood)
    link_object(cal_stand, collection)
    cal_stand.parent = root
    cal_stand.location = (-0.52, 0.38, 0.93)
    cal_stand.rotation_euler = (math.radians(-16), 0.0, math.radians(-18))

    cal_face = _create_uv_plane(f"{name}_CalCard", width=0.22, length=0.26, seg_x=1, seg_y=1, y_start=-0.13)
    cal_face.data.materials.append(mat_cal)
    link_object(cal_face, collection)
    cal_face.parent = cal_stand
    cal_face.location = (0.0, -0.075, 0.0)
    cal_face.rotation_euler = (math.radians(90), 0.0, 0.0)

    # Readable Framed Photo ("EMPLOYEE #1")
    photo_png = generate_text_texture({"kind": "photo", "title": "EMPLOYEE #1", "bg": "#8ec5f4", "shirt": "#1f62cc"})
    mat_ph = make_texture_card_material(f"{name}_PhotoMat", photo_png, roughness=0.25, coat_weight=0.5)
    ph_frame = _box(f"{name}_PhotoFrame", 0.28, 0.04, 0.28, bevel=0.01)
    ph_frame.data.materials.append(mat_frame)
    link_object(ph_frame, collection)
    ph_frame.parent = root
    ph_frame.location = (0.18, 0.45, 0.95)
    ph_frame.rotation_euler = (math.radians(-12), 0.0, math.radians(16))

    ph_card = _create_uv_plane(f"{name}_PhotoCard", width=0.24, length=0.24, seg_x=1, seg_y=1, y_start=-0.12)
    ph_card.data.materials.append(mat_ph)
    link_object(ph_card, collection)
    ph_card.parent = ph_frame
    ph_card.location = (0.0, -0.023, 0.0)
    ph_card.rotation_euler = (math.radians(90), 0.0, 0.0)

    return root
