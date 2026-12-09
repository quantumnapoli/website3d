# Dal PDF del logo definitivo (Illustrator, vettoriale) ai file che usa il sito 2buttons-loft.
#
#   python3 -I scripts/2buttons-loft/logo.py percorso/Two_Buttons_logo_definitivo.pdf
#
# Il PDF ha tre versioni: bianco su nero (in alto), nero (al centro), tre icone per app (in basso).
# Si usa la versione bianco su nero, che ha anche il riquadro nero, e se ne ricava:
#   media/logo/logo.json        tracciati per il rilievo 3D della parete (loft.js): contorni e fori separati,
#                               coordinate in punti dal vertice in alto a sinistra del riquadro, y verso il basso
#   media/logo/logo-nero.svg    la scritta con lettere nere e anelli a colori (barra in alto, su fondo chiaro)
#   media/logo/logo-bianco.svg  la stessa con lettere bianche (loader, su fondo scuro)
#   media/logo/anelli.svg       solo i due anelli: icona del browser e barra sul telefono
#   media/logo/insegna.webp     il riquadro bianco su nero, 2048 px di larghezza (insegna del parco)
#   media/logo/insegna-s.webp   la stessa a metà lato (telefoni)
# Servono pdftocairo e pdftoppm (poppler) e Pillow.
import json, os, re, subprocess, sys, tempfile
import xml.etree.ElementTree as ET
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'sites', '2buttons-loft', 'media', 'logo')
NS = '{http://www.w3.org/2000/svg}'
# i colori del PDF (rgb in percentuale) e la sigla usata nel JSON
COL = {'rgb(100%, 100%, 100%)': 'w', 'rgb(100%, 18.798828%, 30.999756%)': 'r', 'rgb(14.099121%, 21.998596%, 85.099792%)': 'b', 'rgb(0%, 0%, 0%)': 'k'}
HEX = {'r': '#ff304f', 'b': '#2438d9'}


def subpaths(d):
    """'M x y L … C … Z M …' → lista di sottotracciati, ognuno lista di comandi (lettera, [numeri])."""
    out = []
    for cmd, args in re.findall(r'([MLCZ])([^MLCZ]*)', d):
        nums = [float(v) for v in re.findall(r'-?\d+\.?\d*(?:e-?\d+)?', args)]
        if cmd == 'M':
            out.append([('M', nums)])
        elif out:
            out[-1].append((cmd, nums))
    # pdftocairo chiude con "Z M x y" ripetendo il punto: i sottotracciati di un solo M si scartano
    return [s for s in out if len(s) > 1]


def flat(sp):
    """Poligono approssimato (per area e contenimento)."""
    pts, cur = [], None
    for c, n in sp:
        if c in 'ML':
            cur = (n[0], n[1]); pts.append(cur)
        elif c == 'C':
            p0, p1, p2, p3 = cur, (n[0], n[1]), (n[2], n[3]), (n[4], n[5])
            for i in range(1, 13):
                t = i / 12; u = 1 - t
                pts.append((u**3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * p3[0],
                            u**3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * p3[1]))
            cur = p3
    return pts


def area(p):
    return sum(p[i][0] * p[i - 1][1] - p[i - 1][0] * p[i][1] for i in range(len(p))) / 2


