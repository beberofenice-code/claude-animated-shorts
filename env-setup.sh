#!/usr/bin/env bash
set -euo pipefail

export DEBIAN_FRONTEND=noninteractive

SUDO=""
if [ "$(id -u)" -ne 0 ]; then
  SUDO="sudo"
fi

# Allow non-interactive shells that source ~/.bashrc to read appended exports.
if [ -f "$HOME/.bashrc" ]; then
  sed -i '/case \$- in/,/esac/d' "$HOME/.bashrc" 2>/dev/null || true
fi

# 1. Verify Python 3.10+ and Node.js 18+
python3 -c 'import sys; assert sys.version_info >= (3, 10), f"Python 3.10+ required, got {sys.version}"'
node -e 'const major = parseInt(process.versions.node.split(".")[0], 10); if (major < 18) { throw new Error(`Node.js 18+ required, got ${process.versions.node}`); }'

# 2. Install ffmpeg, git-lfs, xz-utils, curl if needed
need_apt=0
for cmd in ffmpeg curl xz git-lfs; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    need_apt=1
    break
  fi
done

if [ "$need_apt" -eq 1 ]; then
  $SUDO env DEBIAN_FRONTEND=noninteractive apt-get update -qq
  $SUDO env DEBIAN_FRONTEND=noninteractive apt-get install -y -qq ffmpeg curl xz-utils git-lfs
fi

if command -v git-lfs >/dev/null 2>&1; then
  git lfs install --skip-repo >/dev/null 2>&1 || true
fi

# 3. Verify headless Chrome / Chromium for Remotion WebGL (swangle/angle)
CHROME_BIN=""
for cand in "${CHROME_EXECUTABLE:-}" "${BROWSER_EXECUTABLE:-}" /usr/bin/google-chrome /usr/bin/chromium-browser /usr/bin/chromium; do
  if [ -n "$cand" ] && [ -x "$cand" ]; then
    CHROME_BIN="$cand"
    break
  fi
done
if [ -z "$CHROME_BIN" ] && command -v google-chrome >/dev/null 2>&1; then
  CHROME_BIN="$(command -v google-chrome)"
elif [ -z "$CHROME_BIN" ] && command -v chromium >/dev/null 2>&1; then
  CHROME_BIN="$(command -v chromium)"
fi
if [ -z "$CHROME_BIN" ]; then
  $SUDO env DEBIAN_FRONTEND=noninteractive apt-get update -qq
  $SUDO env DEBIAN_FRONTEND=noninteractive apt-get install -y -qq chromium-browser || \
    $SUDO env DEBIAN_FRONTEND=noninteractive apt-get install -y -qq chromium || true
  for cand in /usr/bin/chromium-browser /usr/bin/chromium /usr/bin/google-chrome; do
    if [ -x "$cand" ]; then
      CHROME_BIN="$cand"
      break
    fi
  done
fi

# 4. Install Python audio, stitching, and QA dependencies (numpy, scipy, pillow)
if ! python3 -c "import numpy, scipy, PIL" >/dev/null 2>&1; then
  python3 -m pip install --quiet numpy scipy pillow 2>/dev/null || \
    python3 -m pip install --quiet --break-system-packages numpy scipy pillow
fi

# 5. Install Blender 5.2.5 LTS by default (matches commit 32af71a; set INSTALL_BLENDER=0 to skip)
if [ "${INSTALL_BLENDER:-1}" = "1" ]; then
  BLENDER_VERSION="5.2.5"
  BLENDER_URL="https://download.blender.org/release/Blender5.2/blender-${BLENDER_VERSION}-linux-x64.tar.xz"
  BLENDER_DIR="/opt/blender"
  install_blender=1
  if [ -x "${BLENDER_DIR}/blender" ]; then
    current_ver=$("${BLENDER_DIR}/blender" --version 2>/dev/null | head -n 1 || true)
    if [[ "$current_ver" == *"${BLENDER_VERSION}"* ]]; then
      install_blender=0
    fi
  fi
  if [ "$install_blender" -eq 1 ]; then
    tmp_tar=$(mktemp /tmp/blender-XXXXXX.tar.xz)
    trap 'rm -f "$tmp_tar"' EXIT
    curl -fsSL --retry 3 "$BLENDER_URL" -o "$tmp_tar"
    $SUDO rm -rf "$BLENDER_DIR"
    $SUDO mkdir -p "$BLENDER_DIR"
    $SUDO tar -xf "$tmp_tar" -C "$BLENDER_DIR" --strip-components=1
    rm -f "$tmp_tar"
    trap - EXIT
  fi
  $SUDO ln -sfn "${BLENDER_DIR}/blender" /usr/local/bin/blender
  if [[ ":$PATH:" != *":/usr/local/bin:"* ]] && [ -f "$HOME/.bashrc" ]; then
    grep -qxF 'export PATH="/usr/local/bin:$PATH"' "$HOME/.bashrc" || echo 'export PATH="/usr/local/bin:$PATH"' >> "$HOME/.bashrc"
    export PATH="/usr/local/bin:$PATH"
  fi
fi

# 6. Verify all required tools and Python packages
python3 --version
node --version
ffmpeg -version | head -n 1
if command -v blender >/dev/null 2>&1; then
  blender --version | head -n 1
fi
if [ -n "$CHROME_BIN" ]; then
  "$CHROME_BIN" --version
else
  echo "WARNING: No Chrome/Chromium binary found on PATH; set BROWSER_EXECUTABLE before rendering." >&2
fi
python3 -c "import numpy, scipy, PIL; print(f'Python deps OK: numpy={numpy.__version__}, scipy={scipy.__version__}, pillow={PIL.__version__}')"
