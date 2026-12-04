"""Edge 無頭逐幀渲染調度。
python render/run.py stills 12.5 30 61.2 ...            → analysis/stills/t_XXXX.png
python render/run.py render [--workers 6] [--range a b] [--fps 30] [--out out/x.mp4]
"""
import argparse, os, subprocess, sys, threading, time, shutil, http.server, json
sys.stdout.reconfigure(encoding="utf-8")
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import server

EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
PORT = 18730


def start_server():
    class S(http.server.ThreadingHTTPServer):
        request_queue_size = 512      # 預設只有 5，多個 worker 同時連線會被拒（Failed to fetch）
        daemon_threads = True
    s = S(("127.0.0.1", PORT), server.H)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


GPU = False


def edge(url, tag):
    prof = os.path.join(os.environ.get("TEMP", "C:/Temp"), f"mvprof_{tag}")
    shutil.rmtree(prof, ignore_errors=True)
    gpu = (["--ignore-gpu-blocklist", "--enable-gpu", "--use-angle=d3d11", "--force_high_performance_gpu"]
           if GPU else ["--disable-gpu"])
    args = [EDGE, "--headless=new", *gpu, "--no-first-run", "--no-default-browser-check",
            f"--user-data-dir={prof}", "--window-size=1920,1080", "--mute-audio",
            "--disable-background-timer-throttling", "--disable-renderer-backgrounding",
            "--disable-backgrounding-occluded-windows", "--disable-extensions", url]
    return subprocess.Popen(args, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def kill_all(ps):
    for p in ps:
        subprocess.run(["taskkill", "/PID", str(p.pid), "/T", "/F"], capture_output=True)
    # 保險：依 profile 名稱清掉殘留的 msedge 子程序
    ps_cmd = ("Get-CimInstance Win32_Process -Filter \"Name='msedge.exe'\" | "
              "Where-Object { $_.CommandLine -like '*mvprof_*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }")
    subprocess.run(["powershell", "-NoProfile", "-Command", ps_cmd], capture_output=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("mode")
    ap.add_argument("ts", nargs="*", type=float)
    ap.add_argument("--workers", type=int, default=max(1, (os.cpu_count() or 4) - 2))
    ap.add_argument("--gpu", action="store_true")
    ap.add_argument("--chunk", type=int, default=60, help="每段幀數（動態分派）")
    ap.add_argument("--fmt", default="jpg", choices=["jpg", "raw"])
    ap.add_argument("--range", nargs=2, type=float)
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--out", default="out/checkmate_mv.mp4")
    ap.add_argument("--timeout", type=float, default=3600)
    a = ap.parse_args()
    global GPU
    GPU = a.gpu
    dur = json.load(open(os.path.join(ROOT, "analysis/beats.json")))["duration"]
    start_server()
    base = f"http://127.0.0.1:{PORT}/render/index.html"
    ps = []
    t0 = time.time()
    try:
        if a.mode in ("stills", "prof"):
            ts = ",".join(f"{t:.3f}" for t in a.ts)
            ps.append(edge(f"{base}?mode={a.mode}&ts={ts}", "s"))
            want = {"s"}
        else:
            r0, r1 = a.range if a.range else (0.0, dur)
            f0, f1 = int(round(r0 * a.fps)), int(round(r1 * a.fps))
            shutil.rmtree(os.path.join(ROOT, "render/segs"), ignore_errors=True)
            cids = []
            for k, s in enumerate(range(f0, f1, a.chunk)):
                cid = f"{k:04d}"; cids.append(cid)
                server.jobs.append((cid, s, min(f1, s + a.chunk)))
            want = set()
            for i in range(min(a.workers, len(cids))):
                want.add(f"w{i}")
                ps.append(edge(f"{base}?mode=render&w=w{i}&fps={a.fps}&fmt={a.fmt}" + ("&dbg=1" if os.environ.get("MVDBG") else ""), f"w{i}"))
        while not want <= server.done:
            if time.time() - t0 > a.timeout:
                print("TIMEOUT", want - server.done); break
            time.sleep(0.5)
    finally:
        time.sleep(0.5)
        kill_all(ps)
    print(f"pages done in {time.time() - t0:.1f}s", flush=True)
    if a.mode == "render":
        segs = [os.path.join(ROOT, f"render/segs/seg_{c}.mp4") for c in cids]
        miss = [x for x in segs if not os.path.exists(x)]
        if miss: sys.exit(f"missing segments: {miss[:5]}")
        lst = os.path.join(ROOT, "render/segs/list.txt")
        open(lst, "w").write("".join(f"file '{s}'\n" for s in segs))
        out = os.path.join(ROOT, a.out)
        os.makedirs(os.path.dirname(out), exist_ok=True)
        r0 = a.range[0] if a.range else 0.0
        r1 = a.range[1] if a.range else dur
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst,
                        "-ss", f"{r0:.3f}", "-t", f"{r1 - r0:.3f}", "-i", os.path.join(ROOT, "music/song.mp3"),
                        "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", "48000",
                        "-shortest", "-movflags", "+faststart", out], check=True)
        print("wrote", out, f"total {time.time() - t0:.1f}s")


if __name__ == "__main__":
    main()
