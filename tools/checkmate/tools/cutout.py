"""白底去背：把「和邊框連通的近白區」當背景去掉（不會挖掉人物內部的白色），裁到 bbox，
另出一張加黑描邊的 _ol 版（貼在雜背景上更像漫畫貼紙）。

usage: python cutout.py <out_dir> img1.png img2.png ... [--thr 232] [--outline 14]
  生圖時提示詞要寫 "pure white background, isolated, no shadow on floor"，去背才乾淨。
  驗收：貼到洋紅底上看邊緣有沒有白邊（--check 會輸出 <name>_chk.jpg）。
"""
import argparse, os
import numpy as np
from PIL import Image, ImageFilter


def bg_mask(rgb, thr=232, work=1024):
    h, w = rgb.shape[:2]
    s = work / max(h, w)
    small = np.asarray(Image.fromarray(rgb).resize((int(w * s), int(h * s)), Image.BILINEAR)).astype(np.int16)
    mn, mx = small.min(axis=2), small.max(axis=2)
    cand = (mn > thr) & ((mx - mn) < 22)
    cur = np.zeros_like(cand)
    cur[0, :] = cand[0, :]; cur[-1, :] = cand[-1, :]; cur[:, 0] = cand[:, 0]; cur[:, -1] = cand[:, -1]
    for _ in range(4000):     # flood fill from border
        d = cur.copy()
        d[1:, :] |= cur[:-1, :]; d[:-1, :] |= cur[1:, :]; d[:, 1:] |= cur[:, :-1]; d[:, :-1] |= cur[:, 1:]
        d &= cand
        if (d == cur).all():
            break
        cur = d
    return Image.fromarray((cur * 255).astype(np.uint8)).resize((w, h), Image.BILINEAR)


def process(path, dst, outline=14, thr=232, check=False):
    name = os.path.splitext(os.path.basename(path))[0]
    im = Image.open(path).convert("RGB")
    bg = bg_mask(np.asarray(im), thr)
    bg = bg.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.2))   # 吃掉白邊再羽化
    alpha = Image.fromarray(255 - np.asarray(bg))
    ys, xs = np.where(np.asarray(alpha) > 20)
    pad = outline + 6
    x0, x1 = max(xs.min() - pad, 0), min(xs.max() + pad, im.width)
    y0, y1 = max(ys.min() - pad, 0), min(ys.max() + pad, im.height)
    rgba = im.copy(); rgba.putalpha(alpha)
    rgba = rgba.crop((x0, y0, x1, y1))
    can = Image.new("RGBA", (rgba.width + 2 * pad, rgba.height + 2 * pad), (0, 0, 0, 0))
    can.paste(rgba, (pad, pad))
    can.save(os.path.join(dst, name + ".png"))
    k = outline | 1
    ol = can.getchannel("A").filter(ImageFilter.MaxFilter(min(k, 15)))
    if k > 15:
        ol = ol.filter(ImageFilter.MaxFilter(k - 14 | 1))
    out = Image.new("RGBA", can.size, (8, 8, 14, 0))
    out.putalpha(ol.filter(ImageFilter.GaussianBlur(1)))
    out.alpha_composite(can)
    out.save(os.path.join(dst, name + "_ol.png"))
    if check:
        chk = Image.new("RGBA", can.size, (255, 0, 255, 255)); chk.alpha_composite(can)
        chk.convert("RGB").save(os.path.join(dst, name + "_chk.jpg"), quality=85)
    print(name, can.size)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("dst"); ap.add_argument("imgs", nargs="+")
    ap.add_argument("--thr", type=int, default=232); ap.add_argument("--outline", type=int, default=14)
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    os.makedirs(a.dst, exist_ok=True)
    for p in a.imgs:
        process(p, a.dst, a.outline, a.thr, a.check)
