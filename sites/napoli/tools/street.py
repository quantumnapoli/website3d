# Genera la strada di Napoli (inventata): palazzi, bassi, portoni, balconi, persiane, vicoli, giardini coi pini, cavi, marciapiedi e carreggiata.
# Mondo Blender: x destra, y avanti (in discesa), z su. Uscita: street.npz (una lista di vertici per materiale).
import numpy as np, sys, os; sys.path.insert(0, os.path.dirname(__file__))
from meshkit import Builder, gridtris
from comune import HALF, WALK, XF
rng = np.random.default_rng(7)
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
COL = {'rosso': ['#a5402c', '#b04a33'], 'ocra': ['#d49a35', '#cc8f2f'], 'crema': ['#e2cfa4', '#dcc592'], 'salmone': ['#d98562', '#dd9070'], 'giallo': ['#e6bf62', '#e2b552'], 'rosa': ['#dba08e', '#d8968a'], 'celeste': ['#9db7bd', '#93aeb8']}
WHITE = srgb('#e6dfd0'); PIP = srgb('#6d6a66'); TUFO = srgb('#c09c5c')
B = Builder()

def frame_for(side, y0, L, z0):
    if side < 0: B.frame([-XF, y0, z0], [[0, 1, 0], [0, 0, 1], [1, 0, 0]])
    else: B.frame([XF, y0 + L, z0], [[0, -1, 0], [0, 0, 1], [-1, 0, 0]])
def sub(p, u, n):
    """Riferimento appoggiato a un'anta: origine p, asse a = u, asse c = n (vettori nel piano a-c). Restituisce quello di prima."""
    o, R = B.o, B.R; B.frame(np.asarray(p, float) @ R + o, np.array([[u[0], 0, u[1]], [0, 1, 0], [n[0], 0, n[1]]], float) @ R); return o, R
def prisma(mat, poly, c0, c1, tint, aux=0., lati=True):
    """Poligono convesso nel piano della facciata (antiorario visto dalla strada), estruso da c0 a c1."""
    q = np.asarray(poly, float); n = len(q); P = np.concatenate([q, np.full((n, 1), c1)], 1); B.add(mat, P, np.tile([0, 0, 1.], (n, 1)), q, [[0, i, i + 1] for i in range(1, n - 1)], tint, aux)
    if not lati: return
    for i in range(n):
        a, b = q[i], q[(i + 1) % n]; d = b - a; l = np.hypot(*d)
        if l < 1e-6: continue
        P = np.array([[*a, c0], [*b, c0], [*b, c1], [*a, c1]]); B.add(mat, P, np.tile([d[1] / l, -d[0] / l, 0], (4, 1)), [[0, c0], [l, c0], [l, c1], [0, c1]], [[0, 1, 2], [0, 2, 3]], tint, aux)

# ---------- serramenti
def spalletta(a, b, w, h, d, tint, mat='plaster', soglia=0.):
    a1, b1 = a + w, b + h
    for p, U, V in (([a, b, 0], [0, 0, -d], [0, h, 0]), ([a1, b, -d], [0, 0, d], [0, h, 0])): B.grid(mat, p, U, V, 3, 8, tint)      # normali verso il vano
    B.grid(mat, [a, b + soglia, 0], [w, 0, 0], [0, 0, -d], 3, 1, tint); B.grid(mat, [a, b1, -d], [w, 0, 0], [0, 0, d], 3, 1, tint)
def stanza(a, b, w, h, d, ct, chiuso=.5):
    """Tenda ondulata e stanza buia dietro il vetro."""
    cz = -d - .10; n = 26; s = np.linspace(0, 1, n + 1); m = rng.integers(0, 3)
    for u0, u1 in ([(0, 1)] if m == 0 else [(0, .32), (.68, 1)] if m == 1 else [(0, .45), (.60, 1)]):
        x = a + (u0 + (u1 - u0) * s) * w; wz = cz + .022 * np.sin(s * (u1 - u0) * 62 + rng.random() * 6) + .01 * np.sin(s * 23)
        P = np.concatenate([np.stack([x, np.full_like(x, b - .02), wz], 1), np.stack([x, np.full_like(x, b + h + .02), wz * .5 + cz * .5], 1)]); dz = np.gradient(wz, x); N = np.stack([-dz, 0 * dz, np.ones_like(dz)], 1); B.add('curtain', P, np.concatenate([N, N]), P[:, :2], gridtris(n, 1), ct)
    B.grid('room', [a - .3, b - .3, -d - 1.1], [w + .6, 0, 0], [0, h + .6, 0], 1, 1, (.05, .045, .04))
    for p, U, V in (([a, b, -d], [0, 0, -1.1], [0, h, 0]), ([a + w, b, -d - 1.1], [0, 0, 1.1], [0, h, 0])): B.grid('room', p, U, V, 1, 1, (.07, .06, .05))
def vetro(p, q):
    t = rng.normal(0, .006, 2); p = np.asarray(p, float); P = np.array([p, p + [q[0], 0, 0], p + [q[0], q[1], 0], p + [0, q[1], 0]]); B.add('glass', P, np.tile([t[0], t[1], 1], (4, 1)), P[:, :2], [[0, 1, 2], [0, 2, 3]], (1, 1, 1), rng.random())
def infisso(a, b, w, h, st, tint, pf, buio=False):
    """Finestra o porta-finestra a due ante: telaio, montanti, traversi, vetri appena inclinati."""
    d = .24; spalletta(a, b, w, h, d, tint * .97); T = st['telaio']; a1, b1 = a + w, b + h; z = -d + .02; f = .05
    if buio: return B.grid('room', [a, b, -d + .02], [w, 0, 0], [0, h, 0], 1, 1, (.03, .026, .022))
    for m, M in (([a, b, z], [a + f, b1, z + .07]), ([a1 - f, b, z], [a1, b1, z + .07]), ([a, b1 - f, z], [a1, b1, z + .07]), ([a, b, z], [a1, b + .04, z + .08])): B.box('trim', m, M, .006, (1, 3, 1), T)
    lw = (w - 2 * f) / 2; s = .058; zo = .62 if pf else 0; righe = 3 if pf else 2
    for k in (0, 1):
        x = a + f + lw * k; y = b + .04; H = h - .04 - f; z1 = z + .045
        for m, M in (([x, y], [x + s, y + H]), ([x + lw - s, y], [x + lw, y + H]), ([x + s, y], [x + lw - s, y + .09]), ([x + s, y + H - s], [x + lw - s, y + H])): B.box('trim', [*m, z + .01], [*M, z1], .005, (1, 2, 1), T)
        if zo: B.box('trim', [x + s, y + zo - .07, z + .01], [x + lw - s, y + zo, z1], .005, (1, 1, 1), T); B.grid('trim', [x + s, y + .09, z + .022], [lw - 2 * s, 0, 0], [0, zo - .16, 0], 1, 2, T * .95)
        y0 = y + max(zo, .09); hh = y + H - s - y0
        for r in range(righe):
            if r: B.box('trim', [x + s, y0 + hh * r / righe - .012, z + .014], [x + lw - s, y0 + hh * r / righe + .012, z1 - .006], .003, (1, 1, 1), T)
            vetro([x + s, y0 + hh * r / righe, z + .026], [lw - 2 * s, hh / righe])
    B.box('metal', [a + w / 2 - .012, b + h * .42, z + .045], [a + w / 2 + .012, b + h * .42 + .14, z + .075], .003, tint=srgb('#8a7440')); stanza(a, b, w, h, d, st['tenda'])
def anta(W, H, c, doppia=False):
    """Anta di persiana nel riferimento corrente: montanti, traversi e stecche inclinate."""
    if B.lod: return B.box('woodpaint', [0, 0, -.018], [W, H, .018], 0, tint=c * .8)
    s = .06; med = H * .43
    for m, M in (([0, 0], [s, H]), ([W - s, 0], [W, H]), ([s, 0], [W - s, .11]), ([s, H - .08], [W - s, H]), ([s, med], [W - s, med + .08])): B.box('woodpaint', [*m, -.02], [*M, .02], .005, (1, 3, 1), c)
    y = np.arange(.13, H - .12, .056); y = y[(y < med - .05) | (y > med + .09)]; n = len(y); fr = np.where(rng.random(n) < .03, .02, 0)
    for g in ((1, -1) if doppia else (1,)):
        P = np.stack([np.stack([np.full(n, s), y - fr, np.full(n, .013 * 1)], 1), np.stack([np.full(n, W - s), y + fr, np.full(n, .013)], 1), np.stack([np.full(n, W - s), y + .050 + fr, np.full(n, -.013)], 1), np.stack([np.full(n, s), y + .050 - fr, np.full(n, -.013)], 1)], 1).reshape(-1, 3); k = np.arange(n)[:, None] * 4; T = np.concatenate([k + [0, 1, 2], k + [0, 2, 3]]); N = np.tile(np.array([0, .46, .89]) * g, (n * 4, 1))
        B.add('woodpaint', P, N, P[:, :2], T if g > 0 else T[:, ::-1], np.repeat(c * rng.uniform(.88, 1.04, (n, 1)), 4, 0))
