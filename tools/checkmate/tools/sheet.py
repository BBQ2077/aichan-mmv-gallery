"""縮圖總表（3 欄，標檔名與原尺寸）：抽幀 QA、素材總覽用。
Git Bash 的 ffmpeg 不能用 drawtext（segfault）也不能 -pattern_type glob，所以用這支拼。

usage: python sheet.py out.jpg a.jpg b.jpg ...（一張 12 格左右最好讀）
"""
import sys, os
from PIL import Image, ImageDraw

out, files = sys.argv[1], sys.argv[2:]
W, H, cols = 640, 400, 3
rows = (len(files) + cols - 1) // cols
sheet = Image.new("RGB", (W * cols, (H + 24) * rows), (40, 40, 40))
d = ImageDraw.Draw(sheet)
for i, f in enumerate(files):
    src = Image.open(f)
    im = src.convert("RGB"); im.thumbnail((W, H))
    x, y = (i % cols) * W, (i // cols) * (H + 24)
    sheet.paste(im, (x + (W - im.width) // 2, y + 24))
    d.text((x + 6, y + 4), os.path.basename(f) + f" {src.size}", fill=(255, 255, 0))
sheet.save(out, quality=88)
print(out)
