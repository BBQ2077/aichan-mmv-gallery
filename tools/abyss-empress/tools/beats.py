"""節拍分析：spectral-flux onset + Ellis DP beat tracking + 小節相位 + 能量曲線 → beats.json + 波形圖"""
import sys, json, subprocess
import numpy as np
from PIL import Image, ImageDraw

src, out_json, out_png = sys.argv[1], sys.argv[2], sys.argv[3]
BPM0 = float(sys.argv[4]) if len(sys.argv) > 4 else 140.0
SR = 22050
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                     capture_output=True).stdout
x = np.frombuffer(raw, np.float32)
dur = len(x) / SR
N, H = 2048, 256
fps = SR / H
nfr = 1 + (len(x) - N) // H
win = np.hanning(N).astype(np.float32)
frames = np.lib.stride_tricks.as_strided(x, (nfr, N), (x.strides[0] * H, x.strides[0]))
S = np.abs(np.fft.rfft(frames * win, axis=1))
freqs = np.fft.rfftfreq(N, 1 / SR)
L = np.log1p(100 * S)
flux = np.maximum(0, np.diff(L, axis=0, prepend=L[:1]))
def band(lo, hi):
    m = (freqs >= lo) & (freqs < hi)
    return flux[:, m].sum(1)
on_all = flux.sum(1)
on_low = band(30, 150)
on_mid = band(1500, 8000)
def norm(v):
    v = v - np.convolve(v, np.ones(32) / 32, mode="same")
    v = np.maximum(v, 0)
    return v / (v.std() + 1e-9)
oe = norm(on_all)
# tempo refine near BPM0 by autocorrelation
ac = np.correlate(oe, oe, mode="full")[len(oe) - 1:]
best, bestv = BPM0, -1
for bpm in np.arange(BPM0 - 6, BPM0 + 6, 0.05):
    lag = 60 / bpm * fps
    v = sum(np.interp(lag * k, np.arange(len(ac)), ac) for k in (1, 2, 4, 8))
    if v > bestv:
        best, bestv = bpm, v
period = 60 / best * fps
# Ellis DP
alpha = 100.0
score = oe.copy().astype(np.float64)
back = -np.ones(len(oe), int)
lo, hi = int(round(period * 0.5)), int(round(period * 2))
for t in range(hi, len(oe)):
    prev = np.arange(t - hi, t - lo)
    pen = -alpha * np.log((t - prev) / period) ** 2
    cand = score[prev] + pen
    k = np.argmax(cand)
    score[t] = oe[t] + cand[k]
    back[t] = prev[k]
t = int(np.argmax(score[-int(period * 2):])) + len(score) - int(period * 2)
beats = []
while t >= 0:
    beats.append(t)
    t = back[t]
beats = np.array(beats[::-1])
bt = beats / fps
# downbeat phase: the beat index mod 4 with strongest low-band onset
low_n = norm(on_low)
def at(v, fr):
    return np.array([v[max(0, f - 2):f + 3].max() for f in fr])
kick = at(low_n, beats)
snare = at(norm(on_mid), beats)
phase = int(np.argmax([kick[p::4].mean() for p in range(4)]))
# RMS energy per beat
rms = np.sqrt(np.convolve(x.astype(np.float64) ** 2, np.ones(SR // 10) / (SR // 10), mode="same"))
e_beat = np.array([rms[int(a * SR):int(b * SR)].mean() if b > a else 0 for a, b in zip(bt, np.append(bt[1:], dur))])
lowE = S[:, freqs < 150].sum(1)
low_beat = np.array([lowE[f:f + int(period)].mean() for f in beats])
res = {"duration": dur, "bpm": float(best), "beats": bt.round(4).tolist(), "downbeat_phase": phase,
       "kick": kick.round(3).tolist(), "snare": snare.round(3).tolist(),
       "energy": (e_beat / e_beat.max()).round(3).tolist(), "low": (low_beat / low_beat.max()).round(3).tolist()}
json.dump(res, open(out_json, "w"), indent=0)
print(f"dur {dur:.2f}s  bpm {best:.2f}  beats {len(bt)}  first {bt[:4].round(3)}  downbeat phase {phase}")
iv = np.diff(bt)
print(f"beat interval mean {iv.mean():.4f} std {iv.std():.4f} min {iv.min():.3f} max {iv.max():.3f}")
# image: energy + low per second
W, Hh = 2400, 500
im = Image.new("RGB", (W, Hh), (15, 15, 25))
d = ImageDraw.Draw(im)
px = lambda s: int(s / dur * W)
env = rms / rms.max()
step = len(x) // W
for i in range(W):
    v = env[i * step]
    d.line([(i, Hh // 2 - v * 200), (i, Hh // 2 + v * 200)], fill=(80, 140, 220))
for i, b in enumerate(bt):
    if (i - phase) % 16 == 0:
        d.line([(px(b), 0), (px(b), Hh)], fill=(255, 200, 0))
for s in range(0, int(dur), 10):
    d.text((px(s) + 2, 2), f"{s}", fill=(255, 255, 255))
for i, b in enumerate(bt):
    d.rectangle([px(b), Hh - 40 * res["low"][i], px(b) + 2, Hh], fill=(220, 60, 60))
im.save(out_png)
