"""Typography for 深淵女皇 v2: flat colours only (ivory / crimson / black / muted gold).
Legibility comes from a soft scrim or a solid slab, never from glow or gradients."""
import os, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from engine import W, H, ROOT, clamp, EASE

FONTS = {
    "qiji": os.path.join(ROOT, "assets", "fonts", "qiji-combo.ttf"),
    "genwan": os.path.join(ROOT, "assets", "fonts", "genwan", "GenWanMin2TW-SB.otf"),
    "noto": os.environ.get("NOTO_CJK_FONT", "NotoSansCJKtc-Black.otf"),
    "en": "C:/Windows/Fonts/georgia.ttf",
}
COL = {"w": (244, 238, 226), "r": (198, 18, 38), "k": (12, 10, 14), "g": (214, 176, 98)}
RED = COL["r"]; IVORY = COL["w"]; INK = COL["k"]
_F = {}


def fnt(name, size):
    k = (name, size)
    if k not in _F:
        _F[k] = ImageFont.truetype(FONTS[name], size)
    return _F[k]


_CH = {}


def glyph(ch, font, size, col, shadow=True):
    k = (ch, font, size, col, shadow)
    if k in _CH:
        return _CH[k]
    f = fnt(font, size)
    bb = ImageDraw.Draw(Image.new("L", (1, 1))).textbbox((0, 0), ch, font=f)
    m = int(size * 0.25)
    w, h = bb[2] - bb[0] + 2 * m, bb[3] - bb[1] + 2 * m
    org = (m - bb[0], m - bb[1])
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    fm = Image.new("L", (w, h), 0)
    ImageDraw.Draw(fm).text(org, ch, font=f, fill=255)
    if shadow:
        sh = fm.filter(ImageFilter.GaussianBlur(max(2, size * 0.05))).point(lambda v: int(v * 0.6))
        lay = Image.new("RGBA", (w, h), (0, 0, 0, 0)); lay.putalpha(sh)
        im.alpha_composite(lay, (0, int(size * 0.025)))
    lay = Image.new("RGBA", (w, h), COL[col] + (0,)); lay.putalpha(fm)
    im.alpha_composite(lay)
    adv = f.getlength(ch) if ch.strip() else size * 0.4
    _CH[k] = (im, adv)
    return _CH[k]


_SCRIM = {}


def scrim(img, cx, cy, rw, rh, strength):
    key = (int(cx), int(cy), int(rw), int(rh))
    if key not in _SCRIM:
        y, x = np.mgrid[0:H // 4, 0:W // 4].astype(np.float32)
        d = np.sqrt(((x * 4 - cx) / rw) ** 2 + ((y * 4 - cy) / rh) ** 2)
        m = np.clip(1.25 - d, 0, 1) ** 1.6
        m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((W, H), Image.BILINEAR), np.float32) / 255
        if len(_SCRIM) > 30:
            _SCRIM.clear()
        _SCRIM[key] = m[..., None]
    a = np.asarray(img, np.float32) * (1 - strength * _SCRIM[key])
    img.paste(Image.fromarray(a.astype(np.uint8)))


