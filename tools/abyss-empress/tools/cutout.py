"""White-background cutout: remove near-white region connected to the border.
Outputs RGBA cropped to bbox into assets/cut/<name>.png and <name>_ol.png (black outline)."""
import sys, os
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets", "gen")
DST = os.path.join(ROOT, "assets", "cut")
os.makedirs(DST, exist_ok=True)


def bg_mask(rgb, thr=232, work=1024):
    h, w = rgb.shape[:2]
    s = work / max(h, w)
    small = np.asarray(Image.fromarray(rgb).resize((int(w * s), int(h * s)), Image.BILINEAR)).astype(np.int16)
    mn = small.min(axis=2)
    mx = small.max(axis=2)
    cand = (mn > thr) & ((mx - mn) < 22)
    seed = np.zeros_like(cand)
    seed[0, :] = cand[0, :]; seed[-1, :] = cand[-1, :]
    seed[:, 0] = cand[:, 0]; seed[:, -1] = cand[:, -1]
    cur = seed
    for _ in range(4000):
        d = cur.copy()
        d[1:, :] |= cur[:-1, :]; d[:-1, :] |= cur[1:, :]
        d[:, 1:] |= cur[:, :-1]; d[:, :-1] |= cur[:, 1:]
        d &= cand
        if (d == cur).all():
            break
        cur = d
    m = Image.fromarray((cur * 255).astype(np.uint8)).resize((w, h), Image.BILINEAR)
    return m


def process(name, outline=14, thr=232):
    im = Image.open(os.path.join(SRC, name + ".png")).convert("RGB")
    rgb = np.asarray(im)
    bg = bg_mask(rgb, thr)
    # grow background by 2px to eat white fringe, then feather
    bg = bg.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.2))
    alpha = Image.fromarray(255 - np.asarray(bg))
    a = np.asarray(alpha)
    ys, xs = np.where(a > 20)
    pad = outline + 6
    x0, x1 = max(xs.min() - pad, 0), min(xs.max() + pad, im.width)
    y0, y1 = max(ys.min() - pad, 0), min(ys.max() + pad, im.height)
    rgba = im.copy(); rgba.putalpha(alpha)
    rgba = rgba.crop((x0, y0, x1, y1))
    # pad canvas so outline never clips
    can = Image.new("RGBA", (rgba.width + 2 * pad, rgba.height + 2 * pad), (0, 0, 0, 0))
    can.paste(rgba, (pad, pad))
    can.save(os.path.join(DST, name + ".png"))
    al = can.getchannel("A")
    k = outline | 1
    ol = al.filter(ImageFilter.MaxFilter(k if k <= 15 else 15))
    if k > 15:
        ol = ol.filter(ImageFilter.MaxFilter(k - 14 | 1))
    ol = ol.filter(ImageFilter.GaussianBlur(1))
    out = Image.new("RGBA", can.size, (8, 8, 14, 0))
    out.putalpha(ol)
    out.alpha_composite(can)
    out.save(os.path.join(DST, name + "_ol.png"))
    print(name, can.size)


if __name__ == "__main__":
    names = sys.argv[1:] or ["maid_chibi", "empress_chibi", "b03_selfcrown", "f01_morning",
                             "obj_clock", "obj_crown", "obj_rose_bullet", "obj_flag"]
    for n in names:
        process(n)
