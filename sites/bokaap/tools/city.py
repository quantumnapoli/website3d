# Fondo valle: isolati bassi dopo la strada, torri della Foreshore, porto con gru, container e navi, frangiflutti, oceano.
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(__file__))
from comune import *; from meshkit import Builder, gridtris
rng = np.random.default_rng(11); pr = json.load(open(sys.argv[1] + '/profile.json')); PY, PZ = np.array(pr['y']), np.array(pr['z'])
def street_z(y): return np.interp(y, PY, PZ)
def ground(x, y):   # la collina scende fino alla spianata del porto
    s = street_z(np.minimum(y, 420)); t = smooth(380, 860, y); g = s * (1 - t) + (SEA + 3.2) * t; return np.maximum(g + np.abs(x) * .0 + (1 - smooth(300, 900, y)) * (-x) * .035, SEA + 3.0)
B = Builder(); B.lod = 1; I = np.eye(3)
def srgb(h): c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
PAL = [srgb(c) for c in ('#d9d3c6', '#c9beab', '#e6e1d6', '#b9ada0', '#d8c9b0', '#a8a39b', '#c7a88c', '#e9e4da', '#8f8a84', '#b8c0c4')]; COL = [srgb(c) for c in ('#e2558f', '#f0bd2f', '#86cfb0', '#b192d2', '#5fa7c9', '#e07a4a')]
def bld(x, y, w, d, h, tint, kind, yaw=0, z=None, base=8, torre=False):
    """kind (aux): 1 = facciata forata, 2 = facciata a nastro, 3 = vetro, 4 = capannone cieco"""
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
        y = (240 if row == 0 else 120 if row < 4 else 150) + rng.uniform(0, 8); x0 = sg * (12 + row * 15.5)
        while y < 700:
            L = rng.uniform(7, 14); fl = rng.choice([1, 2, 2, 2, 3, 4]) if y < 380 else rng.choice([2, 3, 4, 5, 7, 9]); t = COL[rng.integers(6)] if (rng.random() < .55 and y < 420) else PAL[rng.integers(10)]
            if rng.random() < .93: bld(x0 + rng.normal(0, .6), y + L / 2, 10, L - .2, fl * 3.1 + 1, t * rng.uniform(.8, 1.05), 1, base=10)
            y += L + (9 if rng.random() < .10 else 0)
# citta' piana
for _ in range(1500):
    y = rng.uniform(420, 1180); x = rng.uniform(-900, 900)
    if abs(x) < 9 and y < 520: continue
    core = np.exp(-((x - 60) / 330) ** 2 - ((y - 900) / 210) ** 2); h = rng.uniform(8, 24) + core * rng.exponential(26); k = rng.choice([1, 1, 2, 2, 3]) if h > 20 else 1; q = rng.uniform(14, 34); bld(round(x / 38) * 38 + rng.uniform(-4, 4), round(y / 40) * 40 + rng.uniform(-4, 4), q, rng.uniform(14, 30), min(h, 70), PAL[rng.integers(10)] * rng.uniform(.75, 1.05), k, rng.choice([0, 0, .06, -.05]))
for x, y, w, d, h, k, t in ((-118, 930, 30, 28, 112, 2, 0), (-176, 985, 36, 28, 96, 3, 9), (-150, 890, 24, 30, 74, 2, 2), (-96, 1040, 28, 24, 66, 1, 4), (158, 1040, 34, 26, 88, 3, 5), (-206, 1075, 30, 26, 120, 2, 7), (196, 960, 30, 28, 104, 2, 1), (-240, 940, 36, 30, 88, 3, 9), (238, 1080, 34, 28, 78, 2, 3), (142, 905, 26, 24, 58, 1, 2)): bld(x, y, w, d, h, PAL[t], k, torre=True)
# banchine, capannoni, container
z0 = SEA + 3.0; B.frame([0, 0, 0], I)
def quay(x0, y0, x1, y1): B.box('city', [x0, y0, SEA - 6], [x1, y1, z0], 0, tint=(.30, .28, .25), aux=0)
quay(-1600, 760, 1600, 1240)
for x0, x1, y1 in ((-420, -330, 1620), (-190, -96, 1700), (70, 180, 1760), (360, 470, 1660), (640, 760, 1720)): quay(x0, 1240, x1, y1)
for x0, x1, y1 in ((-420, -330, 1620), (-190, -96, 1700), (70, 180, 1760), (360, 470, 1660)):
    for y in np.arange(1265, y1 - 60, 58):
        if rng.random() < .55: bld((x0 + x1) / 2, y + 22, (x1 - x0) * .5, 44, rng.uniform(9, 14), PAL[rng.integers(10)] * .9, 4, 0, z0, 0)
CC = [srgb(c) for c in ('#a63a2a', '#2f5f8f', '#d9822b', '#3f7f5f', '#c9c4b8', '#7d2f3f', '#466a8a')]
for _ in range(520):
    x = rng.choice([84, 98, 150, 164, 374, 388, 440, 454]) + rng.choice([0, 6.2]); y = 1262 + 13 * rng.integers(0, 34)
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
for x, y, s in ((176, 1330, 1), (176, 1420, 1), (176, 1560, 1), (-102, 1420, 1), (-102, 1530, 1), (466, 1400, 1), (466, 1500, 1), (366, 1560, -1)): crane(x, y, s, srgb('#c23b2a') if rng.random() < .5 else srgb('#d8d6cf'))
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
ship(40, 1530, 190, 30, 1.571, srgb('#26394f')); ship(-240, 1500, 150, 24, 1.571, srgb('#7f2f28')); ship(520, 1540, 180, 28, 1.571, srgb('#2c4a3c')); ship(-60, 3300, 230, 34, .25, srgb('#3a2320')); ship(330, 4600, 210, 32, 2.9, srgb('#22324a')); ship(-330, 5600, 240, 34, .1, srgb('#30302e')); ship(30, 2300, 60, 12, .9, srgb('#d9d6cc'), False)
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
for _ in range(950):
    y = 240 + rng.exponential(230); x = rng.choice([-1, 1]) * (rng.uniform(9, 12) if rng.random() < .10 else rng.uniform(17, 700)); z = float(ground(x, y)); R = rng.uniform(2.2, 4.6)
    if y > 1200: continue
    for _ in range(2): c = np.array([x, y, z + R * 1.1]) + rng.normal(0, .45, 3) * R * [1, 1, .5]; d = V * (R * rng.uniform(.6, 1) * (1 + rng.normal(0, .13, (len(V), 1)))) * [1, 1, .8]; B.add('foliage', c + d, V, d[:, :2], F, np.array([.040, .062, .022]) * rng.uniform(.7, 1.5), 0)
o = {}
for k in ('city', 'foliage'):
    L = B.parts[k]; off = np.cumsum([0] + [len(p[0]) for p in L[:-1]])
    for q, i in zip('PNUCA', (0, 1, 2, 4, 5)): o[f'{k}_{q}'] = np.concatenate([p[i] for p in L]).astype(np.float32)
    o[k + '_T'] = np.concatenate([p[3] + f for p, f in zip(L, off)]).astype(np.int32); print(k, len(o[k + '_P']), len(o[k + '_T']))
np.savez(sys.argv[1] + '/city.npz', **o)