class T:
    """Big text event.
    col: w/r/k/g; accent: char indices drawn red; box: solid slab rgb; scrim: 0..1 darken behind;
    anim: slam|pop|drop|wipe|sub; chars: per-char appear times; cut: time a slice splits the text;
    en: small spaced latin caption with hairlines."""

    def __init__(self, t0, t1, text, pos=(0.5, 0.5), size=200, col="w", font="qiji", rot=0, vert=False,
                 chars=None, anim="slam", box=None, jit=0.0, spacing=1.0, accent=(), scrim=0.0, cut=None,
                 en=None, shadow=True):
        self.__dict__.update(locals()); del self.__dict__["self"]
        if self.chars is None:
            self.chars = [t0] * len(text)

    def layout(self, gl):
        if self.vert:
            n = len(gl); step = self.size * self.spacing
            return [(0, (i - (n - 1) / 2) * step) for i in range(n)]
        advs = [g[1] * self.spacing for g in gl]
        x = -sum(advs) / 2
        offs = []
        for adv in advs:
            offs.append((x + adv / 2, 0)); x += adv
        return offs

    def draw(self, img, t):
        lt, dur = t - self.t0, self.t1 - self.t0
        if lt < 0 or lt >= dur:
            return
        a_out = clamp((dur - lt) / 0.08)
        bc = self.box
        gl = [glyph(c, self.font, self.size, "r" if i in self.accent else self.col, self.shadow and not bc)
              for i, c in enumerate(self.text)]
        offs = self.layout(gl)
        hx = max(abs(o[0]) for o in offs) + self.size * 0.5   # half extents of text block
        hy = max(abs(o[1]) for o in offs) + self.size * 0.5
        cw, ch = int(2 * hx + 2 * self.size), int(2 * hy + 2 * self.size)
        if self.scrim > 0:
            scrim(img, self.pos[0] * W, self.pos[1] * H, hx * 1.3 + 60, hy * 1.3 + 60, self.scrim * a_out)
        can = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
        d = ImageDraw.Draw(can)
        if bc:
            bk = EASE["out"](clamp(lt / 0.1))
            pad = self.size * 0.22
            if self.vert:
                x0, x1 = cw / 2 - hx - pad * 0.6, cw / 2 + hx + pad * 0.6
                y0 = ch / 2 - hy - pad; y1 = y0 + (2 * hy + 2 * pad) * bk
                d.rectangle((x0, y0, x1, y1), fill=bc + (255,))
            else:
                sk = self.size * 0.16
                x0 = cw / 2 - hx - pad; x1 = x0 + (2 * hx + 2 * pad) * bk
                y0, y1 = ch / 2 - hy - pad * 0.4, ch / 2 + hy + pad * 0.4
                d.polygon([(x0 + sk, y0), (x1 + sk, y0), (x1 - sk, y1), (x0 - sk, y1)], fill=bc + (255,))
        for i, (g, o) in enumerate(zip(gl, offs)):
            im = g[0]
            u = t - self.chars[i]
            if u < 0:
                continue
            s, al, dx, dy = 1.0, 1.0, 0.0, 0.0
            if self.anim == "slam":
                s = 1 + 1.4 * max(0.0, 1 - u / 0.1) ** 2; al = clamp(u / 0.035)
            elif self.anim == "pop":
                s = 1 + 0.35 * max(0.0, 1 - u / 0.14) ** 2; al = clamp(u / 0.05)
            elif self.anim == "drop":
                dy = -self.size * 0.5 * (1 - EASE["out"](clamp(u / 0.14))); al = clamp(u / 0.06)
            elif self.anim == "wipe":
                dx = -self.size * 0.5 * (1 - EASE["out"](clamp(u / 0.2))); al = clamp(u / 0.12)
            elif self.anim == "sub":
                dy = self.size * 0.25 * (1 - EASE["out"](clamp(u / 0.2))); al = clamp(u / 0.12)
            if self.jit and u > 0.1:
                rr = random.Random(int(t * 30) * 31 + i)
                dx += rr.uniform(-1, 1) * self.jit; dy += rr.uniform(-1, 1) * self.jit
            g2 = im
            if abs(s - 1) > 1e-3:
                g2 = im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.BILINEAR)
            if al < 1:
                g2 = g2.copy(); g2.putalpha(g2.getchannel("A").point(lambda v, al=al: int(v * al)))
            cx = cw / 2 + o[0] + dx; cy = ch / 2 + o[1] + dy
            can.alpha_composite(g2, (int(cx - g2.width / 2), int(cy - g2.height / 2)))
        if self.en:
            ef = fnt("en", max(18, int(self.size * 0.15)))
            txt = " ".join(self.en.upper())
            tw = d.textlength(txt, font=ef)
            y0 = ch / 2 + hy + self.size * 0.08
            al = int(255 * clamp((lt - 0.12) / 0.25))
            cc = IVORY + (al,)
            d.text((cw / 2 - tw / 2, y0), txt, font=ef, fill=cc)
            ln, yy = self.size * 0.8, y0 + self.size * 0.085
            d.line([(cw / 2 - tw / 2 - 24 - ln, yy), (cw / 2 - tw / 2 - 24, yy)], fill=cc, width=2)
            d.line([(cw / 2 + tw / 2 + 24, yy), (cw / 2 + tw / 2 + 24 + ln, yy)], fill=cc, width=2)
        if self.cut is not None and t >= self.cut:
            u = t - self.cut
            k = int(EASE["out"](clamp(u / 0.12)) * self.size * 0.07)
            ar = np.asarray(can)
            yy, xx = np.mgrid[0:ch, 0:cw]
            upper = ((yy - ch / 2) < (xx - cw / 2) * -0.18)[..., None]
            top = np.roll(np.where(upper, ar, 0), -k, axis=1)
            bot = np.roll(np.where(upper, 0, ar), k, axis=1)
            can = Image.fromarray((top + bot).astype(np.uint8), "RGBA")
            if u < 0.22:
                fa = int(255 * (1 - u / 0.22))
                ImageDraw.Draw(can).line([(0, ch / 2 + cw / 2 * 0.18), (cw, ch / 2 - cw / 2 * 0.18)],
                                         fill=(255, 255, 255, fa), width=3)
        if a_out < 1:
            can.putalpha(can.getchannel("A").point(lambda v: int(v * a_out)))
        if self.rot:
            can = can.rotate(self.rot, Image.BICUBIC)
        img.paste(can, (int(self.pos[0] * W - cw / 2), int(self.pos[1] * H - ch / 2)), can)


