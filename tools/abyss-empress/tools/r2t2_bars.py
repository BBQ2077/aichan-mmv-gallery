"""R2T2 逐小節辨識：每個 window = 2 小節、步進 1 小節（以 downbeat 對齊），輸出每小節聽到的字"""
import sys, json, base64, io, wave, subprocess, urllib.request
import numpy as np
sys.stdout.reconfigure(encoding="utf-8")
from opencc import OpenCC
cc = OpenCC("s2twp")
src, beats_json, out = sys.argv[1], sys.argv[2], sys.argv[3]
BASE = "http://127.0.0.1:18092"
marker = json.loads(urllib.request.urlopen(BASE + "/props").read())["media_marker"]
SR = 16000
pcm = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"],
                                   capture_output=True).stdout, np.int16)
B = json.load(open(beats_json))
beats, ph = B["beats"], B["downbeat_phase"]
downs = beats[ph::4]
def wav(seg):
    b = io.BytesIO()
    with wave.open(b, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(seg.tobytes())
    return b.getvalue()
def asr(a, b):
    seg = pcm[int(a * SR):int(b * SR)]
    prompt = (f"<|im_start|>system\n以下是一首中文歌曲的片段<|im_end|>\n<|im_start|>user\n{marker}<|im_end|>\n"
              f"<|im_start|>assistant\nlanguage Chinese<asr_text>")
    body = {"prompt": {"prompt_string": prompt, "multimodal_data": [base64.b64encode(wav(seg)).decode()]},
            "n_predict": 80, "temperature": 0, "cache_prompt": False}
    r = urllib.request.urlopen(urllib.request.Request(BASE + "/completion", json.dumps(body).encode(),
                                                      {"Content-Type": "application/json"}), timeout=120)
    t = json.loads(r.read().decode("utf-8", "replace")).get("content", "")
    return cc.convert(t.replace("<|im_end|>", "").split("|")[0].strip())
res = []
for i in range(len(downs) - 1):
    a = downs[i]
    b = downs[i + 1]
    t1 = asr(a, b)
    res.append({"bar": i, "t": round(a, 3), "end": round(b, 3), "text": t1})
    print(f"bar {i:3d} {a:7.2f}-{b:7.2f}  {t1}", flush=True)
json.dump(res, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
