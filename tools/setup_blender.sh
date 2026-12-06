#!/usr/bin/env bash
# Idempotent headless Blender 4.2 LTS setup & EEVEE Next verification for x86_64 Linux containers.
#
# Invocation convention (CRITICAL: always keep -b and optional .blend BEFORE -P script.py):
#   ./tools/blender/blender -b -P blender/render_scene.py -- --preset daylight_vivid ...
#   ./tools/blender/blender -b path/to/scene.blend -P blender/render_scene.py -- --frame 1
#
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
BLENDER_DIR="${REPO_ROOT}/tools/blender"
BLENDER_BIN="${BLENDER_DIR}/blender"
BLENDER_VERSION="${BLENDER_VERSION:-4.2.23}"
BLENDER_MAJOR_MINOR="${BLENDER_VERSION%.*}"
BLENDER_TARBALL="blender-${BLENDER_VERSION}-linux-x64.tar.xz"
BLENDER_URL="https://download.blender.org/release/Blender${BLENDER_MAJOR_MINOR}/${BLENDER_TARBALL}"

SUDO=""
if [ "$(id -u)" -ne 0 ] && command -v sudo >/dev/null 2>&1; then
  SUDO="sudo"
fi

echo "[setup_blender] Repo root: ${REPO_ROOT}"
echo "[setup_blender] Target Blender path: ${BLENDER_BIN}"

# 1. Install required headless OpenGL / EGL / Mesa / X11 / FFmpeg system libraries if missing
REQUIRED_PKGS=(
  curl
  xz-utils
  ffmpeg
  libgl1
  libglx0
  libegl1
  libegl-mesa0
  libgl1-mesa-dri
  libglu1-mesa
  libx11-6
  libxrender1
  libxxf86vm1
  libxfixes3
  libxi6
  libxkbcommon0
  libxkbcommon-x11-0
  libsm6
  libice6
  libxinerama1
  libwayland-egl1
)

if command -v dpkg >/dev/null 2>&1 && command -v apt-get >/dev/null 2>&1; then
  missing_pkgs=()
  for pkg in "${REQUIRED_PKGS[@]}"; do
    if ! dpkg -s "$pkg" >/dev/null 2>&1; then
      missing_pkgs+=("$pkg")
    fi
  done
  if [ "${#missing_pkgs[@]}" -gt 0 ]; then
    echo "[setup_blender] Installing missing system libraries: ${missing_pkgs[*]}"
    $SUDO env DEBIAN_FRONTEND=noninteractive apt-get update -qq
    $SUDO env DEBIAN_FRONTEND=noninteractive apt-get install -y -qq "${missing_pkgs[@]}"
  else
    echo "[setup_blender] All required headless OpenGL/EGL/Mesa/X11/FFmpeg packages already installed."
  fi
fi

# 2. Download and extract official Linux x64 Blender 4.2 LTS into ./tools/blender/ if missing
need_install=1
if [ -x "${BLENDER_BIN}" ]; then
  existing_ver=$("${BLENDER_BIN}" -b --version 2>/dev/null | head -n 1 || true)
  if [[ "${existing_ver}" == *"Blender 4.2"* ]] || [[ "${existing_ver}" == *"${BLENDER_VERSION}"* ]]; then
    need_install=0
    echo "[setup_blender] Found existing ${existing_ver} at ${BLENDER_BIN} (skipping download)."
  else
    echo "[setup_blender] Found '${existing_ver}' at ${BLENDER_BIN}; replacing with Blender ${BLENDER_VERSION} LTS..."
  fi
fi

if [ "${need_install}" -eq 1 ]; then
  arch="$(uname -m)"
  if [ "${arch}" != "x86_64" ]; then
    echo "[setup_blender] ERROR: Official Linux x64 tarball requires x86_64 host, got ${arch}" >&2
    exit 1
  fi
  mkdir -p "${BLENDER_DIR}"
  tmp_tar="$(mktemp /tmp/blender-4.2-XXXXXX.tar.xz)"
  cleanup() { rm -f "${tmp_tar}"; }
  trap cleanup EXIT

  echo "[setup_blender] Downloading ${BLENDER_URL} ..."
  curl -fL --retry 3 --progress-bar "${BLENDER_URL}" -o "${tmp_tar}"
  echo "[setup_blender] Extracting into ${BLENDER_DIR} ..."
  rm -rf "${BLENDER_DIR:?}/"*
  tar -xf "${tmp_tar}" -C "${BLENDER_DIR}" --strip-components=1
  rm -f "${tmp_tar}"
  trap - EXIT
fi

# 3. Verify Blender CLI & headless 1-frame EEVEE Next smoke test
echo "[setup_blender] Verifying version:"
"${BLENDER_BIN}" -b --version

SMOKE_IMG="$(mktemp /tmp/blender_eevee_smoke_XXXXXX.png)"
SMOKE_PY="$(mktemp /tmp/blender_eevee_smoke_XXXXXX.py)"
trap 'rm -f "${SMOKE_IMG}" "${SMOKE_PY}"' EXIT

cat > "${SMOKE_PY}" <<'PYEOF'
import os
import sys
import bpy

out_path = sys.argv[sys.argv.index("--") + 1]
scene = bpy.context.scene
engines = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items]
engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in engines else "BLENDER_EEVEE"
scene.render.engine = engine

# EEVEE Next 16 samples + AgX + Raytracing check
if hasattr(scene, "eevee"):
    scene.eevee.taa_render_samples = 16
    if hasattr(scene.eevee, "use_raytracing"):
        scene.eevee.use_raytracing = True

# AgX view transform
try:
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
except Exception:
    pass

# Simple lit cube smoke check
bpy.ops.mesh.primitive_cube_add(size=1.5, location=(0.0, 0.0, 0.75))
cube = bpy.context.active_object
mat = bpy.data.materials.new("SmokeMat")
mat.use_nodes = True
bsdf = mat.node_tree.nodes.get("Principled BSDF")
if bsdf:
    bsdf.inputs["Base Color"].default_value = (0.85, 0.15, 0.18, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.25
cube.data.materials.append(mat)

scene.render.resolution_x = 128
scene.render.resolution_y = 128
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.filepath = out_path

bpy.ops.render.render(write_still=True)
assert os.path.exists(out_path) and os.path.getsize(out_path) > 0, "Smoke render file missing or empty"
print(f"[smoke_test] SUCCESS: engine={engine}, output={out_path}, size={os.path.getsize(out_path)} bytes")
PYEOF

echo "[setup_blender] Running 1-frame headless EEVEE Next smoke test..."
"${BLENDER_BIN}" -b -P "${SMOKE_PY}" -- "${SMOKE_IMG}"

echo ""
echo "[setup_blender] Blender 4.2 LTS is ready!"
echo "[setup_blender] Exact headless invocation command (always keep -b and .blend BEFORE -P):"
echo "  ${BLENDER_BIN} -b -P <script.py> -- [script args]"
echo "  ${BLENDER_BIN} -b <scene.blend> -P <script.py> -- [script args]"
