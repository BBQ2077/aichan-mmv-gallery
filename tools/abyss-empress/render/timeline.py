"""深淵女皇 timeline: shots, effects and text keyed to bars (B(n, beat))."""
import math
from engine import B, BL, DUR, KB, Grad, Spr, Item, Panels, Steps, PetalSys, clamp, EASE

TL, FL, PU, SH, RG, SL, OV, PE, TX, DK = [], [], [], [], [], [], [], [], [], []


def cut(t0, t1, shot):
    TL.append((t0, t1, shot))


def flash(t, s=0.9, d=0.25, c=(255, 255, 255), rise=0.0):
    FL.append((t, s, d, c, rise))


def punch(t, a=0.06, d=0.18):
    PU.append((t, a, d))


def shake(t, a=22, d=0.35):
    SH.append((t, a, d))


def rgb(t, px=14, d=0.18):
    RG.append((t, px, d))


def slash(t, ang=-22, d=0.32, c=(140, 210, 255), off=0.0):
    SL.append((t, ang, d, c, off))


def ov(t0, t1, name, op=0.7, src=0.0):
    OV.append((t0, t1, name, op, src))


def petals(t0, t1, rate=8, seed=1):
    PE.append(PetalSys(t0, t1, rate, seed))


def txt(t0, t1, text, style="stamp", pos=(0.5, 0.5), size=170):
    TX.append((t0, t1, text, style, pos, size))


def sub(t0, t1, text):
    TX.append((t0, t1, text, "sub", (0.5, 0.905), 56))


def dark(t0, t1, v0, v1):
    DK.append((t0, t1, v0, v1))


def subline(n0, n1, line):
    """split a lyric line at the space into halves over bars n0..n1"""
    parts = line.split(" ")
    if len(parts) == 1:
        sub(B(n0), B(n1) - 0.05, line); return
    k = len(parts) // 2
    mid = (n0 + n1) / 2
    sub(B(n0), B(mid) - 0.05, " ".join(parts[:k]))
    sub(B(mid), B(n1) - 0.05, " ".join(parts[k:]))


# ---------- reusable shots ----------
def slam_h(h0, amp=0.7, t=0.15):
    return lambda lt, dur: h0 * (1 + amp * max(0.0, 1 - lt / t) ** 2)


def crown_slam(bg=None, h=0.9, rot=-20):
    return Spr(bg or Grad((14, 26, 70), (0, 0, 8)),
               [Item("obj_crown_ol", (0.5, 0.52), slam_h(h), lambda lt, d: rot + 2 * math.sin(lt * 3))])


def feet_steps(n):
    parts = []
    for k in range(4):
        c = (0.42, 0.64) if k % 2 == 0 else (0.57, 0.64)
        parts.append((B(n, k) - B(n), KB("c05_feet", c, 2.1, c, 2.25)))
    return Steps(parts)


def chorus_stamps(n, words, styles=None):
    pos = [(0.5, 0.2), (0.5, 0.2), (0.5, 0.8), (0.5, 0.5), (0.5, 0.5), (0.5, 0.5), (0.5, 0.5), (0.5, 0.5)]
    for i, w in enumerate(words):
        if not w:
            continue
        st = styles[i] if styles else "stamp"
        txt(B(n + i), B(n + i + 1) - 0.04, w, st, pos[i] if i > 1 else pos[i], 190)


def beat_punches(n0, n1, a=0.022):
    for n in range(n0, n1):
        for k in range(4):
            punch(B(n, k), a * (1.8 if k == 0 else 1.0), 0.13)


# ====================== INTRO (0 - B8) ======================
cut(0, B(1), KB("c04_eyes", (0.30, 0.45), 1.6, (0.30, 0.43), 1.75, ease="lin",
                bright=lambda lt, d: 0.08 + 0.6 * clamp(lt / d) ** 2))
ov(0, B(3), "smoke1", 0.45)
flash(B(1), 0.5, 0.4, (90, 160, 255))
cut(B(1), B(3), KB("c06_throne", (0.49, 0.45), 1.5, (0.49, 0.35), 1.15, ease="io", bright=(0.25, 0.7, 2.5)))
ov(B(1), B(5), "dust", 0.7)
cut(B(3), B(5), Spr(KB("c06_throne", (0.49, 0.4), 1.15, (0.49, 0.4), 1.05, blur=10, bright=(0.3, 0.3, 1)),
                    [Item("obj_crown_ol", (0.5, 0.36), lambda lt, d: 0.34 + 0.03 * lt / d, -8)]))
