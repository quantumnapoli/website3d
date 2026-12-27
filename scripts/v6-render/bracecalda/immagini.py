# Prepara le immagini di Bracecalda dalle foto Envato. Uso: python3 -I immagini.py <cartella dl> <cartella media>
import sys, cv2, numpy as np
from PIL import Image, ImageFilter
D, M = sys.argv[1], sys.argv[2]; rng = np.random.default_rng(7)
S = 3337 / 500                                             # px per unità della foto (larghezza = 500 u)
def webp(a, n, q=82): Image.fromarray(a).save(f'{M}/{n}.webp', quality=q, method=6)
def rgb(p): return cv2.cvtColor(cv2.imread(p), cv2.COLOR_BGR2RGB)
def ritaglia(img, pol, n, w, stringi=2, q=86):
    pol = np.array(pol, np.int32); x, y, l, a = cv2.boundingRect(pol); g = 8
    x0, y0 = max(0, x - g), max(0, y - g); im = img[y0:y + a + g, x0:x + l + g].copy(); m = np.zeros(im.shape[:2], np.uint8); cv2.fillPoly(m, [pol - [x0, y0]], 255)
    gc = np.where(m > 0, cv2.GC_PR_FGD, cv2.GC_BGD).astype(np.uint8); k = max(5, int(min(l, a) * .09)); gc[cv2.erode(m, np.ones((k, k), np.uint8)) > 0] = cv2.GC_FGD
    cv2.grabCut(cv2.cvtColor(im, cv2.COLOR_RGB2BGR), gc, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK)
    f = np.where((gc == 1) | (gc == 3), 255, 0).astype(np.uint8); f = cv2.morphologyEx(f, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)); f = cv2.erode(f, np.ones((stringi * 2 + 1,) * 2, np.uint8))
    nn, lab, st, _ = cv2.connectedComponentsWithStats(f); f = np.where(lab == 1 + np.argmax(st[1:, 4]), 255, 0).astype(np.uint8) if nn > 1 else f
    f = cv2.GaussianBlur(f, (0, 0), 1.1); o = Image.fromarray(np.dstack([im, f])); h = round(w * o.height / o.width); o.resize((w, h), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2, 60, 2)).save(f'{M}/{n}.webp', quality=q, method=6)

s = rgb(f'{D}/stufa/s.jpg')
# via il marchio del produttore dallo sportello
x0, y0, x1, y1 = [int(v * S) for v in (299, 469, 317, 478)]; m = np.zeros(s.shape[:2], np.uint8); m[y0:y1, x0:x1] = 255
zona = s[y0 - 60:y1 + 60, x0 - 80:x1 + 80].copy(); s[y0 - 60:y1 + 60, x0 - 80:x1 + 80] = cv2.inpaint(zona, m[y0 - 60:y1 + 60, x0 - 80:x1 + 80], 9, cv2.INPAINT_TELEA)
p = s[y0:y1, x0:x1].astype(float) + rng.normal(0, 3, (y1 - y0, x1 - x0, 1)); s[y0:y1, x0:x1] = np.clip(p, 0, 255).astype(np.uint8)
webp(cv2.resize(s, (1500, 2248), interpolation=cv2.INTER_AREA), 'stanza', 80)
a = [int(v * S) for v in (245, 335, 365, 605)]; webp(s[a[1]:a[3], a[0]:a[2]], 'stufa', 84)
a = [int(v * S) for v in (258, 346, 357, 505)]; webp(s[a[1]:a[3], a[0]:a[2]], 'sportello', 86)
b = s[int(2 * S):int(745 * S), int(190 * S):int(430 * S)]; webp(cv2.resize(b, (1000, round(1000 * b.shape[0] / b.shape[1])), interpolation=cv2.INTER_AREA), 'legna', 80)

# ceppi (coordinate lette sul riquadro della catasta, ingrandito 1,3 volte)
c = s[int(470 * S):int(580 * S), int(85 * S):int(242 * S)].copy(); f = 1 / 1.3
filo = np.zeros(c.shape[:2], np.uint8); cv2.polylines(filo, [(np.array([(360, 128), (440, 104), (590, 96), (720, 102), (900, 108), (985, 112), (1010, 122), (1100, 196), (1215, 290)]) * f).astype(np.int32)], False, 255, 9); c = cv2.inpaint(c, filo, 5, cv2.INPAINT_TELEA)
for n, pol in {
  'ceppo1': [(236, 320), (238, 235), (262, 195), (300, 165), (400, 108), (480, 52), (530, 52), (576, 88), (580, 104), (525, 150), (482, 172), (460, 205), (440, 238), (390, 262)],
  'ceppo2': [(718, 235), (735, 180), (775, 150), (835, 105), (900, 90), (942, 105), (946, 140), (922, 168), (905, 188), (860, 228), (810, 266), (740, 318), (722, 280)],
  'ceppo3': [(916, 314), (922, 220), (960, 148), (1035, 82), (1144, 155), (1138, 192), (1088, 262), (1065, 304)]}.items():
    ritaglia(c, (np.array(pol) * f).astype(int), n, 420, 1)
