"""深淵女皇 MV renderer engine: shots, panels, sprites, post FX, text."""
import os, json, math, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H, FPS = 1920, 1080, 30
FONT = os.environ.get("NOTO_CJK_FONT", "NotoSansCJKtc-Black.otf")

BJ = json.load(open(os.path.join(ROOT, "analysis", "beats_404.json")))
BT, PH, DUR = BJ["beats"], BJ["downbeat_phase"], BJ["duration"]
BL = (BT[-1] - BT[0]) / (len(BT) - 1)
FXDUR = json.load(open(os.path.join(ROOT, "analysis", "fx_dur.json")))


def B(n, k=0.0):
    x = PH + 4 * n + k
    i = int(math.floor(x)); f = x - i
    def g(j):
        return BT[j] if j < len(BT) else BT[-1] + (j - len(BT) + 1) * BL
    return g(i) + (g(i + 1) - g(i)) * f


def clamp(x, a=0.0, b=1.0):
    return a if x < a else b if x > b else x


EASE = {
    "lin": lambda u: u,
    "out": lambda u: 1 - (1 - u) ** 3,
    "in": lambda u: u ** 3,
    "io": lambda u: 3 * u * u - 2 * u * u * u,
}


def val(v, lt, dur):
    return v(lt, dur) if callable(v) else v


# ---------------- images ----------------
_IM = {}


def IM(name):
    if name not in _IM:
        if name.startswith("cut:"):
            im = Image.open(os.path.join(ROOT, "assets", "cut", name[4:] + ".png")).convert("RGBA")
            if im.height > 1300:
                s = 1300 / im.height
                im = im.resize((int(im.width * s), 1300), Image.LANCZOS)
        else:
            im = Image.open(os.path.join(ROOT, "assets", "gen", name + ".png")).convert("RGB")
        _IM[name] = im
    return _IM[name]


GRADES = {  # mul rgb, saturation, contrast, lift
    "warm": ((1.08, 1.0, 0.86), 1.06, 1.0, (10, 4, 0)),
    "cold": ((0.86, 0.98, 1.14), 0.9, 1.06, (0, 2, 8)),
    "night": ((0.78, 0.88, 1.12), 0.9, 1.1, (0, 0, 6)),
    "desat": ((0.88, 0.96, 1.1), 0.42, 0.95, (4, 6, 12)),
    "red": ((1.18, 0.82, 0.86), 1.1, 1.12, (6, 0, 0)),
    "dusk": ((1.0, 0.9, 1.04), 0.95, 1.05, (0, 0, 4)),
}


def apply_grade(img, grade, bright):
    if grade is None and bright == 1.0:
        return img
    a = np.asarray(img, np.float32)
    if grade:
        mul, sat, con, lift = GRADES[grade]
        g = a.mean(axis=2, keepdims=True)
        a = g + (a - g) * sat
        a = (a - 128) * con + 128
        a = a * np.array(mul, np.float32) + np.array(lift, np.float32)
    if bright != 1.0:
        a = a * bright
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


class Shot:
    grade = None
    bright = None

    def render(self, lt, dur, size):
        img = self.draw(lt, dur, size)
        b = 1.0
        if self.bright is not None:
            if callable(self.bright):
                b = self.bright(lt, dur)
            else:
                v0, v1, r = self.bright
                b = v0 + (v1 - v0) * EASE["out"](clamp(lt / r))
        return apply_grade(img, self.grade, b)


class KB(Shot):
    """Ken Burns: crop window centre c (rel) and zoom z interpolated over the shot."""

    def __init__(self, name, c0=(0.5, 0.5), z0=1.0, c1=None, z1=None, ease="out",
                 grade=None, bright=None, flip=False, blur=0):
        self.name, self.c0, self.z0 = name, c0, z0
        self.c1 = c1 or c0
        self.z1 = z1 if z1 is not None else z0
        self.ease, self.grade, self.bright, self.flip, self.blur = ease, grade, bright, flip, blur

    def draw(self, lt, dur, size):
        im = IM(self.name)
        iw, ih = im.size
        w, h = size
        e = EASE[self.ease](clamp(lt / max(dur, 1e-3)))
        cx = self.c0[0] + (self.c1[0] - self.c0[0]) * e
        cy = self.c0[1] + (self.c1[1] - self.c0[1]) * e
        z = self.z0 + (self.z1 - self.z0) * e
        base = min(iw / w, ih / h)
        cw, ch = w * base / z, h * base / z
        x0 = clamp(cx * iw - cw / 2, 0, iw - cw)
        y0 = clamp(cy * ih - ch / 2, 0, ih - ch)
        out = im.resize((w, h), Image.BILINEAR, box=(x0, y0, x0 + cw, y0 + ch))
        if self.flip:
            out = out.transpose(Image.FLIP_LEFT_RIGHT)
        if self.blur:
            out = out.filter(ImageFilter.GaussianBlur(self.blur))
        return out