ov(B(3), B(5), "leak_blue", 0.55)
txt(B(3), B(4, 3), "深淵女皇", "title", (0.5, 0.62), 210)
txt(B(3, 2), B(4, 3), "ABYSS  EMPRESS", "small", (0.5, 0.8), 54)
flash(B(3), 0.7, 0.3)
dark(B(4, 2), B(5), 1.0, 0.15)
# drop montage
flash(B(5), 1.0, 0.25)
cut(B(5), B(5, 2), crown_slam(rot=-18))
cut(B(5, 2), B(6), KB("c02_cape", (0.41, 0.38), 1.7, (0.41, 0.38), 1.55))
cut(B(6), B(6, 2), KB("r03_rooftop", (0.5, 0.42), 1.35, (0.5, 0.40), 1.5))
cut(B(6, 2), B(7), KB("c05_feet", (0.5, 0.6), 1.6, (0.5, 0.6), 1.75))
ov(B(5), B(7), "sparks_fire", 0.8)
for k in (0, 2, 4, 6):
    shake(B(5, k), 18, 0.25)
rgb(B(6, 2))
# door: push into the glowing seam, white flash
cut(B(7), B(8), KB("door", (0.5, 0.5), 1.0, (0.5, 0.52), 2.6, ease="in"))
ov(B(7), B(8), "dust", 0.6)
flash(B(8), 1.0, 0.45, rise=0.45)

# ====================== VERSE 1 (B8 - B24) ======================
cut(B(8), B(9), KB("s01_tea", (0.5, 0.74), 2.3, (0.5, 0.72), 2.05, grade="warm"))
cut(B(9), B(10), KB("s01_tea", (0.5, 0.33), 1.75, (0.5, 0.33), 1.6, grade="warm"))
cut(B(10), B(11), KB("s02_bow", (0.40, 0.52), 1.15, (0.40, 0.5), 1.35, grade="warm"))
cut(B(11), B(12), KB("s02_bow", (0.39, 0.40), 1.9, (0.39, 0.40), 2.05, grade="warm"))
ov(B(8), B(12), "leak_warm", 0.5)
ov(B(11), B(12), "glitter_gold", 0.55)
txt(B(11), B(12) - 0.05, "歡迎回家", "pink", (0.72, 0.42), 150)
subline(8, 12, "白天我端著紅茶 低頭說歡迎回家")

cut(B(12), B(13), KB("s03_knife", (0.5, 0.5), 1.1, (0.5, 0.5), 1.25, grade="dusk"))
cut(B(13), B(14), KB("s03_knife", (0.60, 0.36), 2.0, (0.60, 0.36), 2.4, grade="dusk"))
slash(B(13, 2), -32); flash(B(13, 2), 0.45, 0.15, (160, 220, 255)); shake(B(13, 2), 14, 0.25)
cut(B(14), B(15), Panels("2d", [(KB("s02_bow", (0.39, 0.42), 1.6, grade="warm"), 0),
                                 (KB("s03_knife", (0.60, 0.36), 2.4, grade="dusk"), B(14, 2) - B(14))]))
slash(B(14, 2), 60, 0.3)
cut(B(15), B(16), Spr(Grad((70, 0, 14), (0, 0, 0)),
                      [Item("maid_chibi_ol", (0.5, 0.56), slam_h(0.95, 0.25), 0)], grade="red"))
slash(B(15), -18); slash(B(15, 2), 25); rgb(B(15), 18, 0.25); shake(B(15), 16)
subline(12, 16, "圍裙口袋裡的刀 誰也沒發現它")

# clock
swing = lambda t0: (lambda lt, d: 26 * math.cos(math.pi * lt / (2 * BL)))
cut(B(16), B(18), Spr(KB("city_night", (0.5, 0.5), 1.15, (0.5, 0.5), 1.25, bright=(0.55, 0.55, 1), blur=3),
                      [Item("obj_clock_ol", (0.5, -0.02), 1.0, swing(B(16)), anchor=(0.5, 0.0))]))
