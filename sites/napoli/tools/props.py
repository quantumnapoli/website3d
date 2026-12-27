# Longboard, piccioni (a terra e in volo) e bucato (stoffa simulata). Uscita: props.npz
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(__file__))
from comune import *; from meshkit import Builder, gridtris
rng = np.random.default_rng(3); out = sys.argv[1]; I = np.eye(3); G = {}
def srgb(h): c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def flush(name, B, mats):
    L = [(p, mats.index(m)) for m in mats for p in B.parts.get(m, [])]; off = np.cumsum([0] + [len(p[0]) for p, _ in L[:-1]])
    for q, i in zip('PNUCA', (0, 1, 2, 4, 5)): G[f'{name}_{q}'] = np.concatenate([p[i] for p, _ in L]).astype(np.float32)
    G[name + '_M'] = np.concatenate([np.full(len(p[0]), m) for p, m in L]).astype(np.uint8); G[name + '_T'] = np.concatenate([p[3] + f for (p, _), f in zip(L, off)]).astype(np.int32); print(name, len(G[name + '_P']), len(G[name + '_T']))
def smoothN(P, T):
    n = np.zeros_like(P); f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); [np.add.at(n, T[:, i], f) for i in range(3)]; return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
# ---------- longboard: y avanti, z su, origine a terra
B = Builder(); B.frame([0, 0, 0], I); nu, nv = 72, 16; u = np.linspace(-1, 1, nu + 1); v = np.linspace(-1, 1, nv + 1); LEN = .52
hw = .124 * np.clip(1 - np.abs(u) ** 5.5, 0, 1) ** .55 * (1 - .10 * np.exp(-((np.abs(u) - .70) / .13) ** 2)) + .0005
def zt(U, V): return .118 + .014 * np.abs(V) ** 2.4 * (1 - np.abs(U) ** 6) - .007 * (1 - U ** 2) + .030 * np.clip((np.abs(U) - .80) / .2, 0, 1) ** 1.6
V_, U_ = np.meshgrid(v, u); Pt = np.stack([V_ * hw[:, None], U_ * LEN, zt(U_, V_)], -1); T = gridtris(nv, nu)
B.parts.update({'grip': [], 'ply': [], 'cast': [], 'wheel': [], 'bolt': []})
P = Pt.reshape(-1, 3); N = smoothN(P, T); N = N if N[len(N) // 2, 2] > 0 else -N; Tt = T if np.cross(P[T[0, 1]] - P[T[0, 0]], P[T[0, 2]] - P[T[0, 0]])[2] > 0 else T[:, ::-1]
B.add('grip', P, N, P[:, :2], Tt, (.035, .035, .036)); Pb = P - [0, 0, .0125]; B.add('ply', Pb, -N, Pb[:, [1, 0]], Tt[:, ::-1], srgb('#b98a52'), 0)
for sg, j in ((-1, 0), (1, nv)):                                        # bordo a strati
    a = Pt[:, j]; q = np.concatenate([a, a - [0, 0, .0125]]); n = np.stack([np.gradient(a[:, 1]) * 1, -np.gradient(a[:, 0]), 0 * a[:, 0]], 1) * sg; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; B.add('ply', q, np.concatenate([n, n]), np.stack([np.tile(u * LEN, 2), np.repeat([0, 1.], nu + 1)], 1), gridtris(nu, 1, sg > 0), srgb('#c79a62'), 1)
for sy in (-1, 1):
    y = sy * .355; z = .098; B.box('wheel', [-.028, y - .045, z - .004], [.028, y + .045, z + .010], .002, tint=(.02, .02, .02), aux=1); B.box('cast', [-.027, y - .043, z - .013], [.027, y + .043, z - .004], .003, tint=(.50, .50, .52))
    B.tube('cast', [[0, y - sy * .012, z - .012], [0, y + sy * .012, .045]], .011, 14, (.45, .45, .47)); B.tube('wheel', [[0, y - sy * .010, z - .018], [0, y + sy * .004, z - .034]], .017, 16, srgb('#c23a2a'), 1, caps=True)
    t = np.linspace(-1, 1, 17); B.tube('cast', np.stack([t * .083, np.full(17, y), np.full(17, .036) + .006 * (1 - t * t)], 1), .0125 + .008 * (1 - np.abs(t)) ** 1.3, 18, (.52, .52, .54)); B.tube('cast', [[-.128, y, .036], [.128, y, .036]], .004, 10, (.6, .6, .6), caps=True)
    for sx in (-1, 1):
        for by in (-.03, .03): B.tube('bolt', [[sx * .021, y + by, .116], [sx * .021, y + by, .1215]], .0045, 8, (.35, .35, .35), caps=True)
        prof = [[.0001, -.020], [.010, -.021], [.012, -.013], [.020, -.012], [.026, -.024], [.0315, -.0245], [.035, -.019], [.0355, 0], [.035, .019], [.0315, .0245], [.026, .024], [.020, .012], [.012, .013], [.010, .021], [.0001, .020]]
        Rm = np.array([[0, 1, 0], [1, 0, 0], [0, 0, 1.]]); B.frame([sx * .106, y, .036], Rm); B.lathe('wheel', prof, (0, 0, 0), 32, srgb('#d8622a')); B.frame([0, 0, 0], I)
flush('board', B, ['grip', 'ply', 'cast', 'wheel', 'bolt'])
# ---------- piccione: y avanti, z su
GREY, DARK, LIGHT = srgb('#7d817f'), srgb('#2f3130'), srgb('#aeafa9')
def ring_sweep(B, C, R, tan, col, seg=20, aux=0., mat='body'):
    a = np.linspace(0, 2 * np.pi, seg + 1); P = []
    for c, (rx, rz), t in zip(C, R, tan):
        t = np.array(t) / np.linalg.norm(t); up = np.cross([1, 0, 0], t); P.append(c + np.outer(np.cos(a) * rx, [1, 0, 0]) + np.outer(np.sin(a) * rz, up))
    P = np.concatenate(P); T = gridtris(seg, len(C) - 1); N = smoothN(P, T); w = np.arange(len(C)) * (seg + 1); N[w] = N[w + seg] = (N[w] + N[w + seg]) / 2; cen = np.repeat(np.asarray(C), seg + 1, 0); s = np.sign(((P - cen) * N).sum(1).mean()); B.add(mat, P, N * s, np.stack([np.tile(a, len(C)), np.repeat(np.linspace(0, 1, len(C)), seg + 1)], 1), T if s > 0 else T[:, ::-1], np.repeat(col, seg + 1, 0), aux)
def pigeon(fly):
    B = Builder(); B.lod = 0; B.frame([0, 0, 0], I); B.parts = {'body': []}
    if fly: C = np.array([[0, -.165, .000], [0, -.13, .002], [0, -.09, .002], [0, -.045, -.004], [0, .0, -.008], [0, .04, -.006], [0, .075, .004], [0, .10, .018], [0, .122, .030], [0, .142, .036], [0, .160, .036], [0, .172, .032], [0, .180, .029], [0, .198, .025]])
    else: C = np.array([[0, -.135, .105], [0, -.105, .115], [0, -.07, .125], [0, -.03, .133], [0, .01, .143], [0, .043, .160], [0, .062, .185], [0, .070, .210], [0, .076, .232], [0, .084, .250], [0, .097, .256], [0, .110, .252], [0, .117, .248], [0, .133, .241]])
    R = np.array([[.012, .008], [.026, .017], [.040, .030], [.050, .044], [.054, .051], [.048, .047], [.036, .036], [.026, .027], [.0205, .022], [.019, .021], [.0165, .0185], [.010, .011], [.005, .0055], [.0012, .0012]])
    nk = srgb('#4c5a5e'); col = np.array([LIGHT, LIGHT, GREY * 1.1, GREY * 1.08, GREY, GREY * .8, nk * .9, nk * .75, GREY * .55, GREY * .6, GREY * .62, srgb('#cfc8bd'), srgb('#3a3536'), srgb('#2a2627')]); k = 4; s = np.linspace(0, len(C) - 1, (len(C) - 1) * k + 1)
    from scipy.interpolate import CubicSpline; i = np.arange(len(C)); Cs = CubicSpline(i, C)(s); Rs = np.maximum(CubicSpline(i, R)(s), .001); cs = np.stack([np.interp(s, i, col[:, q]) for q in range(3)], 1); ring_sweep(B, Cs, Rs, np.gradient(Cs, axis=0), cs, aux=np.repeat((s > 6.6) * 3., 21))
    for sg in (-1, 1):   # occhio arancio
        e = CubicSpline(i, C)(9.6) + np.array([sg * .0150, .003, .004]); B.lathe('body', [[.0001, .0034], [.0024, .0026], [.0034, 0], [.0024, -.0026], [.0001, -.0034]], e[[0, 1, 2]], 10, srgb('#5a1d0c'), 3.)
    tb = np.array([0, -.13, .108]) if not fly else np.array([0, -.13, .002])    # coda a ventaglio
    for q in range(9):
        a = (q - 4) * (.055 if not fly else .115); d = np.array([np.sin(a), -np.cos(a), -.22 if not fly else -.02]); s0 = np.array([np.cos(a), np.sin(a), 0]); w = .010; h = .115; z = np.array([0, 0, .0012 * (4 - abs(q - 4))]); t = np.array([0, .72, .74, .95, 1.]); W = np.array([.6, 1, 1, 1, .55]) * w
        P = np.concatenate([tb + z + np.outer(t * h, d) - np.outer(W, s0), tb + z + np.outer(t * h, d) + np.outer(W, s0)]); c = np.array([GREY, GREY, DARK, DARK, DARK * 1.2])
        for f in (1, -1): B.add('body', P, np.tile([0, 0, f * 1.], (10, 1)), P[:, :2], gridtris(4, 1, f < 0), np.tile(c, (2, 1)))
    if not fly:
        for sg in (-1, 1):                                                       # ala chiusa: guscio con copritrici, barre scure e punte incrociate
            n, m = 44, 18; t = np.linspace(0, 1, n + 1); y = .040 - t * .195; wz = .150 - .010 * t - .034 * t ** 1.5; hh = .036 * np.sin(np.pi * np.clip(t * .80 + .10, 0, 1)) ** .7 * (1 - t ** 6) + .003; bx = np.interp(y, [-.155, -.10, -.05, .0, .045], [.012, .040, .059, .064, .046]); a = np.linspace(-1.25, 1.35, m + 1)
            A, Tt = np.meshgrid(a, t); P = np.stack([sg * (bx[:, None] * np.cos(A * .85) + .004), np.repeat(y[:, None], m + 1, 1) - .010 * (1 - A), wz[:, None] + hh[:, None] * A * .95 - .004], -1).reshape(-1, 3); T = gridtris(m, n); N = smoothN(P, T); s_ = np.sign((N[:, 0] * sg).mean()); c = np.tile(LIGHT * .92, (len(P), 1)); q = (Tt * 1.0 + .10 * A).ravel(); c = np.where((np.abs(q - .47) < .026)[:, None] | (np.abs(q - .62) < .028)[:, None], DARK * .8, c); c = np.where((q > .76)[:, None], DARK * 1.1, c); c = np.where((A.ravel() < -1.05)[:, None], c * .8, c); B.add('body', P, N * s_, np.stack([A.ravel(), Tt.ravel()], 1), T if s_ > 0 else T[:, ::-1], c)
            h0 = np.array([sg * .022, .0, .105]); f0 = np.array([sg * .024, .004, .004]); B.tube('body', [h0, (h0 + f0) / 2 + [0, -.010, 0], f0], [.008, .0035, .0030], 7, srgb('#b5483e'), 4.)
            for az in (-.45, 0, .45, np.pi): B.tube('body', [f0, f0 + np.array([np.sin(az), np.cos(az), 0]) * .024 + [0, 0, -.002]], [.0028, .0014], 5, srgb('#a8443c'), 4.)
    else:
        for sg in (-1, 1):                                                       # ala aperta: braccio con profilo + remiganti separate
            aux = 1. if sg < 0 else 2.; n, m = 14, 10; s = np.linspace(0, 1, n + 1); x = .030 + s * .150; lead = .055 + .030 * np.sin(s * 2.2); ch = .125 - .020 * s; c_ = np.linspace(0, 1, m + 1); S, Cc = np.meshgrid(s, c_, indexing='ij'); th = .010 * (1 - .5 * S) * np.sin(np.pi * np.sqrt(Cc)) + .006 * Cc * (1 - Cc) * 4
            for f in (1, -1):
                P = np.stack([sg * np.repeat(x[:, None], m + 1, 1), lead[:, None] - Cc * ch[:, None], .018 + (th if f > 0 else -.15 * th + .004 * np.sin(np.pi * Cc)) - .0012], -1).reshape(-1, 3); T = gridtris(m, n); N = smoothN(P, T); s_ = 1 if (N[:, 2].mean() * f) > 0 else -1; c = np.tile(LIGHT * (1 if f > 0 else 1.35), (len(P), 1)); q = Cc.ravel(); c = np.where(((np.abs(q - .60) < .05) | (np.abs(q - .84) < .05))[:, None] & (f > 0), DARK * .8, c); B.add('body', P, N * s_, np.stack([np.repeat(x, m + 1) / .33, q], 1), T if s_ > 0 else T[:, ::-1], c, aux)
            for q in range(10):
                f_ = q / 9; o = np.array([sg * (.168 + .012 * f_), .070 - .060 * (1 - f_), .018 + .0010 * q]); a = np.radians(158 - 98 * f_ ** .9); d = np.array([sg * np.sin(a), np.cos(a), 0]); L = .105 + .062 * np.sin(np.pi * (.15 + .6 * f_)); s0 = np.array([d[1], -d[0], 0]); t = np.linspace(0, 1, 6); W = .0175 * np.array([.55, .9, 1, .98, .80, .22]); P = np.concatenate([o + np.outer(t * L, d) + np.outer(W * k_, s0) + np.outer(-.004 * t ** 2, [0, 0, 1]) for k_ in (-1, 0, 1)]); P[6:12, 2] += .0014
                for f in (1, -1): N = np.tile([0, 0, f * 1.], (18, 1)); T = gridtris(5, 2); g = np.cross(P[T[0, 1]] - P[T[0, 0]], P[T[0, 2]] - P[T[0, 0]])[2]; B.add('body', P, N, np.stack([np.abs(P[:, 0]) / .33, np.tile(t, 3)], 1), T if g * f > 0 else T[:, ::-1], np.tile(np.linspace(1.0, .55, 6), 3)[:, None] * (srgb('#646865') if f > 0 else srgb('#babbb5')), aux)
            f0 = np.array([sg * .014, -.02, -.045]); B.tube('body', [f0 + [0, .02, .01], f0 + [0, -.075, .022]], [.006, .003], 6, srgb('#a8443c'), 4.)
    flush('pfly' if fly else 'pstand', B, ['body'])
pigeon(False); pigeon(True)
# ---------- bucato: massa-molla (Verlet) appesa alle mollette
def cloth(w, h, nx, ny, pins, squeeze, mask=None, it=520, seed=0, drape=.0):
    r = np.random.default_rng(seed); X, Y = np.meshgrid(np.linspace(0, w, nx + 1), np.linspace(0, -h, ny + 1)); R0 = np.stack([X, 0 * X, Y], -1); P = R0.copy(); P[..., 0] = w / 2 + (X - w / 2) * squeeze; P[..., 1] = .040 * np.sin(X * 23 + r.random() * 6) * np.clip(-Y * 5 + .3, 0, 1) + r.normal(0, .002, X.shape); Q = P.copy(); pi = [int(round(p * nx)) for p in pins]; pp = P[0, pi].copy(); sag = .0
    inv = np.ones(X.shape); inv[0, pi] = 0; dx, dy = w / nx, h / ny; W = np.array([0, .0, 0.])
    C = []
    for (di, dj), L, k in (((0, 1), dx, 1.), ((1, 0), dy, 1.), ((1, 1), np.hypot(dx, dy), .55), ((1, -1), np.hypot(dx, dy), .55), ((0, 2), 2 * dx, .10), ((2, 0), 2 * dy, .10)):
        for par in (0, 1, 2) if max(abs(di), abs(dj)) == 2 else (0, 1):
            i, j = np.meshgrid(np.arange(ny + 1), np.arange(nx + 1), indexing='ij'); ok = (i + di <= ny) & (j + dj <= nx) & (j + dj >= 0); key = (i if di else j); ok &= ((key // (2 if max(abs(di), abs(dj)) == 2 else 1)) % 2 == par % 2) if par < 2 else False
            if ok.any(): C.append((i[ok], j[ok], i[ok] + di, j[ok] + dj, L, k))
    for s in range(it):
        a = np.array([0, .9 * np.sin(s * .021) * (1 - s / it) + drape, -9.8]); V = (P - Q) * .972; Q = P.copy(); P = P + (V + a * .008 ** 2) * inv[..., None]
        for _ in range(7):
            for i, j, i2, j2, L, k in C:
                d = P[i2, j2] - P[i, j]; l = np.linalg.norm(d, axis=1, keepdims=True); w1, w2 = inv[i, j][:, None], inv[i2, j2][:, None]; c = d * (1 - L / np.maximum(l, 1e-9)) * k / np.maximum(w1 + w2, 1e-6); P[i, j] += c * w1; P[i2, j2] -= c * w2
        P[0, pi] = pp
    T = gridtris(nx, ny); Pf = P.reshape(-1, 3); UV = np.stack([X.ravel(), -Y.ravel()], 1)
    if mask is not None: c = UV[T].mean(1); T = T[mask(c[:, 0] / w, c[:, 1] / h)]
    return Pf, UV, T
B = Builder(); B.parts = {'cloth': []}; INFO = json.load(open(out + '/street.json'))
def shirt(u, v):   # maglietta appesa per l'orlo, capovolta: corpo, maniche, scollo
    b = np.abs(u - .5) < .335; sl = (v > .62) & (v < .97 - .10 * np.abs(u - .5)) & (np.abs(u - .5) < .335 + (v - .60) * .9); neck = (v > .93) & (np.abs(u - .5) < .15 * np.sqrt(np.clip((v - .93) / .07, 0, 1))); return (b | sl) & ~neck
def pants(u, v): return (v < .30) | (np.abs(u - .5) > .035 + .07 * (v - .3))
ITEMS = [('sheet', 1.22, 1.30, 46, 46, (0, .34, .68, 1), .90, None, (.80, .79, .75), 1), ('shirt', .78, .74, 40, 38, (.18, .5, .82), .91, None, srgb('#2f6f9f'), 4), ('towel', .52, .92, 24, 40, (.02, .98), .93, None, srgb('#d9a43a'), 2), ('pants', .46, .98, 26, 46, (.05, .5, .95), .92, None, srgb('#39445c'), 5), ('shirt2', .74, .72, 38, 36, (.18, .82), .91, None, srgb('#e6e2da'), 4), ('towel2', .50, .84, 24, 36, (.03, .97), .93, None, srgb('#b8463c'), 3)]
CL = {n: (cloth(w, h, nx, ny, p, q, mk, seed=i), c, pat, w) for i, (n, w, h, nx, ny, p, q, mk, c, pat) in enumerate(ITEMS)}; sets = [['sheet', 'shirt', 'towel'], ['towel2', 'shirt2', 'pants', 'shirt'], ['pants', 'sheet', 'shirt2']]; LINES = []
for bi, b in enumerate([b for b in INFO['balconies'] if b['laundry']]):
    a = b['a0'] + .06; zl = b['z'] + 1.02; fr = (lambda q, sd=b: (sd['y0'] + q) if sd['side'] < 0 else (sd['y0'] + sd['L'] - q)); xw = b['side'] * (XF - b['c'] - .10); total = sum(CL[n][3] for n in sets[bi % 3]) + .10 * (len(sets[bi % 3]) - 1); a = (b['a0'] + b['a1']) / 2 - total / 2; LINES.append([xw, fr(a - .15), fr(a + total + .15), zl])
    for n in sets[bi % 3]:
        (P, UV, T), c, pat, w = CL[n]; y = np.array([fr(q) for q in a + P[:, 0]]); W = np.stack([xw - b['side'] * P[:, 1], y, zl - .012 + P[:, 2]], 1); N = smoothN(W, T)
        UVs = UV / UV.max(0) if pat in (4, 5) else UV
        for f in (1, -1): B.add('cloth', W + N * f * .0012, N * f, UVs, T if f > 0 else T[:, ::-1], c, pat)
        for q in (.03, .97): p = np.array([xw, fr(a + w * q), zl]); B.box('cloth', p - [.006, .005, .035], p + [.006, .005, .018], .0, tint=srgb('#c9a36a'), aux=9)
        a += w + .10
    B.tube('cloth', [[xw, LINES[-1][1], zl], [xw, (LINES[-1][1] + LINES[-1][2]) / 2, zl - .012], [xw, LINES[-1][2], zl]], .003, 5, (.55, .55, .52), 9)
# stese da un palazzo all'altro: panni vicino alle facciate, il centro resta libero (si deve vedere il Vesuvio)
for ti, q in enumerate([q for q in INFO['traverse'] if q['tipo'] == 'panni']):
    zl = lambda x: np.interp(x, [-XF, XF], q['z']) - .42 * (1 - (x / XF) ** 2); # il filo e' un cavo della strada
    for x0, ns in ((-5.9, [['sheet', 'shirt2', 'towel'], ['shirt', 'towel2', 'sheet'], ['pants', 'shirt2', 'towel', 'shirt'], ['sheet', 'pants', 'shirt']][ti % 4]), (2.9, [['shirt', 'pants', 'towel2'], ['sheet', 'shirt2'], ['towel', 'sheet', 'shirt'], ['shirt2', 'towel', 'pants']][ti % 4])):
        a = x0
        for n in ns:
            (P, UV, T), c, pat, w = CL[n]; X = a + P[:, 0]; W = np.stack([X, q['y'] + P[:, 1], zl(X) - .010 + P[:, 2]], 1); N = smoothN(W, T); UVs = UV / UV.max(0) if pat in (4, 5) else UV
            for f in (1, -1): B.add('cloth', W + N * f * .0012, N * f, UVs, T if f > 0 else T[:, ::-1], c, pat)
            for e in (.03, .97): p = np.array([a + w * e, q['y'], zl(a + w * e)]); B.box('cloth', p - [.005, .006, .035], p + [.005, .006, .018], .0, tint=srgb('#c9a36a'), aux=9)
            a += w + .12
flush('cloth', B, ['cloth']); json.dump(LINES, open(out + '/lines.json', 'w')); np.savez(out + '/props.npz', **G)
