# OLLIE: skateboard che diventa la «I» del nome. La tavola copre lo schermo e il suo colore diventa il mondo. 5 secondi.
# uso: python -I ollie.py <cartella con comune.py> <cartella lavoro> <uscita> <LxA> <campioni> <fotogrammi>
import sys; KIT, B, usc, dim, camp, quali = sys.argv[1:7]; sys.path.append(KIT)
from comune import *
from mathutils import Matrix, Quaternion
import glob
sc = scena(); KV = []
C = dict(fondo=('#ff3417', '#2a26ff'), scritta=('#fff0d6', '#ffa3c6'), sotto=('#2a26ff', '#ff3417'), ruote=('#ffd52e', '#ffd52e'))
def due(nome):
    m = N(nome); v = m.val(0); KV.append(v); return m, v.outputs[0], m.mix(v.outputs[0], lin(C[nome][0]), lin(C[nome][1]))
m, k, c = due('fondo'); MF = m.tinta(c, .85, .42)
m, k, c = due('scritta'); ML = m.tinta(c, .35, m.op('ADD', .10, m.op('MULTIPLY', k, .24)), .3)
m, k, c = due('ruote'); MR = m.tinta(c, .35, .12, .4)
m, k, c = due('sotto'); X = m.xyz(m.coord()); ax = m.op('ABSOLUTE', X['X'])
fa = m.op('ADD', m.op('MULTIPLY', m.op('GREATER_THAN', ax, .98), m.op('LESS_THAN', ax, 1.10)), m.op('MULTIPLY', m.op('GREATER_THAN', ax, 1.22), m.op('LESS_THAN', ax, 1.58)))
on = m.op('FRACT', m.op('ADD', m.op('MULTIPLY', X['X'], 2.6), m.op('MULTIPLY', m.op('SINE', m.op('MULTIPLY', X['Y'], 6.2)), .30))); an = m.op('MULTIPLY', m.op('LESS_THAN', on, .5), m.op('LESS_THAN', ax, .80))
LS = m.val(.14); MS = m.tinta(m.mix(m.op('ADD', fa, m.op('MULTIPLY', an, k)), c, lin('#fff0d6')), .22, LS.outputs[0], .8)
MG = N('grip').tinta(lin('#17130f'), .95, .02); MA = N('acciaio').tinta(lin('#d9d9de'), .22, 0, metal=1); ME = N('perno').tinta(lin('#fff0d6'), .3, .1, .4)
LEGNI = [N('l%d' % i).tinta(lin(h), .5, .08) for i, h in enumerate(('#f0c890', '#ff8fbe', '#f0c890', '#ffd52e', '#f0c890'))]
FO = fondale(MF); FO.visible_diffuse = False      # niente riflesso colorato del fondo sulle lettere
TAV = bpy.data.objects.new('tavola', None); sc.collection.objects.link(TAV); TAV.rotation_mode = 'QUATERNION'
def strato(z0, z1, mat, rid=0):
    """foglio della tavola: contorno a 'popsicle', punte rialzate, incavo al centro"""
    nx, ny = 140, 20; xs = -2.05 * np.cos(np.linspace(0, math.pi, nx)); v = []; L_ = 2.05 - rid
    for z in (z0, z1):
        for x in xs:
            x = x * L_ / 2.05; q = max(0, abs(x) - (L_ - .62)) / .62; w = (.52 - rid) * max(0, 1 - q ** 2.4) ** (1 / 2.4) * (1 - .04 * (x / 2) ** 2); al = max(0, abs(x) - 1.32); zz = .40 * al ** 1.35
            for t in np.linspace(-1, 1, ny): v.append((x, t * w, z + zz + .05 * t * t * (1 - min(1, al * 1.6))))
    f = []; o = nx * ny; g = lambda i, j: i * ny + j
    for i in range(nx - 1):
        for j in range(ny - 1): f += [(g(i, j), g(i, j + 1), g(i + 1, j + 1), g(i + 1, j)), (o + g(i, j), o + g(i + 1, j), o + g(i + 1, j + 1), o + g(i, j + 1))]
        for j in (0, ny - 1): f.append((g(i, j), g(i + 1, j), o + g(i + 1, j), o + g(i, j)))
    ob = nuovo('strato', v, f, mat, TAV); md = ob.modifiers.new('e', 'EDGE_SPLIT'); md.split_angle = R(50); return ob
