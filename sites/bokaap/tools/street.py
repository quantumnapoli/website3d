# Genera la strada di Bo-Kaap: case, stoep, balconi, pali, cavi, piante, marciapiedi e carreggiata.
# Mondo Blender: x destra, y avanti (in discesa), z su. Uscita: street.npz (una lista di vertici per materiale).
import numpy as np, sys
from meshkit import Builder, gridtris
rng = np.random.default_rng(7)
HALF, WALK, STOEP = 4.0, 1.7, 1.35          # mezza carreggiata, marciapiede, stoep
XF = HALF + WALK + STOEP                    # filo delle facciate
Y0, Y1 = -26.0, 236.0

# ---------- profilo longitudinale: ripido, con cambi di pendenza e avvallamenti veri
_ys = np.linspace(-60, 700, 7601)
_sl = .118 + .034 * np.exp(-((_ys - 62) / 34) ** 2) - .018 * np.exp(-((_ys - 104) / 9) ** 2) + .02 * np.exp(-((_ys - 128) / 18) ** 2)
_sl = _sl * (1 - np.clip((_ys - 190) / 230, 0, 1) ** 1.1 * .82)
_z = -np.concatenate([[0], np.cumsum((_sl[1:] + _sl[:-1]) / 2 * np.diff(_ys))]); _z -= np.interp(0, _ys, _z)
def zr(y): return np.interp(y, _ys, _z)
def slope(y): return np.interp(y, _ys, _sl)

def srgb(h):
    c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
PINK = ['#e2558f', '#dd4f7f', '#e8709f', '#d9477e']; YEL = ['#f0bd2f', '#eec04a', '#f3c84a', '#e8b02c']
MINT = ['#86cfb0', '#7cc9ad', '#94d6b8', '#6fc3a4']; LIL = ['#b192d2', '#a987cb', '#bda0da', '#a27fc6']
WHITE = srgb('#ebe7dc')
B = Builder()

def frame_for(side, y0, L, z0):
    if side < 0: B.frame([-XF, y0, z0], [[0, 1, 0], [0, 0, 1], [1, 0, 0]])
    else: B.frame([XF, y0 + L, z0], [[0, -1, 0], [0, 0, 1], [-1, 0, 0]])

# ---------- serramenti
def window(a, b, w, h, style, tint, lit=False):
    """Finestra a ghigliottina: spalletta, cornice, telai, montanti, vetri con inclinazione propria, tenda, davanzale."""
    d = .20; a1, b1 = a + w, b + h; rev = tint * .97
    for p, U, V in (([a, b, -d], [0, 0, d], [0, h, 0]), ([a1, b, 0], [0, 0, -d], [0, h, 0])): B.grid('plaster', p, U, V, 1, 5, rev)
    B.grid('plaster', [a, b, 0], [w, 0, 0], [0, 0, -d], 3, 1, rev); B.grid('plaster', [a, b1, -d], [w, 0, 0], [0, 0, d], 3, 1, rev)
    fr = .055; z0, z1 = -d + .02, -d + .085; T = style['frame']
    B.box('trim', [a, b, z0], [a + fr, b1, z1], .006, (1, 4, 1), T); B.box('trim', [a1 - fr, b, z0], [a1, b1, z1], .006, (1, 4, 1), T)
    B.box('trim', [a, b1 - fr, z0], [a1, b1, z1], .006, (3, 1, 1), T); B.box('trim', [a, b, z0], [a1, b + fr, z1 + .01], .006, (3, 1, 1), T)
    ia, ib, iw, ih = a + fr, b + fr, w - 2 * fr, h - 2 * fr; half = ih / 2; op = style.get('open', 0)
    nx, ny = style['panes']
    for k in range(2):
        zc = z0 + (.012 if k == 0 else .036); by = ib + k * half - (op * half * .5 if k == 1 else 0); s = .04; g = .02
        B.box('trim', [ia, by, zc], [ia + s, by + half, zc + .03], .004, (1, 2, 1), T); B.box('trim', [ia + iw - s, by, zc], [ia + iw, by + half, zc + .03], .004, (1, 2, 1), T)
        B.box('trim', [ia, by, zc], [ia + iw, by + s, zc + .03], .004, (2, 1, 1), T); B.box('trim', [ia, by + half - s, zc], [ia + iw, by + half, zc + .03], .004, (2, 1, 1), T)
        ga, gb, gw, gh = ia + s, by + s, iw - 2 * s, half - 2 * s
        for i in range(1, nx): c = ga + gw * i / nx; B.box('trim', [c - g / 2, gb, zc + .004], [c + g / 2, gb + gh, zc + .026], .003, (1, 1, 1), T, skip=((2, 0),))
        for j in range(1, ny): c = gb + gh * j / ny; B.box('trim', [ga, c - g / 2, zc + .004], [ga + gw, c + g / 2, zc + .026], .003, (1, 1, 1), T)
        for i in range(nx):
            for j in range(ny):
                p = np.array([ga + gw * i / nx, gb + gh * j / ny, zc + .014]); q = np.array([gw / nx, gh / ny])
                tl = rng.normal(0, .006, 2)
                P = np.array([p, p + [q[0], 0, 0], p + [q[0], q[1], 0], p + [0, q[1], 0]])
                n = np.array([tl[0], tl[1], 1]); B.add('glass', P, np.tile(n, (4, 1)), P[:, :2], [[0, 1, 2], [0, 2, 3]], (1, 1, 1), rng.random())
    # tenda ondulata e stanza buia dietro
    cz = -d - .10; n = 40; s = np.linspace(0, 1, n + 1); mode = rng.integers(0, 3)
    ct = np.array(style['curtain'])
    spans = [(0, 1)] if mode == 0 else ([(0, .3), (.7, 1)] if mode == 1 else [(0, .42), (.62, 1)])
    for u0, u1 in spans:
        x = a + (u0 + (u1 - u0) * s) * w; wz = cz + .022 * np.sin(s * (u1 - u0) * 62 + rng.random() * 6) + .01 * np.sin(s * 23)
        P = np.concatenate([np.stack([x, np.full_like(x, b - .02), wz], 1), np.stack([x, np.full_like(x, b1 + .02), wz * .5 + cz * .5], 1)])
        dz = np.gradient(wz, x); N = np.stack([-dz, 0 * dz, np.ones_like(dz)], 1); B.add('curtain', P, np.concatenate([N, N]), P[:, :2], gridtris(n, 1), ct)
    B.grid('room', [a - .3, b - .3, -d - 1.1], [w + .6, 0, 0], [0, h + .6, 0], 1, 1, (.05, .045, .04))
    for p, U, V in (([a, b, -d - 1.1], [0, 0, 1.1], [0, h, 0]), ([a1, b, -d], [0, 0, -1.1], [0, h, 0])): B.grid('room', p, U, V, 1, 1, (.07, .06, .05))
    # mostra in rilievo e davanzale
    if style['surround']:
        m, pr = style['surround'], .035
        S = style['trim']
        B.box('trim', [a - m, b, -.01], [a, b1 + m, pr], .01, (1, 5, 1), S); B.box('trim', [a1, b, -.01], [a1 + m, b1 + m, pr], .01, (1, 5, 1), S)
        B.box('trim', [a, b1, -.01], [a1, b1 + m, pr], .01, (4, 1, 1), S)
        if style.get('key'): B.box('trim', [(a + a1) / 2 - .09, b1 - .02, -.01], [(a + a1) / 2 + .09, b1 + m + .06, pr + .03], .012, (1, 1, 1), S)
    B.box('trim', [a - .14, b - .075, -.05], [a1 + .14, b, .10], .012, (5, 1, 1), style['trim'])
    if style['shutters'] is not None:
        sw = w * .5; c = style['shutters']
        for sd in (0, 1):
            x0 = a - sw - .02 if sd == 0 else a1 + .02
            if style['surround']: x0 += -style['surround'] if sd == 0 else style['surround']
            x1 = x0 + sw; zc = .02
            for bx in (([x0, b], [x0 + .055, b1]), ([x1 - .055, b], [x1, b1]), ([x0, b], [x1, b + .09]), ([x0, b1 - .07], [x1, b1]), ([x0, b + h * .48], [x1, b + h * .48 + .07])):
                B.box('woodpaint', [*bx[0], zc], [*bx[1], zc + .04], .005, (1, 2, 1), c)
            ns = int((h - .2) / .055)
            for i in range(ns):
                y = b + .1 + i * .055
                if abs(y - (b + h * .5)) < .06: continue
                P = np.array([[x0 + .05, y, zc + .032], [x1 - .05, y, zc + .032], [x1 - .05, y + .05, zc + .008], [x0 + .05, y + .05, zc + .008]])
                B.add('woodpaint', P, np.tile([0, .43, .9], (4, 1)), P[:, :2], [[0, 1, 2], [0, 2, 3]], c * .96)

