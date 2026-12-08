# Local dev server: static files with caching disabled, so every edit shows on reload (desktop + phones on Wi-Fi).
import http.server, functools, sys
class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()
port = int(sys.argv[1]) if len(sys.argv) > 1 else 4310
http.server.ThreadingHTTPServer(('0.0.0.0', port), functools.partial(NoCache, directory=sys.argv[2] if len(sys.argv) > 2 else '.')).serve_forever()
