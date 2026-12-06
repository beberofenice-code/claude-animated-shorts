"""Hybrid 2.5D Outlined Stickman Character Rig for Blender 4.2+ EEVEE Next.

Visual rules enforced here:
  - Oversized crisp white oval head (~40% of ~1.56m standing height)
  - Compact pill torso with saturated outfits, collars, belts/buckles, seatbelts & accessories
  - Thin uniform dark tube limbs (legs, arms) + dark dot hands & sleek feet
  - Crisp uniform black inverted-hull outlines (Solidify flip_normals + Backface Culling +
    unlit black shader transparent to shadow rays) applied STRICTLY to characters and
    small held character props — NEVER to world geometry.
  - Cel shading + razor-sharp 2D SDF expression patch that stays crisp behind reflective glass
    while casting real 3D shadows onto car seats and asphalt.
"""
from __future__ import annotations

import math
from typing import Any

import bmesh  # type: ignore
import bpy  # type: ignore
from mathutils import Euler, Matrix, Vector  # type: ignore

from .config import hex_to_linear, link_object, set_smooth
from .tex2d import generate_face_texture

CHAR_INK_HEX = "#0a090f"
CHAR_HEAD_WHITE_HEX = "#fcfbfa"


def get_outline_material(color_hex: str = CHAR_INK_HEX):
    """Unlit inverted-hull outline material with backface culling and zero self-shadow acne."""
    name = f"Stickman_Ink_Outline_{color_hex.lstrip('#')}"
    mat = bpy.data.materials.get(name)
    if mat is not None:
        return mat

    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.use_backface_culling = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (420, 0)

    lp = nt.nodes.new("ShaderNodeLightPath")
    lp.location = (-260, 180)
    transp = nt.nodes.new("ShaderNodeBsdfTransparent")
    transp.location = (-40, -140)
    emiss = nt.nodes.new("ShaderNodeEmission")
    emiss.location = (-40, 20)
    emiss.inputs["Color"].default_value = hex_to_linear(color_hex)
    emiss.inputs["Strength"].default_value = 1.0

    mix_sh = nt.nodes.new("ShaderNodeMixShader")
    mix_sh.location = (200, 0)
    nt.links.new(lp.outputs["Is Shadow Ray"], mix_sh.inputs["Fac"])
    nt.links.new(emiss.outputs["Emission"], mix_sh.inputs[1])
    nt.links.new(transp.outputs["BSDF"], mix_sh.inputs[2])
    nt.links.new(mix_sh.outputs["Shader"], out.inputs["Surface"])
    return mat


