# TENDALUCCIOLA: le cose della colazione scontornate dal tavolo, ognuna al suo posto
import cv2, sys, os, json, numpy as np
from PIL import Image
D, O = sys.argv[1], sys.argv[2]; os.makedirs(f'{O}/tavola', exist_ok=True)
c = cv2.imread(f'{D}/colazione/c.jpg'); H, W = c.shape[:2]; s = W / 1600
t = cv2.resize(c, (2000, round(2000 * H / W)), interpolation=cv2.INTER_AREA); Image.fromarray(t[..., ::-1]).save(f'{O}/tavola.webp', quality=66, method=6)
def ell(x, y, rx, ry, a=0): v = np.linspace(0, 2*np.pi, 90, endpoint=False); q = np.c_[np.cos(v)*rx, np.sin(v)*ry]; a = np.radians(a); return np.c_[x + q[:, 0]*np.cos(a) - q[:, 1]*np.sin(a), y + q[:, 0]*np.sin(a) + q[:, 1]*np.cos(a)]
cose = {
 'arance': ([ell(681, 239, 113.5, 113.5)], 5), 'marmellata': ([ell(570, 397, 97, 61, 14), [(585,388),(597,392),(580,520),(576,612),(560,616),(554,606),(563,520),(568,440)]], 6),
 'caffe': ([ell(651, 692, 47, 47), [(612,722),(640,740),(622,770),(603,764)]], 5), 'latte': ([[(700,470),(712,440),(728,416),(752,408),(772,412),(798,404),(811,412),(808,428),(790,444),(786,466),(768,485),(742,491),(715,484)]], 6),
 'cornetto': ([[(782,800),(790,755),(804,712),(824,680),(852,656),(880,652),(900,668),(904,696),(896,730),(880,762),(850,790),(820,810),(796,816)]], 8),
 'cornetti': ([[(868,800),(880,760),(905,715),(930,680),(958,648),(980,658),(992,690),(990,715),(1012,745),(1030,790),(1026,835),(1008,870),(985,890),(966,872),(956,830),(948,860),(915,888),(880,902),(845,904),(828,888),(840,860),(866,830)]], 8),
 'frutta': ([ell(395, 911, 124, 134, -20), [(370,985),(420,870),(505,802),(548,862),(545,890),(575,905),(598,960),(590,985),(520,1030),(400,1071)]], 8) }
pos = {}; prova = np.full((900, 1700, 3), (150, 210, 180), 'uint8'); px = 10; py = 10
for n, (pl, d) in cose.items():
    b = np.zeros((H, W), 'uint8')
    for p in pl: cv2.fillPoly(b, [(np.array(p) * s).astype('int32')], 1)
    e = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(d*s)*2+1,)*2); x, y, w, h = cv2.boundingRect(b); m = int(24*s); x0, y0, x1, y1 = max(0, x-m), max(0, y-m), min(W, x+w+m), min(H, y+h+m)
    k = .5; sub = cv2.resize(c[y0:y1, x0:x1], None, fx=k, fy=k, interpolation=cv2.INTER_AREA); B = b[y0:y1, x0:x1]
    g = np.full(B.shape, 0, 'uint8'); g[cv2.dilate(B, e) > 0] = 2; g[B > 0] = 3; g[cv2.erode(B, e) > 0] = 1; g = cv2.resize(g, sub.shape[1::-1], interpolation=cv2.INTER_NEAREST)
    if n in ('arance',): r = cv2.resize(B, sub.shape[1::-1]) * 255
    else:
        cv2.grabCut(sub, g, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK); r = np.isin(g, (1, 3)).astype('uint8') * 255
        r = cv2.morphologyEx(cv2.morphologyEx(r, cv2.MORPH_OPEN, np.ones((5, 5))), cv2.MORPH_CLOSE, np.ones((9, 9)))
        nl, lb, st, _ = cv2.connectedComponentsWithStats(r); r = (lb == 1 + st[1:, 4].argmax()).astype('uint8') * 255
    a = cv2.GaussianBlur(cv2.erode(r, np.ones((3, 3))), (0, 0), 1.1); im = np.dstack([sub[..., ::-1], a]); Image.fromarray(im).save(f'{O}/tavola/{n}.webp', quality=80, method=6)
    pos[n] = [round(v, 3) for v in (x0/W*100, y0/H*100, (x1-x0)/W*100, (y1-y0)/H*100)]
    q = cv2.resize(im, None, fx=.9, fy=.9); hh, ww = q.shape[:2]
    if px + ww > 1700: px = 10; py = 460
    if py + hh <= 900 and px + ww <= 1700: al = q[..., 3:] / 255.; prova[py:py+hh, px:px+ww] = q[..., 2::-1] * al + prova[py:py+hh, px:px+ww] * (1 - al); px += ww + 6
print(json.dumps(pos)); cv2.imwrite(f'{D}/lav/tav.jpg', prova)
