"""Opens the built app (dist/) in headless Chromium at iPhone size with a stepped clock. Run from the repo root after
`npm run build` (npm test does both). The build is served under /K.E.V.-Tour/, the same case-sensitive path as GitHub Pages.
Any request to another site fails the test: the app must work in airplane mode.
Needs: npm install, pip install -r requirements.txt, playwright install chromium (or PW_CHROMIUM=/path/to/chrome)."""
import functools, http.server, os, pathlib, threading
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; (root / 'tests/out').mkdir(exist_ok=True); errors = []
dist, BASE = root / 'dist', '/K.E.V.-Tour/'
assert (dist / 'index.html').exists(), 'run npm run build first'
class Site(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def translate_path(self, path):
        p = path.split('?', 1)[0].split('#', 1)[0]
        return super().translate_path('/' + p[len(BASE):]) if p.startswith(BASE) else str(dist / '__missing__')
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Site, directory=str(dist))); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_port}{BASE}'
def launch(p):
    return p.chromium.launch(executable_path=os.environ.get('PW_CHROMIUM') or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
def page(b, w=390, h=844, scale=1, live=False, sw='block', query=''):
    ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=scale, has_touch=True, is_mobile=True, service_workers=sw)
    pg = ctx.new_page()
    if not live: pg.add_init_script('window.__noperf=1;window.__manual=1')
    def route(r):
        if r.request.url.startswith(f'http://127.0.0.1:{srv.server_port}/'): r.continue_()
        else: errors.append('off-site request: ' + r.request.url); r.abort()
    ctx.route('**/*', route); pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(URL + query); wait_ready(pg); return pg
def wait_ready(pg): pg.wait_for_function('window.__g && !document.getElementById("load")', timeout=90000)
def open_game(p, w=390, h=844, scale=1, live=False):
    b = launch(p); return b, page(b, w, h, scale, live)
def sim(pg, sec, dt=1 / 30):
    """Advance the game clock without drawing."""
    pg.evaluate(f"(()=>{{const r=__g.renderer,o=r.render;r.render=()=>{{}};for(let i=0;i<{int(sec / dt)};i++)__g.frame({dt});r.render=o;}})()")
def shot(pg, name):
    pg.evaluate("__g.frame(.001)"); pg.wait_for_timeout(350); pg.screenshot(path=str(root / f'tests/out/{name}.jpg'), type='jpeg', quality=88)
def tee(pg, hole):
    """Skip the flyover and stand on a tee. hole is 1 to 18."""
    pg.evaluate(f'__g.start([...Array(18).keys()],{hole - 1});__g.st.ft=1'); sim(pg, 1.7)