strato(0, .018, MS)
for i, w in enumerate(LEGNI): strato(.018 + i * .014, .032 + i * .014, w)
strato(.088, .098, MG)
def ruotato(ob, asse, loc): ob.rotation_euler = asse; ob.location = loc; return ob
for sx in (-1, 1):
    bpy.ops.mesh.primitive_cube_add(size=1); b = bpy.context.object; b.scale = (.46, .32, .06); b.location = (sx * 1.12, 0, -.03); b.data.materials.append(MA); b.parent = TAV; md = b.modifiers.new('b', 'BEVEL'); md.width = .02; md.segments = 3
    ruotato(riv('perno', curva([(.13, 0), (.14, .05), (.10, .12), (.09, .2)], 5), ME, TAV, 40), (R(180), 0, 0), (sx * 1.12, 0, -.05))
    ruotato(riv('ponte', curva([(.045, -.36), (.075, -.30), (.085, -.12), (.12, 0), (.085, .12), (.075, .30), (.045, .36)], 6), MA, TAV, 40), (R(90), 0, 0), (sx * 1.12, 0, -.30))
    for x_ in (-.14, .14): ruotato(riv('vite', [(.028, 0), (.028, .012), (.001, .014)], MA, TAV, 16), (R(180), 0, 0), (sx * 1.12 + x_, .11, -.058))
    for sy in (-1, 1):
        ruotato(riv('ruota', curva([(.08, -.12), (.15, -.12), (.19, -.09), (.205, 0), (.19, .09), (.15, .12), (.08, .12), (.075, .07), (.075, -.07), (.08, -.12)], 5), MR, TAV, 56, False), (R(90), 0, 0), (sx * 1.12, sy * .44, -.31))
        ruotato(riv('cuscin', [(.078, -.09), (.078, .09)], MA, TAV, 32), (R(90), 0, 0), (sx * 1.12, sy * .44, -.31))
