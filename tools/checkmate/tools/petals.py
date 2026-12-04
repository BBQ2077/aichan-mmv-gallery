"""從純色底的花瓣實拍影片摳出一片片花瓣精靈（給 core.PetalSys 用）。
預設參數對應 Mixkit「Flower petals falling」(id 3244，紅底白／粉花瓣)：
  alpha = clip((min(G,B) - lo) / span)   紅底的 G、B 很低，花瓣的 G、B 高
換別的底色要改 --lo/--span 或 key 公式。

usage: python petals.py petals_fall.mp4 <專案>/assets/cut/petals [--times 0.6 1.0 1.6 2.2 3.0 5.0 6.0]
  產出 pNN.png 後用 tools/sheet.py 看一遍，刪掉被畫面邊緣截斷或黏成一團的。
"""
import argparse, os, subprocess
import numpy as np
from PIL import Image, ImageFilter

ap = argparse.ArgumentParser()
ap.add_argument("src"); ap.add_argument("dst")
ap.add_argument("--times", type=float, nargs="+", default=[0.6, 1.0, 1.6, 2.2, 3.0, 5.0, 6.0])
ap.add_argument("--lo", type=float, default=115); ap.add_argument("--span", type=float, default=55)
ap.add_argument("--floor", type=float, default=0.68, help="忽略畫面下方比例以下（地上堆積的花瓣）")
A = ap.parse_args()
os.makedirs(A.dst, exist_ok=True)
r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
                    "-of", "csv=p=0", A.src], capture_output=True, text=True)
VW, VH = map(int, r.stdout.strip().split(","))


def frame(t):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(t), "-i", A.src, "-frames:v", "1",
                          "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(VH, VW, 3)


def components(mask):
    h, w = mask.shape
    lab = np.zeros((h, w), np.int32)
    n, boxes = 0, []
    for y in range(h):
        for x in range(w):
            if mask[y, x] and not lab[y, x]:
                n += 1
                st = [(y, x)]; lab[y, x] = n
                y0 = y1 = y; x0 = x1 = x; cnt = 0
                while st:
                    cy, cx = st.pop(); cnt += 1
                    y0, y1, x0, x1 = min(y0, cy), max(y1, cy), min(x0, cx), max(x1, cx)
                    for ny, nx in ((cy + 1, cx), (cy - 1, cx), (cy, cx + 1), (cy, cx - 1)):
                        if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not lab[ny, nx]:
                            lab[ny, nx] = n; st.append((ny, nx))
                boxes.append((cnt, x0, y0, x1, y1, n))
    return boxes, lab


k = 0
for t in A.times:
    f = frame(t).astype(np.float32)
    a = np.clip((np.minimum(f[..., 1], f[..., 2]) - A.lo) / A.span, 0, 1)
    small = a[::4, ::4] > 0.5
    small[int(small.shape[0] * A.floor):, :] = False
    bx, lab = components(small)
    for cnt, x0, y0, x1, y1, idn in bx:
        if cnt < 120 or cnt > 6000 or x0 == 0 or y0 == 0 or x1 >= small.shape[1] - 1:
            continue
        X0, Y0, X1, Y1 = x0 * 4 - 6, y0 * 4 - 6, x1 * 4 + 10, y1 * 4 + 10
        sub = f[Y0:Y1, X0:X1]
        al = a[Y0:Y1, X0:X1].copy()
        cm = Image.fromarray(((lab == idn) * 255).astype(np.uint8)).resize((lab.shape[1] * 4, lab.shape[0] * 4), Image.NEAREST)
        cm = cm.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(2))
        al *= np.asarray(cm, np.float32)[Y0:Y1, X0:X1] / 255.0
        rgb = sub.copy()
        rgb[..., 0] = np.minimum(rgb[..., 0], np.maximum(rgb[..., 1], rgb[..., 2]) + 25)   # 去紅色溢色
        Image.fromarray(np.dstack([rgb, al * 255]).astype(np.uint8), "RGBA").save(os.path.join(A.dst, f"p{k:02d}.png"))
        k += 1
print("petals", k, "->", A.dst)
