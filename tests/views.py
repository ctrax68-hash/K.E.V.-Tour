"""Screenshot all 18 tee views into tests/out/views.jpg for before and after comparisons."""
import cv2, numpy as np
from harness import *
with sync_playwright() as p:
    b, pg = open_game(p, 390, 700)
    for h in range(1, 19): tee(pg, h); pg.evaluate("document.getElementById('hud').style.display='none'"); shot(pg, f'tee{h:02}')
    b.close()
im = [cv2.resize(cv2.imread(str(root / f'tests/out/tee{h:02}.jpg'))[:560], (260, 373), interpolation=cv2.INTER_AREA) for h in range(1, 19)]
for i, m in enumerate(im): cv2.putText(m, str(i + 1), (8, 30), 0, 1, (255, 255, 255), 2)
cv2.imwrite(str(root / 'tests/out/views.jpg'), np.vstack([np.hstack(im[r * 6:r * 6 + 6]) for r in range(3)]), [1, 90]); assert not errors, errors
