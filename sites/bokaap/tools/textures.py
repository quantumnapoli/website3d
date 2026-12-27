# Texture PBR sintetizzate e periodiche. Per ogni materiale due mappe:
#   <nome>_n : RG normale (OpenGL), B altezza       <nome>_m : R variazione albedo, G rugosità, B cavità
import numpy as np, cv2, sys, os
from scipy.spatial import cKDTree
from concurrent.futures import ProcessPoolExecutor
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)

def spec(n, seed, beta=1.8, lo=1, hi=None, ax=1.0, ay=1.0):
    r = np.random.default_rng(seed); f = np.fft.fft2(r.normal(size=(n, n))); k = np.fft.fftfreq(n) * n
    kx, ky = np.meshgrid(k * ax, k * ay); q = np.hypot(kx, ky); a = np.where(q >= lo, np.maximum(q, 1e-3) ** (-beta), 0)
    if hi: a = a * np.exp(-(q / hi) ** 4)
    z = np.fft.ifft2(f * a).real; return (z - z.mean()) / z.std()
def norm01(z, s=2.6): return np.clip(z / (2 * s) + .5, 0, 1)
def vor(n, m, seed, k=2, jitter=None, warp=0):
    r = np.random.default_rng(seed); p = r.random((m, 2)) * n; y, x = np.mgrid[0:n, 0:n].astype(float)
    if warp: x = x + spec(n, seed + 5, 1.6, 2, 60) * warp; y = y + spec(n, seed + 6, 1.6, 2, 60) * warp
    d, i = cKDTree(p, boxsize=n).query(np.stack([x.ravel() % n, y.ravel() % n], 1), k=k, workers=1); return d.reshape(n, n, k), i.reshape(n, n, k), r
def normal(h, metres, n):      # h in metri
    g = metres / n; dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * g); dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * g)
    z = 1 / np.sqrt(1 + dx * dx + dy * dy); return -dx * z, dy * z    # v verso l'alto
def save(name, h, alb, rough, cav, metres, q=92):
    n = h.shape[0]; nx, ny = normal(h, metres, n); H = (h - h.min()) / (h.max() - h.min() + 1e-9); to8 = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)
    cv2.imwrite(f'{OUT}/{name}_n.webp', cv2.merge([to8(H), to8(ny * .5 + .5), to8(nx * .5 + .5)]), [cv2.IMWRITE_WEBP_QUALITY, q]); cv2.imwrite(f'{OUT}/{name}_m.webp', cv2.merge([to8(cav), to8(rough), to8(alb)]), [cv2.IMWRITE_WEBP_QUALITY, q - 6])
def blur(a, s): return np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * s) ** 2 * (np.add.outer(np.fft.fftfreq(a.shape[0]) ** 2, np.fft.fftfreq(a.shape[1]) ** 2)))).real

def asphalt():
    n, M = 2048, 1.6; h = np.zeros((n, n)); alb = np.full((n, n), .30)
    for m, amp, sd in ((9000, .0020, 1), (26000, .0011, 2)):         # inerti grandi e piccoli affioranti dal bitume
        d, i, r = vor(n, m, sd, 2, warp=3); R = n / np.sqrt(m) * .56; dome = np.clip(1 - (d[..., 0] / R) ** 2.4, 0, 1); lev = r.uniform(.15, 1, m)[i[..., 0]]; col = np.clip(r.normal(.52, .16, m), .2, .98)[i[..., 0]]
        edge = np.clip((d[..., 1] - d[..., 0]) / 4, 0, 1); s = np.clip(dome * 1.5, 0, 1) * edge * lev; nh = s * amp; w = np.clip((nh - h) / 3e-4, 0, 1); h = np.maximum(h, nh); alb = alb * (1 - w) + col * w
    mac = spec(n, 9, 2.2, 1, 40); h += spec(n, 3, 1.4, 60) * 1.0e-4 + mac * 3.5e-4; alb *= 1 + .10 * mac + .05 * spec(n, 4, 1, 80)
    cav = norm01((h - blur(h, 6)) / 4e-4, 2); save('asphalt', h, alb, .80 + .10 * spec(n, 5, 1.2, 20) * .4 - .18 * (1 - cav) + .02, cav, M)
