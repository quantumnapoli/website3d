# Ritocco 2D: toglie lo zuccherino rosa che resta sospeso accanto al morso. Lavora sul posto.
# uso: python3 ripulisci.py <render>
import sys, numpy as np
from scipy import ndimage as nd
from PIL import Image
for f in range(116, 150):
    p = f'{sys.argv[1]}/{f:04d}.png'; im = np.asarray(Image.open(p).convert('RGB')).astype('f').copy(); x0, y0 = 1380, 170; z = im[y0:300, x0:1500]
    giallo = np.median(z[:30].reshape(-1, 3), 0); L, n = nd.label(np.abs(z - giallo).sum(-1) > 26); fatto = []
    for i in range(1, n + 1):
        m = L == i; r, c = np.where(m)
        if not 40 < m.sum() < 700 or r.min() == 0 or c.min() == 0 or r.max() == z.shape[0] - 1 or c.max() == z.shape[1] - 1: continue
        k = np.median(z[m], 0)
        if k[2] < 130 or k[1] > 185 or k[0] < 220: continue            # solo rosa chiaro: briciole lampone e panna restano
        m = nd.binary_dilation(m, iterations=3); b = nd.binary_dilation(m, iterations=4) & ~m & (L == 0); z[m] = z[b].mean(0); fatto.append((int(c.mean()) + x0, int(r.mean()) + y0, int(m.sum())))
    print(f, fatto)
    if fatto: im[y0:300, x0:1500] = z; Image.fromarray(im.clip(0, 255).astype('uint8')).save(p)
