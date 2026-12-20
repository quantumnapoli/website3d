# CALIBRO — LAUDI, il meccanismo: 30 secondi in piano sequenza, Cycles.
# Si esegue DOPO laudi.py nello stesso interprete (per RenderBoy: cat laudi.py laudi_meccanismo.py).
# Costruisce dentro la cassa un movimento automatico stilizzato ma completo e lo mostra:
#   0–5 s   orologio intero dal fronte; la camera scende sotto la cassa
#   5–9 s   il fondello si svita e vola via: rotore, ponti con côtes de Genève, rubini, viti azzurrate
#   9–14 s  il rotore oscilla per inerzia, poi si solleva e si sposta: restano ponti e ruote dorate
#   14–24 s la camera entra tra gli ingranaggi fino al bilanciere, in rallentatore: spirale che respira,
#           ancora e ruota di scappamento che scattano, ruote del treno che avanzano
#   24–30 s si torna indietro: rotore e fondello rientrano, la camera risale fino al quadrante
# Nessun taglio: un'unica ripresa continua. Il tempo del meccanismo rallenta durante la macro (ralenti).

FPS, N = 30, 900
scene.frame_start, scene.frame_end = 1, N
scene.render.fps = FPS


def sstep(x):
    x = max(0.0, min(1.0, x))
    return x * x * x * (x * (6 * x - 15) + 10)


def T(v):
    return Matrix.Translation(Vector(v))


def Rz(a):
    return Matrix.Rotation(a, 4, 'Z')


# ---------- materiali del movimento ----------
def node_mat(name, color, rough, pattern):
    """metallo con lavorazione: 'cotes' (côtes de Genève ad arco) o 'perlage' (perlage della platina)"""
    m = principled(name, color, metallic=1.0, rough=rough, aniso=0.45 if pattern == 'cotes' else 0.0)
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    if pattern == 'cotes':
        mp = nt.nodes.new('ShaderNodeMapping')
        mp.inputs['Location'].default_value = (0, -6.0, 0)   # anelli con centro lontano: archi larghi
        tex = nt.nodes.new('ShaderNodeTexWave')
        tex.wave_type = 'RINGS'
        tex.inputs['Scale'].default_value = 3.2
        tex.inputs['Distortion'].default_value = 0.0
        nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
        nt.links.new(mp.outputs['Vector'], tex.inputs['Vector'])
        fac = tex.outputs['Fac']
    else:
        tex = nt.nodes.new('ShaderNodeTexVoronoi')
        tex.inputs['Scale'].default_value = 30.0
        nt.links.new(tc.outputs['Object'], tex.inputs['Vector'])
        fac = tex.outputs['Distance']
    rmp = nt.nodes.new('ShaderNodeMapRange')
    rmp.inputs['To Min'].default_value = rough * (0.6 if pattern == 'cotes' else 0.8)
    rmp.inputs['To Max'].default_value = rough * (1.3 if pattern == 'cotes' else 1.2)
    nt.links.new(fac, rmp.inputs['Value'])
    nt.links.new(rmp.outputs['Result'], b.inputs['Roughness'])
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = 0.12 if pattern == 'cotes' else 0.06
    bp.inputs['Distance'].default_value = 0.004
    nt.links.new(fac, bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m


def ruby_mat():
    m = principled('Rubino', '#b3122f', rough=0.02)
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Transmission Weight'].default_value = 1.0
    b.inputs['IOR'].default_value = 1.76
    return m


MM = {
    'cotes': node_mat('Ponti côtes', '#d6d9dd', 0.22, 'cotes'),
    'plate': node_mat('Platina perlage', '#c3c6ca', 0.34, 'perlage'),
    'gold': principled('Oro ruote', '#e3b867', metallic=1.0, rough=0.2),
    'gold2': principled('Oro peso', '#d9a94e', metallic=1.0, rough=0.16, aniso=0.6, radial=True),
    'blued': principled('Acciaio azzurrato', '#1d3f9e', metallic=1.0, rough=0.22, coat=0.4),
    'polish': principled('Acciaio lucido', '#e6e8eb', metallic=1.0, rough=0.08),
    'sun': principled('Raggiatura', '#d0d3d7', metallic=1.0, rough=0.2, aniso=0.8, radial=True),
    'ruby': ruby_mat(),
    'ring': principled('Cerchio di montaggio', '#2a2d30', metallic=0.6, rough=0.45),
}


# ---------- costruttori ----------
def ring_into(bm, ri, ro, z0, z1, seg=64, mat_world=Matrix.Identity(4)):
    vs = []
    for r, z in ((ro, z0), (ro, z1), (ri, z1), (ri, z0)):
        vs.append([bm.verts.new(mat_world @ Vector((r * math.cos(i / seg * TAU), r * math.sin(i / seg * TAU), z))) for i in range(seg)])
    for k in range(4):
        A, B = vs[k], vs[(k + 1) % 4]
        for i in range(seg):
            j = (i + 1) % seg
            bm.faces.new((A[i], A[j], B[j], B[i]))


def cyl_into(bm, r, z0, z1, mat_world=Matrix.Identity(4), seg=16):
    res = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r, radius2=r, depth=z1 - z0)
    bmesh.ops.transform(bm, matrix=mat_world @ T((0, 0, (z0 + z1) / 2)), verts=res['verts'])