cut(B(18), B(20), Spr(Grad((10, 14, 40), (0, 0, 0)),
                      [Item("obj_clock_ol", (0.5, 0.5), lambda lt, d: 1.5 + 1.2 * EASE["in"](clamp(lt / d)),
                            lambda lt, d: 6 * math.cos(math.pi * lt / (2 * BL)), anchor=(0.5, 0.36))]))
ov(B(16), B(20), "smoke_soft", 0.45)
for k in range(8):
    flash(B(18, k), 0.18 + 0.05 * k, 0.12, (200, 220, 255))
    punch(B(18, k), 0.035, 0.12)
txt(B(19), B(19, 3), "第十二下", "stamp", (0.5, 0.78), 170)
dark(B(19, 3), B(20), 1.0, 0.2)
subline(16, 20, "等到鐘聲敲完 第十二下")

# lace falls, cape bursts
cut(B(20), B(21), Spr(KB("city_day", (0.5, 0.5), 1.1, (0.5, 0.45), 1.2, grade="warm", blur=6),
                      [Item("maid_chibi_ol", (0.5, 0.55), 0.92)]))
cut(B(21), B(22), Panels("2d", [(Spr(KB("city_day", (0.5, 0.5), 1.2, grade="warm", blur=6),
                                     [Item("maid_chibi_ol", (0.5, 0.56), 0.92)]), 0),
                                (Spr(KB("city_night", (0.5, 0.5), 1.2, blur=6),
                                     [Item("empress_chibi_ol", (0.5, 0.56), 0.92)]), B(21, 2) - B(21))]))
petals(B(20), B(24), 9, 3)
cut(B(22), B(24), KB("s05_transform", (0.5, 0.45), 1.4, (0.5, 0.5), 1.02))
flash(B(22), 1.0, 0.3); shake(B(22), 26, 0.45); rgb(B(22), 20, 0.25)
ov(B(22), B(24), "fw_blacksky", 1.0)
ov(B(22), B(24), "fw_sparks", 0.45)
for k in range(1, 8):
    punch(B(22, k), 0.03, 0.12)
subline(20, 24, "白色蕾絲落下 黑色披風炸開了花")

# build bar 24
cut(B(24), B(25), Spr(Grad((6, 10, 30), (0, 0, 0)),
                      [Item("obj_crown_ol", lambda lt, d: (0.5, -0.25 + 0.72 * EASE["out"](clamp(lt / d))),
                            0.45, lambda lt, d: -200 * (1 - EASE["out"](clamp(lt / d))) - 20)]))
ov(B(24), B(25), "lum_particles", 0.6)
flash(B(25), 1.0, 0.3, rise=0.35)


# ====================== CHORUS builder ======================
def chorus(n, p2, p3, b28, b29, b30, end, words):
    cut(B(n), B(n + 3), Panels("3c", [(crown_slam(h=0.82), 0), (p2, B(n + 1) - B(n)), (p3, B(n + 2) - B(n))]))
    cut(B(n + 3), B(n + 4), b28)
    cut(B(n + 4), B(n + 5), b29)
    cut(B(n + 5), B(n + 6), b30)
    cut(B(n + 6), B(n + 7), feet_steps(n + 6))
    cut(B(n + 7), B(n + 8), end)
    shake(B(n), 24, 0.35); flash(B(n + 1), 0.5, 0.15); flash(B(n + 2), 0.5, 0.15)
    ov(B(n), B(n + 4), "gold_particles", 0.22)
    ov(B(n + 4), B(n + 5), "lightning2", 0.8)
    flash(B(n + 4, 2), 0.35, 0.2, (100, 170, 255))
    for k in range(4):
        slash(B(n + 5, k), [-25, 35, -60, 10][k], 0.28, (150, 215, 255) if k % 2 else (255, 255, 255))
        shake(B(n + 5, k), 12, 0.2)
    rgb(B(n + 5, 2))
    ov(B(n + 6), B(n + 8), "sparks_fall", 0.4)
    ov(B(n + 7), B(n + 8), "glitter_gold", 0.35)
    flash(B(n + 7), 0.9, 0.3)
    beat_punches(n, n + 8)
    pos = [(0.66, 0.2), (0.66, 0.8), (0.66, 0.75), (0.5, 0.5), (0.5, 0.75), (0.5, 0.78), (0.5, 0.22), (0.5, 0.8)]
    sty = ["stamp", "stamp", "white", "stamp", "white", "red", "stamp", "stamp"]
    for i, w in enumerate(words):
        if w:
            txt(B(n + i), B(n + i + 1) - 0.04, w, sty[i], pos[i], 190 if i != 7 else 200)


