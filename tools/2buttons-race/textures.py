"""Texture ripetibili di asfalto e prato (rilievo, tono) e pacchetti alberi/orizzonte.
Uso: python3 textures.py CARTELLA_NATURE CARTELLA_MEDIA
asphalt.webp / grass.webp: R,G = pendenza x,y del rilievo, B = tono. I canali restano lineari."""
import sys, numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
nat, out = sys.argv[1:3]
rng = np.random.default_rng(4)
N = 1024


def noise(beta, seed):
    """rumore frattale ripetibile, da spettro 1/f^beta"""
    r = np.random.default_rng(seed); f = np.fft.fftfreq(N) * N; k = np.hypot(*np.meshgrid(f, f)); k[0, 0] = 1
    a = np.fft.ifft2(np.fft.fft2(r.normal(size=(N, N))) / k ** beta).real
    a -= a.min(); return a / a.max()


def cells(n, seed):
    """ghiaia: distanza dal bordo del sassolino (0..1) e un tono per sasso"""
    r = np.random.default_rng(seed); p = r.random((n, 2)) * N
    t = cKDTree(p, boxsize=N); g = np.stack(np.meshgrid(np.arange(N), np.arange(N), indexing='ij'), -1) + .5
    d, i = t.query(g, k=2, workers=4)
    e = np.clip((d[..., 1] - d[..., 0]) / (N / np.sqrt(n)) * 1.6, 0, 1)
    return e, r.random(n)[i[..., 0]]


def pack(name, h, tone, k, q=86):
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k
    im = np.stack([.5 - gx, .5 - gy, tone], -1)
    Image.fromarray((np.clip(im, 0, 1) * 255).astype(np.uint8)).save(f'{out}/{name}.webp', quality=q, method=6)


e1, t1 = cells(26000, 1); e2, t2 = cells(5200, 2)
stone = np.where(t2 > .72, e2 ** .5 * 1.25, e1 ** .5)
big = noise(1.4, 3)
h = gaussian_filter(stone, .7, mode='wrap') * .55 + noise(1.0, 5) * .5
tone = .42 + .22 * (np.where(t2 > .72, t2, t1) - .5) + .30 * (big - .5) + .1 * (stone - .5)
pack('asphalt', h, tone, 1.3, 74)

# prato: fili disegnati come segmenti con quota crescente verso la punta
hg = np.zeros((N, N), np.float32); tg = np.full((N, N), .25, np.float32)
n = 90000; p = rng.random((n, 2)) * N; a = rng.normal(1.57, .75, n); L = rng.uniform(9, 26, n); top = rng.random(n); col = rng.normal(.5, .16, n)
for s in np.linspace(0, 1, 26):
    x = ((p[:, 0] + np.cos(a) * L * s) % N).astype(int); y = ((p[:, 1] - np.sin(a) * L * s) % N).astype(int)
    z = (top * .6 + s * .4).astype(np.float32); o = np.argsort(z)
    x, y, z2, c = x[o], y[o], z[o], (col * (.45 + .75 * s))[o].astype(np.float32)
    m = z2 > hg[y, x]; hg[y[m], x[m]] = z2[m]; tg[y[m], x[m]] = c[m]
pack('grass', gaussian_filter(hg, .6, mode='wrap'), gaussian_filter(tg, .4, mode='wrap') + (noise(1.5, 21) - .5) * .25, .9, 68)

# alberi: 4 figure affiancate; bordi del colore allargati così i mipmap non mostrano aloni
def bleed(a):
    al = a[..., 3:] / 255.; c = a[..., :3].astype(np.float32); acc, w = c * al, al.copy()
    for s in (2, 5, 14, 40):
        b = gaussian_filter(c * al, (s, s, 0)); bw = gaussian_filter(al, (s, s, 0)); f = np.clip(1 - w, 0, 1)
        acc += f * b / np.maximum(bw, 1e-4); w = np.clip(w + (bw > 1e-3), 0, 1)
    return np.concatenate([np.clip(acc, 0, 255), a[..., 3:]], -1).astype(np.uint8)
def load(i, k):
    a = np.array(Image.open(f'{nat}/tree{i}_{k}.png').convert('RGBA'))
    if i < 2:                                   # conifere: la cima si assottiglia fino alla punta
        y, x = np.mgrid[:a.shape[0], :a.shape[1]]; w = (y - 18) * .17 + 1.5 + 2 * np.sin(y * .7)
        a[..., 3] = (a[..., 3] * np.clip(w - np.abs(x - 256) + 1, 0, 1)).astype(np.uint8)
    return a
for k in 'cn':
    im = np.concatenate([bleed(load(i, k)) for i in range(4)], 1)
    if k == 'n': im = im[..., :3]
    Image.fromarray(im).save(f'{out}/trees_{k}.webp', quality=82, method=6, exact=True)

# orizzonte: R finestre, G distanza, B luce del sole radente, A copertura (0 = cielo)
ims = {k: np.array(Image.open(f'{nat}/sky_{k}.png').convert('RGBA')) for k in ('sun', 'win', 'dist')}
im = np.stack([ims['win'][..., 0], ims['dist'][..., 0], ims['sun'][..., 0], ims['dist'][..., 3]], -1)
Image.fromarray(im).save(f'{out}/skyline.webp', quality=84, method=6, exact=True)
Image.fromarray(im).resize((4096, im.shape[0] // 2), Image.LANCZOS).save(f'{out}/skyline-s.webp', quality=80, method=6, exact=True)
