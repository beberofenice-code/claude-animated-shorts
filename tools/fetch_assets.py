#!/usr/bin/env python3
"""CC0 Asset, PBR Texture & HDRI Manager for the Blender 4.2+ EEVEE Next Pipeline.

Supports:
  - Poly Haven API (https://api.polyhaven.com/) for HDRIs, 1K/2K PBR texture maps, and CC0 GLTF/Blend models
  - AmbientCG API v2 (https://ambientcg.com/api/v2/full_json) for PBR material packs (e.g., wet asphalt)
  - Direct CC0 .glb / .gltf URL downloads & Poly Pizza / local library indexing
  - Local deterministic caching in `.asset_cache/` + `.asset_cache/manifest.json`
  - Blender `Principled BSDF` PBR texture wiring helper (`apply_pbr_to_material` when run inside `bpy`)

CLI examples:
  python3 tools/fetch_assets.py --starter-pack
  python3 tools/fetch_assets.py --search "asphalt" --type textures
  python3 tools/fetch_assets.py --source polyhaven --type hdri --id qwantani_dusk_1_puresky --res 2k
  python3 tools/fetch_assets.py --source ambientcg --id Asphalt025C --res 2K-JPG
  python3 tools/fetch_assets.py --source url --type model --id my_prop --url https://.../prop.glb
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import sys
import tempfile
import urllib.error
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path
from typing import Any

USER_AGENT = "claude-animated-shorts-asset-fetcher/2.0"
POLYHAVEN_API = "https://api.polyhaven.com"
AMBIENTCG_API = "https://ambientcg.com/api/v2/full_json"
POLYPIZZA_API = "https://api.poly.pizza/v1.1"

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_CACHE_DIR = REPO_ROOT / ".asset_cache"

# Curated starter CC0 pack covering all 4 lighting presets, core PBR world surfaces, and CC0 props.
STARTER_PACK: dict[str, list[dict[str, str]]] = {
    "hdris": [
        {"source": "polyhaven", "id": "kloofendal_48d_partly_cloudy_puresky", "res": "2k", "role": "daylight_vivid"},
        {"source": "polyhaven", "id": "qwantani_dusk_1_puresky", "res": "2k", "role": "dusk_purple_gold"},
        {"source": "polyhaven", "id": "belfast_sunset_puresky", "res": "2k", "role": "dusk_alt"},
        {"source": "polyhaven", "id": "qwantani_night_puresky", "res": "2k", "role": "night_warm_spill"},
        {"source": "polyhaven", "id": "kloofendal_overcast_puresky", "res": "2k", "role": "rain_overcast"},
    ],
    "textures": [
        {"source": "polyhaven", "id": "asphalt_02", "res": "2k", "fmt": "jpg", "role": "asphalt_dry"},
        {"source": "ambientcg", "id": "Asphalt025C", "res": "2K-JPG", "role": "asphalt_wet"},
        {"source": "polyhaven", "id": "leafy_grass", "res": "1k", "fmt": "jpg", "role": "grass_ground"},
        {"source": "polyhaven", "id": "forrest_ground_01", "res": "1k", "fmt": "jpg", "role": "soil_forest"},
        {"source": "polyhaven", "id": "bark_brown_02", "res": "1k", "fmt": "jpg", "role": "tree_bark"},
        {"source": "polyhaven", "id": "wood_planks", "res": "1k", "fmt": "jpg", "role": "wood_grain"},
        {"source": "polyhaven", "id": "brick_wall_005", "res": "1k", "fmt": "jpg", "role": "brick"},
        {"source": "polyhaven", "id": "weathered_plank_siding", "res": "1k", "fmt": "jpg", "role": "siding"},
        {"source": "polyhaven", "id": "concrete_floor_02", "res": "1k", "fmt": "jpg", "role": "concrete"},
        {"source": "polyhaven", "id": "fabric_pattern_07", "res": "1k", "fmt": "jpg", "role": "fabric"},
        {"source": "polyhaven", "id": "fabric_leather_02", "res": "1k", "fmt": "jpg", "role": "fabric_seat"},
        {"source": "polyhaven", "id": "denim_fabric", "res": "1k", "fmt": "jpg", "role": "denim"},
        {"source": "polyhaven", "id": "brown_leather", "res": "1k", "fmt": "jpg", "role": "leather"},
    ],
    "models": [
        {"source": "polyhaven", "id": "concrete_road_barrier", "res": "1k", "fmt": "gltf", "role": "road_barrier"},
        {"source": "polyhaven", "id": "street_lamp_01", "res": "1k", "fmt": "gltf", "role": "street_lamp"},
        {"source": "polyhaven", "id": "shrub_02", "res": "1k", "fmt": "gltf", "role": "shrub_small"},
        {"source": "polyhaven", "id": "shrub_03", "res": "1k", "fmt": "gltf", "role": "shrub_medium"},
        {"source": "polyhaven", "id": "hanging_industrial_lamp", "res": "1k", "fmt": "gltf", "role": "garage_lamp"},
        {"source": "polyhaven", "id": "WoodenTable_01", "res": "1k", "fmt": "gltf", "role": "wood_desk"},
        {"source": "polyhaven", "id": "clipboard", "res": "1k", "fmt": "gltf", "role": "clipboard"},
    ],
}


def _http_get_json(url: str, headers: dict[str, str] | None = None) -> Any:
    hdrs = {"User-Agent": USER_AGENT, "Accept": "application/json"}
    if headers:
        hdrs.update(headers)
    req = urllib.request.Request(url, headers=hdrs)
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _download_file(url: str, dest: Path) -> Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and dest.stat().st_size > 0:
        return dest
    tmp = dest.with_suffix(dest.suffix + ".part")
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=120) as resp, open(tmp, "wb") as f:
        shutil.copyfileobj(resp, f)
    tmp.replace(dest)
    return dest


def load_manifest(cache_dir: Path = DEFAULT_CACHE_DIR) -> dict[str, Any]:
    mpath = cache_dir / "manifest.json"
    if mpath.exists():
        return json.loads(mpath.read_text(encoding="utf-8"))
    return {"hdris": {}, "textures": {}, "models": {}, "roles": {}}


def save_manifest(manifest: dict[str, Any], cache_dir: Path = DEFAULT_CACHE_DIR) -> None:
    cache_dir.mkdir(parents=True, exist_ok=True)
    mpath = cache_dir / "manifest.json"
    mpath.write_text(json.dumps(manifest, indent=2, sort_keys=True), encoding="utf-8")


def _rel(path: Path, cache_dir: Path) -> str:
    try:
        return str(path.resolve().relative_to(cache_dir.resolve()))
    except ValueError:
        return str(path.resolve())


def fetch_polyhaven_hdri(
    asset_id: str,
    res: str = "2k",
    fmt: str = "hdr",
    cache_dir: Path = DEFAULT_CACHE_DIR,
    role: str | None = None,
) -> dict[str, Any]:
    out_dir = cache_dir / "hdris" / asset_id
    out_dir.mkdir(parents=True, exist_ok=True)
    files = _http_get_json(f"{POLYHAVEN_API}/files/{asset_id}")
    hdri_section = files.get("hdri", {})
    chosen_res = res if res in hdri_section else ("2k" if "2k" in hdri_section else next(iter(hdri_section)))
    res_block = hdri_section[chosen_res]
    chosen_fmt = fmt if fmt in res_block else ("hdr" if "hdr" in res_block else next(iter(res_block)))
    info = res_block[chosen_fmt]
    url = info["url"]
    filename = Path(urllib.parse.urlparse(url).path).name
    dest = _download_file(url, out_dir / filename)

    entry = {
        "id": asset_id,
        "source": "polyhaven",
        "license": "CC0",
        "res": chosen_res,
        "format": chosen_fmt,
        "path": _rel(dest, cache_dir),
    }
    manifest = load_manifest(cache_dir)
    manifest["hdris"][asset_id] = entry
    if role:
        manifest.setdefault("roles", {})[role] = {"kind": "hdri", "id": asset_id}
    save_manifest(manifest, cache_dir)
    print(f"[fetch_assets] HDRI {asset_id} ({chosen_res}.{chosen_fmt}) -> {dest}")
    return entry


def fetch_polyhaven_texture(
    asset_id: str,
    res: str = "1k",
    fmt: str = "jpg",
    cache_dir: Path = DEFAULT_CACHE_DIR,
    role: str | None = None,
) -> dict[str, Any]:
    out_dir = cache_dir / "textures" / asset_id
    out_dir.mkdir(parents=True, exist_ok=True)
    files = _http_get_json(f"{POLYHAVEN_API}/files/{asset_id}")

    map_aliases = {
        "albedo": ("Diffuse", "col", "col_1", "col_01", "col_2", "col_03", "Albedo", "BaseColor"),
        "roughness": ("Rough", "roughness"),
        "normal": ("nor_gl", "nor_dx", "Normal"),
        "displacement": ("Displacement", "Height", "bump"),
        "ao": ("AO", "ao"),
    }
    downloaded_maps: dict[str, str] = {}
    for canonical, candidates in map_aliases.items():
        for key in candidates:
            if key not in files:
                continue
            section = files[key]
            chosen_res = res if res in section else ("1k" if "1k" in section else next(iter(section)))
            res_block = section[chosen_res]
            # Prefer jpg or png for Blender EEVEE speed (avoid multi-100MB exr displacement unless needed)
            if fmt in res_block:
                chosen_fmt = fmt
            elif "jpg" in res_block:
                chosen_fmt = "jpg"
            elif "png" in res_block:
                chosen_fmt = "png"
            else:
                chosen_fmt = next(iter(res_block))
            url = res_block[chosen_fmt]["url"]
            filename = Path(urllib.parse.urlparse(url).path).name
            dest = _download_file(url, out_dir / filename)
            downloaded_maps[canonical] = _rel(dest, cache_dir)
            break

    if not downloaded_maps:
        raise RuntimeError(f"No PBR maps found for Poly Haven texture '{asset_id}'")

    entry = {
        "id": asset_id,
        "source": "polyhaven",
        "license": "CC0",
        "res": res,
        "maps": downloaded_maps,
    }
    manifest = load_manifest(cache_dir)
    manifest["textures"][asset_id] = entry
    if role:
        manifest.setdefault("roles", {})[role] = {"kind": "texture", "id": asset_id}
    save_manifest(manifest, cache_dir)
    print(f"[fetch_assets] Texture {asset_id} ({res}) maps={list(downloaded_maps.keys())} -> {out_dir}")
    return entry


def fetch_ambientcg_texture(
    asset_id: str,
    res: str = "2K-JPG",
    cache_dir: Path = DEFAULT_CACHE_DIR,
    role: str | None = None,
) -> dict[str, Any]:
    out_dir = cache_dir / "textures" / asset_id
    out_dir.mkdir(parents=True, exist_ok=True)
    meta = _http_get_json(f"{AMBIENTCG_API}?id={urllib.parse.quote(asset_id)}&include=downloadData")
    found = meta.get("foundAssets", [])
    if not found:
        raise RuntimeError(f"AmbientCG asset '{asset_id}' not found")
    downloads = (
        found[0]
        .get("downloadFolders", {})
        .get("default", {})
        .get("downloadFiletypeCategories", {})
        .get("zip", {})
        .get("downloads", [])
    )
    dl = next((d for d in downloads if d.get("attribute") == res), None)
    if not dl:
        dl = next((d for d in downloads if "1K-JPG" in str(d.get("attribute"))), downloads[0])
    zip_url = dl["downloadLink"]
    chosen_res = dl.get("attribute", res)

    marker = out_dir / f".done_{chosen_res}"
    if not marker.exists():
        with tempfile.NamedTemporaryFile(suffix=".zip", delete=False) as tf:
            zip_tmp = Path(tf.name)
        try:
            _download_file(zip_url, zip_tmp)
            with zipfile.ZipFile(zip_tmp, "r") as zf:
                zf.extractall(out_dir)
            marker.write_text("ok", encoding="utf-8")
        finally:
            if zip_tmp.exists():
                zip_tmp.unlink()

    maps: dict[str, str] = {}
    for p in sorted(out_dir.iterdir()):
        if not p.is_file() or p.suffix.lower() not in (".jpg", ".jpeg", ".png", ".exr"):
            continue
        low = p.name.lower()
        if "_color." in low or "_diffuse." in low or "_albedo." in low:
            maps["albedo"] = _rel(p, cache_dir)
        elif "_roughness." in low:
            maps["roughness"] = _rel(p, cache_dir)
        elif "_normalgl." in low:
            maps["normal"] = _rel(p, cache_dir)
        elif "_normaldx." in low and "normal" not in maps:
            maps["normal"] = _rel(p, cache_dir)
        elif "_displacement." in low or "_height." in low:
            maps["displacement"] = _rel(p, cache_dir)
        elif "_ambientocclusion." in low or "_ao." in low:
            maps["ao"] = _rel(p, cache_dir)

    entry = {
        "id": asset_id,
        "source": "ambientcg",
        "license": "CC0",
        "res": chosen_res,
        "maps": maps,
    }
    manifest = load_manifest(cache_dir)
    manifest["textures"][asset_id] = entry
    if role:
        manifest.setdefault("roles", {})[role] = {"kind": "texture", "id": asset_id}
    save_manifest(manifest, cache_dir)
    print(f"[fetch_assets] AmbientCG Texture {asset_id} ({chosen_res}) maps={list(maps.keys())} -> {out_dir}")
    return entry


def fetch_polyhaven_model(
    asset_id: str,
    res: str = "1k",
    fmt: str = "gltf",
    cache_dir: Path = DEFAULT_CACHE_DIR,
    role: str | None = None,
) -> dict[str, Any]:
    out_dir = cache_dir / "models" / asset_id
    out_dir.mkdir(parents=True, exist_ok=True)
    files = _http_get_json(f"{POLYHAVEN_API}/files/{asset_id}")
    fmt_key = fmt if fmt in files else ("gltf" if "gltf" in files else "blend")
    section = files[fmt_key]
    chosen_res = res if res in section else ("1k" if "1k" in section else next(iter(section)))
    res_block = section[chosen_res]
    inner_key = fmt_key if fmt_key in res_block else next(iter(res_block))
    model_info = res_block[inner_key]

    main_url = model_info["url"]
    main_name = Path(urllib.parse.urlparse(main_url).path).name
    main_dest = _download_file(main_url, out_dir / main_name)

    for rel_inc, inc_info in model_info.get("include", {}).items():
        inc_path = (out_dir / rel_inc).resolve()
        # Prevent path traversal outside out_dir
        if not str(inc_path).startswith(str(out_dir.resolve())):
            continue
        _download_file(inc_info["url"], inc_path)

    entry = {
        "id": asset_id,
        "source": "polyhaven",
        "license": "CC0",
        "res": chosen_res,
        "format": fmt_key,
        "path": _rel(main_dest, cache_dir),
    }
    manifest = load_manifest(cache_dir)
    manifest["models"][asset_id] = entry
    if role:
        manifest.setdefault("roles", {})[role] = {"kind": "model", "id": asset_id}
    save_manifest(manifest, cache_dir)
    print(f"[fetch_assets] Model {asset_id} ({chosen_res}.{fmt_key}) -> {main_dest}")
    return entry


def fetch_url_model(
    asset_id: str,
    url: str,
    cache_dir: Path = DEFAULT_CACHE_DIR,
    role: str | None = None,
    source_name: str = "url",
) -> dict[str, Any]:
    out_dir = cache_dir / "models" / asset_id
    out_dir.mkdir(parents=True, exist_ok=True)
    filename = Path(urllib.parse.urlparse(url).path).name or f"{asset_id}.glb"
    dest = _download_file(url, out_dir / filename)
    ext = dest.suffix.lstrip(".").lower() or "glb"
    entry = {
        "id": asset_id,
        "source": source_name,
        "license": "CC0",
        "res": "default",
        "format": ext,
        "path": _rel(dest, cache_dir),
    }
    manifest = load_manifest(cache_dir)
    manifest["models"][asset_id] = entry
    if role:
        manifest.setdefault("roles", {})[role] = {"kind": "model", "id": asset_id}
    save_manifest(manifest, cache_dir)
    print(f"[fetch_assets] Model {asset_id} ({ext}) -> {dest}")
    return entry


def scan_local_library(local_dir: Path, cache_dir: Path = DEFAULT_CACHE_DIR) -> list[str]:
    """Index local .glb/.gltf/.blend models or HDRIs into manifest without copying huge binaries."""
    manifest = load_manifest(cache_dir)
    indexed: list[str] = []
    if not local_dir.exists():
        return indexed
    for p in sorted(local_dir.rglob("*")):
        if not p.is_file():
            continue
        ext = p.suffix.lower()
        stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", p.stem)
        if ext in (".glb", ".gltf", ".blend"):
            manifest["models"][stem] = {
                "id": stem,
                "source": "local",
                "license": "local",
                "res": "local",
                "format": ext.lstrip("."),
                "path": str(p.resolve()),
            }
            indexed.append(stem)
        elif ext in (".hdr", ".exr"):
            manifest["hdris"][stem] = {
                "id": stem,
                "source": "local",
                "license": "local",
                "res": "local",
                "format": ext.lstrip("."),
                "path": str(p.resolve()),
            }
            indexed.append(stem)
    save_manifest(manifest, cache_dir)
    return indexed


def search_polyhaven(query: str, asset_type: str = "all", limit: int = 20) -> list[tuple[str, str, list[str]]]:
    q_low = query.lower().strip()
    url = f"{POLYHAVEN_API}/assets" + (f"?t={asset_type}" if asset_type in ("hdris", "textures", "models") else "")
    data = _http_get_json(url)
    hits = []
    for k, v in data.items():
        hay = " ".join([k, str(v.get("name", "")), *v.get("categories", []), *v.get("tags", [])]).lower()
        if q_low in hay:
            hits.append((k, str(v.get("name", k)), v.get("tags", [])[:5]))
    return sorted(hits)[:limit]


def search_polypizza(query: str, api_key: str | None = None, limit: int = 10) -> list[dict[str, Any]]:
    key = api_key or os.environ.get("POLYPIZZA_API_KEY", "")
    headers = {"x-auth-token": key} if key else {}
    url = f"{POLYPIZZA_API}/search/{urllib.parse.quote(query)}"
    data = _http_get_json(url, headers=headers)
    results = data.get("results", data if isinstance(data, list) else [])
    return results[:limit]


def fetch_starter_pack(cache_dir: Path = DEFAULT_CACHE_DIR) -> dict[str, Any]:
    for item in STARTER_PACK["hdris"]:
        fetch_polyhaven_hdri(item["id"], res=item["res"], cache_dir=cache_dir, role=item["role"])
    for item in STARTER_PACK["textures"]:
        if item["source"] == "ambientcg":
            fetch_ambientcg_texture(item["id"], res=item["res"], cache_dir=cache_dir, role=item["role"])
        else:
            fetch_polyhaven_texture(item["id"], res=item["res"], fmt=item.get("fmt", "jpg"), cache_dir=cache_dir, role=item["role"])
    for item in STARTER_PACK["models"]:
        fetch_polyhaven_model(item["id"], res=item["res"], fmt=item.get("fmt", "gltf"), cache_dir=cache_dir, role=item["role"])
    manifest = load_manifest(cache_dir)
    print(
        f"[fetch_assets] Starter pack cached: {len(manifest['hdris'])} HDRIs, "
        f"{len(manifest['textures'])} PBR texture sets, {len(manifest['models'])} 3D models in {cache_dir}"
    )
    return manifest


def resolve_cached_path(rel_or_abs: str, cache_dir: Path = DEFAULT_CACHE_DIR) -> Path:
    p = Path(rel_or_abs)
    return p if p.is_absolute() else (cache_dir / p)


def get_texture_maps(asset_or_role: str, cache_dir: Path = DEFAULT_CACHE_DIR) -> dict[str, Path]:
    manifest = load_manifest(cache_dir)
    tex_id = asset_or_role
    if asset_or_role in manifest.get("roles", {}):
        role_info = manifest["roles"][asset_or_role]
        if role_info.get("kind") == "texture":
            tex_id = role_info["id"]
    entry = manifest.get("textures", {}).get(tex_id)
    if not entry:
        raise KeyError(f"Texture '{asset_or_role}' not cached in {cache_dir}. Run fetch_assets.py first.")
    return {k: resolve_cached_path(v, cache_dir) for k, v in entry.get("maps", {}).items()}


def get_hdri_path(asset_or_role: str, cache_dir: Path = DEFAULT_CACHE_DIR) -> Path:
    manifest = load_manifest(cache_dir)
    hdri_id = asset_or_role
    if asset_or_role in manifest.get("roles", {}):
        role_info = manifest["roles"][asset_or_role]
        if role_info.get("kind") == "hdri":
            hdri_id = role_info["id"]
    entry = manifest.get("hdris", {}).get(hdri_id)
    if not entry:
        raise KeyError(f"HDRI '{asset_or_role}' not cached in {cache_dir}. Run fetch_assets.py first.")
    return resolve_cached_path(entry["path"], cache_dir)


def get_model_path(asset_or_role: str, cache_dir: Path = DEFAULT_CACHE_DIR) -> Path:
    manifest = load_manifest(cache_dir)
    model_id = asset_or_role
    if asset_or_role in manifest.get("roles", {}):
        role_info = manifest["roles"][asset_or_role]
        if role_info.get("kind") == "model":
            model_id = role_info["id"]
    entry = manifest.get("models", {}).get(model_id)
    if not entry:
        raise KeyError(f"Model '{asset_or_role}' not cached in {cache_dir}. Run fetch_assets.py first.")
    return resolve_cached_path(entry["path"], cache_dir)


def wire_blender_pbr_material(
    mat_name: str,
    asset_or_role: str,
    uv_scale: tuple[float, float, float] = (1.0, 1.0, 1.0),
    box_mapping: bool = False,
    normal_strength: float = 1.0,
    roughness_scale: float = 1.0,
    displacement_scale: float = 0.0,
    tint_color: tuple[float, float, float, float] | None = None,
    cache_dir: Path = DEFAULT_CACHE_DIR,
):
    """Build and wire a Blender Principled BSDF PBR material from cached maps (callable inside bpy)."""
    import bpy  # type: ignore

    maps = get_texture_maps(asset_or_role, cache_dir=cache_dir)
    mat = bpy.data.materials.get(mat_name) or bpy.data.materials.new(mat_name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (600, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (250, 0)
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    tex_coord.location = (-750, 0)
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.location = (-550, 0)
    mapping.inputs["Scale"].default_value = uv_scale
    nt.links.new(tex_coord.outputs["Object" if box_mapping else "UV"], mapping.inputs["Vector"])

    def load_tex(path: Path, colorspace: str, y_pos: int):
        img = bpy.data.images.load(str(path), check_existing=True)
        img.colorspace_settings.name = colorspace
        node = nt.nodes.new("ShaderNodeTexImage")
        node.image = img
        node.location = (-280, y_pos)
        if box_mapping:
            node.projection = "BOX"
            node.projection_blend = 0.2
        nt.links.new(mapping.outputs["Vector"], node.inputs["Vector"])
        return node

    if "albedo" in maps:
        alb_node = load_tex(maps["albedo"], "sRGB", 300)
        color_out = alb_node.outputs["Color"]
        if "ao" in maps:
            ao_node = load_tex(maps["ao"], "Non-Color", 550)
            mix_ao = nt.nodes.new("ShaderNodeMix")
            mix_ao.data_type = "RGBA"
            mix_ao.blend_type = "MULTIPLY"
            mix_ao.inputs["Factor"].default_value = 0.55
            mix_ao.location = (-20, 360)
            nt.links.new(color_out, mix_ao.inputs[6])
            nt.links.new(ao_node.outputs["Color"], mix_ao.inputs[7])
            color_out = mix_ao.outputs[2]
        if tint_color is not None:
            mix_tint = nt.nodes.new("ShaderNodeMix")
            mix_tint.data_type = "RGBA"
            mix_tint.blend_type = "MULTIPLY"
            mix_tint.inputs["Factor"].default_value = 1.0
            mix_tint.inputs[7].default_value = tint_color
            mix_tint.location = (110, 360)
            nt.links.new(color_out, mix_tint.inputs[6])
            color_out = mix_tint.outputs[2]
        nt.links.new(color_out, bsdf.inputs["Base Color"])

    if "roughness" in maps:
        r_node = load_tex(maps["roughness"], "Non-Color", 20)
        if abs(roughness_scale - 1.0) > 1e-4:
            mul_r = nt.nodes.new("ShaderNodeMath")
            mul_r.operation = "MULTIPLY"
            mul_r.use_clamp = True
            mul_r.inputs[1].default_value = roughness_scale
            mul_r.location = (20, 20)
            nt.links.new(r_node.outputs["Color"], mul_r.inputs[0])
            nt.links.new(mul_r.outputs["Value"], bsdf.inputs["Roughness"])
        else:
            nt.links.new(r_node.outputs["Color"], bsdf.inputs["Roughness"])

    if "normal" in maps:
        n_node = load_tex(maps["normal"], "Non-Color", -260)
        nmap = nt.nodes.new("ShaderNodeNormalMap")
        nmap.location = (20, -260)
        nmap.inputs["Strength"].default_value = normal_strength
        nt.links.new(n_node.outputs["Color"], nmap.inputs["Color"])
        nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    if "displacement" in maps and displacement_scale > 0.0:
        d_node = load_tex(maps["displacement"], "Non-Color", -520)
        disp = nt.nodes.new("ShaderNodeDisplacement")
        disp.location = (250, -340)
        disp.inputs["Scale"].default_value = displacement_scale
        disp.inputs["Midlevel"].default_value = 0.5
        nt.links.new(d_node.outputs["Color"], disp.inputs["Height"])
        nt.links.new(disp.outputs["Displacement"], out.inputs["Displacement"])

    return mat


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--cache-dir", default=str(DEFAULT_CACHE_DIR))
    ap.add_argument("--starter-pack", action="store_true", help="Pre-cache curated CC0 HDRIs, PBR textures & models")
    ap.add_argument("--search", default="", help="Search Poly Haven assets by keyword")
    ap.add_argument("--type", default="all", choices=["all", "hdris", "textures", "models", "hdri", "texture", "model"])
    ap.add_argument("--source", default="polyhaven", choices=["polyhaven", "ambientcg", "url", "polypizza", "local"])
    ap.add_argument("--id", default="", help="Asset ID to download")
    ap.add_argument("--res", default="1k", help="Resolution tag (1k, 2k, 1K-JPG, 2K-JPG, ...)")
    ap.add_argument("--fmt", default="jpg", help="Format (hdr, exr, jpg, png, gltf, blend)")
    ap.add_argument("--url", default="", help="Direct .glb/.gltf URL when --source url")
    ap.add_argument("--role", default="", help="Optional semantic role alias stored in manifest")
    ap.add_argument("--local-dir", default="", help="Directory of local .glb/.gltf/.blend/.hdr assets to index")
    ap.add_argument("--list", action="store_true", help="List cached assets in manifest.json")
    args = ap.parse_args()

    cache_dir = Path(args.cache_dir)

    if args.list:
        print(json.dumps(load_manifest(cache_dir), indent=2))
        return

    if args.search:
        if args.source == "polypizza":
            hits = search_polypizza(args.search)
            print(json.dumps(hits, indent=2))
        else:
            t_map = {"hdri": "hdris", "texture": "textures", "model": "models"}.get(args.type, args.type)
            for k, name, tags in search_polyhaven(args.search, t_map):
                print(f"  {k:34s} | {name} | tags={tags}")
        return

    if args.local_dir:
        indexed = scan_local_library(Path(args.local_dir), cache_dir=cache_dir)
        print(f"[fetch_assets] Indexed {len(indexed)} local assets: {indexed}")
        return

    if args.starter_pack:
        fetch_starter_pack(cache_dir=cache_dir)
        return

    if not args.id:
        ap.error("Specify --starter-pack, --search, --list, --local-dir, or --id <asset_id>.")

    role = args.role or None
    if args.source == "ambientcg":
        fetch_ambientcg_texture(args.id, res=args.res if "-" in args.res else "2K-JPG", cache_dir=cache_dir, role=role)
    elif args.source == "url":
        if not args.url:
            ap.error("--url is required when --source url")
        fetch_url_model(args.id, args.url, cache_dir=cache_dir, role=role)
    elif args.source == "polyhaven":
        kind = args.type
        if kind in ("hdri", "hdris"):
            fetch_polyhaven_hdri(args.id, res=args.res, fmt=args.fmt if args.fmt in ("hdr", "exr") else "hdr", cache_dir=cache_dir, role=role)
        elif kind in ("texture", "textures"):
            fetch_polyhaven_texture(args.id, res=args.res, fmt=args.fmt, cache_dir=cache_dir, role=role)
        elif kind in ("model", "models"):
            fetch_polyhaven_model(args.id, res=args.res, fmt=args.fmt if args.fmt in ("gltf", "blend") else "gltf", cache_dir=cache_dir, role=role)
        else:
            ap.error("Specify --type hdri | texture | model when downloading a single Poly Haven asset.")


if __name__ == "__main__":
    main()
