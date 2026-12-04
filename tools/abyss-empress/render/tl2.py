"""深淵女皇 v2 timeline. Every cut sits on a beat: B(bar, beat)."""
import math
from engine import B, BL, DUR, KB, Grad, Spr, Item, Steps, PetalSys, clamp, EASE
from engine2 import Card, Post, Panels2, Split
from typo import T, KO, RED, IVORY, INK

TL, FL, PU, SH, RG, SL, OV, PE, TX, KOS, SPD, TR, STEP, GLI, INV = ([] for _ in range(15))

DUO = {
    "red": ((14, 0, 6), (255, 70, 80)),
    "blue": ((0, 4, 22), (140, 205, 255)),
    "gold": ((22, 8, 0), (255, 222, 150)),
    "mono": ((6, 6, 10), (240, 236, 226)),
    "violet": ((10, 0, 24), (210, 150, 255)),
}
CARD = {"R": RED, "K": (0, 0, 0), "W": (250, 248, 242), "U": (16, 40, 120), "G": (200, 160, 80)}


def K(name, c=(0.5, 0.5), z=1.0, c1=None, z1=None, drift=0.07, **kw):
    return KB(name, c, z, c1 or c, z1 if z1 is not None else z * (1 + drift), ease="out", **kw)


def D(shot, duo, mix=1.0):
    return Post(shot, duo=DUO[duo], mix=mix)


def cut(t0, t1, shot):
    TL.append((t0, t1, shot))


def flash(t, s=0.85, d=0.12, c=(255, 255, 255), rise=0.0):
    FL.append((t, s, d, c, rise))


def punch(t, a=0.05, d=0.16):
    PU.append((t, a, d))


def shake(t, a=18, d=0.3):
    SH.append((t, a, d))


def slash(t, ang=-22, d=0.3, c=(150, 215, 255), off=0.0):
    SL.append((t, ang, d, c, off))


def ov(t0, t1, name, op=0.6, src=0.0):
    OV.append((t0, t1, name, op, src))


def speed(t0, t1, cx=0.5, cy=0.5, op=0.55, col=(255, 255, 255)):
    SPD.append((t0, t1, cx, cy, op, col))


def trans(t, d, kind, ang=20, col=(255, 255, 255)):
    TR.append((t, d, kind, ang, col))


def step(t0, t1, fps=12):
    STEP.append((t0, t1, fps))


def glitch(t, d=0.12, n=9):
    GLI.append((t, d, n))


def inv(t, d=0.067):
    INV.append((t, d))


def tx(*a, **k):
    TX.append(T(*a, **k))


def sub(t0, t1, text):
    TX.append(T(t0, t1, text, (0.5, 0.925), 50, "w", "genwan", anim="sub", spacing=1.02, scrim=0.55))


def fx_at(t, code):
    for c in code.split():
        if c == "f": flash(t, 0.7, 0.09)
        elif c == "F": flash(t, 1.0, 0.22)
        elif c == "p": punch(t, 0.045)
        elif c == "P": punch(t, 0.1, 0.2)
        elif c == "s": shake(t)
        elif c == "S": shake(t, 34, 0.45)
        elif c == "r": RG.append((t, 16, 0.16))
        elif c == "g": glitch(t)
        elif c == "i": inv(t)
        elif c == "x": slash(t)
        elif c == "X": slash(t, 18, 0.34, (255, 255, 255)); slash(t + 0.03, -30, 0.34, (140, 210, 255), 0.2)
        elif c == "fr": flash(t, 0.8, 0.12, RED)
        elif c == "fb": flash(t, 0.8, 0.14, (90, 160, 255))


def seq(bar, items, end=4.0):
    """items: (beat_offset, shot, fx). Shot lasts until the next item. 'c?' in fx inserts a 2-frame colour card."""
    for i, it in enumerate(items):
        b0, shot = it[0], it[1]
        code = it[2] if len(it) > 2 else ""
        b1 = items[i + 1][0] if i + 1 < len(items) else end
        t0, t1 = B(bar, b0), B(bar, b1)
        cards = [c for c in code.split() if c.startswith("c") and len(c) == 2]
        for c in cards:
            cut(t0, t0 + 0.067, Card(CARD[c[1]]))
            t0c = t0 + 0.067
            cut(t0c, t1, shot)
            break
        else:
            cut(t0, t1, shot)
        fx_at(B(bar, b0), " ".join(c for c in code.split() if not (c.startswith("c") and len(c) == 2)))


def bright(v0, v1, r):
    return (v0, v1, r)


def swing(amp=32, per=None, ph=0.0):
    per = per or BL
    return lambda lt, d: amp * math.cos(math.pi * (lt / per) + ph)