_GRAD = {}


class Grad(Shot):
    def __init__(self, top=(10, 14, 40), bot=(0, 0, 0), grade=None, bright=None):
        self.top, self.bot, self.grade, self.bright = top, bot, grade, bright

    def draw(self, lt, dur, size):
        k = (self.top, self.bot, size)
        if k not in _GRAD:
            w, h = size
            t = np.linspace(0, 1, h, dtype=np.float32)[:, None, None]
            a = np.array(self.top, np.float32) * (1 - t) + np.array(self.bot, np.float32) * t
            _GRAD[k] = Image.fromarray(np.broadcast_to(a, (h, w, 3)).astype(np.uint8))
        return _GRAD[k].copy()


def wave_sprite(sp, t):
    a = np.asarray(sp)
    h, w = a.shape[:2]
    y = np.arange(h, dtype=np.float32)
    x = np.arange(w, dtype=np.float32)
    ph = 2 * math.pi * (x[None, :] / w * 1.3) - t * 5.0
    amp = 0.035 * h * (x[None, :] / w) ** 0.8
    dy = amp * np.sin(ph)
    ys = np.clip((y[:, None] - dy).astype(np.int32), 0, h - 1)
    xs = np.broadcast_to(np.arange(w)[None, :], (h, w))
    out = a[ys, xs].astype(np.float32)
    shade = 1 + 0.18 * np.cos(ph) * (x[None, :] / w) ** 0.6
    out[..., :3] *= shade[..., None]
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGBA")


def paste_sprite(canvas, sp, pos, anchor, hpx, angle=0.0, alpha=1.0):
    if hpx < 2:
        return
    sc = hpx / sp.height
    spr = sp.resize((max(1, int(sp.width * sc)), max(1, int(hpx))), Image.BILINEAR)
    if alpha < 1.0:
        a = spr.getchannel("A").point(lambda v: int(v * alpha))
        spr.putalpha(a)
    ax, ay = anchor[0] * spr.width, anchor[1] * spr.height
    if abs(angle) > 0.05:
        R = int(math.hypot(max(ax, spr.width - ax), max(ay, spr.height - ay))) + 2
        can = Image.new("RGBA", (2 * R, 2 * R), (0, 0, 0, 0))
        can.paste(spr, (int(R - ax), int(R - ay)))
        spr = can.rotate(angle, Image.BICUBIC)
        ax = ay = R
    canvas.paste(spr, (int(pos[0] - ax), int(pos[1] - ay)), spr)


class Item:
    def __init__(self, name, pos=(0.5, 0.5), h=0.8, rot=0.0, anchor=(0.5, 0.5), wave=False, alpha=1.0):
        self.name, self.pos, self.h, self.rot, self.anchor, self.wave, self.alpha = name, pos, h, rot, anchor, wave, alpha


class Spr(Shot):
    def __init__(self, bg, items, grade=None, bright=None):
        self.bg, self.items, self.grade, self.bright = bg, items, grade, bright

    def draw(self, lt, dur, size):
        img = self.bg.render(lt, dur, size).convert("RGB")
        w, h = size
        for it in self.items:
            sp = IM("cut:" + it.name)
            hp = val(it.h, lt, dur) * h
            if it.wave:
                s = min(1.0, hp / sp.height * 1.0)
                small = sp.resize((int(sp.width * s), int(sp.height * s)), Image.BILINEAR)
                sp = wave_sprite(small, lt)
            p = val(it.pos, lt, dur)
            paste_sprite(img, sp, (p[0] * w, p[1] * h), it.anchor, hp, val(it.rot, lt, dur), val(it.alpha, lt, dur))
        return img


