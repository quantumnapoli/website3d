# Bottiglie dalle foto frontali: sagoma (profilo di rivoluzione) e "pelle" srotolata sul cilindro.
#
#   SRC=/cartella/con/le/foto/ python3 scripts/2buttons-loft/bottle-skins.py [chiave ...]
#
# Senza chiavi lavora tutte le bottiglie di cui trova la foto in SRC. Per ognuna scrive
#   sites/2buttons-loft/media/bottles/<chiave>.webp      la pelle
#   sites/2buttons-loft/media/bottles/<chiave>-s.webp    la stessa a metà lato, per i telefoni
# e stampa la riga del profilo da incollare in PHOTO_PROF di models/bottles.js (r e y in frazioni dell'altezza).
#
# Le prime cinque (Aperol, Campari, Gin Mare, Martini Rosso, Jack Daniel's) hanno la pelle 1024x1024 con l'angolo
# lineare lungo u. Le successive hanno la pelle "a fronte largo": il fronte (±90°, o ±45° per le quadrate) occupa
# l'80% (70%) della larghezza, così una texture larga la metà tiene lo stesso dettaglio. revolve() in bottles.js usa
# la stessa legge per le uv (PHOTO[chiave].warp): il cambio di passo cade sempre su un vertice.
import json, math, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

SRC = os.environ.get('SRC', '/tmp/2buttons-bottles/')
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../sites/2buttons-loft/media/bottles/')
DBG = os.environ.get('DBG')  # cartella dove salvare maschera e sagoma sovrapposte alla foto

# f: file in SRC; crop: ritaglio (x0, y0, x1, y1); thr: distanza dal colore di sfondo oltre cui è bottiglia;
# bot: ultima riga della bottiglia (taglia il riflesso sul piano); clear: tratti di vetro chiaro, in frazioni
# dell'altezza dall'alto, dove il bianco diventa trasparente; sq: sezione quadrata; poly: sezione a n lati;
# back: [(da, a, riga)] nelle righe tra "da" e "a" il retro prende il colore della riga indicata (così l'etichetta
# non gira dietro); edge: fascia del raggio da cui si legge il colore del retro; size: lato della pelle;
# warp: (mezzo angolo del fronte in gradi, quota di larghezza che occupa); cap: tappo tagliato dalla foto, da
# prolungare di h (frazione dell'altezza misurata); solid: [(da, a, x)] etichette di carta sul vetro chiaro, che
# restano opache fino a x raggi dal centro (1 = tutta la fascia, anche dietro); fillblur: quante righe mescolare nel
# colore del retro (bottiglie illustrate); side 'R': la sagoma si misura solo sul lato destro; smooth: righe su cui lisciare la sagoma (foto rumorose).
SPEC = {
  # Aperol: dalla foto del committente con l'etichetta di oggi (fascia blu, "Ricetta Originale"); prima aperol.png
  'aperol':   dict(f='aperol2.webp', thr=22, bot=1440, clear=[(0.158, 0.19)], sq=0, back=[(0.40, 0.66, 0.82)]),
  'bitter':   dict(f='campari.webp', thr=28, clear=[(0.165, 0.275)], sq=0, back=[(0.42, 0.66, 0.72)]),
  'gin':      dict(f='ginmare.webp', thr=6,  clear=[(0.2, 1.0)], sq=0),
  'vermouth': dict(f='martini.png',  thr=12, clear=[], sq=0, back=[(0.08, 0.27, 0.06), (0.32, 0.88, 0.9)], edge=(0.35, 0.55)),
  'whisky':   dict(f='jack.webp',    thr=28, clear=[], sq=1, back=[(0.0, 0.2, 0.1), (0.47, 0.95, 0.42)]),
}
NEW = {
  'prosecco':    dict(f='sanmartino.png', thr=20, clear=[], size=(512, 1024)),
  'coffee':      dict(f='kahlua2.png', thr=14, bot=758, clear=[], back=[(0.4, 0.89, 0.31)], size=(512, 1024)),
  'vodka':       dict(f='absolut2.png', thr=6, clear=[(0.09, 1.0)], size=(256, 1024)),          # foto del committente (1 L)
  'rum':         dict(f='bacardi.png', thr=20, clear=[(0.19, 1.0)], solid=[(0.365, 0.705, 1), (0.775, 0.875, 0.86)], size=(256, 1024)),
  'triple':      dict(f='cointreau.webp', thr=18, clear=[], sq=1, size=(512, 1024)),
  'elder':       dict(f='stgermain2.webp', thr=20, clear=[(0.12, 1.0)], smooth=21, size=(256, 1024)),  # foto del committente
  # Sabatini Gino° (foto del committente, PNG scontornato con il riflesso sotto: bot lo taglia); prima Sabatini 0.0
  'sabatini0':   dict(f='gino.png', thr=16, bot=1045, clear=[], fillblur=90, size=(512, 512)),
  'moskovskaya': dict(f='moskovskaya.png', thr=5, clear=[(0.1, 1.0)], solid=[(0.415, 0.6, 1)], size=(256, 1024)),
  'sabatini':    dict(f='gins.webp', crop=(60, 60, 560, 1080), thr=70, clear=[], fillblur=40, size=(512, 1024)),
  'oldtom':      dict(f='gins.webp', crop=(560, 60, 1010, 1080), thr=70, clear=[(0.16, 1.0)], solid=[(0.33, 0.935, 0.9)], size=(512, 1024)),
  'grandtour':   dict(f='gins.webp', crop=(1010, 60, 1450, 1080), thr=70, clear=[(0.07, 1.0)], solid=[(0.385, 0.925, 0.8)], size=(512, 1024)),
  'ginepraio':   dict(f='gins.webp', crop=(1450, 60, 1950, 1080), thr=70, clear=[(0.07, 1.0)], solid=[(0.4, 0.79, 1)], size=(512, 1024)),
  'tequila':     dict(f='patron.png', thr=8, clear=[(0.28, 1.0)], solid=[(0.5, 0.585, 0.5), (0.6, 0.955, 0.74)], sq=1, side='R', size=(512, 1024)),
  'tonic':       dict(f='fevertree.png', thr=6, cap=0.03, clear=[(0.06, 1.0)], solid=[(0.185, 0.3, 1), (0.575, 0.855, 0.8)], size=(256, 512)),
  'cola':        dict(f='cocacola.png', thr=10, clear=[(0.06, 0.2)], size=(256, 512)),
  'roku':        dict(f='roku.webp', thr=5, clear=[(0.13, 1.0)], solid=[(0.305, 0.605, 1)], poly=6, size=(512, 1024)),
}
for k, S in NEW.items():
    S.setdefault('sq', 0); S.setdefault('warp', (45, 0.7) if S['sq'] else (90, 0.8)); SPEC[k] = S