class WhitePetals(PetalSys):
    _W = None

    def draw(self, img, t):
        import engine as E
        if WhitePetals._W is None:
            from PIL import Image
            import numpy as np
            sps = E.petal_sprites()
            out = []
            for sp in sps:
                a = np.asarray(sp).astype(np.float32)
                l = a[..., :3].mean(-1, keepdims=True)
                a[..., :3] = np.clip(170 + l * 0.6, 0, 255)
                out.append(Image.fromarray(a.astype(np.uint8), "RGBA"))
            WhitePetals._W = out
        keep = E._PET
        E._PET = WhitePetals._W
        try:
            super().draw(img, t)
        finally:
            E._PET = keep


# ======================================================================== INTRO 0..15.39
cut(0, B(1), Post(K("door", (0.5, 0.5), 1.0, z1=1.12), bright=lambda lt, d: clamp(lt / max(d, 0.1)) ** 1.5 * 0.8))
seq(1, [(0, Post(K("door", (0.5, 0.5), 1.12, z1=1.35), grade="night")),
        (4, K("x_eyes_closed", (0.5, 0.72), 1.0, z1=1.1)),
        (8, K("e_back_a", (0.4, 0.5), 1.25, c1=(0.45, 0.45), z1=1.05)),
        (12, D(K("e_back_a", (0.37, 0.3), 2.6), "blue"))], end=14)
tx(B(1), B(3) - 0.05, "深淵女皇", (0.5, 0.5), 250, "w", accent=(3,), anim="pop", scrim=0.5, en="abyss empress",
   chars=[B(1), B(1, 1), B(1, 2), B(1, 3)])
for b in (1, 2, 3, 4):
    flash(B(b), 0.35, 0.1, (120, 180, 255))
# bar 4 beat 2-3 near-silent -> eyes open on the drop at bar 5
seq(4, [(2, Card((0, 0, 0)))], end=4)
seq(5, [(0, K("x_eyes_open", (0.5, 0.74), 1.0, z1=1.15), "F P"),
        (1, K("x_eyes_open", (0.7, 0.77), 2.4), "p"),
        (2, K("e_back_b", (0.4, 0.45), 1.0, z1=1.08), "f s"),
        (3, K("e_back_b", (0.37, 0.39), 2.8), "p")])
seq(6, [(0, K("x_cape", (0.47, 0.47), 1.0, z1=1.12), "f p cR"),
        (1, K("x_hilt", (0.47, 0.55), 1.3), "p x"),
        (2, K("x_boot", (0.5, 0.55), 1.2), "f p"),
        (3, Card((0, 0, 0)))])
seq(7, [(0, K("e_walk_a", (0.5, 0.92), 3.0), "f"),
        (1, K("e_walk_b", (0.5, 0.88), 3.0), "p"),
        (2, K("e_walk_b", (0.5, 0.5), 1.0, z1=1.06), "f P"),
        (3, Post(K("door", (0.5, 0.5), 1.4, z1=3.2), grade="night"))])
flash(B(8), 1.0, 0.3, rise=B(8) - B(7, 3))

# ======================================================================== VERSE 1  bars 8-23 (2-beat cuts, warm day)
seq(8, [(0, K("x_pour", (0.4, 0.62), 1.6, c1=(0.4, 0.72)), ""),
        (2, K("s01_tea", (0.53, 0.62), 2.6), "p"),
        (4, K("m_tray_a", (0.44, 0.6), 3.0), "f"),
        (6, K("s01_tea", (0.5, 0.32), 2.4), "p")], end=8)
seq(10, [(0, K("m_tray_a", (0.48, 0.52), 1.0, z1=1.08), "f"),
         (2, K("s02_bow", (0.39, 0.40), 2.6), "p"),
         (4, K("s02_bow", (0.45, 0.5), 1.0, z1=1.07), "f"),
         (6, D(K("s02_bow", (0.39, 0.4), 2.0, z1=2.3), "mono", 0.6), "p")], end=8)
tx(B(8), B(10) - 0.05, "白天", (0.13, 0.2), 120, "k", "genwan", box=IVORY, anim="wipe", en="daylight")
tx(B(10, 2), B(12) - 0.08, "歡迎回家", (0.86, 0.47), 118, "k", "genwan", vert=True, box=IVORY, anim="pop",
   chars=[B(10, 2), B(10, 3), B(11), B(11, 1)])
trans(B(12) - 0.1, 0.34, "strips", 24)
seq(12, [(0, K("s03_knife", (0.5, 0.5), 1.2), ""),
         (2, K("s03_knife", (0.62, 0.38), 3.0), "p x"),
         (4, K("m_knife_b", (0.31, 0.55), 2.4), "f"),
         (6, D(K("m_knife_b", (0.53, 0.48), 3.0), "red"), "p r")], end=8)