chorus(25,
       KB("c02_cape", (0.42, 0.42), 1.35, (0.42, 0.42), 1.5),
       KB("c03_city_part", (0.5, 0.45), 1.25, (0.5, 0.4), 1.4),
       KB("c03_city_part", (0.5, 0.45), 1.0, (0.5, 0.25), 1.8, ease="in"),
       KB("c04_eyes", (0.30, 0.43), 1.55, (0.30, 0.43), 1.7, bright=(0.0, 1.15, BL * 1.5)),
       KB("r04_eye", (0.56, 0.52), 1.45, (0.56, 0.54), 1.7),
       KB("c06_throne", (0.49, 0.38), 1.7, (0.49, 0.45), 1.05),
       ["王冠戴上", "披風一甩", "整座城市", "為我讓開", "地下世界", "誰在主宰", "深淵女皇", "歸來"])

# break bar 33: clock spin
cut(B(33), B(34), Spr(Grad((4, 6, 20), (0, 0, 0)),
                      [Item("obj_clock_ol", (0.5, 0.5), lambda lt, d: 0.5 + 1.4 * EASE["in"](clamp(lt / d)),
                            lambda lt, d: -720 * EASE["in"](clamp(lt / d)), anchor=(0.5, 0.36))]))
ov(B(33), B(34), "smoke1", 0.4)
rgb(B(34), 24, 0.3); flash(B(34), 0.8, 0.2)

# ====================== RAP (B34 - B42) ======================
RAP = ["零點一到 整座城市換了模樣", "霓虹熄滅 換我的旗幟在高處飄揚", "刺客在屋頂 等我一個眼神的方向",
       "子彈和玫瑰 都是我給你的獎賞", "你說王座太冷 我說冷才夠漂亮", "你說深淵太深 我就在深淵裡稱王",
       "規則我來定 版圖我來畫上", "今晚誰也別逃 這裡是我的主場"]
for i, l in enumerate(RAP):
    sub(B(34 + i), B(35 + i) - 0.05, l)
cut(B(34), B(35), Panels("dn", [(KB("city_day", (0.5, 0.5), 1.05, (0.5, 0.5), 1.12), 0),
                                (KB("city_night", (0.5, 0.5), 1.05, (0.5, 0.5), 1.12), B(34, 2) - B(34))], full=True))
flash(B(34, 2), 0.6, 0.2, (120, 150, 255)); shake(B(34, 2), 14, 0.25)
ov(B(34, 2), B(35, 1), "neon_sparkles", 0.9)
neon_off = lambda lt, d: 1.0 if lt < BL else (0.35 if int(lt * 20) % 3 else 0.8)
cut(B(35), B(35, 2), KB("city_night", (0.5, 0.45), 1.2, (0.5, 0.45), 1.3, bright=neon_off))
cut(B(35, 2), B(36), Spr(KB("city_night", (0.5, 0.4), 1.3, grade="night", bright=(0.6, 0.6, 1)),
                         [Item("obj_flag_ol", (0.5, 0.5), 0.82, 0, wave=True)]))
cut(B(36), B(36, 2), KB("r03_rooftop", (0.5, 0.42), 1.2, (0.5, 0.40), 1.45))
cut(B(36, 2), B(37), KB("r04_eye", (0.58, 0.57), 2.4, (0.58, 0.57), 2.6))
flash(B(36, 2), 0.5, 0.15, (150, 200, 255))
cut(B(37), B(38), Spr(Grad((60, 0, 12), (0, 0, 0)),
                      [Item("obj_rose_bullet_ol", lambda lt, d: (0.5 + 0.7 * (1 - EASE["out"](clamp(lt / 0.3))), 0.5),
                            0.42, -8)]))
ov(B(37), B(38), "red_particles", 0.8)
flash(B(37, 2), 0.5, 0.15, (255, 120, 120)); shake(B(37, 2), 14, 0.2)
cut(B(38), B(38, 2), KB("r06_ice_throne", (0.5, 0.5), 1.05, (0.5, 0.5), 1.25, grade="cold"))
cut(B(38, 2), B(39), Spr(KB("r06_ice_throne", (0.5, 0.55), 1.3, grade="cold"),
                         [Item("empress_chibi_ol", (0.5, 0.6), slam_h(0.7, 0.3))]))
