"""Static server for the Mixx homepage redesign with a save hook.

POST /__save?name=x.png (data URL body) writes to assets/src/<name>.
"""
import base64, http.server, os, sys, urllib.parse

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SRC = os.path.join(ROOT, "assets", "src")


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.send_header("Access-Control-Allow-Private-Network", "true")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    def do_POST(self):
        u = urllib.parse.urlparse(self.path)
        if u.path != "/__save":
            self.send_error(404); return
        name = os.path.basename(urllib.parse.parse_qs(u.query).get("name", ["out.png"])[0])
        body = self.rfile.read(int(self.headers.get("Content-Length", 0))).decode()
        with open(os.path.join(SRC, name), "wb") as f:
            f.write(base64.b64decode(body.split(",", 1)[1]))
        self.send_response(200); self.end_headers(); self.wfile.write(b"ok")


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5219
    http.server.ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