tx(B(12, 2), B(13, 3), "刀", (0.24, 0.42), 360, "r", anim="slam", cut=B(13))
seq(14, [(0, Panels2([[(0, 0), (0.42, 0), (0.3, 1), (0, 1)],
                      [(0.42, 0), (1, 0), (1, 0.5), (0.36, 0.5)],
                      [(0.36, 0.5), (1, 0.5), (1, 1), (0.3, 1)]],
                     [(K("s03_knife", (0.62, 0.4), 2.2), 0, (-1, 0)),
                      (D(K("m_knife_b", (0.53, 0.48), 2.6), "mono", 0.7), B(14, 1) - B(14), (1, 0)),
                      (K("m_tray_a", (0.47, 0.45), 2.0), B(14, 2) - B(14), (0, 1))]), "f"),
         (4, K("m_knife_b", (0.45, 0.5), 1.0, z1=1.08), "F p")], end=8)
for k in (1, 2):
    punch(B(14, k), 0.04)
slash(B(15, 0) + 0.05, -32, 0.28, (255, 255, 255), -0.2)
# --- clock
trans(B(16) - 0.08, 0.3, "diag", 35, IVORY)
clock_bg_day = K("city_day", (0.5, 0.5), 1.15, blur=6, grade="dusk")
clock_bg_night = K("city_night", (0.5, 0.5), 1.15, blur=6)
seq(16, [(0, Spr(clock_bg_day, [Item("obj_clock_ol", (0.42, 0.02), 0.82, swing(30), (0.5, 0.0))])),
         (4, Spr(clock_bg_night, [Item("obj_clock_ol", (0.42, 0.02), 0.82, swing(30, ph=math.pi), (0.5, 0.0))]), "f")], end=8)
for k in range(8):
    flash(B(16, k), 0.18, 0.08, (255, 230, 180)); punch(B(16, k), 0.02, 0.1)
seq(18, [(0, D(K("x_eyes_closed", (0.5, 0.74), 1.6), "blue"), "cW f"),
         (1, Spr(Card((0, 0, 0)), [Item("obj_clock_ol", (0.42, 0.02), 0.82, -30, (0.5, 0.0))]), "p"),
         (2, D(K("s02_bow", (0.39, 0.4), 2.6), "red"), "cR f"),
         (3, Spr(Card((0, 0, 0)), [Item("obj_clock_ol", (0.42, 0.02), 0.82, 30, (0.5, 0.0))]), "p")])
tx(B(18), B(19, 2), "十二下", (0.8, 0.46), 230, "w", vert=True, accent=(0, 1), anim="slam", chars=[B(18), B(18, 1), B(18, 2)])
seq(19, [(0, K("x_eyes_closed", (0.5, 0.74), 1.0, z1=1.2), "F"),
         (2, Card((0, 0, 0))),
         (3, K("x_eyes_open", (0.5, 0.75), 1.25, z1=1.0), "F P r")])
# --- lace falls / cape bursts
trans(B(20) - 0.05, 0.35, "iris", 0, (180, 210, 255))
seq(20, [(0, Spr(K("city_night", (0.5, 0.4), 1.1, blur=3), [Item("m_spin_ol", (0.5, 0.56), lambda lt, d: 0.9 + 0.08 * lt / max(d, 0.1), lambda lt, d: -4 + 6 * lt)])),
         (4, K("s05_transform", (0.25, 0.65), 2.6), "f"),
         (6, K("x_cape", (0.47, 0.47), 1.0, z1=1.15), "p fb")], end=8)
PE.append(WhitePetals(B(20), B(22), 10, 3))
seq(22, [(0, K("s05_transform", (0.47, 0.5), 1.0, z1=1.1), "F S"),
         (1, K("s05_transform", (0.47, 0.44), 2.2), "p"),
         (2, K("s05_transform", (0.47, 0.5), 1.25, z1=1.0), "f P"),
         (4, D(K("s05_transform", (0.47, 0.44), 1.6, z1=2.4), "gold", 0.5), "f")], end=8)
ov(B(22), B(23, 2), "fw_blast", 0.85)
ov(B(22, 2), B(24), "fw_large", 0.7, 1.0)
tx(B(22), B(23, 2), "炸開了花", (0.85, 0.45), 170, "w", vert=True, accent=(3,), anim="slam",
   chars=[B(22), B(22, 1), B(22, 2), B(22, 3)], scrim=0.45)

# ======================================================================== BUILD bar 24 (near silence)
cut(B(24), B(25), Post(K("e_crown_a", (0.5, 0.55), 1.0, z1=1.35), bright=lambda lt, d: 0.35 + 0.65 * (lt / d) ** 2))
for k, s in zip((0, 1, 2, 3, 3.5), (0.15, 0.22, 0.3, 0.42, 0.55)):
    flash(B(24, k), s, 0.07, (255, 230, 170))
step(B(24), B(25), 10)

# ======================================================================== CHORUS (shared builder)


