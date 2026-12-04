"""量綠底姿勢原圖的人物 bbox（原圖像素），寫進 assets/web/actor/meta.json 的 sh（高）、sw（寬）、hw（頭寬：頭頂往下 18% 身高處那一列的寬）。
用法：srch.py pose1.png pose2.png …"""
import sys, json, os
import numpy as np
from PIL import Image
sys.stdout.reconfigure(encoding="utf-8")
mp = "assets/web/actor/meta.json"
meta = json.load(open(mp))
for f in sys.argv[1:]:
    a = np.asarray(Image.open(f).convert("RGB")).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    fg = ~((g > 120) & (g - np.maximum(r, b) > 60))
    ys, xs = np.where(fg)
    y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    n = os.path.splitext(os.path.basename(f))[0]
    if n not in meta: continue
    meta[n].update(sh=int(y1 - y0), sw=int(x1 - x0))
    print(n, y1 - y0, x1 - x0)
json.dump(meta, open(mp, "w"), indent=0, sort_keys=True)