def finish(name, bm, mat, loc=(0, 0, 0), smooth=False):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = obj_from_bm(name, bm, mat, smooth=smooth)
    ob.location = loc
    return ob


def gear(name, r, n, z0, h, spokes=4, mat=None, club=False, hub=0.07):
    bm = bmesh.new()
    seg = max(48, n * 2)
    ring_into(bm, r * 0.8, r * 0.92, z0, z0 + h, seg)
    tw = 0.55 * TAU * r / n
    for i in range(n):
        a = i / n * TAU
        rot = Rz(a + (0.45 if club else 0))
        L = r * (0.12 if not club else 0.16)
        box_into(bm, (L, tw * (0.7 if club else 1), h), T((r * 0.92 * math.cos(a), r * 0.92 * math.sin(a), z0 + h / 2)) @ rot @ T((L / 2 - 0.004, 0, 0)))
    cyl_into(bm, hub, z0 - 0.02, z0 + h + 0.02, seg=20)
    for i in range(spokes):
        a = i / spokes * TAU + 0.3
        L = r * 0.82 - hub
        box_into(bm, (L, r * 0.09, h * 0.85), T(((hub + L / 2) * math.cos(a), (hub + L / 2) * math.sin(a), z0 + h / 2)) @ Rz(a))
    return finish(name, bm, mat or MM['gold'])


def hull(circles, seg=20):
    """inviluppo convesso di cerchi (x, y, r): la sagoma di un ponte"""
    pts = []
    for x, y, r in circles:
        pts += [(x + r * math.cos(i / seg * TAU), y + r * math.sin(i / seg * TAU)) for i in range(seg)]
    pts = sorted(set(pts))

    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lo, up = [], []
    for p in pts:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], p) <= 0:
            lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(up) >= 2 and cross(up[-2], up[-1], p) <= 0:
            up.pop()
        up.append(p)
    return lo[:-1] + up[:-1]


# ---------- il movimento, in coordinate proprie (+Z verso il fondello) ----------
mov = bpy.data.objects.new('Movimento', None)
bpy.context.collection.objects.link(mov)
own(mov)
# ribaltato: la faccia dei ponti guarda il fondello (Z negativo della cassa)
mov.matrix_basis = T((0, 0, -0.05)) @ Matrix.Rotation(math.pi, 4, 'X')


def part(ob):
    ob.parent = mov
    return ob


PR = 1.5
P = {  # perni
    'bar': (-0.55, 0.45), 'cen': (0.0, 0.0), 'ter': (0.55, -0.36), 'qua': (0.12, -0.86),
    'sca': (0.74, -0.84), 'anc': (0.98, -0.46), 'bil': (0.95, 0.16),
}

# platina e cerchio di montaggio
part(lathe('Platina', [(0, 0.0), (PR, 0.0), (PR, 0.12), (0, 0.12)], MM['plate'], seg=160, closed=True))
part(lathe('Cerchio montaggio', [(PR - 0.06, -0.05), (1.58, -0.05), (1.58, 0.36), (PR - 0.06, 0.36)], MM['ring'], seg=160, closed=True))