def persiane(a, b, w, h, modo, c):
    l = w / 2
    if modo == 'aperte':
        for x in (a - l - .015, a + w + .015): F = sub([x, b, .045], (1, 0), (0, 1)); anta(l, h, c); B.frame(*F)
    elif modo == 'chiuse':
        for x in (a, a + l): F = sub([x + .004, b + .01, -.045], (1, 0), (0, 1)); anta(l - .008, h - .02, c); B.frame(*F)
    else:
        for k in (0, 1):
            t = np.radians(rng.uniform(14, 38) if modo == 'accostate' else (rng.uniform(100, 150) if k == (modo == 'mezza1') else rng.uniform(4, 16))); u = (np.cos(t), np.sin(t))
            if k == 0: F = sub([a, b + .01, .0], u, (-u[1], u[0]))
            else: F = sub([a + w - l * u[0], b + .01, l * u[1]], (u[0], -u[1]), (u[1], u[0]))
            anta(l - .006, h - .02, c, True); B.frame(*F)
def mostra(a, b, w, h, st, tipo, sill):
    """Cornice in stucco: fascia, cimasa sporgente, timpano sul piano nobile, davanzale."""
    S = st['trim']; m = .15; pr = .045; a1, b1 = a + w, b + h
    if tipo:
        for x in (a - m, a1): B.box('trim', [x, b, -.01], [x + m, b1 + m, pr], .01, (1, 6, 1), S)
        B.box('trim', [a, b1, -.01], [a1, b1 + m, pr], .01, (4, 1, 1), S)
    if tipo >= 2:
        y = b1 + m + .16; B.box('trim', [a - m, b1 + m, -.01], [a1 + m, y, pr * .7], .006, (4, 1, 1), S * .97); e = .10; B.extrude('trim', [[-.01, y - .01], [.07, y], [.10, y + .04], [.17, y + .05], [.17, y + .09], [-.01, y + .11]], a - m - e, a1 + m + e, 5, S)
        if tipo == 3:
            y += .10; x0, x1, xm, H = a - m - e, a1 + m + e, (a + a1) / 2, .42; prisma('trim', [[x0 + .1, y], [x1 - .1, y], [xm, y + H - .04]], -.01, .04, S * .95); t = .075
            prisma('trim', [[x0, y], [x0 + .16, y], [xm, y + H - t * .6], [xm, y + H + t * .5]], -.01, .15, S); prisma('trim', [[x1 - .16, y], [x1, y], [xm, y + H + t * .5], [xm, y + H - t * .6]], -.01, .15, S)
    if sill: B.box('trim', [a - .16, b - .08, -.05], [a1 + .16, b, .13], .012, (5, 1, 1), st['pietra'])

def door(a, b, w, h, style, tint, fan=.42):
    d = .24; a1, b1 = a + w, b + h; T = style['frame']; c = style['door']
    for p, U, V in (([a, b, 0], [0, 0, -d], [0, h, 0]), ([a1, b, -d], [0, 0, d], [0, h, 0])): B.grid('plaster', p, U, V, 3, 8, tint * .97)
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
    B.grid('room', [a - .35, b, z0 - .5], [w + .7, 0, 0], [0, h + .3, 0], 1, 1, (.03, .025, .02))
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