A_FRONT = math.radians(74)

def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def mask(a, thr):
    rgb, al = a[..., :3], a[..., 3]
    border = np.concatenate([rgb[:8].reshape(-1, 3), rgb[-8:].reshape(-1, 3), rgb[:, :8].reshape(-1, 3), rgb[:, -8:].reshape(-1, 3)])
    bg = np.median(border, 0)
    m = (al > 128) if (al < 128).mean() > 0.05 else (np.sqrt(((rgb - bg) ** 2).sum(-1)) > thr)
    m = ndimage.binary_closing(m, iterations=3); m = ndimage.binary_fill_holes(m)
    lab, n = ndimage.label(m); sizes = ndimage.sum(m, lab, range(1, n + 1)); m = lab == (np.argmax(sizes) + 1)
    return m, bg

# tappo tagliato dal bordo alto della foto: le prime righe si ripetono verso l'alto, poi il bordo si arrotonda
def extend_cap(a, frac):
    h = a.shape[0]; n = max(4, int(round(h * frac)))
    top = a[:n][::-1].copy()                      # le prime n righe allo specchio: la zigrinatura continua
    out = np.concatenate([np.full((6,) + a.shape[1:], 255, a.dtype), top, a]); out[:6, :, 3] = a[0, 0, 3]
    return out

# sezione: quanto vale il raggio in direzione "ang" rispetto a quello della sagoma (1 sul fianco, a ±90°)
def section(ang, k_sq, poly, k_poly):
    c, s = np.cos(ang), np.sin(ang)
    e = 2 + k_sq * 10
    rr = (np.abs(c) ** e + np.abs(s) ** e) ** (-1 / e)
    if poly:
        h = math.pi / poly
        am = np.mod(ang + h, 2 * h) - h
        rr = rr * (1 + (math.cos(h) / np.cos(am) - 1) * k_poly)
    return rr

