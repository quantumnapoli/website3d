# Fondo valle: palazzi oltre la strada, chiese con la cupola maiolicata, porto, castello di tufo sull'acqua, traghetti, frangiflutti.
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(__file__))
from comune import *; from meshkit import Builder, gridtris
rng = np.random.default_rng(11); pr = json.load(open(sys.argv[1] + '/profile.json')); PY, PZ = np.array(pr['y']), np.array(pr['z'])
def street_z(y): return np.interp(y, PY, PZ)
def ground(x, y):   # la collina scende fino alla spianata del porto
    s = street_z(np.minimum(y, 420)); t = smooth(380, 860, y); g = s * (1 - t) + (SEA + 3.2) * t; return np.maximum(g + np.abs(x) * .0 + (1 - smooth(300, 900, y)) * (-x) * .035, SEA + 3.0)
B = Builder(); B.lod = 1; I = np.eye(3)
def srgb(h): c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
PAL = [srgb(c) for c in ('#d8c9a6', '#cfae74', '#e3d6ba', '#c98f6a', '#d9b98c', '#b9a68a', '#c77f5e', '#e6ddca', '#a99b84', '#d2a24c')]; COL = [srgb(c) for c in ('#b04a33', '#d49a35', '#e2cfa4', '#d98562', '#e6bf62', '#dba08e')]
def bld(x, y, w, d, h, tint, kind, yaw=0, z=None, base=8, torre=False):
    """kind (aux): 1 = facciata forata, 2 = facciata a nastro, 3 = vetro, 4 = capannone cieco"""
    if y < 700 and (abs(x - 9) < 21 and 424 < y < 482 or abs(x + 26) < 22 and 610 < y < 690): return      # sagrati delle due chiese
    z = float(ground(x, y)) if z is None else z; a = np.degrees(np.arctan2(x, y))
    if not torre and y > 330 and base:      # corridoio visivo: dalla strada si deve vedere l'oceano, qui solo tetti bassi
        k = smooth(-6.4, -4.6, a) * (1 - smooth(6.2, 8.4, a)); lim = max(5.0, (-8 - 70 * y / 1330 - z) * rng.uniform(.45, .98)); h = min(h, lim) * k + h * (1 - k)
    c, s = np.cos(yaw), np.sin(yaw); B.frame([x, y, z], [[c, s, 0], [-s, c, 0], [0, 0, 1]]); u0 = rng.random() * 50
    for p, U, L in (([-w / 2, -d / 2], [1, 0], w), ([w / 2, -d / 2], [0, 1], d), ([w / 2, d / 2], [-1, 0], w), ([-w / 2, d / 2], [0, -1], d)):
        P = np.array([[p[0], p[1], -base], [p[0] + U[0] * L, p[1] + U[1] * L, -base], [p[0] + U[0] * L, p[1] + U[1] * L, h], [p[0], p[1], h]]); n = np.array([U[1], -U[0], 0.]); k = max(1, round(L / 3.4)) * 3.4 / L
        B.add('city', P, np.tile(n, (4, 1)), np.array([[u0, -base], [u0 + L * k, -base], [u0 + L * k, h], [u0, h]]), [[0, 1, 2], [0, 2, 3]], tint, kind)
    B.grid('city', [-w / 2, -d / 2, h - .6 if h > 9 else h], [w, 0, 0], [0, d, 0], 1, 1, tint * .55, 0)
    if h > 12:
        for _ in range(rng.integers(1, 4)):
            a, b = rng.uniform(-.3, .3) * w, rng.uniform(-.3, .3) * d; q = rng.uniform(1.5, min(5, w * .3)); B.box('city', [a - q, b - q * .7, h - 1], [a + q, b + q * .7, h + rng.uniform(1.5, 4)], 0, tint=tint * rng.uniform(.6, .95), aux=0)
        if h > 60 and rng.random() < .6: B.tube('city', [[0, 0, h], [0, 0, h + rng.uniform(8, 20)]], .25, 5, (.5, .5, .5))