def door(a, b, w, h, style, tint, fan=.42):
    d = .24; a1, b1 = a + w, b + h; T = style['frame']; c = style['door']
    for p, U, V in (([a, b, -d], [0, 0, d], [0, h, 0]), ([a1, b, 0], [0, 0, -d], [0, h, 0])): B.grid('plaster', p, U, V, 1, 6, tint * .97)
    B.grid('plaster', [a, b1, -d], [w, 0, 0], [0, 0, d], 3, 1, tint * .97)
    f = .07; z0 = -d; z1 = -d + .10
    B.box('trim', [a, b, z0], [a + f, b1, z1], .008, (1, 6, 1), T); B.box('trim', [a1 - f, b, z0], [a1, b1, z1], .008, (1, 6, 1), T)
    B.box('trim', [a, b1 - f, z0], [a1, b1, z1], .008, (2, 1, 1), T); dh = h - fan - f
    B.box('trim', [a, b + dh, z0], [a1, b + dh + .07, z1 + .02], .008, (2, 1, 1), T)
    fb, ft = b + dh + .07, b1 - f; n = 4                                        # sopraluce
    for i in range(n):
        x = a + f + (w - 2 * f) * i / n; q = (w - 2 * f) / n
        if i: B.box('trim', [x - .011, fb, z0 + .03], [x + .011, ft, z0 + .06], .003, (1, 1, 1), T)
        P = np.array([[x, fb, z0 + .045], [x + q, fb, z0 + .045], [x + q, ft, z0 + .045], [x, ft, z0 + .045]]); t = rng.normal(0, .008, 2)
        B.add('glass', P, np.tile([t[0], t[1], 1], (4, 1)), P[:, :2], [[0, 1, 2], [0, 2, 3]], (1, 1, 1), rng.random())
    B.grid('room', [a - .1, b, z0 - .5], [w + .2, 0, 0], [0, h, 0], 1, 1, (.03, .025, .02))
    leaves = 2 if w > 1.05 else 1; lw = (w - 2 * f) / leaves; zf = z0 + .055
    for i in range(leaves):
        x = a + f + lw * i + .003; W = lw - .006; st = .10 if leaves == 2 else .12
        rows = style['panels']; ys = [b + .005 + (dh - .005) * r for r in rows]
        B.box('woodpaint', [x, b + .01, z0 + .02], [x + st, b + dh, zf], .005, (1, 8, 1), c); B.box('woodpaint', [x + W - st, b + .01, z0 + .02], [x + W, b + dh, zf], .005, (1, 8, 1), c)
        for y in [*ys, b + dh - .001]:
            B.box('woodpaint', [x + st, max(b + .01, y - .06), z0 + .02], [x + W - st, min(b + dh, y + .06), zf], .005, (2, 1, 1), c)
        ys2 = [*ys, b + dh]
        for y, y2 in zip(ys2[:-1], ys2[1:]):
            B.grid('woodpaint', [x + st, y, zf - .022], [W - 2 * st, 0, 0], [0, y2 - y, 0], 2, 3, c * .93)
            B.box('woodpaint', [x + st + .03, y + .09, z0 + .02], [x + W - st - .03, y2 - .09, zf - .006], .014, (1, 2, 1), c)
        hx = x + (W - .05 if i == 0 and leaves == 2 else .05)
        B.box('metal', [hx - .018, b + 1.0, zf], [hx + .018, b + 1.16, zf + .008], .003, (1, 1, 1), srgb('#8a6d3a')); B.tube('metal', [[hx, b + 1.08, zf], [hx, b + 1.08, zf + .05]], .012, 8, srgb('#8a6d3a'))
        B.lathe('metal', [[.0001, 0], [.02, .004], [.026, .018], [.018, .034], [.0001, .04]], (hx, b + 1.07, zf + .05), 12, srgb('#9b7a3c'))
    if style['surround']:
        m, pr = style['surround'] * 1.15, .045; S = style['trim']
        B.box('trim', [a - m, b, -.01], [a, b1 + m, pr], .012, (1, 7, 1), S); B.box('trim', [a1, b, -.01], [a1 + m, b1 + m, pr], .012, (1, 7, 1), S); B.box('trim', [a, b1, -.01], [a1, b1 + m, pr], .012, (3, 1, 1), S)
        B.extrude('trim', [[-.01, b1 + m], [.06, b1 + m], [.09, b1 + m + .05], [.13, b1 + m + .06], [.13, b1 + m + .10], [-.01, b1 + m + .115]], a - m - .06, a1 + m + .06, 4, S)

