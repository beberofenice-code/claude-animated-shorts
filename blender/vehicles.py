"""Detailed subdivided/beveled 3D vehicles & reusable interior cockpit for Blender 4.2+ EEVEE Next.

Convention (Z-up right-handed):
  - Local +Y = forward, +X = right, -X = left, +Z = up
  - Left-hand-drive: driver sits at X = -0.38, passenger at X = +0.38
  - Ground contact: Z = 0.0 (tire bottoms rest cleanly at Z = 0.0)
  - ZERO black outlines on any vehicle or cockpit mesh.
"""
from __future__ import annotations

import math
from dataclasses import dataclass

import bmesh  # type: ignore
import bpy  # type: ignore
from mathutils import Euler, Vector  # type: ignore

from .config import ASSET_CACHE_DIR, link_object, set_smooth
from .materials import (
    make_car_paint_material,
    make_emissive_material,
    make_glass_material,
    make_metal_material,
    make_pbr_material,
    make_rubber_material,
    make_texture_card_material,
)
from .tex2d import generate_text_texture


def _box_mesh(name: str, sx: float, sy: float, sz: float, bevel: float = 0.0, subsurf: int = 0):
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
        b.segments = 3
        b.limit_method = "ANGLE"
    if subsurf > 0:
        s = obj.modifiers.new("Subsurf", "SUBSURF")
        s.levels = subsurf
        s.render_levels = subsurf
    return obj


def _cyl_mesh(name: str, r1: float, r2: float, depth: float, segs: int = 24, axis: str = "Z"):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r1, radius2=r2, depth=depth)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    if axis == "X":
        obj.rotation_euler = (0.0, math.radians(90), 0.0)
    elif axis == "Y":
        obj.rotation_euler = (math.radians(90), 0.0, 0.0)
    set_smooth(obj)
    return obj


def _plane_card(name: str, w: float, h: float):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    v0 = bm.verts.new((-w * 0.5, 0.0, -h * 0.5))
    v1 = bm.verts.new((w * 0.5, 0.0, -h * 0.5))
    v2 = bm.verts.new((w * 0.5, 0.0, h * 0.5))
    v3 = bm.verts.new((-w * 0.5, 0.0, h * 0.5))
    face = bm.faces.new((v0, v1, v2, v3))
    for loop, uv in zip(face.loops, [(0, 0), (1, 0), (1, 1), (0, 1)]):
        loop[uv_layer].uv = uv
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    return obj


def _build_sculpted_car_body(name: str, body_style: str = "sedan"):
    """Build a sculpted automotive lower body + hood/trunk using multi-station lofting + subsurf."""
    mesh = bpy.data.meshes.new(f"{name}_ShellMesh")
    bm = bmesh.new()

    is_suv = body_style == "suv"
    is_coupe = body_style == "coupe"

    # Cross-section stations along Y (rear = -2.18, front = +2.18)
    # Each station: (y, half_w_bot, half_w_belt, z_bot, z_belt, hood_crown_z)
    if is_suv:
        stations = [
            (-2.16, 0.85, 0.89, 0.28, 0.96, 0.98),
            (-1.95, 0.93, 0.95, 0.24, 0.98, 1.00),
            (-1.35, 0.96, 0.97, 0.23, 0.99, 1.01),
            (-0.75, 0.95, 0.96, 0.23, 0.98, 0.99),
            (0.05, 0.95, 0.96, 0.23, 0.97, 0.98),
            (0.78, 0.95, 0.96, 0.23, 0.98, 1.02),
            (1.38, 0.96, 0.95, 0.24, 0.94, 0.99),
            (1.94, 0.90, 0.86, 0.25, 0.85, 0.90),
            (2.16, 0.80, 0.74, 0.28, 0.74, 0.78),
        ]
    else:
        trunk_z = 0.90 if is_coupe else 0.88
        stations = [
            (-2.18, 0.84, 0.87, 0.24, 0.88, trunk_z),
            (-1.96, 0.92, 0.94, 0.21, 0.89, trunk_z + 0.01),
            (-1.32, 0.95, 0.96, 0.20, 0.88, 0.89),
            (-0.78, 0.93, 0.95, 0.20, 0.87, 0.88),
            (0.08, 0.93, 0.95, 0.20, 0.86, 0.87),
            (0.76, 0.94, 0.94, 0.20, 0.87, 0.90),
            (1.38, 0.95, 0.94, 0.21, 0.82, 0.87),
            (1.96, 0.88, 0.84, 0.22, 0.72, 0.76),
            (2.18, 0.77, 0.69, 0.24, 0.58, 0.62),
        ]

    # Build rings around each station (8 vertices per ring so top is sculpted with hood crown)
    # Cabin opening stations indices 2..5 have sunken deck/floor rather than solid hood!
    rings = []
    for idx, (y, wb, wt, zb, zt, zc) in enumerate(stations):
        # Slight flared shoulder curve
        in_cabin = 2 <= idx <= 4
        z_mid = zb + (zt - zb) * 0.52
        wm = max(wb, wt) + 0.042
        # Vertices around ring counter-clockwise looking from +Y
        # Bottom left, mid left, belt left, top-left inner/crown, top-right inner/crown, belt right, mid right, bottom right
        if in_cabin:
            # Sunken cabin floor tub so driver & seats sit cleanly inside!
            ring_pts = [
                (-wb, y, zb),
                (-wm, y, z_mid),
                (-wt, y, zt),
                (-wt * 0.82, y, zt),
                (-wt * 0.72, y, 0.30),
                (wt * 0.72, y, 0.30),
                (wt * 0.82, y, zt),
                (wt, y, zt),
                (wm, y, z_mid),
                (wb, y, zb),
            ]
        else:
            ring_pts = [
                (-wb, y, zb),
                (-wm, y, z_mid),
                (-wt, y, zt),
                (-wt * 0.58, y, zc),
                (-wt * 0.20, y, zc + 0.02),
                (wt * 0.20, y, zc + 0.02),
                (wt * 0.58, y, zc),
                (wt, y, zt),
                (wm, y, z_mid),
                (wb, y, zb),
            ]
        rings.append([bm.verts.new(p) for p in ring_pts])

    n_pts = len(rings[0])
    for s in range(len(rings) - 1):
        r0, r1 = rings[s], rings[s + 1]
        for i in range(n_pts):
            ni = (i + 1) % n_pts
            bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))

    # Cap front & rear ends
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(f"{name}_LowerBody", mesh)
    set_smooth(obj)
    sub = obj.modifiers.new("Subsurf", "SUBSURF")
    sub.levels = 2
    sub.render_levels = 2
    return obj