def chorus(b0, variant):
    # bar 1  王冠戴上
    seq(b0, [(0, K("e_crown_b", (0.5, 0.5), 1.0, z1=1.06), "F P S"),
             (1, K("e_crown_b", (0.5, 0.25), 2.4), "p"),
             (2, D(K("e_crown_b", (0.5, 0.67), 3.0), "gold", 0.6), "f"),
             (3, K("e_crown_b", (0.5, 0.45), 1.6), "p")])
    tx(B(b0), B(b0 + 1) - 0.05, "王冠戴上", (0.14, 0.5), 170, "w", vert=True, accent=(1,), anim="slam",
       chars=[B(b0), B(b0, 1), B(b0, 2), B(b0, 3)], scrim=0.5)
    ov(B(b0), B(b0, 2), "glitter_gold", 0.35)
    # bar 2  披風一甩
    seq(b0 + 1, [(0, K("x_cape", (0.47, 0.47), 1.0, c1=(0.6, 0.45), z1=1.2), "f p cK"),
                 (1, K("c02_cape", (0.72, 0.5), 2.2), "p"),
                 (2, K("c02_cape", (0.5, 0.5), 1.0, z1=1.08), "f s"),
                 (3, Card((0, 0, 0)))])
    slash(B(b0 + 1, 1), -10, 0.3, (255, 255, 255))
    tx(B(b0 + 1), B(b0 + 2) - 0.05, "披風一甩", (0.5, 0.8), 190, "w", anim="wipe",
       chars=[B(b0 + 1), B(b0 + 1, 0.5), B(b0 + 1, 1), B(b0 + 1, 1.5)], scrim=0.35, cut=B(b0 + 1, 3))
    # bars 3-4  整座城市 為我讓開 : three diagonal panels, crown tilted, then knockout zoom-through
    crown_panel = Spr(Card((150, 10, 26)), [Item("obj_crown_ol", (0.5, 0.52), 0.78, -18)])
    seq(b0 + 2, [(0, Panels2([[(0, 0), (0.38, 0), (0.28, 1), (0, 1)],
                              [(0.38, 0), (0.70, 0), (0.60, 1), (0.28, 1)],
                              [(0.70, 0), (1, 0), (1, 1), (0.60, 1)]],
                             [(crown_panel, 0, (0, -1)),
                              (D(K("c02_cape", (0.72, 0.5), 1.6), "mono", 0.5), B(b0 + 2, 1) - B(b0 + 2), (0, 1)),
                              (K("c03_city_part", (0.5, 0.4), 1.3), B(b0 + 2, 2) - B(b0 + 2), (0, -1))]), "f"),
                 (4, K("c03_city_part", (0.5, 0.55), 1.0, z1=1.45), "F P"),
                 (6, K("c03_city_part", (0.5, 0.35), 1.6, z1=2.6), "")], end=8)
    for k in (1, 2):
        punch(B(b0 + 2, k), 0.04); flash(B(b0 + 2, k), 0.6, 0.08)
    tx(B(b0 + 2, 3), B(b0 + 3) - 0.03, "整座城市", (0.5, 0.88), 120, "k", "genwan", box=IVORY, anim="pop", spacing=1.08)
    speed(B(b0 + 3), B(b0 + 3, 2), 0.5, 0.45, 0.6)
    KOS.append(KO(B(b0 + 3, 2), B(b0 + 4), "讓開", RED, 560, zoom=5.0))
    # bar 5-6
    if variant in ("a", "c"):
        seq(b0 + 4, [(0, Post(K("e_iai_a", (0.47, 0.5), 1.0, z1=1.05), bright=lambda lt, d: 0.25 + 0.75 * clamp(lt / BL))),
                     (1, K("x_hilt", (0.47, 0.55), 1.2), "p"),
                     (2, K("e_iai_a", (0.32, 0.62), 2.6), "f"),
                     (3, D(K("e_iai_a", (0.47, 0.45), 3.0), "blue"), "p")])
        tx(B(b0 + 4), B(b0 + 5) - 0.05, "地下世界", (0.86, 0.5), 160, "w", vert=True, anim="drop",
           chars=[B(b0 + 4), B(b0 + 4, 1), B(b0 + 4, 2), B(b0 + 4, 3)], scrim=0.45)
    else:
        seq(b0 + 4, [(0, K("v32_sea_city", (0.5, 0.55), 1.0, z1=1.12), "F"),
                     (1, K("v32_sea_city", (0.5, 0.2), 2.4), "p"),
                     (2, K("r07_abyss", (0.5, 0.45), 1.1), "f"),
                     (3, D(K("r07_abyss", (0.52, 0.7), 2.4), "blue"), "p")])
        tx(B(b0 + 4), B(b0 + 5) - 0.05, "深海之下", (0.86, 0.5), 160, "w", vert=True, anim="drop",
           chars=[B(b0 + 4), B(b0 + 4, 1), B(b0 + 4, 2), B(b0 + 4, 3)], scrim=0.45)
    seq(b0 + 5, [(0, K("e_iai_b", (0.5, 0.5), 1.0, z1=1.06), "F P S X"),
                 (1, K("e_iai_b", (0.43, 0.22), 2.4), "p"),
                 (2, K("e_dash", (0.5, 0.5), 1.0, c1=(0.45, 0.5), z1=1.1), "f x"),
                 (3, Card((0, 0, 0)))])
    slash(B(b0 + 5, 2), 0, 0.3, (130, 200, 255), 0.05)
    step(B(b0 + 5), B(b0 + 5, 3), 12)
    tx(B(b0 + 5), B(b0 + 6) - 0.04, "誰在主宰", (0.5, 0.78), 230, "w", accent=(3,), anim="slam",
       chars=[B(b0 + 5), B(b0 + 5, 0.5), B(b0 + 5, 1), B(b0 + 5, 1.5)], cut=B(b0 + 5, 3), scrim=0.4)
    # bars 7-8  是我 深淵女皇 歸來 : footsteps -> title
    seq(b0 + 6, [(0, K("x_boot", (0.5, 0.6), 1.1), "f p"),
                 (1, K("e_walk_a", (0.5, 0.9), 3.0), "p"),
                 (2, K("e_walk_b", (0.5, 0.87), 2.6), "p"),
                 (3, K("e_walk_b", (0.5, 0.42), 2.2), "f")])
    for k in range(4):
        flash(B(b0 + 6, k), 0.3, 0.07, (120, 190, 255))
    tx(B(b0 + 6), B(b0 + 6, 2), "是我", (0.2, 0.3), 220, "w", vert=True, anim="slam", box=RED, chars=[B(b0 + 6), B(b0 + 6, 0.5)])
    big = "e_walk_b" if variant == "a" else ("e_throne_b" if variant == "b" else "e_banner_bg")
    if variant == "c":
        big_shot = Spr(K("c03_city_part", (0.5, 0.3), 1.05, z1=1.15), [Item("e_banner_ol", (0.5, 1.02), 0.95, 0, (0.5, 1.0), alpha=1.0)])
    else:
        big_shot = K(big, (0.5, 0.5), 1.0, z1=1.1)
    seq(b0 + 7, [(0, big_shot, "F P S"),
                 (2, D(K(big if variant != "c" else "c03_city_part", (0.5, 0.45), 1.4, z1=1.6), "gold", 0.5), "f p")], end=3)
    seq(b0 + 7, [(3, Card((0, 0, 0)))], end=4)
    tx(B(b0 + 7), B(b0 + 7, 3) - 0.02, "深淵女皇", (0.5, 0.76), 240, "w", accent=(3,), anim="slam",
       chars=[B(b0 + 7), B(b0 + 7, 0.5), B(b0 + 7, 1), B(b0 + 7, 1.5)], scrim=0.55, en="abyss empress")
    tx(B(b0 + 7, 2), B(b0 + 7, 3) - 0.02, "歸來", (0.84, 0.32), 200, "w", vert=True, box=RED, anim="slam")
    ov(B(b0 + 7), B(b0 + 7, 3), "fw_sparks", 0.6)