def railing(a0, a1, b, c0, c1, col, h=1.0, wrap=True):
    segs = [([a0, c1], [a1, c1])] + ([([a0, c0], [a0, c1]), ([a1, c0], [a1, c1])] if wrap else [])
    for p, q in segs:
        p, q = np.array(p, float), np.array(q, float); L = np.linalg.norm(q - p); n = max(2, int(L / .115))
        for y, r in ((h, .02), (h - .13, .010), (.10, .012)): B.tube('metal', [[p[0], b + y, p[1]], [q[0], b + y, q[1]]], r, 8, col)
        for i in range(n + 1):
            x = p + (q - p) * i / n; big = i in (0, n)
            B.tube('metal', [[x[0], b, x[1]], [x[0], b + h - (0 if big else .13), x[1]]], .016 if big else .0075, 6, col)
            if not big and i % 2: # ricciolo in ferro battuto
                t = np.linspace(0, 2 * np.pi, 11); u = (q - p) / L; o = b + h - .065
                B.tube('metal', np.stack([x[0] + u[0] * np.cos(t) * .045, o + np.sin(t) * .045, x[1] + u[1] * np.cos(t) * .045], 1), .005, 5, col)

def blade_plant(o, n, L, w, col, droop=.5, stiff=1.0, spread=.6):
    if B.lod: n //= 3; w *= 1.8
    for _ in range(n):
        az = rng.random() * 6.283; l = L * rng.uniform(.6, 1.1); sp = spread * rng.uniform(.3, 1.1); t = np.linspace(0, 1, 7)
        r = sp * l * t ** (1.0 + stiff * .6); y = l * (t - droop * t ** 2.6 * rng.uniform(.5, 1.1)); d = np.array([np.cos(az), np.sin(az)]); s = np.array([-d[1], d[0]])
        W = w * np.sin(np.pi * np.clip(t * .82 + .18, 0, 1)) ** .7 * (1 - t ** 5) + .001
        mid = np.stack([r * d[0], y, r * d[1]], 1) + o; off = np.stack([s[0] * W, W * .35, s[1] * W], 1)
        P = np.concatenate([mid - off * [1, -1, 1], mid, mid + off]); P[:7, 1] = mid[:, 1] + W * .35
        tan = np.gradient(mid, axis=0); sd = np.array([s[0], 0, s[1]]); N = np.cross(np.tile(sd, (7, 1)), tan); N *= np.sign(N[:, 1:2] + 1e-6)
        T = np.concatenate([gridtris(6, 2)]); c = np.array(col) * rng.uniform(.7, 1.25)
        B.add('leaf', P, np.concatenate([N - sd * .4, N, N + sd * .4]), np.stack([np.repeat([0, .5, 1], 7), np.tile(t, 3)], 1), T, c, rng.random())

