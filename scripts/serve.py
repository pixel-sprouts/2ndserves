"""Local preview server for 2ndServes.

Same as `python3 -m http.server 8080`, but tells the browser not to keep
old copies of files, so a normal refresh always shows your latest changes.

Usage:  python3 scripts/serve.py      then open http://localhost:8080
"""
import http.server
import os

PORT = 8080


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
print(f"Serving 2ndServes at http://localhost:{PORT}  (Ctrl+C to stop)")
http.server.ThreadingHTTPServer(("", PORT), NoCacheHandler).serve_forever()
