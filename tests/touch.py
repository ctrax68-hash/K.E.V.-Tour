"""Real touch events: aim, cancelled swing, full swing."""
import time
from harness import *
with sync_playwright() as p:
    b, pg = open_game(p); c = pg.context.new_cdp_session(pg)
    def drag(*pts, n=8):
        path = [pts[0]] + [(a[0] + (z[0] - a[0]) * i / n, a[1] + (z[1] - a[1]) * i / n) for a, z in zip(pts, pts[1:]) for i in range(1, n + 1)]
        for i, (x, y) in enumerate(path): c.send('Input.dispatchTouchEvent', {'type': 'touchMove' if i else 'touchStart', 'touchPoints': [{'x': x, 'y': y}]}); time.sleep(.012)
        c.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); time.sleep(.06)
    state = lambda: pg.evaluate('[__g.st.mode,__g.st.strokes,__g.st.aim]')
    tee(pg, 11); a = state(); drag((200, 300), (260, 300)); z = state(); assert z[2] > a[2], 'drag should turn the aim'
    drag((195, 640), (195, 800)); assert state()[:2] == ['aim', 0], 'pull without push must not hit'
    drag((195, 650), (197, 790), (192, 600)); assert state()[:2] == ['shot', 1], state()
    sim(pg, 20); assert state()[0] == 'aim', state(); b.close()
assert not errors, errors
print('touch ok')
