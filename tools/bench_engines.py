"""CPU render-engine head-to-head benchmark for one shot (2 consecutive frames, persistent data).

Run ONE config per Blender process so frame 1 = cold (BVH/texture/shader build) and
frame 2 = steady state with persistent data cached:

  blender -b -P tools/bench_engines.py -- --story templates/starter/story_starter.py \
      --shot 6 --config CYCLES_CPU_16 --out-dir out/starter/bench

Configs: EEVEE_OPT | CYCLES_CPU_16 | CYCLES_CPU_24
"""
from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

import bpy  # type: ignore  # noqa: E402

from blender.config import clear_scene, ensure_collection  # noqa: E402
from blender.render_short import load_story_module  # noqa: E402


def patch_outline_for_cycles() -> int:
    """Cycles ignores EEVEE's use_backface_culling. Inverted-hull shells have flipped normals, so the
    visible far-side shell faces are FRONT-facing to the camera and the near-side faces are Backfacing.
    Black emission only for (front-facing AND camera ray); Transparent for everything else
    (near-side hull, shadow/diffuse/glossy rays) -> no solid-black character, no self-shadow."""
    n = 0
    for mat in bpy.data.materials:
        if not mat.name.startswith("Stickman_Ink_Outline_") or not mat.node_tree:
            continue
        nt = mat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        geo = nt.nodes.new("ShaderNodeNewGeometry")
        lp = nt.nodes.new("ShaderNodeLightPath")
        frontface = nt.nodes.new("ShaderNodeMath")  # 1 - Backfacing
        frontface.operation = "SUBTRACT"
        frontface.inputs[0].default_value = 1.0
        nt.links.new(geo.outputs["Backfacing"], frontface.inputs[1])
        both = nt.nodes.new("ShaderNodeMath")
        both.operation = "MULTIPLY"
        nt.links.new(frontface.outputs["Value"], both.inputs[0])
        nt.links.new(lp.outputs["Is Camera Ray"], both.inputs[1])
        transp = nt.nodes.new("ShaderNodeBsdfTransparent")
        emiss = nt.nodes.new("ShaderNodeEmission")
        emiss.inputs["Color"].default_value = (0.0, 0.0, 0.0, 1.0)
        mix = nt.nodes.new("ShaderNodeMixShader")
        nt.links.new(both.outputs["Value"], mix.inputs["Fac"])
        nt.links.new(transp.outputs["BSDF"], mix.inputs[1])
        nt.links.new(emiss.outputs["Emission"], mix.inputs[2])
        nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])
        n += 1
    return n


def patch_shader_to_rgb_for_cycles() -> int:
    """ShaderToRGB is EEVEE-only (black in Cycles). Pin the cel ramp to its lit end (flat base colour)."""
    n = 0
    for mat in bpy.data.materials:
        if not mat.node_tree:
            continue
        for node in list(mat.node_tree.nodes):
            if node.bl_idname == "ShaderNodeShaderToRGB":
                for link in list(mat.node_tree.links):
                    if link.from_node == node:
                        link.to_socket.default_value = 1.0
                        mat.node_tree.links.remove(link)
                mat.node_tree.nodes.remove(node)
                n += 1
    return n


def configure(cfg: str) -> dict:
    sc = bpy.context.scene
    r = sc.render
    r.resolution_x, r.resolution_y, r.resolution_percentage = 720, 1280, 100
    r.use_persistent_data = True
    info = {}
    if cfg == "EEVEE_OPT":
        ee = sc.eevee
        ee.use_raytracing = False
        ee.taa_render_samples = 8
        if hasattr(ee, "use_gtao"):
            ee.use_gtao = True  # horizon scan AO stays; only raytracing is disabled
    else:
        samples, thr = (16, 0.08) if cfg == "CYCLES_CPU_16" else (24, 0.05)
        r.engine = "CYCLES"
        c = sc.cycles
        c.device = "CPU"
        c.samples = samples
        c.use_adaptive_sampling = True
        c.adaptive_threshold = thr
        c.use_animated_seed = True
        c.use_denoising = True
        c.denoiser = "OPENIMAGEDENOISE"
        c.denoising_input_passes = "RGB_ALBEDO_NORMAL"
        c.max_bounces = 4
        c.diffuse_bounces = 2
        c.glossy_bounces = 2
        c.transmission_bounces = 4
        c.transparent_max_bounces = 4
        c.volume_bounces = 0
        c.caustics_reflective = False
        c.caustics_refractive = False
        info["outline_mats_patched"] = patch_outline_for_cycles()
        info["shader_to_rgb_patched"] = patch_shader_to_rgb_for_cycles()
    info["engine"] = r.engine
    return info


def main() -> None:
    argv = sys.argv[sys.argv.index("--") + 1 :]
    ap = argparse.ArgumentParser()
    ap.add_argument("--story", required=True)
    ap.add_argument("--shot", type=int, default=6)
    ap.add_argument("--config", required=True, choices=["EEVEE_OPT", "CYCLES_CPU_16", "CYCLES_CPU_24"])
    ap.add_argument("--out-dir", required=True)
    ap.add_argument("--frame", type=int, default=0, help="first frame (default: shot midpoint)")
    a = ap.parse_args(argv)

    mod = load_story_module(Path(a.story).resolve())
    out_dir = Path(a.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    t0 = time.perf_counter()
    clear_scene()
    col = ensure_collection("ShortProduction")
    state = mod.build_production_sets(col, samples=16)
    shot = next(s for s in mod.SHOTS if int(s["id"]) == a.shot)
    f0 = a.frame or (int(shot["a"]) + int(shot["b"])) // 2
    mod.update_production_frame(state, shot, f0, samples=16)  # applies lighting preset (resets engine to EEVEE)
    info = configure(a.config)
    build_s = time.perf_counter() - t0

    sc = bpy.context.scene
    sc.render.image_settings.file_format = "PNG"
    times = []
    for i, f in enumerate((f0, f0 + 1), start=1):
        mod.update_production_frame(state, shot, f, samples=16)  # same light -> preset not re-applied
        assert sc.render.engine == info["engine"], "engine was reset between frames"
        sc.frame_set(f)
        sc.render.filepath = str(out_dir / f"{a.config}_f{f:04d}.png")
        t = time.perf_counter()
        bpy.ops.render.render(write_still=True)
        times.append(time.perf_counter() - t)
        print(f"[bench] {a.config} frame#{i} (f={f}): {times[-1]:.2f}s")

    res = {"config": a.config, "shot": a.shot, "frames": [f0, f0 + 1], "build_s": round(build_s, 1),
           "frame1_s": round(times[0], 2), "frame2_s": round(times[1], 2), **info,
           "est_hours_1050": round(times[1] * 1050 / 3600, 2)}
    (out_dir / f"{a.config}.json").write_text(json.dumps(res, indent=2))
    print("[bench-result]", json.dumps(res))


if __name__ == "__main__":
    main()
