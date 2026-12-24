# TENDALUCCIOLA: il posto visto dall'alto, composto con erba e fogliame presi dalla foto del giorno
import cv2, sys, numpy as np
from PIL import Image
D, O = sys.argv[1], sys.argv[2]; W, H = 2000, 1500; rng = np.random.default_rng(11)
g = cv2.resize(cv2.imread(f'{D}/giorno/g.jpg'), (4800, 2700), interpolation=cv2.INTER_AREA).astype('float32')
def rumore(w, h, c): return cv2.resize(rng.random((max(2, h//c), max(2, w//c))).astype('float32'), (w, h), interpolation=cv2.INTER_CUBIC)
def pezzi(src, w, h, t, n, z=1.):  # texture senza ripetizioni, da ritagli sfumati
    a = np.zeros((h, w, 3), 'float32') + src.mean((0, 1)); yy, xx = np.mgrid[-1:1:t*1j, -1:1:t*1j]; m = np.clip((1 - np.hypot(xx, yy)) * 2.2, 0, 1)[..., None].astype('float32')
    for _ in range(n):
        s = int(t / z); y = rng.integers(0, src.shape[0]-s); x = rng.integers(0, src.shape[1]-s); p = cv2.resize(src[y:y+s, x:x+s], (t, t), interpolation=cv2.INTER_AREA); p = np.rot90(p, rng.integers(4)); p = p * (1 - .55) + (p - p.mean((0, 1)) + src.mean((0, 1))) * .55
        Y = rng.integers(-t//2, h-t//2); X = rng.integers(-t//2, w-t//2); y0, x0, y1, x1 = max(0, Y), max(0, X), min(h, Y+t), min(w, X+t); mm = m[y0-Y:y1-Y, x0-X:x1-X]; a[y0:y1, x0:x1] = a[y0:y1, x0:x1] * (1-mm) + p[y0-Y:y1-Y, x0-X:x1-X] * mm
    return a
prato = pezzi(g[2360:2690, 200:4700], W, H, 150, 1500, .62); prato = prato * .72 + np.array([70, 178, 150]) * .28
n = rumore(W, H, 260); n2 = rumore(W, H, 90); prato *= (.84 + .26 * n + .12 * n2)[..., None]
foglie = pezzi(np.concatenate([g[0:900, 0:1300], g[0:900, 3700:4790]], 1), W, H, 120, 2200, .6)
A = prato.copy(); yy, xx = np.mgrid[0:H, 0:W].astype('float32')
def ombra(m, dx, dy, s, f): 
    global A
    o = cv2.GaussianBlur(np.roll(m, (dy, dx), (0, 1)), (0, 0), s); A *= (1 - o * f)[..., None]
def curva(p, n=400):
    p = np.array(p, float); from_ = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; from scipy.interpolate import PchipInterpolator as I; t = np.linspace(0, from_[-1], n); return np.c_[I(from_, p[:, 0])(t), I(from_, p[:, 1])(t)]
# ruscello
r = curva([(1990, 260), (1800, 330), (1690, 470), (1720, 640), (1650, 800), (1700, 980), (1840, 1100), (2010, 1160)]); m = np.zeros((H, W), 'uint8')
for i, (x, y) in enumerate(r): cv2.circle(m, (int(x), int(y)), int(26 + 9*np.sin(i/23) + (26 if 180 < i < 235 else 0)*np.sin((i-180)/55*np.pi)), 255, -1, cv2.LINE_AA)
m = cv2.GaussianBlur(m, (0, 0), 3).astype('float32') / 255; riva = np.clip(cv2.GaussianBlur(m, (0, 0), 14) * 2.2, 0, 1) * (1 - m); A = A * (1 - riva * .5)[..., None] + np.array([120, 160, 172]) * (riva * .5)[..., None]
acq = np.dstack([118 + 60*rumore(W, H, 30), 128 + 50*rumore(W, H, 26), 66 + 40*rumore(W, H, 34)]); sc = (rumore(W, H, 9) > .82) * rumore(W, H, 60); acq = acq + (sc * 120)[..., None]; A = A * (1 - m[..., None]) + acq * m[..., None]
# strada e parcheggio
ghiaia = 176 + 40 * rng.random((H, W)).astype('float32') + 26 * rumore(W, H, 14); gh = np.dstack([ghiaia * .8, ghiaia * .9, ghiaia * .97]); m = np.zeros((H, W), 'uint8')
cv2.polylines(m, [curva([(-20, 1330), (180, 1310), (330, 1270)]).astype('int32')], False, 255, 64, cv2.LINE_AA); cv2.fillPoly(m, [np.array([(270, 1150), (520, 1130), (545, 1330), (300, 1360)])], 255, cv2.LINE_AA); m = (cv2.GaussianBlur(m, (0, 0), 7).astype('float32') / 255 + (rumore(W, H, 12) - .5) * .5); m = np.clip((m - .35) * 4, 0, 1); A = A * (1 - m[..., None]) + gh * m[..., None]
# sentiero di lastre
via = [(470, 1180), (560, 1090), (640, 960), (760, 880), (900, 850), (1010, 780), (1050, 700)]
c = curva(via); pas = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]; L = pas[-1]
def lastre(c, passo=30, l=24, h=17):
    global A
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]; m = np.zeros((H, W), 'uint8')
    for q in np.arange(10, s[-1], passo):
        i = np.searchsorted(s, q); i = min(i, len(c)-2); a = np.arctan2(*(c[i+1]-c[i])[::-1]); p = cv2.boxPoints(((c[i][0] + rng.normal(0, 1.5), c[i][1] + rng.normal(0, 1.5)), (l + rng.normal(0, 2), h*1.7 + rng.normal(0, 2)), np.degrees(a) + rng.normal(0, 5))); cv2.fillPoly(m, [p.astype('int32')], 255, cv2.LINE_AA)
    m = cv2.GaussianBlur(m, (0, 0), 1).astype('float32') / 255; ombra(m, 3, 4, 3, .5); A = A * (1 - m[..., None]) + (np.dstack([ghiaia * .86, ghiaia * .93, ghiaia * .96])) * m[..., None]
lastre(c)
terra = np.zeros((H, W), 'uint8')
for q in ([(1050, 700), (1130, 610), (1150, 470), (1040, 330), (860, 260), (640, 270), (500, 380), (520, 520), (640, 610), (760, 700), (800, 850)], [(1050, 700), (1240, 730), (1420, 740), (1590, 760)], [(1010, 780), (1060, 900), (1090, 1010)]): cv2.polylines(terra, [curva(q).astype('int32')], False, 255, 15, cv2.LINE_AA)
t = np.clip(cv2.GaussianBlur(terra, (0, 0), 4).astype('float32') / 255 * (1 + (rumore(W, H, 16) - .5) * .9), 0, 1) * .72; A = A * (1 - t[..., None]) + np.array([112, 158, 178]) * t[..., None]
# tende con pedana
def tenda(x, y, R, a):
    global A
    b = cv2.boxPoints(((x, y), (R*2.75, R*2.55), a)); m = np.zeros((H, W), 'uint8'); cv2.fillPoly(m, [b.astype('int32')], 255, cv2.LINE_AA); m = m.astype('float32')/255; ombra(m, 6, 8, 7, .55)
    k = np.radians(a); u = (xx - x)*np.cos(k) + (yy - y)*np.sin(k); assi = 62 + 16*((u % 7) > 1.2) + 14*rumore(W, H, 20); A = A*(1-m[..., None]) + np.dstack([assi*.75, assi*.95, assi*1.35])*m[..., None]
    n = 12; v = np.linspace(0, 2*np.pi, n, endpoint=False) + k; P = np.c_[x + R*np.cos(v), y + R*np.sin(v)]; m = np.zeros((H, W), 'uint8'); cv2.fillPoly(m, [P.astype('int32')], 255, cv2.LINE_AA); m = m.astype('float32')/255; ombra(m, 9, 12, 8, .6)
    an = (np.arctan2(yy - y, xx - x) - k) % (2*np.pi); f = np.floor(an/(2*np.pi/n)); mid = (f + .5)*2*np.pi/n + k; l = .80 + .2*np.cos(mid - np.radians(225)); cuc = np.abs((an/(2*np.pi/n)) % 1 - .5) > .47; d = np.hypot(xx-x, yy-y)/R; col = 238*l*(1 - .10*cuc)*(1 - .08*d); A = A*(1-m[..., None]) + np.clip(np.dstack([col*.93, col*.985, col*1.01]), 0, 250)*m[..., None]
for q in [(1090, 640, 52, 20), (900, 520, 42, -12), (1290, 560, 42, 35), (700, 790, 42, 8), (1240, 880, 60, -25), (930, 990, 52, 12)]: tenda(*q)
# casa con cucina e bagni
def tetto(x, y, w, h, a):
    global A
    b = cv2.boxPoints(((x, y), (w, h), a)); m = np.zeros((H, W), 'uint8'); cv2.fillPoly(m, [b.astype('int32')], 255, cv2.LINE_AA); m = m.astype('float32')/255; ombra(m, 14, 18, 10, .6); k = np.radians(a); u = (xx-x)*np.cos(k) + (yy-y)*np.sin(k); v = -(xx-x)*np.sin(k) + (yy-y)*np.cos(k)
    lu = np.where(v < 0, 1.08, .78) * (.86 + .16*np.sin(u*1.15)) * (.93 + .1*((v % 11) > 1.6)) * (.9 + .2*rumore(W, H, 10)); A = A*(1-m[..., None]) + np.clip(np.dstack([74*lu, 104*lu, 172*lu]), 0, 255)*m[..., None]
tetto(690, 1060, 210, 116, -14); tetto(806, 1120, 96, 84, -14)
# falò: cerchio di pietre e panche
A = np.ascontiguousarray(A.astype("float32"))
for i in range(14): v = i/14*2*np.pi; cv2.circle(A, (int(1100 + 25*np.cos(v)), int(1040 + 25*np.sin(v))), 7, (float(150+rng.integers(40)),)*3, -1, cv2.LINE_AA)
cv2.circle(A, (1100, 1040), 17, (52, 56, 60), -1, cv2.LINE_AA); 
for i in range(3): v = i*2.1 + .4; b = cv2.boxPoints(((1100 + 72*np.cos(v), 1040 + 72*np.sin(v)), (15, 66), np.degrees(v))); cv2.fillPoly(A, [b.astype('int32')], (84, 116, 150), cv2.LINE_AA)
# alberi: chiome con luce da nord-ovest
chiome = []
def libero(x, y, r):
    if np.hypot((x-1010)/520, (y-790)/390) < 1 or (x < 700 and 1040 < y): return False
    if min(np.hypot(r_[:, 0]-x, r_[:, 1]-y).min() for r_ in [fiume]) < r + 34: return False
    return min(np.hypot(cc[:, 0]-x, cc[:, 1]-y).min() for cc in sent) > r * .62
fiume = np.array(r); sent = [curva([(1050, 700), (1130, 610), (1150, 470), (1040, 330), (860, 260), (640, 270), (500, 380), (520, 520), (640, 610)]), curva([(1240, 730), (1590, 760)])]
for _ in range(5200):
    R = rng.uniform(44, 104); x, y = rng.uniform(-30, W+30), rng.uniform(-30, H+30)
    if libero(x, y, R) and all(np.hypot(x-a, y-b) > (R+c)*.66 for a, b, c in chiome): chiome.append((x, y, R))
for x, y, R in [(330, 1010, 70), (590, 1290, 66), (1330, 1010, 50), (1480, 900, 58), (800, 640, 36), (180, 1180, 80), (640, 1380, 90), (1180, 780, 26)]: chiome.append((x, y, R))
chiome.sort(key=lambda t: t[1]); print(len(chiome))
for x, y, R in chiome:
    e = int(R*1.5); x0, y0, x1, y1 = max(0, int(x)-e), max(0, int(y)-e), min(W, int(x)+e), min(H, int(y)+e); X, Y = xx[y0:y1, x0:x1]-x, yy[y0:y1, x0:x1]-y; v = np.arctan2(Y, X); f = rng.uniform(0, 6, 5); ry, rx = rng.integers(-300, 300, 2); tx = np.roll(foglie, (ry, rx), (0, 1))[y0:y1, x0:x1].astype('float32'); gr = cv2.GaussianBlur(tx.mean(2), (0, 0), 2.2); gr = (gr - gr.mean())/(gr.std()+1); bd = R*(1 + .08*np.sin(3*v+f[0]) + .06*np.sin(5*v+f[1]) + .04*np.sin(8*v+f[2])); d = np.hypot(X, Y)/bd - .09*gr; m = np.clip((1-d)*R/5, 0, 1)
    o = np.zeros_like(m); q = int(R*.24); o[q:, q:] = m[:-q, :-q]; o = cv2.GaussianBlur(o, (0, 0), R*.09); sub = A[y0:y1, x0:x1]; sub *= (1 - .58*o*(1-m))[..., None]
    lu = np.clip(1.02 - (X + Y)/R*.34 - d**3*.38, .25, 1.5); t = rng.uniform(.86, 1.12); tinta = np.array([.92, 1.08*t, .98*t]); A[y0:y1, x0:x1] = sub*(1-m[..., None]) + (tx*1.12 + 20)*lu[..., None]*tinta*m[..., None]
A = np.clip(A * 1.06, 0, 255).astype('uint8'); Image.fromarray(A[..., ::-1]).save(f'{O}/mappa.webp', quality=48, method=6); cv2.imwrite(f'{D}/lav/mappa.jpg', A)
