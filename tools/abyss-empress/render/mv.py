"""Render 深淵女皇 MV.
usage: mv.py stills t1 t2 ...      -> analysis/stills/s_<t>.jpg
       mv.py render [workers]      -> out/abyss_empress_mv.mp4
"""
import os, sys, math, subprocess, time
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from engine import W, H, FPS, DUR, ROOT, FxReader, draw_text, slash_add, vignette, clamp
import timeline as T


def shot_at(t):
    cur = None
    for t0, t1, sh in T.TL:
        if t0 <= t < t1:
            cur = (t0, t1, sh)
    return cur


def render_frame(t, readers):
    s = shot_at(t)
    if s is None:
        img = Image.new("RGB", (W, H))
    else:
        t0, t1, sh = s
        img = sh.render(t - t0, t1 - t0, (W, H)).convert("RGB")
    for ps in T.PE:
        if ps.t0 - 0.1 <= t <= ps.t1 + 0.7:
            ps.draw(img, t)
    # punch + shake
    sc, dx, dy = 1.0, 0.0, 0.0
    for (tp, a, d) in T.PU:
        if 0 <= t - tp < d * 5:
            sc += a * math.exp(-(t - tp) / d)
    for (ts, a, d) in T.SH:
        u = t - ts
        if 0 <= u < d:
            k = a * (1 - u / d)
            dx += k * math.sin(u * 97 + ts * 13); dy += k * math.cos(u * 83 + ts * 7)
    if dx or dy:
        sc = max(sc, 1 + 2.2 * max(abs(dx) / W, abs(dy) / H) + 0.004)
    if sc > 1.0005 or dx or dy:
        cw, ch = W / sc, H / sc
        x0 = clamp(W / 2 + dx - cw / 2, 0, W - cw); y0 = clamp(H / 2 + dy - ch / 2, 0, H - ch)
        img = img.resize((W, H), Image.BILINEAR, box=(x0, y0, x0 + cw, y0 + ch))
    a = np.asarray(img, np.float32)
    # overlays (screen)
    for i, (o0, o1, name, op, src) in enumerate(T.OV):
        if o0 <= t < o1:
            if i not in readers:
                readers[i] = FxReader(name, src + (t - o0))
            fr = readers[i].read()
            if fr is None:
                continue
            fade = clamp((t - o0) / 0.12) * clamp((o1 - t) / 0.15)
            f = np.clip((fr.astype(np.float32) - 14) * (255 / 241), 0, 255) * (op * fade / 255)
            a = 255 - (255 - a) * (1 - f)
        elif i in readers:
            readers.pop(i).close()
    for (ts, ang, d, c, off) in T.SL:
        if 0 <= t - ts < d:
            slash_add(a, (t - ts) / d, ang, c, off)
    for (tr, px, d) in T.RG:
        if 0 <= t - tr < d:
            k = int(px * (1 - (t - tr) / d)) + 1
            a[..., 0] = np.roll(a[..., 0], k, axis=1)
            a[..., 2] = np.roll(a[..., 2], -k, axis=1)
    a *= vignette()
    for (d0, d1, v0, v1) in T.DK:
        if d0 <= t < d1 and d1 < T.DUR - 0.01:
            a *= v0 + (v1 - v0) * clamp((t - d0) / max(d1 - d0, 1e-3))
    fl_v, fl_c = 0.0, None
    for (tf, s, d, c, rise) in T.FL:
        u = t - tf
        v = 0.0
        if u >= 0:
            v = s * math.exp(-u / d) if u < d * 6 else 0.0
        elif rise > 0 and u > -rise:
            v = s * (1 + u / rise) ** 2
        if v > fl_v:
            fl_v, fl_c = v, c
    if fl_v > 0.003:
        a = a + (np.array(fl_c, np.float32) - a) * min(1.0, fl_v)
    img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    for ev in T.TX:
        if ev[0] <= t < ev[1]:
            draw_text(img, ev, t)
    # dark events also apply to text at the very end
    for (d0, d1, v0, v1) in T.DK:
        if d1 >= T.DUR - 0.01 and t > d0:
            v = v0 + (v1 - v0) * clamp((t - d0) / (d1 - d0))
            img = Image.fromarray((np.asarray(img, np.float32) * v).astype(np.uint8))
    return img


def worker(args):
    ci, f0, f1 = args
    out = os.path.join(ROOT, "render", "chunks", f"c{ci:03d}.mp4")
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
           "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    readers = {}
    for f in range(f0, f1):
        img = render_frame(f / FPS, readers)
        p.stdin.write(img.tobytes())
    for r in readers.values():
        r.close()
    p.stdin.close(); p.wait()
    return ci


def main():
    mode = sys.argv[1]
    if mode == "stills":
        od = os.path.join(ROOT, "analysis", "stills"); os.makedirs(od, exist_ok=True)
        for s in sys.argv[2:]:
            t = float(s)
            readers = {}
            # warm overlays so the frame is right
            img = render_frame(t, readers)
            for r in readers.values():
                r.close()
            img.save(os.path.join(od, f"s_{t:07.2f}.jpg"), quality=85)
            print("still", t)
        return
    nw = int(sys.argv[2]) if len(sys.argv) > 2 else 12
    N = int(math.ceil(DUR * FPS))
    od = os.path.join(ROOT, "render", "chunks"); os.makedirs(od, exist_ok=True)
    nch = 36
    edges = [round(N * i / nch) for i in range(nch + 1)]
    jobs = [(i, edges[i], edges[i + 1]) for i in range(nch)]
    from multiprocessing import Pool
    t0 = time.time()
    with Pool(nw) as pool:
        for ci in pool.imap_unordered(worker, jobs):
            print(f"chunk {ci} done {time.time() - t0:.0f}s", flush=True)
    lst = os.path.join(od, "list.txt")
    with open(lst, "w") as f:
        for i in range(nch):
            f.write(f"file 'c{i:03d}.mp4'\n")
    os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
    outp = os.path.join(ROOT, "out", "abyss_empress_mv.mp4")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst,
                    "-i", os.path.join(ROOT, "music", "song_404.mp3"), "-map", "0:v", "-map", "1:a",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-ar", "48000", "-shortest",
                    "-movflags", "+faststart", outp], check=True)
    print("done", outp, f"{time.time() - t0:.0f}s")


if __name__ == "__main__":
    main()
