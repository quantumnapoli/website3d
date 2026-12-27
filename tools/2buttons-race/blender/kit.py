"""Scenografia del circuito: tribuna, box, portale, torre faro, pubblico, gomme. Uso: python3 kit.py CARTELLA [pezzo]"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
out = sys.argv[1]; only = sys.argv[2] if len(sys.argv) > 2 else None
random.seed(7)


def mats():
    return dict(
        con=mat('CONCRETE', (.32, .32, .33), .88), steel=mat('STEEL', (.10, .11, .13), .42, .85), white=mat('WHITE', (.72, .73, .74), .45, .1),
        seatA=mat('SEAT_A', (.02, .04, .55), .5), seatB=mat('SEAT_B', (.75, .03, .08), .5), roof=mat('ROOF', (.16, .17, .2), .5, .5),
        lamp=mat('LAMP', (1, 1, 1), .5, 0, (1, .93, .82), 6), glass=mat('GLASS', (.03, .04, .06), .06, .2), rubber=mat('RUBBER', (.02, .02, .022), .85),
        red=mat('RED', (.8, .03, .08), .45), blue=mat('BLUE', (.02, .05, .65), .45), floor=mat('FLOOR', (.42, .43, .45), .25), yellow=mat('YELLOW', (.85, .55, .03), .5))


def stand():
    """Tribuna: modulo di 10 m, fronte in y=0, sale verso +y."""
    reset(40); world((.02, .025, .04), 1); M = mats(); b = Builder()
    T, D, R, B, L = 14, .85, .42, 2.4, 10.0
    b.grid((-L/2, 0, 0), (L, 0, 0), (0, 0, B), M['con'], 1.0)
    for k in range(T):
        y, z = k * D, B + k * R
        b.grid((-L/2, y, z), (L, 0, 0), (0, D, 0), M['con'], 1.0)
        b.grid((-L/2, y + D, z), (L, 0, 0), (0, 0, R), M['con'], 1.0)
        for i in range(20):
            x = -L/2 + .25 + i * .5
            if 9 <= i <= 10: continue                                  # scala centrale
            s = M['seatB'] if (i + k) % 9 == 0 or (k == 7 and i % 2) else M['seatA']
            b.poly([(x-.21, y+.42, z+.42), (x+.21, y+.42, z+.42), (x+.21, y+.78, z+.40), (x-.21, y+.78, z+.40)], s)
            b.poly([(x-.21, y+.78, z+.40), (x+.21, y+.78, z+.40), (x+.21, y+.84, z+.80), (x-.21, y+.84, z+.80)], s)
        for j in range(3):                                             # gradini della scala
            b.box((-.45, y + j * D / 3, z), (.45, y + D / 3 * (j + 1), z + R * (j + 1) / 4), M['con'])
    H = B + T * R; DD = T * D
    b.box((-L/2, DD, 0), (L/2, DD + .3, H + 5.2), M['con'], 1.2)
    for x in (-L/2 + .06, L/2 - .06): b.tube((x, .08, B), (x, .08, B + 1.05), .03, M['white'])
    for h in (.55, 1.05): b.tube((-L/2, .08, B + h), (L/2, .08, B + h), .025, M['white'])
    # copertura a sbalzo: travi reticolari, lamiera grecata, fila di fari sul bordo
    zr = H + 5.0
    for x in (-L/2 + .5, L/2 - .5):
        b.truss((x, DD, zr + .3), (x, -2.6, zr + 1.5), .35, .8, M['steel'], .06, .035, 1.4)
        b.tube((x, DD + .3, zr - 2.6), (x, DD - 5, zr + .5), .07, M['steel'])
    n = 25
    for i in range(n):
        x0, x1 = -L/2 + L * i / n, -L/2 + L * (i + 1) / n; dz = .07 if i % 2 else 0
        b.grid((x0, DD, zr + .85 + dz), (x1 - x0, 0, 0), (0, -DD - 2.8, 1.2), M['roof'], 2.0)
    b.box((-L/2, -2.95, zr + 1.75), (L/2, -2.8, zr + 2.3), M['white'])
    for i in range(5):
        x = -4 + i * 2
        b.box((x - .55, -2.4, zr + 1.35), (x + .55, -2.0, zr + 1.5), M['lamp'])
        area((x, -2.2, zr + 1.2), .9, 420, rot=(math.radians(28), 0, 0))
        b.box((x - .5, DD - 4.6, zr + .75), (x + .5, DD - 4.35, zr + .82), M['lamp'])
        area((x, DD - 4.5, zr + .6), .8, 170)
    o = b.build('stand')
    # i vicini del modulo evitano che i bordi risultino più scuri
    dup = []
    for dx in (-L, L):
        d = o.copy(); d.location.x = dx; bpy.context.scene.collection.objects.link(d); dup.append(d)
        for l in [l for l in bpy.data.objects if l.type == 'LIGHT' and abs(l.location.x) < 5.1]:
            c = l.copy(); c.location.x += dx; bpy.context.scene.collection.objects.link(c)
    bake_vertex(o, .22); return [o]


def pit():
    """Box: modulo di 12 m, fronte in y=0 (verso la corsia), profondo 11 m, piano superiore vetrato."""
    reset(48); world((.02, .025, .04), 1); M = mats(); b = Builder(); W, D, H = 12.0, 11.0, 4.4
    b.grid((-W/2, 0, .02), (W, 0, 0), (0, D, 0), M['floor'], .8)
    b.grid((-W/2, D, 0), (W, 0, 0), (0, 0, H), M['white'], .8)
    for x in (-W/2 + .15, W/2 - .15): b.grid((x, 0, 0), (0, D, 0), (0, 0, H), M['white'], .8)
    b.grid((-W/2, D, H), (W, 0, 0), (0, -D, 0), M['roof'], .8)
    b.box((-W/2, -.25, 0), (-W/2 + .3, .2, H + 1.6), M['steel'], 1.2); b.box((W/2 - .3, -.25, 0), (W/2, .2, H + 1.6), M['steel'], 1.2)
    b.box((-W/2, -.2, H), (W/2, .3, H + 1.6), M['steel'], 1.2)
    for z, c in ((1.1, 'red'), (1.25, 'blue')): b.box((-W/2 + .3, D - .06, z), (W/2 - .3, D - .02, z + .12), M[c])
    for x in (-3.6, 0, 3.6):
        for y in (2.4, 6.6):
            b.box((x - .9, y - .09, H - .16), (x + .9, y + .09, H - .08), M['lamp']); area((x, y, H - .2), 1.7, 95, (1, .97, .92), size_y=.2)
    # attrezzature: carrelli, scaffale gomme, banco, monitor, cavalletti
    for x, c in ((-4.8, 'red'), (-3.7, 'red'), (4.6, 'blue')):
        b.box((x - .45, D - .9, .12), (x + .45, D - .3, 1.15), M[c]); b.box((x - .47, D - .92, 1.15), (x + .47, D - .28, 1.2), M['steel'])
        for k in range(5): b.box((x - .4, D - .93, .25 + k * .18), (x + .4, D - .905, .27 + k * .18), M['steel'])
    b.box((-2.4, D - .8, .85), (2.6, D - .2, .92), M['steel'])
    for x in (-2.2, 2.4): b.box((x, D - .7, 0), (x + .08, D - .3, .85), M['steel'])
    for x in (-1.5, -.1, 1.3): b.box((x - .5, D - .35, 1.6), (x + .5, D - .3, 2.2), M['glass'])
    def tyre(x, y, z, ax=0):
        n, k, r, t = 14, 5, .33, .13; base = len(b.v); s = b.slot(M['rubber'])
        for i in range(n):
            a = i / n * math.tau
            for j in range(k):
                c = j / k * math.tau; rr = r - .12 + math.cos(c) * .1; h = math.sin(c) * t
                p = (math.cos(a) * rr, h, math.sin(a) * rr) if ax else (math.cos(a) * rr, math.sin(a) * rr, h)
                b.v.append((x + p[0], y + p[1], z + p[2]))
        for i in range(n):
            for j in range(k):
                q = lambda u, w: base + (u % n) * k + w % k
                b.f.append((q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1))); b.m.append(s)
    for y in (6.2, 7.0, 7.8, 8.6):
        for z in (.4, 1.15): tyre(W/2 - .7, y, z, 0 if False else 1)
    for z in (.3, 1.05): b.box((W/2 - 1.1, 5.8, z - .3), (W/2 - .3, 9.0, z - .27), M['steel'])
    for k in range(4): tyre(-W/2 + .9, 4.2, .13 + k * .26); tyre(-W/2 + .9, 5.0, .13 + k * .26)
    # piano superiore: terrazza, vetrata, tetto con sbalzo
    z0 = H + 1.6
    b.grid((-W/2, 0, z0), (W, 0, 0), (0, 3, 0), M['con'], 1.5)
    for h in (.5, 1.0): b.tube((-W/2, -.1, z0 + h), (W/2, -.1, z0 + h), .025, M['white'])
    for i in range(7): b.tube((-W/2 + i * 2, -.1, z0), (-W/2 + i * 2, -.1, z0 + 1), .025, M['white'])
    b.grid((-W/2, 3, z0), (W, 0, 0), (0, 0, 2.9), M['glass'], 2)
    for i in range(7): b.box((-W/2 + i * 2 - .05, 2.9, z0), (-W/2 + i * 2 + .05, 3.02, z0 + 2.9), M['steel'])
    b.box((-W/2, 2.95, z0 + 1.05), (W/2, 3.0, z0 + 1.1), M['steel'])
    b.box((-W/2, -1.2, z0 + 2.9), (W/2, D, z0 + 3.2), M['white'], 1.5)
    b.box((-W/2, -1.24, z0 + 2.98), (W/2, -1.2, z0 + 3.1), M['lamp'])
    for x in (-3, 3): area((x, 1.2, z0 + 2.8), 1.5, 60)
    b.grid((W/2, D, 0), (-W, 0, 0), (0, 0, z0 + 2.9), M['con'], 2.5)
    o = b.build('pit'); bake_vertex(o, .3, 3); return [o]


def gantry():
    """Portale: campata 27,6 m (asse y), senso di marcia +x. Il pannello pubblicitario resta nel sito."""
    reset(32); world((.02, .025, .04), 1); M = mats(); b = Builder(); S = 13.8
    for s in (-1, 1):
        b.truss((0, s * S, 0), (0, s * S, 9.9), .9, .9, M['steel'], .07, .035, 1.0)
        b.box((-.8, s * S - .8, 0), (.8, s * S + .8, .35), M['con'], .8)
    for z in (4.75, 9.65): b.truss((0, -S, z), (0, S, z), .9, .5, M['steel'], .06, .03, 1.15)
    b.box((.62, -S, 4.55), (1.35, S, 4.6), M['steel'], 1.5)
    for h in (.5, 1.0): b.tube((1.35, -S, 4.6 + h), (1.35, S, 4.6 + h), .02, M['white'])
    for i in range(15): b.tube((1.35, -S + i * 2 * S / 14, 4.6), (1.35, -S + i * 2 * S / 14, 5.6), .02, M['white'])
    for i in range(8):
        y = -S + 2 + i * (2 * S - 4) / 7
        b.tube((-.4, y, 4.6), (-1.1, y, 4.45), .03, M['steel']); b.box((-1.35, y - .28, 4.32), (-1.0, y + .28, 4.46), M['steel'], skip='d')
        b.poly([(-1.33, y - .26, 4.33), (-1.33, y + .26, 4.33), (-1.02, y + .26, 4.33), (-1.02, y - .26, 4.33)], M['lamp'])
        area((-1.17, y, 4.2), .4, 120)
    g = Builder(); g.grid((-14, -16, 0), (28, 0, 0), (0, 32, 0), M['con'], 40); g.build('terra')
    o = b.build('gantry'); bake_vertex(o, .3); return [o]


def tower():
    reset(24); world((.02, .025, .04), 1); M = mats(); b = Builder()
    b.box((-1.1, -1.1, 0), (1.1, 1.1, .8), M['con'], 1.1)
    b.truss((0, 0, .8), (0, 0, 29), 1.0, 1.0, M['steel'], .08, .04, 1.5)
    for r in range(4):
        z = 29 + r * .95
        b.box((-3.4, -.08, z - .06), (3.4, .08, z + .06), M['steel'])
        for i in range(6):
            x = -2.9 + i * 1.16
            b.box((x - .42, .1, z - .36), (x + .42, .42, z + .36), M['steel'], skip='b')
            b.poly([(x + .38, .43, z - .32), (x - .38, .43, z - .32), (x - .38, .36, z + .32), (x + .38, .36, z + .32)], M['lamp'])
    for x in (-3.4, 0, 3.4): b.box((x - .06, -.1, 28.6), (x + .06, .0, 32.4), M['steel'])
    b.box((-2, -1.2, 28.2), (2, -.2, 28.26), M['steel'])
    area((0, 1.2, 30.5), 5, 900, rot=(math.radians(75), 0, 0))
    o = b.build('tower'); bake_vertex(o, .25); return [o]


def small():
    """Pezzi piccoli istanziati: persona seduta, pila di gomme."""
    reset(16); M = mats(); b = Builder()
    skin, shirt, trs = mat('SKIN', (.62, .40, .29), .7), mat('SHIRT', (1, 1, 1), .8), mat('TROUSERS', (.05, .06, .1), .9)
    b.box((-.17, -.1, .42), (.17, .12, .98), shirt, skip='d'); b.box((-.16, -.5, .34), (.16, .1, .5), trs); b.box((-.15, -.52, 0), (.15, -.38, .4), trs, skip='d')
    base = len(b.v); n = 7
    for j in range(5):
        a = j / 4 * math.pi
        for i in range(n): t = i / n * math.tau; b.v.append((math.sin(a) * .115 * math.cos(t), math.sin(a) * .125 * math.sin(t), 1.17 - math.cos(a) * .15))
    s = b.slot(skin)
    for j in range(4):
        for i in range(n): b.f.append((base + j*n + i, base + j*n + (i+1) % n, base + (j+1)*n + (i+1) % n, base + (j+1)*n + i)); b.m.append(s)
    for q in (-1, 1): b.box((q * .24 - .045, -.06, .60), (q * .24 + .045, .06, 1.42), shirt); b.box((q * .24 - .04, -.05, 1.42), (q * .24 + .04, .05, 1.54), skin)
    p = b.build('person')
    t = Builder(); r = random.Random(3)
    for k in range(4):
        n, kk = 16, 6; base = len(t.v); m = M['rubber'] if k != 3 else M['white']; s = t.slot(m); ox, oy = r.uniform(-.03, .03), r.uniform(-.03, .03)
        for i in range(n):
            a = i / n * math.tau
            for j in range(kk): c = j / kk * math.tau; rr = .26 + math.cos(c) * .1; t.v.append((ox + math.cos(a) * rr, oy + math.sin(a) * rr, .13 + k * .25 + math.sin(c) * .125))
        for i in range(n):
            for j in range(kk):
                q = lambda u, w: base + (u % n) * kk + w % kk
                t.f.append((q(i, j), q(i+1, j), q(i+1, j+1), q(i, j+1))); t.m.append(s)
    g = t.build('tyres', True); bake_vertex(g, 0); bake_vertex(p, 0); return [p, g]


for name, fn in dict(stand=stand, pit=pit, gantry=gantry, tower=tower, small=small).items():
    if only and name != only: continue
    export(fn(), os.path.join(out, f'{name}.glb'))
