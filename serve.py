"""Serve the browser game without exposing other workspace files."""

import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path, PurePosixPath
from urllib.parse import unquote, urlsplit

APP_ROOT = Path(__file__).resolve().parent
ENTRY_FILES = {
    "index.html", "styles.css", "app.js", "game.js", "scene.js",
    "rewarded-ads.js", "banner-ads.js", "i18n.js", "manifest.webmanifest", "sw.js",
}


class GameHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".webmanifest": "application/manifest+json",
    }

    def send_head(self):
        path = unquote(urlsplit(self.path).path)
        parts = PurePosixPath(path).parts
        if path == "/":
            self.path = "/index.html"
        elif not (
            len(parts) == 2 and parts[0] == "/" and parts[1] in ENTRY_FILES
            or len(parts) == 3 and parts[:2] == ("/", "assets") and parts[2] != ".."
        ):
            self.send_error(404)
            return None
        return super().send_head()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("port", type=int, nargs="?", default=3000)
    parser.add_argument("--bind", default="127.0.0.1")
    args = parser.parse_args()
    handler = partial(GameHandler, directory=APP_ROOT)
    with ThreadingHTTPServer((args.bind, args.port), handler) as server:
        print(f"Mokeys Restaurant is running on {args.bind}:{args.port}", flush=True)
        server.serve_forever()
