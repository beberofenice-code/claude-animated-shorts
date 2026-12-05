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

# 2. Install ffmpeg (plus xz-utils/curl if needed)
need_apt=0
for cmd in ffmpeg xz curl; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    need_apt=1
    break
  fi
done

if [ "$need_apt" -eq 1 ]; then
  $SUDO env DEBIAN_FRONTEND=noninteractive apt-get update -qq
  $SUDO env DEBIAN_FRONTEND=noninteractive apt-get install -y -qq ffmpeg xz-utils curl
fi

# 3. Install Blender 5.2.5 LTS (satisfies Blender 4.2+ and supports BLENDER_EEVEE)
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

# 4. Verify all required tools
python3 --version
node --version
ffmpeg -version | head -n 1
blender --version | head -n 1
