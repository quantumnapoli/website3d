# TENDALUCCIOLA: il campo dall'alto. Fondo: foto aerea vera (prato, bosco, stagno). Aggiunti solo tende, casa, falò, sentieri e ghiaia.
import cv2, sys, numpy as np
from PIL import Image
from scipy.interpolate import PchipInterpolator as I
D, O = sys.argv[1], sys.argv[2]; K = 1.5; W, H = 3000, 2250; rng = np.random.default_rng(11)
A = cv2.resize(cv2.imread(f'{D}/aerea/a.jpg')[:3639, :4852], (W, H), interpolation=cv2.INTER_AREA).astype('float32')
hsv = cv2.cvtColor(np.clip(255*(A/255)**.84, 0, 255).astype('uint8'), cv2.COLOR_BGR2HSV).astype('float32'); hsv[..., 1] *= 1.06; hsv[..., 2] *= 1.05; A = cv2.cvtColor(np.clip(hsv, 0, 255).astype('uint8'), cv2.COLOR_HSV2BGR).astype('float32')
yy, xx = np.mgrid[0:H, 0:W].astype('float32')
def rumore(c, w=W, h=H): return cv2.resize(rng.random((max(2, h//c), max(2, w//c))).astype('float32'), (w, h), interpolation=cv2.INTER_CUBIC)
fine = cv2.GaussianBlur(rng.random((H, W)).astype('float32'), (0, 0), .9); fine = (fine - .5) / fine.std()
def maschera(fn, s=.7): m = np.zeros((H, W), 'uint8'); fn(m); return cv2.GaussianBlur(m, (0, 0), s).astype('float32')/255
def ombra(m, dx, dy, s, f):
    global A
    A *= (1 - cv2.GaussianBlur(np.roll(m, (dy, dx), (0, 1)), (0, 0), s) * f)[..., None]
def posa(m, c):
    global A
    A = A*(1-m[..., None]) + c*m[..., None]
def curva(p, n=500): p = np.array(p, float)*K; s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; t = np.linspace(0, s[-1], n); return np.c_[I(s, p[:, 0])(t), I(s, p[:, 1])(t)]
# sentieri: erba consumata, con bordi irregolari
nb = rumore(9)*.6 + rumore(28)*.6
for q, l, f in [([(110, 585), (190, 520), (265, 455), (400, 425), (520, 400), (610, 405)], 15, .5), ([(610, 405), (720, 385), (830, 345), (930, 360), (1040, 374)], 12, .36), ([(610, 405), (560, 510), (505, 640), (470, 745), (452, 812)], 12, .4), ([(610, 405), (570, 345), (540, 290)], 10, .36), ([(400, 425), (380, 330), (350, 250)], 9, .3), ([(520, 400), (470, 300), (505, 160)], 9, .26), ([(720, 385), (700, 290), (690, 215)], 9, .3)]:
    m = maschera(lambda a: cv2.polylines(a, [curva(q).astype('int32')], False, 255, l, cv2.LINE_AA), 5); m = np.clip(m*(.55 + nb*.9), 0, 1)*f; posa(m, np.array([128, 172, 190]) + fine[..., None]*9)
# ghiaia del parcheggio, accanto alla strada vera
m = maschera(lambda a: cv2.fillPoly(a, [(np.array([(-10, 548), (60, 520), (150, 535), (205, 590), (190, 640), (120, 636), (50, 600), (-10, 578)])*K).astype('int32')], 255, cv2.LINE_AA), 9); m = np.clip((m + (nb - .6)*.55 - .3)*3, 0, 1)*.9
posa(m, np.array([142, 166, 176])*(.9 + .16*rumore(40))[..., None] + fine[..., None]*13)
def tenda(x, y, R, a):
    x, y, R = x*K, y*K, R*K; k = np.radians(a); u = (xx-x)*np.cos(k) + (yy-y)*np.sin(k); v = -(xx-x)*np.sin(k) + (yy-y)*np.cos(k)
    m = maschera(lambda q: cv2.fillPoly(q, [cv2.boxPoints(((x, y + R*.12), (R*2.7, R*2.5), a)).astype('int32')], 255, cv2.LINE_AA)); ombra(m, 6, 8, 7, .55); i = np.floor(u/6.5); fuga = (u % 6.5) < 1.1
    l = (.82 + .22*np.abs(np.sin(i*12.9898)))*(1 - .32*fuga) + fine*.018; posa(m, np.dstack([l*98, l*124, l*150]))
    n = 16; t = np.linspace(0, 2*np.pi, n, endpoint=False) + k
    for w in t[::2]: cv2.line(A, (int(x+R*.98*np.cos(w)), int(y+R*.98*np.sin(w))), (int(x+R*1.2*np.cos(w)), int(y+R*1.2*np.sin(w))), (205, 215, 220), 1, cv2.LINE_AA)
    P = np.c_[x + R*np.cos(t), y + R*np.sin(t)]; m = maschera(lambda q: cv2.fillPoly(q, [P.astype('int32')], 255, cv2.LINE_AA)); ombra(m, 8, 11, 8, .55)
    an = (np.arctan2(yy-y, xx-x) - k) % (2*np.pi); g = an/(2*np.pi/n); f = np.floor(g); mid = (f+.5)*2*np.pi/n + k; d = np.hypot(xx-x, yy-y)/R; bordo = np.abs(g % 1 - .5)*2
    l = .92 + .13*np.cos(mid - np.radians(235)) - .05*np.sin((g % 1)*np.pi)*d - .09*(bordo > .955) - .13*np.clip((d - .86)*7, 0, 1) - .10*np.exp(-(d/.07)**2) + fine*.004
    posa(m, np.clip(np.dstack([l*222, l*238, l*246]), 0, 246)); 
    for s in (-1, 1):  # due poltrone di legno sulla pedana
        c = (x + s*R*.85*np.cos(k) - R*1.17*np.sin(k), y + s*R*.85*np.sin(k) + R*1.17*np.cos(k)); m = maschera(lambda q: cv2.fillPoly(q, [cv2.boxPoints((c, (11*K, 10*K), a + s*14)).astype('int32')], 255, cv2.LINE_AA)); ombra(m, 3, 4, 3, .5); posa(m, np.array([92, 136, 184]) + fine[..., None]*7)
A = np.ascontiguousarray(A)
for q in [(620, 335, 34, 8), (505, 130, 28, -14), (770, 268, 28, 28), (690, 180, 28, 12), (335, 215, 34, -20), (425, 350, 28, 16)]: tenda(*q); A = np.ascontiguousarray(A.astype('float32'))
def tetto(x, y, w, h, a):
    x, y, w, h = x*K, y*K, w*K, h*K; k = np.radians(a); u = (xx-x)*np.cos(k) + (yy-y)*np.sin(k); v = -(xx-x)*np.sin(k) + (yy-y)*np.cos(k)
    m = maschera(lambda q: cv2.fillPoly(q, [cv2.boxPoints(((x, y), (w, h), a)).astype('int32')], 255, cv2.LINE_AA)); ombra(m, 13, 17, 10, .6)
    coppo = np.sin(u*2*np.pi/6.2); fila = (np.abs(v) % 8.5)/8.5; cas = cv2.resize(rng.random((H//8, W//6)).astype('float32'), (W, H), interpolation=cv2.INTER_NEAREST)
    l = np.where(v < 0, 1.03, .80)*(.90 + .10*coppo)*(.86 + .17*fila)*(.84 + .30*cas)*(.86 + .26*rumore(34)) + fine*.03; l = np.where(np.abs(v) < 2.6, 1.05 + .08*coppo, l); posa(m, np.clip(np.dstack([l*96, l*120, l*160]), 0, 235))
tetto(258, 405, 118, 62, -24); tetto(325, 415, 52, 46, -24)
A = np.ascontiguousarray(A.astype('float32'))
# falò
fx, fy = 540*K, 262*K; m = maschera(lambda q: cv2.circle(q, (int(fx), int(fy)), 62, 255, -1, cv2.LINE_AA), 12); posa(np.clip(m*(.5 + nb*.7), 0, 1)*.6, np.array([120, 156, 172]) + fine[..., None]*10); A = np.ascontiguousarray(A.astype('float32'))
for i in range(13):
    v = i/13*2*np.pi; c = (int(fx + 21*np.cos(v)), int(fy + 21*np.sin(v))); q = float(150 + rng.integers(60)); cv2.ellipse(A, (c[0]+2, c[1]+3), (7, 6), np.degrees(v), 0, 360, (45, 60, 55), -1, cv2.LINE_AA); cv2.ellipse(A, c, (int(rng.integers(5, 8)), 5), np.degrees(v)+90, 0, 360, (q*.93, q*.98, q), -1, cv2.LINE_AA)
cv2.circle(A, (int(fx), int(fy)), 14, (42, 46, 50), -1, cv2.LINE_AA)
for v in (.5, 2.5, 4.5):
    c = (fx + 52*np.cos(v), fy + 52*np.sin(v)); m = maschera(lambda q: cv2.fillPoly(q, [cv2.boxPoints((c, (11, 50), np.degrees(v))).astype('int32')], 255, cv2.LINE_AA)); ombra(m, 4, 5, 4, .5); posa(m, np.array([78, 108, 140]) + fine[..., None]*10)
A = np.clip(A, 0, 255).astype('uint8'); cv2.imwrite(f'{D}/lav/mappa.jpg', A, [1, 92])
for r in range(2):
    for c in range(2): Image.fromarray(A[r*1125:(r+1)*1125, c*1500:(c+1)*1500, ::-1]).save(f'{O}/mappa-{r}{c}.webp', quality=58, method=6)