# ruote
W = {}
W['bar'] = part(gear('Bariletto', 0.6, 72, 0.13, 0.08, spokes=0, hub=0.2))
W['cen'] = part(gear('Ruota centrale', 0.5, 80, 0.14, 0.03, spokes=4))
W['ter'] = part(gear('Terza ruota', 0.38, 70, 0.185, 0.03, spokes=4))
W['qua'] = part(gear('Quarta ruota', 0.36, 70, 0.14, 0.03, spokes=5))
W['sca'] = part(gear('Ruota di scappamento', 0.22, 15, 0.16, 0.025, spokes=5, mat=MM['polish'], club=True, hub=0.04))
for k, ob in W.items():
    ob.location = (*P[k], 0)
# pignoni in acciaio sulle ruote
for k in ('cen', 'ter', 'qua', 'sca'):
    bm = bmesh.new()
    for i in range(10):
        a = i / 10 * TAU
        box_into(bm, (0.03, 0.016, 0.12), T((0.06 * math.cos(a), 0.06 * math.sin(a), 0.19)) @ Rz(a))
    cyl_into(bm, 0.055, 0.12, 0.26, seg=20)
    pin = finish('Pignone', bm, MM['polish'])
    pin.parent = W[k]

# ancora: forchetta con due palette in rubino
anc_pts = [(-0.02, 0.0), (0.02, 0.0), (0.03, 0.12), (0.16, 0.2), (0.15, 0.24), (0.02, 0.17), (-0.02, 0.17), (-0.15, 0.24), (-0.16, 0.2), (-0.03, 0.12)]
# asta lunga verso il bilanciere
ancora = part(bpy.data.objects.new('Ancora', None))
bpy.context.collection.objects.link(ancora)
ancora.location = (*P['anc'], 0.165)
d = Vector(P['bil']) - Vector(P['anc'])
ang_bil = math.atan2(d.y, d.x)
ang_sca = math.atan2(P['sca'][1] - P['anc'][1], P['sca'][0] - P['anc'][0])
fork = prism('Forchetta', [(-0.025, 0), (0.025, 0), (0.02, 0.42), (0.045, 0.46), (-0.045, 0.46), (-0.02, 0.42)], 0, 0.025, MM['polish'], bev=0.004)
fork.rotation_euler.z = ang_bil - math.pi / 2
fork.parent = ancora
arms = prism('Braccia ancora', anc_pts, 0, 0.025, MM['polish'], bev=0.004)
arms.rotation_euler.z = ang_sca - math.pi / 2
arms.parent = ancora
for sx in (-1, 1):
    st_ = prism('Paletta', [(-0.012, 0), (0.012, 0), (0.012, 0.07), (-0.012, 0.07)], 0.0, 0.03, MM['ruby'])
    st_.location = Matrix.Rotation(ang_sca - math.pi / 2, 3, 'Z') @ Vector((sx * 0.155, 0.2, -0.002))
    st_.rotation_euler.z = ang_sca - math.pi / 2 + sx * 0.5
    st_.parent = ancora
bm = bmesh.new()
cyl_into(bm, 0.03, -0.04, 0.07, seg=16)
finish('Asse ancora', bm, MM['polish']).parent = ancora

# bilanciere: anello, due bracci, viti sul bordo, spirale
bil = part(bpy.data.objects.new('Bilanciere', None))
bpy.context.collection.objects.link(bil)
bil.location = (*P['bil'], 0.0)
bm = bmesh.new()
ring_into(bm, 0.37, 0.42, 0.16, 0.21, 96)
box_into(bm, (0.76, 0.05, 0.03), T((0, 0, 0.17)))
cyl_into(bm, 0.05, 0.13, 0.25, seg=24)
for i in range(10):
    a = i / 10 * TAU + 0.15
    cyl_into(bm, 0.022, 0.0, 0.035, T((0.415 * math.cos(a), 0.415 * math.sin(a), 0.185)) @ Rz(a) @ Matrix.Rotation(math.pi / 2, 4, 'Y'), seg=10)
finish('Anello bilanciere', bm, MM['gold']).parent = bil
cu = bpy.data.curves.new('Spirale', 'CURVE')
cu.dimensions = '3D'
cu.bevel_depth = 0.0045
cu.bevel_resolution = 2
sp = cu.splines.new('POLY')
turns, npt = 11, 11 * 48
sp.points.add(npt - 1)
for i in range(npt):
    th = i / 48 * TAU
    r = 0.06 + 0.021 * th / TAU
    sp.points[i].co = (r * math.cos(th), r * math.sin(th), 0.225, 1)
