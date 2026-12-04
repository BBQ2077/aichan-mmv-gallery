"""靜態檔 + 幀接收器。
GET  /...                 專案根目錄靜態檔；/winfonts/<f> → C:/Windows/Fonts/<f>
POST /open/<w>?fps=&w=&h=   開一個 ffmpeg（rawvideo rgba → render/segs/seg_<w>.mp4）
POST /frame/<w>           body = W*H*4 bytes RGBA，依序寫進該 worker 的 ffmpeg
POST /close/<w>           關 stdin、等 ffmpeg 結束
POST /still/<name>        body = PNG，存到 analysis/stills/<name>.png
POST /log                 印出 body
"""
import http.server, json, os, subprocess, sys, threading, urllib.parse

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
PORT = int(sys.argv[1]) if __name__ == "__main__" and len(sys.argv) > 1 else 18730
procs = {}
done = set()
jobs = []          # [(cid, f0, f1)]，worker 用 POST /job/<w> 領下一段（動態分配，慢的 worker 不拖累全部）
lock = threading.Lock()


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "max-age=3600")
        super().end_headers()

    def translate_path(self, path):
        p = urllib.parse.urlparse(path).path
        if p.startswith("/winfonts/"):
            return "C:/Windows/Fonts/" + os.path.basename(p)
        return super().translate_path(path)

    def _ok(self, body=b"ok"):
        self.send_response(200)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        u = urllib.parse.urlparse(self.path)
        parts = u.path.strip("/").split("/")
        q = dict(urllib.parse.parse_qsl(u.query))
        n = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(n) if n else b""
        kind = parts[0]
        if kind == "job":
            with lock:
                j = jobs.pop(0) if jobs else None
            body = (json.dumps({"id": j[0], "f0": j[1], "f1": j[2]}) if j else "{}").encode()
            return self._ok(body)
        if kind == "open":
            w = parts[1]
            os.makedirs(os.path.join(ROOT, "render/segs"), exist_ok=True)
            out = os.path.join(ROOT, f"render/segs/seg_{w}.mp4")
            if q.get("fmt", "raw") == "raw":
                src = ["-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{q.get('w', 1920)}x{q.get('h', 1080)}", "-r", q.get("fps", "30"), "-i", "-"]
            else:
                src = ["-f", "image2pipe", "-framerate", q.get("fps", "30"), "-c:v", "mjpeg", "-i", "-"]
            cmd = ["ffmpeg", "-y", "-v", "error", *src, "-c:v", "libx264", "-preset", "veryfast", "-crf", "15",
                   "-threads", os.environ.get("X264_THREADS", "2"), "-pix_fmt", "yuv420p", "-r", q.get("fps", "30"), out]
            with lock:
                procs[w] = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        elif kind == "frame":
            procs[parts[1]].stdin.write(body)
        elif kind == "close":
            p = procs.pop(parts[1])
            p.stdin.close(); p.wait()
            print(f"[seg] worker {parts[1]} closed", flush=True)
        elif kind == "still":
            d = os.path.join(ROOT, "analysis/stills"); os.makedirs(d, exist_ok=True)
            open(os.path.join(d, parts[1] + ".png"), "wb").write(body)
        elif kind == "log":
            msg = body.decode("utf-8", "replace")
            print("[page]", msg, flush=True)
            if msg.startswith("DONE "):
                done.add(msg.split()[1])
        self._ok()


if __name__ == "__main__":
    s = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), H)
    print(f"serving {ROOT} on {PORT}", flush=True)
    s.serve_forever()
