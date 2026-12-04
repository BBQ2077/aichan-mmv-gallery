"""深淵女皇 MV v2 engine: extends engine.py with duotone, transitions, speed lines,
slice glitch, frame stepping and brush-font text effects."""
import os, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import engine as E
from engine import (W, H, FPS, DUR, ROOT, B, clamp, EASE, KB, Grad, Spr, Item, Steps, PetalSys,
                    FxReader, slash_add, vignette, paste_sprite, apply_grade, Shot)

GEN2 = os.path.join(ROOT, "assets", "gen2")
GEN = os.path.join(ROOT, "assets", "gen")
_IM = {}


def IM(name):
    if name not in _IM:
        if name.startswith("cut:"):
            im = Image.open(os.path.join(ROOT, "assets", "cut", name[4:] + ".png")).convert("RGBA")
            if im.height > 1400:
                s = 1400 / im.height
                im = im.resize((int(im.width * s), 1400), Image.LANCZOS)
        else:
            p = os.path.join(GEN2, name + ".png")
            if not os.path.exists(p):
                p = os.path.join(GEN, name + ".png")
            im = Image.open(p).convert("RGB")
        _IM[name] = im
    return _IM[name]


E.IM = IM  # KB / Spr in engine use this

FONTS = {
    "brush": os.path.join(ROOT, "assets", "fonts", "Bakudai-Bold.ttf"),
    "masa": os.path.join(ROOT, "assets", "fonts", "Masa-Bold.ttf"),
    "marker": os.path.join(ROOT, "assets", "fonts", "SweiMarkerSansCJKtc-Black.ttf"),
    "noto": E.FONT,
    "genwan": os.path.join(ROOT, "assets", "fonts", "genwan", "GenWanMin2TW-SB.otf"),
    "qiji": os.path.join(ROOT, "assets", "fonts", "qiji-combo.ttf"),
}
SWK = {"genwan": 0.62, "marker": 0.8}  # stroke scale per font

# ---------------------------------------------------------------- shots


class Card(Shot):
    def __init__(self, color):
        self.color = color

    def draw(self, lt, dur, size):
        return Image.new("RGB", size, self.color)


class Post(Shot):
    """Wrap a shot: duotone (dark,light), brightness ramp, invert, stepped time."""

    def __init__(self, shot, duo=None, mix=1.0, bright=None, inv=False, step=None, grade=None):
        self.shot, self.duo, self.mix, self.bright2, self.inv, self.step, self.grade2 = shot, duo, mix, bright, inv, step, grade

    def render(self, lt, dur, size):
        if self.step:
            lt = math.floor(lt * self.step) / self.step
        img = self.shot.render(lt, dur, size)
        if self.grade2:
            img = apply_grade(img, self.grade2, 1.0)
        if self.duo is None and self.bright2 is None and not self.inv:
            return img
        a = np.asarray(img.convert("RGB"), np.float32)
        if self.duo:
            c0, c1 = np.array(self.duo[0], np.float32), np.array(self.duo[1], np.float32)
            L = (a[..., 0] * 0.3 + a[..., 1] * 0.59 + a[..., 2] * 0.11)[..., None] / 255
            L = np.clip((L - 0.08) / 0.84, 0, 1)
            d = c0 + (c1 - c0) * L
            a = a + (d - a) * self.mix
        if self.bright2 is not None:
            b = self.bright2(lt, dur) if callable(self.bright2) else self.bright2
            a = a * b
        if self.inv:
            a = 255 - a
        return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def poly_mask(pts, size):
    m = Image.new("L", size, 0)
    ImageDraw.Draw(m).polygon(pts, fill=255)
    return m


class Panels2(Shot):
    """Generic comic panels. polys: list of rel polygons; entries: (shot, t_appear, from_dir).
    New panel slides in 6% from from_dir and flashes white."""

    def __init__(self, polys, entries, bg=(6, 6, 12), line=True):
        self.polys, self.entries, self.bg, self.line = polys, entries, bg, line
        self._m = {}

    def draw(self, lt, dur, size):
        w, h = size
        can = Image.new("RGB", size, self.bg)
        edges = []
        for i, (poly, ent) in enumerate(zip(self.polys, self.entries)):
            shot, ta = ent[0], ent[1]
            fd = ent[2] if len(ent) > 2 else (0, 0)
            if lt < ta:
                continue
            u = lt - ta
            pts = [(x * w, y * h) for x, y in poly]
            xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
            bx = (int(min(xs)), int(min(ys)), int(math.ceil(max(xs))), int(math.ceil(max(ys))))
            bw, bh = bx[2] - bx[0], bx[3] - bx[1]
            sub = shot.render(u, dur - ta, (bw, bh)).convert("RGB")
            fa = 1 - u / 0.16
            if fa > 0:
                sub = Image.blend(sub, Image.new("RGB", sub.size, (255, 255, 255)), 0.9 * fa)
            k = 1 - EASE["out"](clamp(u / 0.18))
            ox, oy = int(fd[0] * 0.08 * w * k), int(fd[1] * 0.08 * h * k)
            key = (i, size)
            if key not in self._m:
                self._m[key] = poly_mask(pts, size)
            full = Image.new("RGB", size)
            full.paste(sub, (bx[0] + ox, bx[1] + oy))
            can.paste(full, (0, 0), self._m[key])
            for j in range(len(pts)):
                p1, p2 = pts[j], pts[(j + 1) % len(pts)]
                on_border = (abs(p1[0] - p2[0]) < 1 and (p1[0] < 1 or p1[0] > w - 1)) or \
                            (abs(p1[1] - p2[1]) < 1 and (p1[1] < 1 or p1[1] > h - 1))
                if not on_border:
                    edges.append((p1, p2))
        if self.line:
            d = ImageDraw.Draw(can)
            for p1, p2 in edges:
                d.line([p1, p2], fill=(0, 0, 0), width=max(4, int(20 * h / H)))
            for p1, p2 in edges:
                d.line([p1, p2], fill=(255, 255, 255), width=max(2, int(7 * h / H)))
        return can


