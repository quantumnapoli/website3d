# Esporta corpo + atlante delle pinne + json con posizione e perno di ogni pinna.
import sys, json, numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, sys.argv[1]); from split import split
OUT = sys.argv[2]; SRC = sys.argv[3]
NAMES = ['kohaku', 'showa', 'ogon', 'tancho', 'karasu']
BW = 2048
meta = {}
for i, name in enumerate(NAMES):
    im, a, al, ct, cb, (x0, x1, bx0, bx1), parts = split(f'{SRC}/k{i}.png', None)
    H, W = al.shape
    # ritaglio stretto sul pesce
    rows = np.where(al.any(1))[0]; y0, y1 = max(0, rows[0] - 8), min(H, rows[-1] + 9)
    cx0, cx1 = max(0, x0 - 8), min(W, x1 + 9)
    sc = BW / (cx1 - cx0)
    tops = sorted([p for p in parts if p[1] == 'top'], key=lambda p: -p[2])
    bots = sorted([p for p in parts if p[1] == 'bot'], key=lambda p: -p[2])
    kinds = []
    for j, p in enumerate(tops): kinds.append(('pecF' if j == 0 else 'dorsal', p))
    for j, p in enumerate(bots): kinds.append(('pecN' if j == 0 else ('pelvic' if j == 1 else 'anal'), p))
    body = a.copy()
    fins = []
    for kind, (m, side, mx, my) in kinds:
        mm = ndimage.binary_dilation(m, iterations=2) & (a[..., 3] > 0)
        body[mm, 3] = 0
        ys, xs = np.where(mm)
        fx0, fx1, fy0, fy1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        crop = np.zeros((fy1 - fy0, fx1 - fx0, 4), np.uint8)
        sub = mm[fy0:fy1, fx0:fx1]
        crop[sub] = a[fy0:fy1, fx0:fx1][sub]
        # perno: punti della pinna vicini al profilo del corpo
        curve = np.polyval(ct if side == 'top' else cb, xs)
        near = np.abs(ys - curve) < 22
        px, py = (xs[near].mean(), ys[near].mean()) if near.any() else (xs.mean(), curve.mean())
        rx = np.ptp(xs[near]) if near.any() else 20
        fins.append(dict(kind=kind, crop=Image.fromarray(crop), rect=[fx0, fy0, fx1, fy1], pivot=[px, py], root=float(rx)))
    order = {'pecF': 0, 'dorsal': 1, 'anal': 2, 'pelvic': 3, 'pecN': 4}
    fins.sort(key=lambda f: order[f['kind']])
    # corpo
    bimg = Image.fromarray(body).crop((cx0, y0, cx1, y1))
    bh = round((y1 - y0) * sc)
    bimg.resize((BW, bh), Image.LANCZOS).save(f'{OUT}/{name}-body.webp', quality=88, method=6)
    Image.fromarray(a).crop((cx0, y0, cx1, y1)).resize((1024, round(bh / 2)), Image.LANCZOS).save(f'{OUT}/{name}-still.webp', quality=82, method=6)
    # atlante: pinne in fila, alla stessa scala del corpo
    cr = [f['crop'].resize((max(1, round(f['crop'].width * sc)), max(1, round(f['crop'].height * sc))), Image.LANCZOS) for f in fins]
    AW = sum(c.width for c in cr) + 4 * len(cr); AH = max(c.height for c in cr) + 4
    atlas = Image.new('RGBA', (AW, AH)); ax = 2
    fm = []
    for f, c in zip(fins, cr):
        atlas.paste(c, (ax, 2))
        fx0, fy0, fx1, fy1 = f['rect']
        r = lambda v: round(float(v), 4)
        fm.append(dict(kind=f['kind'],
            atlas=[r(ax / AW), r(2 / AH), r((ax + c.width) / AW), r((2 + c.height) / AH)],
            # rettangolo e perno in coordinate del corpo: u 0..1 da sinistra (coda) a destra (testa), v 0..1 dall'alto
            rect=[r((fx0 - cx0) / (cx1 - cx0)), r((fy0 - y0) / (y1 - y0)), r((fx1 - cx0) / (cx1 - cx0)), r((fy1 - y0) / (y1 - y0))],
            pivot=[r((f['pivot'][0] - cx0) / (cx1 - cx0)), r((f['pivot'][1] - y0) / (y1 - y0))],
            root=r(f['root'] / (cx1 - cx0))))
        ax += c.width + 4
    atlas.save(f'{OUT}/{name}-fins.webp', quality=88, method=6)
    meta[name] = dict(aspect=round(BW / bh, 4), body=f'{name}-body.webp', fins=f'{name}-fins.webp', still=f'{name}-still.webp', parts=fm)
    print(name, BW, bh, atlas.size, [f['kind'] for f in fm])
json.dump(meta, open(f'{OUT}/koi.json', 'w'), indent=1)
