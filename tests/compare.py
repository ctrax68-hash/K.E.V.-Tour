"""Tee and approach views of chosen holes, for before and after comparisons in Phase 3.
python3 tests/compare.py NAME [holes...]   writes tests/out/compare-NAME.jpg (default holes 1 6 10 12 13).
The approach view stands on the hole line 130 m short of the Thursday pin (halfway on a par 3)."""
import sys, cv2, numpy as np
from harness import *
name = sys.argv[1] if len(sys.argv) > 1 else 'now'; holes = [int(h) for h in sys.argv[2:]] or [1, 6, 10, 12, 13]
APPROACH = """h=>{const g=__g,s=g.st,p=g.H[h].p,e=p[p.length-1],q=p[p.length-2];let dx=q[0]-e[0],dz=q[1]-e[1];const L=Math.hypot(dx,dz),r=p.length>2?Math.min(130,L*.9):L*.5;
 s.b=[e[0]+dx/L*r,e[1]+dz/L*r];s.tee=false;g.address();}"""
with sync_playwright() as p:
    b, pg = open_game(p, 390, 700)
    pg.evaluate("localStorage.setItem('kev.day','0')"); pg.evaluate("document.getElementById('hud').style.display='none'")
    for h in holes:
        tee(pg, h); sim(pg, 2); shot(pg, f'c-tee{h:02}')
        pg.evaluate(APPROACH, h - 1); sim(pg, 2); shot(pg, f'c-app{h:02}')
    b.close()
im = []
for h in holes:
    for k in ('tee', 'app'):
        f = root / f'tests/out/c-{k}{h:02}.jpg'; m = cv2.imread(str(f)) if f.exists() and True else np.zeros((700, 390, 3), np.uint8)
        m = cv2.resize(m[:600], (312, 480), interpolation=cv2.INTER_AREA); cv2.putText(m, f'{h} {k}', (8, 30), 0, .9, (255, 255, 255), 2); im.append(m)
cv2.imwrite(str(root / f'tests/out/compare-{name}.jpg'), np.vstack([np.hstack(im[0::2]), np.hstack(im[1::2])]), [1, 88])
for h in holes:
    for k in ('tee', 'app'): (root / f'tests/out/c-{k}{h:02}.jpg').unlink(missing_ok=True)
assert not errors, errors
