"""Locked production constants and Blender 4.2+ EEVEE Next helpers."""
from __future__ import annotations

import os
import shutil
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
ASSET_CACHE_DIR = REPO_ROOT / ".asset_cache"
TOOLS_DIR = REPO_ROOT / "tools"
BLENDER_BIN = str(TOOLS_DIR / "blender" / "blender")
if not os.path.exists(BLENDER_BIN):
    BLENDER_BIN = shutil.which("blender") or BLENDER_BIN

# Locked Default Output Specs
WIDTH = 720
HEIGHT = 1280
FPS = 30
DURATION_S = 35.0
TOTAL_FRAMES = 1050  # 35s @ 30fps CFR
DEFAULT_EEVEE_SAMPLES = 16  # 16-20 range for fast cloud CPU EEVEE Next
TARGET_LUFS = -14.0
CEIL_DBTP = -1.2

# Shot variety grammar constants (canonical camera angles)
CANONICAL_ANGLES = (
    "through_windshield_quarter",
    "low_wheel_bumper",
    "dashboard_pov",
    "interior_ots",
    "high_angle",
    "micro_prop_closeup",
)


def get_eevee_engine() -> str:
    """Return the active EEVEE Next engine identifier across Blender 4.2+ and 5.x."""
    import bpy  # type: ignore

    engines = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items]
    if "BLENDER_EEVEE_NEXT" in engines:
        return "BLENDER_EEVEE_NEXT"
    return "BLENDER_EEVEE"


def clear_scene() -> None:
    """Reset the active Blender scene cleanly for deterministic headless builds."""
    import bpy  # type: ignore

    bpy.ops.wm.read_factory_settings(use_empty=True)


def ensure_collection(name: str, parent=None):
    """Create or fetch a Blender collection linked to parent (or scene root)."""
    import bpy  # type: ignore

    col = bpy.data.collections.get(name)
    if col is None:
        col = bpy.data.collections.new(name)
        if parent is None:
            bpy.context.scene.collection.children.link(col)
        else:
            parent.children.link(col)
    return col


def link_object(obj, collection=None) -> None:
    """Link object exclusively to the target collection (or active scene collection)."""
    import bpy  # type: ignore

    target = collection or bpy.context.scene.collection
    if obj.name not in target.objects:
        target.objects.link(obj)
    for c in list(obj.users_collection):
        if c != target:
            c.objects.unlink(obj)


def set_smooth(obj) -> None:
    """Set smooth polygon shading on a mesh object."""
    if obj.type != "MESH":
        return
    for poly in obj.data.polygons:
        poly.use_smooth = True


def hex_to_linear(hex_str: str, alpha: float = 1.0) -> tuple[float, float, float, float]:
    """Convert an sRGB hex string ('#rrggbb') to scene-linear RGBA for Blender shaders."""
    h = hex_str.lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    r, g, b = (int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4))

    def srgb_to_lin(c: float) -> float:
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return (srgb_to_lin(r), srgb_to_lin(g), srgb_to_lin(b), alpha)