spir = bpy.data.objects.new('Spirale', cu)
cu.materials.append(MM['blued'])
bpy.context.collection.objects.link(spir)
spir.parent = mov
spir.location = (*P['bil'], 0.0)

# ponti con côtes de Genève
PONTI = {
    'Ponte del bariletto': [(-0.55, 0.45, 0.66), (-1.2, -0.3, 0.2), (-0.2, 1.22, 0.18)],
    'Ponte del treno': [(0.0, 0.0, 0.16), (0.55, -0.36, 0.13), (0.12, -0.86, 0.13), (-0.25, -1.3, 0.2)],
    'Ponte di scappamento': [(0.74, -0.84, 0.1), (0.98, -0.46, 0.09), (1.2, -0.92, 0.14)],
    'Ponte del bilanciere': [(0.95, 0.16, 0.15), (1.18, 0.78, 0.15)],
}
ponti = []
for nm, circ in PONTI.items():
    z0 = 0.25 if 'bilanciere' not in nm else 0.27
    ponti.append(part(prism(nm, hull(circ), z0, 0.065, MM['cotes'], bev=0.018)))
# piedini dei ponti fino alla platina
bm = bmesh.new()
for x, y in ((-1.2, -0.3), (-0.2, 1.22), (-0.25, -1.3), (1.2, -0.92), (1.18, 0.78)):
    cyl_into(bm, 0.09, 0.12, 0.27, T((x, y, 0)), seg=20)
part(finish('Pilastri', bm, MM['plate']))

# rubini nei castoni e viti azzurrate
bm_c, bm_r, bm_v = bmesh.new(), bmesh.new(), bmesh.new()
for k in ('cen', 'ter', 'qua', 'sca', 'anc', 'bil'):
    x, y = P[k]
    z = 0.315 if k != 'bil' else 0.335
    ring_into(bm_c, 0.04, 0.085, z, z + 0.022, 32, T((x, y, 0)))
    cyl_into(bm_r, 0.045, z, z + 0.018, T((x, y, 0)), seg=24)
for x, y in ((-1.2, -0.3), (-0.2, 1.22), (-0.25, -1.3), (1.2, -0.92), (1.18, 0.78), (-0.9, 0.95), (0.32, -0.6)):
    cyl_into(bm_v, 0.065, 0.315 + (0.02 if (x, y) == (1.18, 0.78) else 0), 0.35, T((x, y, 0)), seg=24)
    box_into(bm_v, (0.11, 0.018, 0.02), T((x, y, 0.352)) @ Rz(x * 3 + y))
part(finish('Castoni', bm_c, MM['gold']))
part(finish('Rubini', bm_r, MM['ruby'], smooth=True))
part(finish('Viti', bm_v, MM['blued']))

# racchetta di regolazione sopra il bilanciere
part(prism('Racchetta', [(0.93, 0.13), (0.97, 0.13), (0.62, -0.16), (0.6, -0.12)], 0.335, 0.015, MM['polish'], bev=0.003))

# rocchetto di carica sopra il bariletto: raggiatura soleil
cri = gear('Rocchetto', 0.42, 48, 0.0, 0.04, spokes=0, mat=MM['sun'], hub=0.35)
cri.parent = mov
cri.location = (*P['bar'], 0.315)
corona_ruota = gear('Ruota della corona', 0.2, 30, 0.0, 0.035, spokes=0, mat=MM['sun'], hub=0.16)
corona_ruota.parent = mov
corona_ruota.location = (-1.05, -0.62, 0.315)

