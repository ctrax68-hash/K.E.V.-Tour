"""Draw the app icon: a yellow flag on a green slope. Original art, no marks.
Run from the repo root:  python3 tools/icons.py   (writes public/icons/)"""
import pathlib
from PIL import Image, ImageDraw, ImageFilter

out = pathlib.Path(__file__).resolve().parent.parent / 'public/icons'; out.mkdir(parents=True, exist_ok=True)

def draw(size, safe=1.0):
    """safe < 1 shrinks the artwork toward the centre (for maskable icons) while the sky and grass stay full bleed."""
    S = size * 4; im = Image.new('RGB', (S, S)); d = ImageDraw.Draw(im)
    for y in range(S):  # sky, pale at the horizon
        t = y / S; d.line([(0, y), (S, y)], fill=(int(96 + 110 * t), int(160 + 70 * t), int(222 + 20 * t)))
    c, k = S / 2, safe
    P = lambda x, y: (c + (x - .5) * S * k, c + (y - .5) * S * k)
    # back slope, then front slope, rising to the right
    def hill(y0, y1, col, bulge):
        xs = [S * i / 64 for i in range(65)]
        pts = [(0, S)] + [(x, P(0, y0 + (y1 - y0) * (x / S) - bulge * 4 * (x / S) * (1 - x / S))[1]) for x in xs] + [(S, S)]
        d.polygon(pts, fill=col)
    hill(.70, .55, (46, 120, 52), .05)
    hill(.86, .66, (64, 160, 58), .07)
    # pole and flag
    px, base, top = .60, .735, .17
    x0, y0 = P(px, base); _, y1 = P(px, top); w = S * k * .028
    d.ellipse([x0 - S * k * .075, y0 - S * k * .022, x0 + S * k * .075, y0 + S * k * .022], fill=(28, 70, 34))  # cup shadow
    d.rectangle([x0 - w / 2, y1, x0 + w / 2, y0], fill=(250, 250, 244))
    fx, fy = x0 + w / 2, y1
    d.polygon([(fx, fy), (fx + S * k * .30, fy + S * k * .095), (fx, fy + S * k * .19)], fill=(255, 214, 10))
    d.polygon([(fx, fy + S * k * .12), (fx + S * k * .22, fy + S * k * .125), (fx, fy + S * k * .19)], fill=(246, 198, 0))
    d.ellipse([x0 - w * .9, y1 - w * .9, x0 + w * .9, y1 + w * .9], fill=(250, 250, 244))
    return im.resize((size, size), Image.LANCZOS)

for name, size, safe in [('icon-192', 192, 1), ('icon-512', 512, 1), ('icon-maskable-512', 512, .78), ('apple-touch-icon', 180, .92), ('favicon-64', 64, 1)]:
    draw(size, safe).save(out / f'{name}.png', optimize=True)
print('icons written to', out)
