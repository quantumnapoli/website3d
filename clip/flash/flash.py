# FLASH: fotocamera istantanea. Ci si tuffa nell'obiettivo, il diaframma chiude lo schermo e si riapre su altri colori; poi esce la foto. 5 secondi.
# uso: python -I flash.py <cartella con comune.py> <cartella lavoro> <uscita> <LxA> <campioni> <fotogrammi>
# la foto stampata e' <cartella lavoro>/foto.png (un fotogramma quadrato della scena stessa)
import sys; KIT, B, usc, dim, camp, quali = sys.argv[1:7]; sys.path.append(KIT)
from comune import *
from bpy_extras.object_utils import world_to_camera_view as proietta
sc = scena(); LILLA, INCH, ROSSO, PANNA = '#a9a4ff', '#14102b', '#ff3b1f', '#fff3e2'; KV = []
def due(nome, a, b): m = N(nome); v = m.val(0); KV.append(v); return m, v.outputs[0], m.mix(v.outputs[0], lin(a), lin(b))
m, k, c = due('fondo', LILLA, ROSSO); MF = m.tinta(c, .9, .42)
m, k, c = due('lettere', INCH, PANNA); ML = m.tinta(c, .32, m.op('MULTIPLY', k, .12), .3)
m, k, c = due('corpo', ROSSO, LILLA); MB = m.tinta(c, .30, .08, .55)
m, k, c = due('gomma', INCH, INCH); MG = m.tinta(c, .62, .02)
m, k, c = due('tasto', PANNA, ROSSO); MT = m.tinta(c, .25, .12, .6)
NE = N('nero').tinta(lin('#0c0a18'), .22, .0, .8); AC = N('acciaio').tinta(lin('#e6e7ee'), .16, 0, metal=1); BI = N('bianco').tinta(lin('#fffdf8'), .55, .12)
m = N('lampo'); LA = m.val(.25); x = m.xyz(m.coord()); st = m.op('ADD', .5, m.op('MULTIPLY', m.op('SINE', m.op('MULTIPLY', x['X'], 95)), .5)); m.tinta(m.mix(st, lin('#fffdf0'), lin('#dfe2f5')), .2, LA.outputs[0], .8); MLA = m.m
m = N('vetro'); tr = m.n.new('ShaderNodeBsdfTransparent'); gl = m.n.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .015; gl.inputs['Color'].default_value = (.85, .8, 1, 1); lw = m.n.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = .35; mx = m.n.new('ShaderNodeMixShader')
m.l.new(m.op('ADD', .05, m.op('MULTIPLY', lw.outputs['Fresnel'], .75)), mx.inputs[0]); m.l.new(tr.outputs[0], mx.inputs[1]); m.l.new(gl.outputs[0], mx.inputs[2]); m.l.new(mx.outputs[0], m.n['Material Output'].inputs['Surface']); VE = m.m
m = N('lente'); lw = m.n.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = .5; MLE = m.tinta(m.mix(lw.outputs['Facing'], lin('#1b0f4d'), lin('#b13cff')), .04, .10, 1)
m = N('lamella'); x = m.xyz(m.coord()); MLM = m.tinta(m.mix(m.liscio(x['Y'], 0, .34), lin('#8478ff'), lin(INCH)), .38, .34, metal=.2)
m = N('foto'); im = m.n.new('ShaderNodeTexImage')
import os
if os.path.exists(B + '/foto.png'): im.image = bpy.data.images.load(B + '/foto.png')
SV = m.val(0); m.tinta(m.mix(SV.outputs[0], lin('#e9e2d2'), im.outputs[0]), .28, .72, .5); MFO = m.m
FO = fondale(MF); FO.visible_diffuse = False
def vuoto(n, padre=None): e = bpy.data.objects.new(n, None); sc.collection.objects.link(e); e.parent = padre; return e
def scatola(w, d, h, r, mat, padre, loc=(0, 0, 0), n=14, p=2.0):
    """parallelepipedo con spigoli tondi"""
    v = []; f = []; q = np.array((w, d, h)) / 2; r = min(r, min(q) - 1e-4); t = np.tan(np.linspace(-1, 1, n) * math.pi / 4)
    for ax in range(3):
        for sg in (-1, 1):
            o = len(v)
            for a in t:
                for b in t:
                    c = np.zeros(3); c[ax] = sg; c[(ax + 1) % 3] = a; c[(ax + 2) % 3] = b; u = c / (abs(c) ** p).sum() ** (1 / p); v.append(tuple(np.sign(c) * np.where(abs(c) > 1e-9, 1, 0) * (q - r) + u * r if True else c))
            for i in range(n - 1):
                for j in range(n - 1): L_ = [o + i * n + j, o + i * n + j + 1, o + (i + 1) * n + j + 1, o + (i + 1) * n + j]; f.append(tuple(L_ if sg < 0 else L_[::-1]))
    ob = nuovo('scatola', v, f, mat, padre); ob.location = loc; return ob