def make_cel_material(
    name: str,
    color_hex: str,
    shade_factor: float = 0.80,
    ambient_floor: float = 0.62,
    is_head: bool = False,
):
    """2-step cel shader staying bright & crisp behind tinted windshields while receiving scene light."""
    mat = bpy.data.materials.get(name)
    if mat is not None:
        return mat

    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    base = hex_to_linear(color_hex)
    shade = (base[0] * shade_factor * 0.94, base[1] * shade_factor * 0.94, base[2] * shade_factor * 1.02, 1.0)

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (760, 0)

    diff = nt.nodes.new("ShaderNodeBsdfDiffuse")
    diff.inputs["Color"].default_value = (1.0, 1.0, 1.0, 1.0)
    diff.location = (-460, 140)

    s2rgb = nt.nodes.new("ShaderNodeShaderToRGB")
    s2rgb.location = (-260, 140)
    nt.links.new(diff.outputs["BSDF"], s2rgb.inputs["Shader"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.location = (-20, 140)
    ramp.color_ramp.interpolation = "EASE"
    e0 = ramp.color_ramp.elements[0]
    e0.position = 0.14 if is_head else 0.18
    e0.color = shade
    e1 = ramp.color_ramp.elements[1]
    e1.position = 0.42 if is_head else 0.48
    e1.color = base
    nt.links.new(s2rgb.outputs["Color"], ramp.inputs["Fac"])

    # Mix subtle unlit ambient floor so white heads stay crisp white inside shaded cabins
    em_floor = nt.nodes.new("ShaderNodeEmission")
    em_floor.inputs["Color"].default_value = (base[0] * 0.96, base[1] * 0.96, base[2] * 0.98, 1.0)
    em_floor.inputs["Strength"].default_value = 1.0
    em_floor.location = (220, -140)

    em_lit = nt.nodes.new("ShaderNodeEmission")
    em_lit.inputs["Strength"].default_value = 1.0
    em_lit.location = (240, 120)
    nt.links.new(ramp.outputs["Color"], em_lit.inputs["Color"])

    mix_sh = nt.nodes.new("ShaderNodeMixShader")
    mix_sh.inputs["Fac"].default_value = 1.0 - ambient_floor
    mix_sh.location = (500, 0)
    nt.links.new(em_floor.outputs["Emission"], mix_sh.inputs[1])
    nt.links.new(em_lit.outputs["Emission"], mix_sh.inputs[2])
    nt.links.new(mix_sh.outputs["Shader"], out.inputs["Surface"])

    return mat


def apply_inverted_hull(obj, thickness: float = 0.015, prop_tag: bool = False) -> None:
    """Attach uniform black inverted-hull outline via Solidify + Backface Culling."""
    if obj.type != "MESH":
        return
    if len(obj.data.materials) == 0:
        obj.data.materials.append(make_cel_material("CharDefaultWhite", CHAR_HEAD_WHITE_HEX, is_head=True))
    ink_mat = get_outline_material()
    if ink_mat.name not in [m.name for m in obj.data.materials if m]:
        obj.data.materials.append(ink_mat)
    ink_slot = [i for i, m in enumerate(obj.data.materials) if m and m.name == ink_mat.name][0]

    mod = obj.modifiers.get("InkHull") or obj.modifiers.new("InkHull", "SOLIDIFY")
    mod.thickness = thickness
    mod.offset = 1.0
    mod.use_flip_normals = True
    mod.use_rim = False
    mod.use_even_offset = True
    mod.material_offset = ink_slot
    mod.material_offset_rim = ink_slot
    obj["is_stickman_character"] = not prop_tag
    obj["is_stickman_prop"] = prop_tag


def _make_uv_sphere_oval(name: str, rx: float, ry: float, rz: float, jaw_fullness: float = 0.04, crown_taper: float = 0.05):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=20, radius=1.0)
    for v in bm.verts:
        nz = v.co.z
        # Subtle plump jaw & softly tapered crown for authentic hand-drawn oval feel
        taper = 1.0 - crown_taper * max(0.0, nz) + jaw_fullness * max(0.0, -nz) * (1.0 + nz)
        v.co.x *= rx * taper
        v.co.y *= ry * taper
        v.co.z *= rz
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    set_smooth(obj)
    return obj


def _make_capsule_mesh(name: str, rx: float, ry: float, height: float, belly_bulge: float = 0.08):
    """Build a compact vertical pill/bean torso capsule (bottom at z=0, top at z=height)."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=28, v_segments=18, radius=1.0)
    half_h = height * 0.5
    for v in bm.verts:
        nz = v.co.z
        # Stretch middle slightly like a rounded pill/bean, fuller low belly
        bulge = 1.0 + belly_bulge * (1.0 - abs(nz + 0.15))
        v.co.x *= rx * bulge
        v.co.y *= ry * bulge
        v.co.z = (nz * 0.5 + 0.5) * height
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    set_smooth(obj)
    return obj


def _make_face_patch(name: str, rx: float, ry: float, rz: float, offset: float = 0.005):
    """Curved spherical-cap patch hugging the +Y front of the head oval, UV-mapped [0..1]."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    nu, nv = 16, 16
    ang_x = math.radians(46.0)
    ang_z = math.radians(43.0)

    verts_grid = []
    for j in range(nv + 1):
        v_frac = j / nv
        phi = (v_frac - 0.5) * 2.0 * ang_z
        row = []
        for i in range(nu + 1):
            u_frac = i / nu
            # u=0 (left of texture) -> +X (camera left when looking at +Y face from +Y)
            theta = (0.5 - u_frac) * 2.0 * ang_x
            x = (rx + offset) * math.cos(phi) * math.sin(theta)
            y = (ry + offset) * math.cos(phi) * math.cos(theta)
            z = (rz + offset) * math.sin(phi)
            row.append(bm.verts.new((x, y, z)))
        verts_grid.append(row)

    for j in range(nv):
        for i in range(nu):
            v00 = verts_grid[j][i]
            v10 = verts_grid[j][i + 1]
            v11 = verts_grid[j + 1][i + 1]
            v01 = verts_grid[j + 1][i]
            face = bm.faces.new((v00, v10, v11, v01))
            uvs = [
                (i / nu, j / nv),
                ((i + 1) / nu, j / nv),
                ((i + 1) / nu, (j + 1) / nv),
                (i / nu, (j + 1) / nv),
            ]
            for loop, uv in zip(face.loops, uvs):
                loop[uv_layer].uv = uv

    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    set_smooth(obj)
    obj.visible_shadow = False
    obj["is_stickman_character"] = True
    return obj


def _make_face_material(name: str, tex_path):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.surface_render_method = "BLENDED"
    mat.use_backface_culling = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (420, 0)
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(str(tex_path), check_existing=True)
    tex.image.colorspace_settings.name = "sRGB"
    tex.extension = "CLIP"
    tex.location = (-320, 0)

    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Strength"].default_value = 1.0
    em.location = (-20, 120)
    nt.links.new(tex.outputs["Color"], em.inputs["Color"])

    transp = nt.nodes.new("ShaderNodeBsdfTransparent")
    transp.location = (-20, -100)

    mix_sh = nt.nodes.new("ShaderNodeMixShader")
    mix_sh.location = (200, 0)
    nt.links.new(tex.outputs["Alpha"], mix_sh.inputs["Fac"])
    nt.links.new(transp.outputs["BSDF"], mix_sh.inputs[1])
    nt.links.new(em.outputs["Emission"], mix_sh.inputs[2])
    nt.links.new(mix_sh.outputs["Shader"], out.inputs["Surface"])
    return mat


def _make_tube_limb(name: str, radius: float, mat, outline_thickness: float = 0.0055):
    """Build a uniform-width curved 3-point tube limb object."""
    curve = bpy.data.curves.new(name, type="CURVE")
    curve.dimensions = "3D"
    curve.resolution_u = 10
    curve.bevel_depth = radius
    curve.bevel_resolution = 4
    curve.use_fill_caps = True

    spline = curve.splines.new("POLY")
    spline.points.add(2)
    for i, pt in enumerate([(0, 0, 0), (0, 0.04, -0.22), (0, 0, -0.45)]):
        spline.points[i].co = (*pt, 1.0)

    obj = bpy.data.objects.new(name, curve)
    obj.data.materials.append(mat)

    # Convert or keep curve with Solidify? Solidify works cleanly on Curve objects in Blender!
    ink_mat = get_outline_material()
    obj.data.materials.append(ink_mat)
    mod = obj.modifiers.new("InkHull", "SOLIDIFY")
    mod.thickness = outline_thickness
    mod.offset = 1.0
    mod.use_flip_normals = True
    mod.use_rim = False
    mod.material_offset = 1
    obj["is_stickman_character"] = True
    return obj


def _set_tube_points(obj, pts: list[tuple[float, float, float]]) -> None:
    spline = obj.data.splines[0]
    while len(spline.points) < len(pts):
        spline.points.add(1)
    for i, (x, y, z) in enumerate(pts):
        spline.points[i].co = (x, y, z, 1.0)


def _make_cube_or_cylinder(name: str, kind: str, **kwargs):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    if kind == "cylinder":
        bmesh.ops.create_cone(
            bm,
            cap_ends=True,
            cap_tris=False,
            segments=kwargs.get("segments", 20),
            radius1=kwargs.get("r1", 0.1),
            radius2=kwargs.get("r2", 0.1),
            depth=kwargs.get("depth", 0.2),
        )
    elif kind == "box":
        bmesh.ops.create_cube(bm, size=1.0)
        sx, sy, sz = kwargs.get("size", (0.1, 0.1, 0.1))
        for v in bm.verts:
            v.co.x *= sx
            v.co.y *= sy
            v.co.z *= sz
    elif kind == "torus_ring":
        R, r = kwargs.get("R", 0.05), kwargs.get("r", 0.008)
        seg_u, seg_v = 20, 10
        grid = []
        for i in range(seg_u):
            u = (i / seg_u) * 2.0 * math.pi
            row = []
            for j in range(seg_v):
                v = (j / seg_v) * 2.0 * math.pi
                x = (R + r * math.cos(v)) * math.cos(u)
                y = r * math.sin(v)
                z = (R + r * math.cos(v)) * math.sin(u)
                row.append(bm.verts.new((x, y, z)))
            grid.append(row)
        for i in range(seg_u):
            ni = (i + 1) % seg_u
            for j in range(seg_v):
                nj = (j + 1) % seg_v
                bm.faces.new((grid[i][j], grid[ni][j], grid[ni][nj], grid[i][nj]))
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    set_smooth(obj)
    return obj


class StickmanRig25D:
    """Reusable Hybrid 2.5D outlined stickman character rig (local +Y = forward, +Z = up)."""

    def __init__(
        self,
        name: str,
        collection=None,
        parent=None,
        outfit: str = "#1e6ef0",
        head_color: str = CHAR_HEAD_WHITE_HEX,
        collar: str | None = None,
        tie: str | None = None,
        hoodie: bool = False,
        suit: bool = False,
        belt: str | bool = False,
        buckle_color: str = "#f2c144",
        seatbelt: bool = False,
        name_tag: str | None = None,
        hair_style: str = "none",
        hair_color: str = "#221a18",
        hat: str = "none",
        hat_color: str = "#d63031",
        glasses_on_forehead: bool = False,
        glasses: bool = False,
        glasses_color: str = "#161820",
        earbuds: bool = False,
        hand_prop: dict[str, str] | None = None,
        scale: float = 1.0,
        outline_scale: float = 1.0,
    ):
        self.name = name
        self.collection = collection
        self.scale = scale
        self.outline_w = 0.0185 * outline_scale

        # Root & hierarchical pivots
        self.root = bpy.data.objects.new(f"{name}_Root", None)
        link_object(self.root, collection)
        if parent is not None:
            self.root.parent = parent
        self.root.scale = (scale, scale, scale)

        self.hip_pivot = bpy.data.objects.new(f"{name}_Hips", None)
        link_object(self.hip_pivot, collection)
        self.hip_pivot.parent = self.root
        self.hip_pivot.location = (0.0, 0.0, 0.54)

        self.torso_pivot = bpy.data.objects.new(f"{name}_TorsoPivot", None)
        link_object(self.torso_pivot, collection)
        self.torso_pivot.parent = self.hip_pivot
        self.torso_pivot.location = (0.0, 0.0, 0.0)

        self.head_pivot = bpy.data.objects.new(f"{name}_HeadPivot", None)
        link_object(self.head_pivot, collection)
        self.head_pivot.parent = self.torso_pivot
        self.head_pivot.location = (0.0, 0.0, 0.50)

        # Materials
        mat_head = make_cel_material(f"{name}_HeadMat", head_color, shade_factor=0.90, ambient_floor=0.72, is_head=True)
        mat_outfit = make_cel_material(f"{name}_OutfitMat", outfit, shade_factor=0.72, ambient_floor=0.52)
        mat_limb = make_cel_material(f"{name}_LimbMat", "#14131a", shade_factor=0.80, ambient_floor=0.65)
        mat_hair = make_cel_material(f"{name}_HairMat", hair_color, shade_factor=0.65, ambient_floor=0.40)
        mat_hat = make_cel_material(f"{name}_HatMat", hat_color, shade_factor=0.70, ambient_floor=0.48)

        # 1) Torso pill capsule
        self.torso = _make_capsule_mesh(f"{name}_Torso", rx=0.195, ry=0.145, height=0.54)
        self.torso.data.materials.append(mat_outfit)
        apply_inverted_hull(self.torso, self.outline_w * 0.92)
        link_object(self.torso, collection)
        self.torso.parent = self.torso_pivot

        # Optional collar / suit tie / hoodie / belt / seatbelt
        if collar:
            mat_col = make_cel_material(f"{name}_CollarMat", collar, shade_factor=0.85, ambient_floor=0.62)
            col_ring = _make_uv_sphere_oval(f"{name}_Collar", 0.14, 0.12, 0.055, 0.0, 0.0)
            col_ring.data.materials.append(mat_col)
            apply_inverted_hull(col_ring, self.outline_w * 0.55)
            link_object(col_ring, collection)
            col_ring.parent = self.torso_pivot
            col_ring.location = (0.0, 0.01, 0.495)

        if tie or suit:
            tie_col = tie if isinstance(tie, str) else "#d62828"
            mat_tie = make_cel_material(f"{name}_TieMat", tie_col, shade_factor=0.75, ambient_floor=0.55)
            tie_mesh = _make_cube_or_cylinder(f"{name}_Tie", "box", size=(0.052, 0.025, 0.25))
            tie_mesh.data.materials.append(mat_tie)
            apply_inverted_hull(tie_mesh, self.outline_w * 0.5)
            link_object(tie_mesh, collection)
            tie_mesh.parent = self.torso_pivot
            tie_mesh.location = (0.0, 0.145, 0.34)

        if hoodie:
            hood = _make_uv_sphere_oval(f"{name}_Hood", 0.20, 0.13, 0.10, 0.0, 0.0)
            hood.data.materials.append(mat_outfit)
            apply_inverted_hull(hood, self.outline_w * 0.65)
            link_object(hood, collection)
            hood.parent = self.torso_pivot
            hood.location = (0.0, -0.075, 0.47)

        if belt:
            belt_hex = belt if isinstance(belt, str) else "#1b1922"
            mat_belt = make_cel_material(f"{name}_BeltMat", belt_hex, shade_factor=0.8, ambient_floor=0.6)
            b_band = _make_cube_or_cylinder(f"{name}_Belt", "cylinder", r1=0.204, r2=0.204, depth=0.052, segments=28)
            b_band.scale = (1.0, 0.76, 1.0)
            b_band.data.materials.append(mat_belt)
            link_object(b_band, collection)
            b_band.parent = self.torso_pivot
            b_band.location = (0.0, 0.0, 0.14)

            mat_bck = make_cel_material(f"{name}_BuckleMat", buckle_color, shade_factor=0.85, ambient_floor=0.7)
            bck = _make_cube_or_cylinder(f"{name}_Buckle", "box", size=(0.068, 0.026, 0.055))
            bck.data.materials.append(mat_bck)
            apply_inverted_hull(bck, self.outline_w * 0.4)
            link_object(bck, collection)
            bck.parent = self.torso_pivot
            bck.location = (0.0, 0.155, 0.14)

        if seatbelt:
            mat_sb = make_cel_material(f"{name}_SeatbeltMat", "#1d1e26", shade_factor=0.8, ambient_floor=0.6)
            sb = _make_cube_or_cylinder(f"{name}_Seatbelt", "box", size=(0.045, 0.28, 0.56))
            sb.data.materials.append(mat_sb)
            link_object(sb, collection)
            sb.parent = self.torso_pivot
            sb.location = (0.0, 0.02, 0.27)
            sb.rotation_euler = (0.0, math.radians(-32.0), 0.0)

        # 2) Oversized white oval head (~0.61m tall = ~40% of 1.56m standing height)
        self.head_rx, self.head_ry, self.head_rz = 0.305, 0.275, 0.305
        self.head = _make_uv_sphere_oval(
            f"{name}_Head",
            rx=self.head_rx,
            ry=self.head_ry,
            rz=self.head_rz,
            jaw_fullness=0.045,
            crown_taper=0.04,
        )
        self.head.data.materials.append(mat_head)
        apply_inverted_hull(self.head, self.outline_w)
        link_object(self.head, collection)
        self.head.parent = self.head_pivot
        self.head.location = (0.0, 0.0, 0.235)

        # Curved 2D expression overlay patch hugging front of head
        self.face_patch = _make_face_patch(f"{name}_FacePatch", self.head_rx, self.head_ry, self.head_rz, offset=0.0055)
        link_object(self.face_patch, collection)
        self.face_patch.parent = self.head
        self._last_face_key: str | None = None

        # 3) Hair & Hat & Glasses & Earbuds
        self._build_headgear(hair_style, mat_hair, hat, mat_hat, glasses, glasses_on_forehead, glasses_color, earbuds)

        # 4) Thin uniform dark tube limbs + dot hands + compact shoes
        self.arm_l = _make_tube_limb(f"{name}_ArmL", 0.0165, mat_limb, outline_thickness=self.outline_w * 0.35)
        self.arm_r = _make_tube_limb(f"{name}_ArmR", 0.0165, mat_limb, outline_thickness=self.outline_w * 0.35)
        self.leg_l = _make_tube_limb(f"{name}_LegL", 0.0185, mat_limb, outline_thickness=self.outline_w * 0.35)
        self.leg_r = _make_tube_limb(f"{name}_LegR", 0.0185, mat_limb, outline_thickness=self.outline_w * 0.35)

        for limb, pnt in [(self.arm_l, self.torso_pivot), (self.arm_r, self.torso_pivot), (self.leg_l, self.hip_pivot), (self.leg_r, self.hip_pivot)]:
            link_object(limb, collection)
            limb.parent = pnt

        self.hand_l_mesh = _make_uv_sphere_oval(f"{name}_HandL", 0.036, 0.036, 0.036, 0, 0)
        self.hand_r_mesh = _make_uv_sphere_oval(f"{name}_HandR", 0.036, 0.036, 0.036, 0, 0)
        for hm in (self.hand_l_mesh, self.hand_r_mesh):
            hm.data.materials.append(mat_limb)
            apply_inverted_hull(hm, self.outline_w * 0.42)
            link_object(hm, collection)
            hm.parent = self.torso_pivot

        self.foot_l_mesh = _make_uv_sphere_oval(f"{name}_FootL", 0.035, 0.068, 0.024, 0, 0)
        self.foot_r_mesh = _make_uv_sphere_oval(f"{name}_FootR", 0.035, 0.068, 0.024, 0, 0)
        for fm in (self.foot_l_mesh, self.foot_r_mesh):
            fm.data.materials.append(mat_limb)
            apply_inverted_hull(fm, self.outline_w * 0.42)
            link_object(fm, collection)
            fm.parent = self.hip_pivot

        # 5) Optional small held character prop (gets inverted-hull outline per Section 3)
        if hand_prop and hand_prop.get("kind", "none") != "none":
            self._build_hand_prop(hand_prop.get("side", "R"), hand_prop["kind"])

        # Initialize default face & pose
        self.pose()

    def _build_headgear(self, hair_style, mat_hair, hat, mat_hat, glasses, glasses_on_forehead, glasses_color, earbuds):
        col = self.collection
        hp = self.head

        if hair_style != "none":
            if hair_style == "swept":
                cap = _make_uv_sphere_oval(f"{self.name}_HairSwept", self.head_rx * 1.03, self.head_ry * 1.03, self.head_rz * 0.62, 0.0, 0.05)
                cap.data.materials.append(mat_hair)
                apply_inverted_hull(cap, self.outline_w * 0.85)
                link_object(cap, col)
                cap.parent = hp
                cap.location = (0.0, -0.02, 0.14)
                cap.rotation_euler = (math.radians(-16), 0.0, math.radians(-8))

                tuft = _make_uv_sphere_oval(f"{self.name}_HairTuft", 0.12, 0.15, 0.075, 0.0, 0.15)
                tuft.data.materials.append(mat_hair)
                apply_inverted_hull(tuft, self.outline_w * 0.72)
                link_object(tuft, col)
                tuft.parent = hp
                tuft.location = (-0.06, 0.12, 0.255)
                tuft.rotation_euler = (math.radians(18), math.radians(-14), 0.0)
            elif hair_style == "parted":
                for sx, rx in [(-0.085, 0.23), (0.11, 0.19)]:
                    side_puff = _make_uv_sphere_oval(f"{self.name}_HairPart_{sx:.2f}", rx, self.head_ry * 0.96, 0.145, 0.0, 0.05)
                    side_puff.data.materials.append(mat_hair)
                    apply_inverted_hull(side_puff, self.outline_w * 0.8)
                    link_object(side_puff, col)
                    side_puff.parent = hp
                    side_puff.location = (sx, -0.015, 0.20)
                    side_puff.rotation_euler = (math.radians(-10), math.radians(12 if sx > 0 else -14), 0.0)
            elif hair_style == "bob":
                dome = _make_uv_sphere_oval(f"{self.name}_HairBob", self.head_rx * 1.05, self.head_ry * 1.05, self.head_rz * 0.72, 0.0, 0.0)
                dome.data.materials.append(mat_hair)
                apply_inverted_hull(dome, self.outline_w * 0.85)
                link_object(dome, col)
                dome.parent = hp
                dome.location = (0.0, -0.035, 0.12)
                for sx in (-0.25, 0.25):
                    lock = _make_uv_sphere_oval(f"{self.name}_BobSide_{sx:.2f}", 0.09, 0.14, 0.19, 0.0, 0.0)
                    lock.data.materials.append(mat_hair)
                    apply_inverted_hull(lock, self.outline_w * 0.75)
                    link_object(lock, col)
                    lock.parent = hp
                    lock.location = (sx, -0.04, -0.03)
            elif hair_style == "spiky":
                cap = _make_uv_sphere_oval(f"{self.name}_HairSpikeBase", self.head_rx * 1.01, self.head_ry * 1.01, self.head_rz * 0.56, 0, 0)
                cap.data.materials.append(mat_hair)
                apply_inverted_hull(cap, self.outline_w * 0.82)
                link_object(cap, col)
                cap.parent = hp
                cap.location = (0.0, -0.025, 0.145)
                for idx, (sx, sy, sz, ax, ay) in enumerate([
                    (-0.10, 0.06, 0.32, 0.3, -0.25),
                    (0.0, 0.08, 0.34, 0.35, 0.0),
                    (0.11, 0.05, 0.31, 0.25, 0.25),
                    (-0.04, -0.06, 0.33, -0.2, -0.1),
                    (0.06, -0.07, 0.32, -0.22, 0.15),
                ]):
                    sp = _make_cube_or_cylinder(f"{self.name}_Spike_{idx}", "cylinder", r1=0.055, r2=0.004, depth=0.14, segments=12)
                    sp.data.materials.append(mat_hair)
                    apply_inverted_hull(sp, self.outline_w * 0.65)
                    link_object(sp, col)
                    sp.parent = hp
                    sp.location = (sx, sy, sz)
                    sp.rotation_euler = (ax, ay, 0.0)
            elif hair_style == "bun":
                cap = _make_uv_sphere_oval(f"{self.name}_HairBunBase", self.head_rx * 1.02, self.head_ry * 1.02, self.head_rz * 0.58, 0, 0)
                cap.data.materials.append(mat_hair)
                apply_inverted_hull(cap, self.outline_w * 0.82)
                link_object(cap, col)
                cap.parent = hp
                cap.location = (0.0, -0.02, 0.14)
                bun = _make_uv_sphere_oval(f"{self.name}_Bun", 0.11, 0.11, 0.10, 0, 0)
                bun.data.materials.append(mat_hair)
                apply_inverted_hull(bun, self.outline_w * 0.72)
                link_object(bun, col)
                bun.parent = hp
                bun.location = (0.0, -0.18, 0.28)

        if hat != "none":
            if hat == "cap":
                dome = _make_uv_sphere_oval(f"{self.name}_CapDome", self.head_rx * 1.04, self.head_ry * 1.04, self.head_rz * 0.56, 0, 0)
                dome.data.materials.append(mat_hat)
                apply_inverted_hull(dome, self.outline_w * 0.85)
                link_object(dome, col)
                dome.parent = hp
                dome.location = (0.0, -0.01, 0.17)
                brim = _make_uv_sphere_oval(f"{self.name}_CapBrim", 0.21, 0.18, 0.022, 0, 0)
                brim.data.materials.append(mat_hat)
                apply_inverted_hull(brim, self.outline_w * 0.65)
                link_object(brim, col)
                brim.parent = hp
                brim.location = (0.0, 0.24, 0.155)
                brim.rotation_euler = (math.radians(8), 0.0, 0.0)
            elif hat == "beanie":
                dome = _make_uv_sphere_oval(f"{self.name}_Beanie", self.head_rx * 1.04, self.head_ry * 1.04, self.head_rz * 0.62, 0, 0)
                dome.data.materials.append(mat_hat)
                apply_inverted_hull(dome, self.outline_w * 0.85)
                link_object(dome, col)
                dome.parent = hp
                dome.location = (0.0, -0.01, 0.18)
                cuff = _make_cube_or_cylinder(f"{self.name}_BeanieCuff", "cylinder", r1=self.head_rx * 1.06, r2=self.head_rx * 1.04, depth=0.095, segments=28)
                cuff.scale = (1.0, self.head_ry / self.head_rx, 1.0)
                cuff.data.materials.append(mat_hat)
                apply_inverted_hull(cuff, self.outline_w * 0.72)
                link_object(cuff, col)
                cuff.parent = hp
                cuff.location = (0.0, -0.01, 0.14)
            elif hat in ("tophat", "fedora", "police"):
                brim = _make_cube_or_cylinder(f"{self.name}_HatBrim", "cylinder", r1=0.37, r2=0.37, depth=0.024, segments=28)
                brim.data.materials.append(mat_hat)
                apply_inverted_hull(brim, self.outline_w * 0.65)
                link_object(brim, col)
                brim.parent = hp
                brim.location = (0.0, 0.02, 0.23)
                crown_h = 0.28 if hat == "tophat" else 0.16
                crown = _make_cube_or_cylinder(f"{self.name}_HatCrown", "cylinder", r1=0.22, r2=0.24 if hat == "tophat" else 0.18, depth=crown_h, segments=24)
                crown.data.materials.append(mat_hat)
                apply_inverted_hull(crown, self.outline_w * 0.75)
                link_object(crown, col)
                crown.parent = hp
                crown.location = (0.0, -0.01, 0.23 + crown_h * 0.5)

        if glasses or glasses_on_forehead:
            mat_frame = make_cel_material(f"{self.name}_GlassFrame", "#1a1f2b" if glasses_on_forehead else glasses_color, shade_factor=0.88, ambient_floor=0.72)
            mat_lens = make_cel_material(f"{self.name}_GlassLens", "#234a78" if glasses_on_forehead else "#a9d4f5", shade_factor=0.92, ambient_floor=0.80)
            z_off = 0.132 if glasses_on_forehead else 0.015
            y_off = self.head_ry * (1.03 if glasses_on_forehead else 1.03)
            pitch = math.radians(-14 if glasses_on_forehead else 0)
            g_root = bpy.data.objects.new(f"{self.name}_GlassesRoot", None)
            link_object(g_root, col)
            g_root.parent = hp
            g_root.location = (0.0, y_off, z_off)
            g_root.rotation_euler = (pitch, 0.0, 0.0)
            for sx in (-0.078, 0.078):
                rim = _make_cube_or_cylinder(f"{self.name}_GlassRim_{sx:.2f}", "torus_ring", R=0.060, r=0.010)
                rim.data.materials.append(mat_frame)
                apply_inverted_hull(rim, self.outline_w * 0.55)
                link_object(rim, col)
                rim.parent = g_root
                rim.location = (sx, 0.0, 0.0)
                if glasses_on_forehead:
                    lens = _make_cube_or_cylinder(f"{self.name}_SunglassLens_{sx:.2f}", "cylinder", r1=0.056, r2=0.056, depth=0.008, segments=20)
                    lens.rotation_euler = (math.radians(90), 0.0, 0.0)
                    lens.data.materials.append(mat_lens)
                    link_object(lens, col)
                    lens.parent = g_root
                    lens.location = (sx, 0.0, 0.0)
            bridge = _make_cube_or_cylinder(f"{self.name}_GlassBridge", "box", size=(0.048, 0.014, 0.014))
            bridge.data.materials.append(mat_frame)
            link_object(bridge, col)
            bridge.parent = g_root

        if earbuds:
            mat_eb = make_cel_material(f"{self.name}_EarbudMat", "#f4f6fa", shade_factor=0.88, ambient_floor=0.75)
            for sx in (-self.head_rx * 0.99, self.head_rx * 0.99):
                bud = _make_uv_sphere_oval(f"{self.name}_Earbud_{sx:.2f}", 0.025, 0.025, 0.025, 0, 0)
                bud.data.materials.append(mat_eb)
                apply_inverted_hull(bud, self.outline_w * 0.35)
                link_object(bud, col)
                bud.parent = hp
                bud.location = (sx, 0.02, -0.02)
                stem = _make_cube_or_cylinder(f"{self.name}_EarbudStem_{sx:.2f}", "cylinder", r1=0.008, r2=0.007, depth=0.055, segments=10)
                stem.data.materials.append(mat_eb)
                apply_inverted_hull(stem, self.outline_w * 0.3)
                link_object(stem, col)
                stem.parent = hp
                stem.location = (sx * 1.01, 0.025, -0.06)

    def _build_hand_prop(self, side: str, kind: str) -> None:
        anchor = self.hand_r_mesh if side.upper() == "R" else self.hand_l_mesh
        col = self.collection
        if kind == "phone":
            mat = make_cel_material(f"{self.name}_PhoneMat", "#1f2735", shade_factor=0.8, ambient_floor=0.65)
            prop = _make_cube_or_cylinder(f"{self.name}_Phone", "box", size=(0.068, 0.012, 0.132))
            prop.data.materials.append(mat)
            apply_inverted_hull(prop, self.outline_w * 0.45, prop_tag=True)
            link_object(prop, col)
            prop.parent = anchor
            prop.location = (0.0, 0.02, 0.055)
        elif kind == "coffee":
            mat = make_cel_material(f"{self.name}_CupMat", "#f2efe9", shade_factor=0.85, ambient_floor=0.68)
            prop = _make_cube_or_cylinder(f"{self.name}_CoffeeCup", "cylinder", r1=0.036, r2=0.046, depth=0.115, segments=16)
            prop.data.materials.append(mat)
            apply_inverted_hull(prop, self.outline_w * 0.45, prop_tag=True)
            link_object(prop, col)
            prop.parent = anchor
            prop.location = (0.0, 0.03, 0.05)
        elif kind == "clipboard":
            mat = make_cel_material(f"{self.name}_ClipMat", "#8c5b32", shade_factor=0.8, ambient_floor=0.62)
            prop = _make_cube_or_cylinder(f"{self.name}_Clipboard", "box", size=(0.18, 0.014, 0.24))
            prop.data.materials.append(mat)
            apply_inverted_hull(prop, self.outline_w * 0.45, prop_tag=True)
            link_object(prop, col)
            prop.parent = anchor
            prop.location = (0.0, 0.04, 0.08)

    def pose(
        self,
        pos: tuple[float, float, float] = (0.0, 0.0, 0.0),
        yaw: float = 0.0,
        mode: str = "stand",
        lean: float = 0.0,
        head_yaw: float = 0.0,
        head_pitch: float = 0.0,
        head_roll: float = 0.0,
        expr: str = "neutral",
        look_x: float = 0.0,
        look_y: float = 0.0,
        blink: float = 0.0,
        mouth_open: float = 0.0,
        sweat: bool = False,
        hand_l: tuple[float, float, float] | None = None,
        hand_r: tuple[float, float, float] | None = None,
        walk_phase: float = 0.0,
    ) -> None:
        self.root.location = pos
        self.root.rotation_euler = (0.0, 0.0, yaw)

        if mode == "seated":
            self.hip_pivot.location = (0.0, 0.0, 0.10)
            self.torso_pivot.rotation_euler = (-lean, 0.0, 0.0)
            # Seated legs angled forward along +Y with knees & feet near floorboard
            _set_tube_points(self.leg_l, [(-0.085, 0.02, 0.02), (-0.095, 0.26, 0.01), (-0.095, 0.34, -0.26)])
            _set_tube_points(self.leg_r, [(0.085, 0.02, 0.02), (0.095, 0.26, 0.01), (0.095, 0.34, -0.26)])
            self.foot_l_mesh.location = (-0.095, 0.37, -0.27)
            self.foot_r_mesh.location = (0.095, 0.37, -0.27)
            def_l = (-0.23, 0.36, 0.36)
            def_r = (0.23, 0.36, 0.36)
        else:
            bob = 0.015 * abs(math.sin(walk_phase * 2.0 * math.pi)) if mode == "walk" else 0.0
            self.hip_pivot.location = (0.0, 0.0, 0.54 + bob)
            self.torso_pivot.rotation_euler = (-lean, 0.0, 0.0)
            stride = math.sin(walk_phase * 2.0 * math.pi) * 0.18 if mode == "walk" else 0.0
            lift_l = max(0.0, math.sin(walk_phase * 2.0 * math.pi)) * 0.07 if mode == "walk" else 0.0
            lift_r = max(0.0, -math.sin(walk_phase * 2.0 * math.pi)) * 0.07 if mode == "walk" else 0.0
            _set_tube_points(self.leg_l, [(-0.085, 0.0, 0.02), (-0.09, stride * 0.5, -0.26), (-0.095, stride, -0.52 + lift_l)])
            _set_tube_points(self.leg_r, [(0.085, 0.0, 0.02), (0.09, -stride * 0.5, -0.26), (0.095, -stride, -0.52 + lift_r)])
            self.foot_l_mesh.location = (-0.095, stride + 0.035, -0.52 + lift_l)
            self.foot_r_mesh.location = (0.095, -stride + 0.035, -0.52 + lift_r)
            arm_sw = stride * 0.9 if mode == "walk" else 0.0
            def_l = (-0.24, -arm_sw, 0.06)
            def_r = (0.24, arm_sw, 0.06)

        hl = hand_l or def_l
        hr = hand_r or def_r

        # Shoulders at torso_pivot local (-0.175, 0, 0.39) and (+0.175, 0, 0.39)
        sh_l = (-0.175, 0.0, 0.39)
        sh_r = (0.175, 0.0, 0.39)
        elb_l = (
            (sh_l[0] + hl[0]) * 0.5 - 0.055,
            (sh_l[1] + hl[1]) * 0.5 + 0.02,
            (sh_l[2] + hl[2]) * 0.5 - 0.08,
        )
        elb_r = (
            (sh_r[0] + hr[0]) * 0.5 + 0.055,
            (sh_r[1] + hr[1]) * 0.5 + 0.02,
            (sh_r[2] + hr[2]) * 0.5 - 0.08,
        )
        _set_tube_points(self.arm_l, [sh_l, elb_l, hl])
        _set_tube_points(self.arm_r, [sh_r, elb_r, hr])
        self.hand_l_mesh.location = hl
        self.hand_r_mesh.location = hr

        self.head_pivot.rotation_euler = (head_pitch, head_roll, head_yaw)

        # Face expression texture update
        face_key = f"{expr}_{look_x:.2f}_{look_y:.2f}_{blink:.2f}_{mouth_open:.2f}_{int(sweat)}"
        if face_key != self._last_face_key:
            tex_path = generate_face_texture(
                expr=expr,
                look_x=look_x,
                look_y=look_y,
                blink=blink,
                mouth_open=mouth_open,
                sweat=sweat,
            )
            fmat = _make_face_material(f"{self.name}_FaceMat_{face_key}", tex_path)
            self.face_patch.data.materials.clear()
            self.face_patch.data.materials.append(fmat)
            self._last_face_key = face_key