def _build_curved_windshield(name: str, y0: float, z0: float, y1: float, z1: float, w0: float, w1: float, curve_bulge: float = 0.08):
    """Build a smoothly curved laminated windshield surface between cowl (y0, z0) and header (y1, z1)."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    nu, nv = 12, 8
    grid = []
    for j in range(nv + 1):
        vf = j / nv
        y_base = y0 + (y1 - y0) * vf
        z_base = z0 + (z1 - z0) * vf
        half_w = (w0 + (w1 - w0) * vf) * 0.5
        row = []
        for i in range(nu + 1):
            uf = i / nu
            s = (uf - 0.5) * 2.0  # -1..+1
            x = s * half_w
            # Smooth cylindrical wrap + rake curvature
            y = y_base + curve_bulge * (1.0 - s * s) * math.sin(math.pi * (0.2 + 0.6 * vf))
            z = z_base + 0.018 * (1.0 - s * s)
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)
    for j in range(nv):
        for i in range(nu):
            face = bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
            for loop, uv in zip(face.loops, [(i / nu, j / nv), ((i + 1) / nu, j / nv), ((i + 1) / nu, (j + 1) / nv), (i / nu, (j + 1) / nv)]):
                loop[uv_layer].uv = uv
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    set_smooth(obj)
    obj.visible_shadow = False
    return obj


def _build_wheel(name: str, collection, parent, rim_mat, tire_mat, caliper_mat, radius: float = 0.34, width: float = 0.23):
    steer_pivot = bpy.data.objects.new(f"{name}_SteerPivot", None)
    link_object(steer_pivot, collection)
    steer_pivot.parent = parent

    spin_pivot = bpy.data.objects.new(f"{name}_SpinPivot", None)
    link_object(spin_pivot, collection)
    spin_pivot.parent = steer_pivot

    # Sculpted grooved rubber tire (revolved cross-section with beveled shoulders)
    mesh = bpy.data.meshes.new(f"{name}_TireMesh")
    bm = bmesh.new()
    seg_circ = 36
    r_inner = radius * 0.63
    r_mid = radius * 0.94
    hw = width * 0.5
    profile = [
        (r_inner, -hw * 0.85),
        (r_mid, -hw),
        (radius, -hw * 0.72),
        (radius, hw * 0.72),
        (r_mid, hw),
        (r_inner, hw * 0.85),
    ]
    rings = []
    for i in range(seg_circ):
        ang = (i / seg_circ) * 2.0 * math.pi
        ca, sa = math.cos(ang), math.sin(ang)
        # Subtle radial tread notch every 2nd segment
        tread_drop = -0.006 if i % 2 == 1 else 0.0
        ring = []
        for r_p, x_p in profile:
            rp = r_p + (tread_drop if r_p >= radius - 0.005 else 0.0)
            ring.append(bm.verts.new((x_p, rp * ca, rp * sa)))
        rings.append(ring)
    n_p = len(profile)
    for i in range(seg_circ):
        ni = (i + 1) % seg_circ
        for j in range(n_p):
            nj = (j + 1) % n_p
            bm.faces.new((rings[i][j], rings[ni][j], rings[ni][nj], rings[i][nj]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    tire = bpy.data.objects.new(f"{name}_Tire", mesh)
    tire.data.materials.append(tire_mat)
    set_smooth(tire)
    link_object(tire, collection)
    tire.parent = spin_pivot

    # Outer metallic rim lip + barrel
    rim_barrel = _cyl_mesh(f"{name}_RimBarrel", r_inner + 0.01, r_inner + 0.01, width * 0.72, segs=28, axis="X")
    rim_barrel.data.materials.append(rim_mat)
    link_object(rim_barrel, collection)
    rim_barrel.parent = spin_pivot

    # Center hub + 5 twin alloy spokes
    hub = _cyl_mesh(f"{name}_Hub", 0.062, 0.056, width * 0.78, segs=18, axis="X")
    hub.data.materials.append(rim_mat)
    link_object(hub, collection)
    hub.parent = spin_pivot

    sign_out = 1.0 if "R" in name else -1.0
    for k in range(5):
        ang0 = (k / 5) * 2.0 * math.pi
        for sub_off in (-0.11, 0.11):
            ang = ang0 + sub_off
            spoke = _box_mesh(f"{name}_Spoke_{k}_{sub_off:.2f}", 0.022, 0.024, r_inner * 0.92, bevel=0.005)
            spoke.data.materials.append(rim_mat)
            link_object(spoke, collection)
            spoke.parent = spin_pivot
            spoke.location = (sign_out * width * 0.34, math.cos(ang) * r_inner * 0.48, math.sin(ang) * r_inner * 0.48)
            spoke.rotation_euler = (ang - math.pi * 0.5, 0.0, 0.0)

    # Brake disc rotor + painted caliper (non-spinning inside steer_pivot)
    rotor_mat = make_metal_material(f"{name}_RotorMat", "#727b88", roughness=0.35, metallic=0.9)
    rotor = _cyl_mesh(f"{name}_Rotor", r_inner * 0.78, r_inner * 0.78, 0.025, segs=24, axis="X")
    rotor.data.materials.append(rotor_mat)
    link_object(rotor, collection)
    rotor.parent = steer_pivot
    rotor.location = (sign_out * width * 0.14, 0.0, 0.0)

    caliper = _box_mesh(f"{name}_Caliper", 0.055, 0.09, 0.13, bevel=0.01)
    caliper.data.materials.append(caliper_mat)
    link_object(caliper, collection)
    caliper.parent = steer_pivot
    caliper.location = (sign_out * width * 0.15, -r_inner * 0.58, 0.04)

    return steer_pivot, spin_pivot


@dataclass
class DetailedCarHandle:
    root: object
    wheels_steer: list
    wheels_spin: list
    wipers: list
    driver_seat_pos: tuple[float, float, float]
    passenger_seat_pos: tuple[float, float, float]
    wheel_grip_l: tuple[float, float, float]
    wheel_grip_r: tuple[float, float, float]

    def set_front_steer(self, rad: float) -> None:
        for piv in self.wheels_steer:
            piv.rotation_euler = (0.0, 0.0, rad)

    def set_wheel_spin(self, rad: float) -> None:
        for piv in self.wheels_spin:
            piv.rotation_euler = (-rad, 0.0, 0.0)

    def set_wiper_phase(self, phase: float) -> None:
        sweep = math.sin(phase * math.pi) * math.radians(64.0)
        for w in self.wipers:
            w.rotation_euler = (math.radians(-30), 0.0, sweep - math.radians(16))


def build_detailed_car(
    name: str = "HeroCar",
    collection=None,
    color: str = "#c81d25",
    body_style: str = "sedan",
    rim_color: str = "#e8eef8",
    caliper_color: str = "#f5b800",
    interior_color: str = "#1c202a",
    plate_text: str = "DAY-25D",
    headlights_on: bool = True,
    headlight_power: float = 8.0,
    taillight_power: float = 30.0,
    headlight_beams: bool = False,
    glass_alpha: float = 0.10,
    glass_tint: tuple[float, float, float, float] = (0.10, 0.18, 0.28, 1.0),
    mph: float = 42.0,
    infotainment_title: str = "SUNSET BLVD",
    infotainment_sub: str = "1.2 MI • CLEAR",
) -> DetailedCarHandle:
    """Build a detailed, subdivided/beveled clearcoat vehicle with full interior and HDR lights."""
    root = bpy.data.objects.new(name, None)
    link_object(root, collection)

    mat_paint = make_car_paint_material(f"{name}_Paint", color, metallic=0.34, roughness=0.14, coat_weight=1.0, coat_roughness=0.025)
    mat_trim = make_car_paint_material(f"{name}_DarkTrim", "#151820", metallic=0.15, roughness=0.38, coat_weight=0.3)
    mat_chrome = make_metal_material(f"{name}_Chrome", "#edf2f8", roughness=0.08, metallic=1.0)
    mat_rim = make_metal_material(f"{name}_AlloyRim", rim_color, roughness=0.18, metallic=0.95)
    mat_caliper = make_car_paint_material(f"{name}_CaliperMat", caliper_color, metallic=0.4, roughness=0.25, coat_weight=0.8)
    mat_tire = make_rubber_material(f"{name}_TireRubber", roughness=0.72)
    mat_glass = make_glass_material(f"{name}_Glass", tint_rgba=glass_tint, alpha=glass_alpha, roughness=0.02, coat_weight=1.0)
    mat_seat = make_pbr_material(f"{name}_SeatPBR", "fabric_seat", uv_scale=(3.0, 3.0, 3.0), tint_hex="#2c3240", roughness_scale=1.1)
    mat_dash = make_pbr_material(f"{name}_DashPBR", "leather", uv_scale=(4.0, 4.0, 4.0), tint_hex=interior_color, roughness_scale=0.95)
    mat_head_led = make_emissive_material(f"{name}_HeadLED", "#f4f8ff", strength=headlight_power if headlights_on else 0.5)
    mat_tail_led = make_emissive_material(f"{name}_TailLED", "#ff1410", strength=taillight_power if headlights_on else 0.6)
    mat_amber = make_emissive_material(f"{name}_AmberSignal", "#ff9e1b", strength=4.5 if headlights_on else 0.4)

    # 1) Sculpted lower body shell
    lower = _build_sculpted_car_body(name, body_style=body_style)
    lower.data.materials.append(mat_paint)
    link_object(lower, collection)
    lower.parent = root

    # 2) Solid Closed Hardtop Roof & Exact-Track A/B/C Pillars
    is_suv = body_style == "suv"
    is_coupe = body_style == "coupe"
    roof_z = 1.54 if is_suv else 1.42
    roof_y0 = -1.42 if is_suv else (-1.04 if is_coupe else -0.96)
    roof_y1 = 0.34
    roof_len = roof_y1 - roof_y0

    roof = _box_mesh(f"{name}_Roof", 1.42, roof_len, 0.07, bevel=0.03, subsurf=0)
    roof.data.materials.append(mat_paint)
    link_object(roof, collection)
    roof.parent = root
    roof.location = (0.0, (roof_y0 + roof_y1) * 0.5, roof_z)

    # Front windshield roof header & rear roof header beams
    hdr_f = _box_mesh(f"{name}_FrontHeader", 1.40, 0.12, 0.065, bevel=0.02)
    hdr_f.data.materials.append(mat_paint)
    link_object(hdr_f, collection)
    hdr_f.parent = root
    hdr_f.location = (0.0, roof_y1 - 0.02, roof_z - 0.01)

    cowl_y, cowl_z = 0.78, 0.87
    rear_deck_y = -1.78 if is_suv else -1.58
    rear_deck_z = 0.97 if is_suv else 0.88
    for sx in (-1.0, 1.0):
        # A-pillar tracked cleanly from cowl to roof corner without tips poking through
        p0 = Vector((sx * 0.75, cowl_y - 0.02, cowl_z - 0.02))
        p1 = Vector((sx * 0.66, roof_y1 - 0.04, roof_z - 0.025))
        ap_vec = p1 - p0
        ap = _box_mesh(f"{name}_APillar_{sx:.0f}", 0.060, 0.070, max(0.10, ap_vec.length - 0.02), bevel=0.015)
        ap.data.materials.append(mat_paint)
        link_object(ap, collection)
        ap.parent = root
        ap.location = tuple((p0 + p1) * 0.5)
        ap.rotation_euler = ap_vec.normalized().to_track_quat("Z", "Y").to_euler()

        # B-pillar
        bp_h = roof_z - 0.86
        bp = _box_mesh(f"{name}_BPillar_{sx:.0f}", 0.050, 0.085, bp_h, bevel=0.012)
        bp.data.materials.append(mat_trim)
        link_object(bp, collection)
        bp.parent = root
        bp.location = (sx * 0.76, -0.22, 0.86 + bp_h * 0.5)

        # C-pillar tracked cleanly from rear deck to rear roof corner
        q0 = Vector((sx * 0.76, rear_deck_y + 0.02, rear_deck_z - 0.02))
        q1 = Vector((sx * 0.66, roof_y0 + 0.06, roof_z - 0.02))
        cp_vec = q1 - q0
        cp = _box_mesh(f"{name}_CPillar_{sx:.0f}", 0.066, 0.11, max(0.10, cp_vec.length - 0.01), bevel=0.016)
        cp.data.materials.append(mat_paint)
        link_object(cp, collection)
        cp.parent = root
        cp.location = tuple((q0 + q1) * 0.5)
        cp.rotation_euler = cp_vec.normalized().to_track_quat("Z", "Y").to_euler()

    # 3) Reflective Semi-Transparent Glass (Windshield, Rear Glass, Side Windows)
    ws = _build_curved_windshield(
        f"{name}_Windshield",
        y0=cowl_y - 0.02, z0=cowl_z + 0.01,
        y1=roof_y1 - 0.02, z1=roof_z - 0.02,
        w0=1.46, w1=1.30, curve_bulge=0.065,
    )
    ws.data.materials.append(mat_glass)
    link_object(ws, collection)
    ws.parent = root

    rg = _build_curved_windshield(
        f"{name}_RearGlass",
        y0=rear_deck_y + 0.03, z0=rear_deck_z + 0.02,
        y1=roof_y0 + 0.04, z1=roof_z - 0.02,
        w0=1.38, w1=1.28, curve_bulge=-0.045,
    )
    rg.data.materials.append(mat_glass)
    link_object(rg, collection)
    rg.parent = root

    # Side mirrors & door handles
    for sx in (-1.0, 1.0):
        mir_arm = _box_mesh(f"{name}_MirrorArm_{sx:.0f}", 0.12, 0.05, 0.035, bevel=0.01)
        mir_arm.data.materials.append(mat_trim)
        link_object(mir_arm, collection)
        mir_arm.parent = root
        mir_arm.location = (sx * 0.94, 0.44, 0.90)

        mir_cap = _box_mesh(f"{name}_MirrorCap_{sx:.0f}", 0.15, 0.11, 0.085, bevel=0.028, subsurf=1)
        mir_cap.data.materials.append(mat_paint)
        link_object(mir_cap, collection)
        mir_cap.parent = root
        mir_cap.location = (sx * 1.02, 0.42, 0.92)

        for hy in (-0.36, 0.18):
            hdl = _box_mesh(f"{name}_Handle_{sx:.0f}_{hy:.1f}", 0.035, 0.14, 0.032, bevel=0.01)
            hdl.data.materials.append(mat_chrome)
            link_object(hdl, collection)
            hdl.parent = root
            hdl.location = (sx * 0.955, hy, 0.78)

    # 4) Recessed Front Grille, Chrome Surround, Tucked Chin Splitter, Plates & Exhausts
    grille_bg = _box_mesh(f"{name}_GrilleRecess", 0.86, 0.055, 0.21, bevel=0.014)
    grille_bg.data.materials.append(mat_trim)
    link_object(grille_bg, collection)
    grille_bg.parent = root
    grille_bg.location = (0.0, 2.135, 0.42)

    grille_trim = _box_mesh(f"{name}_GrilleChrome", 0.92, 0.035, 0.24, bevel=0.014)
    grille_trim.data.materials.append(mat_chrome)
    link_object(grille_trim, collection)
    grille_trim.parent = root
    grille_trim.location = (0.0, 2.125, 0.42)

    for k in range(3):
        slat = _box_mesh(f"{name}_GrilleSlat_{k}", 0.82, 0.04, 0.016, bevel=0.004)
        slat.data.materials.append(mat_chrome)
        link_object(slat, collection)
        slat.parent = root
        slat.location = (0.0, 2.155, 0.365 + k * 0.052)

    splitter = _box_mesh(f"{name}_FrontSplitter", 1.28, 0.16, 0.032, bevel=0.012)
    splitter.data.materials.append(mat_trim)
    link_object(splitter, collection)
    splitter.parent = root
    splitter.location = (0.0, 1.88, 0.22)

    diffuser = _box_mesh(f"{name}_RearDiffuser", 1.52, 0.18, 0.085, bevel=0.02)
    diffuser.data.materials.append(mat_trim)
    link_object(diffuser, collection)
    diffuser.parent = root
    diffuser.location = (0.0, -2.07, 0.24)

    for sx in (-0.54, 0.54):
        exh = _cyl_mesh(f"{name}_Exhaust_{sx:.2f}", 0.046, 0.048, 0.14, segs=18, axis="Y")
        exh.data.materials.append(mat_chrome)
        link_object(exh, collection)
        exh.parent = root
        exh.location = (sx, -2.14, 0.24)

    # License plates (front & rear, cleanly proud of sculpted bumpers)
    plate_png = generate_text_texture({"kind": "plate", "text": plate_text})
    mat_plate = make_texture_card_material(f"{name}_PlateMat_{plate_text}", plate_png, roughness=0.35, coat_weight=0.2)
    for py, rot_z in [(2.185, math.pi), (-2.185, 0.0)]:
        pl = _plane_card(f"{name}_Plate_{py:.1f}", 0.38, 0.185)
        pl.data.materials.append(mat_plate)
        link_object(pl, collection)
        pl.parent = root
        pl.location = (0.0, py, 0.37 if py > 0 else 0.49)
        pl.rotation_euler = (0.0, 0.0, rot_z)

    # 5) Sculpted Wrap-Around Dual-Projector LED Headlights & Full-Width Ruby Taillight Bar
    for sx in (-0.54, 0.54):
        hl_piv = bpy.data.objects.new(f"{name}_HeadPivot_{sx:.2f}", None)
        link_object(hl_piv, collection)
        hl_piv.parent = root
        hl_piv.location = (sx, 2.115, 0.585)
        hl_piv.rotation_euler = (0.0, 0.0, -math.copysign(math.radians(14.0), sx))

        housing = _box_mesh(f"{name}_HeadHousing_{sx:.2f}", 0.24, 0.10, 0.10, bevel=0.02)
        housing.data.materials.append(mat_trim)
        link_object(housing, collection)
        housing.parent = hl_piv

        # Dual glowing LED projector rings
        for dx in (-0.052, 0.052):
            proj = _cyl_mesh(f"{name}_Proj_{sx:.2f}_{dx:.2f}", 0.032, 0.032, 0.04, segs=18, axis="Y")
            proj.data.materials.append(mat_head_led)
            link_object(proj, collection)
            proj.parent = hl_piv
            proj.location = (dx, 0.045, 0.005)

        drl = _box_mesh(f"{name}_DRL_{sx:.2f}", 0.21, 0.03, 0.015, bevel=0.005)
        drl.data.materials.append(mat_head_led)
        link_object(drl, collection)
        drl.parent = hl_piv
        drl.location = (0.0, 0.050, -0.036)

        amber = _box_mesh(f"{name}_TurnAmber_{sx:.2f}", 0.040, 0.075, 0.068, bevel=0.012)
        amber.data.materials.append(mat_amber)
        link_object(amber, collection)
        amber.parent = hl_piv
        amber.location = (math.copysign(0.128, sx), -0.020, 0.0)

        if headlights_on and headlight_beams:
            ldata = bpy.data.lights.new(f"{name}_Beam_{sx:.2f}", type="SPOT")
            ldata.energy = 2600.0
            ldata.color = (0.96, 0.98, 1.0)
            ldata.spot_size = math.radians(52)
            ldata.spot_blend = 0.55
            ldata.use_shadow = False
            lobj = bpy.data.objects.new(f"{name}_BeamObj_{sx:.2f}", ldata)
            link_object(lobj, collection)
            lobj.parent = root
            lobj.location = (sx, 2.15, 0.61)
            lobj.rotation_euler = (math.radians(-94), 0.0, 0.0)

    # Smoked taillight bezel + slim full-width ruby-red LED blade & twin corner clusters
    tail_bezel = _box_mesh(f"{name}_TaillightBezel", 1.56, 0.05, 0.085, bevel=0.014)
    tail_bezel.data.materials.append(mat_trim)
    link_object(tail_bezel, collection)
    tail_bezel.parent = root
    tail_bezel.location = (0.0, -2.115, 0.78)

    tail_bar = _box_mesh(f"{name}_TaillightBar", 1.48, 0.04, 0.026, bevel=0.008)
    tail_bar.data.materials.append(mat_tail_led)
    link_object(tail_bar, collection)
    tail_bar.parent = root
    tail_bar.location = (0.0, -2.14, 0.78)

    for sx in (-0.63, 0.63):
        tl_pod = _box_mesh(f"{name}_TaillightPod_{sx:.2f}", 0.24, 0.048, 0.052, bevel=0.012)
        tl_pod.data.materials.append(mat_tail_led)
        link_object(tl_pod, collection)
        tl_pod.parent = root
        tl_pod.location = (sx, -2.135, 0.78)

    if headlights_on:
        tlight = bpy.data.lights.new(f"{name}_TailGlow", type="AREA")
        tlight.shape = "RECTANGLE"
        tlight.size = 1.4
        tlight.size_y = 0.20
        tlight.energy = 36.0
        tlight.color = (1.0, 0.06, 0.04)
        tlight.use_shadow = False
        tobj = bpy.data.objects.new(f"{name}_TailGlowObj", tlight)
        link_object(tobj, collection)
        tobj.parent = root
        tobj.location = (0.0, -2.28, 0.66)
        # Shine backward (-Y) and downward (-Z) onto the road surface, never into the trunk
        tobj.rotation_euler = (math.radians(-65), 0.0, 0.0)
        tobj.visible_glossy = True

    # 6) 4 Detailed Alloy Wheels & Tires tucked cleanly under fenders at Z=0
    wheel_r = 0.365 if is_suv else 0.34
    wheel_specs = [
        ("FL", (-0.80, 1.38, wheel_r), True),
        ("FR", (0.80, 1.38, wheel_r), True),
        ("RL", (-0.80, -1.34, wheel_r), False),
        ("RR", (0.80, -1.34, wheel_r), False),
    ]
    wheels_steer, wheels_spin = [], []
    for tag, wpos, is_front in wheel_specs:
        st, sp = _build_wheel(f"{name}_Wheel_{tag}", collection, root, mat_rim, mat_tire, mat_caliper, radius=wheel_r)
        st.location = wpos
        wheels_spin.append(sp)
        if is_front:
            wheels_steer.append(st)

    # 7) Interior Seats, Dashboard, Steering Wheel, Rearview Mirror, Wipers
    for sx, stag in [(-0.38, "Driver"), (0.38, "Pass")]:
        cush = _box_mesh(f"{name}_SeatCush_{stag}", 0.46, 0.48, 0.12, bevel=0.04, subsurf=1)
        cush.data.materials.append(mat_seat)
        link_object(cush, collection)
        cush.parent = root
        cush.location = (sx, -0.14, 0.42)

        back = _box_mesh(f"{name}_SeatBack_{stag}", 0.44, 0.12, 0.56, bevel=0.04, subsurf=1)
        back.data.materials.append(mat_seat)
        link_object(back, collection)
        back.parent = root
        back.location = (sx, -0.34, 0.72)
        back.rotation_euler = (math.radians(14), 0.0, 0.0)

        headrest = _box_mesh(f"{name}_Headrest_{stag}", 0.22, 0.09, 0.15, bevel=0.03)
        headrest.data.materials.append(mat_seat)
        link_object(headrest, collection)
        headrest.parent = root
        headrest.location = (sx, -0.40, 1.04)

    dash = _box_mesh(f"{name}_Dash", 1.46, 0.36, 0.22, bevel=0.04, subsurf=1)
    dash.data.materials.append(mat_dash)
    link_object(dash, collection)
    dash.parent = root
    dash.location = (0.0, 0.62, 0.78)

    wheel_ring = _cyl_mesh(f"{name}_WheelRim", 0.165, 0.165, 0.032, segs=24, axis="Y")
    wheel_ring.data.materials.append(mat_trim)
    link_object(wheel_ring, collection)
    wheel_ring.parent = root
    wheel_ring.location = (-0.38, 0.36, 0.79)
    wheel_ring.rotation_euler = (math.radians(22), 0.0, 0.0)

    rvm = _box_mesh(f"{name}_RearviewMirror", 0.20, 0.04, 0.055, bevel=0.01)
    rvm.data.materials.append(mat_trim)
    link_object(rvm, collection)
    rvm.parent = root
    rvm.location = (0.0, 0.38, roof_z - 0.12)

    wipers = []
    for wx in (-0.36, 0.16):
        wp = _box_mesh(f"{name}_Wiper_{wx:.2f}", 0.48, 0.025, 0.02, bevel=0.005)
        wp.data.materials.append(mat_trim)
        link_object(wp, collection)
        wp.parent = root
        wp.location = (wx, cowl_y + 0.02, cowl_z + 0.04)
        wp.rotation_euler = (math.radians(-26), 0.0, math.radians(-16))
        wipers.append(wp)

    # Interior cabin dome fill (visible_glossy=False so it never creates a white box reflection on hood!)
    dome = bpy.data.lights.new(f"{name}_CabinDome", type="AREA")
    dome.size = 0.85
    dome.energy = 14.0
    dome.color = (0.98, 0.99, 1.0)
    dome_obj = bpy.data.objects.new(f"{name}_CabinDomeObj", dome)
    link_object(dome_obj, collection)
    dome_obj.parent = root
    dome_obj.location = (0.0, 0.08, roof_z - 0.12)
    dome_obj.rotation_euler = (math.radians(18), 0.0, 0.0)
    dome_obj.visible_glossy = False
    dome_obj.visible_transmission = False

    return DetailedCarHandle(
        root=root,
        wheels_steer=wheels_steer,
        wheels_spin=wheels_spin,
        wipers=wipers,
        driver_seat_pos=(-0.38, -0.14, 0.44),
        passenger_seat_pos=(0.38, -0.14, 0.44),
        wheel_grip_l=(-0.53, 0.36, 0.79),
        wheel_grip_r=(-0.23, 0.36, 0.79),
    )


@dataclass
class CockpitHandle:
    root: object
    steering_wheel: object
    wipers: list
    driver_seat_pos: tuple[float, float, float]
    wheel_grip_l: tuple[float, float, float]
    wheel_grip_r: tuple[float, float, float]

    def set_steer(self, rad: float) -> None:
        self.steering_wheel.rotation_euler = (math.radians(24), rad, 0.0)

    def set_wiper_phase(self, phase: float) -> None:
        # Smooth sweeping twin wipers across curved windshield
        sweep = math.sin(phase * math.pi) * math.radians(66.0)
        for idx, piv in enumerate(self.wipers):
            base_z = math.radians(-14 if idx == 0 else -18)
            piv.rotation_euler = (math.radians(-34), 0.0, base_z + sweep)


def build_car_cockpit(
    name: str = "CarCockpit",
    collection=None,
    hood_color: str = "#1a3058",
    dash_color: str = "#161b25",
    seat_color: str = "#252b38",
    mph: float = 48.0,
    rpm: float = 2450.0,
    gear: str = "D",
    gauge_accent: str = "#3ce8ff",
    screen_title: str = "WET ROAD",
    screen_subtitle: str = "0.6 MI • SLOW DOWN",
    screen_clock: str = "18:42",
    screen_mode: str = "alert",
    rain_drops: bool = True,
    glass_alpha: float = 0.16,
    dome_light_energy: float = 28.0,
    hide_passenger_seat: bool = True,
) -> CockpitHandle:
    """Reusable high-detail 3D car cockpit interior studio set (local +Y = forward, +Z = up)."""
    root = bpy.data.objects.new(name, None)
    link_object(root, collection)

    mat_hood = make_car_paint_material(f"{name}_HoodPaint", hood_color, metallic=0.35, roughness=0.14, coat_weight=1.0, coat_roughness=0.02)
    mat_dash = make_pbr_material(f"{name}_DashLeather", "leather", uv_scale=(3.5, 3.5, 3.5), tint_hex=dash_color, roughness_scale=0.88)
    mat_trim = make_car_paint_material(f"{name}_TrimMat", "#141820", metallic=0.2, roughness=0.35, coat_weight=0.2)
    mat_metal = make_metal_material(f"{name}_MetalTrim", "#cdd6e4", roughness=0.22, metallic=0.92)
    mat_seat = make_pbr_material(f"{name}_SeatFabric", "fabric_seat", uv_scale=(3.0, 3.0, 3.0), tint_hex=seat_color, roughness_scale=1.1)
    mat_ambient = make_emissive_material(f"{name}_AmbientLED", gauge_accent, strength=5.5)
    mat_glass = make_glass_material(
        f"{name}_WindshieldGlass",
        tint_rgba=(0.12, 0.20, 0.32, 1.0),
        alpha=glass_alpha,
        roughness=0.02,
        coat_weight=1.0,
        rain_droplets=rain_drops,
    )

    # 1) Sculpted exterior hood visible outside the windshield
    hood = _box_mesh(f"{name}_Hood", 1.68, 1.38, 0.16, bevel=0.06, subsurf=2)
    hood.data.materials.append(mat_hood)
    link_object(hood, collection)
    hood.parent = root
    hood.location = (0.0, 1.44, 0.78)
    hood.rotation_euler = (math.radians(-6.5), 0.0, 0.0)

    # 2) Cabin floor, door cards, A-pillars, roof header & sun visors
    floor = _box_mesh(f"{name}_Floor", 1.72, 1.90, 0.08, bevel=0.02)
    floor.data.materials.append(mat_trim)
    link_object(floor, collection)
    floor.parent = root
    floor.location = (0.0, -0.05, 0.16)

    for sx in (-1.0, 1.0):
        door = _box_mesh(f"{name}_DoorCard_{sx:.0f}", 0.12, 1.75, 0.68, bevel=0.03)
        door.data.materials.append(mat_dash)
        link_object(door, collection)
        door.parent = root
        door.location = (sx * 0.84, -0.02, 0.56)

        ap = _box_mesh(f"{name}_APillar_{sx:.0f}", 0.07, 0.075, 0.72, bevel=0.018)
        ap.data.materials.append(mat_trim)
        link_object(ap, collection)
        ap.parent = root
        ap.location = (sx * 0.77, 0.54, 1.13)
        ap.rotation_euler = (math.radians(40), math.radians(-9 * sx), 0.0)

    roof = _box_mesh(f"{name}_RoofHeadliner", 1.56, 1.38, 0.07, bevel=0.025)
    roof.data.materials.append(mat_trim)
    link_object(roof, collection)
    roof.parent = root
    roof.location = (0.0, -0.40, 1.52)

    for sx in (-0.42, 0.42):
        visor = _box_mesh(f"{name}_Visor_{sx:.2f}", 0.42, 0.14, 0.022, bevel=0.008)
        visor.data.materials.append(mat_trim)
        link_object(visor, collection)
        visor.parent = root
        visor.location = (sx, 0.22, 1.46)
        visor.rotation_euler = (math.radians(12), 0.0, 0.0)

    # Rearview mirror
    rvm_stem = _cyl_mesh(f"{name}_MirrorStem", 0.012, 0.012, 0.08, segs=12, axis="Z")
    rvm_stem.data.materials.append(mat_trim)
    link_object(rvm_stem, collection)
    rvm_stem.parent = root
    rvm_stem.location = (0.0, 0.28, 1.44)

    rvm = _box_mesh(f"{name}_RearviewMirror", 0.20, 0.035, 0.055, bevel=0.012)
    rvm.data.materials.append(mat_trim)
    link_object(rvm, collection)
    rvm.parent = root
    rvm.location = (0.0, 0.26, 1.38)

    # 3) Solid Lower Firewall, Padded Dashboard, Ambient LED Strip, Gauge Cluster & Infotainment Screen
    firewall = _box_mesh(f"{name}_Firewall", 1.70, 0.14, 0.68, bevel=0.02)
    firewall.data.materials.append(mat_trim)
    link_object(firewall, collection)
    firewall.parent = root
    firewall.location = (0.0, 0.78, 0.45)

    dash = _box_mesh(f"{name}_Dashboard", 1.56, 0.52, 0.28, bevel=0.05, subsurf=1)
    dash.data.materials.append(mat_dash)
    link_object(dash, collection)
    dash.parent = root
    dash.location = (0.0, 0.62, 0.72)

    hood_binnacle = _box_mesh(f"{name}_GaugeHood", 0.46, 0.24, 0.16, bevel=0.04, subsurf=1)
    hood_binnacle.data.materials.append(mat_dash)
    link_object(hood_binnacle, collection)
    hood_binnacle.parent = root
    hood_binnacle.location = (-0.38, 0.60, 0.87)

    led_strip = _box_mesh(f"{name}_DashAmbientLED", 1.48, 0.02, 0.012, bevel=0.004)
    led_strip.data.materials.append(mat_ambient)
    link_object(led_strip, collection)
    led_strip.parent = root
    led_strip.location = (0.0, 0.36, 0.75)

    # Backlit Gauge Screen
    gauge_png = generate_text_texture({
        "kind": "gauge", "mph": mph, "rpm": rpm, "gear": gear, "accent": gauge_accent,
    })
    mat_gauge = make_texture_card_material(f"{name}_GaugeMat_{mph}_{rpm}", gauge_png, roughness=0.15, emission_strength=3.4)
    gauge_card = _plane_card(f"{name}_GaugeDisplay", 0.36, 0.18)
    gauge_card.data.materials.append(mat_gauge)
    link_object(gauge_card, collection)
    gauge_card.parent = root
    gauge_card.location = (-0.38, 0.49, 0.85)
    gauge_card.rotation_euler = (math.radians(-10), 0.0, 0.0)

    # Center Infotainment Bezel + Glowing Alert/Nav Screen mounted cleanly ABOVE dash top (z=0.96)
    screen_bezel = _box_mesh(f"{name}_ScreenBezel", 0.39, 0.04, 0.23, bevel=0.015)
    screen_bezel.data.materials.append(mat_trim)
    link_object(screen_bezel, collection)
    screen_bezel.parent = root
    screen_bezel.location = (0.04, 0.48, 0.96)
    screen_bezel.rotation_euler = (math.radians(-10), 0.0, math.radians(10))

    info_png = generate_text_texture({
        "kind": "infotainment", "title": screen_title, "subtitle": screen_subtitle, "clock": screen_clock, "mode": screen_mode,
    })
    mat_info = make_texture_card_material(f"{name}_InfoMat_{screen_title}_{screen_mode}", info_png, roughness=0.12, emission_strength=2.8)
    info_card = _plane_card(f"{name}_InfoScreen", 0.355, 0.20)
    info_card.data.materials.append(mat_info)
    link_object(info_card, collection)
    info_card.parent = root
    info_card.location = (0.036, 0.458, 0.96)
    info_card.rotation_euler = (math.radians(-10), 0.0, math.radians(10))

    # Center console + gear shifter
    console = _box_mesh(f"{name}_CenterConsole", 0.28, 0.92, 0.36, bevel=0.04)
    console.data.materials.append(mat_dash)
    link_object(console, collection)
    console.parent = root
    console.location = (0.0, 0.02, 0.34)

    shifter_stick = _cyl_mesh(f"{name}_Shifter", 0.016, 0.020, 0.14, segs=14, axis="Z")
    shifter_stick.data.materials.append(mat_metal)
    link_object(shifter_stick, collection)
    shifter_stick.parent = root
    shifter_stick.location = (0.0, 0.18, 0.57)
    shifter_knob = _box_mesh(f"{name}_ShiftKnob", 0.055, 0.065, 0.045, bevel=0.018, subsurf=1)
    shifter_knob.data.materials.append(mat_trim)
    link_object(shifter_knob, collection)
    shifter_knob.parent = root
    shifter_knob.location = (0.0, 0.18, 0.65)

    # 4) Detailed Articulated Steering Wheel
    sw_piv = bpy.data.objects.new(f"{name}_SteeringPivot", None)
    link_object(sw_piv, collection)
    sw_piv.parent = root
    sw_piv.location = (-0.38, 0.33, 0.79)
    sw_piv.rotation_euler = (math.radians(24), 0.0, 0.0)

    # Sculpted torus steering wheel rim
    sw_mesh = bpy.data.meshes.new(f"{name}_WheelRimMesh")
    bm = bmesh.new()
    R_w, r_w = 0.175, 0.019
    su, sv = 32, 12
    grid = []
    for i in range(su):
        u = (i / su) * 2.0 * math.pi
        row = []
        for j in range(sv):
            v = (j / sv) * 2.0 * math.pi
            row.append(bm.verts.new(((R_w + r_w * math.cos(v)) * math.cos(u), r_w * math.sin(v), (R_w + r_w * math.cos(v)) * math.sin(u))))
        grid.append(row)
    for i in range(su):
        ni = (i + 1) % su
        for j in range(sv):
            nj = (j + 1) % sv
            bm.faces.new((grid[i][j], grid[ni][j], grid[ni][nj], grid[i][nj]))
    bm.to_mesh(sw_mesh)
    bm.free()
    sw_rim = bpy.data.objects.new(f"{name}_SteeringRim", sw_mesh)
    sw_rim.data.materials.append(mat_trim)
    set_smooth(sw_rim)
    link_object(sw_rim, collection)
    sw_rim.parent = sw_piv

    sw_hub = _cyl_mesh(f"{name}_WheelHub", 0.068, 0.060, 0.055, segs=20, axis="Y")
    sw_hub.data.materials.append(mat_trim)
    link_object(sw_hub, collection)
    sw_hub.parent = sw_piv

    for ang_deg in (0, 180, -90):
        a = math.radians(ang_deg)
        sp = _box_mesh(f"{name}_WheelSpoke_{ang_deg}", 0.028, 0.02, R_w * 0.85, bevel=0.005)
        sp.data.materials.append(mat_metal)
        link_object(sp, collection)
        sp.parent = sw_piv
        sp.location = (math.cos(a) * R_w * 0.44, 0.0, math.sin(a) * R_w * 0.44)
        sp.rotation_euler = (0.0, a - math.pi * 0.5, 0.0)

    # 5) Driver Seat (and optional passenger seat)
    seat_list = [(-0.38, "Driver")] + ([] if hide_passenger_seat else [(0.38, "Pass")])
    for sx, stag in seat_list:
        cush = _box_mesh(f"{name}_SeatCush_{stag}", 0.48, 0.50, 0.13, bevel=0.04, subsurf=1)
        cush.data.materials.append(mat_seat)
        link_object(cush, collection)
        cush.parent = root
        cush.location = (sx, -0.14, 0.42)

        back = _box_mesh(f"{name}_SeatBack_{stag}", 0.44, 0.12, 0.46, bevel=0.04, subsurf=1)
        back.data.materials.append(mat_seat)
        link_object(back, collection)
        back.parent = root
        back.location = (sx, -0.35, 0.66)
        back.rotation_euler = (math.radians(14), 0.0, 0.0)

        headrest = _box_mesh(f"{name}_Headrest_{stag}", 0.17, 0.07, 0.10, bevel=0.025)
        headrest.data.materials.append(mat_seat)
        link_object(headrest, collection)
        headrest.parent = root
        headrest.location = (sx, -0.40, 0.92)

    # 6) Curved Rain-Beaded Windshield & Articulated Twin Wipers
    ws = _build_curved_windshield(
        f"{name}_Windshield",
        y0=0.80, z0=0.86,
        y1=0.26, z1=1.48,
        w0=1.54, w1=1.44, curve_bulge=0.075,
    )
    ws.data.materials.append(mat_glass)
    link_object(ws, collection)
    ws.parent = root

    wipers = []
    for idx, (wx, wy, wz) in enumerate([(-0.46, 0.86, 0.89), (0.08, 0.87, 0.89)]):
        piv = bpy.data.objects.new(f"{name}_WiperPivot_{idx}", None)
        link_object(piv, collection)
        piv.parent = root
        piv.location = (wx, wy, wz)
        piv.rotation_euler = (math.radians(-34), 0.0, math.radians(-16))

        arm = _box_mesh(f"{name}_WiperArm_{idx}", 0.54, 0.022, 0.016, bevel=0.004)
        arm.data.materials.append(mat_trim)
        link_object(arm, collection)
        arm.parent = piv
        arm.location = (0.26, 0.0, 0.0)

        blade = _box_mesh(f"{name}_WiperBlade_{idx}", 0.44, 0.016, 0.026, bevel=0.004)
        blade.data.materials.append(mat_trim)
        link_object(blade, collection)
        blade.parent = piv
        blade.location = (0.34, -0.006, 0.012)
        wipers.append(piv)

    # 7) Overhead Interior Dome Light so driver face & cockpit read cleanly without ceiling glare
    if dome_light_energy > 0.0:
        dome = bpy.data.lights.new(f"{name}_DomeLight", type="AREA")
        dome.size = 0.65
        dome.energy = dome_light_energy
        dome.color = (1.0, 0.90, 0.78)
        dome.use_shadow = False
        dobj = bpy.data.objects.new(f"{name}_DomeLightObj", dome)
        link_object(dobj, collection)
        dobj.parent = root
        dobj.location = (-0.12, -0.26, 1.42)
        dobj.rotation_euler = (math.radians(-18), 0.0, 0.0)
        dobj.visible_glossy = False
        dobj.visible_transmission = False

    return CockpitHandle(
        root=root,
        steering_wheel=sw_piv,
        wipers=wipers,
        driver_seat_pos=(-0.38, -0.14, 0.46),
        wheel_grip_l=(-0.54, 0.33, 0.79),
        wheel_grip_r=(-0.22, 0.33, 0.79),
    )