def disco(o, loc, padre=None): o.rotation_euler = (R(90), 0, 0); o.location = loc; return o
P = vuoto('fotocamera'); W, H, D = 2.7, 2.05, .95
scatola(W, D, H, .34, MB, P, n=16); scatola(W + .012, D * .62, .66, .30, MG, P, (0, .02, -.42)).scale = (1, 1, 1)
fa = scatola(1.56, .16, 1.56, .078, NE, P, (0, -D / 2 - .02, -.13), n=16) if False else None
# obiettivo: anelli concentrici, lente bombata, vetro
OZ = -.12; F0 = -D / 2
disco(riv('b1', curva([(.86, 0), (.86, .10), (.83, .135), (.79, .14)], 6) + [(.70, .14)], NE, P, 160), (0, F0 + .02, OZ))
disco(riv('b2', curva([(.70, .10), (.70, .30), (.685, .335), (.65, .345)], 6) + [(.56, .345), (.55, .30)], MB, P, 160, False), (0, F0 + .02, OZ))
disco(riv('b3', [(.555, .10), (.555, .325), (.545, .335), (.50, .335), (.49, .32), (.40, .16)], AC, P, 160, False), (0, F0 + .02, OZ))
for i in range(5): r0 = .47 - i * .026; disco(riv('g', [(r0, .30 - i * .035), (r0 - .012, .30 - i * .035), (r0 - .014, .27 - i * .035), (r0 - .026, .265 - i * .035)], NE, P, 128, False), (0, F0 + .02, OZ))
disco(riv('lente', curva([(.36, .12), (.33, .165), (.24, .205), (.12, .228), (.003, .234)], 8), MLE, P, 128), (0, F0 + .02, OZ))
v_ = disco(riv('vetro', curva([(.50, .325), (.40, .352), (.22, .372), (.003, .378)], 8), VE, P, 128, False), (0, F0 + .02, OZ)); v_.visible_shadow = False
# lampo, mirino, tasto, fessura, piedini
scatola(.74, .07, .30, .05, NE, P, (-.78, F0 - .01, .72)); scatola(.66, .06, .22, .04, MLA, P, (-.78, F0 - .035, .72))
scatola(.42, .07, .30, .05, NE, P, (.92, F0 - .01, .72)); scatola(.30, .05, .19, .04, MLE, P, (.92, F0 - .03, .72))
disco(riv('spia', curva([(.04, 0), (.038, .02), (.003, .03)], 4), MT, P, 24), (.56, F0 + .0, .72))
metti = lambda o, x, y, z: setattr(o, 'location', (x, y, z)) or o
TX = -.92; metti(riv('ghiera', curva([(.23, -.02), (.23, .06), (.215, .08)], 4) + [(.17, .08)], AC, P, 80), TX, 0, H / 2 - .005); TA = metti(riv('tasto', curva([(.165, -.04), (.165, .13), (.145, .155), (.07, .165), (.003, .167)], 6), MT, P, 80), TX, 0, H / 2)
scatola(1.62, .17, .06, .028, NE, P, (.28, .06, H / 2 + .005))
# foto: cartoncino con immagine
FG = vuoto('stampa', P); FW, FH = 1.36, 1.62; scatola(FW, .022, FH, .010, BI, FG, (0, 0, 0), n=6)
nuovo('img', [(-FW / 2 + .09, -.0125, -FH / 2 + .28), (FW / 2 - .09, -.0125, -FH / 2 + .28), (FW / 2 - .09, -.0125, FH / 2 - .09), (-FW / 2 + .09, -.0125, FH / 2 - .09)], [(0, 1, 2, 3)], MFO, FG, False)
o = bpy.data.objects['img']; uv = o.data.uv_layers.new(); [setattr(uv.data[i], 'uv', q) for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]
L, KL = scritta('FLASH', B + '/font/titolo.ttf', ML, corpo=3, largo=7.9, estr=.16, smusso=.02, spazio=.16)
bpy.context.view_layer.update(); HL = max(c_[1] for c_ in L[1][0].bound_box) * KL; print('ALT', HL)
area((-6, -8, 11), (0, 0, 2), 3.5, 3.5, 1900); area((9, -4, 5), (0, 0, 2), 1.5, 7, 620); area((-9, -2, 4), (0, 0, 2), 1.2, 7, 380); area((0, -9, 8), (0, 0, 2), 4, 1.0, 300); wb = mondo(.40); cam = camera(50); cam.data.clip_start = .02; resa(dim, camp, 5)
# diaframma: nove lamelle attaccate alla camera
DI = vuoto('diaframma', cam); DI.location = (0, 0, -.9); LAM = []
for i in range(9):
    e = vuoto('pl', DI); n_ = 40; X_ = np.linspace(-.62, .62, n_); bor = .10 * (X_ / .62) ** 2 * .35
    v = [(x_, b_, 0) for x_, b_ in zip(X_, bor)] + [(x_, .95, 0) for x_ in X_]; o = nuovo('lam', v, [(j, j + 1, n_ + j + 1, n_ + j) for j in range(n_ - 1)], MLM, e, False); so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = .003; o.rotation_euler = (0, R(3.2), 0); o.visible_shadow = o.visible_diffuse = o.visible_glossy = False; LAM.append((e, o))
