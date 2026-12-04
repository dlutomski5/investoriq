"""Re-make public/og.png (the link-preview picture) from public/index.html. Needs Playwright with Chromium."""
import functools, http.server, pathlib, threading
from playwright.sync_api import sync_playwright

R = pathlib.Path(__file__).resolve().parent.parent

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(R / 'public')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
try:
    with sync_playwright() as p:
        kw = {'executable_path': '/usr/bin/google-chrome'} if pathlib.Path('/usr/bin/google-chrome').exists() else {}
        b = p.chromium.launch(args=['--no-sandbox'], **kw)
        pg = b.new_page(viewport={'width': 1200, 'height': 630}, color_scheme='light')
        pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/')
        pg.wait_for_timeout(800)
        pg.screenshot(path=str(R / 'public/og.png'))
        b.close()
finally:
    srv.shutdown()
print('OG OK')
