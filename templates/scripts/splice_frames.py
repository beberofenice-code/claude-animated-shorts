# Usage: python3 splice_frames.py src.mp4 windowsDir audio.m4a out.mp4  (windows from fix_frames.mjs)
# Replace frames in src with frames from 3+-frame re-render windows (skipping each window's first 2 frames), mux given audio.
import subprocess, numpy as np, glob, re, sys, os
src, windir, audio, out = sys.argv[1:5]
W,H=720,1280
rep={}
for p in sorted(glob.glob(windir+'/w_*.mp4')):
    a,b=map(int,re.findall(r'_(\d{4})',os.path.basename(p)))
    raw=subprocess.run(['ffmpeg','-v','error','-i',p,'-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
    fr=np.frombuffer(raw,np.uint8).reshape(-1,H,W,3)
    for i in range(0, len(fr)):
        rep[a+i]=fr[i]
dec=subprocess.Popen(['ffmpeg','-v','error','-i',src,'-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
enc=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','30','-i','pipe:0','-i',audio,
 '-map','0:v:0','-map','1:a:0','-c:a','copy','-frames:v','1500','-fps_mode','cfr','-c:v','libx264','-preset','fast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',out],stdin=subprocess.PIPE)
n=0
while True:
    b=dec.stdout.read(W*H*3)
    if len(b)<W*H*3: break
    enc.stdin.write(rep[n].tobytes() if n in rep else b); n+=1
enc.stdin.close(); enc.wait(); print('frames',n,'replaced',len(rep))
