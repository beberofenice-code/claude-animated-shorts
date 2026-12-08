#!/usr/bin/env bash
set -euo pipefail

export DEBIAN_FRONTEND=noninteractive

SUDO=""
if [ "$(id -u)" -ne 0 ] && command -v sudo >/dev/null 2>&1; then
  SUDO="sudo"
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# 1. Verify Node.js 18+ and Python 3.10+
node -e 'const maj = Number(process.versions.node.split(".")[0]); if (maj < 18) throw new Error("Node 18+ required");'
python3 -c 'import sys; assert sys.version_info >= (3, 10), f"Python 3.10+ required, got {sys.version}"'

# 2. Ensure ffmpeg, curl, git-lfs are installed
need_apt=0
for cmd in ffmpeg curl git-lfs; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    need_apt=1
    break
  fi
done
if [ "$need_apt" -eq 1 ] && command -v apt-get >/dev/null 2>&1; then
  $SUDO env DEBIAN_FRONTEND=noninteractive apt-get update -qq
  $SUDO env DEBIAN_FRONTEND=noninteractive apt-get install -y -qq ffmpeg curl git-lfs
fi
if command -v git-lfs >/dev/null 2>&1; then
  git lfs install --skip-repo >/dev/null 2>&1 || true
fi

# 3. Install Python audio (-14 LUFS) & QA dependencies (numpy, scipy, pillow)
if ! python3 -c "import numpy, scipy, PIL" >/dev/null 2>&1; then
  python3 -m pip install --quiet numpy scipy pillow 2>/dev/null || \
    python3 -m pip install --quiet --break-system-packages numpy scipy pillow
fi

# 4. Install Three.js + Remotion npm dependencies
if [ -f "${SCRIPT_DIR}/package.json" ]; then
  (cd "${SCRIPT_DIR}" && npm install --no-audit --no-fund)
fi

# 5. Verify toolchain
node --version
python3 --version
ffmpeg -version | head -n 1
CHROME_BIN="$(command -v google-chrome || command -v chromium-browser || command -v chromium || true)"
echo "Chrome/Chromium: ${CHROME_BIN:-Remotion auto-managed}"
python3 -c "import numpy, scipy, PIL; print(f'Python deps OK: numpy={numpy.__version__}, scipy={scipy.__version__}, pillow={PIL.__version__}')"