def plaster():
    n, M = 2048, 2.4; tr = spec(n, 11, 2.0, 2, 60, 1.0, 1.5); fine = spec(n, 12, 1.0, 90, 700); mid = spec(n, 13, 1.7, 14, 200)
    d, i, r = vor(n, 420, 14, 2, warp=30); step = r.normal(0, 1, 420)[i[..., 0]]; step = blur(step, 7)          # passate di frattazzo e mani di pittura
    h = tr * .0011 + mid * .00042 + fine * .00011 + step * .00028; pit = np.clip(-spec(n, 15, 1.1, 60, 260) - 2.5, 0, 1); h -= pit * .0018
    alb = .80 + .035 * spec(n, 16, 1.8, 2, 120) + .02 * step + .012 * fine - .25 * pit; cav = norm01((h - blur(h, 14)) / 5e-4, 2); save('plaster', h, alb, .72 + .06 * spec(n, 17, 1.6, 3) * .6 + .06 * (1 - cav), cav, M)
def paint():
    n, M = 1024, .9; br = spec(n, 21, 1.1, 8, None, 9.0, 1.0); gr = spec(n, 22, 1.5, 3, 200, 5.0, 1.0); chip = np.clip(spec(n, 23, 1.7, 6, 220) - 2.35, 0, .5) * 2
    h = br * 3.0e-5 + gr * 1.1e-4 + spec(n, 24, 1.8, 3, 40) * 1.2e-4 - chip * 4e-4; alb = .84 + .02 * gr + .03 * spec(n, 25, 1.9, 2, 60) - .38 * chip; save('paint', h, alb, .42 + .05 * spec(n, 26, 1.6, 3) + .35 * chip, 1 - chip * .6, M)
def wood():
    n, M = 1024, .9; a = spec(n, 31, 1.4, 4, None, 14., 1.0); b = spec(n, 32, 1.7, 2, 120, 6., 1.0); crack = np.clip(spec(n, 33, 1.5, 5, 300, 18., 1.0) - 1.7, 0, 1); h = a * 2.2e-4 + b * 4e-4 - crack * 2.2e-3
    save('wood', h, .62 + .10 * b + .07 * a - .42 * crack, .84 - .06 * b, 1 - crack, M)
def concrete():
    n, M = 1024, 1.6; mid = spec(n, 41, 1.6, 6, 200); fine = spec(n, 42, .8, 70); pit = np.clip(-spec(n, 43, 1.0, 50, 300) - 2.1, 0, 1); h = mid * 4.5e-4 + fine * 1.9e-4 - pit * 1.6e-3
    save('concrete', h, .70 + .07 * spec(n, 44, 1.8, 2, 120) + .04 * fine - .22 * pit, .82 + .05 * mid * .6, 1 - pit * .8, M)
def metal():
    n, M = 1024, .5; rust = np.clip(spec(n, 51, 1.7, 5, 220) - 1.5, 0, 1); h = spec(n, 52, 1.3, 20) * 3.2e-5 + rust * 2e-4; save('metal', h, .88 - .5 * rust + .03 * spec(n, 53, 1.7, 3, 80), .40 + .45 * rust + .05 * spec(n, 54, 1.5, 4), 1 - rust, M)
def grunge():
    n = 1024; lf = norm01(spec(n, 61, 2.0, 1, 90)); st = norm01(spec(n, 62, 1.35, 3, 260, 1.0, 14.), 2.2)       # colature verticali
    d, i, r = vor(n, 70, 63, 2, warp=26); ck = np.clip(1 - (d[..., 1] - d[..., 0]) / 3.2, 0, 1) * (norm01(spec(n, 64, 2, 1, 20)) > .56)
    to8 = lambda a: (np.clip(a, 0, 1) * 255).astype(np.uint8); cv2.imwrite(f'{OUT}/grunge.webp', cv2.merge([to8(blur(ck.astype(float), .7)), to8(st), to8(lf)]), [cv2.IMWRITE_WEBP_QUALITY, 90])