LAYOUTS = {
    "2d": ([[(0, 0), (0.56, 0), (0.44, 1), (0, 1)], [(0.56, 0), (1, 0), (1, 1), (0.44, 1)]],
           [((0.56, 0), (0.44, 1))]),
    "3c": ([[(0, 0), (0.40, 0), (0.30, 1), (0, 1)],
            [(0.40, 0), (1, 0), (1, 0.38), (0.345, 0.55)],
            [(0.345, 0.55), (1, 0.38), (1, 1), (0.30, 1)]],
           [((0.40, 0), (0.30, 1)), ((0.345, 0.55), (1, 0.38))]),
    "dn": ([[(0, 0), (1, 0), (1, 0.30), (0, 0.72)], [(0, 0.72), (1, 0.30), (1, 1), (0, 1)]],
           [((0, 0.72), (1, 0.30))]),
}
_MASK = {}


class Panels(Shot):
    def __init__(self, layout, entries, full=False, grade=None):
        self.layout, self.entries, self.full, self.grade = layout, entries, full, grade

    def draw(self, lt, dur, size):
        w, h = size
        polys, lines = LAYOUTS[self.layout]
        can = Image.new("RGB", size, (4, 4, 10))
        for i, (poly, (shot, ta)) in enumerate(zip(polys, self.entries)):
            if lt < ta:
                continue
            pts = [(x * w, y * h) for x, y in poly]
            if self.full:
                bx = (0, 0, w, h)
            else:
                xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
                bx = (int(min(xs)), int(min(ys)), int(math.ceil(max(xs))), int(math.ceil(max(ys))))
            bw, bh = bx[2] - bx[0], bx[3] - bx[1]
            sub = shot.render(lt - ta, dur - ta, (bw, bh)).convert("RGB")
            fa = 1 - (lt - ta) / 0.18
            if fa > 0:
                sub = Image.blend(sub, Image.new("RGB", sub.size, (255, 255, 255)), 0.85 * fa)
            key = (self.layout, i, size)
            if key not in _MASK:
                m = Image.new("L", size, 0)
                ImageDraw.Draw(m).polygon(pts, fill=255)
                _MASK[key] = m
            full = Image.new("RGB", size)
            full.paste(sub, bx[:2])
            can.paste(full, (0, 0), _MASK[key])
        d = ImageDraw.Draw(can)
        for (a, b) in lines:
            p1 = (a[0] * w, a[1] * h); p2 = (b[0] * w, b[1] * h)
            dx, dy = p2[0] - p1[0], p2[1] - p1[1]
            q1 = (p1[0] - dx * 0.2, p1[1] - dy * 0.2); q2 = (p2[0] + dx * 0.2, p2[1] + dy * 0.2)
            d.line([q1, q2], fill=(0, 0, 0), width=max(4, int(22 * h / H)))
            d.line([q1, q2], fill=(255, 255, 255), width=max(2, int(8 * h / H)))
        return can


class Steps(Shot):
    """Sub-cuts inside one shot: list of (local_start, shot)."""

    def __init__(self, parts):
        self.parts = parts

    def draw(self, lt, dur, size):
        cur, st, en = self.parts[0][1], 0, dur
        for i, (s, sh) in enumerate(self.parts):
            if lt >= s:
                cur, st = sh, s
                en = self.parts[i + 1][0] if i + 1 < len(self.parts) else dur
        return cur.render(lt - st, en - st, size)


# ---------------- petals ----------------
_PET = None


def petal_sprites():
    global _PET
    if _PET is None:
        d = os.path.join(ROOT, "assets", "cut", "petals")
        _PET = []
        for f in sorted(os.listdir(d)):
            im = Image.open(os.path.join(d, f)).convert("RGBA")
            s = 160 / max(im.size)
            _PET.append(im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.LANCZOS))
    return _PET


