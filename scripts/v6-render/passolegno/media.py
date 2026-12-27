# Ricava i media di passolegno dalle foto Envato. Uso: python3 -I media.py <cartella-lavoro> <cartella-media> [stanza|legni|vecchio ...]
import os, sys, cv2, numpy as np
W, OUT, che = sys.argv[1], sys.argv[2], sys.argv[3:] or ['stanza', 'legni', 'vecchio']
rng = np.random.default_rng(7)
lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
webp = lambda n, im, q: cv2.imwrite(f'{OUT}/{n}.webp', im, [cv2.IMWRITE_WEBP_QUALITY, q])
poly = lambda sh, pts, s: cv2.fillPoly(np.zeros(sh, np.uint8), [np.round(np.array(pts) * s * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)

PAV = [(0,1984),(92,1701),(126,1664),(725,1573),(733,1584),(787,1591),(830,1580),(883,1569),(920,1575),(957,1579),(966,1522),(1090,1503),(1836,1374),(1840,1381),(1868,1383),(1895,1382),(1926,1388),(2400,1481),(2890,1577),(3276,1655),(3345,1662),(3600,1707),(3600,2400),(0,2400)]

if 'stanza' in che:
    im = cv2.resize(cv2.imread(f'{W}/stanza/a.jpg'), (3600, 2400), interpolation=cv2.INTER_AREA)
    # il cavo appoggiato a terra: sparisce prima della posa
    c = np.zeros(im.shape[:2], np.uint8)
    cavo = [(70,1674),(108,1704),(138,1726),(179,1710),(204,1694),(185,1687),(238,1644),(321,1635),(358,1613),(392,1596),(458,1586),(517,1600),(583,1593),(650,1588),(728,1569)]
    cv2.polylines(c, [np.array(cavo)], False, 255, 15); cv2.ellipse(c, (137,1671), (30,19), 0, 0, 360, 255, -1)
    im = cv2.inpaint(im, c, 9, cv2.INPAINT_TELEA)
    pav = poly((2400, 3600), PAV, 1)
    # parete: chiave sul blu, piu' la parete destra intera (la macchia di sole e' quasi bianca)
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV).astype(np.float32); H, S, V = cv2.split(hsv)
    k = np.clip((S - 48) / 40, 0, 1) * ((H > 92) & (H < 118)) * (V > 70)
    zone = poly((2400,3600), [(0,0),(125,204),(130,1560),(40,1560),(0,1880)], 1) | poly((2400,3600), [(122,205),(960,390),(1850,585),(1850,655),(980,530),(975,430),(775,300),(740,1530),(130,1625)], 1) | poly((2400,3600), [(960,1335),(1060,1350),(1045,1470),(966,1490)], 1) | poly((2400,3600), [(1936,585),(3600,122),(3600,425),(3290,445),(3280,1610),(1930,1370),(1930,1085),(2004,1080),(2004,620),(1936,640)], 1)
    k = cv2.GaussianBlur((k * 255).astype(np.uint8) & zone, (0,0), 1.6)
    dx = poly((2400,3600), [(2008,640),(2300,560),(3250,335),(3262,1590),(2380,1425),(2008,1345)], 1); dx = cv2.GaussianBlur(dx, (0,0), 2.5)
    k = np.maximum(k, dx); cv2.rectangle(k, (3198,980), (3262,1032), 0, -1)
    # luce sul pavimento vecchio: S = luce diffusa e ombre, G = riflessi della finestra
    p = cv2.resize(im, (900,600), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    y = (lin(p) @ np.array([.0722,.7152,.2126])).astype(np.float32)
    m = cv2.erode(cv2.resize(pav, (900,600), interpolation=cv2.INTER_AREA), np.ones((3,3))) > 250
    y8 = np.clip(y * 200, 0, 255).astype(np.uint8); fuori = (~m).astype(np.uint8)
    y8 = cv2.inpaint(y8, fuori & (cv2.dilate(m.astype(np.uint8), np.ones((61,61)))), 4, cv2.INPAINT_TELEA); y8[fuori > 0] = np.where(y8[fuori > 0] == 0, 120, y8[fuori > 0])
    med = cv2.medianBlur(cv2.medianBlur(y8, 17), 17).astype(np.float32) / 200
    med = cv2.GaussianBlur(med, (0,0), 2.5)
    low = cv2.GaussianBlur(cv2.erode(med, np.ones((9,9))), (0,0), 34)
    Sm = np.minimum(med, low * 1.04); Gm = np.clip(med - low * 1.04, 0, 1)
    print('S', np.percentile(Sm[m], [2,50,98]), 'G', np.percentile(Gm[m], [50,90,99,100]))
    luce = np.dstack([np.zeros_like(Sm), np.clip(Gm / .5, 0, 1), np.clip(Sm / 1.0, 0, 1)])  # B,G,R
    luce = (luce * 255 + rng.random(luce.shape)).astype(np.uint8)
    cv2.imwrite(f'{OUT}/luce.webp', luce, [cv2.IMWRITE_WEBP_QUALITY, 101])
    ms = np.dstack([np.zeros_like(k), k, pav]); cv2.imwrite(f'{OUT}/maschere.webp', cv2.resize(ms, (1800,1200), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 101])
    webp('stanza', cv2.resize(im, (2400,1600), interpolation=cv2.INTER_AREA), 80); webp('stanza-p', cv2.resize(im, (1440,960), interpolation=cv2.INTER_AREA), 78)
    cv2.imwrite(f'{W}/vista/masch.jpg', cv2.resize(np.vstack([ms, np.dstack([pav*0, pav*0, pav*0])[:10], ]), (1350, 904)))
    cv2.imwrite(f'{W}/vista/luce.jpg', np.hstack([(Sm*255).clip(0,255).astype(np.uint8), (Gm*510).clip(0,255).astype(np.uint8)]))

# ogni doga e' un ritaglio di una tavola fotografata, allungato lungo la vena (le fibre sono lunghe): niente giunte, niente ripetizioni
LEGNI = {'naturale': ([(0,3),(4,1)], (142,176,206), 1.0), 'miele': ([(3,2),(3,1)], (78,142,196), .95), 'noce': ([(2,0)], (58,82,116), .95), 'fume': ([(4,2)], (78,92,106), 1.1), 'frassino': ([(2,2),(2,2)], (186,212,228), 1.15)}
if 'legni' in che:
    im = cv2.imread(f'{W}/legni/a.jpg').astype(np.float32)
    # la tavola vera in cima alla pila della ripresa di posa, raddrizzata
    q = cv2.imread(f'{W}/lav/q2.png').astype(np.float32)
    H = cv2.getPerspectiveTransform(np.float32([(780,1152),(3286,1220),(3408,1470),(722,1410)]), np.float32([(0,0),(1536,0),(1536,256),(0,256)]))
    vera = cv2.rotate(cv2.warpPerspective(q, H, (1536,256), flags=cv2.INTER_AREA), cv2.ROTATE_90_CLOCKWISE)
    for n, (ts, media, con) in LEGNI.items():
        d = []
        for i in range(8):
            r, c = ts[(i // 2) % len(ts)]; t = im[r*750+10:r*750+740, c*500+10:c*500+490]
            l = cv2.GaussianBlur(t, (0,0), 80, borderType=cv2.BORDER_REFLECT); t = t / l * l.mean((0,1))
            w = 232; x = (6 if i % 2 else 480 - w - 6) + int(rng.integers(-5, 6)) + (0 if i < 4 else (40 if i % 2 else -40)); t = t[:, max(0,x):max(0,x)+w]
            if i & 4: t = t[::-1]
            if (i >> 1) & 1 or n in ('noce','fume') and i in (1,4,6): t = t[:, ::-1]
            t = cv2.resize(t, (256,1536), interpolation=cv2.INTER_CUBIC)
            if n == 'naturale' and i in (0,3,5):
                l = cv2.GaussianBlur(vera, (0,0), 90, borderType=cv2.BORDER_REFLECT); t = vera / l * l.mean((0,1)); t = l.mean((0,1)) + (t - l.mean((0,1))) * 1.5
                t = t[::-1] if i == 3 else t[:, ::-1] if i == 5 else t
            m = t.mean((0,1)); t = (t - m) * con * np.array(media) / m + np.array(media) * (1 + float(rng.uniform(-.05,.05)))
            fib = cv2.GaussianBlur(rng.normal(0,1,(1536,256)).astype(np.float32), (0,0), sigmaX=.6, sigmaY=14); t = t * (1 + (fib / fib.std() * .012)[..., None])
            if n == 'fume': t = cv2.GaussianBlur(t, (0,0), .8)
            b = cv2.GaussianBlur(t, (0,0), 1.3); d.append(np.clip(t + (t - b) * .45, 0, 255))
        for Q in range(74, 30, -4):
            webp(f'legno-{n}', np.hstack(d).astype(np.uint8), Q)
            if os.path.getsize(f'{OUT}/legno-{n}.webp') < 400e3: break
        print(n, Q)
        cv2.imwrite(f'{W}/lav/{n}.png', np.hstack(d).astype(np.uint8))

if 'vecchio' in che:
    im = cv2.resize(cv2.imread(f'{W}/vecchio/a.jpg'), (2000,1333), interpolation=cv2.INTER_AREA)
    webp('vecchio', im, 80)
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    # graffi e macchie scure: tutto cio' che e' piu' scuro del contorno, tranne la vena leggera
    f = im.astype(np.float32)
    ch = cv2.morphologyEx(g, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (23,23)))
    d = cv2.subtract(ch, g); m = (d > 34).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m); 
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] < 14: m[lab == i] = 0
    m = cv2.dilate(m, np.ones((5,5), np.uint8))
    r = cv2.inpaint(im, m * 255, 5, cv2.INPAINT_TELEA).astype(np.float32)
    # sporco e zone consumate: si pareggia la luminosita' larga, si tiene la vena
    l = cv2.GaussianBlur(r, (0,0), 38); r = r / l * (l * .25 + l.mean((0,1)) * .75)
    r = r * np.array([.80,.95,1.04]) * 1.03
    # le fughe tornano, chiuse e sottili
    L = [[(0,190),(185,0)],[(0,565),(150,420),(565,0)],[(342,588),(515,412),(935,0)],[(700,582),(880,405),(1285,0)],[(1050,580),(1220,412),(1500,115)],[(1387,575),(1500,450)],[(150,420),(342,588),(765,1000)],[(515,412),(700,582),(1120,1000)],[(880,405),(1050,580),(1455,1000)],[(1220,412),(1387,575),(1500,700)],[(0,630),(400,1000)],[(0,960),(45,1000)]]
    F = np.zeros(g.shape, np.uint8); T = F.copy()
    for q in L:
        q = np.round(np.array(q) * 1.3333 * 16).astype(np.int32); cv2.polylines(F, [q], False, 255, 26, cv2.LINE_AA, 4); cv2.polylines(T, [q], False, 255, 2, cv2.LINE_AA, 4)
    r = cv2.inpaint(np.clip(r,0,255).astype(np.uint8), F, 7, cv2.INPAINT_NS).astype(np.float32)
    r += (cv2.GaussianBlur(rng.normal(0,1,g.shape).astype(np.float32),(0,0),1.2) * 9 * (F/255.))[..., None]
    r = r * (1 - .6 * (cv2.GaussianBlur(T,(0,0),.8) / 255.)[..., None])
    webp('rinato', np.clip(r, 0, 255).astype(np.uint8), 80)
    cv2.imwrite(f'{W}/vista/rin.jpg', cv2.resize(np.clip(r,0,255).astype(np.uint8), (1200,800)))
