# Draws the app icons (the gold king on burgundy, from public/favicon.svg) as PNGs.
# Run: python scripts/make-icons.py
from PIL import Image, ImageDraw
BG, GOLD = (122, 31, 61), (232, 185, 79)

def draw(size, maskable=False, rounded=True):
    S = 4  # supersample
    W = size * S
    im = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if maskable or not rounded:
        d.rectangle([0, 0, W, W], fill=BG)
    else:
        d.rounded_rectangle([0, 0, W - 1, W - 1], radius=int(W * 14 / 64), fill=BG)
    # content in 64-unit space; maskable icons keep it inside the 80% safe zone
    k = (0.74 if maskable else 1.0) * W / 64
    o = (W - 64 * k) / 2
    P = lambda x, y: (o + x * k, o + y * k)
    R = lambda x, y, w, h, r: d.rounded_rectangle([*P(x, y), *P(x + w, y + h)], radius=r * k, fill=GOLD)
    ring = int(2.2 * k)
    d.ellipse([*P(7, 7), *P(57, 57)], outline=(*GOLD, 140), width=ring)
    R(30.2, 8, 3.6, 10, 1); R(26.5, 11.2, 11, 3.4, 1)
    # body: approximate the svg path with a polygon + ellipse top
    d.ellipse([*P(20, 18), *P(44, 34)], fill=GOLD)
    d.polygon([P(20.5, 27), P(43.5, 27), P(40, 35.5), P(41, 44), P(23, 44), P(24, 35.5)], fill=GOLD)
    R(18, 46, 28, 5, 2); R(16, 52.5, 32, 4.5, 2)
    return im.resize((size, size), Image.LANCZOS)

for s in (192, 512):
    draw(s).save(f'public/icons/icon-{s}.png')
    draw(s, maskable=True).save(f'public/icons/maskable-{s}.png')
draw(180, rounded=False).convert('RGB').save('public/icons/apple-touch-icon.png')
print('icons written')