# rotore: mezzaluna con côtes, peso in oro sul bordo, cuscinetto centrale
rot = part(bpy.data.objects.new('Rotore', None))
bpy.context.collection.objects.link(rot)
rot.location = (0, 0, 0)
arc = lambda r, a0, a1, n: [(r * math.cos(a0 + (a1 - a0) * i / n), r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
plate_pts = arc(1.22, -math.pi / 2, math.pi / 2, 48) + arc(0.24, math.pi / 2, -math.pi / 2, 16)
rp = prism('Rotore piastra', plate_pts, 0.42, 0.045, MM['cotes'], bev=0.01)
rp.parent = rot
wt_pts = arc(1.42, -math.pi / 2, math.pi / 2, 64) + arc(1.19, math.pi / 2, -math.pi / 2, 48)
rw = prism('Rotore peso', wt_pts, 0.4, 0.1, MM['gold2'], bev=0.015)
rw.parent = rot
bm = bmesh.new()
ring_into(bm, 0.1, 0.25, 0.38, 0.5, 48)
for i in range(3):
    a = i / 3 * TAU + 0.5
    cyl_into(bm, 0.04, 0.47, 0.51, T((0.18 * math.cos(a), 0.18 * math.sin(a), 0)), seg=16)
finish('Cuscinetto', bm, MM['polish'], smooth=False).parent = rot
bm = bmesh.new()
for i in range(3):
    a = i / 3 * TAU + 0.5
    box_into(bm, (0.06, 0.012, 0.01), T((0.18 * math.cos(a), 0.18 * math.sin(a), 0.512)) @ Rz(a))
finish('Viti cuscinetto', bm, MM['blued']).parent = rot

# ---------- la cassa si apre sul retro: niente fondo pieno sotto il movimento ----------
old = bpy.data.objects.get('Cassa')
if old:
    bpy.data.objects.remove(old, do_unlink=True)
own(lathe('Cassa', [
    (1.58, DIAL_Z - 0.02), (1.58, -0.5), (1.5, -0.56), (1.5, -0.62), (1.72, -0.59), (1.86, -0.52), (1.98, -0.46), (2.07, -0.38), (2.1, -0.28),
    (2.1, 0.18), (2.07, 0.28), (1.99, 0.33), (1.84, 0.34), (1.8, 0.3), (1.8, DIAL_Z - 0.02),
], M['brushed'], closed=True))
# disco sotto il quadrante: nasconde l'interno quando si guarda dal retro
own(lathe('Piatto quadrante', [(0, DIAL_Z - 0.02), (1.6, DIAL_Z - 0.02), (1.6, DIAL_Z - 0.05), (0, DIAL_Z - 0.05)], M['rehaut'], closed=True))

# ---------- luci per il retro (prima era tutto illuminato dall'alto) ----------
area('Chiave retro', (-6, -5, -11), (6, 4), 3600, '#fff3e6')
area('Striscia retro', (7, 3, -9), (1.0, 12), 3400, '#eaf2ff')
area('Striscia retro 2', (-2, 8, -10), (12, 0.8), 2200, '#ffffff')

# ---------- tempo del meccanismo: ralenti durante la macro ----------
def speed(f):
    return 1.0 - 0.82 * (sstep((f - 430) / 70) - sstep((f - 700) / 70))


tau = [0.0] * (N + 2)
for f in range(2, N + 2):
    tau[f] = tau[f - 1] + speed(f) / FPS

BAL_HZ, AMP = 2.5, math.radians(230)
sec = bpy.data.objects['Lancetta secondi']
sec.animation_data_clear()
fondello = bpy.data.objects['Fondello']
F0 = fondello.matrix_basis.copy()


def key_rot(ob, f, z):
    ob.rotation_euler.z = z
    ob.keyframe_insert('rotation_euler', index=2, frame=f)


for f in range(1, N + 1):
    t = tau[f]
    ph = BAL_HZ * 2 * t                   # mezze oscillazioni
    n, fr = math.floor(ph), ph - math.floor(ph)
    th = AMP * math.sin(math.pi * ph)
    key_rot(bil, f, th)
    # spirale: segue il bilanciere a metà e respira
    key_rot(spir, f, th * 0.5)
    s_ = 1 + 0.045 * math.sin(math.pi * ph)
    spir.scale = (s_, s_, 1)
    spir.keyframe_insert('scale', frame=f)
    # scappamento: scatto di mezzo dente a ogni passaggio del bilanciere per il centro
    step = n + sstep(fr / 0.16)
    key_rot(W['sca'], f, -step * TAU / 30)
    key_rot(ancora, f, math.radians(7) * math.cos(math.pi * (n + sstep(fr / 0.16))))
    # treno: avanza al ritmo dello scappamento (rapporti stilizzati ma nel verso giusto)
    key_rot(W['qua'], f, step * TAU / 30 / 8)
    key_rot(W['ter'], f, -step * TAU / 30 / 8 / 7.5)
    key_rot(W['cen'], f, step * TAU / 30 / 8 / 7.5 / 8)
    key_rot(W['bar'], f, -t * 0.02)
    key_rot(cri, f, (sstep((f - 300) / 90) * 0.9 - sstep((f - 760) / 60) * 0.9))
    # rotore: oscilla quando l'orologio si muove, poi si solleva e si scosta per scoprire i ponti
    swing = math.radians(300) * sstep((f - 240) / 60) * math.exp(-max(0, f - 300) / 90) * math.sin(max(0, f - 240) / 26)
    spin = math.radians(-120) * sstep((f - 330) / 90) + math.radians(120) * sstep((f - 760) / 70)
    up = sstep((f - 360) / 80) - sstep((f - 750) / 80)
    rot.location = (0.0, 0.0, 0.0)
    rot.matrix_basis = T((0, 0, 3.2 * up)) @ T((2.2 * up, -1.0 * up, 0)) @ Matrix.Rotation(-0.5 * up, 4, 'Y') @ Rz(swing + spin)
    rot.keyframe_insert('location', frame=f)
    rot.keyframe_insert('rotation_euler', frame=f)
    # fondello: si svita (-40°), si stacca e vola via; rientra e si riavvita alla fine
    uns = sstep((f - 150) / 50) - sstep((f - 835) / 45)
    away = sstep((f - 200) / 60) - sstep((f - 790) / 50)
    fondello.matrix_basis = T((4.5 * away, -1.5 * away, -0.35 * uns - 6.5 * away)) @ Matrix.Rotation(1.2 * away, 4, 'Y') @ Rz(math.radians(-40) * uns) @ F0
    fondello.keyframe_insert('location', frame=f)
    fondello.keyframe_insert('rotation_euler', frame=f)
    # secondi: 8 scatti al secondo, come un automatico a 4 Hz
    sec.rotation_euler.z = -((30 + math.floor(t * 8) / 8) / 60 * TAU)
    sec.keyframe_insert('rotation_euler', index=2, frame=f)

# ---------- camera: perno orbitale con chiavi morbide (un'unica ripresa) ----------
bpy.context.view_layer.update()
def world_of(ob, local=(0, 0, 0)):
    return ob.matrix_world @ Vector(local)


P_CEN = root.matrix_world @ Vector((0, 0, -0.3))
P_BACK = world_of(mov, (0, 0, 0.3))
P_TRENO = world_of(mov, (0.45, -0.45, 0.25))
P_BIL = world_of(mov, (P['bil'][0], P['bil'][1], 0.2))

cam.animation_data_clear()
cam.constraints.clear()
target.animation_data_clear()
cam.parent = target
cam.matrix_parent_inverse = Matrix.Identity(4)
cam.rotation_euler = (0, 0, 0)
tc = cam.constraints.new('TRACK_TO')
tc.target = target
tc.track_axis = 'TRACK_NEGATIVE_Z'
tc.up_axis = 'UP_Y'
# fotogramma: azimut°, elevazione°, distanza, focale, mira, diaframma
KEYS = [
    (1, 40, 46, 21.0, 85, P_CEN, 2.8),
    (80, 20, 30, 21.0, 85, P_CEN, 2.8),
    (160, -30, -16, 24.0, 70, P_CEN, 4.0),
    (240, -55, -60, 18.0, 70, P_BACK, 5.6),
    (330, -90, -68, 13.0, 70, P_BACK, 5.6),
    (430, -130, -58, 8.5, 85, P_TRENO, 8.0),
    (530, -165, -46, 4.6, 100, P_BIL, 11.0),
    (640, -205, -40, 3.6, 100, P_BIL, 11.0),
    (730, -240, -56, 8.0, 85, P_TRENO, 8.0),
    (820, -290, -64, 17.0, 70, P_BACK, 5.6),
    (900, -352, 50, 19.5, 85, P_CEN, 2.8),
]
target.rotation_mode = 'XYZ'
for f, az, el, dd, lens, tp, fs in KEYS:
    target.location = tp
    target.rotation_euler = (-math.radians(el), 0, math.radians(az))
    cam.location = (0, -dd, 0)
    cd.lens = lens
    cd.dof.aperture_fstop = fs
    target.keyframe_insert('location', frame=f)
    target.keyframe_insert('rotation_euler', frame=f)
    cam.keyframe_insert('location', frame=f)
    cd.keyframe_insert('lens', frame=f)
    cd.dof.keyframe_insert('aperture_fstop', frame=f)
cd.clip_start = 0.05

scene.render.use_motion_blur = True
scene.render.motion_blur_shutter = 0.5
