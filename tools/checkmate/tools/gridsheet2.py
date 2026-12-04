"""去背圖加 10% 格線（標 u,v）方便量手、刀、道具座標。usage: gridsheet2.py out.jpg cols cellH a.png …"""
import os, sys
from PIL import Image, ImageDraw
out, cols, ch = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
ims = []
for f in sys.argv[4:]:
    im = Image.open(f).convert("RGBA"); s = ch / im.height
    ims.append((os.path.splitext(os.path.basename(f))[0], im.resize((round(im.width * s), ch))))
cw = max(i.width for _, i in ims) + 10
rows = (len(ims) + cols - 1) // cols
S = Image.new("RGB", (cols * cw, rows * (ch + 22)), (60, 60, 70)); d = ImageDraw.Draw(S)
for k, (n, im) in enumerate(ims):
    x, y = (k % cols) * cw, (k // cols) * (ch + 22) + 20
    S.paste(im, (x, y), im)
    for i in range(1, 10):
        c = (255, 60, 60) if i == 5 else (255, 255, 0)
        d.line([(x + im.width * i / 10, y), (x + im.width * i / 10, y + ch)], fill=c, width=1)
        d.line([(x, y + ch * i / 10), (x + im.width, y + ch * i / 10)], fill=c, width=1)
    d.text((x + 3, y - 17), n, fill=(255, 255, 255))
S.save(out, quality=90)
