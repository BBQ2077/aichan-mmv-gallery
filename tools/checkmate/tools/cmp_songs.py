import json, os, re, sys, subprocess
import numpy as np
sys.stdout.reconfigure(encoding="utf-8")
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..") + "/"

def pcm(path):
    raw = subprocess.run(["ffmpeg", "-v", "quiet", "-i", path, "-ac", "1", "-ar", "8000", "-f", "s16le", "-"],
                         capture_output=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768

for s in sys.argv[1:]:
    b = json.load(open(R + f"analysis/beats_{s}.json"))
    x = pcm(R + f"music/song_{s}.mp3")
    db = b.get("downbeats") or b["beats"][b.get("downbeat_phase", 0)::4]
    rms = []
    for i in range(len(db) - 1):
        seg = x[int(db[i] * 8000):int(db[i + 1] * 8000)]
        rms.append(20 * np.log10(np.sqrt((seg ** 2).mean()) + 1e-9))
    rms = np.array(rms)
    line = "".join(" .:-=+*#%@"[min(9, max(0, int((v - rms.max() + 18) / 2)))] for v in rms)
    print(f"{s}: bars={len(rms)} range={rms.max()-rms.min():.1f}dB")
    print("   ", line)
    # score: rap density
    sc = open(R + f"music/score_{s}.abc", encoding="utf-8").read().split("\n")
    sec = None; out = []
    for i, l in enumerate(sc):
        if l.startswith("% "): sec = l[2:]
        if l.strip() == "V: Vocal" and i + 1 < len(sc):
            body = re.sub(r'"[^"]*"', "", sc[i + 1])
            notes = re.findall(r"[a-gA-G][,']*", body)
            bars = body.count("|")
            pitches = len(set(n.lower() for n in notes))
            out.append(f"{sec[:3]}:{len(notes)/max(bars,1):.0f}/{pitches}")
    print("    vocal notes/bar/pitches:", " ".join(out))
