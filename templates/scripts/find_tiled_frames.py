# Usage: python3 find_tiled_frames.py video.mp4  -> frames whose top band repeats (swangle capture glitch). Uniform shots (storms) also match: eyeball them.
import subprocess, numpy as np, sys
W,H=180,320
raw=subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-vf',f'scale={W}:{H}','-f','rawvideo','-pix_fmt','gray','-'],capture_output=True).stdout
f=np.frombuffer(raw,np.uint8).reshape(-1,H,W).astype(float)
bad=[]
for n,x in enumerate(f):
    s=min(np.abs(x[0:p]-x[p:2*p]).mean() for p in range(60,100))
    tex=x.std()
    if s<2.0 and tex>8: bad.append(n)
print(len(bad), ','.join(map(str,bad)))
