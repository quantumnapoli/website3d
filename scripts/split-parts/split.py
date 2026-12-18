# Scompone una koi (PNG trasparente, testa a destra) in corpo + pinne che sporgono dal profilo.
import sys, json, numpy as np
from PIL import Image
from scipy import ndimage

def envelope(xs, ys, side, deg=6, it=12):
    # curva liscia che abbraccia il corpo: i punti che sporgono (pinne) vengono scartati via via
    w = np.ones_like(xs, dtype=float)
    for _ in range(it):
        c = np.polyfit(xs, ys, deg, w=w)
        r = (ys - np.polyval(c, xs)) * (-1 if side == 'top' else 1)  # >0 = verso l'esterno
        s = np.median(np.abs(r)) + 1
        w = np.where(r > 1.5 * s, 0.02, 1.0)
    return c

def split(src, out):
    im = Image.open(src).convert('RGBA'); a = np.array(im); al = a[..., 3] > 40
    H, W = al.shape
    cols = np.where(al.any(0))[0]; x0, x1 = cols[0], cols[-1]
    top = np.full(W, -1); bot = np.full(W, -1)
    for x in cols:
        yy = np.where(al[:, x])[0]; top[x] = yy[0]; bot[x] = yy[-1]
    L = x1 - x0
    # il corpo vero va da ~28% (attacco della coda) alla testa
    bx0, bx1 = int(x0 + 0.27 * L), int(x1 - 0.015 * L)
    xs = np.arange(bx0, bx1)
    ct = envelope(xs, top[xs].astype(float), 'top'); cb = envelope(xs, bot[xs].astype(float), 'bot')
    yy, xx = np.mgrid[0:H, 0:W]
    T = np.polyval(ct, xx); B = np.polyval(cb, xx)
    inbody = (xx >= bx0) & (xx <= bx1)
    pad = 6
    fin = al & inbody & ((yy < T - pad) | (yy > B + pad))
    fin = ndimage.binary_opening(fin, iterations=3)
    lab, n = ndimage.label(fin)
    parts = []
    for k in range(1, n + 1):
        m = lab == k
        if m.sum() < 0.004 * al.sum(): continue
        ys, xs2 = np.where(m)
        side = 'top' if ys.mean() < (T[0, int(xs2.mean())] + B[0, int(xs2.mean())]) / 2 else 'bot'
        parts.append((m, side, xs2.mean(), ys.mean()))
    return im, a, al, ct, cb, (x0, x1, bx0, bx1), parts

if __name__ == '__main__':
    import os
    from PIL import ImageDraw
    for i in range(5):
        im, a, al, ct, cb, ext, parts = split(f'k{i}.png', None)
        x0, x1, bx0, bx1 = ext
        vis = Image.new('RGB', im.size, (140, 14, 20)); vis.paste(im, (0, 0), im)
        d = ImageDraw.Draw(vis)
        pts = [(x, np.polyval(ct, x)) for x in range(bx0, bx1, 8)]; d.line(pts, fill=(0, 255, 0), width=5)
        pts = [(x, np.polyval(cb, x)) for x in range(bx0, bx1, 8)]; d.line(pts, fill=(0, 255, 255), width=5)
        ov = np.array(vis)
        cols = [(255, 255, 0), (0, 120, 255), (255, 0, 255), (0, 255, 0), (255, 128, 0), (255, 255, 255)]
        for j, (m, side, cx, cy) in enumerate(parts):
            ov[m] = (ov[m] * 0.4 + np.array(cols[j % 6]) * 0.6).astype(np.uint8)
            print(i, j, side, int(cx), int(cy), int(m.sum()))
        Image.fromarray(ov).resize((1020, 437)).save(f'split{i}.png')
