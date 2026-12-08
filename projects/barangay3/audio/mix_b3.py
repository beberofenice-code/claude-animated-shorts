#!/usr/bin/env python3
"""Run templates/audio/mix.py with this project's music.py / sfx.py (BS.1770-4, -14 LUFS, -1.2 dBTP)."""
import importlib.util, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
TPL = os.path.join(ROOT, "templates", "audio")
sys.path.insert(0, TPL)
sys.path.insert(0, HERE)
import music, sfx  # noqa: E402,F401  (project versions win: HERE is first on sys.path)
spec = importlib.util.spec_from_file_location("mixmod", os.path.join(TPL, "mix.py"))
mixmod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mixmod)
mixmod.HERE = HERE  # cues.md lands next to this file
mixmod.main()
