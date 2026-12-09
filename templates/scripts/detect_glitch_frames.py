#!/usr/bin/env python3
"""Detect isolated glitch frames (1-2 frame spikes vs both neighbours) in a rendered short.

Usage: python3 templates/scripts/detect_glitch_frames.py out/<slug>/<slug>-720p.mp4 > bad.json
Re-render the listed frames with: node templates/scripts/render.mjs stills --comp <Comp> --frames <list>
and splice them back in (parallel swangle tabs occasionally capture a half-drawn WebGL frame)."""
import subprocess, numpy as np, json, sys
vid=sys.argv[1]; W,H=90,160
raw=subprocess.run(["ffmpeg","-v","error","-i",vid,"-vf",f"scale={W}:{H},format=gray","-f","rawvideo","-"],capture_output=True).stdout
fr=np.frombuffer(raw,np.uint8).reshape(-1,H,W).astype(np.float32)
n=len(fr); d=np.zeros(n)
d[1:]=np.abs(fr[1:]-fr[:-1]).mean((1,2))
med=np.median(d[1:])
bad=[]
for f in range(1,n-1):
    a=d[f]; b=d[f+1]; skip=np.abs(fr[f+1]-fr[f-1]).mean()
    if a>2.5*med and b>2.5*med and skip<0.6*min(a,b): bad.append(f)
for f in range(1,n-2):
    if d[f]>2.5*med and d[f+2]>2.5*med and np.abs(fr[f+2]-fr[f-1]).mean()<0.6*min(d[f],d[f+2]):
        bad += [f, f+1]
if d[1]>2.5*med: bad.insert(0,0)
bad=sorted(set(bad))
print(json.dumps(bad)); print(len(bad), "median", med, file=sys.stderr)
