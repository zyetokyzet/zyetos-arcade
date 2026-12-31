import http.server
import os
import socketserver
import sys

PORT = 8000
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()


class ReusableThreadingServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    allow_reuse_address = False
    daemon_threads = True


def main():
    os.chdir(ROOT)
    try:
        with ReusableThreadingServer(("127.0.0.1", PORT), NoCacheHandler) as httpd:
            print(f"Serving Zyeto's Arcade from: {ROOT}")
            print(f"Open: http://localhost:{PORT}/index.html?hub=1")
            print("Keep this window open while playing. Close it when you are done.\n")
            httpd.serve_forever()
    except OSError as exc:
        print("=" * 60)
        print(f"PORT {PORT} IS ALREADY IN USE!")
        print("Another server window (such as Emberguard's start_emberguard.bat)")
        print("is already using port 8000, which is why the browser opened it.")
        print()
        print("Close any other black command-prompt server windows and")
        print("double-click 'Play All Games.bat' again.")
        print("=" * 60)
        print(f"Details: {exc}")
        sys.exit(1)


if __name__ == "__main__":
    main()
