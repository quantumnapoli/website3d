# TENDALUCCIOLA: dalle due foto (giorno e notte, stesso posto) ai piani di profondità
import cv2, sys, numpy as np
from scipy.interpolate import RBFInterpolator
from PIL import Image
D, O = sys.argv[1], sys.argv[2]
W, H = 2400, 1350; S = W / 1600
rng = np.random.default_rng(7)
def salva(a, nome, q, w=None):
    a = np.clip(a, 0, 255).astype('uint8'); im = Image.fromarray(a[..., [2, 1, 0, 3]] if a.shape[2] == 4 else a[..., ::-1])
    if w and w != im.width: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(f'{O}/{nome}.webp', quality=q, method=6, alpha_quality=85); import os; print(nome, im.size, os.path.getsize(f'{O}/{nome}.webp') // 1024, 'KB')
g = cv2.resize(cv2.imread(f'{D}/giorno/g.jpg'), (W, H), interpolation=cv2.INTER_AREA)
n = cv2.imread(f'{D}/notte/n.jpg'); n = cv2.resize(n, (W, H), interpolation=cv2.INTER_AREA)
# via il marchio del produttore sulla tela
m = np.zeros((H, W), 'uint8'); cv2.rectangle(m, (int(1019*S), int(607*S)), (int(1052*S), int(624*S)), 255, -1); g = cv2.inpaint(g, m, 7, cv2.INPAINT_TELEA)
P = lambda l: (np.array(l, float) * S).round().astype('int32')
tenda = P([(812,183),(822,192),(875,254),(889,256),(894,276),(940,322),(1000,384),(1060,444),(1110,490),(1150,525),(1190,551),(1167,562),(1166,650),(1100,652),(1018,656),(812,656),(601,656),(480,648),(450,640),(452,552),(415,547),(440,540),(500,498),(560,446),(620,386),(690,317),(736,272),(737,255),(752,250)])
def grab(poli, d, giri=4):
    base = np.zeros((H, W), 'uint8'); cv2.fillPoly(base, [poli], 1); k = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*r+1, 2*r+1))
    gm = np.full((H, W), cv2.GC_BGD, 'uint8'); gm[cv2.dilate(base, k(d)) > 0] = cv2.GC_PR_BGD; gm[base > 0] = cv2.GC_PR_FGD; gm[cv2.erode(base, k(d)) > 0] = cv2.GC_FGD
    x, y, w, h = cv2.boundingRect(cv2.dilate(base, k(d+30))); sub = g[y:y+h, x:x+w].copy(); sm = gm[y:y+h, x:x+w].copy()
    cv2.grabCut(sub, sm, None, np.zeros((1, 65)), np.zeros((1, 65)), giri, cv2.GC_INIT_WITH_MASK); r = np.zeros((H, W), 'uint8'); r[y:y+h, x:x+w] = np.isin(sm, (1, 3)) * 255
    r = cv2.morphologyEx(cv2.morphologyEx(r, cv2.MORPH_OPEN, k(2)), cv2.MORPH_CLOSE, k(5)); return cv2.GaussianBlur(r, (0, 0), 1.1).astype('float32') / 255