B.parts['city'] = []; B.parts['foliage'] = []
# isolati bassi ai lati della strada e oltre
for sg in (-1, 1):
    for row in range(9):
        y = (240 if row == 0 else -20 if row < 4 else 110) + rng.uniform(0, 8); x0 = sg * (12 + row * 15.5)
        while y < 700:
            L = rng.uniform(7, 14); fl = rng.choice([1, 2, 2, 2, 3, 4]) if y < 380 else rng.choice([2, 3, 4, 5, 7, 9]); t = COL[rng.integers(6)] if (rng.random() < .55 and y < 420) else PAL[rng.integers(10)]
            if rng.random() < .93: bld(x0 + rng.normal(0, .6), y + L / 2, 10, L - .2, fl * 3.1 + 1, t * rng.uniform(.8, 1.05), 1, base=10)
            y += L + (9 if rng.random() < .10 else 0)
# citta' piana
for _ in range(1500):
    y = rng.uniform(420, 1180); x = rng.uniform(-900, 900)
    if abs(x) < 9 and y < 520: continue
    h = rng.uniform(11, 27); q = rng.uniform(14, 34); bld(round(x / 38) * 38 + rng.uniform(-4, 4), round(y / 40) * 40 + rng.uniform(-4, 4), q, rng.uniform(14, 30), h, PAL[rng.integers(10)] * rng.uniform(.75, 1.05), 1 if rng.random() < .92 else 2, rng.choice([0, 0, .06, -.05]))