class PetalSys:
    def __init__(self, t0, t1, rate=8, seed=1, tint=None):
        rng = np.random.default_rng(seed)
        n = int((t1 - t0 + 3) * rate)
        self.t0, self.t1 = t0, t1
        self.p = []
        for _ in range(n):
            self.p.append(dict(sp=rng.uniform(t0 - 3, t1 - 0.5), x=rng.uniform(-0.05, 1.05) * W,
                               vy=rng.uniform(260, 520), amp=rng.uniform(20, 90), fr=rng.uniform(0.4, 1.2),
                               ph=rng.uniform(0, 6.28), rs=rng.uniform(-200, 200), k=int(rng.integers(0, 1000)),
                               sz=rng.uniform(55, 130)))
        self.tint = tint

    def draw(self, img, t):
        sps = petal_sprites()
        fade = clamp((self.t1 + 0.6 - t) / 0.6)
        for p in self.p:
            age = t - p["sp"]
            if age < 0:
                continue
            y = -120 + p["vy"] * age
            if y > H + 120:
                continue
            x = p["x"] + p["amp"] * math.sin(p["fr"] * age * 6.28 + p["ph"])
            sp = sps[p["k"] % len(sps)]
            paste_sprite(img, sp, (x, y), (0.5, 0.5), p["sz"], p["rs"] * age, 0.95 * fade)


# ---------------- fx video reader ----------------
class FxReader:
    def __init__(self, name, offset):
        path = os.path.join(ROOT, "assets", "fx", name + ".mp4")
        off = offset % max(FXDUR[name] - 0.2, 0.5)
        cmd = ["ffmpeg", "-v", "error", "-stream_loop", "-1", "-ss", f"{off:.3f}", "-i", path,
               "-vf", f"fps={FPS},scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},format=rgb24",
               "-f", "rawvideo", "-"]
        self.p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, bufsize=W * H * 3 * 2)

    def read(self):
        b = self.p.stdout.read(W * H * 3)
        if len(b) < W * H * 3:
            return None
        return np.frombuffer(b, np.uint8).reshape(H, W, 3)

    def close(self):
        try:
            self.p.kill(); self.p.wait(2)
        except Exception:
            pass


# ---------------- text ----------------
STY = {
    "stamp": dict(grad=((255, 244, 190), (222, 150, 40)), sw=10, sf=(0, 0, 0), glow=(40, 110, 255), gr=20),
    "white": dict(fill=(255, 255, 255), sw=10, sf=(0, 0, 0), glow=(60, 150, 255), gr=18),
    "red": dict(grad=((255, 120, 120), (200, 10, 30)), sw=10, sf=(0, 0, 0), glow=(120, 0, 10), gr=18),
    "pink": dict(fill=(255, 205, 225), sw=10, sf=(70, 20, 60), glow=(255, 120, 190), gr=16),
    "sub": dict(fill=(255, 255, 255), sw=6, sf=(0, 0, 0), glow=None, gr=0),
    "title": dict(grad=((255, 248, 210), (210, 140, 30)), sw=12, sf=(0, 0, 0), glow=(30, 100, 255), gr=30),
    "small": dict(fill=(190, 220, 255), sw=5, sf=(0, 0, 0), glow=(30, 100, 255), gr=10),
}
_FONT = {}
_TXT = {}


def font(sz):
    if sz not in _FONT:
        _FONT[sz] = ImageFont.truetype(FONT, sz)
    return _FONT[sz]


def text_img(text, style, size):
    k = (text, style, size)
    if k in _TXT:
        return _TXT[k]
    st = STY[style]
    f = font(size)
    sw = st["sw"]
    bb = ImageDraw.Draw(Image.new("L", (1, 1))).textbbox((0, 0), text, font=f, stroke_width=sw)
    m = st["gr"] * 2 + 12
    w, h = bb[2] - bb[0] + 2 * m, bb[3] - bb[1] + 2 * m
    org = (m - bb[0], m - bb[1])
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    if st["glow"]:
        mk = Image.new("L", (w, h), 0)
        ImageDraw.Draw(mk).text(org, text, font=f, fill=255, stroke_width=sw + 6, stroke_fill=255)
        mk = mk.filter(ImageFilter.GaussianBlur(st["gr"])).point(lambda v: min(255, int(v * 1.5)))
        gl = Image.new("RGBA", (w, h), st["glow"] + (0,))
        gl.putalpha(mk)
        im.alpha_composite(gl)
    d = ImageDraw.Draw(im)
    d.text(org, text, font=f, fill=st["sf"] + (255,), stroke_width=sw, stroke_fill=st["sf"] + (255,))
    fm = Image.new("L", (w, h), 0)
    ImageDraw.Draw(fm).text(org, text, font=f, fill=255)
    if "grad" in st:
        c0, c1 = st["grad"]
        t = np.linspace(0, 1, h, dtype=np.float32)[:, None, None]
        y0, y1 = bb[1] + org[1], bb[3] + org[1] - sw
        t = np.clip((np.arange(h, dtype=np.float32)[:, None, None] - y0) / max(1, y1 - y0), 0, 1)
        g = np.array(c0, np.float32) * (1 - t) + np.array(c1, np.float32) * t
        fill = Image.fromarray(np.broadcast_to(g, (h, w, 3)).astype(np.uint8))
    else:
        fill = Image.new("RGB", (w, h), st["fill"])
    fl = fill.convert("RGBA"); fl.putalpha(fm)
    im.alpha_composite(fl)
    _TXT[k] = im
    return im


