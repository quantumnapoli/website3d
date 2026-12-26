# STECCO: le lettere sono gelati su stecco. Fanno una capriola, si tuffano nella glassa al lampone ed escono ricoperte; all'ultima manca un morso. 5 secondi.
# uso: python -I stecco.py <cartella con comune.py> <cartella lavoro> <uscita> <LxA> <campioni> <fotogrammi>
import sys; KIT, B, usc, dim, camp, quali = sys.argv[1:7]; sys.path.append(KIT)
from comune import *
import bmesh, random
sc = scena(); rnd = random.Random(7); CIOCC, VANI, LAMP, GIALLO = '#3a1712', '#ffe9c2', '#e8104e', '#ffd21f'
CL = 1.9; T0 = [CL + .06 + .085 * i for i in range(6)]                       # partenza di ogni gelato
# materiali
m = N('muro'); FR = m.val(-1); x = m.xyz(m.n.new('ShaderNodeTexCoord').outputs['Camera']); u = m.op('DIVIDE', x['X'], x['Z']); w = m.op('DIVIDE', x['Y'], x['Z'])
bordo = m.op('ADD', u, m.op('MULTIPLY', m.op('SINE', m.op('MULTIPLY', w, 16)), .022)); k = m.op('SUBTRACT', 1, m.liscio(m.op('SUBTRACT', bordo, FR.outputs[0]), 0, .002)); MF = m.tinta(m.mix(k, lin(CIOCC), lin(GIALLO)), .9, m.op('ADD', .35, m.op('MULTIPLY', k, .2)))
m = N('gelato'); no = m.n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 60; no.inputs['Detail'].default_value = 6; m.l.new(m.coord(), no.inputs['Vector']); bu = m.n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .28; bu.inputs['Distance'].default_value = .02; m.l.new(no.outputs[0], bu.inputs['Height']); m.l.new(bu.outputs[0], m.p.inputs['Normal']); MG = m.tinta(m.mix(m.liscio(no.outputs[0], .35, .75), lin(VANI), lin('#fff1d6')), .5, .14)
m = N('morso'); no = m.n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 14; no.inputs['Detail'].default_value = 8; m.l.new(m.coord(), no.inputs['Vector']); bu = m.n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .8; bu.inputs['Distance'].default_value = .05; m.l.new(no.outputs[0], bu.inputs['Height']); m.l.new(bu.outputs[0], m.p.inputs['Normal']); MM = m.tinta(lin(VANI), .6, .16)
m = N('glassa'); x = m.xyz(m.coord()); fa = m.n.new('ShaderNodeObjectInfo').outputs['Random']; on = m.op('ADD', m.op('MULTIPLY', m.op('SINE', m.op('ADD', m.op('MULTIPLY', x['X'], 6.5), m.op('MULTIPLY', fa, 40))), .10), m.op('MULTIPLY', m.op('SINE', m.op('ADD', m.op('MULTIPLY', x['X'], 14), m.op('MULTIPLY', fa, 90))), .055))
m.tinta(lin(LAMP), .13, .16, .9); QT = m.val(.45); al = m.op('GREATER_THAN', m.op('ADD', x['Y'], on), QT.outputs[0]); m.l.new(al, m.p.inputs['Alpha']); MC = m.m
m = N('vasca'); MV = m.tinta(lin(LAMP), .18, .20, 0); m.p.inputs['Specular IOR Level'].default_value = .10; m = N('legno'); no = m.n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 5; mp = m.n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (10, .6, 10); m.l.new(m.coord(), mp.inputs[0]); m.l.new(mp.outputs[0], no.inputs['Vector']); ML = m.tinta(m.mix(m.liscio(no.outputs[0], .35, .65), lin('#e2b27a'), lin('#f3cf9d')), .6, .05)
GR = [N('g%d' % i).tinta(lin(h), .35, .15, .4) for i, h in enumerate(('#fff3dc', '#ffd21f', '#ff8fb0'))]
FO = fondale(MF, 8.5, 5, 50); FO.location.z = -1.2; FO.visible_diffuse = FO.visible_glossy = False
# vasca: superficie liquida ricalcolata a ogni fotogramma
nx, ny = 420, 230; gx = np.linspace(-1, 1, nx); gx = np.sign(gx) * (np.abs(gx) * 8 + np.abs(gx) ** 5 * 22); gy = np.linspace(0, 1, ny); gy = -11 + 9.2 * gy ** .8 * 0 + np.interp(gy, [0, .12, .85, 1], [-13, -4, 4, 13]); XX, YY = np.meshgrid(gx, gy, indexing='ij')
VAS = nuovo('vasca', np.stack([XX, YY, XX * 0], -1).reshape(-1, 3), [(i * ny + j, (i + 1) * ny + j, (i + 1) * ny + j + 1, i * ny + j + 1) for i in range(nx - 1) for j in range(ny - 1)], MV); VAS.visible_diffuse = False
L, KL = scritta('STECCO', B + '/font/titolo.ttf', MG, corpo=3, largo=8.7, estr=.30, smusso=.085, spazio=.17)
def solido(o, nome, m, cresce=0):
    """dal testo a un solido chiuso, con origine al centro della lettera"""
    c = o.data.copy(); c.bevel_depth += cresce * .5; c.extrude += cresce * .5; c.offset += cresce * .6; c.resolution_u = 14; t = bpy.data.objects.new('t', c); sc.collection.objects.link(t); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t)
    b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-4); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free(); me.materials.clear(); me.materials.append(m); q = bpy.data.objects.new(nome, me); sc.collection.objects.link(q); return q