def inside(pt, poly):
    x, y = pt; c = False
    for i in range(len(poly)):
        (x1, y1), (x2, y2) = poly[i], poly[i - 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            c = not c
    return c


def dstr(sp, ox, oy):
    f = lambda v: ('%.2f' % v).rstrip('0').rstrip('.')
    parts = []
    for c, n in sp:
        xy = [f(n[i] - ox) + ' ' + f(n[i + 1] - oy) for i in range(0, len(n), 2)]
        parts.append(c + ' '.join(xy))
    return ' '.join(parts) + 'Z'


def main(pdf):
    os.makedirs(OUT, exist_ok=True)
    tmp = tempfile.mkdtemp()
    svg = os.path.join(tmp, 'logo.svg')
    subprocess.run(['pdftocairo', '-svg', pdf, svg], check=True)
    root = ET.parse(svg).getroot()
    # solo i tracciati figli diretti della pagina: sono la versione bianco su nero (le altre stanno nei gruppi)
    paths = [(e.get('fill'), e.get('d')) for e in root if e.tag == NS + 'path']
    box = next(subpaths(d)[0] for f, d in paths if COL.get(f) == 'k')
    bx = [n for c, n in box if c in 'ML']
    x0, y0 = min(p[0] for p in bx), min(p[1] for p in bx)
    x1, y1 = max(p[0] for p in bx), max(p[1] for p in bx)

    shapes = []
    for f, d in paths:
        c = COL.get(f)
        if c not in ('w', 'r', 'b'):
            continue
        sps = subpaths(d)
        polys = [flat(s) for s in sps]
        # profondità di annidamento: pari = contorno, dispari = foro del contorno più piccolo che lo contiene
        depth = [sum(1 for j, q in enumerate(polys) if j != i and inside(p[0], q)) for i, p in enumerate(polys)]
        outers = [i for i in range(len(sps)) if depth[i] % 2 == 0]
        for i in outers:
            holes = [j for j in range(len(sps)) if depth[j] % 2 == 1 and inside(polys[j][0], polys[i])
                     and min((abs(area(polys[k])) for k in outers if inside(polys[j][0], polys[k])), default=0) == abs(area(polys[i]))]
            shapes.append({'c': c, 'o': dstr(sps[i], x0, y0), 'h': [dstr(sps[j], x0, y0) for j in holes]})
    # la scritta (senza riquadro) per l'ingombro degli SVG
    allp = [pt for f, d in paths if COL.get(f) in ('w', 'r', 'b') for s in subpaths(d) for c, n in s for pt in zip(n[0::2], n[1::2])]
    wx0, wy0 = min(p[0] for p in allp) - x0, min(p[1] for p in allp) - y0
    wx1, wy1 = max(p[0] for p in allp) - x0, max(p[1] for p in allp) - y0
    W, H = x1 - x0, y1 - y0
    data = {'box': [round(W, 2), round(H, 2)], 'word': [round(v, 2) for v in (wx0, wy0, wx1, wy1)], 'shapes': shapes}
    with open(os.path.join(OUT, 'logo.json'), 'w') as fh:
        json.dump(data, fh, separators=(',', ':'))

    def svg_of(items, vb):
        body = ''.join('<path fill="%s" fill-rule="evenodd" d="%s"/>' % (fill, ' '.join([s['o']] + s['h'])) for fill, s in items)
        return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="%s">%s</svg>\n' % (' '.join(('%.1f' % v) for v in vb), body)
    m = 2
    for name, ink in (('logo-nero.svg', '#131317'), ('logo-bianco.svg', '#ffffff')):
        word = [(ink if s['c'] == 'w' else HEX[s['c']], s) for s in shapes]
        with open(os.path.join(OUT, name), 'w') as fh:
            fh.write(svg_of(word, (wx0 - m, wy0 - m, wx1 - wx0 + 2 * m, wy1 - wy0 + 2 * m)))
    rings = [(HEX[s['c']], s) for s in shapes if s['c'] in 'rb']
    rp = [float(v) for fill, s in rings for v in re.findall(r'-?\d+\.?\d*', s['o'])]
    rx0, rx1, ry0, ry1 = min(rp[0::2]), max(rp[0::2]), min(rp[1::2]), max(rp[1::2])
    side = max(rx1 - rx0, ry1 - ry0) + 2 * m
    cx, cy = (rx0 + rx1) / 2, (ry0 + ry1) / 2
    with open(os.path.join(OUT, 'anelli.svg'), 'w') as fh:
        fh.write(svg_of(rings, (cx - side / 2, cy - side / 2, side, side)))

    # insegna: il riquadro bianco su nero rasterizzato dal PDF, 2048 px di larghezza
    dpi = 72 * 2048 / W
    png = os.path.join(tmp, 'insegna')
    s = dpi / 72
    subprocess.run(['pdftoppm', '-r', '%.3f' % dpi, '-png', '-singlefile', '-x', str(round(x0 * s)), '-y', str(round(y0 * s)),
                    '-W', '2048', '-H', str(round(H * s)), pdf, png], check=True)
    im = Image.open(png + '.png').convert('RGB')
    im.save(os.path.join(OUT, 'insegna.webp'), quality=90, method=6)
    im.resize((1024, round(im.height / 2)), Image.LANCZOS).save(os.path.join(OUT, 'insegna-s.webp'), quality=90, method=6)
    print('riquadro %.1f×%.1f pt, %d forme, insegna %dx%d' % (W, H, len(shapes), im.width, im.height), file=sys.stderr)


if __name__ == '__main__':
    main(sys.argv[1])