class KO:
    """Colour-card knockout: full-frame flat card with text cut out, image shows through the letters."""

    def __init__(self, t0, t1, text, color=RED, size=520, font="qiji", pos=(0.5, 0.5), spacing=1.0, zoom=0.0,
                 vert=False):
        self.__dict__.update(locals()); del self.__dict__["self"]
        self._m = None

    def mask(self):
        if self._m is None:
            f = fnt(self.font, self.size)
            L = Image.new("L", (W, H), 0)
            d = ImageDraw.Draw(L)
            n = len(self.text)
            if self.vert:
                for i, c in enumerate(self.text):
                    bb = d.textbbox((0, 0), c, font=f)
                    cy = self.pos[1] * H + (i - (n - 1) / 2) * self.size * self.spacing
                    d.text((self.pos[0] * W - (bb[0] + bb[2]) / 2, cy - (bb[1] + bb[3]) / 2), c, font=f, fill=255)
            else:
                tw = sum(f.getlength(c) for c in self.text) * self.spacing
                x = self.pos[0] * W - tw / 2
                for c in self.text:
                    bb = d.textbbox((0, 0), c, font=f)
                    adv = f.getlength(c) * self.spacing
                    d.text((x + adv / 2 - (bb[0] + bb[2]) / 2, self.pos[1] * H - (bb[1] + bb[3]) / 2), c, font=f, fill=255)
                    x += adv
            self._m = L
        return self._m

    def apply(self, img, t):
        if not (self.t0 <= t < self.t1):
            return img
        u = (t - self.t0) / (self.t1 - self.t0)
        m = self.mask()
        if self.zoom:
            z = 1 + self.zoom * EASE["out"](u)
            cw, chh = W / z, H / z
            m = m.resize((W, H), Image.BILINEAR, box=((W - cw) / 2, (H - chh) / 2, (W + cw) / 2, (H + chh) / 2))
        card = Image.new("RGB", (W, H), self.color)
        card.paste(img, (0, 0), m)
        fo = clamp((u - 0.65) / 0.35) if self.zoom else 0.0
        if fo > 0:
            card = Image.blend(card, img, fo)
        return card
