# Pianta del caricamento, passo 2: media/plan.webp e route.json (traccia, tappe, lunghezza) da copiare nell'SVG di index.html
# Pianta vera del loft (dalle mappe di altezza della scena) + percorso a piedi tra le tappe (A*), stile Strava
import json, heapq, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage
import os
D = os.environ.get('OUT', '/tmp/2buttons-plan/')
SITE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../sites/2buttons-loft/')
meta = json.load(open(D + 'meta.json'))
X0, Z0, PX, W, H = meta['X0'], meta['Z0'], meta['PX'], meta['W'], meta['H']
def hmap(k):
    a = np.asarray(Image.open(D + k + '.png').convert('RGB')).astype(float)
    h = (a[..., 0] * 256 + a[..., 1]) / 65535 * 8 - 1
    h[(a[..., 0] == 0) & (a[..., 1] == 0)] = -1
    return h
full, cut = hmap('full'), hmap('cut')
XL, XR = -11.5, 9.5
OUTLINE = [[XL, -5.5], [XR, -5.5], [XR, 3.5], [XR - 2, 5.5], [XL + 2, 5.5], [XL, 3.5]]
px = lambda x, z: ((x - X0) * PX, (z - Z0) * PX)
inside = Image.new('L', (W, H), 0); ImageDraw.Draw(inside).polygon([px(*p) for p in OUTLINE], fill=255)
inside = np.asarray(inside) > 0
floor = np.median(cut[inside])
rel = cut - floor
walls = (full - floor > 3.2) & inside
# le pareti sono sottili: quello che resta dopo un'erosione di 60 cm è un oggetto alto, non un muro
thick = ndimage.binary_dilation(ndimage.binary_erosion(walls, iterations=30), iterations=32)
walls = walls & ~thick
obj = (rel > 0.1) & inside & ~walls
# contorni: salti di quota
gy, gx = np.gradient(ndimage.gaussian_filter(np.where(inside & (rel > 0.1), rel, 0), 0.7))
edge = (np.hypot(gx, gy) > 0.025) & inside & ~walls
edge = ndimage.binary_dilation(edge, iterations=1)
# immagine: pareti piene, oggetti velati, contorni
img = np.zeros((H, W, 4), np.float32)
paper = np.array([246, 245, 241], np.float32)
img[..., :3] = paper
img[..., 3] = np.where(inside, 0.035, 0)
img[..., 3] = np.where(obj, 0.12, img[..., 3])
img[..., 3] = np.where(edge, 0.62, img[..., 3])
wl = ndimage.binary_dilation(walls, iterations=2)
img[..., 3] = np.where(wl, 1.0, img[..., 3])
im = Image.fromarray((img * [1, 1, 1, 255]).clip(0, 255).astype(np.uint8), 'RGBA').resize((W // 2, H // 2), Image.LANCZOS)
im.save(SITE + 'media/plan.webp', quality=82, method=6, lossless=False)
# percorso a piedi su una griglia di 10 cm
G = 10
occ = ((rel > 0.3) & (rel < 1.45)) | walls | ~inside
occ = occ[::G, ::G] if False else ndimage.maximum_filter(occ.astype(np.uint8), size=G)[G // 2::G, G // 2::G] > 0
occ = ndimage.binary_dilation(occ, iterations=2)   # 20 cm di margine
gh, gw = occ.shape
cell = lambda x, z: (int((z - Z0) * PX / G), int((x - X0) * PX / G))
pos = lambda c: (X0 + (c[1] + 0.5) * G / PX, Z0 + (c[0] + 0.5) * G / PX)
def free(c):
    if not occ[c]: return c
    best = None
    for r in range(1, 40):
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1):
                y, x = c[0] + dy, c[1] + dx
                if 0 <= y < gh and 0 <= x < gw and not occ[y, x]:
                    d = dy * dy + dx * dx
                    if best is None or d < best[0]: best = (d, (y, x))
        if best: return best[1]
    return c
def astar(a, b):
    openl = [(0, a)]; g = {a: 0}; came = {}
    while openl:
        _, c = heapq.heappop(openl)
        if c == b: break
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                if not dy and not dx: continue
                n = (c[0] + dy, c[1] + dx)
                if not (0 <= n[0] < gh and 0 <= n[1] < gw) or occ[n]: continue
                ng = g[c] + (1.4142 if dy and dx else 1)
                if ng < g.get(n, 1e9):
                    g[n] = ng; came[n] = c
                    heapq.heappush(openl, (ng + math.hypot(n[0] - b[0], n[1] - b[1]), n))
    p = [b]
    while p[-1] != a: p.append(came[p[-1]])
    return p[::-1]
STOPS = [  # (id, etichetta, punto dove ci si ferma)
    ('bar', 'BAR', (-2.9, 4.75)),
    ('mind', 'LA MENTE', (-8.7, 1.7)),
    ('bath', 'BAGNO', (-9.3, -1.55)),
    ('make', 'COSA FACCIAMO', (-6.3, -3.5)),
    ('strategy', 'LA STRATEGIA', (0.3, -1.3)),
    ('work', 'PORTFOLIO', (6.4, -2.3)),
    ('lab', 'ESPERIMENTI', (7.1, 0.7)),
    ('method', 'BILIARDO', (3.6, 3.1)),
    ('dj', 'CONSOLE', (0.5, 4.6)),
]
cells = [free(cell(*s[2])) for s in STOPS]
path = []
lab_, _n = ndimage.label(~occ)
print('componenti delle tappe', [int(lab_[c]) for c in cells], [s[0] for s in STOPS])
for i in range(len(cells) - 1):
    seg = astar(cells[i], cells[i + 1]); path += seg if not path else seg[1:]
pts = np.array([pos(c) for c in path])
# semplifica (passo di 30 cm), poi Chaikin per una traccia morbida
keep = [pts[0]]
for p in pts[1:]:
    if np.hypot(*(p - keep[-1])) >= 0.3: keep.append(p)
keep.append(pts[-1]); pts = np.array(keep)
def rdp(P, eps):
    if len(P) < 3: return P
    a, b = P[0], P[-1]; ab = b - a; n = np.hypot(*ab) or 1e-9
    d = np.abs(ab[0] * (P[:, 1] - a[1]) - ab[1] * (P[:, 0] - a[0])) / n
    i = int(np.argmax(d))
    if d[i] > eps: return np.vstack([rdp(P[:i + 1], eps)[:-1], rdp(P[i:], eps)])
    return np.array([a, b])
# i nodi delle tappe restano: si semplifica tratto per tratto
stopsP = [np.array(pos(c)) for c in cells]
cut_i = [int(np.argmin(np.hypot(*(pts - q).T))) for q in stopsP]
segs = [rdp(pts[cut_i[k]:cut_i[k + 1] + 1], 0.18) for k in range(len(cut_i) - 1)]
pts = np.vstack([segs[0]] + [s_[1:] for s_ in segs[1:]])
# ricampiona ogni 25 cm
dl = np.hypot(*(np.diff(pts, axis=0).T)); cl = np.concatenate([[0], np.cumsum(dl)])
t = np.arange(0, cl[-1], 0.25); pts = np.stack([np.interp(t, cl, pts[:, 0]), np.interp(t, cl, pts[:, 1])], 1)
# il tremolio del GPS: qualche centimetro, morbido (prima di arrotondare)
rng = np.random.default_rng(7)
nz = ndimage.gaussian_filter1d(rng.normal(0, 1, (len(pts), 2)), 1.2) * 0.09
nz[0] = nz[-1] = 0
pts = pts + nz
stop_idx = []
for (sid, lab, _), c in zip(STOPS, cells):
    q = np.array(pos(c)); stop_idx.append(q)
for _ in range(2):
    q = [pts[0]]
    for a, b in zip(pts[:-1], pts[1:]): q += [a * 0.75 + b * 0.25, a * 0.25 + b * 0.75]
    q.append(pts[-1]); pts = np.array(q)
# il tremolio del GPS: piccolo e morbido

seglen = np.hypot(*(np.diff(pts, axis=0).T)); cum = np.concatenate([[0], np.cumsum(seglen)]); total = float(cum[-1])
stops = []
for (sid, lab, _), q in zip(STOPS, stop_idx):
    i = int(np.argmin(np.hypot(*(pts - q).T)))
    stops.append(dict(id=sid, label=lab, x=round(float(pts[i][0]), 2), z=round(float(pts[i][1]), 2), f=round(float(cum[i] / total), 4)))
d = 'M' + ' L'.join(f'{x:.2f},{z:.2f}' for x, z in pts)
json.dump(dict(d=d, total=round(total, 1), stops=stops, box=[X0, Z0, W / PX, H / PX]), open(D + 'route.json', 'w'))
print('lunghezza', round(total, 1), 'm, punti', len(pts)); print(stops)
