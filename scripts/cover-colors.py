#!/usr/bin/env python3
# Colore di riferimento delle copertine (per player e card che prendono il colore del disco).
# Per ogni immagine: il colore predominante (k-means a 10 colori), con una spinta verso i colori pieni
# così un grigio che occupa poco non vince su un rosso; poi reso usabile come fondo, cambiando solo la luminosità
# finché il testo (nero o carta) arriva ad almeno 4.6:1.
# Uso: python3 scripts/cover-colors.py sites/<slug>/media/covers [--ink=#050203] [--paper=#e7e4e0]
# Stampa un JSON { "nome-file": { "bg": "#rrggbb", "fg": "ink" | "paper" } }.
import sys, json, colorsys, pathlib
from PIL import Image

args = dict(a.lstrip('-').split('=', 1) for a in sys.argv[2:] if '=' in a)
hexrgb = lambda h: tuple(int(h.lstrip('#')[i:i+2], 16) for i in (0, 2, 4))
INK, PAPER = hexrgb(args.get('ink', '#050203')), hexrgb(args.get('paper', '#e7e4e0'))

def lum(c):
    f = lambda v: (v/255)/12.92 if v/255 <= 0.03928 else ((v/255+0.055)/1.055)**2.4
    r, g, b = map(f, c); return 0.2126*r + 0.7152*g + 0.0722*b
def contrast(a, b):
    la, lb = sorted([lum(a), lum(b)], reverse=True); return (la+0.05)/(lb+0.05)
def ref(path):
    im = Image.open(path).convert('RGB').resize((160, 160))
    q = im.quantize(colors=10, method=Image.Quantize.FASTOCTREE, kmeans=4)
    pal = q.getpalette(); counts = q.getcolors(); tot = sum(n for n, _ in counts)
    best = None
    for n, i in counts:
        rgb = tuple(pal[i*3:i*3+3]); chroma = (max(rgb) - min(rgb)) / 255
        score = (n/tot) * (0.3 + chroma*1.6)
        if not best or score > best[0]: best = (score, rgb)
    return best[1]
def usable(rgb):
    h, l, s = colorsys.rgb_to_hls(*[v/255 for v in rgb])
    l = min(max(l, 0.06), 0.9)
    mk = lambda l: tuple(round(v*255) for v in colorsys.hls_to_rgb(h, min(max(l, 0), 1), s))
    c = mk(l)
    fg = INK if contrast(c, INK) >= contrast(c, PAPER) else PAPER
    while contrast(c, fg) < 4.6 and 0 <= l <= 1:
        l += 0.02 if fg == INK else -0.02; c = mk(l)
    return c, fg

out = {}
for f in sorted(pathlib.Path(sys.argv[1]).glob('*')):
    if f.suffix.lower() not in ('.webp', '.jpg', '.jpeg', '.png'): continue
    bg, fg = usable(ref(f))
    out[f.stem] = {'bg': '#%02x%02x%02x' % bg, 'fg': 'ink' if fg == INK else 'paper'}
print(json.dumps(out, indent=1))
