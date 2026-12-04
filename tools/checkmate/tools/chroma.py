"""綠幕去背＋白邊貼紙。
usage: python chroma.py <out_dir> a.png b.png …        每張 → <out_dir>/<name>.png（裁到內容，最長邊 1600）
       python chroma.py --split <out_dir> props.png n1,n2,…   多物件：依連通區塊拆（上→下、左→右）
輸出 <out_dir>/meta.json：{name: {w,h}}（累加）
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter

EDGE = 5      # 白邊寬（px，以輸出尺寸計）
MAXS = 1600


def key(im):
    a = np.asarray(im.convert("RGB")).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    d = g - np.maximum(r, b)
    alpha = np.clip((95 - d) / 60.0, 0, 1)
    # 去綠溢色
    m = np.maximum(r, b)
    g2 = np.where(g > m, m + (g - m) * 0.15, g)
    rgb = np.stack([r, g2, b], -1).clip(0, 255).astype(np.uint8)
    out = Image.fromarray(np.dstack([rgb, (alpha * 255).astype(np.uint8)]), "RGBA")
    al = out.getchannel("A").filter(ImageFilter.MinFilter(3))   # 吃掉 1px 綠邊
    out.putalpha(al)
    return out


def sticker(img):
    bb = img.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()
    img = img.crop(bb)
    s = min(1.0, MAXS / max(img.size))
    if s < 1:
        img = img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)
    p = EDGE + 4
    big = Image.new("RGBA", (img.width + 2 * p, img.height + 2 * p), (0, 0, 0, 0))
    big.paste(img, (p, p))
    a = big.getchannel("A").point(lambda v: 255 if v > 90 else 0)
    ring = a.filter(ImageFilter.MaxFilter(2 * EDGE + 1)).filter(ImageFilter.GaussianBlur(1.2))
    white = Image.new("RGBA", big.size, (250, 246, 236, 255)); white.putalpha(ring)
    return Image.alpha_composite(white, big)


def save(out_dir, name, im):
    im.save(os.path.join(out_dir, name + ".png"), optimize=False, compress_level=3)
    mp = os.path.join(out_dir, "meta.json")
    meta = json.load(open(mp)) if os.path.exists(mp) else {}
    meta[name] = {"w": im.width, "h": im.height}
    json.dump(meta, open(mp, "w"), indent=0, sort_keys=True)
    print(name, im.size)


if __name__ == "__main__":
    args = sys.argv[1:]
    if args[0] == "--split":
        out_dir, src, names = args[1], args[2], args[3].split(",")
        os.makedirs(out_dir, exist_ok=True)
        k = key(Image.open(src))
        A = np.asarray(k.getchannel("A")) > 128
        # 粗略連通：降 8 倍取區塊
        small = Image.fromarray(A.astype(np.uint8) * 255).resize((A.shape[1] // 8, A.shape[0] // 8)).filter(ImageFilter.MaxFilter(5))
        S = np.asarray(small) > 0
        lab = np.zeros(S.shape, np.int32); n = 0; boxes = []
        for y in range(S.shape[0]):
            for x in range(S.shape[1]):
                if S[y, x] and not lab[y, x]:
                    n += 1; st = [(y, x)]; lab[y, x] = n; ys = []; xs = []
                    while st:
                        cy, cx = st.pop(); ys.append(cy); xs.append(cx)
                        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                            ny, nx = cy + dy, cx + dx
                            if 0 <= ny < S.shape[0] and 0 <= nx < S.shape[1] and S[ny, nx] and not lab[ny, nx]:
                                lab[ny, nx] = n; st.append((ny, nx))
                    if len(ys) > 60:
                        boxes.append((min(ys) * 8, min(xs) * 8, max(ys) * 8 + 8, max(xs) * 8 + 8, n))
        boxes.sort(key=lambda b: (b[0] // 300, b[1]))
        for (y0, x0, y1, x1, n), nm in zip(boxes, names):
            m = Image.fromarray(((lab == n).astype(np.uint8) * 255)).resize(k.size, Image.NEAREST)
            part = k.copy(); part.putalpha(Image.fromarray(np.minimum(np.asarray(k.getchannel("A")), np.asarray(m))))
            save(out_dir, nm, sticker(part.crop((x0, y0, x1, y1))))
        print("found", len(boxes), "parts")
    else:
        out_dir = args[0]; os.makedirs(out_dir, exist_ok=True)
        for f in args[1:]:
            save(out_dir, os.path.splitext(os.path.basename(f))[0], sticker(key(Image.open(f))))
