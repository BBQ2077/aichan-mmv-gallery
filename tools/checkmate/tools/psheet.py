"""直式圖總表：python psheet.py out.jpg cols cellW cellH a.png b.png …"""
import os, sys
from PIL import Image, ImageDraw
out, cols, cw, ch, files = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5:]
rows = (len(files) + cols - 1) // cols
sheet = Image.new("RGB", (cw * cols, (ch + 22) * rows), (40, 40, 40))
d = ImageDraw.Draw(sheet)
for i, f in enumerate(files):
    im = Image.open(f).convert("RGB"); im.thumbnail((cw, ch))
    x, y = (i % cols) * cw, (i // cols) * (ch + 22)
    sheet.paste(im, (x + (cw - im.width) // 2, y + 22))
    d.text((x + 4, y + 4), os.path.splitext(os.path.basename(f))[0], fill=(255, 255, 0))
sheet.save(out, quality=88)
