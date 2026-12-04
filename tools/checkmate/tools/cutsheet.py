"""去背檢查總表：貼在洋紅底上，標檔名。usage: cutsheet.py out.jpg cols cell a.png b.png …"""
import os, sys
from PIL import Image, ImageDraw
out, cols, cell = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
fs = sys.argv[4:]
rows = (len(fs) + cols - 1) // cols
S = Image.new("RGB", (cols * cell, rows * (cell + 18)), (200, 0, 160))
d = ImageDraw.Draw(S)
for i, f in enumerate(fs):
    im = Image.open(f).convert("RGBA"); im.thumbnail((cell - 8, cell - 8))
    x, y = (i % cols) * cell, (i // cols) * (cell + 18)
    S.paste(im, (x + (cell - im.width) // 2, y + 18 + (cell - im.height) // 2), im)
    d.text((x + 4, y + 3), os.path.splitext(os.path.basename(f))[0], fill=(255, 255, 0))
S.save(out, quality=88)
