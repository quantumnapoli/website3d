# ATTIMO: orologio da polso che si apre a strati in volo. Il fondo cambia colore con un cerchio che parte dal quadrante. 5 secondi.
# uso: python -I attimo.py <cartella con comune.py> <cartella lavoro> <uscita> <LxA> <campioni> <fotogrammi>
import sys; KIT, B, usc, dim, camp, quali = sys.argv[1:7]; sys.path.append(KIT)
from comune import *
sc = scena(); CELESTE, VINO, ARANCIO, PANNA = '#6fbcff', '#5c0a2e', '#ff5a26', '#fff1dc'
ONDA = []                                        # raggio del cerchio di colore, condiviso dai materiali che cambiano
CZ = 2.35
def onda(m, morbido=.002):
    x = m.xyz(m.n.new('ShaderNodeTexCoord').outputs['Camera']); r = m.op('DIVIDE', m.op('SQRT', m.op('ADD', m.op('MULTIPLY', x['X'], x['X']), m.op('MULTIPLY', x['Y'], x['Y']))), x['Z'])   # cerchio perfetto visto dalla camera
    v = m.val(0); ONDA.append(v)
    return m.op('SUBTRACT', 1, m.liscio(m.op('SUBTRACT', r, v.outputs[0]), 0, morbido))
m = N('fondo'); k = onda(m); MF = m.tinta(m.mix(k, lin(CELESTE), lin(VINO)), .9, m.op('SUBTRACT', .5, m.op('MULTIPLY', k, .1)))
m = N('scritta'); k = onda(m); ML = m.tinta(m.mix(k, lin(VINO), lin(CELESTE)), .3, m.op('MULTIPLY', k, .22), .4)
KC = []
m = N('pelle'); v = m.val(0); KC.append(v); no = m.n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 34; no.inputs['Detail'].default_value = 5; m.l.new(m.coord(), no.inputs['Vector']); bu = m.n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .22; bu.inputs['Distance'].default_value = .02; m.l.new(no.outputs[0], bu.inputs['Height']); m.l.new(bu.outputs[0], m.p.inputs['Normal'])
MP = m.tinta(m.mix(v.outputs[0], lin(VINO), lin(ARANCIO)), .62, .05, 0)
m = N('filo'); v = m.val(0); KC.append(v); MFI = m.tinta(m.mix(v.outputs[0], lin(ARANCIO), lin(PANNA)), .6, .1)
def metallo(n, h, r): return N(n).tinta(lin(h), r, 0, metal=1)
AC, SA, OT, OC, SC = metallo('acciaio', '#e4e6ea', .13), metallo('satinato', '#c9ccd2', .34), metallo('ottone', '#f2c063', .22), metallo('oro', '#ffd98a', .14), metallo('scuro', '#33343c', .3)
QU = N('quadrante').tinta(lin(PANNA), .38, .06, .5); IN = N('indici').tinta(lin(VINO), .25, .02, .6); SE = N('secondi').tinta(lin(ARANCIO), .3, .25, .4)
m = N('rubino'); RU = m.tinta(lin('#ff1f57'), .08, .25, 1)
m = N('vetro'); tr = m.n.new('ShaderNodeBsdfTransparent'); gl = m.n.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .02; lw = m.n.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = .28; mx = m.n.new('ShaderNodeMixShader')
m.l.new(m.op('MULTIPLY', lw.outputs['Fresnel'], .75), mx.inputs[0]); m.l.new(tr.outputs[0], mx.inputs[1]); m.l.new(gl.outputs[0], mx.inputs[2]); m.l.new(mx.outputs[0], m.n['Material Output'].inputs['Surface']); VE = m.m
FO = fondale(MF); FO.visible_diffuse = False
O = bpy.data.objects.new('orologio', None); sc.collection.objects.link(O); O.rotation_mode = 'XYZ'
ST = {}
def strato(n):
    e = bpy.data.objects.new(n, None); sc.collection.objects.link(e); e.parent = O; ST[n] = e; return e
