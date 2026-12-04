"""R2T2 轉錄一般語音（旁白、講解影片）：在最安靜處切成 8～18 秒的片段，逐段辨識。
usage: python r2t2_speech.py in.(mp4|wav|m4a) out.txt [--port 18092]
自己開 llama-server（18092），跑完關掉。輸出每行「[mm:ss.s] 文字」。
"""
import argparse, base64, io, json, os, subprocess, sys, time, urllib.request, wave
import numpy as np

sys.stdout.reconfigure(encoding="utf-8")
LLAMA = os.environ.get("LLAMA_DIR", "llama")          # llama-server.exe 所在資料夾
WDIR = os.environ.get("ASR_DLL_PATH", LLAMA)          # GPU 執行期 DLL 資料夾
MODEL = os.environ.get("R2T2_MODEL", "Confucius4-R2T2-Q8_0.gguf")
MMPROJ = os.environ.get("R2T2_MMPROJ", "mmproj-Confucius4-R2T2-Q8_0.gguf")
ap = argparse.ArgumentParser()
ap.add_argument("src"); ap.add_argument("out"); ap.add_argument("--port", type=int, default=18092)
ap.add_argument("--lang", default="Chinese")
A = ap.parse_args()
BASE = f"http://127.0.0.1:{A.port}"
try:
    from opencc import OpenCC
    conv = OpenCC("s2twp").convert
except Exception:
    conv = lambda s: s

def get(p, timeout=5):
    return urllib.request.urlopen(BASE + p, timeout=timeout).read()

SR = 16000
pcm = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", A.src, "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"],
                                   capture_output=True).stdout, np.int16)
hop = SR // 20
rms = np.sqrt(np.convolve((pcm.astype(np.float32) ** 2)[: len(pcm) // hop * hop].reshape(-1, hop).mean(1), np.ones(4) / 4, "same"))
cuts, i, n = [0], 0, len(rms)
while i < n:
    lo, hi = i + 8 * 20, min(n, i + 18 * 20)
    if hi >= n:
        break
    j = lo + int(np.argmin(rms[lo:hi])); cuts.append(j); i = j
cuts.append(n)

env = dict(os.environ); env["PATH"] = os.pathsep.join([LLAMA, WDIR, env.get("PATH", "")])
env.setdefault("HSA_OVERRIDE_GFX_VERSION", "12000000")
log = open(os.path.splitext(A.out)[0] + "_server.log", "wb")
proc = subprocess.Popen([f"{LLAMA}/llama-server.exe", "-m", MODEL, "--mmproj", MMPROJ, "-c", "8192", "-np", "1", "-t", "8",
                         "--no-webui", "--host", "127.0.0.1", "--port", str(A.port), "-ngl", "99"],
                        env=env, stdout=log, stderr=subprocess.STDOUT)
try:
    for _ in range(240):
        try:
            if json.loads(get("/health")).get("status") == "ok":
                break
        except Exception:
            pass
        if proc.poll() is not None:
            sys.exit("llama-server 啟動失敗")
        time.sleep(1)
    marker = json.loads(get("/props"))["media_marker"]
    out = open(A.out, "w", encoding="utf-8")
    for a, b in zip(cuts, cuts[1:]):
        seg = pcm[a * hop:b * hop]
        buf = io.BytesIO()
        with wave.open(buf, "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(seg.tobytes())
        prompt = (f"<|im_start|>system\n以下是一段中文講解影片的旁白<|im_end|>\n<|im_start|>user\n{marker}<|im_end|>\n"
                  f"<|im_start|>assistant\nlanguage {A.lang}<asr_text>")
        body = {"prompt": {"prompt_string": prompt, "multimodal_data": [base64.b64encode(buf.getvalue()).decode()]},
                "n_predict": int((b - a) / 20 * 10) + 64, "temperature": 0, "cache_prompt": False}
        r = urllib.request.urlopen(urllib.request.Request(BASE + "/completion", json.dumps(body).encode(),
                                                          {"Content-Type": "application/json"}), timeout=180)
        t = conv(json.loads(r.read().decode("utf-8", "replace")).get("content", "").replace("<|im_end|>", "").strip())
        s = a / 20
        line = f"[{int(s // 60):02d}:{s % 60:04.1f}] {t}"
        print(line, flush=True); out.write(line + "\n")
finally:
    proc.terminate()
    try:
        proc.wait(10)
    except Exception:
        proc.kill()
