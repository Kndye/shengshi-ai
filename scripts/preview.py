"""Preview the front end on loopback without the portable runtime or models."""
import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

STATIC = Path(__file__).resolve().parents[1] / "static"
TYPES = {".html": "text/html; charset=utf-8", ".css": "text/css",
         ".js": "text/javascript", ".svg": "image/svg+xml", ".json": "application/json",
         ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2"}
NOTICE = """<style>
[data-tex]:empty::before {content:attr(data-tex); white-space:pre-wrap; overflow-wrap:anywhere}
</style>
<aside style="position:fixed;bottom:0;right:0;z-index:9999;background:#382c50;color:white;
padding:4px 10px;font:13px/1.5 sans-serif;pointer-events:none">
静态预览 · 未连接推理与数据服务</aside>"""


class Preview(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def do_GET(self):
        path = unquote(urlsplit(self.path).path)
        if path in ("/", "/index.html"):
            path = "/static/index.html"
        if path.startswith("/api/"):
            return self.send_error(503, "Static preview: run dev.cmd for the API")
        if not path.startswith("/static/"):
            return self.send_error(404)
        asset = (STATIC / path[len("/static/"):]).resolve()
        if not asset.is_relative_to(STATIC) or asset.suffix not in TYPES or not asset.is_file():
            return self.send_error(404)
        data = asset.read_bytes()
        if asset.suffix == ".html":
            data = data.replace(b"</body>", NOTICE.encode() + b"</body>", 1)
        self.send_response(200)
        self.send_header("Content-Type", TYPES[asset.suffix])
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        self.send_error(503, "Static preview: run dev.cmd for the API")

    def log_request(self, code="-", size="-"):
        if str(code) != "200":
            super().log_request(code, size)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8010)
    args = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", args.port), Preview) as server:
        print(f"Static preview only: http://127.0.0.1:{server.server_port}/ (Ctrl+C to stop)", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
