"""Render 深淵女皇 MV v2.
usage: mv2.py stills t1 t2 ...   -> analysis/stills2/s_<t>.jpg
       mv2.py render [workers]   -> out/abyss_empress_mv_v2.mp4
"""
import os, sys, math, subprocess, time, random
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from engine import W, H, FPS, DUR, ROOT, FxReader, slash_add, vignette, clamp
from engine2 import trans_mask, speed_lines
import tl2 as T


def shot_at(t):
    cur = None
    for t0, t1, sh in T.TL:
        if t0 <= t < t1:
            cur = (t0, t1, sh)
    return cur


def pic_time(t):
    for (a, b, fps) in T.STEP:
        if a <= t < b:
            return a + math.floor((t - a) * fps) / fps
    return t


def render_shot(t):
    s = shot_at(t)
    if s is None:
        return np.zeros((H, W, 3), np.float32)
    t0, t1, sh = s
    return np.asarray(sh.render(t - t0, t1 - t0, (W, H)).convert("RGB"), np.float32)


def render_frame(t, readers):
    tp = pic_time(t)
    a = None
    for (tc, d, kind, ang, col) in T.TR:
        if tc <= t < tc + d:
            A = render_shot(min(tp, tc - 1e-3)) if False else None
            sa = shot_at(tc - 1e-3); sb = shot_at(tc + d + 1e-3)
            def r(s):
                if s is None:
                    return np.zeros((H, W, 3), np.float32)
                return np.asarray(s[2].render(tp - s[0], s[1] - s[0], (W, H)).convert("RGB"), np.float32)
            fa, fb = r(sa), r(sb)
            m, e = trans_mask(kind, (t - tc) / d, ang)
            a = fa * (1 - m[..., None]) + fb * m[..., None]
            a = a + (np.array(col, np.float32) - a) * (e[..., None] * 0.95)
            break
    if a is None:
        a = render_shot(tp)
    img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    for ps in T.PE:
        if ps.t0 - 0.1 <= t <= ps.t1 + 0.7:
            ps.draw(img, t)
    # punch + shake
    sc, dx, dy = 1.0, 0.0, 0.0
    for (tq, amp, d) in T.PU:
        if 0 <= t - tq < d * 5:
            sc += amp * math.exp(-(t - tq) / d)
    for (ts, amp, d) in T.SH:
        u = t - ts
        if 0 <= u < d:
            k = amp * (1 - u / d)
            dx += k * math.sin(u * 97 + ts * 13); dy += k * math.cos(u * 83 + ts * 7)
    if dx or dy:
        sc = max(sc, 1 + 2.2 * max(abs(dx) / W, abs(dy) / H) + 0.004)
    if sc > 1.0005 or dx or dy:
        cw, ch = W / sc, H / sc
        x0 = clamp(W / 2 + dx - cw / 2, 0, W - cw); y0 = clamp(H / 2 + dy - ch / 2, 0, H - ch)
        img = img.resize((W, H), Image.BILINEAR, box=(x0, y0, x0 + cw, y0 + ch))
    for ko in T.KOS:
        img = ko.apply(img, t)
    a = np.asarray(img, np.float32).copy()
    for i, (o0, o1, name, op, src) in enumerate(T.OV):
        if o0 <= t < o1:
            if i not in readers:
                readers[i] = FxReader(name, src + (t - o0))
            fr = readers[i].read()
            if fr is None:
                continue
            fade = clamp((t - o0) / 0.1) * clamp((o1 - t) / 0.15)
            f = np.clip((fr.astype(np.float32) - 14) * (255 / 241), 0, 255) * (op * fade / 255)
            a = 255 - (255 - a) * (1 - f)
        elif i in readers:
            readers.pop(i).close()
    for (t0, t1, cx, cy, op, col) in T.SPD:
        if t0 <= t < t1:
            m = speed_lines(int(t * 15), cx, cy)
            fade = clamp((t1 - t) / 0.1)
            a = a + (np.array(col, np.float32) - a) * (m * op * fade)
    for (ts, ang, d, c, off) in T.SL:
        if 0 <= t - ts < d:
            slash_add(a, (t - ts) / d, ang, c, off)
    for (tr, px, d) in T.RG:
        if 0 <= t - tr < d:
            k = int(px * (1 - (t - tr) / d)) + 1
            a[..., 0] = np.roll(a[..., 0], k, axis=1)
            a[..., 2] = np.roll(a[..., 2], -k, axis=1)
    for (tg, d, n) in T.GLI:
        if 0 <= t - tg < d:
            rr = random.Random(int(t * FPS))
            for _ in range(n):
                y0 = rr.randrange(0, H - 20); hh = rr.randrange(8, 90)
                a[y0:y0 + hh] = np.roll(a[y0:y0 + hh], rr.randrange(-120, 120), axis=1)
    a *= vignette()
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
    for (ti, d) in T.INV:
        if 0 <= t - ti < d:
            a = 255 - a
    img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    for ev in T.TX:
        if ev.t0 <= t < ev.t1:
            ev.draw(img, t)
    f0, f1 = T.FADE
    if t > f0:
        v = 1 - clamp((t - f0) / (f1 - f0))
        img = Image.fromarray((np.asarray(img, np.float32) * v).astype(np.uint8))
    return img


def worker(args):
    ci, f0, f1 = args
    out = os.path.join(ROOT, "render", "chunks2", f"c{ci:03d}.mp4")
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
           "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    readers = {}
    for f in range(f0, f1):
        p.stdin.write(render_frame(f / FPS, readers).tobytes())
    for r in readers.values():
        r.close()
    p.stdin.close(); p.wait()
    return ci


def main():
    mode = sys.argv[1]
    if mode == "stills":
        od = os.path.join(ROOT, "analysis", "stills2"); os.makedirs(od, exist_ok=True)
        for s in sys.argv[2:]:
            t = float(s); readers = {}
            img = render_frame(t, readers)
            for r in readers.values():
                r.close()
            img.save(os.path.join(od, f"s_{t:07.2f}.jpg"), quality=85)
        print("ok", len(sys.argv) - 2)
        return
    nw = int(sys.argv[2]) if len(sys.argv) > 2 else 12
    N = int(math.ceil(DUR * FPS))
    od = os.path.join(ROOT, "render", "chunks2"); os.makedirs(od, exist_ok=True)
    nch = 48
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
    outp = os.path.join(ROOT, "out", "abyss_empress_mv_v2.mp4")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst,
                    "-i", os.path.join(ROOT, "music", "song_404.mp3"), "-map", "0:v", "-map", "1:a",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-ar", "48000", "-shortest",
                    "-movflags", "+faststart", outp], check=True)
    print("done", outp, f"{time.time() - t0:.0f}s")


if __name__ == "__main__":
    main()