def metti(o, x=0, y=0, z=0, rz=0): o.location = (x, y, z); o.rotation_euler = (0, 0, rz); return o
def spig(o, a=35): md = o.modifiers.new('e', 'EDGE_SPLIT'); md.split_angle = R(a); return o
def smusso(o, w=.006): md = o.modifiers.new('b', 'BEVEL'); md.width = w; md.segments = 2; md.limit_method = 'ANGLE'; md.angle_limit = R(40); return o
def lastra(nome, esterno, fori, h, m, padre, z=0, w=.006):
    """piastra piana con fori, dal contorno 2D"""
    c = bpy.data.curves.new(nome, 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = h / 2 - w; c.bevel_depth = w; c.bevel_resolution = 2; c.materials.append(m)
    for pts in [esterno] + list(fori):
        s = c.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = True
        for q, p in zip(s.points, pts): q.co = (p[0], p[1], 0, 1)
    o = bpy.data.objects.new(nome, c); sc.collection.objects.link(o); o.parent = padre; o.location.z = z; return o
def cer(r, x=0, y=0, n=48): return [(x + r * math.cos(t), y + r * math.sin(t)) for t in np.arange(n) / n * math.tau]
def ruota(nome, r, denti, razze, h, m, padre, x, y, z):
    pts = []; p = math.tau / denti; d = r * p * .55
    for i in range(denti):
        a = i * p
        for da, rr in ((-.5, r - d), (-.26, r - d), (-.12, r), (.12, r), (.26, r - d)): pts.append(((rr) * math.cos(a + da * p), rr * math.sin(a + da * p)))
    fori = []
    if razze:
        re, ri = r * .76, r * .26; g = .10
        for i in range(razze):
            a0, a1 = (i + g) * math.tau / razze, (i + 1 - g) * math.tau / razze; gi = .24; b0, b1 = (i + gi) * math.tau / razze, (i + 1 - gi) * math.tau / razze
            fori.append([(re * math.cos(t), re * math.sin(t)) for t in np.linspace(a0, a1, 14)] + [(ri * math.cos(t), ri * math.sin(t)) for t in np.linspace(b1, b0, 8)])
    e = bpy.data.objects.new(nome, None); sc.collection.objects.link(e); e.parent = padre; e.location = (x, y, z)
    lastra(nome, pts, fori, h, m, e); riv('pig', [(r * .2, -.06), (r * .2, .06)], AC, e, 24); riv('per', [(.022, -.13), (.022, .06), (.012, .08)], AC, e, 16); return e
def rubino(padre, x, y, z, r=.05):
    metti(riv('cast', curva([(r * 1.55, -.01), (r * 1.55, .012), (r * 1.2, .016), (r, .004)], 4), OC, padre, 32), x, y, z); metti(riv('rub', curva([(r, 0), (r * .96, .014), (r * .5, .02), (.012, .012)], 4), RU, padre, 28), x, y, z)
def vite(padre, x, y, z, r=.05, a=.4):
    metti(riv('vit', [(r, -.03), (r, .012), (r * .86, .022)], AC, padre, 28), x, y, z); bpy.ops.mesh.primitive_cube_add(size=1); t = bpy.context.object; t.scale = (r * 1.7, r * .22, .012); t.location = (x, y, z + .018); t.rotation_euler = (0, 0, a); t.data.materials.append(SC); t.parent = padre
# --- vetro e lunetta
e = strato('vetro'); riv('vetro', curva([(1.02, -.03), (1.03, .02), (.99, .06), (.7, .085), (.3, .097), (.02, .10)], 6) + [(.02, .065), (.5, .058), (.95, .02), (1.0, -.03)], VE, e, 160).visible_shadow = False
e = strato('lunetta'); spig(riv('lun', curva([(1.03, -.05), (1.03, .06), (1.06, .085), (1.13, .07), (1.22, .0), (1.245, -.06)], 6) + [(1.245, -.09), (1.03, -.09), (1.03, -.05)], AC, e, 200, False), 50)
# --- lancette
e = strato('lancette'); LA = []
def lanc(nome, L_, w, m, z, coda=.16, fessura=True):
    g = bpy.data.objects.new(nome, None); sc.collection.objects.link(g); g.parent = e; g.location.z = z
    est = [(-w * .55, -coda), (w * .55, -coda), (w, L_ * .62), (w * .12, L_), (-w * .12, L_), (-w, L_ * .62)]
    lastra(nome, est, [], .016, m, g, 0, .004); riv('moz', [(w * 1.7, -.012), (w * 1.7, .012), (w * 1.5, .016)], m, g, 40); LA.append(g); return g
lanc('ore', .56, .040, IN, .0); lanc('min', .86, .032, IN, .03); lanc('sec', .93, .011, SE, .058, .28); riv('perno', curva([(.035, 0), (.035, .075), (.02, .085), (.002, .087)], 4), AC, e, 28)
# --- quadrante
e = strato('quadrante'); riv('qua', [(1.0, -.03), (1.0, .0), (.99, .006), (.02, .006)], QU, e, 160)
riv('anello', [(.60, .0062), (.60, .0085), (.594, .0085), (.594, .0062)], IN, e, 160, False)
for i in range(60):
    a = i / 60 * math.tau; q = i % 5 == 0; bpy.ops.mesh.primitive_cube_add(size=1); t = bpy.context.object; r0, r1 = (.72, .93) if q else (.90, .935)
    t.scale = ((.045 if i % 15 else .06) if q else .008, r1 - r0, .036 if q else .008); t.location = (math.sin(a) * (r0 + r1) / 2, math.cos(a) * (r0 + r1) / 2, .012 if q else .008); t.rotation_euler = (0, 0, -a); t.data.materials.append(IN); t.parent = e
    if q: smusso(t, .006)
# --- cassa, anse e corona
e = strato('cassa'); spig(riv('cas', curva([(1.03, -.10), (1.03, .14), (1.12, .16), (1.24, .12), (1.29, .0), (1.24, -.16), (1.14, -.22)], 7) + [(1.02, -.22), (1.03, -.10)], AC, e, 200, False), 50)
for sy in (-1, 1):
    for sx in (-1, 1):
        o = lastra('ansa', [(1.0, -.13), (1.30, -.12), (1.52, -.22), (1.62, -.36), (1.60, -.42), (1.50, -.40), (1.30, -.24), (1.0, -.20)], [], .17, AC, e, 0, .022); o.rotation_euler = (R(90), 0, R(90 * sy)); o.location = (sx * .66, 0, 0)
    b = riv('barra', [(.035, -.62), (.035, .62)], AC, e, 20); b.rotation_euler = (0, R(90), 0); b.location = (0, sy * 1.50, -.30)
CR = bpy.data.objects.new('cor', None); sc.collection.objects.link(CR); CR.parent = e; CR.location = (1.27, 0, -.03); CR.rotation_euler = (0, R(90), 0)
pts = []
for i in range(36):
    for da, rr in ((0, .150), (.35, .150), (.5, .134), (.85, .134)): a = (i + da) / 36 * math.tau; pts.append((rr * math.cos(a), rr * math.sin(a)))
lastra('corona', pts, [], .16, AC, CR, .12, .008); riv('gambo', [(.06, -.1), (.06, .1)], AC, CR, 24); riv('tappo', curva([(.11, .19), (.10, .215), (.05, .225), (.002, .226)], 4), IN, CR, 40)
# --- cinturino: due fasce curve con cucitura
e = strato('cinturino')
for sy in (-1, 1):
    n = 60; v = []; asse = []
    for i in range(n):
        u = i / (n - 1); s = u * 2.9; a = min(1, s / 2.2) * 1.32; pa = asse[-1] if asse else np.array((1.38, -.27)); asse.append(pa + (np.array((math.cos(a * .95), -math.sin(a * .95))) * (2.9 / (n - 1)) if i else 0))
    for i in range(n):
        u = i / (n - 1); d = asse[min(i + 1, n - 1)] - asse[max(i - 1, 0)]; d /= np.linalg.norm(d); no_ = np.array((-d[1], d[0])); w = mix(.575, .47, u); sp = .055 + .05 * math.exp(-(u * 5) ** 2)
        for t in np.linspace(0, math.tau, 28, endpoint=False):
            cx, cy_ = math.copysign(abs(math.cos(t)) ** .28, math.cos(t)), math.copysign(abs(math.sin(t)) ** .55, math.sin(t)); q = asse[i] + no_ * cy_ * sp; v.append((cx * w, sy * q[0], q[1]))
    f = [(i * 28 + k, i * 28 + (k + 1) % 28, (i + 1) * 28 + (k + 1) % 28, (i + 1) * 28 + k) for i in range(n - 1) for k in range(28)] + [tuple(range(28)), tuple(range((n - 1) * 28, n * 28))]
    nuovo('fascia', v, f, MP, e)
    for i in range(3, n - 2):
        d = asse[i + 1] - asse[i - 1]; an = math.atan2(d[1], d[0]); d /= np.linalg.norm(d); no_ = np.array((-d[1], d[0])); w = mix(.56, .47, i / (n - 1)) - .07; q = asse[i] + no_ * (.057 + .05 * math.exp(-(i / (n - 1) * 5) ** 2))
        for sx in (-1, 1):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=10, ring_count=6); t = bpy.context.object; t.scale = (.011, .019, .009); t.location = (sx * w, sy * q[0], q[1]); t.rotation_euler = (sy * an, 0, 0); t.data.materials.append(MFI); t.parent = e