def bush(o, R, n, size, col, flower=None, nf=0, flat=1.0):
    if B.lod: n //= 5; nf //= 5; size *= 2.1
    d = rng.normal(size=(n, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); d[:, 1] = np.abs(d[:, 1]) * flat if flat >= 1 else d[:, 1] * flat
    r = R * rng.uniform(.45, 1, n) ** .5 * (1 + .25 * np.sin(d[:, 0] * 5 + 1) * np.cos(d[:, 2] * 6)); C = np.asarray(o) + d * r[:, None]
    nn = d + rng.normal(0, .55, (n, 3)); nn /= np.linalg.norm(nn, axis=1, keepdims=True)
    e = np.cross(nn, rng.normal(size=(n, 3))); e /= np.linalg.norm(e, axis=1, keepdims=True); f = np.cross(nn, e)
    s = size * rng.uniform(.6, 1.25, n)[:, None]
    isf = np.arange(n) < nf; cols = np.where(isf[:, None], np.array(flower if flower is not None else col), np.array(col)) * rng.uniform(.62, 1.3, (n, 1))
    cols *= (.45 + .55 * np.clip((r / R), 0, 1))[:, None]
    P = np.stack([C - e * s, C - f * s * .42 + nn * s * .10, C + e * s, C + f * s * .42 + nn * s * .10], 1).reshape(-1, 3)
    N = np.repeat(nn * .5 + d * .7, 4, 0); k = np.arange(n)[:, None] * 4; T = np.concatenate([k + [0, 1, 2], k + [0, 2, 3]])
    B.add('leaf', P, N, np.tile([[0, .5], [.5, 0], [1, .5], [.5, 1]], (n, 1)), T, np.repeat(cols, 4, 0), np.repeat(rng.random(n), 4))

def pot(x, y, z, r, kind):
    h = r * rng.uniform(1.5, 1.9); T = [srgb('#b5633f'), srgb('#c2714b'), srgb('#e4ded0'), srgb('#3f6f8f'), srgb('#a8543a')][rng.integers(0, 5)]
    B.lathe('terracotta', [[.0001, 0], [r * .68, 0], [r * .70, .01], [r * .93, h * .8], [r * 1.06, h * .8], [r * 1.09, h * .82], [r * 1.09, h * .97], [r * 1.05, h], [r * .95, h], [r * .93, h * .9]], (x, y, z), 22, T)
    B.lathe('soil', [[r * .94, h * .88], [r * .5, h * .91], [.0001, h * .92]], (x, y, z), 14, (.05, .035, .025)); o = np.array([x, y + h * .9, z])
    if kind == 0: blade_plant(o, 22, r * 4.2, r * .17, srgb('#4d7a3a'), .06, .2, .25)
    elif kind == 1: blade_plant(o, 46, r * 3.2, r * .085, srgb('#6f9a48'), .85, 1.0, .85)
    elif kind == 2: bush(o + [0, r * 1.1, 0], r * 1.65, 420, r * .27, srgb('#4c7d35'), srgb('#d6303a'), 70)
    elif kind == 3: bush(o + [0, r * 1.3, 0], r * 1.9, 520, r * .22, srgb('#5d8a45'), srgb('#e8a9c9'), 60)
    else: blade_plant(o, 26, r * 2.6, r * .30, srgb('#6b9a7c'), .25, .5, .75)

def box_lamp(a, b, c):
    B.box('metal', [a - .05, b, c], [a + .05, b + .14, c + .03], .005, tint=(.03, .03, .03)); B.tube('metal', [[a, b + .1, c + .02], [a, b + .16, c + .12], [a, b + .1, c + .17]], .009, 6, (.03, .03, .03))
    B.lathe('metal', [[.03, .10], [.085, .02], [.09, 0], [.075, 0], [.02, .07]], (a, b, c + .17), 14, (.03, .03, .03))

INFO = {'houses': [], 'balconies': [], 'steps': []}

def house(side, y0, L, floors, tint, seed, balcony=False, wave=False, detail=True, laundry=False, door_at=None):
    global rng; keep = rng; rng = np.random.default_rng(seed); B.lod = int(y0 > 138)
    zt = zr(y0) + .14 + .22; zb = zr(y0 + L); zf = zt                              # quota del piano terra
    frame_for(side, y0, L, zf); gy = (lambda a: y0 + a) if side < 0 else (lambda a: y0 + L - a)
    H = {1: 3.75, 2: 6.55}[floors] + rng.uniform(-.15, .35); lowest = zb - zf - .4
    door_c = np.array([srgb('#5b3a22'), srgb('#1f4f4a'), srgb('#7a2f22'), srgb('#27406e'), srgb('#6d4a2a'), srgb('#4a3020')][rng.integers(0, 6)])
    st = dict(frame=WHITE * rng.uniform(.9, 1), trim=WHITE * rng.uniform(.92, 1.02), panes=[(3, 2), (2, 2), (2, 1), (3, 3)][rng.integers(0, 4)], surround=[.11, .14, 0, .12][rng.integers(0, 4)], key=rng.random() < .3,
              shutters=[None, None, srgb('#2f5d57'), srgb('#e8e4d8'), srgb('#35517a')][rng.integers(0, 5)], door=door_c, panels=[[.0, .33, .72], [.0, .45], [.0, .28, .5, .78]][rng.integers(0, 3)], curtain=[(.75, .72, .66), (.6, .5, .38), (.8, .78, .74), (.45, .5, .55)][rng.integers(0, 4)])
    # aperture
    dw = [1.0, 1.25][rng.integers(0, 2)]; dh = 2.62; holes = []; n = 2 if L < 7.2 else 3
    slot = L / n; dslot = (door_at if door_at is not None else rng.integers(0, n)); wins = []; ww = 1.06 if n == 3 else 1.18
    da = slot * (dslot + .5) - dw / 2
    for i in range(n):
        if i == dslot: continue
        wins.append((slot * (i + .5) - ww / 2, .78, ww, 1.72))
    bal = None
    if floors == 2:
        for i in range(n):
            if balcony and i == (dslot if n == 2 else 1): bal = (slot * (i + .5) - .62, 3.62, 1.24, 2.25); continue
            wins.append((slot * (i + .5) - ww / 2, 3.95, ww, 1.55))
    if n == 3 and st['shutters'] is not None and slot < 2.3: st['shutters'] = None
    holes = [(a, a + w, b, b + h) for a, b, w, h in wins] + [(da, da + dw, 0, dh)] + ([(bal[0], bal[0] + bal[2], bal[1], bal[1] + bal[3])] if bal else [])
    B.wall('plaster', 0, L, 0, H, 0, holes, .34 if detail else .8, tint)
    for i, (a, b, w, h) in enumerate(wins):
        s2 = dict(st); s2['open'] = rng.random() * .6 if rng.random() < .3 else 0
        if not detail: s2['shutters'] = None; s2['panes'] = (1, 1)
        window(a, b, w, h, s2, tint)
    door(da, 0, dw, dh, st, tint)
    # zoccolo dipinto, marcapiano, cornicione, parapetto
    zc = [WHITE, tint * .62, srgb('#8c8a84'), srgb('#7a2a22')][rng.integers(0, 4)]
    for u0, u1 in ((0, da - .16), (da + dw + .16, L)):
        if u1 - u0 > .1: B.box('plaster', [u0, 0, -.01], [u1, .42, .025], .01, (max(1, int((u1 - u0) / .4)), 1, 1), zc)
    if floors == 2 and rng.random() < .7: B.extrude('trim', [[-.01, 3.28], [.05, 3.29], [.075, 3.33], [.075, 3.38], [.03, 3.42], [-.01, 3.43]], 0, L, 18, st['trim'])
    cn = [[-.01, H - .62], [.05, H - .61], [.07, H - .56], [.12, H - .54], [.20, H - .44], [.24, H - .43], [.24, H - .36], [.05, H - .33], [-.01, H - .32]]
    B.extrude('trim', cn, -.03, L + .03, 20, st['trim'])
    dep = 9.0; t = .22
    if wave:   # frontone mosso in stile Cape
        u = np.linspace(0, L, 41); q = (u / L - .5) * 2; top = H + .12 + .62 * np.exp(-(q / .33) ** 4) + .20 * np.exp(-((np.abs(q) - .72) / .16) ** 2)
        P = np.concatenate([np.stack([u, np.full_like(u, H), 0 * u], 1), np.stack([u, top, 0 * u], 1)]); B.add('plaster', P, np.tile([0, 0, 1.], (82, 1)), P[:, :2], gridtris(40, 1), tint)
        for dz, w1 in ((.05, 0), ):
            N = np.stack([-np.gradient(top, u), np.ones_like(u), 0 * u], 1); Pt = np.concatenate([np.stack([u, top, 0 * u + .06], 1), np.stack([u, top, 0 * u - t], 1)]); B.add('trim', Pt, np.concatenate([N, N]), Pt[:, [0, 2]], gridtris(40, 1), st['trim'])
            Pf = np.concatenate([np.stack([u, top - .11, 0 * u + .06], 1), np.stack([u, top, 0 * u + .06], 1)]); B.add('trim', Pf, np.tile([0, 0, 1.], (82, 1)), Pf[:, :2], gridtris(40, 1), st['trim'])
            Pb = np.concatenate([np.stack([u, top - .11, 0 * u], 1), np.stack([u, top - .11, 0 * u + .06], 1)]); B.add('trim', Pb, np.tile([0, -1, 0.], (82, 1)), Pb[:, [0, 2]], gridtris(40, 1), st['trim'])
    else:
        B.box('trim', [-.03, H, -t], [L + .03, H + .09, .06], .015, (20, 1, 1), st['trim'])
    # fianchi, retro del parapetto e tetto piano
    lo = lowest
    B.grid('plaster', [0, lo, -dep], [0, 0, dep], [0, H - lo, 0], 10, 10, tint * .95); B.grid('plaster', [L, lo, 0], [0, 0, -dep], [0, H - lo, 0], 10, 10, tint * .95)
    B.grid('plaster', [L, H - .45, -t], [-L, 0, 0], [0, .45, 0], 10, 1, tint * .9); B.grid('roof', [0, H - .45, -t], [L, 0, 0], [0, 0, -dep + t], 8, 8, (.32, .31, .30))
    B.box('trim', [-.02, H, -dep], [t, H + .08, -t], .012, (1, 1, 8), st['trim']); B.box('trim', [L - t, H, -dep], [L + .02, H + .08, -t], .012, (1, 1, 8), st['trim'])
    # roba sul tetto
    if rng.random() < .55:
        c = rng.uniform(1.2, L - 1.2); B.box('plaster', [c - .35, H - .4, -4], [c + .35, H + 1.15, -3.45], .02, (1, 4, 1), WHITE * .85); B.box('trim', [c - .42, H + 1.15, -4.07], [c + .42, H + 1.25, -3.38], .015, tint=WHITE * .9)
        for k in (-.15, .15): B.lathe('terracotta', [[.10, 0], [.09, .02], [.075, .3], [.095, .33], [.07, .34]], (c + k, H + 1.25, -3.72), 14, srgb('#a8583a'))
    if rng.random() < .6:
        c = rng.uniform(.8, L - .8); B.tube('metal', [[c, H - .4, -1.6], [c, H + 1.7, -1.6]], .016, 6, (.35, .35, .36))
        for k in range(7): B.tube('metal', [[c - .32 + k * .015, H + 1.1 + k * .08, -1.75 + k * .02], [c + .32 - k * .015, H + 1.1 + k * .08, -1.75 + k * .02]], .005, 4, (.4, .4, .42))
        B.tube('metal', [[c, H + 1.05, -1.78], [c, H + 1.65, -1.62]], .007, 4, (.4, .4, .42))
    if rng.random() < .3:
        c = rng.uniform(1.2, L - 1.2); B.lathe('iron', [[.0001, 0], [.62, 0], [.66, .05], [.66, 1.25], [.55, 1.45], [.2, 1.56], [.0001, 1.57]], (c, H - .45, -2.6), 26, srgb('#3f5a48'))
    # pluviale, scatola contatore, cavo, lampada
    dx = .16 if rng.random() < .5 else L - .16; pc = [WHITE, tint * .92, srgb('#6d6b66')][rng.integers(0, 3)]
    B.tube('metal', [[dx, H - .66, .02], [dx, H - .72, .09], [dx, H - .9, .09], [dx, .32, .09], [dx, .2, .13], [dx, .12, .2]], .042, 10, pc)
    B.box('metal', [dx - .1, H - .66, .0], [dx + .1, H - .47, .17], .01, tint=pc)
    for yy in np.arange(.8, H - 1, 1.4): B.box('metal', [dx - .055, yy, 0], [dx + .055, yy + .035, .14], .004, tint=pc)
    mx = np.clip(da - .55, .3, L - .7) if da > 1 else da + dw + .3
    B.box('metal', [mx, 1.35, 0], [mx + .32, 1.80, .13], .012, tint=srgb('#b9b7ae')); B.tube('cable', [[mx + .16, 1.8, .04], [mx + .16, 3.1, .03], [mx + .2, H - .9, .03]], .011, 5, (.05, .05, .05))
    box_lamp(da + dw + .28 if da + dw + .5 < L else da - .28, 2.35, 0)
    if rng.random() < .35 and floors == 2:
        c = np.clip(da + dw / 2 + 1.5, .8, L - .8); B.box('metal', [c - .4, 3.05, .02], [c + .4, 3.58, .30], .02, (2, 1, 1), srgb('#d8d5cb'))
        for k in range(8): B.box('metal', [c - .34, 3.11 + k * .052, .30], [c + .10, 3.13 + k * .052, .312], .002, tint=(.25, .25, .25))
    # balcone
    if bal:
        a, b, w, h = bal; ba, bb = a - .75, a + w + .75; bc = 1.06; s2 = dict(st); s2['surround'] = st['surround'] or .1
        door(a, b, w, h, s2, tint, .38); B.box('concrete', [ba, b - .20, -.02], [bb, b - .04, bc], .015, (8, 1, 3), WHITE * .9)
        for x in (ba + .25, bb - .25): B.extrude('trim', [[0, b - .8], [.08, b - .78], [.14, b - .6], [.35, b - .36], [.62, b - .26], [.66, b - .20], [0, b - .20]], x - .06, x + .06, 1, st['trim'])
        railing(ba + .04, bb - .04, b - .04, .02, bc - .05, [np.array([.02, .02, .022]), WHITE * .85, srgb('#2f5d57')][rng.integers(0, 3)])
        INFO['balconies'].append(dict(side=side, y0=y0, L=L, z=zf + b, a0=ba, a1=bb, c=bc, laundry=laundry))
        for k in range(rng.integers(1, 3)): pot(ba + .3 + k * .36, b - .04, bc - .28, .13, rng.integers(0, 4))
    # stoep: terrazza rialzata, muretto, scalini verso il marciapiede
    sc = [srgb('#8e3a2c'), srgb('#9a9589'), srgb('#7f3327'), srgb('#a7a196')][rng.integers(0, 4)]; sw = 1.55; s0 = np.clip(da + dw / 2 - sw / 2, .0, L - sw); s1 = s0 + sw
    ground = lambda a: zr(gy(np.asarray(a, float))) + .14 - zf
    wallc = [tint, WHITE, tint * .8][rng.integers(0, 3)]; D = STOEP
    B.grid('concrete', [0, 0, D], [L, 0, 0], [0, 0, -D], 22, 4, sc)
    for u0, u1 in ((0, s0), (s1, L)):
        if u1 - u0 < .05: continue
        k = max(2, int((u1 - u0) / .35)); a = np.linspace(u0, u1, k + 1); g = ground(a) - .06; rows = 4; P = np.concatenate([np.stack([a, g * (1 - r / rows) + (-.05) * r / rows, np.full_like(a, D)], 1) for r in range(rows + 1)])
        B.add('plaster', P, np.tile([0, 0, 1.], (len(P), 1)), P[:, :2], gridtris(k, rows), wallc)
        B.box('concrete', [u0, -.05, D - .3], [u1, .0 + .012, D + .035], .012, (k, 1, 1), sc * 1.05)
        if rng.random() < .55 or balcony:   # ringhiera o muretto dello stoep
            if rng.random() < .5 and u1 - u0 > .6: railing(u0 + .05, u1 - .05, .01, 0, D - .10, np.array([.025, .025, .028]), .82, False)
            else:
                B.box('plaster', [u0 + .02, .0, D - .22], [u1 - .02, .62, D - .04], .012, (k, 2, 1), wallc); B.box('trim', [u0, .62, D - .25], [u1, .69, D - .01], .012, (k, 1, 1), WHITE * .95)
        for _ in range(rng.integers(1, 4)):
            pot(rng.uniform(u0 + .2, max(u0 + .25, u1 - .2)), .012, rng.uniform(.25, D - .45), rng.uniform(.11, .19), rng.integers(0, 5))
    for e, U, p in ((0., [0, 0, D], 0.), (L, [0, 0, -D], D)):                   # fianchi dello stoep a monte e a valle
        g0 = float(ground([e])[0]) - .25
        if g0 < -.02: B.grid('plaster', [e, g0, p], U, [0, -g0 - .02, 0], 4, 5, wallc)
    zg = float(ground([(s0 + s1) / 2])[0]); seat = side < 0 and (abs(y0 - 28.6) < .5 or abs(y0 - 50.8) < .5); ns = max(1, int(round(-zg / (.22 if seat else .17)))); rise = -zg / ns if zg < -.05 else 0; tr = .30
    if rise > 0:
        for i in range(ns):
            top = -rise * i; c0 = D + tr * (i - 0) - (.0 if i else .32)
            if i == 0: B.box('concrete', [s0, zg - .3, D - .30], [s1, top + .012, D + .02], .014, (5, 2, 1), sc)
            else: B.box('concrete', [s0 - .0, zg - .3, D - .02], [s1, top + .006, D + tr * i], .014, (5, 2, 2), sc * (.96 + .06 * rng.random()))
        for sx, sg in ((s0, -1), (s1, 1)):                       # guance con vasi
            if ns >= 2:
                c0 = D - .02; c1 = D + tr * (ns - 1) + .02; x0, x1 = (sx - .16, sx) if sg < 0 else (sx, sx + .16)
                B.box('plaster', [x0, zg - .3, c0], [x1, .10, c0 + (c1 - c0) * .45], .012, (1, 3, 2), wallc); B.box('plaster', [x0, zg - .3, c0 + (c1 - c0) * .45], [x1, -rise * (ns * .5) + .1, c1], .012, (1, 2, 2), wallc)
        for i in range(1, ns):
            if rng.random() < .75 and not (seat and i < 4): pot(s0 + .17 if rng.random() < .5 else s1 - .17, -rise * i + .006, D + tr * (i - .5), rng.uniform(.085, .115), rng.integers(0, 5))
        # posizione (mondo) di ogni gradino: serve per sedere le persone
        o, R = B.o, B.R
        INFO['steps'].append(dict(side=side, y0=y0, ns=ns, rise=rise, w=[(np.array([(s0 + s1) / 2, -rise * i + .01, D + tr * max(i - .5, -.4)]) @ R + o).tolist() for i in range(ns)], width=sw))
    INFO['houses'].append(dict(side=side, y0=y0, L=L, zf=zf, H=H, floors=floors)); rng = keep

def yard(side, y0, L, seed, tree=True):
    """Cortile con muro basso, cancello e verde: lascia passare il sole sulla strada."""
    global rng; keep = rng; rng = np.random.default_rng(seed); B.lod = int(y0 > 138); zf = zr(y0) + .14; frame_for(side, y0, L, zf); gy = (lambda a: y0 + a) if side < 0 else (lambda a: y0 + L - a)
    ga, gw = L * .5 - .6, 1.2; tint = WHITE * .9; k = int(L / .35)
    for u0, u1 in ((0, ga), (ga + gw, L)):
        n = max(2, int((u1 - u0) / .35)); a = np.linspace(u0, u1, n + 1); g = zr(gy(a)) + .14 - zf; m = 5
        top = np.interp(a, [0, L], [1.55 + (zr(gy(0)) - zr(y0)) * 0, 1.55 + (zr(gy(L)) - zr(gy(0)))]) if side < 0 else np.interp(a, [0, L], [1.55 + zr(gy(0)) + .14 - zf, 1.55])
        for c, nz in ((STOEP, 1), (STOEP - .22, -1)):
            P = np.concatenate([np.stack([a, (g - .1) * (1 - r / m) + top * r / m, np.full_like(a, c)], 1) for r in range(m + 1)]); B.add('plaster', P, np.tile([0, 0, nz], (len(P), 1)), P[:, :2], gridtris(n, m, nz < 0), tint)
        P = np.concatenate([np.stack([a, top + .05, np.full_like(a, STOEP + .04)], 1), np.stack([a, top + .05, np.full_like(a, STOEP - .26)], 1)]); B.add('trim', P, np.tile([0, 1, 0], (len(P), 1)), P[:, [0, 2]], gridtris(n, 1), WHITE)
        P = np.concatenate([np.stack([a, top - .03, np.full_like(a, STOEP + .04)], 1), np.stack([a, top + .05, np.full_like(a, STOEP + .04)], 1)]); B.add('trim', P, np.tile([0, 0, 1], (len(P), 1)), P[:, :2], gridtris(n, 1), WHITE)
    gz = float(zr(gy(ga + .6)) + .14 - zf); col = np.array([.03, .05, .045])
    for i in range(11): x = ga + .05 + i * .11; B.tube('metal', [[x, gz + .05, STOEP - .1], [x, gz + 1.5, STOEP - .1]], .009, 6, col)
    for y in (.12, 1.3): B.tube('metal', [[ga, gz + y, STOEP - .1], [ga + gw, gz + y, STOEP - .1]], .014, 6, col)
    for x in (ga - .16, ga + gw + .16): B.box('plaster', [x - .17, gz - .5, STOEP - .28], [x + .17, gz + 1.85, STOEP + .06], .015, (1, 6, 1), tint); B.box('trim', [x - .21, gz + 1.85, STOEP - .32], [x + .21, gz + 1.95, STOEP + .10], .02, tint=WHITE)
    B.grid('soil', [-.0, gz - .02, STOEP - .22], [L, 0, 0], [0, 0, -9], 6, 6, (.12, .10, .07))
    if tree:
        for tx, tz, R, h in ((L * .24, -1.6, 1.15, 1.7), (L * .78, -2.4, 1.35, 1.9)):
            t = np.linspace(0, 1, 8); path = np.stack([tx + .15 * np.sin(t * 3), gz - .1 + t * h, tz + .1 * np.cos(t * 4)], 1); B.tube('wood', path, .09 - .045 * t, 9, srgb('#6b5a48'))
            for q in range(5):
                az = q * 1.26 + rng.random(); e = path[-3] + np.array([np.cos(az) * R * .7, R * .55, np.sin(az) * R * .7]); B.tube('wood', [path[-3], (path[-3] + e) / 2 + [0, .12, 0], e], [.04, .025, .01], 6, srgb('#6b5a48'))
            bg = rng.random() < .6
            for q in range(6): bush(path[-1] + rng.normal(0, .55, 3) * [R * .7, R * .3, R * .7], R * .62, 820, .072, srgb('#567a38'), srgb('#d0307e') if bg else None, 340 if bg else 0, .85)
        bush([L * .5, gz + 1.45, STOEP - .5], .75, 1500, .05, srgb('#4f7a3a'), srgb('#d13a86'), 700, .7)
    rng = keep

# ---------- lotti: a destra i vuoti e le case basse disegnano le macchie di sole sulla carreggiata
def P(c, i): return srgb({'p': PINK, 'y': YEL, 'm': MINT, 'l': LIL}[c][i % 4])
left = [('p', 7.6, 2), ('m', 8.2, 2), ('y', 7.0, 2), ('l', 8.6, 2), ('p', 7.4, 2), ('m', 7.0, 2), ('y', 8.8, 2), ('l', 7.2, 2), ('p', 8.0, 2), ('-', 7.0, 0), ('m', 8.0, 2), ('y', 7.4, 2), ('p', 8.4, 2), ('l', 7.2, 2), ('m', 7.8, 2), ('y', 8.2, 2), ('p', 7.0, 2), ('l', 8.4, 2), ('y', 7.6, 2), ('m', 8.0, 2), ('p', 8.2, 2), ('l', 7.4, 2), ('y', 7.8, 2), ('m', 8.4, 2), ('p', 7.6, 2), ('l', 8.0, 2), ('y', 8.0, 2), ('m', 8.0, 2), ('p', 8.0, 2), ('l', 8.0, 2), ('y', 8.0, 2), ('m', 8.0, 2), ('p', 8.0, 2)]
right = [('l', 7.8, 2), ('y', 8.0, 2), ('p', 7.6, 2), ('m', 8.0, 1), ('l', 7.4, 2), ('-', 8.2, 0), ('y', 7.2, 2), ('p', 8.4, 2), ('m', 7.4, 1), ('-', 7.2, 0), ('l', 8.2, 2), ('y', 7.6, 1), ('p', 7.6, 2), ('m', 8.0, 2), ('-', 9.0, 0), ('l', 7.4, 2), ('y', 8.0, 2), ('p', 7.2, 1), ('m', 8.4, 2), ('-', 7.6, 0), ('l', 8.0, 2), ('y', 8.0, 2), ('p', 7.8, 1), ('m', 8.0, 2), ('l', 7.8, 2), ('y', 8.2, 2), ('p', 8.0, 2), ('m', 8.0, 2), ('l', 8.0, 2), ('y', 8.0, 2), ('p', 8.0, 2), ('m', 8.0, 2), ('l', 8.0, 2)]
bal_left = {2, 4, 7, 11, 13, 17}; bal_right = {4, 7, 12, 16}; wav_left = {3, 8, 14}; wav_right = {1, 10, 15}
for side, lots, bs, ws in ((-1, left, bal_left, wav_left), (1, right, bal_right, wav_right)):
    y = Y0
    for i, (c, L, fl) in enumerate(lots):
        if y > Y1: break
        if c == '-': yard(side, y, L, 900 + i * 7 + (side > 0) * 91)
        else: house(side, y, L, fl, P(c, i + (side > 0)), 100 + i * 13 + (side > 0) * 501, balcony=i in bs, wave=i in ws, detail=y < 150, laundry=(side < 0 and i in (7, 11)) or (side > 0 and i == 7))
        y += L

# ---------- marciapiedi, cordoli, carreggiata (in coordinate mondo)
B.frame([0, 0, 0], [[1, 0, 0], [0, 0, 1], [0, 1, 0]])   # (a,b,c) -> (x, z, y): sinistrorso, il kit inverte i triangoli
Bn = B.parts
def strip(mat, xs, zoff, ys, tint, nrm=None):
    X, Y = np.meshgrid(xs, ys); Z = zr(Y) + np.interp(X, xs, zoff); Pw = np.stack([X.ravel(), Y.ravel(), Z.ravel()], 1)
    dzdx = np.gradient(np.interp(xs, xs, zoff), xs) if len(xs) > 1 else 0; N = np.stack([-np.tile(dzdx, len(ys)), np.repeat(slope(ys), len(xs)), np.ones(X.size)], 1) if nrm is None else np.tile(nrm, (X.size, 1)).astype(float)
    N /= np.linalg.norm(N, axis=1, keepdims=True); T = gridtris(len(xs) - 1, len(ys) - 1); n = X.size
    Bn[mat].append((Pw, N, np.stack([X.ravel(), Y.ravel()], 1), T, np.tile(np.asarray(tint, float), (n, 1)), np.zeros(n)))
ys = np.arange(Y0, 420, .25)
xr = np.concatenate([np.linspace(-HALF, -3.4, 5), np.linspace(-3.1, 3.1, 25), np.linspace(3.4, HALF, 5)])
camb = .055 * (1 - (xr / HALF) ** 2) - .028 * np.exp(-((np.abs(xr) - 3.86) / .22) ** 2)
X, Y = np.meshgrid(xr, ys)
def lowfreq(x, y): return .012 * np.sin(y * .43 + 1.2 * np.sin(x * .5)) + .010 * np.sin(y * .91 + x * .8 + 2) + .006 * np.sin(y * 2.3 - x * 1.7) - .012 * np.exp(-((np.abs(x) - 1.05) / .32) ** 2)
def road_z(x, y): return zr(y) + np.interp(x, xr, camb) + lowfreq(x, y)
Z = road_z(X, Y); e = .05; N = np.stack([-(road_z(X + e, Y) - road_z(X - e, Y)) / (2 * e), -(road_z(X, Y + e) - road_z(X, Y - e)) / (2 * e), np.ones_like(X)], -1).reshape(-1, 3); N /= np.linalg.norm(N, axis=1, keepdims=True)
Bn['road'].append((np.stack([X, Y, Z], -1).reshape(-1, 3), N, np.stack([X.ravel(), Y.ravel()], 1), gridtris(len(xr) - 1, len(ys) - 1), np.ones((X.size, 3)), np.zeros(X.size)))
CONC = srgb('#a39c90')
for sg in (-1, 1):
    xs = sg * np.linspace(HALF + .15, HALF + WALK + .02, 7); xs = xs if sg > 0 else xs[::-1]; strip('concrete', xs, np.interp(np.abs(xs), [HALF, HALF + WALK], [.128, .15]), ys, CONC)
    # cordolo in conci di granito smussati
    y = Y0; k = 0; B.lod = 0
    while y < 260:
        B.lod = int(y > 140)
        l = rng.uniform(.75, 1.05); g = .012; sl = float(slope(y + l / 2)); dz = rng.normal(0, .004); xi = sg * HALF; xo = sg * (HALF + .16)
        R = np.array([[0, np.cos(np.arctan(sl)), -np.sin(np.arctan(sl))], [0, np.sin(np.arctan(sl)), np.cos(np.arctan(sl))], [1, 0, 0]]); B.frame([0, y, zr(y)], R)
        B.box('concrete', [g / 2, -.12, min(xi, xo)], [l - g / 2, .13 + dz, max(xi, xo)], .016, (2, 1, 1), srgb('#8d8982') * rng.uniform(.82, 1.12), aux=1.0); y += l

# ---------- pali, traverse, isolatori, cavi
WOODC = srgb('#7a6552')
def pole(x, y, h=8.6):
    z = float(zr(y)) + .1; B.frame([x, y, z], [[1, 0, 0], [0, 0, 1], [0, -1, 0]]); t = np.linspace(0, 1, 26); lean = rng.normal(0, .06, 2)
    B.tube('wood', np.stack([lean[0] * t, -.3 + t * (h + .3), lean[1] * t], 1), .145 - .045 * t, 14, WOODC); tops = []
    for yy, w in ((h - .35, 1.0), (h - 1.05, .8)):
        B.box('wood', [-w, yy - .055, -.13], [w, yy + .055, -.03], .008, (6, 1, 1), WOODC * .85)
        for s in (-.92, -.45, .45, .92):
            xx = w * s; B.tube('metal', [[xx, yy + .05, -.08], [xx, yy + .12, -.08]], .009, 6, (.2, .2, .2))
            B.lathe('terracotta', [[.012, 0], [.042, .01], [.045, .03], [.028, .045], [.04, .06], [.036, .085], [.0001, .1]], (xx, yy + .11, -.08), 12, srgb('#6e4a38')); tops.append(np.array([x + xx + lean[0], y + .08, z + yy + .19]))
    B.tube('metal', [[-.6, h - .4, -.12], [0, h - .85, -.11]], .012, 5, (.25, .25, .25)); B.tube('metal', [[.6, h - .4, -.12], [0, h - .85, -.11]], .012, 5, (.25, .25, .25))
    B.box('metal', [-.09, 2.6, .12], [.09, 2.95, .2], .01, tint=srgb('#8f8f88'))
    return tops
def cable(p, q, sag, r=.0115, n=26, col=(.02, .02, .02)):
    t = np.linspace(0, 1, n + 1)[:, None]; pts = p + (q - p) * t; pts[:, 2] -= sag * 4 * (t * (1 - t))[:, 0]
    B.frame([0, 0, 0], np.eye(3)); B.tube('cable', pts, r, 5, col)
PL = [(-1, y) for y in (-14, 20, 53, 88, 121, 156, 192)]; PR = [(1, y) for y in (6, 40, 73, 108, 141, 176)]
tl = [pole(-(HALF + .38), y) for _, y in PL]; tr = [pole(HALF + .38, y) for _, y in PR]
for T in (tl, tr):
    for a, b in zip(T[:-1], T[1:]):
        for k in range(8): cable(a[k], b[k], rng.uniform(.38, .62))
for i in range(min(len(tl), len(tr))):            # attraversamenti sopra la strada
    for k, m in ((2, 5), (3, 4), (6, 5)): cable(tl[i][k], tr[i][m], rng.uniform(.3, .5))
    if i + 1 < len(tl):
        for k, m in ((1, 6), (5, 2)): cable(tr[i][k], tl[i + 1][m], rng.uniform(.35, .6))
for h in INFO['houses']:                          # allacci alle case
    y = h['y0'] + h['L'] * rng.uniform(.2, .8); T = tl if h['side'] < 0 else tr; b = min(T, key=lambda t: abs(t[0][1] - y)); O = tr if h['side'] < 0 else tl; b2 = min(O, key=lambda t: abs(t[0][1] - y))
    q = np.array([h['side'] * (XF - .06), y, h['zf'] + h['H'] - .85])
    if abs(b[0][1] - y) < 20: cable(b[rng.integers(4, 8)], q, .22, .008)
    if rng.random() < .45 and abs(b2[0][1] - y) < 16: cable(b2[rng.integers(0, 4)], q + [0, .3, 0], .45, .009)

# ---------- ghiaia sciolta vicino al cordolo: ciottoli veri, irregolari
import itertools
g = (1 + 5 ** .5) / 2; V = np.array([[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]]) / np.hypot(1, g)
F = np.array([[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]])
B.lod = 0; n = 10000; sg = rng.choice([-1, 1], n); y = rng.uniform(-8, 130, n); x = sg * (HALF - np.abs(rng.exponential(.28, n)) - .01); patch = np.sin(y * .7 + sg) + np.sin(y * .23 + 2 * sg) > -.5; far = rng.random(n) < .07; x = np.where(far, rng.uniform(-3.8, 3.8, n), x)
ok = (patch | far) & (np.abs(x) < HALF - .005); x, y = x[ok], y[ok]; n = len(x); r = .0045 * np.exp(rng.exponential(.55, n)); r = np.clip(r, .004, .022)
Vv = V[None] * (1 + rng.normal(0, .16, (n, 12, 1))) * rng.uniform(.6, 1.2, (n, 1, 3)) * [1, 1, .72]; rot = rng.random(n) * 6.283; c, s = np.cos(rot)[:, None], np.sin(rot)[:, None]
Pp = np.stack([Vv[..., 0] * c - Vv[..., 1] * s, Vv[..., 0] * s + Vv[..., 1] * c, Vv[..., 2]], -1); Nn = Pp / np.linalg.norm(Pp, axis=-1, keepdims=True); Pp = Pp * r[:, None, None] + np.stack([x, y, road_z(x, y) + r * .35], -1)[:, None]
T = (F[None] + np.arange(n)[:, None, None] * 12).reshape(-1, 3); shade = rng.uniform(.5, 1.25, n)[:, None] * srgb('#8a8074')
Bn['concrete'].append((Pp.reshape(-1, 3), Nn.reshape(-1, 3), Pp.reshape(-1, 3)[:, :2] * 3, T, np.repeat(shade, 12, 0), np.full(n * 12, 2.0)))

out = {}; tot = [0, 0]
for m, L in B.parts.items():
    if not L: continue
    off = np.cumsum([0] + [len(p[0]) for p in L[:-1]]); d = [np.concatenate([p[i] for p in L]) for i in (0, 1, 2)]; T = np.concatenate([p[3] + o for p, o in zip(L, off)]); t = np.concatenate([p[4] for p in L]); a = np.concatenate([p[5] for p in L])
    for k, v in zip('PNUTCA', (d[0], d[1], d[2], T, t, a)): out[f'{m}_{k}'] = v.astype(np.int32 if k == 'T' else np.float32)
    print(f'{m:11s} v {len(d[0]):8d}  t {len(T):8d}'); tot[0] += len(d[0]); tot[1] += len(T)
print('totale', tot); np.savez(sys.argv[1], **out)
import json; json.dump(INFO, open(sys.argv[1].replace('.npz', '.json'), 'w'), default=lambda o: o.tolist() if hasattr(o, 'tolist') else float(o))
json.dump({'y': _ys[::10].tolist(), 'z': _z[::10].tolist()}, open(sys.argv[1].replace('street.npz', 'profile.json'), 'w'))