for x, y, w, d, h, k, t in ((-430, 990, 30, 28, 92, 3, 0), (-476, 1015, 34, 28, 84, 2, 9), (-398, 1040, 26, 28, 66, 2, 2), (-520, 960, 30, 24, 74, 3, 7)): bld(x, y, w, d, h, PAL[t], k, torre=True)
def chiesa(x, y, z, k, yaw, col, maio):
    """Chiesa: navata, tamburo con lesene, cupola a embrici maiolicati, lanterna e campanile."""
    c, s = np.cos(yaw), np.sin(yaw); F = lambda: B.frame([x, y, z], [[c * k, s * k, 0], [-s * k, c * k, 0], [0, 0, k]]); F(); L = PAL[7]
    B.box('city', [-7, -16, -8], [7, 14, 13], 0, tint=col, aux=0); B.box('city', [-12, -5, -8], [12, 6, 12], 0, tint=col * .96, aux=0); B.box('city', [-7.4, -16.4, 12.4], [7.4, 14.4, 13.4], 0, tint=L, aux=0)
    for sg in (-1, 1): P = np.array([[-7, 0, 13.4], [7, 0, 13.4], [0, 0, 17]]) + [0, -16.2 if sg < 0 else 14.2, 0]; B.add('city', P, np.tile([0, sg, 0.], (3, 1)), P[:, ::2], [[0, 1, 2] if sg < 0 else [0, 2, 1]], L, 0)
    F(); o = (0, 0, 0); n = 32; R0 = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0.]])
    def tornio(prof, tint, seg=n):                                          # superficie di rivoluzione con asse verticale
        prof = np.asarray(prof, float); a = np.linspace(0, 2 * np.pi, seg + 1); P = np.concatenate([np.stack([r_ * np.cos(a), r_ * np.sin(a), 0 * a + h_], 1) for r_, h_ in prof]); d = np.gradient(prof, axis=0); N = np.concatenate([np.stack([np.cos(a) * e[1], np.sin(a) * e[1], 0 * a - e[0]], 1) for e in d]); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; T = gridtris(seg, len(prof) - 1); g = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); sg = np.sign((g * N[T[:, 0]]).sum(1).sum()); B.add('city', P, N, P[:, :2], T if sg > 0 else T[:, ::-1], tint, 0)
    tornio([[6.6, 11], [6.6, 13.2], [6.1, 13.4], [6.1, 19.2], [6.7, 19.5], [6.7, 20.2], [6.2, 20.3]], L * .92)
    for i in range(8): a = i * np.pi / 4 + .39; q = np.array([np.cos(a), np.sin(a)]); t = np.array([-q[1], q[0]]); P = np.array([[*(q * 6.16 + t * e), h_] for h_, e in ((14.4, -.9), (14.4, .9), (18.3, .9), (18.3, -.9))]); B.add('city', P, np.tile([*q, 0], (4, 1)), P[:, :2], [[0, 1, 2], [0, 2, 3]], (.05, .05, .05), 0)
    t = np.linspace(0, np.pi / 2 * .94, 15); pr_ = np.stack([6.2 * np.cos(t), 20.3 + 6.6 * np.sin(t)], 1); a = np.arange(n + 1); tt = np.concatenate([np.array([maio[(q // 4) % 2] * (1.0 if (k_ + q) % 3 else .82) for q in a]) for k_ in range(15)]); tornio(pr_, tt); tornio([[1.1, 26.6], [1.1, 29.2], [1.4, 29.3], [.9, 30.2], [.12, 31.4], [.05, 33.4]], L * .95, 12)
    for h0, h1, w in ((-8, 22, 2.3), (22, 28, 2.0), (28, 32, 1.6)): B.box('city', [10 - w, 10 - w, h0], [10 + w, 10 + w, h1], 0, tint=col * 1.02, aux=0); B.box('city', [10 - w - .3, 10 - w - .3, h1 - .5], [10 + w + .3, 10 + w + .3, h1], 0, tint=L, aux=0)
    for q in range(4): a = q * np.pi / 2; u, v = np.array([np.cos(a), np.sin(a)]), np.array([-np.sin(a), np.cos(a)]); P = np.array([[*(np.array([10, 10]) + u * 2.03 + v * e), h_] for h_, e in ((23, -.7), (23, .7), (26.6, .7), (26.6, -.7))]); B.add('city', P, np.tile([*u, 0], (4, 1)), P[:, :2], [[0, 1, 2], [0, 2, 3]], (.045, .04, .04), 0)
    B.lathe('city', [[.0001, 0], [.0002, .001]], (0, 0, 0), 3); P = np.array([[8.4, 8.4, 32], [11.6, 8.4, 32], [11.6, 11.6, 32], [8.4, 11.6, 32], [10, 10, 36.5]]); [B.add('city', P[[i, (i + 1) % 4, 4]], np.tile(np.array([[0, -1, .5], [1, 0, .5], [0, 1, .5], [-1, 0, .5]][i]) / 1.118, (3, 1)), P[[i, (i + 1) % 4, 4], :2], [[0, 1, 2]], maio[0], 0) for i in range(4)]
VERDE, GIALLO, BLU = srgb('#3f7a58'), srgb('#d2a93c'), srgb('#3d6a8e')
chiesa(9.5, 450, float(ground(9.5, 450)) - 1, .80, .10, PAL[0], (VERDE, GIALLO)); chiesa(-26, 650, float(ground(-26, 650)) - 4, 1.05, -.18, PAL[4], (BLU, GIALLO)); chiesa(150, 700, float(ground(150, 700)), 1.2, .3, PAL[2], (VERDE, srgb('#c9c0a4')))
# banchine, capannoni, container
z0 = SEA + 3.0; B.frame([0, 0, 0], I)
def quay(x0, y0, x1, y1): B.box('city', [x0, y0, SEA - 6], [x1, y1, z0], 0, tint=(.30, .28, .25), aux=0)
quay(-1600, 760, 1600, 1240)
for x0, x1, y1 in ((-420, -330, 1620), (-150, -122, 1420), (118, 150, 1470), (360, 470, 1660), (640, 760, 1720)): quay(x0, 1240, x1, y1)
for x0, x1, y1 in ((-420, -330, 1620), (360, 470, 1660)):
    for y in np.arange(1265, y1 - 60, 58):
        if rng.random() < .55: bld((x0 + x1) / 2, y + 22, (x1 - x0) * .5, 44, rng.uniform(9, 14), PAL[rng.integers(10)] * .9, 4, 0, z0, 0)
CC = [srgb(c) for c in ('#a63a2a', '#2f5f8f', '#d9822b', '#3f7f5f', '#c9c4b8', '#7d2f3f', '#466a8a')]
for _ in range(240):
    x = rng.choice([374, 388, 440, 454]) + rng.choice([0, 6.2]); y = 1262 + 13 * rng.integers(0, 30)
    for l in range(rng.integers(1, 5)): B.box('city', [x, y, z0 + 2.6 * l], [x + 2.45 * 2, y + 12.2, z0 + 2.6 * l + 2.55], 0, tint=CC[rng.integers(7)] * rng.uniform(.7, 1.1), aux=5)
def crane(x, y, s, col):
    B.frame([x, y, z0], [[s, 0, 0], [0, 1, 0], [0, 0, 1]]); r = .75
    for a in (-13, 13):
        for b in (-9, 9): B.tube('city', [[a, b, 0], [a, b, 46]], r, 6, col)
        B.tube('city', [[a, -9, 30], [a, 9, 30]], r, 6, col); B.tube('city', [[a, -9, 10], [a, 9, 10]], r, 6, col)
    for b in (-9, 9): B.tube('city', [[-13, b, 46], [13, b, 46]], r, 6, col); B.tube('city', [[-13, b, 14], [13, b, 46]], .5, 5, col)
    up = rng.random() < .5; tip = np.array([30, 0, 98]) if up else np.array([64, 0, 47])
    for b in (-3, 3): B.tube('city', [[-30, b, 46], [13, b, 46], tip + [0, b, 0]], .8, 6, col)
    for q in np.linspace(.1, 1, 9): p = np.array([13, 0, 46]) * (1 - q) + tip * q; B.tube('city', [p + [0, -3, 0], p + [0, 3, 0]], .35, 4, col)
    B.tube('city', [[-4, 0, 46], [0, 0, 78], tip * .75 + np.array([13, 0, 46]) * .25], .4, 5, col); B.tube('city', [[-30, 0, 46], [0, 0, 78]], .4, 5, col); B.box('city', [-24, -4, 46], [-10, 4, 52], 0, tint=col, aux=0)
for x, y, s in ((466, 1400, 1), (466, 1500, 1), (366, 1560, -1)): crane(x, y, s, srgb('#c23b2a') if rng.random() < .5 else srgb('#d8d6cf'))
def ship(x, y, L, w, yaw, hull, cargo=True):
    c, s = np.cos(yaw), np.sin(yaw); B.frame([x, y, SEA], [[c, s, 0], [-s, c, 0], [0, 0, 1]]); t = np.linspace(0, 1, 15); hw = w / 2 * np.minimum(1, np.minimum((1 - t) / .16, 1) ** .6 * np.minimum(.75 + t / .3, 1)); X = -L / 2 + L * t; H = 9 + 4 * t ** 6
    for sg in (-1, 1):
        P = np.concatenate([np.stack([X * .985, sg * hw * .82, 0 * t - 1], 1), np.stack([X, sg * hw, 0 * t + 3.2], 1), np.stack([X, sg * hw, H], 1)]); N = np.tile([0, sg, .05], (45, 1)); T = gridtris(14, 2, sg > 0); tt = np.concatenate([np.tile(srgb('#7a2a22'), (15, 1)), np.tile(hull, (30, 1))]); B.add('city', P, N, P[:, :2], T, tt, 0)
    P = np.concatenate([np.stack([X, -hw, H - 1], 1), np.stack([X, hw, H - 1], 1)]); B.add('city', P, np.tile([0, 0, 1.], (30, 1)), P[:, :2], gridtris(14, 1), srgb('#7d5a4a'), 0); B.grid('city', [-L / 2, w * .375, -1], [0, -w * .75, 0], [0, 0, 10], 1, 1, hull, 0)
    B.box('city', [-L * .46, -w * .42, 8], [-L * .37, w * .42, 30], 0, tint=PAL[7], aux=1); B.box('city', [-L * .45, -w * .5, 24], [-L * .40, w * .5, 27], 0, tint=PAL[7], aux=0); B.box('city', [-L * .49, -3, 8], [-L * .465, 3, 34], 0, tint=CC[0], aux=0)
    if cargo:
        for i in np.arange(-L * .34, L * .40, 13.2):
            for j in np.arange(-w * .42, w * .40, 5.0): 
                for l in range(rng.integers(2, 6)): B.box('city', [i, j, 8.5 + 2.6 * l], [i + 12.2, j + 4.9, 11 + 2.6 * l], 0, tint=CC[rng.integers(7)] * rng.uniform(.7, 1.1), aux=5)
BIANCO = srgb('#e9e7e0')
def traghetto(x, y, L, w, yaw, fascia):                                       # scafo bianco con fascia, ponti a gradoni con finestrature, fumaiolo
    ship(x, y, L, w, yaw, BIANCO * .96, False); n = 4
    for i in range(n): a, b = -L * (.44 - .012 * i), L * (.36 - .060 * i); B.box('city', [a, -w * (.47 - .02 * i), 9 + 3 * i], [b, w * (.47 - .02 * i), 12 + 3 * i], 0, tint=BIANCO, aux=2); B.box('city', [a - .5, -w * (.49 - .02 * i), 11.8 + 3 * i], [b + .8, w * (.49 - .02 * i), 12.1 + 3 * i], 0, tint=BIANCO, aux=0)
    B.box('city', [-L * .30, -2.6, 21], [-L * .23, 2.6, 28], 0, tint=fascia, aux=0); B.tube('city', [[L * .1, 0, 21], [L * .08, 0, 31]], .3, 5, BIANCO)
def castello(x, y, k=1.):
    """Castello di tufo su un isolotto: cortine a scarpa, torri tozze, finestre rade, molo."""
    T = srgb('#c29f66') * .82; B.frame([x, y, SEA], np.eye(3) * k); r = np.random.default_rng(4)
    B.box('city', [-52, -24, -2], [50, 26, 3.4], 0, tint=(.20, .17, .13), aux=0); 
    for x0, y0, x1, y1, h in ((-44, -18, 38, 20, 17), (-40, -14, -12, 16, 25), (-8, -12, 30, 14, 22), (14, -10, 34, 12, 28), (-30, -8, -18, 6, 31), (38, -10, 46, 8, 11)):
        t = T * r.uniform(.9, 1.08); s_ = .9; V8 = np.array([[x0 - s_, y0 - s_, 2], [x1 + s_, y0 - s_, 2], [x1 + s_, y1 + s_, 2], [x0 - s_, y1 + s_, 2], [x0, y0, h], [x1, y0, h], [x1, y1, h], [x0, y1, h]])
        for f, nn in (([0, 1, 5, 4], [0, -1, .05]), ([1, 2, 6, 5], [1, 0, .05]), ([2, 3, 7, 6], [0, 1, .05]), ([3, 0, 4, 7], [-1, 0, .05]), ([4, 5, 6, 7], [0, 0, 1])): B.add('city', V8[f], np.tile(nn, (4, 1)), V8[f][:, :2], [[0, 1, 2], [0, 2, 3]], t, 0)
        B.box('city', [x0 - .5, y0 - .5, h - 2.2], [x1 + .5, y1 + .5, h - 1.6], 0, tint=t * 1.05, aux=0)
        for q in np.arange(x0 + 4, x1 - 3, 7.5): e = r.uniform(.45, .75) * h; B.grid('city', [q, y0 - .55, e], [1.3, 0, 0], [0, 0, 2.2], 1, 1, (.05, .04, .035), 0)
    B.box('city', [-6, -140, 1.2], [2, -24, 3.2], 0, tint=(.24, .20, .15), aux=0)
castello(-74, 1640, 1.15)
traghetto(62, 1700, 128, 21, 2.75, srgb('#2f5f8f')); traghetto(-150, 2650, 96, 17, .25, srgb('#b0412f')); traghetto(120, 3300, 150, 24, -.2, srgb('#2f6f5f')); ship(520, 1540, 180, 28, 1.571, srgb('#2c4a3c')); ship(-330, 3600, 210, 32, .1, srgb('#30302e'))
for x, y, L, a in ((8, 1480, 16, .5), (-20, 1890, 13, 2.2), (32, 2160, 15, .2), (96, 1560, 12, 1.1), (-52, 2300, 14, -.4), (14, 2750, 18, .9), (70, 2480, 15, 2.0)):   # vele e gozzi
    c, s = np.cos(a), np.sin(a); B.frame([x, y, SEA], [[c, s, 0], [-s, c, 0], [0, 0, 1]]); B.box('city', [-L * .5, -1.6, -.4], [L * .5, 1.6, 1.3], 0, tint=BIANCO, aux=0); B.tube('city', [[0, 0, 1], [0, 0, L * 1.25]], .12, 5, (.7, .7, .7)); P = np.array([[-.2, 0, 2.4], [-L * .46, .5, 2.4], [-.2, 0, L * 1.2]]); [B.add('city', P, np.tile([0, q, 0.], (3, 1)), P[:, ::2], [[0, 1, 2]] if q > 0 else [[0, 2, 1]], BIANCO, 0) for q in (1, -1)]
# frangiflutti
B.frame([0, 0, 0], I)
for y0, x0, x1 in ((2020, -700, 90), (2140, 150, 1100)):
    n = int((x1 - x0) / 4); a = np.linspace(x0, x1, n + 1); w = 9 + rng.normal(0, 1.2, n + 1); h = 4.2 + rng.normal(0, .7, n + 1); c = y0 + 14 * np.sin(a * .003); P = np.concatenate([np.stack([a, c - w * 1.6, 0 * a + SEA - 1], 1), np.stack([a, c - w * .4, h + SEA], 1), np.stack([a, c + w * .4, h + SEA], 1), np.stack([a, c + w * 1.6, 0 * a + SEA - 1], 1)]); N = np.concatenate([np.tile(v, (n + 1, 1)) for v in ([0, -.7, .7], [0, -.3, .9], [0, .3, .9], [0, .7, .7])]); B.add('city', P, N, P[:, :2], gridtris(n, 3), (.13, .12, .11), 0)
# terreno sotto la citta'
xs = np.linspace(-1600, 1600, 121); ys = np.concatenate([np.linspace(60, 420, 60), np.linspace(435, 1240, 60)]); X, Y = np.meshgrid(xs, ys); Z = ground(X, Y) - .9; Z = np.where((np.abs(X) < 16) & (Y < 420), Z - 3, Z); B.add('city', np.stack([X, Y, Z], -1).reshape(-1, 3), np.tile([0, 0, 1.], (X.size, 1)), np.stack([X, Y], -1).reshape(-1, 2), gridtris(120, 119), (.10, .105, .085), 6)
# alberi: chiome a ciuffi (sfere deformate), viste solo da lontano
g = (1 + 5 ** .5) / 2; V = np.array([[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]]) / np.hypot(1, g); F = np.array([[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]])
mid = {}; Vl = V.tolist(); F2 = []
def m(a, b):
    k = (min(a, b), max(a, b))
    if k not in mid: v = np.array(Vl[a]) + np.array(Vl[b]); mid[k] = len(Vl); Vl.append((v / np.linalg.norm(v)).tolist())
    return mid[k]
for a, b, c in F: x, y, z = m(a, b), m(b, c), m(c, a); F2 += [[a, x, z], [b, y, x], [c, z, y], [x, y, z]]
V, F = np.array(Vl), np.array(F2); B.frame([0, 0, 0], I)
def albero(x, y, R):
    """Albero vicino alla strada: fusto, rami e chioma a palchi fatta di ciuffi di foglie, con un cuore scuro."""
    z = float(ground(x, y)); H = R * 1.55; B.tube('city', [[x, y, z - 1], [x + rng.normal(0, .15), y, z + H * .6], [x, y, z + H]], .17, 7, (.09, .07, .055), 0); t = np.array([.036, .056, .021]) * rng.uniform(.8, 1.25)
    for q in range(8):
        a = q * 2.4 + rng.random(); r = R * .62 * np.sqrt(q / 7); c = np.array([x + r * np.cos(a), y + r * np.sin(a), z + H + R * (.75 - .5 * (r / R) ** 2) + rng.normal(0, .12) * R]); k = R * rng.uniform(.42, .60); B.add('foliage', c + V * k * .80 * [1, 1, .8], V, V[:, :2], F, t * .35, 0)
        n = 260; d = rng.normal(size=(n, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); d[:, 2] = np.where(d[:, 2] < -.3, -d[:, 2], d[:, 2]); nn = d + rng.normal(0, .55, (n, 3)); nn /= np.linalg.norm(nn, axis=1, keepdims=True); e = np.cross(nn, rng.normal(size=(n, 3))); e /= np.linalg.norm(e, axis=1, keepdims=True); f = np.cross(nn, e); C = c + d * k * rng.uniform(.72, 1.12, (n, 1)) * [1, 1, .8]; w = rng.uniform(.13, .26, (n, 1)) * R / 3.2
        P = np.stack([C - e * w, C - f * w * .7, C + e * w, C + f * w * .7], 1).reshape(-1, 3); i = np.arange(n)[:, None] * 4; B.add('foliage', P, np.repeat(d * .75 + nn * .4, 4, 0) / 1.0, P[:, :2], np.concatenate([i + [0, 1, 2], i + [0, 2, 3]]), np.repeat(t * rng.uniform(.55, 1.5, (n, 1)) * (.65 + .45 * np.clip(d[:, 2:] + .3, 0, 1)), 4, 0), 0)
for y in np.arange(246, 408, 17.):
    for sg in (-1, 1):
        if rng.random() < .85: albero(sg * rng.uniform(5.5, 5.9), y + rng.uniform(-3, 3), rng.uniform(1.6, 2.15))
for _ in range(950):
    y = 240 + rng.exponential(230); x = rng.choice([-1, 1]) * rng.uniform(17, 700); z = float(ground(x, y)); R = rng.uniform(2.2, 4.6)
    if y > 1200 or (abs(x) < 34 and 395 < y < 700) or (abs(x) < 26 and y < 430): continue
    if rng.random() < .38:                                                  # pino domestico: chioma piatta su un fusto alto
        R *= 1.35; c = np.array([x, y, z + R * 2.3]); B.tube('city', [[x, y, z - 1], c], .22, 5, (.10, .07, .05), 0)
        for _ in range(3): d = V * (R * rng.uniform(.6, .95) * (1 + rng.normal(0, .10, (len(V), 1)))) * [1, 1, .36]; B.add('foliage', c + rng.normal(0, .35, 3) * R * [1, 1, .16] + d, V, d[:, :2], F, np.array([.034, .058, .020]) * rng.uniform(.8, 1.4), 0)
        continue
    for _ in range(2): c = np.array([x, y, z + R * 1.1]) + rng.normal(0, .45, 3) * R * [1, 1, .5]; d = V * (R * rng.uniform(.6, 1) * (1 + rng.normal(0, .13, (len(V), 1)))) * [1, 1, .8]; B.add('foliage', c + d, V, d[:, :2], F, np.array([.040, .062, .022]) * rng.uniform(.7, 1.5), 0)
o = {}
for k in ('city', 'foliage'):
    L = B.parts[k]; off = np.cumsum([0] + [len(p[0]) for p in L[:-1]])
    for q, i in zip('PNUCA', (0, 1, 2, 4, 5)): o[f'{k}_{q}'] = np.concatenate([p[i] for p in L]).astype(np.float32)
    o[k + '_T'] = np.concatenate([p[3] + f for p, f in zip(L, off)]).astype(np.int32); print(k, len(o[k + '_P']), len(o[k + '_T']))
np.savez(sys.argv[1] + '/city.npz', **o)
