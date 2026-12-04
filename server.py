"""Serve the search page and refresh the ZVA export when the local copy is stale."""

import gzip
import subprocess
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data" / "medicines.json"
PORT = 8765
MAX_AGE_SECONDS = 12 * 60 * 60
_gzip_body = None


def needs_refresh():
    if not DATA.is_file() or DATA.stat().st_size == 0:
        return True
    age = datetime.now(timezone.utc).timestamp() - DATA.stat().st_mtime
    return age > MAX_AGE_SECONDS


def refresh():
    print("Lejupielādē zr-prd-status.json un zāļu sarakstu…", flush=True)
    subprocess.run(["node", "--use-system-ca", "scripts/refresh.js"], cwd=ROOT, check=True)


def medicines_gzip():
    global _gzip_body
    if _gzip_body is None:
        _gzip_body = gzip.compress(DATA.read_bytes(), compresslevel=6)
    return _gzip_body


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        if self.path.split("?", 1)[0] == "/data/medicines.json":
            body = medicines_gzip()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Encoding", "gzip")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-cache")
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()


def main():
    if needs_refresh():
        refresh()
    else:
        print(f"Izmanto vietējo kopiju {DATA}", flush=True)
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    print(f"http://127.0.0.1:{PORT}/", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
