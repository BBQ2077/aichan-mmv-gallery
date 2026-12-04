import json, os, subprocess, sys, time
from opencc import OpenCC

APP = os.environ.get("YUE2_DIR", "yue2-cpp")   # yue2-cpp 根目錄
HERE = os.path.dirname(os.path.abspath(__file__))
tc = open(os.path.join(HERE, "lyrics_tc.txt"), encoding="utf-8").read().strip()
sc = OpenCC("t2s").convert(tc)
open(os.path.join(HERE, "lyrics_sc.txt"), "w", encoding="utf-8").write(sc)

STYLE = ("Mandarin, Chinese EDM, electronic dance pop, Douyin DJ remix, trap, hard 808 bass, "
         "punchy kick, dark synth lead, epic, female vocal, cold confident, powerful, rap, 140 BPM")

seeds = [int(s) for s in sys.argv[1:]] or [404, 777, 1314]
env = dict(os.environ)
env["GGML_BACKEND"] = "ROCm0"
env["PATH"] = f"{APP}/build/Release-rocm;{APP}/build/Release-rocm/rocmlib/bin;" + env["PATH"]

for s in seeds:
    req = {"style": STYLE, "lyrics": sc, "cot": "full", "duration": 215.0,
           "lm_seed": s, "seed": s, "steps": 32}
    rp = os.path.join(HERE, f"req_{s}.json")
    json.dump(req, open(rp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    out = os.path.join(HERE, f"song_{s}.mp3")
    log = open(os.path.join(HERE, f"song_{s}.log"), "w", encoding="utf-8")
    t = time.time()
    r = subprocess.run([f"{APP}/build/Release-rocm/yue-synth.exe", "--model", f"{APP}/models/YuE2-3B-Q8_0.gguf",
                        "--vae", f"{APP}/models/YuE2-Vae-F32.gguf", "--request", rp, "--out", out,
                        "--score", os.path.join(HERE, f"score_{s}.abc")],
                       stdout=log, stderr=subprocess.STDOUT, env=env)
    print(f"seed {s}: exit {r.returncode} {time.time()-t:.0f}s", flush=True)