chorus(25, "a")

# ======================================================================== break bar 33
cut(B(33), B(34), Post(K("x_eyes_open", (0.5, 0.75), 1.6, z1=1.0), duo=DUO["red"], bright=lambda lt, d: 0.9 - 0.4 * lt / d))
ov(B(33), B(34), "static", 0.18)
tx(B(33, 1), B(34) - 0.05, "零點", (0.5, 0.5), 320, "w", anim="pop", jit=3)

# ======================================================================== RAP bars 34-41 (beat cuts, 12fps stepping on some)
trans(B(34) - 0.06, 0.3, "bars", 0, IVORY)
seq(34, [(0, Split(K("city_day", (0.5, 0.5), 1.0, z1=1.05), K("city_night", (0.5, 0.5), 1.0, z1=1.05), B(34, 2) - B(34)), "f"),
         (3, Spr(Card((0, 0, 0)), [Item("obj_clock_ol", (0.5, 0.5), 0.85, 0)]), "f p")])
flash(B(34, 2), 0.9, 0.12)
seq(35, [(0, K("e_snap_a", (0.48, 0.5), 1.0, z1=1.05), "f"),
         (1, K("e_snap_a", (0.41, 0.44), 3.0), "P fb"),
         (2, Post(K("city_night", (0.5, 0.55), 1.1), bright=lambda lt, d: 1 - 0.7 * clamp(lt / 0.12)), "i"),
         (3, Spr(K("city_night", (0.5, 0.5), 1.2, blur=2), [Item("obj_flag_ol", (0.5, 0.52), 0.8, -4, wave=True)]), "f")])
ov(B(35), B(35, 2), "neon_sparkles", 0.55)
seq(36, [(0, K("r03_rooftop", (0.47, 0.5), 1.0, z1=1.08), "f"),
         (1, K("r03_rooftop", (0.47, 0.4), 2.4), "p"),
         (2, K("r04_eye", (0.58, 0.57), 2.8), "f"),
         (3, D(K("x_eyes_open", (0.7, 0.77), 2.2), "red"), "P r")])