# u (0..1 lungo la pelle) -> t (0..1 lungo il giro), inversa della legge delle uv in revolve()
def unwarp(us, warp):
    if not warp: return us
    A, F = warp; ta = A / 360
    xp = [0, (1 - F) / 2, (1 + F) / 2, 1]; fp = [0, 0.5 - ta, 0.5 + ta, 1]
    return np.interp(us, xp, fp)

def slim(prof, eps):
    keep = [False] * len(prof); keep[0] = keep[-1] = True; todo = [(0, len(prof) - 1)]
    while todo:
        a, b = todo.pop(); (ax, ay), (bx, by) = prof[a], prof[b]; L = math.hypot(bx - ax, by - ay) or 1e-9
        worst, at = 0, -1
        for i in range(a + 1, b):
            d = abs((prof[i][0] - ax) * (by - ay) - (prof[i][1] - ay) * (bx - ax)) / L
            if d > worst: worst, at = d, i
        if worst > eps: keep[at] = True; todo += [(a, at), (at, b)]
    return [p for p, k in zip(prof, keep) if k]

def build(key, S):
    im = Image.open(SRC + S['f']).convert('RGBA')
    if S.get('crop'): im = im.crop(S['crop'])
    a = np.asarray(im).astype(np.float32)
    if S.get('cap'): a = extend_cap(a, S['cap'])
    m, bg = mask(a, S['thr'])
    ys = np.where(m.any(1))[0]; y0, y1 = int(ys[0]), int(S.get('bot') or ys[-1])
    L = np.array([np.where(m[y])[0][0] if m[y].any() else 0 for y in range(y0, y1 + 1)], float)
    R = np.array([np.where(m[y])[0][-1] if m[y].any() else 0 for y in range(y0, y1 + 1)], float)
    cx = float(np.median((L + R) / 2))
    Hp = y1 - y0
    legacy = 'size' not in S
    if legacy:
        hw = ndimage.median_filter((R - L) / 2, size=max(5, (y1 - y0) // 120 * 2 + 1))
    else:
        # il lato più largo dei due: una scritta bianca o un riflesso sul bordo non scavano la sagoma
        half = R - cx if S.get('side') == 'R' else np.maximum(cx - L, R - cx)   # side R: a sinistra sporge un nastro
        hw = ndimage.median_filter(half, size=max(7, (y1 - y0) // 60 * 2 + 1))
    hw = ndimage.uniform_filter1d(hw, size=S.get('smooth') or max(3, (y1 - y0) // 300 * 2 + 1))
    W, H = S.get('size', (1024, 1024))
    # profilo: [r/H, y/H] dal fondo
    n = 96; prof = [[0, 0]]
    for i in range(n + 1):
        t = i / n; row = int(round((1 - t) * Hp)); prof.append([round(float(hw[row]) / Hp, 5), round(t, 5)])
    if S.get('cap'):                                # il bordo alto del tappo prolungato, appena arrotondato
        prof[-1][0] = round(prof[-2][0] * 0.9, 5)
    prof.append([0, 1])
    if not legacy: prof = slim(prof, 0.0007)
    rMax = max(p[0] for p in prof)
    # pelle: colonna u -> angolo, riga v -> altezza
    img = a.copy()
    if (a[..., 3] < 128).mean() <= 0.05: img[..., 3] = 255
    white = bg if bg.min() > 200 else np.array([255, 255, 255], np.float32)   # collage su fondo colorato: il vetro è bianco
    def edge_at(tt):
        row = int(min(a.shape[0] - 1, max(0, round(y0 + (1 - tt) * Hp)))); r = float(hw[min(Hp, max(0, int(round((1 - tt) * Hp))))]); line = img[row]
        e0, e1 = S.get('edge', (0.74, 0.86)); e = np.concatenate([line[int(cx - r * e1):int(cx - r * e0) + 1] if S.get('side') != 'R' else line[:0], line[int(cx + r * e0):int(cx + r * e1) + 1]])
        return e.mean(0) if len(e) else line[int(cx)]
    FILL = np.zeros((H, 4), np.float32)
    for j in range(H):
        tt = 1 - (j + 0.5) / H; ft = 1 - tt
        for (b0, b1, ref) in S.get('back', []):
            if b0 <= ft <= b1: tt = 1 - ref; break
        FILL[j] = edge_at(tt)
    FILL = ndimage.uniform_filter1d(FILL, size=S.get('fillblur', 9), axis=0)
    us = (np.arange(W) + 0.5) / W; ang = (unwarp(us, S.get('warp')) - 0.5) * 2 * math.pi
    flat = bool(S['sq'] or S.get('poly'))
    sk = np.zeros((H, W, 4), np.float32)
    for j in range(H):
        t = 1 - (j + 0.5) / H                   # altezza dal fondo (0..1)
        row = y0 + (1 - t) * Hp
        r = float(hw[min(Hp, max(0, int(round((1 - t) * Hp))))])
        kk = float(sstep(0.5, 0.85, r / Hp / rMax)) if rMax else 0
        kp = float(sstep(0.4, 0.8, r / Hp / rMax)) if rMax else 0
        rr = section(ang, S['sq'] * kk, S.get('poly'), kp)
        c, s = np.cos(ang), np.sin(ang)
        xf = rr * s                               # posizione orizzontale sulla foto, in raggi
        front = (c > 0) & (np.abs(xf) <= (0.965 if flat else math.sin(A_FRONT)))
        xs = cx + xf * r
        ri = int(min(a.shape[0] - 1, max(0, round(row))))
        x0 = np.clip(np.floor(xs).astype(int), 0, a.shape[1] - 2); fx = (xs - x0)[:, None]
        line = img[ri]
        samp = line[x0] * (1 - fx) + line[x0 + 1] * fx
        # dietro e sui fianchi: il colore della fascia vicino al bordo, sfumato
        fill = FILL[j]
        row_px = np.where(front[:, None], samp, fill[None, :])
        if not flat:
            fk = np.clip((np.abs(ang) - (A_FRONT - math.radians(10))) / math.radians(10), 0, 1)[:, None]
            row_px = row_px * (1 - fk) + fill[None, :] * fk
        sk[j] = row_px
        # tratti di vetro chiaro: il bianco dello sfondo diventa trasparente
        for (f0, f1) in S['clear']:
            if f0 <= 1 - t <= f1:
                rgb = sk[j, :, :3] * (255 / white); mx, mn = rgb.max(1), rgb.min(1)
                light = np.clip((mx + mn) / 2 / 255, 0, 1); sat = (mx - mn) / (mx + 1e-3)
                al = np.clip((1 - light) * 3.2 + sat * 1.6, 0, 1) ** 0.8
                for (s0, s1, xr) in S.get('solid', []):
                    if s0 <= 1 - t <= s1: al = np.where((front & (np.abs(xf) <= xr)) | (xr >= 1), 1.0, al)
                sk[j, :, 3] = np.minimum(sk[j, :, 3], al * 255)
    out = Image.fromarray(np.clip(sk, 0, 255).astype(np.uint8), 'RGBA')
    out.save(OUT + key + '.webp', quality=86, method=6)
    out.resize((W // 2, H // 2), Image.LANCZOS).save(OUT + key + '-s.webp', quality=84, method=6)
    if DBG:
        d = np.clip(a[..., :3], 0, 255).astype(np.uint8).copy()
        if (a[..., 3] < 128).mean() > 0.05: d[a[..., 3] < 128] = (255, 0, 255)
        for i, y in enumerate(range(y0, y1 + 1)):
            for x in (cx - hw[i], cx + hw[i]):
                x = int(round(x))
                if 0 <= x < d.shape[1]: d[y, max(0, x - 1):x + 1] = (0, 255, 0)
        Image.fromarray(d).save(os.path.join(DBG, key + '-sagoma.png'))
    flat_prof = ','.join(('%.4f' % v).lstrip('0') if v < 1 else '%.4f' % v for p in prof for v in p)
    print(f"  {key}: [{flat_prof}],")
    print(f"# {key}: altezza {Hp} px, diametro/altezza {rMax * 2:.3f}, punti {len(prof)}, pelle {W}x{H}", file=sys.stderr)
    return dict(prof=prof, aspect=round(rMax * 2, 4), alpha=bool(S['clear']))

if __name__ == '__main__':
    keys = sys.argv[1:] or [k for k, S in SPEC.items() if os.path.exists(SRC + S['f'])]
    res = {k: build(k, SPEC[k]) for k in keys}
    json.dump(res, open(os.path.join(SRC, 'profiles.json'), 'w'))
