"""粗略主旋律音高（自相關，人聲頻段 180–1000Hz）：python pitch_track.py song.mp3 t0 t1 [step]"""
import sys, subprocess
import numpy as np
sys.stdout.reconfigure(encoding="utf-8")
f, t0, t1 = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
step = float(sys.argv[4]) if len(sys.argv) > 4 else 0.43
sr = 16000
raw = subprocess.run(["ffmpeg", "-v", "quiet", "-ss", str(t0), "-t", str(t1 - t0), "-i", f, "-ac", "1", "-ar", str(sr),
                      "-af", "highpass=f=200,lowpass=f=1500", "-f", "s16le", "-"], capture_output=True).stdout
x = np.frombuffer(raw, np.int16).astype(np.float32)
NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "G#", "A", "Bb", "B"]
out = []
t = 0.0
while t + 0.06 < (t1 - t0):
    seg = x[int(t * sr):int((t + step) * sr)]
    best = []
    for k in range(0, len(seg) - 1024, 256):
        w = seg[k:k + 1024] * np.hanning(1024)
        ac = np.fft.irfft(np.abs(np.fft.rfft(w, 2048)) ** 2)[:1024]
        lo, hi = int(sr / 1000), int(sr / 180)
        if ac[0] <= 0: continue
        lag = lo + int(np.argmax(ac[lo:hi]))
        if ac[lag] / ac[0] > 0.45: best.append(sr / lag)
    if best:
        hz = float(np.median(best)); m = 69 + 12 * np.log2(hz / 440)
        out.append(f"{NAMES[int(round(m)) % 12]}{int(round(m)) // 12 - 1}")
    else:
        out.append("--")
    t += step
print(" ".join(out))