tx(B(36, 2), B(37) - 0.03, "眼神", (0.2, 0.5), 240, "w", vert=True, anim="slam", box=INK)
seq(37, [(0, K("e_gun_a", (0.45, 0.5), 1.0, z1=1.06), "f"),
         (1, K("e_gun_a", (0.25, 0.45), 2.8), "p"),
         (2, K("e_gun_b", (0.45, 0.5), 1.0, z1=1.08), "F P S"),
         (3, K("e_gun_b", (0.2, 0.5), 2.2), "f")])
PE.append(PetalSys(B(37, 2), B(38), 22, 7))
tx(B(37, 2), B(38) - 0.03, "獎賞", (0.78, 0.5), 230, "r", vert=True, anim="slam", box=IVORY)
seq(38, [(0, D(K("r06_ice_throne", (0.47, 0.5), 1.0, z1=1.1), "blue", 0.6), "f"),
         (1, K("e_throne_a", (0.5, 0.5), 1.0, z1=1.06), "f"),
         (2, K("e_throne_a", (0.5, 0.47), 2.6), "p"),
         (3, D(K("e_throne_a", (0.36, 0.55), 3.0), "mono", 0.8), "p")])
tx(B(38), B(39) - 0.03, "冷", (0.78, 0.48), 380, "w", anim="slam", chars=[B(38, 1)])
seq(39, [(0, K("r07_abyss", (0.5, 0.4), 1.0, c1=(0.5, 0.6), z1=1.2), "f"),
         (2, K("e_throne_b", (0.5, 0.5), 1.0, z1=1.08), "F P S"),
         (3, K("e_throne_b", (0.46, 0.8), 2.4), "p")])
tx(B(39, 2), B(40) - 0.03, "稱王", (0.16, 0.5), 250, "w", vert=True, anim="slam", box=RED)
seq(40, [(0, K("r08_map", (0.5, 0.5), 1.0, z1=1.06), "f"),
         (1, K("r08_map", (0.6, 0.62), 2.6), "p"),
         (2, K("x_mapstab", (0.5, 0.5), 1.0, z1=1.08), "F P x"),
         (3, D(K("x_mapstab", (0.48, 0.7), 2.4), "blue", 0.6), "p")])
seq(41, [(0, K("x_point", (0.52, 0.6), 1.0, z1=1.12), "F P"),
         (1, K("x_point", (0.52, 0.78), 2.2), "p"),
         (2, K("r09_point", (0.45, 0.5), 1.0, z1=1.06), "f"),
         (3, K("r09_point", (0.42, 0.33), 2.6), "p r")])
speed(B(41), B(41, 2), 0.52, 0.75, 0.55)
tx(B(41, 2), B(42) - 0.03, "我的主場", (0.74, 0.7), 150, "k", "genwan", box=IVORY, anim="pop")
step(B(36), B(37), 12); step(B(40), B(41), 12)

# ======================================================================== VERSE 2 bars 42-45
trans(B(42) - 0.05, 0.3, "strips", -24, IVORY)
seq(42, [(0, K("v31_mop", (0.5, 0.5), 1.0, z1=1.06), "f"),
         (2, D(K("v31_mop", (0.15, 0.32), 2.4), "mono", 0.8), "p"),
         (3, D(K("v31_mop", (0.85, 0.35), 2.4), "mono", 0.8), "p")])
seq(43, [(0, K("v32_sea_city", (0.5, 0.5), 1.0, z1=1.12), "fb"),
         (2, K("v32_sea_city", (0.88, 0.55), 2.4), "p"),
         (3, K("v32_sea_city", (0.5, 0.2), 2.0), "p")])
seq(44, [(0, Post(K("v34_knights", (0.5, 0.5), 1.0, z1=1.08), bright=lambda lt, d: 0.3 + 0.7 * clamp(lt / (2 * BL)))),
         (2, K("v34_knights", (0.17, 0.45), 2.6), "fb P"),
         (3, K("v34_knights", (0.85, 0.48), 2.6), "fb p")])
seq(45, [(0, K("e_back_a", (0.45, 0.5), 1.0, z1=1.05), "f"),
         (1, K("e_back_b", (0.45, 0.5), 1.0, z1=1.05), "F"),
         (2, K("e_back_b", (0.37, 0.39), 2.6), "p"),
         (3, Card((0, 0, 0)))])
tx(B(45, 1), B(46) - 0.03, "歸我所有", (0.8, 0.5), 200, "w", vert=True, accent=(0,), anim="slam",
   chars=[B(45, 1), B(45, 1.5), B(45, 2), B(45, 2.5)], scrim=0.5)

