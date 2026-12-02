"""Local preview server that behaves like GitHub Pages.

- Clean URLs: /careers serves careers.html (the plain `python3 -m http.server`
  can't do this, so links like /careers break there).
- Missing pages get the site's own 404.html, with a real 404 status.

Run from the project folder:
  python3 .dev/serve.py                 # this Mac only:  http://127.0.0.1:4174/
  python3 .dev/serve.py 4174 0.0.0.0    # also reachable from phones on the same Wi-Fi

Stop it with Ctrl+C. While it runs with 0.0.0.0, anyone on the same Wi-Fi can
open the project files, so only do that on a network you trust.
(GitHub Pages ignores folders starting with a dot, so this file is never published.)
"""
import functools
import http.server
import io
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 4174
HOST = sys.argv[2] if len(sys.argv) > 2 else '127.0.0.1'


class Handler(http.server.SimpleHTTPRequestHandler):
    def send_head(self):
        path = self.path.split('?', 1)[0].split('#', 1)[0]
        local = os.path.join(ROOT, path.lstrip('/'))
        if path != '/' and not os.path.splitext(path)[1] and not path.endswith('/') and os.path.isfile(local + '.html'):
            self.path = path + '.html'
        elif not os.path.exists(self.translate_path(self.path)):
            body = open(os.path.join(ROOT, '404.html'), 'rb').read()
            self.send_response(404)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            return io.BytesIO(body)
        return super().send_head()


if __name__ == '__main__':
    print(f'Serving {ROOT}\n  at http://{HOST}:{PORT}/  (Ctrl+C to stop)', flush=True)
    server = http.server.ThreadingHTTPServer((HOST, PORT), functools.partial(Handler, directory=ROOT))
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