class Split(Shot):
    """Diagonal split: A above the line, B below appears at tb (flash)."""

    def __init__(self, a, b, tb, line=((0, 0.62), (1, 0.38))):
        self.a, self.b, self.tb, self.ln = a, b, tb, line

    def draw(self, lt, dur, size):
        w, h = size
        img = self.a.render(lt, dur, size).convert("RGB")
        (x1, y1), (x2, y2) = self.ln
        pts = [(x1 * w, y1 * h), (x2 * w, y2 * h), (w, h), (0, h)]
        if lt >= self.tb:
            u = lt - self.tb
            sub = self.b.render(u, dur - self.tb, size).convert("RGB")
            fa = 1 - u / 0.2
            if fa > 0:
                sub = Image.blend(sub, Image.new("RGB", size, (255, 255, 255)), 0.9 * fa)
            img.paste(sub, (0, 0), poly_mask(pts, size))
        d = ImageDraw.Draw(img)
        d.line(pts[:2], fill=(0, 0, 0), width=20)
        d.line(pts[:2], fill=(255, 255, 255), width=7)
        return img


# ---------------------------------------------------------------- transitions
_UV = {}


def uv(angle):
    if angle not in _UV:
        y, x = np.mgrid[0:H, 0:W].astype(np.float32)
        r = math.radians(angle)
        u = (x - W / 2) * math.cos(r) + (y - H / 2) * math.sin(r)  # along
        v = -(x - W / 2) * math.sin(r) + (y - H / 2) * math.cos(r)  # across
        _UV[angle] = (u, v)
    return _UV[angle]


def trans_mask(kind, p, angle=20, n=7):
    """returns (mask_next[0..1], edge band) for progress p in [0,1]."""
    if kind == "strips":
        u, v = uv(angle)
        span = math.hypot(W, H)
        band = np.floor((v + span) / (span * 2 / n)).astype(np.int32)
        delay = (band % n) / n * 0.55
        pp = np.clip((p - delay) / 0.45, 0, 1)
        dirn = np.where(band % 2 == 0, 1.0, -1.0)
        front = (pp * (span + 260) - span / 2 - 130)
        pos = u * dirn
        m = (pos < front).astype(np.float32)
        edge = ((pos >= front) & (pos < front + 90)).astype(np.float32) * (pp > 0) * (pp < 1)
        return m, edge
    if kind == "diag":
        u, v = uv(angle)
        span = math.hypot(W, H) / 2 + 200
        front = -span + 2 * span * EASE["io"](p)
        m = (u < front).astype(np.float32)
        edge = ((u >= front) & (u < front + 160)).astype(np.float32)
        return m, edge
    if kind == "iris":
        u, v = uv(0)
        r = np.sqrt(u * u + v * v)
        R = EASE["in"](p) * math.hypot(W, H) / 2 * 1.15
        m = (r < R).astype(np.float32)
        edge = ((r >= R) & (r < R + 70)).astype(np.float32) * (p > 0.02)
        return m, edge
    if kind == "bars":  # horizontal shutters closing in from both sides
        u, v = uv(0)
        band = np.floor((v + H / 2) / (H / n)).astype(np.int32)
        dirn = np.where(band % 2 == 0, 1.0, -1.0)
        front = -W / 2 - 100 + (W + 200) * EASE["out"](p)
        pos = u * dirn
        m = (pos < front).astype(np.float32)
        edge = ((pos >= front) & (pos < front + 70)).astype(np.float32) * (p < 1)
        return m, edge
    raise ValueError(kind)


# ---------------------------------------------------------------- speed lines
_SPD = {}


def speed_lines(seed, cx=0.5, cy=0.5, n=90, inner=0.33):
    key = (seed, cx, cy, n, inner)
    if key in _SPD:
        return _SPD[key]
    hw, hh = W // 2, H // 2
    rng = random.Random(seed)
    L = Image.new("L", (hw, hh), 0)
    d = ImageDraw.Draw(L)
    c = (cx * hw, cy * hh)
    R = math.hypot(hw, hh)
    for _ in range(n):
        a = rng.uniform(0, 2 * math.pi)
        r0 = R * rng.uniform(inner, inner + 0.25)
        wd = rng.uniform(0.004, 0.013)
        p1 = (c[0] + math.cos(a) * r0, c[1] + math.sin(a) * r0)
        p2 = (c[0] + math.cos(a + wd) * R * 1.2, c[1] + math.sin(a + wd) * R * 1.2)
        p3 = (c[0] + math.cos(a - wd) * R * 1.2, c[1] + math.sin(a - wd) * R * 1.2)
        d.polygon([p1, p2, p3], fill=255)
    m = np.asarray(L.resize((W, H), Image.BILINEAR), np.float32)[..., None] / 255
    if len(_SPD) > 40:
        _SPD.clear()
    _SPD[key] = m
    return m


# ---------------------------------------------------------------- text
from typo import T, KO, COL, RED, IVORY, INK, fnt