ov(B(38), B(39), "leak_crystal", 0.3)
cut(B(39), B(40), KB("r07_abyss", (0.5, 0.3), 1.7, (0.5, 0.45), 1.0, grade="cold"))
ov(B(39), B(40), "bubbles_small", 0.5)
cut(B(40), B(41), KB("r08_map", (0.3, 0.45), 1.25, (0.5, 0.62), 1.7))
ov(B(40), B(41), "smoke_soft", 0.35)
cut(B(41), B(41, 2), KB("r09_point", (0.42, 0.45), 1.2, (0.42, 0.45), 1.35))
cut(B(41, 2), B(42), KB("r09_point", (0.42, 0.33), 2.0, (0.42, 0.33), 2.2))
ov(B(41), B(42), "sparks_fire", 0.7)
shake(B(41, 2), 22, 0.3); flash(B(41, 2), 0.5, 0.15)
for n in range(34, 42):
    punch(B(n), 0.05); punch(B(n, 2), 0.03)

# ====================== VERSE 2 (B42 - B46) ======================
V2 = ["他們笑我 只是個拖地的小丫頭", "不知道海底的王城 每盞燈都為我低頭",
      "鯨歌響起 沉睡的騎士一個個抬頭", "今夜開始 這片黑暗 歸我所有"]
for i, l in enumerate(V2):
    sub(B(42 + i), B(43 + i) - 0.05, l)
cut(B(42), B(43), KB("v31_mop", (0.5, 0.5), 1.1, (0.5, 0.45), 1.3, grade="desat"))
cut(B(43), B(44), KB("v32_sea_city", (0.5, 0.35), 1.35, (0.5, 0.45), 1.05))
ov(B(43), B(44), "bubbles_small", 0.55); ov(B(43), B(44), "leak_blue", 0.45)
cut(B(44), B(45), KB("v34_knights", (0.5, 0.5), 1.0, (0.5, 0.5), 1.2, bright=(0.3, 1.1, BL * 4)))
for k in range(4):
    flash(B(44, k), 0.25, 0.12, (120, 180, 255))
cut(B(45), B(46), KB("c06_throne", (0.49, 0.45), 1.0, (0.49, 0.38), 1.35))
ov(B(45), B(46), "gold_particles", 0.22)
flash(B(46), 1.0, 0.3, rise=0.3)
for n in range(42, 46):
    punch(B(n), 0.05)

# ====================== CHORUS 2 (B46 - B54) ======================
chorus(46,
       KB("s05_transform", (0.5, 0.45), 1.3, (0.5, 0.45), 1.45),
       KB("c03_city_part", (0.5, 0.45), 1.25, (0.5, 0.4), 1.4, flip=True),
       Panels("2d", [(KB("c03_city_part", (0.5, 0.4), 1.3), 0), (KB("v34_knights", (0.5, 0.5), 1.2), BL * 2)]),
       KB("v32_sea_city", (0.5, 0.4), 1.3, (0.5, 0.3), 1.5, bright=(0.0, 1.1, BL * 1.5)),
       KB("c04_eyes", (0.30, 0.43), 1.6, (0.30, 0.43), 1.8),
       KB("c41_kneel", (0.5, 0.3), 1.6, (0.5, 0.5), 1.0),
       ["王冠戴上", "披風一甩", "整座城市", "為我讓開", "深海之下", "誰在主宰", "深淵女皇", ""])
ov(B(53), B(54), "fw_large", 0.8)
txt(B(53), B(53, 1) - 0.03, "跪下", "red", (0.3, 0.75), 200)
txt(B(53, 1), B(53, 2) - 0.03, "跪下", "red", (0.7, 0.75), 200)
txt(B(53, 2), B(54) - 0.05, "不准抬頭", "red", (0.5, 0.75), 200)
shake(B(53, 1), 18, 0.2); shake(B(53, 2), 26, 0.3)

# ====================== BRIDGE (B54 - B62) ======================
BR = ["曾經我也 抬頭等過", "等誰把我 從深海帶走", "後來才懂 沒人會回頭", "那就讓我 成為深淵的盡頭"]
for i, l in enumerate(BR):
    subline(54 + 2 * i, 56 + 2 * i, l)