chorus(46, "b")
# bar 53 replaces final bar of chorus 2 with the kneel cards
TL[:] = [c for c in TL if not (c[0] >= B(53) - 1e-3 and c[0] < B(54) - 1e-3)]
TX[:] = [t for t in TX if not (B(53) - 1e-3 <= t.t0 < B(54) - 1e-3)]
OV[:] = [o for o in OV if not (B(53) - 1e-3 <= o[0] < B(54) - 1e-3)]
seq(53, [(0, K("c41_kneel", (0.5, 0.5), 1.0, z1=1.05), "F P"),
         (1, D(K("c41_kneel", (0.5, 0.85), 1.8), "red"), "p cR"),
         (2, K("c41_kneel", (0.5, 0.22), 2.6), "f"),
         (3, D(K("c41_kneel", (0.5, 0.6), 1.3), "red"), "P r")])
for k, w in zip(range(4), ("跪下", "跪下", "不准", "抬頭")):
    tx(B(53, k), B(53, k + 1) - 0.02, w, (0.5, 0.8), 230, "w", "genwan", anim="slam", box=RED if k % 2 == 0 else INK)

# ======================================================================== BRIDGE bars 54-61 (slow, cold, 2-bar lines)
trans(B(54), 0.6, "diag", 30, (0, 0, 0))
seq(54, [(0, Post(K("b01_alone", (0.5, 0.55), 1.0, z1=1.18), grade="desat")),
         (4, D(K("x_eyes_closed", (0.5, 0.74), 1.0, z1=1.15), "blue", 0.7))], end=8)
seq(56, [(0, K("b02_hand", (0.45, 0.5), 1.0, z1=1.15)),
         (4, K("b02_hand", (0.33, 0.38), 1.8, z1=2.6))], end=8)
seq(58, [(0, Post(K("e_back_a", (0.45, 0.5), 1.0, z1=1.15), grade="desat")),
         (4, D(K("r07_abyss", (0.5, 0.45), 1.0, z1=1.2), "blue", 0.6))], end=8)
seq(60, [(0, Spr(Grad((4, 8, 26), (0, 0, 0)), [Item("b03_selfcrown_ol", (0.5, 1.03), lambda lt, d: 0.9 + 0.1 * lt / d, 0, (0.5, 1.0))])),
         (4, Post(K("e_crown_a", (0.5, 0.5), 1.0, z1=1.4), bright=lambda lt, d: 0.5 + 0.5 * lt / d))], end=8)
for b in (54, 56, 58, 60):
    flash(B(b), 0.25, 0.4, (160, 200, 255))
ov(B(54), B(60), "dust", 0.35)
ov(B(56), B(58), "bubbles_small", 0.5)
for k, s in zip((0, 1, 2, 3, 3.5), (0.12, 0.18, 0.26, 0.38, 0.55)):
    flash(B(61, k), s, 0.08, (255, 230, 170))
tx(B(60), B(61) - 0.05, "深淵的盡頭", (0.82, 0.48), 120, "w", "genwan", vert=True, anim="sub", scrim=0.4,
   chars=[B(60) + i * 0.14 for i in range(5)])

# ======================================================================== VERSE RETURN bars 62-65
flash(B(62), 1.0, 0.3)
seq(62, [(0, K("x_pour", (0.45, 0.6), 1.0, z1=1.1)),
         (2, K("m_tray_a", (0.47, 0.45), 2.2), "p"),
         (3, K("m_tray_a", (0.5, 0.5), 1.0, z1=1.05), "f")])
tx(B(62, 2), B(63) - 0.04, "歡迎回家", (0.84, 0.47), 112, "k", "genwan", vert=True, box=IVORY, anim="pop",
   chars=[B(62, 2), B(62, 2.5), B(62, 3), B(62, 3.5)])
seq(63, [(0, Spr(K("x_pour", (0.5, 0.5), 1.2, blur=8), [Item("f01_morning_ol", (0.5, 1.02), 0.95, 0, (0.5, 1.0))]), "f"),
         (2, Spr(K("x_pour", (0.5, 0.5), 1.2, blur=8), [Item("f01_morning_ol", (0.5, 0.6), 2.6, 0, (0.49, 0.79))]), "P"),
         (3, D(K("s03_knife", (0.62, 0.38), 2.6), "red"), "fr p")])
seq(64, [(0, D(K("e_throne_a", (0.5, 0.5), 1.0, z1=1.06), "red", 0.6), "f"),
         (2, D(K("c41_kneel", (0.5, 0.85), 1.6), "mono"), "p"),
         (3, D(K("e_throne_a", (0.5, 0.47), 2.6), "red", 0.6), "p r")])
seq(65, [(0, K("f02_shh", (0.55, 0.55), 2.2), "f"),
         (1, K("f02_shh", (0.5, 0.5), 1.0, z1=1.08), "p"),
         (3, Card((0, 0, 0)))])
tx(B(65), B(65, 3) - 0.03, "噓", (0.13, 0.62), 300, "r", anim="pop")

