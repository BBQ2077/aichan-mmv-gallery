"""Extract white petal sprites from Mixkit 'Flower petals falling' (3244) on red background."""
import os, subprocess
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets", "fx", "petals_fall.mp4")
DST = os.path.join(ROOT, "assets", "cut", "petals")
os.makedirs(DST, exist_ok=True)

def frame(t):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(t), "-i", SRC, "-frames:v", "1",
                          "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(1080, 1920, 3)

def components(mask):
    h, w = mask.shape
    lab = np.zeros((h, w), np.int32)
    n = 0
    boxes = []
    for y in range(h):
        for x in range(w):
            if mask[y, x] and not lab[y, x]:
                n += 1
                st = [(y, x)]; lab[y, x] = n
                y0 = y1 = y; x0 = x1 = x; cnt = 0
                while st:
                    cy, cx = st.pop(); cnt += 1
                    y0 = min(y0, cy); y1 = max(y1, cy); x0 = min(x0, cx); x1 = max(x1, cx)
                    for ny, nx in ((cy+1, cx), (cy-1, cx), (cy, cx+1), (cy, cx-1)):
                        if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not lab[ny, nx]:
                            lab[ny, nx] = n; st.append((ny, nx))
                boxes.append((cnt, x0, y0, x1, y1, n))
    return boxes, lab

k = 0
for t in [0.6, 1.0, 1.6, 2.2, 3.0, 5.0, 6.0]:
    f = frame(t).astype(np.float32)
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    # background is saturated red: g,b low. petals: g,b high
    a = np.clip((np.minimum(g, b) - 115) / 55.0, 0, 1)
    small = a[::4, ::4] > 0.5
    small[int(small.shape[0] * 0.68):, :] = False  # ignore the pile on the floor
    bx, lab = components(small)
    for cnt, x0, y0, x1, y1, idn in bx:
        if cnt < 120 or cnt > 6000:
            continue
        if x0 == 0 or y0 == 0 or x1 >= small.shape[1] - 1:
            continue
        X0, Y0, X1, Y1 = x0 * 4 - 6, y0 * 4 - 6, x1 * 4 + 10, y1 * 4 + 10
        sub = f[Y0:Y1, X0:X1]
        al = a[Y0:Y1, X0:X1].copy()
        cm = Image.fromarray(((lab == idn) * 255).astype(np.uint8)).resize((lab.shape[1] * 4, lab.shape[0] * 4), Image.NEAREST).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(2))
        al *= np.asarray(cm, np.float32)[Y0:Y1, X0:X1] / 255.0
        # despill red: push colour toward white/cream
        rgb = sub.copy()
        rgb[..., 0] = np.minimum(rgb[..., 0], np.maximum(rgb[..., 1], rgb[..., 2]) + 25)
        im = Image.fromarray(np.dstack([rgb, al * 255]).astype(np.uint8), "RGBA")
        im.save(os.path.join(DST, f"p{k:02d}.png")); k += 1
print("petals", k)