# --- movimento: piastra, treno di ingranaggi, bilanciere, massa oscillante
e = strato('piastra'); lastra('pia', cer(.98, n=120), [cer(.17, .48, -.42), cer(.10, -.1, -.55), cer(.12, -.55, -.35), cer(.09, .1, .6)], .05, SA, e, 0, .008)
for x, y in ((.85, .1), (-.85, .15), (.05, .88), (-.3, -.85), (.75, -.6)): vite(e, x, y, .03, .05, x * 3)
for x, y in ((-.42, .40), (.18, .10), (.52, .46), (-.12, -.33)): rubino(e, x, y, .03, .045)
e = strato('ruote'); RT = []
for nome, r, de, ra, x, y, z, vel in (('bar', .40, 64, 5, -.42, .40, .02, .5), ('cen', .33, 54, 5, .235, .155, .06, -.62), ('ter', .24, 40, 4, .66, .53, .02, .9), ('qua', .27, 44, 4, -.13, -.33, .02, .8), ('sca', .17, 20, 4, -.52, -.52, .07, -1.6)):
    RT.append((ruota(nome, r, de, ra, .035, OT if nome != 'sca' else AC, e, x, y, z), vel))
BI = bpy.data.objects.new('bil', None); sc.collection.objects.link(BI); BI.parent = e; BI.location = (.42, -.46, .05)
riv('cerch', [(.34, -.025), (.34, .025), (.295, .025), (.295, -.025), (.34, -.025)], OC, BI, 100, False)
for a in (0, 90): o = lastra('br', [(-.30, -.018), (.30, -.018), (.30, .018), (-.30, .018)], [], .02, OC, BI, 0, .003); o.rotation_euler = (0, 0, R(a))
for i in range(8): a = i / 8 * math.tau + .4; o = riv('pes', [(.022, -.02), (.022, .02)], AC, BI, 14); o.location = (.345 * math.cos(a), .345 * math.sin(a), 0); o.rotation_euler = (0, R(90), a)
c = bpy.data.curves.new('spir', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .0045; c.materials.append(IN); s_ = c.splines.new('POLY'); s_.points.add(399)
for i, q in enumerate(s_.points): t = i / 399; a = t * math.tau * 6; r = .03 + .19 * t; q.co = (r * math.cos(a), r * math.sin(a), .035, 1)
o = bpy.data.objects.new('spir', c); sc.collection.objects.link(o); o.parent = BI
e = strato('ponti')
def ponte(a, b, w0, w1):
    a, b = np.array(a), np.array(b); d = b - a; an = math.atan2(d[1], d[0]); P = [(a[0] + w0 * math.cos(t), a[1] + w0 * math.sin(t)) for t in np.linspace(an + math.pi / 2 + .25, an + math.pi * 1.5 - .25, 20)] + [(b[0] + w1 * math.cos(t), b[1] + w1 * math.sin(t)) for t in np.linspace(an - math.pi / 2 - .25, an + math.pi / 2 + .25, 20)]
    lastra('ponte', P, [], .05, SA, e, 0, .010)
ponte((-.62, .62), (.10, .14), .17, .10); ponte((.80, .28), (.62, .56), .12, .13); ponte((.86, -.36), (.42, -.46), .11, .09); ponte((-.80, -.18), (-.13, -.33), .12, .09)
for x, y in ((-.42, .47), (.10, .14), (.62, .56), (.42, -.46), (-.13, -.33)): rubino(e, x, y, .026, .042)
for x, y in ((-.68, .66), (.84, .24), (.86, -.36), (-.80, -.18)): vite(e, x, y, .027, .045, y * 4)
RO = strato('massa')
ar = [(.93 * math.cos(t), .93 * math.sin(t)) for t in np.linspace(math.pi, math.tau, 60)] + [(.80, .06), (.62, -.02)] + [(.55 * math.cos(t), .55 * math.sin(t)) for t in np.linspace(-.12, -1.2, 14)] + [(.13, -.10), (.13, .04), (.05, .12), (-.05, .12), (-.13, .04), (-.13, -.10)] + [(.55 * math.cos(t), .55 * math.sin(t)) for t in np.linspace(math.pi + 1.2, math.pi + .12, 14)] + [(-.62, -.02), (-.80, .06)]
lastra('mas', ar, [], .05, OT, RO, 0, .010); riv('cus', [(.09, -.03), (.09, .04), (.08, .05)], AC, RO, 40); rubino(RO, 0, 0, .05, .04)
e = strato('fondello'); spig(riv('fon', curva([(1.13, .06), (1.15, .0), (1.08, -.07), (.95, -.09)], 6) + [(.80, -.09), (.80, -.05), (1.0, .0), (1.02, .06), (1.13, .06)], AC, e, 160, False), 40)
for i in range(6): a = i / 6 * math.tau; vite(e, .95 * math.cos(a), .95 * math.sin(a), .035, .04, a)
# posto chiuso e posto aperto di ogni strato (lungo l'asse); lo scarto da' l'effetto a cascata
POSTI = dict(vetro=(.14, 2.75), lunetta=(.13, 2.15), lancette=(.06, 1.58), quadrante=(.02, 1.12), cassa=(0, .20), cinturino=(0, .20), piastra=(-.05, -.62), ruote=(-.20, -1.2), ponti=(-.24, -1.72), massa=(-.28, -2.32), fondello=(-.26, -2.95))
L, KL = scritta('Attimo', B + '/font/titolo.ttf', ML, corpo=3, largo=6.5, estr=.09, smusso=.010, legata=True)
for q, _ in L: q.data.offset = 0
bpy.context.view_layer.update(); HA = max(c_[1] for c_ in L[0][0].bound_box) * KL; print('altezza', HA)
area((-6, -8, 11), (0, 0, 2), 3.5, 3.5, 1700); area((9, -4, 5), (0, 0, 2), 1.5, 7, 620); area((-9, -2, 4), (0, 0, 2), 1.2, 7, 420); area((0, -9, 9), (0, 0, 2.3), 5, 1.2, 420); mondo(.38); cam = camera(50); resa(dim, camp, 5)
CL, CH = 1.9, 3.72
def posa(s):
    r = .46 * c01(CL, CL + .5, s) ** 1.35 if s > CL else -.3
    for v in ONDA: v.outputs[0].default_value = r
    for v in KC: v.outputs[0].default_value = float(s > CL + .16)
    ap = lambda i: mezzo(CL + .02 + i * .012, CL + .85 + i * .012, s) * (1 - c01(CH - .42 + i * .008, CH, s) ** 2.6)
    for i, (n, (a, b)) in enumerate(POSTI.items()): ST[n].location = (0, 0, mix(a, b, ap(abs(5 - i))) + (.05 * molla(s - CH, 3, 7) * (b - a) / 2.5 if s > CH else 0))
    A = ap(0); gx = mix(90, 62, A); gir = mix(-26 * (1 - fuori(0, 1.5, s, 3)) - 9 + 4 * s, 0, 0)
    ra = -46 * A - 14 * ss(CL + .5, CH - .3, s) * A; O.rotation_euler = (R(90 - 16 * A), R(-8 * A), 0); O.rotation_euler = (R(90 - 14 * A + 5 * molla(s - CH, 2.4, 5)), 0, R(gir * (1 - A) + ra))
    O.scale = (mix(1.0, 1.16, A),) * 3; O.location = (.22 * A, mix(-1.4, -2.6, A), CZ + .05 * math.sin(s * 2.2))
    LA[0].rotation_euler.z = R(-304 - 2 * s); LA[1].rotation_euler.z = R(-52 - 8 * s - 300 * ss(CL, CH, s)); LA[2].rotation_euler.z = R(-60 - 72 * s)
    for o, w in RT: o.rotation_euler.z = w * (s * .9 + 3.4 * ss(CL + .2, CH, s))
    BI.rotation_euler.z = 1.9 * math.sin(s * math.tau * 2.2); RO.rotation_euler.z = .5 * math.sin(s * 2.4) + 3.6 * ss(CL + .1, CH, s) + (0 if s < 2 else 0)
    v = fuori(0, 1.15, s, 3); guarda(cam, (mix(-.7, .25 + .1 * s, v), mix(-4.6, -13.4 - .35 * A + .10 * max(0, s - CH) * 2, v), mix(3.0, 2.7, v)), (mix(.42, 0, v), 0, mix(2.62, 2.38, v)))
    for i, (o, hx) in enumerate(L):
        e = rimb(.25 + i * .05, .85 + i * .05, s, 1.2); h = s - CL - abs(i - 2.5) * .06; lato = -1 if i < 3 else 1; via = 4.6 * mezzo(CL + .10 - .03 * abs(i - 2.5), CL + .62, s) * (1 - rimb(CH - .26, CH + .12, s, 1.6)) if s > CL else 0; o.location = (hx + lato * (1.72 + via) + .05, 1.6, CZ - HA / 2 - 5.5 * (1 - e) + .35 * max(0, math.sin(math.pi * c01(CH + abs(i - 2.5) * .04, CH + .3 + abs(i - 2.5) * .04, s)))); o.rotation_euler = (math.pi / 2, R(4 * molla(s - CH - abs(i - 2.5) * .04, 2.2, 5) * (1 if i % 2 else -1)), 0)
gira(posa, usc, quali)
