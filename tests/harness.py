"""Opens app/ in headless Chromium at iPhone size with a stepped clock. Run from the repo root.
Needs: npm install, pip install playwright opencv-python-headless numpy, playwright install chromium."""
import functools, http.server, pathlib, threading
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; (root / 'tests/out').mkdir(exist_ok=True); errors = []
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root / 'app'))); threading.Thread(target=srv.serve_forever, daemon=True).start()
def open_game(p, w=390, h=844, scale=1, live=False):
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=scale, has_touch=True, is_mobile=True).new_page()
    if not live: pg.add_init_script('window.__noperf=1;window.__manual=1')
    def route(r):
        u = r.request.url
        if '127.0.0.1' in u: r.continue_()
        elif 'three@' in u: r.fulfill(path=str(root / 'node_modules/three' / u.split('three@')[1].split('/', 1)[1]), content_type='text/javascript')
        else: r.abort()
    pg.route('**/*', route); pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html'); pg.wait_for_function('window.__g && !document.getElementById("load")', timeout=90000); return b, pg
def sim(pg, sec, dt=1 / 30):
    """Advance the game clock without drawing."""
    pg.evaluate(f"(()=>{{const r=__g.renderer,o=r.render;r.render=()=>{{}};for(let i=0;i<{int(sec / dt)};i++)__g.frame({dt});r.render=o;}})()")
def shot(pg, name):
    pg.evaluate("__g.frame(.001)"); pg.wait_for_timeout(350); pg.screenshot(path=str(root / f'tests/out/{name}.jpg'), type='jpeg', quality=88)
def tee(pg, hole):
    """Skip the flyover and stand on a tee. hole is 1 to 18."""
    pg.evaluate(f'__g.start([...Array(18).keys()],{hole - 1});__g.st.ft=1'); sim(pg, 1.7)