# ---------- piano terra: portone ad arco in piperno, bassi, saracinesche
def portone(a, b, w, h, st, tint):
    r = w / 2; ys = b + h - r; xm = a + r; d = .42; t = np.linspace(0, np.pi, 25); arc = np.stack([xm + r * np.cos(t), ys + r * np.sin(t)], 1); P0 = st['pip']
    top = np.stack([np.clip(xm + 1.45 * r * np.cos(t), a, a + w), np.full(25, b + h)], 1); top[:, 1] = np.where(np.abs(np.cos(t)) > .69, np.minimum(b + h, ys + r * np.tan(np.minimum(t, np.pi - t))), b + h)
    P = np.concatenate([np.c_[arc, np.zeros(25)], np.c_[top, np.zeros(25)]]); T = gridtris(24, 1); fn = np.cross(P[T[8, 1]] - P[T[8, 0]], P[T[8, 2]] - P[T[8, 0]]); B.add('plaster', P, np.tile([0, 0, 1.], (50, 1)), P[:, :2], T if fn[2] > 0 else T[:, ::-1], tint)
    K = np.linspace(0, -d, 7); P = np.concatenate([np.c_[arc, np.full(25, k)] for k in K]); N = np.tile(np.c_[-np.cos(t), -np.sin(t), 0 * t], (7, 1)); T = gridtris(24, 6); fn = np.cross(P[T[5, 1]] - P[T[5, 0]], P[T[5, 2]] - P[T[5, 0]]); B.add('concrete', P, N, np.concatenate([np.c_[t * r, 0 * t - k] for k in K]), T if fn @ N[5] > 0 else T[:, ::-1], P0, 1.)
    for x, s in ((a, 1), (a + w, -1)): B.grid('concrete', [x, b, 0 if s > 0 else -d], [0, 0, -d * s], [0, ys - b, 0], 6, 10, P0, 1.)
    B.grid('concrete', [a, b, 0], [w, 0, 0], [0, 0, -d], 8, 5, P0 * .9, 1.)
    n = int(round((ys - b) / .52)); m = .34
    for sg in (-1, 1):                                                       # stipiti a conci alterni
        for i in range(n):
            y0, y1 = b + (ys - b) * i / n, b + (ys - b) * (i + 1) / n; e = m + (.10 if i % 2 else 0); x0, x1 = (a - e, a) if sg < 0 else (a + w, a + w + e); B.box('concrete', [x0, y0 + .006, -.02], [x1, y1 - .006, .07], .014, (1, 1, 1), P0 * rng.uniform(.86, 1.1), 1.)
    k = 13
    for i in range(k):                                                       # ghiera di cunei e chiave
        t0, t1 = np.pi * i / k + .006, np.pi * (i + 1) / k - .006; R = r + (m if i != k // 2 else m + .12); q = [[xm + R_ * np.cos(u), ys + R_ * np.sin(u)] for R_, u in ((r, t0), (R, t0), (R, (t0 + t1) / 2), (R, t1), (r, t1), (r, (t0 + t1) / 2))]; prisma('concrete', q, -.02, .07 if i != k // 2 else .12, P0 * rng.uniform(.86, 1.1), 1.)
    c = st['legno']; z = -d + .03; B.box('woodpaint', [a, ys - .07, z], [a + w, ys + .07, z + .10], .01, (6, 1, 1), c * .9)
    for i in (0, 1):                                                         # due battenti a specchiature con borchie
        x = a + r * i + .006; W = r - .012; H = ys - .07 - b
        B.box('woodpaint', [x, b + .01, z], [x + W, b + H, z + .035], .004, (2, 6, 1), c * .85)
        for y0, y1 in ((.02, .13), (.33, .43), (.62, .70), (.95, 1.)):
            B.box('woodpaint', [x, b + H * y0, z + .03], [x + W, b + H * y1, z + .065], .006, (3, 1, 1), c)
        for q in (0, W - .13): B.box('woodpaint', [x + q, b + .01, z + .03], [x + q + .13, b + H, z + .066], .006, (1, 8, 1), c)
        for y0, y1 in ((.13, .33), (.43, .62), (.70, .95)): B.box('woodpaint', [x + .19, b + H * y0 + .06, z + .02], [x + W - .19, b + H * y1 - .06, z + .055], .02, (2, 2, 1), c * 1.04)
        B.lathe('metal', [[.0001, 0], [.045, .006], [.05, .02], [.03, .035], [.0001, .04]], (x + (W - .07 if i == 0 else .07), b + 1.15, z + .066), 14, srgb('#8d6d35')); 
    B.grid('room', [a - .3, ys - .1, -d - .05], [w + .6, 0, 0], [0, r + .4, 0], 1, 1, (.025, .022, .02))
    for u in np.linspace(0, np.pi, 10)[1:-1]: B.tube('iron', [[xm + .28 * np.cos(u), ys + .07 + .28 * np.sin(u), z + .05], [xm + (r - .01) * np.cos(u), ys + (r - .01) * np.sin(u), z + .05]], .011, 6, (.03, .03, .03))
    for q in (.28, r * .66): u = np.linspace(0, np.pi, 15); B.tube('iron', np.stack([xm + q * np.cos(u), ys + .06 + q * np.sin(u), 0 * u + z + .05], 1), .012, 6, (.03, .03, .03))
    B.box('metal', [a - m - .42, b + 1.35, 0], [a - m - .22, b + 1.70, .058], .006, tint=srgb('#9a8a5a'))            # citofono
LUCI = []
def interno(a, b, w, h, d):
    """Basso aperto: deposito con pareti a due tinte, scaffali, banco, casse e una lampadina (la sua luce si aggiunge in pack.py)."""
    o, R = B.o, B.R; q = np.random.default_rng(int(abs(o[1] * 100 + a * 1000)) + 5); D = 2.7; x0, x1, z0, z1, y1 = a - .10, a + w + .10, -d - D, -d + .01, b + h + .12
    muro = srgb(['#cdbf9f', '#c9c2b2', '#d0b48c'][q.integers(0, 3)]); zoc = srgb(['#5f7a70', '#6b7f8c', '#8a5a48', '#7b7a5c'][q.integers(0, 4)]); legno = srgb('#8a6440'); G = lambda p, U, V, n, m, c, k=1.: B.grid('room', p, U, V, n, m, c, k)
    for p, U in (([x0, b, z0], [x1 - x0, 0, 0]), ([x0, b, z1], [0, 0, z0 - z1]), ([x1, b, z0], [0, 0, z1 - z0])):
        n = 14; nn = np.cross(U, [0, 1, 0]); dentro = np.array([(x0 + x1) / 2, b, (z0 + z1) / 2]) - p
        if nn @ dentro < 0: p, U = (np.array(p) + U).tolist(), (-np.array(U)).tolist()
        G(p, U, [0, 1.25, 0], n, 7, zoc); G([p[0], b + 1.25, p[2]], U, [0, y1 - b - 1.25, 0], n, 9, muro)
    G([x0, b, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], 12, 16, srgb('#8f8577')); G([x0, y1, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], 12, 16, muro * .9)
    box = lambda mn, mx, c, bev=.006, seg=(1, 1, 1): B.box('room', mn, mx, bev, seg, c)
    tinte = [srgb(k) for k in ('#a8402e', '#c98f3a', '#3f6a86', '#d8cdb4', '#57704a', '#8a6440', '#b7b0a2', '#c4702f')]
    def scaffale(xa, xb, za, zb, lungo):                                       # montanti, ripiani e roba sopra
        for x in (xa, xb - .04):
            for z in (za, zb - .04): box([x, b, z], [x + .04, b + 2.05, z + .04], legno * .7, .004, (1, 6, 1))
        for y in (.34, .86, 1.38, 1.92):
            box([xa, b + y, za], [xb, b + y + .03, zb], legno, .004, (8, 1, 2) if lungo == 0 else (2, 1, 8)); s0, s1 = (xa, xb) if lungo == 0 else (za, zb); t = s0 + .06
            while t < s1 - .16:
                L = q.uniform(.10, .34); H = q.uniform(.12, .40); L = min(L, s1 - .05 - t); c = tinte[q.integers(0, 8)] * q.uniform(.7, 1.05)
                if q.random() < .84:
                    if q.random() < .38: r = min(.075, L / 2); m = (t + r, (za + zb) / 2) if lungo == 0 else ((xa + xb) / 2, t + r); B.lathe('room', [[.0001, 0], [r, 0], [r, H * .7], [r * .92, H * .73], [.0001, H * .73]], (m[0], b + y + .03, m[1]), 12, c); L = 2 * r
                    else: box([t, b + y + .03, za + .04] if lungo == 0 else [xa + .04, b + y + .03, t], [t + L, b + y + .03 + H, zb - .05] if lungo == 0 else [xb - .05, b + y + .03 + H, t + L], c)
                t += L + q.uniform(.015, .10)
    scaffale(x0 + .02, x1 - .02, z0 + .01, z0 + .40, 0)                                 # parete di fondo
    m = R[0][1] < 0; sa, sb = (x0 + .01, x0 + .36) if m else (x1 - .36, x1 - .01); scaffale(sa, sb, z0 + .48, z1 - .78, 1)
    ba, bb = (x1 - .60, x1 - .02) if m else (x0 + .02, x0 + .60); za, zb = z0 + .60, z0 + 2.00               # banco da lavoro dall'altra parte
    box([ba, b + .82, za], [bb, b + .88, zb], legno * 1.1, .008, (3, 1, 7)); [box([x, b, z], [x + .06, b + .82, z + .06], legno * .8, .005, (1, 4, 1)) for x in (ba + .03, bb - .09) for z in (za + .04, zb - .10)]; box([ba + .05, b + .25, za + .05], [bb - .05, b + .28, zb - .05], legno * .8, .004, (3, 1, 6))
    for i in range(6): z = za + .10 + i * .21; H = q.uniform(.06, .30); box([ba + q.uniform(.05, .15), b + .88, z], [bb - q.uniform(.10, .25), b + .88 + H, z + q.uniform(.08, .18)], tinte[q.integers(0, 8)] * .9)
    px = x1 - .012 if m else x0 + .012; [box([min(px, px + e), b + 1.45 + .02 * j, za + .15 + j * .42], [max(px, px + e), b + 1.85, za + .42 + j * .42], tinte[k], .002) for j, (k, e) in enumerate(((3, -.01 if m else .01), (6, -.01 if m else .01), (1, -.01 if m else .01)))]
    for i in range(int(q.integers(3, 6))):                                       # casse della frutta impilate vicino all'ingresso, a stecche
        cx = (x0 + .34) if m else (x1 - .34); cy = b + .27 * i; j = q.uniform(-.02, .02); c = legno * q.uniform(1., 1.45)
        for sx in (-1, 1):
            for y in (.02, .10, .18): box([cx - .25 + j, cy + y, -d - .50 + sx * .17 - .006], [cx + .25 + j, cy + y + .06, -d - .50 + sx * .17 + .006], c, .002, (3, 1, 1)); box([cx + sx * .25 + j - .006, cy + y, -d - .67], [cx + sx * .25 + j + .006, cy + y + .06, -d - .33], c, .002)
        box([cx - .245 + j, cy + .01, -d - .665], [cx + .245 + j, cy + .025, -d - .335], c * .8, .002, (3, 1, 2))
    L = np.array([(x0 + x1) / 2 + q.uniform(-.2, .2), b + h - .42, z0 + 1.50]); B.tube('room', [[L[0], y1, L[2]], L + [0, .08, 0]], .006, 5, (.02, .02, .02)); B.lathe('room', [[.02, .10], [.045, .095], [.16, .02], [.165, .01], [.15, .012]], L, 18, srgb('#4d6a5a')); u = np.linspace(-np.pi / 2, np.pi / 2, 7); B.lathe('room', np.c_[.034 * np.cos(u) + 1e-4, .034 * np.sin(u)], L, 12, (1., .86, .62), 2.)
    LUCI.append([*(L @ R + o), q.uniform(.75, 1.1)])
def saracinesca(a, b, w, h, st, tint, su=0.):
    d = .16; spalletta(a, b, w, h, d, tint * .9, soglia=.008 if su > .05 else 0.);      # la soglia sta sopra il gradino, non alla stessa quota
    c = st['ferro']; y0 = b + h * su; n = int((b + h - y0) / .085)
    if su > .05: interno(a, b, w, h, d)
    p = np.array([[0, 0], [.018, .018], [.024, .042], [.018, .066], [0, .084]]); q = np.concatenate([p + [-d + .03, y0 + i * .085] for i in range(n)]); s = np.linspace(a + .02, a + w - .02, 7); X, I = np.meshgrid(s, np.arange(len(q))); P = np.stack([X, q[I, 1], q[I, 0]], -1).reshape(-1, 3); g = np.tile(np.array([-.75, -.4, 0, .4, .75]), n); N = np.stack([0 * X, np.sin(g)[I], np.cos(g)[I]], -1).reshape(-1, 3)
    B.add('iron', P, N, P[:, :2] * .5, gridtris(6, len(q) - 1), c, 1.); B.box('iron', [a, y0 + n * .085 - .012, -d - .02], [a + w, b + h + .004, -d + .075], .004, (4, 1, 1), c * .75); B.box('iron', [a + .02, y0 - .07, -d + .01], [a + w - .02, y0 + .01, -d + .07], .006, (4, 1, 1), c * .8); [B.box('iron', [x, b, -d + .0], [x + .045, b + h, -d + .10], .004, (1, 5, 1), c * .7) for x in (a, a + w - .045)]
def grata(a, b, w, h):
    n = int(w / .13); [B.tube('iron', [[a + w * i / n, b, .05], [a + w * i / n, b + h, .05]], .009, 6, (.03, .032, .03)) for i in range(n + 1)]; [B.tube('iron', [[a - .04, b + h * q, .05], [a + w + .04, b + h * q, .05]], .010, 6, (.03, .032, .03)) for q in (.04, .35, .66, .96)]
def lanterna(a, b, s=1.):
    k = np.array([.02, .022, .02]); t = np.linspace(0, 1, 9); B.tube('iron', np.stack([0 * t + a, b + .28 * np.sin(t * np.pi * .5) * s, .02 + t * .78 * s], 1), .014, 7, k); B.tube('iron', np.stack([0 * t + a, b - .30 * s + .52 * t * s, .02 + .60 * s * t ** 1.8], 1), .010, 6, k); u = np.linspace(0, 1.75 * np.pi, 12); B.tube('iron', np.stack([0 * u + a, b + .06 * s + np.sin(u) * .07 * (1 - u / 9), .24 * s + np.cos(u) * .07 * (1 - u / 9)], 1), .008, 5, k); B.box('iron', [a - .05, b - .36 * s, 0], [a + .05, b + .08, .025], .005, tint=k)
    o = np.array([a, b - .32 * s, .80 * s]); B.lathe('iron', [[.02, .60], [.05, .56], [.17, .47], [.19, .44], [.15, .44]], o, 6, k); B.lathe('iron', [[.0001, .02], [.085, .03], [.095, .06], [.07, .06]], o, 6, k); [B.tube('iron', [o + [.09 * np.cos(q), .05, .09 * np.sin(q)], o + [.15 * np.cos(q), .45, .15 * np.sin(q)]], .007, 5, k) for q in np.arange(6) * np.pi / 3]; B.lathe('curtain', [[.03, .08], [.06, .16], [.065, .28], [.03, .38]], o, 10, (.86, .80, .62))
def edicola(a, b, st):
    """Edicola votiva: nicchia in stucco con vetro, lumino e fiori."""
    S = st['trim']; B.box('trim', [a - .34, b, -.01], [a + .34, b + .92, .07], .012, (1, 2, 1), S); prisma('trim', [[a - .42, b + .92], [a + .42, b + .92], [a, b + 1.20]], -.01, .14, S); B.box('trim', [a - .42, b - .09, -.01], [a + .42, b, .22], .014, (2, 1, 1), S); B.grid('room', [a - .23, b + .1, .073], [.46, 0, 0], [0, .72, 0], 1, 1, srgb('#3f5f7d') * .8); vetro([a - .23, b + .1, .080], [.46, .72]); B.box('metal', [a - .25, b + .08, .07], [a - .22, b + .84, .09], .004, tint=srgb('#a8873f')); B.box('metal', [a + .22, b + .08, .07], [a + .25, b + .84, .09], .004, tint=srgb('#a8873f'))
    for x in (-.24, .24): B.lathe('terracotta', [[.0001, 0], [.035, 0], [.045, .10], [.0001, .10]], (a + x, b, .15), 10, WHITE); bush(np.array([a + x, b + .17, .15]), .10, 160, .025, srgb('#4c7d35'), srgb('#d6405a'), 80)
def sedia(a, b, c, rot):
    """Sedia impagliata davanti al basso."""
    u = np.array([np.cos(rot), np.sin(rot)]); F = sub([a, b, c], u, (-u[1], u[0])); w = srgb('#7a4e2a')
    for x in (-.19, .19): B.tube('wood', [[x, 0, .19], [x * .97, .45, .19]], .016, 7, w); B.tube('wood', [[x, 0, -.19], [x, .45, -.18], [x * .95, .92, -.25]], .016, 7, w); [B.tube('wood', [[x, y, .19], [x, y, -.18]], .009, 6, w) for y in (.15, .30)]
    for y in (.60, .74, .88): B.box('wood', [-.185, y - .025, -.215 - (y - .45) * .09], [.185, y + .025, -.200 - (y - .45) * .09], .004, (3, 1, 1), w)
    B.box('soil', [-.205, .435, -.20], [.205, .465, .205], .012, (3, 1, 3), srgb('#b99a5c')); B.frame(*F)
def balcone(a0, a1, b, dep, st, y0w, side, y0, L, zf, panni=False, clima=True):
    B.box('concrete', [a0, b - .13, -.02], [a1, b, dep], .014, (max(2, int((a1 - a0) / .3)), 1, 3), st['pietra']); B.extrude('trim', [[dep - .04, b - .19], [dep - .01, b - .17], [dep + .01, b - .13], [dep - .06, b - .13]], a0 + .02, a1 - .02, 4, st['trim'])
    n = max(2, int(round((a1 - a0) / 1.1)));
    for i in range(n):                                                       # mensole a voluta
        x = a0 + .18 + (a1 - a0 - .36) * i / (n - 1); B.extrude('trim', [[0, b - .62], [.07, b - .60], [.13, b - .50], [.17, b - .38], [.32, b - .29], [dep * .72, b - .25], [dep * .80, b - .19], [dep * .78, b - .13], [0, b - .13]], x - .065, x + .065, 1, st['pietra'])
    railing(a0 + .04, a1 - .04, b, .02, dep - .05, st['ringh'], 1.0); INFO['balconies'].append(dict(side=side, y0=y0, L=L, z=zf + b, a0=a0, a1=a1, c=dep, laundry=panni))
    for _ in range(rng.integers(0, 4)): pot(rng.uniform(a0 + .2, a1 - .2), b, dep - .22, rng.uniform(.09, .14), rng.integers(0, 5))
    if rng.random() < .30 and not B.lod:                                     # fioriera appesa alla ringhiera
        x = rng.uniform(a0 + .5, a1 - .5); B.box('terracotta', [x - .38, b + .72, dep - .03], [x + .38, b + .92, dep + .16], .015, (2, 1, 1), srgb('#a85a38')); bush([x, b + 1.0, dep + .07], .20, 420, .034, srgb('#4c7d35'), srgb(['#d6303a', '#e06a9a', '#e8e2d8'][rng.integers(0, 3)]), 170); bush([x + .2, b + .98, dep + .08], .17, 260, .034, srgb('#4c7d35'), srgb('#d6303a'), 90)
def clima(a, b):
    B.box('metal', [a - .40, b, .06], [a + .40, b + .55, .36], .02, (2, 1, 1), srgb('#d8d5cb') * rng.uniform(.8, 1)); u = np.linspace(0, 2 * np.pi, 21)
    for r in (.21, .14, .07): B.tube('metal', np.stack([a - .10 + r * np.cos(u), b + .275 + r * np.sin(u), 0 * u + .366], 1), .005, 4, (.2, .2, .2))
    B.lathe('metal', [[.0001, 0], [.0002, .001]], (a, b, .2), 3); [B.box('metal', [a + x - .015, b - .05, 0], [a + x + .015, b, .36], .003, tint=(.4, .4, .4)) for x in (-.3, .3)]; B.tube('metal', [[a + .36, b + .1, .1], [a + .46, b + .05, .03], [a + .46, b - 1.4, .03]], .014, 6, WHITE * .9)
def parabola(a, b, c):
    r = np.linspace(0, .36, 8); F = B.o, B.R; o = np.array([a, b, c]) @ B.R + B.o; n = np.array([.55, -.62, .56]); n /= np.linalg.norm(n); u = np.cross(n, [0, 0, 1.]); u /= np.linalg.norm(u); v = np.cross(n, u); B.frame(o, [u, n, v]); B.lathe('metal', [[max(q, .0001), .30 * q * q / .36] for q in r] + [[q, .30 * q * q / .36 - .006] for q in r[::-1] if q > .01], (0, 0, 0), 22, srgb('#c9c7c0')); B.tube('metal', [[0, 0, .30], [0, .36, .02]], .008, 5, (.4, .4, .4)); B.lathe('metal', [[.0001, 0], [.03, .01], [.03, .06], [.0001, .07]], (0, .33, 0), 10, srgb('#8a8a86')); B.frame(*F); B.tube('metal', [[a, b - .7, c - .06], [a, b, c - .06]], .02, 6, (.45, .45, .45))

INFO = {'houses': [], 'balconies': [], 'steps': [], 'traverse': []}

def palazzo(side, y0, L, piani, tinta, seed, seduta=None, panni=(), detail=True):
    """Palazzo napoletano: basamento in piperno o a bugne, piano nobile con balconi, cornicione, terrazzo."""
    global rng; keep = rng; rng = np.random.default_rng(seed); B.lod = int(y0 > 128)
    zf = float(zr(y0)) + .14; frame_for(side, y0, L, zf); gy = (lambda a: y0 + a) if side < 0 else (lambda a: y0 + L - a); ground = lambda a: zr(gy(np.asarray(a, float))) + .14 - zf; low = float(zr(y0 + L)) + .14 - zf - .5
    F1 = 4.45 + rng.uniform(-.1, .25); hp = [3.95] + [3.45] * 4; HF = [F1 + sum(hp[:k]) for k in range(piani)]; H = HF[-1]; tint = tinta * rng.uniform(.94, 1.04)
    pie = [srgb('#8f8b84'), srgb('#cfc6b4'), srgb('#a59d8f')][rng.integers(0, 3)]; st = dict(trim=[WHITE, WHITE * .96, srgb('#cfc4ae'), srgb('#d9cfbd')][rng.integers(0, 4)], pietra=[PIP * 1.5, srgb('#bdb6a8'), srgb('#a8a297')][rng.integers(0, 3)], pip=PIP * rng.uniform(.8, 1.15), telaio=[WHITE, srgb('#5a3c26'), srgb('#cfc7b6')][rng.integers(0, 3)], pers=srgb(['#2f4a3a', '#3b5a45', '#4a3425', '#6a6f6c', '#2c4038', '#7a5a3c'][rng.integers(0, 6)]), legno=srgb(['#4a2f1c', '#26392f', '#5a3a22', '#3a2a20'][rng.integers(0, 4)]), ferro=srgb(['#7d8486', '#5f6f66', '#8a8378', '#6d5a4a'][rng.integers(0, 4)]), ringh=[np.array([.02, .022, .02]), srgb('#2a3a30'), srgb('#3a3a3a')][rng.integers(0, 3)], tenda=[(.78, .75, .69), (.70, .66, .58), (.80, .78, .74), (.62, .52, .40)][rng.integers(0, 4)])
    n = max(2, int(round(L / 3.55))); sl = L / n; ip = rng.integers(0, n) if seduta is None else -1; tb = [st['pip'] * 2.0, tint * .74, pie, tint, tint * .88][rng.integers(0, 5)]; bugne = rng.random() < .55 and detail; holes = []; ops = []
    # piano terra: ogni apertura ha la sua quota, perche' la strada scende
    for i in range(n):
        xc = sl * (i + .5); up = ground([xc - .9, xc + .9]).max()
        if seduta is not None and abs(gy(xc) - seduta) <= sl / 2 + .01 and not any(o[0] == 'sed' for o in ops): ops.append(('sed', xc - .65, float(ground([xc])[0]) + .88, 1.3, 2.75))
        elif i == ip: ops.append(('por', xc - 1.22, float(up) + .03, 2.44, min(3.75, F1 - up - .55)))
        else:
            k = ['bas', 'sar', 'fin', 'bas', 'sar'][rng.integers(0, 5)]; w, h = dict(bas=(1.22, 2.75), sar=(2.25, 2.70), fin=(1.05, 1.45))[k]; ops.append((k, xc - w / 2, float(up) + (.05 if k == 'sar' else rng.choice([.05, .20, .36]) if k == 'bas' else 1.35), w, h))
        k, a, b, w, h = ops[-1]; holes.append((a, a + w, b, b + h))
        if F1 - (b + h) > 1.75 and k != 'por': ops.append(('mez', xc - .42, b + h + .50, .84, min(.95, F1 - b - h - .85))); q = ops[-1]; holes.append((q[1], q[1] + q[3], q[2], q[2] + q[4]))
    B.wall('plaster', 0, L, low, F1, 0, holes, .36 if detail else .9, tb, 1.)
    for k, a, b, w, h in ops:
        if k == 'por': portone(a, b, w, h, st, tb)
        elif k in ('bas', 'sed'):
            s2 = dict(frame=st['telaio'], door=st['legno'] if rng.random() < .6 else st['pers'], panels=[[.0, .33, .72], [.0, .45], [.0, .28, .5, .78]][rng.integers(0, 3)], surround=.15, trim=st['pip'] * 1.35 if rng.random() < .5 else st['trim']); door(a, b, w, h, s2, tb, .46)
        elif k == 'sar': saracinesca(a, b, w, h, st, tb, rng.choice([0, 0, 0, .82])); B.box('concrete', [a - .16, b + h, -.01], [a + w + .16, b + h + .26, .05], .012, (5, 1, 1), st['pip'], 1.); [B.box('concrete', [x, b - .1, -.01], [x + .16, b + h, .05], .012, (1, 5, 1), st['pip'], 1.) for x in (a - .16, a + w)]
        else: infisso(a, b, w, h, st, tb, False); mostra(a, b, w, h, st, 1, True); grata(a, b, w, h)
        # gradini in piperno fra soglia e marciapiede
        g = float(ground([a + w / 2])[0]); dr = b - g
        if k in ('bas', 'sed') and dr > .08:
            sed = k == 'sed'; ns = 4 if sed else max(1, int(round(dr / .17))); rise = dr / ns; Dl = .34 if sed else .02; s0, s1 = a - (.42 if sed else .10), a + w + (.42 if sed else .10)
            for i in range(ns):
                if i == 0 and Dl < .1: continue
                top = b - rise * i; B.box('concrete', [s0, g - .5, -.02], [s1, top, Dl + .30 * i], .014, (5, 2, 1 + i), st['pip'] * rng.uniform(1.25, 1.45), 0.)
            o, R = B.o, B.R; INFO['steps'].append(dict(side=side, y0=float(gy(a + w / 2)), ns=ns, rise=rise, D=Dl, seduta=sed, w=[(np.array([a + w / 2, b - rise * i, Dl + .30 * max(i - .5, -.4)]) @ R + o).tolist() for i in range(ns)], width=s1 - s0))
            if sed: [pot(x, b - rise * i, Dl + .30 * (i - .5) if i else Dl * .5, .11, rng.integers(0, 5)) for x, i in ((s0 + .16, 0), (s1 - .16, 0), (s1 - .15, 3))]
        elif k == 'sar': B.box('concrete', [a, g - .5, -.2], [a + w, b, .03], .01, (5, 1, 1), st['pip'], 1.)
        if k == 'bas' and rng.random() < .7:
            for sg in ((-1, 1) if rng.random() < .5 else (rng.choice([-1, 1]),)): x = a - .42 if sg < 0 else a + w + .42; pot(x, float(ground([x])[0]) - .01, .26, rng.uniform(.14, .20), rng.integers(0, 5))
            if rng.random() < .6 and detail: x = a + w + .95 if a + w + 1.3 < L else a - .95; sedia(x, float(ground([x])[0]), .42, rng.uniform(-.5, .5) + np.pi)
    # bugne (fasce orizzontali) oppure zoccolo in lastre di piperno
    def fascia(y0_, y1_, c, sp, mat, au):
        cuts = [(0, L)]
        for h in holes:
            if h[3] > y0_ - .02 and h[2] < y1_ + .02:
                m = .52 if h[1] - h[0] > 2.3 and h[3] - h[2] > 2.8 else .22; cuts = [q for p in cuts for q in ((p[0], min(p[1], h[0] - m)), (max(p[0], h[1] + m), p[1])) if q[1] - q[0] > .10]
        for u0, u1 in cuts:
            m0 = float(ground([u0, u1]).min())
            if y1_ > m0: B.box(mat, [u0, y0_, -.01], [u1, y1_, sp], .014, (max(1, int((u1 - u0) / .6)), 1, 1), c, au, skip=((2, 0),))
    if bugne:
        for y in np.arange(F1 - .28, low, -.46): fascia(y - .43, y, tb * rng.uniform(.96, 1.03), .034, 'plaster', 1.)
    else:
        m = int(np.ceil(L / 1.3))
        for i in range(m):                                                    # lastre che seguono la pendenza
            u0, u1 = L * i / m, L * (i + 1) / m; gm = float(ground([u0]).max() if side < 0 else ground([u1]).max())
            if all(u1 < h[0] - .18 or u0 > h[1] + .18 for h in holes if h[2] < gm + .95): B.box('concrete', [u0 + .005, low, -.01], [u1 - .005, gm + .92, .045], .012, (2, 3, 1), st['pip'] * rng.uniform(.95, 1.25), 1., skip=((2, 0),))
    # piani superiori
    wins = []; schema = rng.integers(0, 3); hh2 = []
    for f in range(1, piani):
        y = HF[f - 1]; nob = f == 1
        for i in range(n):
            pf = nob or schema == 0 or (schema == 1 and i % 2 == f % 2) or (schema == 2 and i in (0, n - 1)); w = 1.18 if pf else 1.08; h = (2.62 if nob else 2.42) if pf else 1.62; b = y + (.06 if pf else .92); wins.append((f, i, pf, sl * (i + .5) - w / 2, b, w, h)); hh2.append((wins[-1][3], wins[-1][3] + w, b, b + h))
    B.wall('plaster', 0, L, F1, H, 0, hh2, .40 if detail else 1., tint, 1.)
    lungo = rng.random() < .35 and n >= 3
    for f, i, pf, a, b, w, h in wins:
        modo = rng.choice(['aperte', 'aperte', 'chiuse', 'accostate', 'mezza0', 'mezza1', 'no']); s2 = dict(st); tp = (3 if (i % 2 == 0) else 2) if f == 1 else [1, 2, 1][schema]
        if modo == 'aperte' and sl < w * 2 + .3: modo = 'accostate'
        infisso(a, b, w, h, s2, tint, pf, buio=modo == 'chiuse' or not detail and rng.random() < .3); mostra(a, b, w, h, st, tp if detail or f == 1 else 1, not pf)
        if modo != 'no': persiane(a, b, w, h, modo, st['pers'] * rng.uniform(.85, 1.12))
        if pf and not (f == 1 and lungo and i < n - 1 and i > 0): balcone(a - .58, a + w + .58, b - .05, .92 if f == 1 else .72, st, None, side, y0, L, zf, (f, i) in panni)
        if rng.random() < .22: x = a + w + .95 if a + w + 1.4 < L else a - .95; (sl > 3.3) and clima(x, b + (.0 if not pf else .1))
    if lungo and piani > 1:
        q = [v for v in wins if v[0] == 1 and 0 < v[1] < n - 1]; q and balcone(q[0][3] - .7, q[-1][3] + q[-1][5] + .7, q[0][4] - .05, .92, st, None, side, y0, L, zf, (1, 1) in panni)
    # marcapiani, cantonali, cornicione con modiglioni
    for f, y in enumerate(HF[:-1]): e = .5 if f else 1.; B.extrude('trim', [[-.01, y - .20 * e], [.05, y - .19 * e], [.07, y - .13 * e], [.12, y - .10 * e], [.12, y - .04 * e], [.04, y], [-.01, y + .01]], 0, L, 18, st['trim'] if f or tb is not tint else st['pip'] * 1.5)
    if rng.random() < .5:
        for x, s in ((0, 1), (L, -1)):
            for k, y in enumerate(np.arange(F1 + .05, H - .75, .42)): e = .52 if k % 2 else .34; B.box('trim', [min(x, x + s * e), y, -.01], [max(x, x + s * e), y + .39, .035], .012, (1, 1, 1), st['trim'], skip=((2, 0),))
    cn = [[-.01, H - .62], [.05, H - .60], [.08, H - .54], [.08, H - .34], [.14, H - .30], [.42, H - .26], [.46, H - .20], [.50, H - .10], [.52, H - .03], [.52, H], [-.01, H + .02]]; B.extrude('trim', cn, -.04, L + .04, 22, st['trim'])
    for i in range(int(L / .62)): x = .31 + i * .62; B.box('trim', [x - .07, H - .50, .05], [x + .07, H - .285, .38], .01, tint=st['trim'] * .98)
    # terrazzo: parapetto, tetto, fianchi
    dep = 10.; t = .22; par = rng.random() < .55
    if par: B.box('plaster', [0, H + .02, -t], [L, H + .95, 0], .012, (18, 2, 1), tint); B.box('trim', [-.03, H + .95, -t - .03], [L + .03, H + 1.03, .05], .012, (18, 1, 1), st['trim'])
    else: railing(.05, L - .05, H + .02, -t, -.06, st['ringh'], .95, False)
    for x, d_ in ((0, 1), (L, -1)): B.grid('plaster', [x, low, -dep if d_ > 0 else 0], [0, 0, dep * d_], [0, H - low + .02, 0], 24, 30, (TUFO * .8 if rng.random() < .35 else tint * .92), 1.)
    B.grid('roof', [0, H, 0], [L, 0, 0], [0, 0, -dep], 10, 8, (.36, .33, .30))
    for _ in range(rng.integers(1, 4)):                                       # antenne
        c = rng.uniform(.8, L - .8); z = -rng.uniform(1.0, 3.); B.tube('metal', [[c, H, z], [c, H + 2.6, z]], .016, 6, (.35, .35, .36)); [B.tube('metal', [[c - .34 + k * .018, H + 1.9 + k * .09, z - .1], [c + .34 - k * .018, H + 1.9 + k * .09, z - .1]], .005, 4, (.4, .4, .42)) for k in range(7)]
    if rng.random() < .65: parabola(rng.uniform(.8, L - .8), H + 1.25, -.35)
    if rng.random() < .55: c = rng.uniform(1.6, L - 1.6); B.box('plaster', [c - 1.3, H, -5.2], [c + 1.3, H + 2.4, -2.8], .02, (3, 3, 3), tint * .95, 1.); B.box('trim', [c - 1.4, H + 2.4, -5.3], [c + 1.4, H + 2.52, -2.7], .015, tint=WHITE * .9)
    if rng.random() < .45: c = rng.uniform(1.2, L - 1.2); B.lathe('iron', [[.0001, 0], [.50, 0], [.53, .05], [.53, 1.05], [.42, 1.2], [.15, 1.28], [.0001, 1.29]], (c, H + .1, -1.7), 22, srgb(['#5f7f8f', '#8a8a84', '#3f5a48'][rng.integers(0, 3)]))
    for _ in range(rng.integers(0, 4)): pot(rng.uniform(.5, L - .5), H + (.98 if par else .02), -.12 if par else -.5, .16, rng.integers(0, 5))
    # pluviali, tubi del gas, cavi e scatole in facciata
    for dx in ((.14, L - .14) if L > 11.6 else (.14 if rng.random() < .5 else L - .14,)):
        g = float(ground([dx])[0]); pc = [srgb('#8c6a4a'), tint * .85, srgb('#6d6b66')][rng.integers(0, 3)]; B.tube('metal', [[dx, H - .62, .10], [dx, H - .9, .09], [dx, F1 + .1, .15], [dx, F1 - .3, .09], [dx, g + 1.9, .09]], .045, 10, pc); B.tube('metal', [[dx, g + 1.95, .09], [dx, g + .02, .09]], .055, 10, (.12, .12, .12)); [B.box('metal', [dx - .06, y, 0], [dx + .06, y + .035, .15], .004, tint=pc) for y in np.arange(g + 1.2, H - 1, 1.7)]
    if detail:
        for y in (F1 - .32, F1 - .40, *([HF[1] - .28] if piani > 2 else [])): x = np.linspace(-.02, L + .02, 15); B.tube('cable', np.stack([x, y - .02 * np.abs(np.sin(x * 2.1 + y)), 0 * x + .055], 1), .009, 5, (.05, .05, .05))
        x = sl * rng.integers(1, n) + rng.choice([-.24, .24]) if n > 1 else .5; B.tube('metal', [[x, float(ground([x])[0]) + 1.6, .05], [x, F1 - .75, .05]], .013, 6, srgb('#c9b13f') * .8); B.box('metal', [x - .17, float(ground([x])[0]) + 1.2, 0], [x + .17, float(ground([x])[0]) + 1.62, .12], .01, tint=srgb('#b9b7ae'))
        fr = [sl * i for i in range(1, n)]
        if fr and rng.random() < .6: lanterna(fr[rng.integers(0, len(fr))], F1 - .75 + float(ground([L / 2])[0]) * .3)
        if fr and rng.random() < .35: x = fr[rng.integers(0, len(fr))]; edicola(x, float(ground([x])[0]) + 1.75, st)
    INFO['houses'].append(dict(side=side, y0=y0, L=L, zf=zf, H=H, F1=F1, floors=piani)); rng = keep

# ---------- pino domestico: fusto alto, ombrello piatto
def pino(o, h, R, seed):
    r = np.random.default_rng(seed); t = np.linspace(0, 1, 12); k = r.uniform(-.7, .7, 2); path = np.stack([o[0] + k[0] * np.sin(t * 2.2) * .9, o[1] + t * h * .80, o[2] + k[1] * np.sin(t * 1.8) * .7], 1); c = srgb('#6e4f3c'); B.tube('wood', path, .21 - .08 * t, 12, c); top = path[-1]; C = []
    for i in range(13):
        a = i * 2.39996 + r.random() * .5; q = np.sqrt((i + .6) / 13) * R * .80; e = np.array([top[0] + q * np.cos(a), o[1] + h * (.96 - .10 * (q / R) ** 2) - .25, top[2] + q * np.sin(a)]); s = path[8 + i % 4]; B.tube('wood', [s, s * .45 + e * .55 + [0, -.25, 0], e], [.075, .045, .018], 6, c); C.append(e)
    # chioma a ombrello: ciuffi di aghi corti e fitti che riempiono tutto il volume dei palchi
    C = np.array(C)
    nt = 3400; m = 8; n = nt * m; j = r.integers(0, 13, nt); d = r.normal(size=(nt, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); d[:, 1] = np.where(d[:, 1] < 0, d[:, 1] * .30, d[:, 1] * .62); rr = R * .42 * r.uniform(.12, 1., nt)[:, None] ** .55 * (1 + .16 * np.sin(d[:, :1] * 7 + j[:, None])); ce = np.repeat(C[j] + d * rr + [0, .15, 0], m, 0); d = np.repeat(d / np.linalg.norm(d, axis=1, keepdims=True), m, 0)
    e = d * .75 + [0, .45, 0] + r.normal(0, .62, (n, 3)); e /= np.linalg.norm(e, axis=1, keepdims=True); f = np.cross(e, r.normal(size=(n, 3))); f /= np.linalg.norm(f, axis=1, keepdims=True); nn = np.cross(e, f); nn *= np.sign((nn * d).sum(1, keepdims=True) + 1e-9); s = .098 * r.uniform(.7, 1.25, n)[:, None]; w = s * .21
    col = srgb('#304a28') * np.repeat(r.uniform(.55, 1.15, (nt, 1)), m, 0) * r.uniform(.8, 1.15, (n, 1)) * (.50 + .50 * np.clip(d[:, 1:2] * 1.4 + .5, 0, 1)); C = ce + e * s
    P = np.stack([C - e * s, C - f * w, C + e * s, C + f * w], 1).reshape(-1, 3); k = np.arange(n)[:, None] * 4; B.add('leaf', P, np.repeat(nn * .25 + d * [1, 1.3, 1], 4, 0), np.tile([[0, .5], [.5, 0], [1, .5], [.5, 1]], (n, 1)), np.concatenate([k + [0, 1, 2], k + [0, 2, 3]]), np.repeat(col, 4, 0), np.repeat(r.random(n), 4))
def giardino(side, y0, L, seed, pini):
    """Giardino dietro un muro di tufo con cancello, pini e bouganville: lascia passare il sole sulla strada."""
    global rng; keep = rng; rng = np.random.default_rng(seed); B.lod = int(y0 > 128); zf = float(zr(y0)) + .14; frame_for(side, y0, L, zf); gy = (lambda a: y0 + a) if side < 0 else (lambda a: y0 + L - a); g = lambda a: zr(gy(np.asarray(a, float))) + .14 - zf; ga, gw = L * .5 - .8, 1.6; hm = 2.15
    for u0, u1 in ((0, ga), (ga + gw, L)):                                   # muro a gradoni: ogni tratto ha la sua quota
        k = max(1, int(round((u1 - u0) / 2.2)))
        for i in range(k):
            p, q = u0 + (u1 - u0) * i / k, u0 + (u1 - u0) * (i + 1) / k; m = g([p, q]); top = float(m.max()) + hm; B.box('plaster', [p, float(m.min()) - .4, -.34], [q, top, 0], .012, (max(2, int((q - p) / .4)), 6, 1), TUFO * rng.uniform(.88, 1.02), 2.); B.box('concrete', [p - .03, top, -.40], [q + .03, top + .09, .06], .014, (4, 1, 1), PIP * 1.5, 1.)
    gz = float(g([ga + gw / 2])[0]); col = np.array([.025, .035, .03])
    for x in (ga - .20, ga + gw + .20): B.box('concrete', [x - .22, gz - .5, -.38], [x + .22, gz + 2.55, .06], .018, (1, 6, 1), PIP * 1.25, 1.); B.box('concrete', [x - .28, gz + 2.55, -.44], [x + .28, gz + 2.68, .12], .02, tint=PIP * 1.4, aux=1.); B.lathe('terracotta', [[.0001, 0], [.10, 0], [.07, .05], [.17, .20], [.16, .32], [.0001, .42]], (x, gz + 2.68, -.16), 18, srgb('#b5633f'))
    n = 14
    for i in range(n + 1): x = ga + .03 + (gw - .06) * i / n; B.tube('iron', [[x, gz + .06, -.16], [x, gz + 2.05 + .25 * np.sin(np.pi * i / n), -.16]], .010, 6, col); B.lathe('iron', [[.018, 0], [.0001, .09]], (x, gz + 2.05 + .25 * np.sin(np.pi * i / n), -.16), 6, col)
    for y in (.14, 1.05, 1.95): B.tube('iron', [[ga, gz + y, -.16], [ga + gw, gz + y, -.16]], .015, 6, col)
    B.grid('soil', [0, gz + .02, -.34], [L, 0, 0], [0, 0, -9.7], 6, 6, (.13, .11, .07))
    for x, z, h, R in pini: pino([L * x, gz - .1, z], h, R, seed + int(x * 100))
    for x in (L * .16, L * .84): bush([x, gz + hm + .15, -.25], .85, 1900, .05, srgb('#4f7a3a'), srgb('#c8307c'), 1000, .7); bush([x + .7, gz + hm - .15, .02], .55, 900, .05, srgb('#4f7a3a'), srgb('#c8307c'), 480, .8)
    for x in (.3, .62): bush([L * x, gz + 1.9, -2.2], 1.25, 2600, .075, srgb('#3f6a2c'), srgb('#e8b53a'), 130, .9)      # limoni
    rng = keep
def vicolo(side, y0, L, seed):
    """Vicolo a gradoni fra due palazzi: sale a sinistra, scende a destra."""
    global rng; keep = rng; rng = np.random.default_rng(seed); B.lod = 0; zf = float(zr(y0 + L / 2)) + .14; frame_for(side, y0, L, zf); s = 1 if side < 0 else -1; n = 26; r = .155
    for i in range(n): y = (r * (i + 1) if s > 0 else -r * i); B.box('concrete', [0, y - .9, -.38 * (i + 1)], [L, y + (0 if s > 0 else .0), -.38 * i + .02], .014, (6, 1, 1), PIP * rng.uniform(1.15, 1.45), 0.)
    x = L - .35; B.tube('iron', [[x, (r if s > 0 else 0) + .9, -.1], [x, r * n * s + .9, -.38 * n]], .02, 8, (.03, .03, .03)); [B.tube('iron', [[x, r * i * s, -.38 * i], [x, r * i * s + .9, -.38 * i]], .014, 6, (.03, .03, .03)) for i in range(0, n + 1, 4)]
    if s > 0:
        y = r * n; st = dict(telaio=WHITE, tenda=(.7, .66, .6), trim=WHITE, pietra=PIP * 1.5); t = srgb(COL['ocra'][0]) * .95; c = -.38 * n - .1; F = sub([0, y, c], (1, 0), (0, 1)); hs = [(L / 2 - .55, L / 2 + .55, .1, 2.5), (L / 2 - .5, L / 2 + .5, 4.4, 6.)]; B.wall('plaster', -1, L + 1, -.4, 9.5, 0, hs, .5, t, 1.); infisso(L / 2 - .55, .1, 1.1, 2.4, st, t, True); infisso(L / 2 - .5, 4.4, 1., 1.6, st, t, False); persiane(L / 2 - .5, 4.4, 1., 1.6, 'aperte', srgb('#2f4a3a')); lanterna(L / 2 + 1.1, 3.4); B.frame(*F)
    for k in range(3): z = -2.2 - 2.6 * k; q = np.array([[0, 5.2 + s * r * 6 * k + .4, z], [L, 5.4 + s * r * 6 * k + .4, z]]); INFO.setdefault('vicoli', []).append(((q @ B.R) + B.o).tolist())
    rng = keep

# ---------- lotti: a destra (verso il sole) case piu' basse e giardini, cosi' la luce arriva sulla strada
def P(c, i): return srgb(COL[c][i % 2])
SIN = [('rosso', 12.5, 3), ('crema', 11, 4), ('ocra', 12.5, 3), ('salmone', 11, 3), ('giallo', 12.5, 3), ('v', 3.6, 0), ('rosso', 11.5, 4), ('crema', 11.5, 3), ('g', 11, 0), ('ocra', 12.5, 3), ('salmone', 11, 4), ('v', 3.6, 0), ('giallo', 13, 3), ('rosso', 11.5, 3), ('crema', 12, 3), ('celeste', 12, 3), ('ocra', 12, 4), ('rosso', 12, 3), ('g', 9, 0), ('crema', 12, 3), ('giallo', 12, 3), ('salmone', 12, 3), ('rosso', 12, 3), ('ocra', 12, 3)]
DES = [('giallo', 12, 3), ('salmone', 11, 2), ('rosso', 11.5, 3), ('g', 10, 0), ('crema', 12, 2), ('ocra', 11.5, 3), ('v', 3.6, 0), ('rosa', 12, 2), ('rosso', 11, 3), ('g', 10.5, 0), ('giallo', 12, 3), ('salmone', 11.5, 2), ('crema', 12, 3), ('v', 3.6, 0), ('rosso', 12, 2), ('ocra', 12, 3), ('g', 9, 0), ('rosa', 12, 2), ('giallo', 12, 3), ('crema', 12, 2), ('rosso', 12, 3), ('salmone', 12, 2), ('ocra', 12, 3)]
PINI = {(-1, 8): [(.30, -2.8, 15.5, 4.6), (.80, -5.4, 13.0, 3.8)], (1, 3): [(.42, -4.2, 14.0, 4.2)], (1, 9): [(.25, -3.4, 15.0, 4.6), (.78, -6.0, 13.0, 3.8)], (-1, 18): [(.5, -3., 14., 4.4)], (1, 16): [(.5, -3., 13.5, 4.4)]}
PANNI = {(-1, 2): [(1, 1), (2, 2)], (-1, 4): [(1, 2)], (-1, 6): [(2, 1), (1, 0)], (-1, 9): [(1, 1), (2, 2)], (-1, 12): [(1, 2)], (1, 4): [(1, 1)], (1, 5): [(2, 1)], (1, 8): [(1, 1)], (1, 10): [(1, 1), (2, 1)]}; SED = {(-1, 4): 29.0, (-1, 7): 53.0}
for side, lots in ((-1, SIN), (1, DES)):
    y = Y0
    for i, (c, L, fl) in enumerate(lots):
        if y > Y1: break
        s = 100 + i * 13 + (side > 0) * 501
        if c == 'g': giardino(side, y, L, s, PINI.get((side, i), []))
        elif c == 'v': vicolo(side, y, L, s)
        else: palazzo(side, y, L, fl, P(c, i + (side > 0)), s, SED.get((side, i)), PANNI.get((side, i), ()), y < 150)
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
CONC = srgb('#8d8880')
for sg in (-1, 1):
    xs = sg * np.linspace(HALF + .15, HALF + WALK + .02, 7); xs = xs if sg > 0 else xs[::-1]; strip('concrete', xs, np.interp(np.abs(xs), [HALF, HALF + WALK], [.128, .15]), ys, CONC)
    # cordolo in conci di granito smussati
    y = Y0; k = 0; B.lod = 0
    while y < 260:
        B.lod = int(y > 140)
        l = rng.uniform(.75, 1.05); g = .012; sl = float(slope(y + l / 2)); dz = rng.normal(0, .004); xi = sg * HALF; xo = sg * (HALF + .16)
        R = np.array([[0, np.cos(np.arctan(sl)), -np.sin(np.arctan(sl))], [0, np.sin(np.arctan(sl)), np.cos(np.arctan(sl))], [1, 0, 0]]); B.frame([0, y, zr(y)], R)
        B.box('concrete', [g / 2, -.12, min(xi, xo)], [l - g / 2, .13 + dz, max(xi, xo)], .016, (2, 1, 1), srgb('#77746e') * rng.uniform(.82, 1.14), aux=1.0); y += l

# ---------- cavi: lampioni sospesi in mezzo alla strada, fili fra i palazzi, stese di panni
def cable(p, q, sag, r=.0115, n=26, col=(.02, .02, .02)):
    t = np.linspace(0, 1, n + 1)[:, None]; pts = p + (q - p) * t; pts[:, 2] -= sag * 4 * (t * (1 - t))[:, 0]
    B.frame([0, 0, 0], np.eye(3)); B.tube('cable', pts, r, 5, col)

B.lod = 0; HS = INFO['houses']
def muro(side, y, h):
    """Punto della facciata (o del vuoto) alla quota h sopra la strada; None se li' non c'e' un palazzo abbastanza alto."""
    for q in HS:
        if q['side'] == side and q['y0'] + .4 < y < q['y0'] + q['L'] - .4 and q['zf'] + q['H'] > zr(y) + h: return np.array([side * XF, y, float(zr(y)) + h])
def tesa(y, h, sag, r=.008, sk=0.): a, b = muro(-1, y, h), muro(1, y + sk, h); return a is not None and b is not None and (cable(a, b, sag, r), a, b)[1:]
for y in (12.5, 39.5, 66.5, 89., 108., 133., 158., 186., 214.):                # lampade stradali sospese
    for dy in (0, 1.5, -1.5, 3, -3):
        q = tesa(y + dy, 6.9, .32, .007)
        if q: break
    if not q: continue
    o = (q[0] + q[1]) / 2 - [0, 0, .32]; B.frame(o, [[1, 0, 0], [0, 0, 1], [0, 1, 0]]); B.tube('iron', [[0, 0, 0], [0, -.16, 0]], .012, 6, (.05, .05, .05)); B.lathe('iron', [[.03, -.14], [.05, -.17], [.09, -.20], [.27, -.27], [.28, -.29], [.25, -.285], [.07, -.22]], (0, 0, 0), 24, srgb('#5a625e')); B.lathe('curtain', [[.0001, -.36], [.07, -.35], [.10, -.29], [.08, -.24]], (0, 0, 0), 14, (.85, .82, .72)); INFO['traverse'].append(dict(y=float(q[0][1]), tipo='lampada'))
    cable(q[0] + [0, 0, .35], o + [0, 0, .02], .12, .006)
for y, h, s, sk in ((4, 7.4, .5, 3), (23, 7.8, .45, -4), (25, 7.7, .5, 2), (31, 8.1, .4, 5), (50, 7.6, .55, 3), (56, 7.9, .4, -3), (75, 8.0, .5, 4), (81, 8.2, .45, -2), (94, 7.7, .5, 3), (101, 7.9, .5, -4), (112, 8.0, .5, 3), (126, 8.1, .5, 4), (142, 8, .5, -4), (150, 8, .5, 3), (170, 8, .5, 4), (196, 8, .5, -3)): tesa(y, h, s, .0085, sk)
for side in (-1, 1):                                                          # fasci di cavi che saltano da un palazzo all'altro
    q = sorted([h for h in HS if h['side'] == side], key=lambda h: h['y0'])
    for a, b in zip(q[:-1], q[1:]):
        if b['y0'] - a['y0'] - a['L'] > .5: [cable(np.array([side * (XF - .06), a['y0'] + a['L'], a['zf'] + a['F1'] - .32 - .08 * k]), np.array([side * (XF - .06), b['y0'], b['zf'] + b['F1'] - .32 - .08 * k]), .25 + .1 * k, .009) for k in range(2)]
STESE = [(8.0, 7.0), (35.0, 7.3), (72.5, 7.2), (97.0, 7.4)]                    # fili di panni da un lato all'altro
for y, h in STESE:
    for dy in (0, 1, -1, 2, -2, 3, -3, 4, -4):
        a, b = muro(-1, y + dy, h), muro(1, y + dy, h)
        if a is not None and b is not None: cable(a, b, .42, .005); INFO['traverse'].append(dict(y=float(y + dy), z=[float(a[2]), float(b[2])], tipo='panni')); break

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
    if m in ('plaster', 'woodpaint'): v = np.abs(d[1][:, 2]) < .5; d[2][v, 1] = d[0][v, 2] - zr(d[0][v, 1]) - .14      # v = altezza sul marciapiede: serve a umidita', scrostature e sporco
    for k, v in zip('PNUTCA', (d[0], d[1], d[2], T, t, a)): out[f'{m}_{k}'] = v.astype(np.int32 if k == 'T' else np.float32)
    print(f'{m:11s} v {len(d[0]):8d}  t {len(T):8d}'); tot[0] += len(d[0]); tot[1] += len(T)
print('totale', tot); np.savez(sys.argv[1], **out)
np.save(os.path.join(os.path.dirname(sys.argv[1]), 'luci.npy'), np.array(LUCI))
import json; json.dump(INFO, open(sys.argv[1].replace('.npz', '.json'), 'w'), default=lambda o: o.tolist() if hasattr(o, 'tolist') else float(o))
json.dump({'y': _ys[::10].tolist(), 'z': _z[::10].tolist()}, open(sys.argv[1].replace('street.npz', 'profile.json'), 'w'))
