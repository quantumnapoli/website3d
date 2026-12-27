# Ritocco 2D dei fotogrammi: allunga il cinturino fino al bordo basso e centra il nome nel finale.
# uso: python3 rifila.py <render> <uscita>
import sys, os, numpy as np
from multiprocessing import Pool
from scipy.ndimage import map_coordinates
from PIL import Image
A, B = sys.argv[1:3]; os.makedirs(B, exist_ok=True)
ss = lambda a, b, t: (lambda u: u * u * (3 - 2 * u))(min(1, max(0, (t - a) / (b - a))))
Y0, FINE = 775, 862                      # su 900 righe: da qui in giu' si allunga; FINE = dove termina il cinturino


def fai(f):
    im = np.asarray(Image.open(f'{A}/{f:04d}.png').convert('RGB'), 'f'); h, w = im.shape[:2]
    k = max(1 - ss(66, 72, f), ss(103, 108, f)); dx = 36 * ss(107, 119, f)
    y = np.arange(h, dtype='f'); u = np.clip((y - Y0) / (h - Y0), 0, 1); y = y + k * ((Y0 + (FINE - Y0) * u) - y) * (y > Y0)
    yy, xx = np.meshgrid(y, np.minimum(np.arange(w) + dx, w - 1), indexing='ij')
    if 60 < f < 80:                      # mentre il cerchio si apre si tocca solo la striscia del cinturino, non il bordo del cerchio
        x = np.arange(w); m = np.clip((x - 640) / 40, 0, 1) * np.clip((960 - x) / 40, 0, 1); r = np.arange(h, dtype='f')[:, None]; yy = r + (yy - r) * m
    o = np.stack([map_coordinates(im[..., c], [yy, xx], order=1 if k < 1e-6 and dx < 1e-6 else 3, mode='nearest') for c in range(3)], -1)
    Image.fromarray(o.clip(0, 255).round().astype('uint8')).save(f'{B}/{f:04d}.png')


if __name__ == '__main__':
    with Pool(4) as p: p.map(fai, range(150))
