#!/bin/bash
# Installs the rea-video CLI that .claude/skills/rea-video drives.
# Runs only in Claude Code cloud sessions; skips the install when it is already done.
set -euo pipefail

if [ "${CLAUDE_CODE_REMOTE:-}" != "true" ]; then
  exit 0
fi

cd "${CLAUDE_PROJECT_DIR:-.}"

# Pinned to the commit the vendored skill was copied from (see .claude/skills/rea-video/SOURCE.md)
REA_REPO="https://github.com/JuneYaooo/rea-video"
REA_COMMIT="e8aa32263b465a2534843d8d160e069f9b1aa3c7"
REA_SRC="$HOME/.local/share/rea-video/src"

# ffmpeg / ffprobe are required by rea-video
if ! command -v ffmpeg >/dev/null || ! command -v ffprobe >/dev/null; then
  apt-get update
  apt-get install -y ffmpeg
fi

# rea-video installs into the system Python; its hash file lives in that Python's package dir
pyhashes="$(python3 -I -c 'import sysconfig; print(sysconfig.get_path("purelib"))')/.session-start.sha256"
if ! command -v rea-video >/dev/null || ! sha256sum --check --status "$pyhashes" 2>/dev/null; then
  rm -f "$pyhashes"

  if [ "$(git -C "$REA_SRC" rev-parse HEAD 2>/dev/null || true)" != "$REA_COMMIT" ]; then
    rm -rf "$REA_SRC"
    mkdir -p "$REA_SRC"
    git -C "$REA_SRC" init -q
    git -C "$REA_SRC" remote add origin "$REA_REPO"
    GIT_LFS_SKIP_SMUDGE=1 git -C "$REA_SRC" fetch -q --depth 1 origin "$REA_COMMIT"
    GIT_LFS_SKIP_SMUDGE=1 git -C "$REA_SRC" checkout -q FETCH_HEAD
  fi

  # Editable install keeps the CLI pointing at the pinned checkout above
  python3 -m pip install -q --root-user-action=ignore -e "$REA_SRC[ocr]"

  # On Python <= 3.12 the OCR extra pulls in opencv-python, which clashes with the headless build
  if python3 -m pip show opencv-python >/dev/null 2>&1; then
    python3 -m pip uninstall -q -y opencv-python
    python3 -m pip install -q --root-user-action=ignore --force-reinstall --no-deps "opencv-python-headless>=4.8,<5"
  fi

  sha256sum .claude/hooks/session-start.sh > "$pyhashes" || rm -f "$pyhashes"
fi
