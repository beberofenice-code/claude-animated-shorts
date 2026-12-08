"""Find corrupted 'vertically tiled' frames (renderer glitch) in a 720x1280 video. Prints bad frame indices."""
import subprocess, sys, numpy as np
path = sys.argv[1]
W, H = 720, 1280
p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", path, "-f", "rawvideo", "-pix_fmt", "gray", "-"], stdout=subprocess.PIPE)
bad, i = [], 0
while True:
    buf = p.stdout.read(W * H)
    if len(buf) < W * H:
        break
    f = np.frombuffer(buf, np.uint8).reshape(H, W).astype(np.float32)
    best = 1e9
    for L in range(150, 700, 2):
        d = np.mean(np.abs(f[: H - L] - f[L:]))
        best = min(best, d)
    std = f.std()
    if std > 3 and best < 0.06 * std + 1.0:
        bad.append(i)
    i += 1
print(i, "frames;", len(bad), "tiled:", bad)
