"""Rifà il canale G di maschere.webp (parete da ridipingere) in modo che sia pieno: tinta azzurra + chiusura guidata dalla foto.
uso: python3 -I muro.py <media>"""
import sys, cv2, numpy as np
m = sys.argv[1]
foto = cv2.resize(cv2.imread(f'{m}/stanza.webp'), (1800, 1200), interpolation=cv2.INTER_AREA)
masc = cv2.imread(f'{m}/maschere.webp', cv2.IMREAD_UNCHANGED)[:, :, :3]
lab = cv2.cvtColor(foto.astype(np.float32) / 255, cv2.COLOR_BGR2LAB); L, a, b = cv2.split(lab)
pav = masc[:, :, 2]
g = np.clip((-b - 6.5) / 6, 0, 1); g[L < 22] = 0; g[pav > 40] = 0
# aree che non sono parete: vetri della finestra e porta
via = np.zeros(g.shape, np.uint8)
for p in ([(610, 255), (1165, 330), (1165, 790), (610, 830)], [(1240, 240), (1262, 235), (1262, 660), (1240, 640)], [(1610, 0), (1800, 0), (1800, 700), (1640, 690)]): cv2.fillPoly(via, [np.array(p)], 1)
pieno = (g > .35).astype(np.uint8)
pieno = cv2.morphologyEx(pieno, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
pieno = cv2.morphologyEx(pieno, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
n, et, st, _ = cv2.connectedComponentsWithStats(pieno); 
for i in range(1, n):
    if st[i, 4] < 1500: pieno[et == i] = 0
# le pareti sono piani: dove la chiave cede (sole, angoli) si completa col poligono della parete
S = 1.8
def poli(p, dove=None):
    q = np.zeros(g.shape, np.uint8); cv2.fillPoly(q, [np.round(np.array(p) * S).astype(np.int32)], 1)
    return q if dove is None else q * dove.astype(np.uint8)
blu = cv2.GaussianBlur(b, (0, 0), 2)
pieno |= poli([(541, 161), (1000, 36), (1000, 112), (911, 127), (911, 446), (653, 399), (538, 377)])
pieno[poli([(536, 177), (556.5, 175), (556.5, 299), (536, 301)]) > 0] = 0
pieno[poli([(888, 273), (904.5, 273), (904.5, 286), (888, 286)]) > 0] = 0
pieno |= poli([(0, 0), (24, 0), (35.5, 57), (35.5, 440), (28, 452), (0, 502)], (blu < -3) & (L > 45))
pieno |= poli([(271, 109.5), (512.5, 161), (512.5, 184.5), (452, 180.5), (395, 173), (330, 160.5), (271, 148.5)])
pieno |= poli([(272, 374), (298, 370), (298, 408), (272, 414)], (blu < -2.5) & (L > 30))
pieno |= poli([(34, 57), (214, 98), (206, 424), (34, 446)], (blu < -5) & (L > 30))
pieno[pav > 40] = 0
pieno = cv2.morphologyEx(pieno, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
masc[:, :, 1] = np.clip(cv2.GaussianBlur(pieno.astype(np.float32), (0, 0), 1.1) * 255, 0, 255)
cv2.imwrite(f'{m}/maschere.webp', masc, [cv2.IMWRITE_WEBP_QUALITY, 101])