L, KL = scritta('OLLIE', glob.glob(B + '/font/titolo.*')[0], ML, corpo=3, largo=8.5, estr=.24, smusso=.03, spazio=.09)
bpy.context.view_layer.update(); bb = [c_[1] for c_ in L[0][0].bound_box]; BASE = -min(bb) * KL; HL = (max(bb) - min(bb)) * KL; KT = HL / 4.1; wi = [ (max(c_[0] for c_ in o.bound_box) - min(c_[0] for c_ in o.bound_box)) * KL for o, _ in L]
print('altezza', HL, 'larghezze', wi, 'scala tavola', KT)
allarga = max(0, 1.08 * KT + .10 - wi[3]) / 2          # posto in piu' per la tavola al posto della I
area((-6, -8, 11), (0, 0, 2), 3.5, 3.5, 2100); area((9, -3, 5), (0, 0, 2), 1.5, 7, 520); area((-9, 0, 4), (0, 0, 2), 1.2, 6, 260); mondo(.34); cam = camera(50); resa(dim, camp)
Q = lambda x, y, z: Matrix((x, y, z)).transposed().to_quaternion()
PIEDI = Q((0, 0, 1), (1, 0, 0), (0, 1, 0)); CL, CO, A2 = 1.9, 2.5, 3.32
def posa(s):
    B_ = s >= CO
    for v in KV: v.outputs[0].default_value = float(B_)
    dist = (13.6 - .5 * fuori(0, 1.2, s, 3)) if not B_ else (12.4 + 1.1 * fuori(CO, 3.4, s, 3) - .45 * ss(3.4, 5.1, s)); ax = -.05 + .03 * s if not B_ else .07 - .035 * (s - CO)
    guarda(cam, (dist * ax, -dist, 2.5), (0, 0, 1.72)); bpy.context.view_layer.update(); M = cam.matrix_world.to_3x3(); av, su, ds = -M.col[2], M.col[1], M.col[0]; LS.outputs[0].default_value = .14
    TAV.scale = (KT,) * 3; hr = .515 * KT
    imb = lambda t: rot(0, molla(t, 2.4, 5) * 7, 0)
    def rot(rx, ry, rz): return Quaternion((0, 0, 1), R(rz)) @ Quaternion((0, 1, 0), R(ry)) @ Quaternion((1, 0, 0), R(rx))
    TA = .86
    if not B_:
        e = c01(-.05, TA, s); y = -2.1
        if s < TA: p = Vector((mix(-.5, 0, e), y, hr + 2.55 * (1 - e ** 2.2))); q = rot(-455 * (1 - e ** 1.25), 12 * (1 - e), mix(8, -20, e))
        else:
            h = s - TA; p = Vector((.16 * h, y, hr + .30 * abs(math.sin(h * 9)) * math.exp(-5.5 * h))); q = rot(0, 7 * math.sin(h * 9) * math.exp(-5 * h), -20 - 4 * ss(TA, CL, s))
        if s > CL:                                                                       # schiocco sulla coda, poi vola davanti alla camera
            a = c01(CL, CL + .13, s); b = mezzo(CL + .10, CO - .02, s); via = cam.location + av * 1.75 * KT; pq = Q(ds, -su, av)
            q = q @ Quaternion((0, 1, 0), R(-24 * math.sin(a * math.pi / 2))); p = p + Vector((0, 0, .5 * a)); p = p.lerp(via, b) + Vector((0, 0, 1.1 * math.sin(math.pi * b)))
            q = q.slerp(pq, b) @ Quaternion((1, 0, 0), R(360 * (b - 1) * (b > 0))) if b > 0 else q; LS.outputs[0].default_value = mix(.14, 1.0, ss(.6, 1, b))
        TAV.location, TAV.rotation_quaternion = p, q; TAV.hide_render = False
    else:
        t = c01(2.72, A2, s); h = s - A2; TAV.hide_render = s < 2.72
        z = HL / 2 + 6.5 * (1 - t ** 1.8) + (.42 * abs(math.sin(h * 8)) * math.exp(-5 * h) if h > 0 else 0); giro = 540 * (1 - fuori(2.72, 3.9, s, 3)) + 13 * math.sin((s - 3.9) * 1.5) * ss(3.7, 4.3, s)
        TAV.location = (L[3][1], .1, z); TAV.rotation_quaternion = Quaternion((0, 0, 1), R(giro)) @ Quaternion((0, 1, 0), R(9 * molla(h, 2, 4))) @ PIEDI
    for i, (o, hx) in enumerate(L):
        r = abs(i - 2) * .035; o.hide_render = B_ and i == 3
        if not B_:
            e = 1; salto = .55 * max(0, math.sin(math.pi * c01(TA + r, TA + r + .34, s))); g = 5 * molla(s - TA - r, 2.2, 5) * (1 if i % 2 else -1); x = hx; sq = 1 + .06 * molla(s - TA - r - .34, 3, 7)
            salto += .25 * max(0, math.sin(math.pi * c01(CL + .1 + r, CL + .36 + r, s)))
        else:
            r2 = abs(i - 3) * .05; e = rimb(CO - .07 + r2 * .6, CO + .36 + r2 * .6, s, 1.5); la = allarga * (-1 if i < 3 else 1) * rimb(A2 - .07 + r2 * .3, A2 + .3 + r2 * .3, s, 2.6); x = hx + la
            salto = .5 * max(0, math.sin(math.pi * c01(A2 + r2, A2 + .32 + r2, s))); g = 7 * molla(s - A2 - r2 * .6, 2.2, 5) * (-1 if i < 3 else 1); sq = 1
        o.location = (x, .35, BASE * sq - (1 - e) * (HL + .5) + salto); o.rotation_euler = (math.pi / 2, R(g), 0); o.scale = (KL * (2 - sq), KL * sq, KL)
gira(posa, usc, quali)
