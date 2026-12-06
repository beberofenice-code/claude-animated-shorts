#!/usr/bin/env bash
set -euo pipefail

export DEBIAN_FRONTEND=noninteractive

SUDO=""
if [ "$(id -u)" -ne 0 ] && command -v sudo >/dev/null 2>&1; then
  SUDO="sudo"
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# 1. Verify Python 3.10+
python3 -c 'import sys; assert sys.version_info >= (3, 10), f"Python 3.10+ required, got {sys.version}"'

# 2. Install ffmpeg, git-lfs, xz-utils, curl if missing
need_apt=0
for cmd in ffmpeg curl xz git-lfs; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    need_apt=1
    break
  fi
done
if [ "$need_apt" -eq 1 ] && command -v apt-get >/dev/null 2>&1; then
  $SUDO env DEBIAN_FRONTEND=noninteractive apt-get update -qq
  $SUDO env DEBIAN_FRONTEND=noninteractive apt-get install -y -qq ffmpeg curl xz-utils git-lfs
fi
if command -v git-lfs >/dev/null 2>&1; then
  git lfs install --skip-repo >/dev/null 2>&1 || true
fi

# 3. Install Python audio, caption/HUD overlay, and QA dependencies (numpy, scipy, pillow)
if ! python3 -c "import numpy, scipy, PIL" >/dev/null 2>&1; then
  python3 -m pip install --quiet numpy scipy pillow 2>/dev/null || \
    python3 -m pip install --quiet --break-system-packages numpy scipy pillow
fi

# 4. Install & verify headless Blender 4.2+ EEVEE Next in ./tools/blender/
bash "${SCRIPT_DIR}/tools/setup_blender.sh"

# 5. Pre-cache starter CC0 HDRIs, PBR textures, and 3D models into .asset_cache/
if [ "${FETCH_STARTER_ASSETS:-1}" = "1" ]; then
  python3 "${SCRIPT_DIR}/tools/fetch_assets.py" --starter-pack
fi

# 6. Verify toolchain
python3 --version
ffmpeg -version | head -n 1
"${SCRIPT_DIR}/tools/blender/blender" -b --version | head -n 1
python3 -c "import numpy, scipy, PIL; print(f'Python deps OK: numpy={numpy.__version__}, scipy={scipy.__version__}, pillow={PIL.__version__}')"