# ======================================================================== FINAL CHORUS
chorus(66, "c")
ov(B(72), B(74), "fw_blacksky", 0.75)

# ======================================================================== OUTRO montage bars 74-81
mont = [("e_crown_b", (0.5, 0.45), "gold"), ("e_iai_b", (0.45, 0.4), "blue"), ("e_gun_b", (0.4, 0.5), "red"),
        ("e_throne_b", (0.5, 0.6), None), ("x_eyes_open", (0.5, 0.75), "blue"), ("e_snap_a", (0.45, 0.45), None),
        ("e_dash", (0.5, 0.5), "mono"), ("c02_cape", (0.5, 0.5), "red"), ("e_banner_bg", None, None),
        ("r09_point", (0.42, 0.4), None), ("x_point", (0.52, 0.6), "red"), ("e_walk_b", (0.5, 0.5), None),
        ("e_back_b", (0.4, 0.45), "blue"), ("x_hilt", (0.47, 0.55), "gold"), ("r03_rooftop", (0.47, 0.45), None),
        ("e_crown_b", (0.5, 0.6), "red")]
trans(B(74) - 0.05, 0.3, "strips", 24, RED)
i = 0
for bar in range(74, 78):
    items = []
    for bt in range(4):
        name, c, duo = mont[i % len(mont)]; i += 1
        if name == "e_banner_bg":
            sh = Spr(Card((150, 10, 26)), [Item("e_banner_ol", (0.5, 1.02), 0.95, 0, (0.5, 1.0))])
        else:
            z = 1.0 if bt % 2 == 0 else 2.2
            sh = K(name, c, z)
            if duo:
                sh = D(sh, duo, 0.85)
        fx = "F P" if bt == 0 else ("f p" if bt == 3 else "p")
        if bt == 2 and bar % 2 == 0:
            fx += " cR"
        items.append((bt, sh, fx))
    seq(bar, items)
step(B(76), B(78), 12)
seq(78, [(0, K("e_back_a", (0.45, 0.5), 1.0, z1=1.05), "F"),
         (2, K("e_back_b", (0.45, 0.5), 1.0, z1=1.08), "F P")], end=4)
seq(79, [(0, K("e_back_b", (0.37, 0.39), 2.6, z1=3.2), "p"),
         (2, Card((0, 0, 0)))], end=4)
seq(80, [(0, K("e_crown_b", (0.5, 0.5), 1.0, z1=1.15), "F P S")], end=8)
KOS.append(KO(B(80), B(80, 2), "深淵女皇", RED, 330, zoom=0.0))
KOS.append(KO(B(80, 2), B(81), "深淵女皇", (0, 0, 0), 330, zoom=0.25))
tx(B(81), DUR, "深淵女皇", (0.5, 0.5), 230, "w", accent=(3,), anim="pop", en="abyss empress", scrim=0.6)
ov(B(81), DUR, "fw_blacksky", 0.6, 3.0)
FADE = (B(81, 2), DUR)

# ======================================================================== lyric subtitles
LY = [(8, 10, "白天我端著紅茶"), (10, 12, "低頭說歡迎回家"), (12, 14, "圍裙口袋裡的刀"), (14, 16, "誰也沒發現它"),
      (16, 18, "等到鐘聲敲完"), (18, 20, "第十二下"), (20, 22, "白色蕾絲落下"), (22, 24, "黑色披風炸開了花"),
      (34, 35, "零點一到 整座城市換了模樣"), (35, 36, "霓虹熄滅 換我的旗幟在高處飄揚"),
      (36, 37, "刺客在屋頂 等我一個眼神的方向"), (37, 38, "子彈和玫瑰 都是我給你的獎賞"),
      (38, 39, "你說王座太冷 我說冷才夠漂亮"), (39, 40, "你說深淵太深 我就在深淵裡稱王"),
      (40, 41, "規則我來定 版圖我來畫上"), (41, 42, "今晚誰也別逃 這裡是我的主場"),
      (42, 43, "他們笑我 只是個拖地的小丫頭"), (43, 44, "不知道海底的王城 每盞燈都為我低頭"),
      (44, 45, "鯨歌響起 沉睡的騎士一個個抬頭"), (45, 46, "今夜開始 這片黑暗 歸我所有"),
      (54, 56, "曾經我也 抬頭等過"), (56, 58, "等誰把我 從深海帶走"), (58, 60, "後來才懂 沒人會回頭"),
      (60, 62, "那就讓我 成為深淵的盡頭"),
      (62, 63, "天亮我又是女僕 笑著說歡迎回家"), (63, 64, "圍裙上那抹紅 只是打翻的紅茶"),
      (64, 65, "昨夜誰在王座上 誰在下面掙扎"), (65, 66, "噓 別說出去 這是女皇的玩笑話")]
for b0, b1, line in LY:
    sub(B(b0), B(b1) - 0.06, line)
TL.sort(key=lambda x: x[0])