cut(B(54), B(56), KB("b01_alone", (0.5, 0.55), 1.0, (0.5, 0.6), 1.3, ease="lin", grade="desat"))
cut(B(56), B(58), KB("b02_hand", (0.5, 0.62), 1.3, (0.48, 0.4), 1.1, ease="io", grade="desat"))
cut(B(58), B(60), KB("r06_ice_throne", (0.5, 0.5), 1.35, (0.5, 0.5), 1.05, ease="lin", grade="desat",
                     bright=(0.6, 0.6, 1)))
cut(B(60), B(62), Spr(Grad((8, 14, 40), (0, 0, 0)),
                      [Item("b03_selfcrown_ol", (0.5, 0.54), lambda lt, d: 0.84 + 0.1 * lt / d)],
                      bright=lambda lt, d: 0.5 + 0.6 * clamp(lt / d)))
ov(B(54), B(60), "dust", 0.6); ov(B(54), B(58), "bubbles_small", 0.4)
ov(B(56), B(58), "leak_crystal", 0.22)
ov(B(60), B(62), "lum_particles", 0.3); ov(B(60), B(62), "leak_warm", 0.4)
flash(B(54), 0.4, 0.5, (40, 60, 120))
for k in range(4):
    flash(B(61, k), 0.15 + 0.12 * k, 0.15, (255, 240, 200))
flash(B(62), 1.0, 0.4, rise=0.3)

# ====================== VERSE RETURN (B62 - B66) ======================
FR = ["天亮我又是女僕 笑著說歡迎回家", "圍裙上那抹紅 只是打翻的紅茶",
      "昨夜誰在王座上 誰在下面掙扎", "噓 別說出去 這是女皇的玩笑話"]
for i, l in enumerate(FR):
    sub(B(62 + i), B(63 + i) - 0.05, l)
cut(B(62), B(63), Spr(KB("city_day", (0.5, 0.5), 1.15, grade="warm", blur=8),
                      [Item("f01_morning_ol", (0.5, 0.54), slam_h(0.9, 0.15))]))
ov(B(62), B(64), "leak_warm", 0.5)
cut(B(63), B(63, 2), Spr(KB("city_day", (0.5, 0.5), 1.3, grade="warm", blur=10),
                         [Item("f01_morning_ol", (0.5, 0.5), lambda lt, d: 2.3 + 0.2 * lt / d, anchor=(0.49, 0.79))]))
cut(B(63, 2), B(64), KB("s01_tea", (0.5, 0.74), 2.2, (0.5, 0.74), 2.4, grade="warm"))
cut(B(64), B(65), Panels("2d", [(KB("c06_throne", (0.49, 0.4), 1.4, grade="night"), 0),
                                (KB("c41_kneel", (0.5, 0.6), 1.4), B(64, 2) - B(64))]))
ov(B(64), B(64) + 0.25, "static", 0.3); rgb(B(64), 20, 0.25); rgb(B(64, 2))
cut(B(65), B(66), KB("f02_shh", (0.5, 0.48), 1.15, (0.5, 0.5), 1.45, grade="warm"))
txt(B(65), B(65, 2), "噓", "white", (0.16, 0.3), 220)
ov(B(65), B(66), "glitter_gold", 0.4)
flash(B(66), 1.0, 0.3, rise=0.25)
for n in range(62, 66):
    punch(B(n), 0.05)

# ====================== FINAL CHORUS (B66 - B74) ======================
FC = [("王冠戴上", Steps([(0, crown_slam(h=0.95, rot=15)),
                         (BL * 2, Spr(KB("c06_throne", (0.49, 0.45), 1.2, blur=6, bright=(0.5, 0.5, 1)),
                                      [Item("empress_chibi_ol", (0.5, 0.55), slam_h(0.95, 0.3))]))])),
      ("披風一甩", Steps([(0, KB("c02_cape", (0.42, 0.45), 1.5, (0.42, 0.45), 1.6)),
                       (BL * 2, KB("s05_transform", (0.5, 0.45), 1.3, (0.5, 0.45), 1.15))])),
      ("整座城市", Panels("dn", [(KB("city_day", (0.5, 0.5), 1.1), 0), (KB("city_night", (0.5, 0.5), 1.1), BL * 2)], full=True)),
      ("為我讓開", KB("c03_city_part", (0.5, 0.45), 1.0, (0.5, 0.25), 1.8, ease="in")),
      ("地下世界", KB("c04_eyes", (0.30, 0.43), 1.55, (0.30, 0.43), 1.7, bright=(0.0, 1.15, BL * 1.5))),
      ("誰在主宰", KB("r09_point", (0.42, 0.4), 1.4, (0.42, 0.35), 1.7)),
      ("深淵女皇", feet_steps(72)),
      ("歸來", KB("c06_throne", (0.49, 0.38), 1.7, (0.49, 0.45), 1.02))]