CL, CO, PF = 1.9, 2.42, 2.98
def posa(s):
    B_ = s >= CO
    for v in KV: v.outputs[0].default_value = float(B_)
    PZ = 1.42 + .035 * math.sin(s * 2.4); h = s - CO; ri = s - PF
    P.location = (0, -1.5 + (.22 * math.exp(-7 * ri) if ri > 0 else 0), PZ - (.05 * molla(ri, 3, 7) if ri > 0 else 0)); P.scale = (1.12,) * 3
    P.rotation_euler = (R(-4 * molla(ri, 2.5, 6)), R(3 * molla(ri, 2, 5)), R(mix(-30 * (1 - fuori(0, 1.3, s, 3)) + 10 * ss(.9, 1.8, s) - 10 * ss(CL + .02, CL + .2, s), 20 * (1 - fuori(CO, 3.3, s, 3)) - 9 * ss(3.3, 5, s), float(B_))))
    TA.location.z = H / 2 - .07 * (math.sin(math.pi * c01(CL - .07, CL + .15, s))) - .07 * math.sin(math.pi * c01(PF - .1, PF + .1, s))
    LA.outputs[0].default_value = .25 + (26 * math.exp(-13 * ri) if ri >= 0 else 0); wb.inputs[1].default_value = .40 + (2.6 * math.exp(-15 * ri) if ri >= 0 else 0)
    # camera
    bpy.context.view_layer.update(); lz = PZ + OZ * 1.12
    if not B_:
        v = fuori(0, 1.15, s, 3); p = Vector((mix(1.3, .15, v), mix(-4.6, -13.4 + .3 * ss(.9, CL, s), v), mix(2.3, 2.75, v))); mi = Vector((mix(.25, 0, v), 0 if v == 1 else mix(-1.5, 0, v), mix(1.5, 2.22, v))); t = c01(CL + .05, CO, s) ** 2.4; p = p.lerp(Vector((0, -2.75, lz)), t); mi = mi.lerp(Vector((0, -1.5, lz)), min(1, t * 2.2))
    else: v = fuori(CO, 3.35, s, 3); p = Vector((mix(-1.2, .15 - .1 * h, v), mix(-6.5, -13.1 - .25 * ss(3.2, 5, s), v), mix(1.8, 2.75, v))); mi = Vector((0, mix(-1.5, 0, v), mix(1.5, 2.22, v)))
    guarda(cam, p, mi); DI.rotation_euler = (0, 0, R(-70 * (s - CL)))
    ap = mix(.60, -.012, ss(CL + .20, CO - .03, s)) if not B_ else mix(-.012, .66, mezzo(CO + .03, CO + .42, s) if False else ss(CO + .02, CO + .40, s)); vis = CL + .18 < s < CO + .42
    for i, (e, o) in enumerate(LAM): a = i / 9 * math.tau; gi = .9 * (1 - ap / .6); e.rotation_euler = (0, 0, a + gi); e.location = (0, 0, 0); o.location = (.10 * ap, ap, 0); o.hide_render = not vis
    # stampa
    FG.hide_render = False; u = ri - .16
    for q in FG.children: q.hide_render = not (B_ and u > 0)
    if u > 0:
        e1 = c01(0, .38, u); e2 = mezzo(.38, .95, u); z0 = H / 2 - FH / 2 - .02; ze = H / 2 + FH / 2 - .42
        FG.location = (.28 - .28 * e2, .06 - .95 * e2, mix(z0, ze, round(e1 * 60) / 60) + (.24 * e2 + .10 * math.sin(math.pi * e2)) + .03 * math.sin(s * 3) * e2); FG.rotation_euler = (R(4 * e2), R(-7 * e2 + 5 * molla(u - .95, 1.8, 4)), R(360 * e2 + 6 * math.sin((s - 4) * 1.6) * e2)); FG.scale = (mix(1, 1.12, e2),) * 3
        SV.outputs[0].default_value = ss(.35, 1.25, u)
    for i, (o, hx) in enumerate(L):
        r = abs(i - 2) * .05
        if not B_: e = rimb(.10 + r, .72 + r, s, 1.2)
        else: e = rimb(CO + .08 + r, CO + .60 + r, s, 1.4)
        sa = .22 * max(0, math.sin(math.pi * c01(PF + r, PF + .28 + r, s))); o.location = (hx, 1.4, .18 - 6 * (1 - e) + sa); o.rotation_euler = (math.pi / 2, R(3.5 * molla(s - PF - r, 2.2, 5) * (1 if i % 2 else -1)), 0)
if 'dove' in sys.argv:
    posa(1.85); bpy.context.view_layer.update(); q = proietta(sc, cam, TA.matrix_world @ Vector((0, 0, .15))); print('TASTO', q.x * 1600, (1 - q.y) * 900)
gira(posa, usc, quali)
