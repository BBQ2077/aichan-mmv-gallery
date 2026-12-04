import sys, os
from PIL import Image, ImageDraw
# usage: sheet.py out.jpg img1 img2 ...
out, files = sys.argv[1], sys.argv[2:]
W, H = 640, 400
cols = 3
rows = (len(files) + cols - 1) // cols
sheet = Image.new("RGB", (W * cols, (H + 24) * rows), (40, 40, 40))
d = ImageDraw.Draw(sheet)
for i, f in enumerate(files):
    im = Image.open(f).convert("RGB")
    im.thumbnail((W, H))
    x, y = (i % cols) * W, (i // cols) * (H + 24)
    sheet.paste(im, (x + (W - im.width) // 2, y + 24))
    d.text((x + 6, y + 4), os.path.basename(f) + f" {Image.open(f).size}", fill=(255, 255, 0))
sheet.save(out, quality=88)