sty = ["stamp", "stamp", "white", "stamp", "white", "red", "stamp", "stamp"]
pos = [(0.5, 0.2), (0.5, 0.8), (0.5, 0.5), (0.5, 0.5), (0.5, 0.75), (0.5, 0.78), (0.5, 0.22), (0.5, 0.8)]
for i, (w, sh) in enumerate(FC):
    n = 66 + i
    cut(B(n), B(n + 1), sh)
    txt(B(n), B(n + 1) - 0.04, w, sty[i], pos[i], 200)
    flash(B(n), 0.45, 0.15)
for k in range(4):
    slash(B(71, k), [-25, 35, -60, 10][k], 0.28); shake(B(71, k), 12, 0.2)
flash(B(66, 2), 0.6, 0.15); flash(B(67, 2), 0.6, 0.15); flash(B(68, 2), 0.6, 0.2, (120, 150, 255))
shake(B(66), 26, 0.4); shake(B(66, 2), 20, 0.3)
ov(B(66), B(68), "fw_blacksky", 0.9); ov(B(66), B(70), "gold_particles", 0.22)
ov(B(68, 2), B(69), "neon_sparkles", 0.8)
ov(B(70), B(71), "lightning2", 0.8)
ov(B(72), B(74), "fw_large", 0.85); ov(B(73), B(74), "fw_sparks", 0.45)
rgb(B(70)); rgb(B(72))
beat_punches(66, 74, 0.026)

# ====================== OUTRO (B74 - end) ======================
cut(B(74), B(75), Panels("3c", [(KB("s02_bow", (0.4, 0.45), 1.5, grade="warm"), 0),
                                (KB("s05_transform", (0.5, 0.4), 1.3), BL),
                                (KB("c06_throne", (0.49, 0.4), 1.3), BL * 2)]))
cut(B(75), B(76), KB("v32_sea_city", (0.5, 0.3), 1.5, (0.5, 0.45), 1.05))
ov(B(75), B(76), "bubbles_small", 0.5)
cut(B(76), B(76, 2), KB("r03_rooftop", (0.5, 0.42), 1.2, (0.5, 0.4), 1.35))
cut(B(76, 2), B(77), KB("r04_eye", (0.58, 0.57), 2.3, (0.58, 0.57), 2.5))
cut(B(77), B(78), KB("c41_kneel", (0.5, 0.35), 1.5, (0.5, 0.5), 1.0))
ov(B(77), B(78), "fw_blast", 0.9)
cut(B(78), B(79), Spr(KB("city_night", (0.5, 0.4), 1.2, grade="night"),
                      [Item("obj_flag_ol", (0.5, 0.5), 0.82, 0, wave=True)]))
ov(B(78), B(79), "neon_sparkles", 0.8)
cut(B(79), B(80), Spr(Grad((20, 30, 80), (0, 0, 10)),
                      [Item("empress_chibi_ol", (0.5, 0.55), slam_h(0.92, 0.3))]))
petals(B(79), B(81), 10, 7)
ov(B(79), B(80), "fw_blacksky", 0.9)
cut(B(80), DUR + 0.5, KB("f02_shh", (0.5, 0.5), 1.05, (0.5, 0.48), 1.35, ease="lin", grade="warm"))
txt(B(80), DUR - 0.3, "深淵女皇", "title", (0.8, 0.86), 140)
ov(B(80), DUR, "glitter_gold", 0.45)
dark(B(81, 2), DUR, 1.0, 0.0)
for n in range(74, 82):
    flash(B(n), 0.5, 0.15); shake(B(n), 14, 0.25)
beat_punches(74, 81, 0.022)

TL.sort(key=lambda x: x[0])