bpy.context.view_layer.update(); H = max(v.co[1] for v in solido(L[5][0], 'mis', MG).data.vertices); bpy.data.objects.remove(bpy.data.objects['mis']); HV = H * KL; print('altezza', HV, KL)
QT.outputs[0].default_value = -H / 2 + .42
def stecca():
    c = bpy.data.curves.new('st', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = .035; c.bevel_depth = .02; c.bevel_resolution = 3; c.materials.append(ML); s = c.splines.new('POLY')
    pts = [(-.17, .06)] + [(.17 * math.cos(a), -.95 + .17 * math.sin(a)) for a in np.linspace(math.pi, math.tau, 24)] + [(.17, .06)]; s.points.add(len(pts) - 1); s.use_cyclic_u = True
    for q, p in zip(s.points, pts): q.co = (*p, 0, 1)
    o = bpy.data.objects.new('st', c); sc.collection.objects.link(o); return o
G = []
for i, (o, hx) in enumerate(L):
    e = bpy.data.objects.new('gel%d' % i, None); sc.collection.objects.link(e); e.rotation_mode = 'XYZ'; e.scale = (KL,) * 3
    a, c = solido(o, 'gelato', MG), solido(o, 'glassa', MC, .04); parti = [(a, c)]
    for q in (a, c):
        for v in q.data.vertices: v.co.y -= H / 2
    if i == 5:                                   # copia morsicata dell'ultima lettera
        tag = []
        for px, py, r in ((.62, .98, .33), (.33, 1.14, .30), (.84, .62, .30), (.40, .80, .27), (.85, 1.2, .45)):
            bpy.ops.mesh.primitive_cone_add(radius1=r * .25, radius2=r * 1.75, depth=1.7, vertices=40, location=(px * H / 2.35, py * H / 2.35, 0)); t = bpy.context.object; t.data.materials.append(MM); tag.append(t)
        bpy.context.view_layer.update(); c2 = c.copy(); c2.data = c.data.copy(); sc.collection.objects.link(c2)
        for t in tag:
            md = c2.modifiers.new('b', 'BOOLEAN'); md.operation = 'DIFFERENCE'; md.object = t; md.solver = 'EXACT'; md.material_mode = 'TRANSFER'
        bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(c2.evaluated_get(bpy.context.evaluated_depsgraph_get())); c2.modifiers.clear(); c2.data = me; print('morso', len(c.data.polygons), len(me.polygons), [x_.name for x_ in me.materials])
        a2 = a.copy(); a2.data = a.data.copy(); sc.collection.objects.link(a2)
        for t in tag:
            md = a2.modifiers.new('b', 'BOOLEAN'); md.operation = 'DIFFERENCE'; md.object = t; md.solver = 'EXACT'
        bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(a2.evaluated_get(bpy.context.evaluated_depsgraph_get())); a2.modifiers.clear(); a2.data = me
        for t in tag: bpy.data.objects.remove(t)
        parti.append((a2, c2))
    for p in parti:
        for q in p: q.parent = e
    st = stecca(); st.parent = e; st.location = (0 if i not in (1,) else -.08, -H / 2 + .12, 0)
    # granella: punti a caso sulla faccia davanti della glassa
    bpy.context.view_layer.update(); GN = []; pos = []; t_ = 0
    while len(pos) < 30 and t_ < 3000:
        t_ += 1; px, py = rnd.uniform(-.8, .8), rnd.uniform(-H / 2 + .62, H / 2); ok, co, no_, _ = c.ray_cast(Vector((px, py, 3)), Vector((0, 0, -1)))
        if ok and no_.z > .85 and all((px - a_) ** 2 + (py - b_) ** 2 > .024 for a_, b_ in pos):
            pos.append((px, py)); g = riv('gr', [(.001, -.062), (.013, -.058), (.02, -.045), (.02, .045), (.013, .058), (.001, .062)], GR[rnd.randrange(3)], e, 10, False); g.location = co; g.rotation_euler = (R(90), 0, rnd.uniform(0, math.pi)); GN.append((g, px, py))
    G.append((e, hx, parti, GN))
for o, _ in L: bpy.data.objects.remove(o)
# gocce degli spruzzi e briciole del morso
def palla(m, n=14):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=n, ring_count=n // 2 + 1); o = bpy.context.object; o.data.materials.append(m); o.data.polygons.foreach_set('use_smooth', np.ones(len(o.data.polygons), bool)); return o
GO = []
for i, (_, hx, _, _) in enumerate(G):
    for fase, n in ((0, 20), (1, 16)):
        for j in range(n):
            a = rnd.uniform(0, math.tau); v = rnd.uniform(.5, 1.9); GO.append((palla(MV), T0[i] + (.43 if fase == 0 else .72), Vector((hx + .5 * math.cos(a), -1.1 * 0 + .32 * math.sin(a), 0)), Vector((v * math.cos(a), v * math.sin(a) * .9 - .4, rnd.uniform(3.2, 8.2) * (1 if fase == 0 else .8))), rnd.uniform(.025, .085) * (1.2 if j % 5 == 0 else 1)))
TM = 4.02; BR = []
for j in range(26):
    a = rnd.uniform(-.6, 2.4); o = palla(MV if j % 3 == 0 else MM, 7); BR.append((o, Vector((math.cos(a) * rnd.uniform(.4, 2.2), -rnd.uniform(.5, 3), math.sin(a) * rnd.uniform(1, 4) + 1)), rnd.uniform(.03, .085), rnd.uniform(-9, 9)))
area((-6, -8, 11), (0, 0, 2), 3.5, 3.5, 1900); area((9, -4, 5), (0, 0, 2), 1.5, 7, 480); area((-9, -1, 5), (0, 0, 1.5), 1.2, 7, 260); area((0, 7, 9), (0, 0, 1.5), 9, 1.2, 420); mondo(.42); cam = camera(50); resa(dim, camp, 4)
ALT = 1.02 * KL + HV / 2 + .30; g_ = 17
def onde(s):
    Z = .018 * np.sin(XX * 1.7 + s * 2.2) * np.sin(YY * 1.3 - s * 1.7)
    for i, (_, hx, _, _) in enumerate(G):
        for t, f in ((T0[i] + .43, 1), (T0[i] + .72, .8)):
            h = s - t
            if h <= 0: continue
            q = np.sqrt((XX - hx) ** 2 + (YY * 1.0) ** 2 + 1e-6); fr = q - 3.1 * h; Z += f * .17 * np.exp(-1.5 * h) * np.sin(8.5 * fr) * np.exp(-(fr / .75) ** 2) / np.sqrt(1 + 1.2 * q)
            r = .62 + 1.5 * h; Z += f * .40 * math.sin(math.pi * c01(0, .46, h)) * np.exp(-((q - r) / .15) ** 2) * (1 + .38 * np.sin(np.arctan2(YY, XX - hx) * 7 + i))       # corona
            if f < 1: Z += .80 * math.sin(math.pi * c01(0, .42, h)) * np.exp(-((XX - hx) / .30) ** 2 - (YY / .26) ** 2)                                                      # colonna che segue il gelato
            elif h < .32: Z -= .55 * math.sin(math.pi * c01(0, .32, h)) * np.exp(-(q / .5) ** 2)
    return Z
def posa(s):
    FR.outputs[0].default_value = -.60 + 1.25 * c01(T0[0] + .40, T0[5] + .62, s) ** 1.1
    VAS.data.vertices.foreach_set('co', np.stack([XX, YY, onde(s)], -1).reshape(-1).astype('f')); VAS.data.update()
    morso = s >= TM
    for i, (e, hx, parti, GN) in enumerate(G):
        h = s - T0[i]; cop = h > .56; gio = i * .10 - .40; en = c01(.02 + gio, .42 + gio, s); d = s - .42 - gio
        z = ALT + (3.6 * (1 - en ** 1.9) if d < 0 else .26 * abs(math.sin(d * 8)) * math.exp(-4.5 * d)) + .045 * math.sin(s * 2.6 + i * .9) * ss(1.2, 1.7, s); rx = 0; ry = 6 * molla(d, 2, 4) * (1 if i % 2 else -1); rz = -38 * (1 - fuori(-.5, 1.0 + i * .06, s, 3)); sy = 1
        giu = -HV / 2 - .06
        if h > 0:
            if h < .30: q = c01(0, .30, h); z = ALT + 1.05 * math.sin(q * math.pi / 2); rx = -180 * ss(0, 1, q)
            elif h < .56: q = c01(.30, .56, h); z = mix(ALT + 1.05, giu, q ** 1.7); rx = -180; sy = 1 + .10 * math.sin(math.pi * q)
            elif h < .66: z = giu; rx = -180
            else: q = c01(.66, 1.10, h); z = mix(giu, ALT, rimb(0, 1, q, 2.4)) + .045 * math.sin(s * 2.6 + i * .9) * ss(1.1, 1.6, h); rx = -180 - 180 * mezzo(.10, 1, q); ry = 7 * molla(h - 1.02, 2, 4.5) * (1 if i % 2 else -1)
        if morso and i == 5: ry += 13 * molla(s - TM, 2.6, 5); z -= .12 * molla(s - TM, 2.6, 6)
        e.location = (hx, 0, z); e.rotation_euler = (R(90 + rx), R(ry), R(rz)); e.scale = (KL / math.sqrt(sy), KL * sy, KL)
        for n, (a, c) in enumerate(parti): v = (n == 1) == (morso and len(parti) > 1); a.hide_render = not v; c.hide_render = not (v and cop)
        for g, px, py in GN: g.hide_render = not cop or (morso and i == 5 and px > .05 and py > .16 * H)
    for o, t, p, v, r in GO:
        h = s - t; z = v.z * h - g_ * h * h / 2; o.hide_render = not (0 < h and z > -.12); q = v - Vector((0, 0, g_ * h)); o.location = p + Vector((v.x * h, v.y * h, z)); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = q.to_track_quat('Z', 'Y'); st = 1 + min(1.1, q.length * .11); o.scale = (r / math.sqrt(st), r / math.sqrt(st), r * st)
    for o, v, r, w in BR:
        h = s - TM; o.hide_render = not 0 <= h < .9; o.location = Vector((G[5][1] + .35, -.35, ALT + HV * .30)) + v * h + Vector((0, 0, -g_ * .55 * h * h)); o.scale = (r, r * .7, r * .85); o.rotation_euler = (w * h, w * h * .7, w * h * 1.3)
    v = fuori(0, 1.15, s, 3); av = .35 * ss(2.0, 3.0, s) - .5 * ss(3.5, 5.1, s); guarda(cam, (mix(-2.2, .35 - .12 * s, v), mix(-5.6, -13.5 - av, v), mix(2.2, 3.3, v)), (mix(-2.75, 0, v), 0, mix(2.35, 2.02, v)))
gira(posa, usc, quali)