def draw_text(img, ev, t):
    t0, t1, text, style, pos, size = ev
    lt, dur = t - t0, t1 - t0
    ti = text_img(text, style, size)
    a, s, dy = 1.0, 1.0, 0.0
    if style == "sub" or style == "small":
        a = clamp(lt / 0.12) * clamp((dur - lt) / 0.12)
        dy = 14 * (1 - EASE["out"](clamp(lt / 0.2)))
    elif style == "title":
        a = clamp(lt / 0.35) * clamp((dur - lt) / 0.3)
        s = 1.25 - 0.25 * EASE["out"](clamp(lt / 0.7))
    else:
        a = clamp(lt / 0.05) * clamp((dur - lt) / 0.08)
        s = 1 + 0.9 * max(0.0, 1 - lt / 0.13) ** 2
    if a <= 0:
        return
    im = ti
    if abs(s - 1) > 1e-3:
        im = ti.resize((int(ti.width * s), int(ti.height * s)), Image.BILINEAR)
    if a < 1:
        im = im.copy(); im.putalpha(im.getchannel("A").point(lambda v: int(v * a)))
    x = pos[0] * W - im.width / 2
    y = pos[1] * H - im.height / 2 + dy
    img.paste(im, (int(x), int(y)), im)


# ---------------- slash ----------------
def slash_add(arr, u, ang, color, off):
    hw, hh = W // 2, H // 2
    L = Image.new("L", (hw, hh), 0)
    d = ImageDraw.Draw(L)
    r = math.radians(ang)
    dx, dy = math.cos(r), math.sin(r)
    cx, cy = hw / 2 - dy * off * hh, hh / 2 + dx * off * hh
    span = math.hypot(hw, hh) * 0.62
    head = -1 + 2.3 * clamp(u / 0.45)
    tail = max(-1.2, head - 1.1)
    fade = 1.0 if u < 0.45 else max(0.0, 1 - (u - 0.45) / 0.55)
    p1 = (cx + dx * span * tail, cy + dy * span * tail)
    p2 = (cx + dx * span * head, cy + dy * span * head)
    d.line([p1, p2], fill=255, width=5)
    glow = np.asarray(L.filter(ImageFilter.GaussianBlur(12)), np.float32)
    core = np.asarray(L.filter(ImageFilter.GaussianBlur(1.2)), np.float32)
    g = np.clip(glow * 4.0, 0, 255)
    gi = np.asarray(Image.fromarray(g.astype(np.uint8)).resize((W, H), Image.BILINEAR), np.float32) / 255
    ci = np.asarray(Image.fromarray(core.astype(np.uint8)).resize((W, H), Image.BILINEAR), np.float32) / 255
    col = np.array(color, np.float32)
    arr += (gi[..., None] * col * 0.9 + ci[..., None] * 255) * fade


_VIG = None


def vignette():
    global _VIG
    if _VIG is None:
        y, x = np.mgrid[0:H, 0:W].astype(np.float32)
        r = np.sqrt(((x - W / 2) / (W / 2)) ** 2 + ((y - H / 2) / (H / 2)) ** 2) / math.sqrt(2)
        _VIG = (1 - 0.45 * np.clip(r - 0.35, 0, 1) ** 1.5 / 0.65 ** 1.5)[..., None].astype(np.float32)
    return _VIG
