"""在每張圖上畫 10% 格線（第 5 條黃色）並 2 欄拼成總表，用來讀焦點相對座標（臉、眼、手、刀…）。
KB(name, c=(x,y), z) 的 c 就是這裡讀到的 (x/10, y/10)。

usage: python gridsheet.py out.jpg img1.png img2.png ...（一次 6～8 張，太多看不清）
"""
import sys, os
from PIL import Image, ImageDraw, ImageFont

out, fs = sys.argv[1], sys.argv[2:]
tw, th, cols = 900, 506, 2
rows = (len(fs) + cols - 1) // cols
S = Image.new("RGB", (tw * cols, (th + 30) * rows), (30, 30, 30))
d = ImageDraw.Draw(S)
try:
    f = ImageFont.truetype("C:/Windows/Fonts/arial.ttf", 20)
except OSError:
    f = ImageFont.load_default()
for i, p in enumerate(fs):
    im = Image.open(p).convert("RGB").resize((tw, th))
    g = ImageDraw.Draw(im)
    for k in range(1, 10):
        c = (255, 255, 0) if k == 5 else (255, 80, 80)
        g.line([(tw * k / 10, 0), (tw * k / 10, th)], fill=c, width=1)
        g.line([(0, th * k / 10), (tw, th * k / 10)], fill=c, width=1)
        g.text((tw * k / 10 + 2, 2), str(k), fill=(255, 255, 0), font=f)
        g.text((2, th * k / 10 + 2), str(k), fill=(255, 255, 0), font=f)
    x, y = (i % cols) * tw, (i // cols) * (th + 30)
    S.paste(im, (x, y + 30))
    d.text((x + 5, y + 5), os.path.basename(p), fill=(255, 255, 255), font=f)
S.save(out, quality=88)
print(out)