def roadmask():
    # 8 m x 160 m a partire da y=-10. R: rattoppi e macchie, G: crepe e giunti, B: profondità delle conche (pozzanghere)
    W, Hh = 1024, 8192; m = 8.0 / W; my = 160.0 / Hh; r = np.random.default_rng(77); Y, X = np.mgrid[0:Hh, 0:W].astype(np.float32); Xm = X * m - 4; Ym = Y * my - 10
    def f2(seed, fx, fy, beta=1.8):
        q = np.random.default_rng(seed); w = q.normal(size=(Hh // 4, W // 4)); F = np.fft.fft2(w); kx = np.fft.fftfreq(W // 4) * (W // 4) / 8; ky = np.fft.fftfreq(Hh // 4) * (Hh // 4) / 160
        a = np.hypot(*np.meshgrid(kx / fx, ky / fy)); z = np.fft.ifft2(F * (1 + a ** 2) ** (-beta)).real; z = (z - z.mean()) / z.std(); return cv2.resize(z.astype(np.float32), (W, Hh), interpolation=cv2.INTER_CUBIC)
    # pozzanghere: allungate nella pendenza, lungo i solchi delle ruote e la cunetta
    basin = f2(1, .55, .22) * .75 + f2(2, 1.4, .7) * .28; rut = np.exp(-((np.abs(Xm) - 1.05) / .55) ** 2) * .55 + np.exp(-((np.abs(Xm) - 3.72) / .30) ** 2) * 1.15 - .25; pud = basin + rut + .35 * np.sin(Ym * .16 + .6)
    for x, y, a, b, k in ((1.7, 14, 1.0, 2.6, 1.5), (-1.3, 26, .8, 2.2, 1.3), (.6, 39, 1.3, 3.0, 1.6), (2.0, 55, .9, 2.4, 1.4), (-.9, 64, 1.1, 2.8, 1.5), (1.4, 97, 1.2, 3.0, 1.5), (-1.6, 108, .9, 2.4, 1.3)): pud += k * np.exp(-(((Xm - x) / a) ** 2 + ((Ym - y) / b) ** 2))
    stain = .5 + .16 * f2(3, .5, .3); patch = np.zeros((Hh, W), np.float32); joint = np.zeros((Hh, W), np.float32)
    for k in range(26):                                             # rattoppi con giunto sigillato
        cx, cy, w, l = r.uniform(-3.2, 3.2), r.uniform(-8, 148), r.uniform(.4, 1.5), r.uniform(.6, 4.5); ang = r.normal(0, 2); box = cv2.boxPoints((((cx + 4) / m, (cy + 10) / my), (w / m, l / my), ang)); q = box + r.normal(0, 1.5, (4, 2)); q = q.astype(np.int32)
        t = np.zeros((Hh, W), np.uint8); cv2.fillPoly(t, [q], 255, cv2.LINE_AA); patch = np.maximum(patch * (1 - t / 255.), t / 255. * r.uniform(.45, 1)); cv2.polylines(joint, [q], True, .7, 2, cv2.LINE_AA)
    ck = np.zeros((Hh, W), np.float32)
    def walk(x, y, a, n, th, depth=0):
        pts = [(x, y)]
        for i in range(n):
            a += r.normal(0, .30); x += np.cos(a) * .10; y += np.sin(a) * .10; pts.append((x, y))
            if r.random() < .05 and depth < 2: walk(x, y, a + r.choice([-1, 1]) * r.uniform(.6, 1.4), n // 3, max(1, th - 1), depth + 1)
        p = np.array([((px + 4) / m, (py + 10) / my) for px, py in pts]); cv2.polylines(ck, [(p * 16).astype(np.int32)], False, r.uniform(.5, 1), th, cv2.LINE_AA, 4)
    for k in range(120): walk(r.uniform(-3.9, 3.9), r.uniform(-9, 149), r.choice([0, np.pi / 2, np.pi / 2]) + r.normal(0, .35), r.integers(14, 90), 1 if r.random() < .7 else 2)
    for k in range(16):                                             # ragnatele di fatica del manto
        cx, cy = r.uniform(-3, 3), r.uniform(-6, 145); p = r.normal(0, 1, (60, 2)) * [.5, .9] + [cx, cy]; d, i = cKDTree(p).query(np.stack([Xm[::1, ::1].ravel()[(s := (np.abs(Xm - cx) < 1.3) & (np.abs(Ym - cy) < 2.3)).ravel()], Ym.ravel()[s.ravel()]], 1), k=2)
        e = np.clip(1 - (d[:, 1] - d[:, 0]) / .022, 0, 1); f = np.exp(-(((Xm[s] - cx) / .8) ** 2 + ((Ym[s] - cy) / 1.4) ** 2)); ck[s] = np.maximum(ck[s], e * f * .9)
    to8 = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)
    img = cv2.merge([to8(pud / 6 + .5), to8(np.maximum(ck, joint * .55)), to8(stain * .55 + patch * .45)])
    for i in (0, 1): cv2.imwrite(f'{OUT}/road{i}.webp', img[i * Hh // 2:(i + 1) * Hh // 2], [cv2.IMWRITE_WEBP_QUALITY, 88])
if __name__ == '__main__':
    fs = [asphalt, plaster, paint, wood, concrete, metal, grunge, roadmask]
    with ProcessPoolExecutor(4) as ex: [f.result() for f in [ex.submit(f) for f in fs]]