g = c[20:]; webp(cv2.resize(c, (1500, round(1500 * c.shape[0] / c.shape[1])), interpolation=cv2.INTER_LANCZOS4), 'catasta', 78)

# pellet: mucchio in primo piano e cinque pezzi singoli
P = rgb(f'{D}/pellet/p.jpg'); k = 3.504; q = P[int(740 * k):].copy()
small = cv2.resize(q, (2200, round(2200 * q.shape[0] / q.shape[1])), interpolation=cv2.INTER_AREA); hsv = cv2.cvtColor(small, cv2.COLOR_RGB2HSV).astype(float); al = np.clip((hsv[..., 1] - 26) / 34, 0, 1)
lab = cv2.connectedComponents((al < .5).astype(np.uint8))[1]; fuori = lab == lab[3, 3]; al = np.where(cv2.dilate(fuori.astype(np.uint8), np.ones((5, 5))) > 0, al, 1); al = cv2.GaussianBlur(cv2.erode(al, np.ones((3, 3))), (0, 0), .8)
Image.fromarray(np.dstack([small, (al * 255).astype(np.uint8)])).save(f'{M}/pellet.webp', quality=80, method=6)
for n, pol in {
  'pezzo1': [(176, 455), (200, 438), (330, 408), (470, 400), (498, 418), (502, 490), (480, 517), (330, 537), (190, 554), (168, 535)],
  'pezzo2': [(618, 445), (690, 383), (780, 293), (830, 283), (872, 298), (878, 340), (842, 392), (742, 502), (700, 522), (683, 480), (628, 472)],
  'pezzo3': [(755, 490), (788, 438), (880, 398), (1080, 333), (1104, 343), (1107, 397), (1062, 432), (940, 492), (810, 535), (763, 527)],
  'pezzo4': [(1193, 290), (1208, 260), (1302, 260), (1320, 290), (1312, 440), (1275, 480), (1203, 452), (1190, 380)]}.items():
    ritaglia(q, (np.array(pol) * k).astype(int), n, 340, 3)

# stufa in maiolica: quattro piastrelle pulite della foto, rimontate su un corpo moderno
T = rgb(f'{D}/maiolica/m.jpg'); r = T.shape[1] / 1200; L = 300
def pia(x, y, w, h, giri=0):
    t = cv2.resize(T[int(y * r):int((y + h) * r), int(x * r):int((x + w) * r)], (L, L), interpolation=cv2.INTER_AREA); return np.rot90(t, giri).copy()
pz = [pia(9, 149, 290, 290), pia(9, 455, 290, 291), pia(315, 455, 287, 290), pia(616, 149, 285, 286)]
CO, RI, G = 4, 5, 7; W = CO * L + (CO + 1) * G; H = RI * L + (RI + 1) * G; corpo = np.full((H, W, 3), (22, 52, 40), np.uint8); ordine = [0, 2, 1, 2, 2, 1, 0, 2, 1, 2, 2, 0, 0, 2, 1, 2, 2, 0, 2, 1]
for i in range(RI):
    for j in range(CO):
        t = pz[ordine[i * CO + j]].astype(float); med = t.mean((0, 1)); t = (t - med) * 1.02 + np.array([42, 128, 88]) * (.96 + .1 * rng.random())
        yy, xx = np.mgrid[0:L, 0:L] / L; bordo = np.minimum(np.minimum(xx, 1 - xx), np.minimum(yy, 1 - yy)); t *= (0.62 + .38 * np.clip(bordo / .03, 0, 1))[..., None]; t += (22 * np.clip(1 - yy / .05, 0, 1))[..., None]
        y, x = G + i * (L + G), G + j * (L + G); corpo[y:y + L, x:x + L] = np.clip(t, 0, 255)
yy, xx = np.mgrid[0:H, 0:W].astype(float); xx /= W; yy /= H; luce = 1.12 - .5 * np.abs(xx - .36) ** 1.6 * 1.6 - .16 * yy; luce *= .55 + .45 * np.clip(np.minimum(xx, 1 - xx) / .035, 0, 1); corpo = np.clip(corpo * luce[..., None], 0, 255).astype(np.uint8)
webp(cv2.resize(corpo, (W * 3 // 4, H * 3 // 4), interpolation=cv2.INTER_AREA), 'maiolica', 80); print('maiolica', W, H)
