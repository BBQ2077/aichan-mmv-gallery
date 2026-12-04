"""白底多物件圖 → 依連通區塊拆成多張去背 PNG。
usage: python split_parts.py <img> <out_dir> name1,name2,...   （依 上→下、左→右 排序命名）
       python split_parts.py <img> <out_dir> --lum <name>       （黑線稿：alpha = 1 - 亮度）
"""
import sys, os
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(__file__))
from cutout import bg_mask


def label(mask):
    h, w = mask.shape
    lab = np.zeros((h, w), np.int32); n = 0
    for y in range(h):
        for x in range(w):
            if mask[y, x] and not lab[y, x]:
                n += 1; st = [(y, x)]; lab[y, x] = n
                while st:
                    cy, cx = st.pop()
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        yy, xx = cy + dy, cx + dx
                        if 0 <= yy < h and 0 <= xx < w and mask[yy, xx] and not lab[yy, xx]:
                            lab[yy, xx] = n; st.append((yy, xx))
    return lab, n


def main():
    src, dst = sys.argv[1], sys.argv[2]
    os.makedirs(dst, exist_ok=True)
    im = Image.open(src).convert("RGB")
    if sys.argv[3] == "--lum":
        g = np.asarray(im.convert("L")).astype(np.float32)
        a = np.clip((235 - g) / 200, 0, 1)
        out = np.zeros((im.height, im.width, 4), np.uint8)
        out[..., 3] = (a * 255).astype(np.uint8)
        Image.fromarray(out).save(os.path.join(dst, sys.argv[4] + ".png"))
        print(sys.argv[4], im.size); return
    names = sys.argv[3].split(",")
    bg = bg_mask(np.asarray(im))
    bg = bg.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.2))
    alpha = 255 - np.asarray(bg)
    s = 6
    small = alpha[::s, ::s] > 40
    sm = Image.fromarray((small * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))
    lab, n = label(np.asarray(sm) > 0)
    comps = []
    for i in range(1, n + 1):
        ys, xs = np.where(lab == i)
        if len(ys) < 60: continue
        comps.append((ys.min() * s, xs.min() * s, ys.max() * s + s, xs.max() * s + s, len(ys)))
    comps.sort(key=lambda c: c[4], reverse=True)
    comps = comps[:len(names)]
    # 列：依 y 中心分群，再依 x
    comps.sort(key=lambda c: (c[0] + c[2]) / 2)
    rows = []
    for c in comps:
        cy = (c[0] + c[2]) / 2
        if rows and abs(cy - rows[-1][0]) < 0.18 * im.height: rows[-1][1].append(c)
        else: rows.append([cy, [c]])
    ordered = [c for _, r in rows for c in sorted(r, key=lambda c: c[1])]
    rgba = im.copy(); rgba.putalpha(Image.fromarray(alpha.astype(np.uint8)))
    for name, (y0, x0, y1, x1, _) in zip(names, ordered):
        pad = 10
        box = (max(x0 - pad, 0), max(y0 - pad, 0), min(x1 + pad, im.width), min(y1 + pad, im.height))
        rgba.crop(box).save(os.path.join(dst, name + ".png"))
        print(name, box)


main()