mt = grab(tenda, 9)
sed = np.maximum(grab(P([(311,501),(378,501),(400,560),(470,561),(470,675),(300,672),(303,640),(332,632),(330,575),(294,566),(294,554),(323,560)]), 7), grab(P([(1272,498),(1340,498),(1322,556),(1355,553),(1355,568),(1326,576),(1318,640),(1350,644),(1350,664),(1283,680),(1163,674),(1163,562),(1250,560)]), 7))
lin = np.zeros((H, W), 'uint8')
for a in ([(207,597),(330,570),(460,540)], [(1160,548),(1245,570),(1340,582),(1418,600)], [(1428,452),(1432,490),(1452,740)], [(210,597),(210,710)], [(1412,600),(1412,710)]): cv2.polylines(lin, [P(a)], False, 255, int(12*S))
lin = cv2.GaussianBlur(lin, (0, 0), 3).astype('float32') / 255
yy, xx = np.mgrid[0:H, 0:W].astype('float32'); u, v = xx / S, yy / S
fr = cv2.resize(rng.random((20, 220)).astype('float32'), (W, H), interpolation=cv2.INTER_CUBIC)
suolo = np.clip((v - 590 - 26 * fr) / 38, 0, 1); suolo = suolo * suolo * (3 - 2 * suolo)
am = np.maximum.reduce([mt, sed, lin * .95, suolo])
mezzo = np.dstack([g, am * 255])
# bosco: il buco della tenda si riempie con altro bosco preso ai lati, poi leggera sfocatura di profondità
buco = cv2.GaussianBlur(cv2.dilate((np.maximum(mt, sed) > .02).astype('uint8') * 255, np.ones((25, 25))), (0, 0), 7).astype('float32')[..., None] / 255
sx = np.roll(g, int(470*S), 1).astype('float32'); dx = np.roll(g, -int(430*S), 1).astype('float32'); k = np.clip((u - 780) / 60, 0, 1)[..., None]
bosco = g * (1 - buco) + (sx * (1 - k) + dx * k) * buco; bosco = cv2.GaussianBlur(bosco, (0, 0), 1.5)
# tela accesa: la foto di notte, deformata punto per punto sulla tenda del giorno
G = np.array([(812,185),(738,262),(888,264),(597,400),(998,398),(440,546),(1182,549),(807,362),(597,551),(1010,551),(700,455),(915,455),(601,654),(1016,654),(586,560),(1018,560),(455,560),(455,630),(1165,558),(1165,635),(812,653),(212,680),(1400,678),(313,503),(375,502),(1270,500),(1337,500),(0,0),(1600,0),(0,900),(1600,900),(812,700)], float)
N = np.array([(783,226),(724,282),(850,284),(609,396),(957,396),(480,513),(1075,512),(790,352),(601,530),(985,527),(695,440),(895,440),(609,627),(982,624),(590,540),(988,538),(487,525),(480,580),(1072,522),(1072,580),(793,627),(188,688),(1392,680),(323,495),(386,492),(1188,483),(1251,484),(0,0),(1600,0),(0,900),(1600,900),(797,684)], float)
f = RBFInterpolator(G, N, kernel='thin_plate_spline', smoothing=1); gx, gy = np.meshgrid(np.linspace(0, 1600, 161), np.linspace(0, 900, 91)); r = f(np.c_[gx.ravel(), gy.ravel()]).reshape(91, 161, 2).astype('float32') * S
mp = cv2.resize(r, (W, H), interpolation=cv2.INTER_CUBIC); nw = cv2.remap(n, mp[..., 0], mp[..., 1], cv2.INTER_LANCZOS4)
cep = np.maximum(grab(P([(490,598),(538,600),(536,670),(493,668)]), 5), grab(P([(1112,600),(1152,600),(1153,669),(1112,668)]), 5))
# maschera della tenda di notte; dove la deformazione lascia un filo di bosco si riempie con la tela vicina
nt = P([(783,243),(842,292),(945,398),(1012,466),(1062,510),(1070,560),(1070,588),(982,624),(793,626),(609,626),(482,585),(487,525),(484,513),(609,398),(722,287)]); q = np.zeros((H, W), 'uint8'); cv2.fillPoly(q, [nt], 255); q = cv2.erode(q, np.ones((9, 9)))
qw = cv2.remap(q, mp[..., 0], mp[..., 1], cv2.INTER_LINEAR) > 128
_, lab = cv2.distanceTransformWithLabels((~qw).astype('uint8'), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(qw); tab = np.zeros((lab.max() + 1, 3), 'uint8'); tab[lab[ys, xs]] = nw[ys, xs]; pieno = cv2.GaussianBlur(tab[lab], (0, 0), 6)
bordo = cv2.GaussianBlur(qw.astype('float32'), (0, 0), 2)[..., None]; nw = (nw * bordo + pieno * (1 - bordo))
an = mt * (1 - sed) * (1 - cep); notte = np.dstack([nw, an * 255])
cv2.imwrite(f'{D}/lav/prova_n.jpg', cv2.resize((g * .12 * (1 - an[..., None]) + nw * an[..., None]).astype('uint8'), (1600, 900)))
cv2.imwrite(f'{D}/lav/prova_b.jpg', cv2.resize(bosco.astype('uint8'), (1600, 900)))
ch = np.full_like(g, (255, 0, 255)); cv2.imwrite(f'{D}/lav/prova_m.jpg', cv2.resize((g * am[..., None] + ch * (1 - am[..., None])).astype('uint8'), (1600, 900)))
# erba in primo piano: la striscia bassa della foto, tagliata a fili
def erba(w, h, y0, y1, sf, fili=520, x0=0, x1=1600):
    s = cv2.resize(g[int(y0*S):int(y1*S), int(x0*S):int(x1*S)], (w, h), interpolation=cv2.INTER_CUBIC); a = np.zeros((h, w), 'uint8')
    for _ in range(fili):
        x = rng.uniform(-20, w+20); l = h * rng.beta(2.2, 2) * .86 + h * .1; p = rng.normal(0, .22) * l; b = rng.uniform(3, 8) * w / 2400
        t = np.linspace(0, 1, 14); cx = x + p * t**1.8; cy = h - l * t; q = b * (1 - t)**.7
        cv2.fillPoly(a, [np.r_[np.c_[cx - q, cy], np.c_[cx + q, cy][::-1]].round().astype('int32')], 255, cv2.LINE_AA)
    a = np.maximum(a.astype('float32') / 255, np.clip((np.arange(h) / h - .68) / .25, 0, 1)[:, None]); a = cv2.GaussianBlur(a, (0, 0), sf); s = cv2.GaussianBlur(s, (0, 0), sf); return np.dstack([s, a * 255])
salva(erba(2400, 420, 730, 900, 2.6), 'erba', 62, 1600)
# fronde sfocate in primissimo piano
fo = g[0:int(330*S), 0:int(560*S)]; fo = cv2.resize(fo, (900, 530), interpolation=cv2.INTER_AREA).astype('float32'); l = cv2.GaussianBlur(fo.max(2), (0, 0), 3)
Y, X = np.mgrid[0:530, 0:900].astype('float32'); ang = np.clip(1.15 - (X / 900 * 1.2 + Y / 530 * 1.1), 0, 1); a = np.clip((l * (.55 + ang) - 78) / 50, 0, 1) * np.clip(ang * 4, 0, 1)
pm = cv2.GaussianBlur(fo * a[..., None], (0, 0), 7); a = cv2.GaussianBlur(a, (0, 0), 7); fr2 = np.dstack([np.clip(pm / np.maximum(a, .02)[..., None], 0, 255), a * 255]); salva(fr2, 'fronda', 60)
cv2.imwrite(f'{D}/lav/prova_f.jpg', (pm + 120 * (1 - a[..., None])).astype('uint8'))
salva(bosco, 'bosco', 60, 2000); salva(mezzo, 'campo', 66)
y1 = int(720 * S); x0, x1 = int(330*S), int(1270*S); y0 = int(150*S); salva(notte[y0:y1, x0:x1], 'accesa', 72)
print('accesa riquadro', x0/W, y0/H, x1/W, y1/H)
np.savez_compressed(f'{D}/lav/piani.npz', bosco=bosco.astype('uint8'), mezzo=mezzo.astype('uint8'), notte=notte.astype('uint8'), mt=(mt*255).astype('uint8'))

# formato alto per il telefono: stessa tenda, bosco più vicino e prato che continua verso chi guarda
g4 = cv2.resize(cv2.imread(f'{D}/giorno/g.jpg'), (4800, 2700), interpolation=cv2.INTER_AREA)
w, h, z = 1100, 2200, 1.275; tx, ty = 550 - 812 * z, 1584 - 715 * z
def porta(img, fl=cv2.INTER_AREA): return cv2.warpAffine(img, np.float32([[z / S, 0, tx], [0, z / S, ty]]), (w, h), flags=cv2.INTER_LINEAR)
mv = porta(mezzo.astype('float32')); nv = porta(notte.astype('float32'))
b2 = g4[0:int(500*3), 0:int(w/3.1*3)]; b2 = cv2.resize(b2, (w, int(500*3.1)), interpolation=cv2.INTER_AREA); bv = np.zeros((h, w, 3), 'uint8'); bv[:b2.shape[0]] = b2; bv[b2.shape[0]:] = b2[-1]; bv = cv2.GaussianBlur(bv, (0, 0), 1.6)
st = cv2.resize(g4[int(780*3):int(900*3), int(560*3):int(560*3)+int(w/3.65*3)], (w, int(120*3.65)), interpolation=cv2.INTER_AREA).astype('float32'); y0 = h - st.shape[0]; r = cv2.resize(rng.random((6, 90)).astype('float32'), (w, st.shape[0]), interpolation=cv2.INTER_CUBIC); t = np.clip((np.arange(st.shape[0])[:, None] - 18 * r) / 36, 0, 1)[..., None]
mv[y0:, :, :3] = mv[y0:, :, :3] * (1 - t) + st * t; mv[y0:, :, 3] = np.maximum(mv[y0:, :, 3], t[..., 0] * 255)
salva(bv, 'bosco-p', 60); salva(mv, 'campo-p', 64); ry0, ry1 = int((150*z+ty)), int(665*z+ty); salva(nv[ry0:ry1], 'accesa-p', 70); print('accesa-p riquadro', 0, ry0/h, 1, ry1/h, 'apice', (185*z+ty)/h, 'angoli', (440*z+tx)/w, (546*z+ty)/h, (1182*z+tx)/w)
salva(erba(1100, 420, 742, 900, 2.6, 260, 200, 700), 'erba-p', 60)
A = mv[..., 3:] / 255; B = nv[..., 3:] / 255; f1 = bv * (1 - A) + mv[..., :3] * A; cv2.imwrite(f'{D}/lav/prova_p.jpg', np.hstack([f1, (f1 * .12) * (1 - B) + nv[..., :3] * B]).astype('uint8'))
