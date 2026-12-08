# Bottiglie dalle foto frontali (in SRC: aperol.png, campari.webp, ginmare.webp, martini.png, jack.webp):
# profilo di rivoluzione (profiles.json, da copiare in PHOTO_PROF di models/bottles.js) e pelle srotolata
# Dalle foto frontali delle bottiglie: sagoma (profilo di rivoluzione) e "pelle" srotolata sul cilindro
import json, math, sys
import numpy as np
from PIL import Image
from scipy import ndimage
import os
SRC = os.environ.get('SRC', '/tmp/2buttons-bottles/')
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../sites/2buttons-loft/media/bottles/')
SPEC = {
  'aperol':   dict(f='aperol.png',   thr=22, bot=336, clear=[(0.115, 0.31)], sq=0, back=[(0.36, 0.86, 0.9)]),
  'bitter':   dict(f='campari.webp', thr=28, clear=[(0.165, 0.275)], sq=0, back=[(0.42, 0.66, 0.72)]),
  'gin':      dict(f='ginmare.webp', thr=6,  clear=[(0.2, 1.0)], sq=0),
  'vermouth': dict(f='martini.png',  thr=12, clear=[], sq=0, back=[(0.08, 0.27, 0.06), (0.32, 0.88, 0.9)], edge=(0.35, 0.55)),
  'whisky':   dict(f='jack.webp',    thr=28, clear=[], sq=1, back=[(0.0, 0.2, 0.1), (0.47, 0.95, 0.42)]),
}
W, H = 1024, 1024
A_FRONT = math.radians(74)
def sstep(a, b, x):
    t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def mask(a, thr):
    rgb, al = a[..., :3], a[..., 3]
    border = np.concatenate([rgb[:8].reshape(-1, 3), rgb[-8:].reshape(-1, 3), rgb[:, :8].reshape(-1, 3), rgb[:, -8:].reshape(-1, 3)])
    bg = np.median(border, 0)
    m = (al > 128) if (al < 128).mean() > 0.05 else (np.sqrt(((rgb - bg) ** 2).sum(-1)) > thr)
    m = ndimage.binary_closing(m, iterations=3); m = ndimage.binary_fill_holes(m)
    lab, n = ndimage.label(m); sizes = ndimage.sum(m, lab, range(1, n + 1)); m = lab == (np.argmax(sizes) + 1)
    return m, bg
out = {}
for key, S in SPEC.items():
    im = Image.open(SRC + S['f']).convert('RGBA'); a = np.asarray(im).astype(np.float32)
    m, bg = mask(a, S['thr'])
    ys = np.where(m.any(1))[0]; y0, y1 = int(ys[0]), int(S.get('bot') or ys[-1])
    L = np.array([np.where(m[y])[0][0] if m[y].any() else 0 for y in range(y0, y1 + 1)], float)
    R = np.array([np.where(m[y])[0][-1] if m[y].any() else 0 for y in range(y0, y1 + 1)], float)
    hw = ndimage.median_filter((R - L) / 2, size=max(5, (y1 - y0) // 120 * 2 + 1))
    hw = ndimage.uniform_filter1d(hw, size=max(3, (y1 - y0) // 300 * 2 + 1))
    cx = float(np.median((L + R) / 2))
    Hp = y1 - y0
    # profilo: [r/H, y/H] dal fondo, 96 righe
    n = 96; prof = [[0, 0]]
    for i in range(n + 1):
        t = i / n; row = int(round((1 - t) * Hp)); prof.append([round(float(hw[row]) / Hp, 5), round(t, 5)])
    prof.append([0, 1])
    rMax = max(p[0] for p in prof)
    # pelle: colonna u -> angolo a, riga v -> altezza
    img = a.copy()
    if (a[..., 3] < 128).mean() <= 0.05: img[..., 3] = 255
    sk = np.zeros((H, W, 4), np.float32)
    def edge_at(tt):
        row = int(min(a.shape[0] - 1, max(0, round(y0 + (1 - tt) * Hp)))); r = float(hw[min(Hp, max(0, int(round((1 - tt) * Hp))))]); line = img[row]
        e0, e1 = S.get('edge', (0.74, 0.86)); e = np.concatenate([line[int(cx - r * e1):int(cx - r * e0) + 1], line[int(cx + r * e0):int(cx + r * e1) + 1]])
        return e.mean(0) if len(e) else line[int(cx)]
    FILL = np.zeros((H, 4), np.float32)
    for j in range(H):
        tt = 1 - (j + 0.5) / H; ft = 1 - tt
        for (b0, b1, ref) in S.get('back', []):
            if b0 <= ft <= b1: tt = 1 - ref; break
        FILL[j] = edge_at(tt)
    FILL = ndimage.uniform_filter1d(FILL, size=9, axis=0)
    us = (np.arange(W) + 0.5) / W; ang = (us - 0.5) * 2 * math.pi
    for j in range(H):
        t = 1 - (j + 0.5) / H                   # altezza dal fondo (0..1)
        row = y0 + (1 - t) * Hp
        r = float(hw[min(Hp, max(0, int(round((1 - t) * Hp))))])
        k = S['sq'] * sstep(0.5, 0.85, r / Hp / rMax) if rMax else 0
        e = 2 + k * 10
        c, s = np.cos(ang), np.sin(ang)
        rr = (np.abs(c) ** e + np.abs(s) ** e) ** (-1 / e)
        xf = rr * s                               # posizione orizzontale sulla faccia, in raggi
        front = (c > 0) & (np.abs(xf) <= (0.965 if S['sq'] else math.sin(A_FRONT)))
        xs = cx + xf * r
        ri = int(min(a.shape[0] - 1, max(0, round(row))))
        x0 = np.clip(np.floor(xs).astype(int), 0, a.shape[1] - 2); fx = (xs - x0)[:, None]
        line = img[ri]
        samp = line[x0] * (1 - fx) + line[x0 + 1] * fx
        # dietro e sui fianchi: il colore della fascia vicino al bordo, sfumato
        fill = FILL[j]
        row_px = np.where(front[:, None], samp, fill[None, :])
        # bordo del fronte sfumato verso il colore di riempimento
        if not S['sq']:
            fk = np.clip((np.abs(ang) - (A_FRONT - math.radians(10))) / math.radians(10), 0, 1)[:, None]
            row_px = row_px * (1 - fk) + fill[None, :] * fk
        sk[j] = row_px
        # tratti di vetro chiaro: il bianco dello sfondo diventa trasparente
        for (f0, f1) in S['clear']:
            if f0 <= 1 - t <= f1:
                rgb = sk[j, :, :3]; mx, mn = rgb.max(1), rgb.min(1)
                light = (mx + mn) / 2 / 255; sat = (mx - mn) / (mx + 1e-3)
                al = np.clip((1 - light) * 3.2 + sat * 1.6, 0, 1) ** 0.8
                sk[j, :, 3] = np.minimum(sk[j, :, 3], al * 255)
    Image.fromarray(np.clip(sk, 0, 255).astype(np.uint8), 'RGBA').save(OUT + key + '.webp', quality=86, method=6)
    out[key] = dict(prof=prof, aspect=round(rMax * 2, 4), alpha=bool(S['clear']))
    print(key, 'H px', Hp, 'diam/H', round(rMax * 2, 3))
json.dump(out, open(SRC + 'profiles.json', 'w'))
