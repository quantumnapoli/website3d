# TELAIO T1 — orologio di fantasia costruito interamente in codice (bpy) per un film Cycles in piano sequenza.
# Cassa a botte curvata, a sandwich: fondo in carbonio a strati, carrure in titanio, lunetta in carbonio con sei viti.
# Movimento scheletrato a vista: telaio a traliccio, bariletto a ore 12 con la molla visibile, treno di ruote, tourbillon
# a ore 6 con gabbia che gira, bilanciere che oscilla e scappamento. Nessuna scritta e nessun logo nel modello.
# Unità: 1 = 1 cm. Uso: lo script costruisce la scena e non chiama il render (RenderBoy o prova locale).
# Variabili d'ambiente: TELAIO_RES ("1280x720"), TELAIO_SAMPLES, TELAIO_VIDEO (1 = mp4), TELAIO_PORTRAIT (1 = 720x1280).
import bpy, bmesh, math, os
from mathutils import Vector, Matrix

TAU = math.tau
scene = bpy.context.scene
FPS, N = 30, 1080
PORTRAIT = os.environ.get('TELAIO_PORTRAIT', '0') == '1'

for ob in list(bpy.data.objects):
    bpy.data.objects.remove(ob, do_unlink=True)
for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras, bpy.data.curves):
    for d in list(coll):
        coll.remove(d)
scene.unit_settings.system = 'METRIC'
scene.unit_settings.scale_length = 0.01


def lin(hexstr):
    h = hexstr.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (1.0,)


def sstep(x):
    x = max(0.0, min(1.0, x))
    return x * x * x * (x * (6 * x - 15) + 10)


def T(v):
    return Matrix.Translation(Vector(v))


def Rz(a):
    return Matrix.Rotation(a, 4, 'Z')


# ---------- materiali ----------
def principled(name, color, metallic=0.0, rough=0.5, aniso=0.0, radial=False, coat=0.0, emit=0.0, spec=0.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(color)
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Roughness'].default_value = rough
    b.inputs['Specular IOR Level'].default_value = spec
    if aniso:
        b.inputs['Anisotropic'].default_value = aniso
        if radial:
            t = nt.nodes.new('ShaderNodeTangent')
            t.direction_type = 'RADIAL'
            t.axis = 'Z'
            nt.links.new(t.outputs['Tangent'], b.inputs['Tangent'])
    if coat:
        b.inputs['Coat Weight'].default_value = coat
        b.inputs['Coat Roughness'].default_value = 0.04
    if emit:
        b.inputs['Emission Color'].default_value = lin(color)
        b.inputs['Emission Strength'].default_value = emit
    return m


def carbon(name):
    """carbonio a strati sottili (tipo TPT): bande ondulate lungo Z, nere e grafite, con vernice lucida"""
    m = principled(name, '#101012', 0.0, 0.32, coat=0.6)
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1.0, 1.0, 1.0)
    wv = nt.nodes.new('ShaderNodeTexWave')
    wv.wave_type = 'BANDS'
    wv.bands_direction = 'Z'
    wv.inputs['Scale'].default_value = 13.0
    wv.inputs['Distortion'].default_value = 9.0
    wv.inputs['Detail'].default_value = 4.0
    wv.inputs['Detail Scale'].default_value = 1.4
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    nt.links.new(mp.outputs['Vector'], wv.inputs['Vector'])
    cr = nt.nodes.new('ShaderNodeValToRGB')
    cr.color_ramp.elements[0].position = 0.45
    cr.color_ramp.elements[0].color = lin('#0a0a0b')
    cr.color_ramp.elements[1].position = 0.56
    cr.color_ramp.elements[1].color = lin('#3a3c41')
    nt.links.new(wv.outputs['Fac'], cr.inputs['Fac'])
    nt.links.new(cr.outputs['Color'], b.inputs['Base Color'])
    rr = nt.nodes.new('ShaderNodeMapRange')
    rr.inputs['To Min'].default_value = 0.42
    rr.inputs['To Max'].default_value = 0.22
    nt.links.new(wv.outputs['Fac'], rr.inputs['Value'])
    nt.links.new(rr.outputs['Result'], b.inputs['Roughness'])
    return m


def rubber(name):
    m = principled(name, '#0c0c0d', 0.0, 0.55, spec=0.3)
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    wv = nt.nodes.new('ShaderNodeTexWave')
    wv.wave_type = 'BANDS'
    wv.bands_direction = 'Y'
    wv.inputs['Scale'].default_value = 2.2
    wv.wave_profile = 'TRI'
    nt.links.new(tc.outputs['Object'], wv.inputs['Vector'])
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = 0.35
    bp.inputs['Distance'].default_value = 0.02
    nt.links.new(wv.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m


def glass(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    out = nt.nodes['Material Output']
    b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (0.97, 0.985, 1.0, 1)
    b.inputs['Roughness'].default_value = 0.0
    b.inputs['IOR'].default_value = 1.77
    b.inputs['Specular IOR Level'].default_value = 0.07
    b.inputs['Transmission Weight'].default_value = 1.0
    lp = nt.nodes.new('ShaderNodeLightPath')
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    mix = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(lp.outputs['Is Shadow Ray'], mix.inputs['Fac'])
    nt.links.new(b.outputs['BSDF'], mix.inputs[1])
    nt.links.new(tr.outputs['BSDF'], mix.inputs[2])
    nt.links.new(mix.outputs['Shader'], out.inputs['Surface'])
    return m


def ruby():
    m = principled('Rubino', '#b3122f', rough=0.03)
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Transmission Weight'].default_value = 1.0
    b.inputs['IOR'].default_value = 1.76
    return m


ARANCIO = '#ff5a1f'
M = {
    'carbon': carbon('Carbonio a strati'),
    'ti': principled('Titanio satinato', '#a9adb2', 1.0, 0.26, aniso=0.55, radial=True),
    'tipol': principled('Titanio lucido', '#c4c7cb', 1.0, 0.1),
    'pvd': principled('Titanio grigio scuro', '#45484e', 1.0, 0.3),
    'rod': principled('Ruote rodiate', '#d9dcdf', 1.0, 0.14),
    'acc': principled('Acciaio lucido', '#e8eaec', 1.0, 0.06),
    'tis': principled('Titanio sabbiato', '#9a9ea3', 1.0, 0.38),
    'lanc': principled('Lancette rutenio', '#4a4e55', 1.0, 0.32),
    'or': principled('Arancio', ARANCIO, 0.15, 0.32, coat=0.5),
    'nero': principled('Rehaut nero', '#0e0f11', 0.0, 0.6),
    'lume': principled('Luminova', '#eef3e6', 0.0, 0.4, emit=0.25),
    'rub': rubber('Caucciù'),
    'glass': glass('Zaffiro'),
    'ruby': ruby(),
}


# ---------- geometria ----------
def obj_from_bm(name, bm, mat, smooth=True, sharp=35):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        me.shade_smooth()
        me.set_sharp_from_angle(angle=math.radians(sharp))
    ob = bpy.data.objects.new(name, me)
    me.materials.append(mat)
    bpy.context.collection.objects.link(ob)
    return ob


def bevel(ob, w, seg=2):
    mo = ob.modifiers.new('Smusso', 'BEVEL')
    mo.width = w
    mo.segments = seg
    mo.limit_method = 'ANGLE'
    mo.harden_normals = False
    return mo


def tonneau(a, b, n=3.0, bulge=0.07, seg=160):
    """sagoma a botte: superellisse con i fianchi gonfi"""
    pts = []
    for i in range(seg):
        t = i / seg * TAU
        c, s = math.cos(t), math.sin(t)
        x = a * math.copysign(abs(c) ** (2 / n), c)
        y = b * math.copysign(abs(s) ** (2 / n), s)
        x *= 1 + bulge * (1 - (y / b) ** 2)
        pts.append((x, y))
    return pts


K_BEND = 0.028  # curvatura della cassa verso il polso


def zb(y):
    return -K_BEND * y * y


def loft(name, loops, mat, closed_ends=(False, False), smooth=True, sharp=40, bend=True):
    """unisce anelli (lista di [(x, y, z)]) con lo stesso numero di punti"""
    bm = bmesh.new()
    V = [[bm.verts.new((x, y, z + (zb(y) if bend else 0))) for x, y, z in L] for L in loops]
    n = len(V[0])
    for k in range(len(V) - 1):
        A, B = V[k], V[k + 1]
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((A[i], A[j], B[j], B[i]))
    if closed_ends[0]:
        bm.faces.new(list(reversed(V[0])))
    if closed_ends[1]:
        bm.faces.new(V[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj_from_bm(name, bm, mat, smooth=smooth, sharp=sharp)


def tl(a, b, z, n=3.0, bulge=0.07):
    return [(x, y, z) for x, y in tonneau(a, b, n, bulge)]


def box_into(bm, size, mw):
    r = bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.transform(bm, matrix=mw @ Matrix.Diagonal((*size, 1)), verts=r['verts'])


def cyl_into(bm, r, z0, z1, mw=Matrix.Identity(4), seg=24):
    res = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r, radius2=r, depth=z1 - z0)
    bmesh.ops.transform(bm, matrix=mw @ T((0, 0, (z0 + z1) / 2)), verts=res['verts'])


def ring_into(bm, ri, ro, z0, z1, seg=64, mw=Matrix.Identity(4)):
    vs = []
    for r, z in ((ro, z0), (ro, z1), (ri, z1), (ri, z0)):
        vs.append([bm.verts.new(mw @ Vector((r * math.cos(i / seg * TAU), r * math.sin(i / seg * TAU), z))) for i in range(seg)])
    for k in range(4):
        A, B = vs[k], vs[(k + 1) % 4]
        for i in range(seg):
            j = (i + 1) % seg
            bm.faces.new((A[i], A[j], B[j], B[i]))


def finish(name, bm, mat, smooth=False):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj_from_bm(name, bm, mat, smooth=smooth)


def prism(name, pts, z0, h, mat, bev=0.0):
    bm = bmesh.new()
    vs = [bm.verts.new((x, y, z0)) for x, y in pts]
    f = bm.faces.new(vs)
    bmesh.ops.recalc_face_normals(bm, faces=[f])
    if f.normal.z < 0:
        f.normal_flip()
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    nv = [g for g in ext['geom'] if isinstance(g, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, vec=(0, 0, h), verts=nv)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = obj_from_bm(name, bm, mat)
    if bev:
        bevel(ob, bev, 2)
    return ob


def bar(name, p0, p1, w, z0, h, mat, bev=0.012):
    p0, p1 = Vector(p0), Vector(p1)
    d = (p1 - p0).normalized()
    nrm = Vector((-d.y, d.x)) * (w / 2)
    pts = [p0 + nrm, p1 + nrm, p1 - nrm, p0 - nrm]
    return prism(name, [(p.x, p.y) for p in pts], z0, h, mat, bev)


def hull(circles, seg=20):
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


def gear(name, r, n, z0, h, spokes=5, mat=None, club=False, hub=0.06, curved=False):
    bm = bmesh.new()
    seg = max(64, n * 2)
    ring_into(bm, r * 0.8, r * 0.92, z0, z0 + h, seg)
    tw = 0.55 * TAU * r / n
    for i in range(n):
        a = i / n * TAU
        L = r * (0.12 if not club else 0.16)
        box_into(bm, (L, tw * (0.7 if club else 1), h), T((r * 0.92 * math.cos(a), r * 0.92 * math.sin(a), z0 + h / 2)) @ Rz(a + (0.45 if club else 0)) @ T((L / 2 - 0.004, 0, 0)))
    cyl_into(bm, hub, z0 - 0.02, z0 + h + 0.02, seg=20)
    for i in range(spokes):
        a = i / spokes * TAU + 0.3
        if curved:  # razze curve: tre segmenti che girano
            prev = Vector((hub * math.cos(a), hub * math.sin(a)))
            for k in range(1, 4):
                rr = hub + (r * 0.82 - hub) * k / 3
                aa = a + 0.35 * k / 3
                cur = Vector((rr * math.cos(aa), rr * math.sin(aa)))
                d = cur - prev
                mid = (cur + prev) / 2
                box_into(bm, (d.length + r * 0.05, r * 0.07, h * 0.85), T((mid.x, mid.y, z0 + h / 2)) @ Rz(math.atan2(d.y, d.x)))
                prev = cur
        else:
            L = r * 0.82 - hub
            box_into(bm, (L, r * 0.08, h * 0.85), T(((hub + L / 2) * math.cos(a), (hub + L / 2) * math.sin(a), z0 + h / 2)) @ Rz(a))
    return finish(name, bm, mat or M['rod'])


def spiral(name, r0, pitch, turns, z, mat, depth=0.004, flat=False):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = depth
    cu.bevel_resolution = 2
    sp = cu.splines.new('POLY')
    npt = int(turns * 48)
    sp.points.add(npt - 1)
    for i in range(npt):
        th = i / 48 * TAU
        r = r0 + pitch * th / TAU
        sp.points[i].co = (r * math.cos(th), r * math.sin(th), z, 1)
    ob = bpy.data.objects.new(name, cu)
    cu.materials.append(mat)
    bpy.context.collection.objects.link(ob)
    return ob


root = bpy.data.objects.new('TELAIO', None)
bpy.context.collection.objects.link(root)


def own(ob, parent=None):
    ob.parent = parent or root
    return ob


# ---------- cassa a sandwich ----------
A, B = 2.0, 2.45            # semiassi della botte
# fondo in carbonio (chiuso)
own(loft('Fondo carbonio', [tl(A - 0.18, B - 0.18, -0.62), tl(A - 0.04, B - 0.04, -0.58), tl(A, B, -0.5), tl(A, B, -0.2)], M['carbon'], (True, False), sharp=30))
# carrure in titanio, leggermente sporgente
own(loft('Carrure titanio', [tl(A, B, -0.2), tl(A + 0.05, B + 0.05, -0.16), tl(A + 0.05, B + 0.05, 0.16), tl(A, B, 0.2)], M['ti'], sharp=30))
# lunetta in carbonio con bordo smussato verso il vetro
own(loft('Lunetta carbonio', [tl(A, B, 0.2), tl(A, B, 0.36), tl(A - 0.08, B - 0.08, 0.46), tl(1.66, 2.08, 0.48), tl(1.62, 2.04, 0.42)], M['carbon'], sharp=28))
# interno della cassa (pareti scure) e rehaut inclinato nero
own(loft('Pareti interne', [tl(1.62, 2.04, 0.42), tl(1.62, 2.04, -0.45), tl(0.01, 0.01, -0.45)], M['nero'], sharp=60))
own(loft('Rehaut', [tl(1.62, 2.04, 0.41), tl(1.46, 1.86, 0.27), tl(1.44, 1.84, 0.25)], M['nero'], sharp=60))
# vetro zaffiro curvo
own(loft('Vetro', [tl(1.64, 2.06, 0.44), tl(1.64, 2.06, 0.5), tl(0.01, 0.01, 0.53)], M['glass'], (False, False), sharp=80))
own(loft('Vetro sotto', [tl(1.64, 2.06, 0.44), tl(0.01, 0.01, 0.47)], M['glass'], sharp=80))

# sei viti esagonali nella lunetta, con anello arancio
bm_v, bm_o = bmesh.new(), bmesh.new()
for t in (0.125, 0.25, 0.375, 0.625, 0.75, 0.875):
    a = t * TAU
    p = tonneau(A - 0.19, B - 0.19)[int(t * 160) % 160]
    z = 0.43 + zb(p[1])
    mw = T((p[0], p[1], z))
    cyl_into(bm_v, 0.105, 0.0, 0.05, mw @ Rz(a * 0.7), seg=6)
    ring_into(bm_o, 0.115, 0.135, -0.01, 0.035, 24, mw)
own(finish('Viti lunetta', bm_v, M['tipol']))
own(finish('Anelli viti', bm_o, M['or']))

# indici sul rehaut: barrette luminose, a ore 12 doppia arancio
bm_i, bm_io = bmesh.new(), bmesh.new()
for h in range(12):
    ang = h / 12 * TAU
    d = Vector((math.sin(ang), math.cos(ang)))
    # punto sul contorno: raggio della botte in quella direzione
    lo, hi = 0.0, 3.0
    for _ in range(30):
        mid = (lo + hi) / 2
        x, y = d.x * mid, d.y * mid
        inside = abs(x / 1.54) ** 3 + abs(y / 1.95) ** 3 < 1
        lo, hi = (mid, hi) if inside else (lo, mid)
    p = d * lo
    z = 0.33 + zb(p.y)
    mw = T((p.x, p.y, z)) @ Rz(-ang) @ Matrix.Rotation(math.radians(38), 4, 'X')
    if h == 0:
        box_into(bm_io, (0.05, 0.2, 0.025), mw @ T((-0.045, 0, 0)))
        box_into(bm_io, (0.05, 0.2, 0.025), mw @ T((0.045, 0, 0)))
    else:
        box_into(bm_i, (0.055 if h % 3 == 0 else 0.035, 0.18, 0.025), mw)
own(finish('Indici', bm_i, M['lume']))
own(finish('Indice 12', bm_io, M['or']))

# corona a ore 3 con protezione
crown = own(bpy.data.objects.new('Corona', None))
bpy.context.collection.objects.link(crown)
crown.location = (A * 1.07 + 0.05, 0.0, 0.0)
bm = bmesh.new()
cyl_into(bm, 0.12, 0.0, 0.22, Matrix.Rotation(math.pi / 2, 4, 'Y'), seg=24)
finish('Tubo corona', bm, M['tipol']).parent = crown
bm = bmesh.new()
cyl_into(bm, 0.34, 0.2, 0.52, Matrix.Rotation(math.pi / 2, 4, 'Y'), seg=48)
finish('Testa corona', bm, M['tis']).parent = crown
bm = bmesh.new()
cyl_into(bm, 0.24, 0.5, 0.55, Matrix.Rotation(math.pi / 2, 4, 'Y'), seg=48)
finish('Fondo corona', bm, M['pvd']).parent = crown
bm = bmesh.new()
cyl_into(bm, 0.09, 0.52, 0.565, Matrix.Rotation(math.pi / 2, 4, 'Y'), seg=6)
finish('Vite corona', bm, M['or']).parent = crown
bm = bmesh.new()
for i in range(18):
    a = i / 18 * TAU
    box_into(bm, (0.24, 0.07, 0.06), Matrix.Rotation(a, 4, 'X') @ T((0.36, 0, 0.345)))
ob = finish('Gommatura corona', bm, M['or'])
ob.parent = crown
for sy in (-1, 1):
    g = own(prism('Spalla corona', [(A + 0.02, sy * 0.38), (A + 0.42, sy * 0.42), (A + 0.42, sy * 0.58), (A - 0.05, sy * 0.72)], -0.15, 0.3, M['carbon'], bev=0.03))

# cinturino in caucciù: nastro curvo che scende verso il polso
def strap(sgn):
    loops = []
    nseg = 48
    for k in range(nseg + 1):
        s = k / nseg * 5.0
        y = sgn * (B - 0.35 + s)
        z0 = -0.12 - 0.075 * s * s
        w = 1.35 - 0.12 * s / 5
        th = 0.34 - 0.06 * s / 5
        # direzione del nastro per tenere costante lo spessore
        dz = -0.15 * s
        nz = Vector((0, -sgn * dz, 1)).normalized()
        ring = []
        for i in range(24):
            t = i / 24 * TAU
            c, sn = math.cos(t), math.sin(t)
            x = w * math.copysign(abs(c) ** 0.4, c)
            zz = th / 2 * math.copysign(abs(sn) ** 0.6, sn)
            ring.append((x, y + nz.y * zz, z0 + nz.z * zz))
        loops.append(ring)
    return own(loft('Cinturino ' + ('alto' if sgn > 0 else 'basso'), loops, M['rub'], (True, True), sharp=70, bend=False))


strap(1)
strap(-1)

# ---------- movimento scheletrato ----------
mov = own(bpy.data.objects.new('Movimento', None))
bpy.context.collection.objects.link(mov)
mov.location = (0, 0, -0.02)
P_BAR, P_TB, P_TER = (0.0, 1.0), (0.0, -1.02), (0.86, -0.12)


def mpart(ob):
    ob.parent = mov
    return ob


# telaio a traliccio (titanio grigio scuro, bordi lucidi)
mpart(loft('Telaio contorno', [tl(1.44, 1.84, -0.3), tl(1.44, 1.84, -0.16), tl(1.24, 1.64, -0.16), tl(1.24, 1.64, -0.3)], M['pvd'], sharp=30, bend=False))
bm = bmesh.new()
ring_into(bm, 0.7, 0.84, -0.3, -0.16, 96, T((*P_BAR, 0)))
ring_into(bm, 0.78, 0.92, -0.3, -0.16, 96, T((*P_TB, 0)))
finish('Telaio anelli', bm, M['pvd'])
mpart(bpy.data.objects['Telaio anelli'])
for nm, p0, p1 in (('Traversa', (-1.3, 0.0), (1.3, 0.0)), ('Diagonale sx', (-1.25, 1.2), (-0.35, -0.2)), ('Diagonale dx', (1.25, 1.2), (0.35, -0.2)),
                   ('Diagonale bassa sx', (-1.3, -0.5), (-0.6, -1.3)), ('Diagonale bassa dx', (1.3, -0.5), (0.6, -1.3))):
    mpart(bar(nm, p0, p1, 0.17, -0.3, 0.14, M['pvd'], bev=0.02))
bm = bmesh.new()
cyl_into(bm, 0.26, -0.3, -0.16, seg=48)
mpart(finish('Mozzo centrale', bm, M['pvd']))

# bariletto a ore 12: tamburo scheletrato con la molla a vista
bar_o = mpart(bpy.data.objects.new('Bariletto', None))
bpy.context.collection.objects.link(bar_o)
bar_o.location = (*P_BAR, 0)
g = gear('Tamburo', 0.68, 96, -0.12, 0.06, spokes=0, mat=M['rod'], hub=0.0)
g.parent = bar_o
bm = bmesh.new()
for i in range(6):
    a = i / 6 * TAU
    box_into(bm, (0.5, 0.06, 0.05), T((0.33 * math.cos(a), 0.33 * math.sin(a), 0.02)) @ Rz(a))
cyl_into(bm, 0.14, -0.02, 0.07, seg=32)
ob = finish('Coperchio bariletto', bm, M['rod'])
ob.parent = bar_o
ob = spiral('Molla', 0.16, 0.042, 11, -0.04, M['acc'], depth=0.012)
ob.parent = bar_o
bm = bmesh.new()
ring_into(bm, 0.58, 0.63, -0.1, 0.06, 96)
ob = finish('Parete tamburo', bm, M['rod'])
ob.parent = bar_o

# ruota centrale e terza ruota (razze curve)
wc = mpart(gear('Ruota centrale', 0.42, 80, -0.08, 0.035, spokes=5, curved=True))
wc.location = (0, 0, 0)
wt = mpart(gear('Terza ruota', 0.4, 72, -0.04, 0.035, spokes=5, curved=True))
wt.location = (*P_TER, 0)
# ruota fissa dei secondi sotto la gabbia
wf = mpart(gear('Ruota fissa', 0.74, 96, -0.15, 0.03, spokes=0, mat=M['rod'], hub=0.0))
wf.location = (*P_TB, 0)

# ponti superiori: X sul bariletto, ponte del treno, ponte volante del tourbillon
for nm, p0, p1 in (('Ponte X a', (-1.15, 1.55), (1.15, 0.45)), ('Ponte X b', (1.15, 1.55), (-1.15, 0.45)),
                   ('Ponte treno', (1.32, -0.7), (0.15, 0.35)), ('Ponte volante', (-1.3, -1.6), (-0.42, -1.25))):
    mpart(bar(nm, p0, p1, 0.16, 0.08, 0.07, M['ti'], bev=0.02))
bm = bmesh.new()
ring_into(bm, 0.1, 0.2, 0.08, 0.15, 48, T((*P_BAR, 0)))
ring_into(bm, 0.07, 0.15, 0.08, 0.15, 48, T((*P_TER, 0)))
mpart(finish('Cuscinetti ponti', bm, M['tipol']))
# rubini e viti nere sui ponti
bm_r, bm_s = bmesh.new(), bmesh.new()
for x, y in (P_BAR, P_TER, (0.0, 0.0)):
    cyl_into(bm_r, 0.06, 0.145, 0.16, T((x, y, 0)), seg=24)
for x, y in ((-1.15, 1.55), (1.15, 1.55), (-1.15, 0.45), (1.15, 0.45), (1.32, -0.7), (-1.3, -1.6)):
    cyl_into(bm_s, 0.075, 0.15, 0.19, T((x, y, 0)), seg=20)
    box_into(bm_s, (0.12, 0.02, 0.02), T((x, y, 0.195)) @ Rz(x * 2 + y))
mpart(finish('Rubini', bm_r, M['ruby'], smooth=True))
mpart(finish('Viti ponti', bm_s, M['or']))

# ---------- tourbillon ----------
tb = mpart(bpy.data.objects.new('Tourbillon', None))
bpy.context.collection.objects.link(tb)
tb.location = (*P_TB, 0)


def tpart(ob):
    ob.parent = tb
    return ob


bm = bmesh.new()
ring_into(bm, 0.5, 0.6, -0.12, -0.08, 96)
for i in range(3):
    a = i / 3 * TAU + 0.5
    cyl_into(bm, 0.035, -0.1, 0.16, T((0.56 * math.cos(a), 0.56 * math.sin(a), 0)), seg=16)
tpart(finish('Gabbia inferiore', bm, M['tipol']))
arms = hull([(0, 0, 0.12)] + [(0.52 * math.cos(i / 3 * TAU + 0.5), 0.52 * math.sin(i / 3 * TAU + 0.5), 0.06) for i in range(1)], 16)
for i in range(3):
    a = i / 3 * TAU + 0.5
    tpart(bar('Braccio gabbia', (0, 0), (0.56 * math.cos(a), 0.56 * math.sin(a)), 0.08, 0.15, 0.035, M['ti'], bev=0.01))
bm = bmesh.new()
cyl_into(bm, 0.1, 0.15, 0.21, seg=32)
tpart(finish('Boccola gabbia', bm, M['or']))
bm = bmesh.new()
cyl_into(bm, 0.045, 0.2, 0.225, seg=20)
tpart(finish('Rubino gabbia', bm, M['ruby'], smooth=True))

bil = tpart(bpy.data.objects.new('Bilanciere', None))
bpy.context.collection.objects.link(bil)
bil.location = (0, 0, 0.0)
bm = bmesh.new()
ring_into(bm, 0.34, 0.39, -0.02, 0.03, 96)
for a in (0, math.pi / 2):
    box_into(bm, (0.72, 0.04, 0.025), T((0, 0, 0.0)) @ Rz(a))
cyl_into(bm, 0.04, -0.07, 0.1, seg=20)
for i in range(8):
    a = i / 8 * TAU + 0.2
    cyl_into(bm, 0.022, 0.0, 0.035, T((0.385 * math.cos(a), 0.385 * math.sin(a), 0.005)) @ Rz(a) @ Matrix.Rotation(math.pi / 2, 4, 'Y'), seg=10)
ob = finish('Anello bilanciere', bm, M['rod'])
ob.parent = bil
spir = tpart(spiral('Spirale', 0.06, 0.02, 12, 0.06, M['acc'], depth=0.0035))

esc = tpart(gear('Ruota scappamento', 0.14, 15, -0.07, 0.025, spokes=5, mat=M['acc'], club=True, hub=0.03))
esc.location = (0.3, -0.27, 0)
anc = tpart(bar('Ancora', (0.08, -0.1), (0.3, -0.12), 0.05, -0.05, 0.025, M['acc'], bev=0.004))
for i, (x, y) in enumerate(((0.22, -0.18), (0.36, -0.06))):
    tpart(prism('Paletta', [(x - 0.012, y - 0.03), (x + 0.012, y - 0.03), (x + 0.012, y + 0.03), (x - 0.012, y + 0.03)], -0.055, 0.03, M['ruby']))

# ---------- lancette scheletrate ----------
def hand(name, L, w, z, ang):
    outer = [(-w * 0.5, -0.25), (w * 0.5, -0.25), (w * 0.55, L * 0.75), (0, L), (-w * 0.55, L * 0.75)]
    inner = [(-w * 0.25, 0.12), (w * 0.25, 0.12), (w * 0.28, L * 0.7), (0, L * 0.86), (-w * 0.28, L * 0.7)]
    bm = bmesh.new()
    o = [bm.verts.new((x, y, z)) for x, y in outer]
    i_ = [bm.verts.new((x, y, z)) for x, y in inner]
    o2 = [bm.verts.new((x, y, z + 0.025)) for x, y in outer]
    i2 = [bm.verts.new((x, y, z + 0.025)) for x, y in inner]
    n = 5
    for k in range(n):
        j = (k + 1) % n
        bm.faces.new((o2[k], o2[j], i2[j], i2[k]))   # sopra
        bm.faces.new((o[k], i_[k], i_[j], o[j]))      # sotto
        bm.faces.new((o[k], o[j], o2[j], o2[k]))      # fianco esterno
        bm.faces.new((i_[k], i2[k], i2[j], i_[j]))    # fianco interno
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    h = obj_from_bm(name, bm, M['lanc'], smooth=False)
    tip = prism(name + ' punta', [(-w * 0.16, L * 0.73), (w * 0.16, L * 0.73), (0, L * 0.82)], z + 0.005, 0.022, M['lume'])
    tip.parent = h
    h.rotation_euler.z = -ang
    return own(h)


hh = hand('Lancetta ore', 0.95, 0.16, 0.25, (10 + 9 / 60) / 12 * TAU)
mh = hand('Lancetta minuti', 1.38, 0.12, 0.29, 9 / 60 * TAU)
bm = bmesh.new()
cyl_into(bm, 0.075, 0.2, 0.34, seg=32)
own(finish('Perno lancette', bm, M['or']))

# ---------- luci ----------
def area(name, loc, size, power, color='#ffffff', aim=(0, 0, 0)):
    Lg = bpy.data.lights.new(name, 'AREA')
    Lg.shape = 'RECTANGLE'
    Lg.size, Lg.size_y = size
    Lg.energy = power
    Lg.color = lin(color)[:3]
    ob = bpy.data.objects.new(name, Lg)
    bpy.context.collection.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return ob


chiave = area('Chiave', (-6, -5, 12), (8, 3), 2600, '#fff4ea')
chiave.visible_glossy = False
area('Striscia alta', (-2, 3, 14), (14, 0.7), 2400)
area('Striscia destra', (10, -1, 4), (1.0, 12), 3600, '#e8f0ff')
area('Controluce arancio', (-3, 11, 3), (10, 1.5), 1400, '#ffb48a')
sweep = area('Lama di luce', (-9, -6, 2), (0.5, 14), 9000, '#ffffff')

# le luci non si specchiano nel vetro (niente barre bianche sopra il movimento): light linking
ricevono = bpy.data.collections.new('Riceve luci')
for o in bpy.data.objects:
    if o.type in ('MESH', 'CURVE') and not o.name.startswith('Vetro'):
        ricevono.objects.link(o)
for o in bpy.data.objects:
    if o.type == 'LIGHT':
        o.light_linking.receiver_collection = ricevono

w = bpy.data.worlds.new('Fondo')
scene.world = w
w.use_nodes = True
nt = w.node_tree
nt.nodes.clear()
out = nt.nodes.new('ShaderNodeOutputWorld')
lp = nt.nodes.new('ShaderNodeLightPath')
cam_bg = nt.nodes.new('ShaderNodeBackground')
cam_bg.inputs['Color'].default_value = lin('#0c0d0f')
amb = nt.nodes.new('ShaderNodeBackground')
amb.inputs['Color'].default_value = lin('#1a1c20')
amb.inputs['Strength'].default_value = 0.4
mx = nt.nodes.new('ShaderNodeMixShader')
nt.links.new(lp.outputs['Is Camera Ray'], mx.inputs['Fac'])
nt.links.new(amb.outputs['Background'], mx.inputs[1])
nt.links.new(cam_bg.outputs['Background'], mx.inputs[2])
nt.links.new(mx.outputs['Shader'], out.inputs['Surface'])

# ---------- animazione del meccanismo (ralenti) ----------
scene.frame_start, scene.frame_end = 1, N
scene.render.fps = FPS
for f in range(1, N + 1):
    t = (f - 1) / FPS
    ph = 2 * 1.2 * t  # mezze oscillazioni del bilanciere (ralenti)
    n_, fr = math.floor(ph), ph - math.floor(ph)
    th = math.radians(220) * math.sin(math.pi * ph)
    bil.rotation_euler.z = th
    bil.keyframe_insert('rotation_euler', index=2, frame=f)
    spir.rotation_euler.z = th * 0.5
    s_ = 1 + 0.05 * math.sin(math.pi * ph)
    spir.scale = (s_, s_, 1)
    spir.keyframe_insert('rotation_euler', index=2, frame=f)
    spir.keyframe_insert('scale', frame=f)
    step = n_ + sstep(fr / 0.18)
    esc.rotation_euler.z = -step * TAU / 30
    esc.keyframe_insert('rotation_euler', index=2, frame=f)
    anc.rotation_euler.z = math.radians(5) * math.cos(math.pi * step)
    anc.keyframe_insert('rotation_euler', index=2, frame=f)
    tb.rotation_euler.z = -t / 12 * TAU      # la gabbia fa un giro ogni 12 s di film
    tb.keyframe_insert('rotation_euler', index=2, frame=f)
    wt.rotation_euler.z = t / 12 * TAU * 0.6
    wt.keyframe_insert('rotation_euler', index=2, frame=f)
    wc.rotation_euler.z = -t / 12 * TAU * 0.25
    wc.keyframe_insert('rotation_euler', index=2, frame=f)
    bar_o.rotation_euler.z = t / 12 * TAU * 0.08
    bar_o.keyframe_insert('rotation_euler', index=2, frame=f)
    mh.rotation_euler.z = -(9 / 60 * TAU + t / 36 * TAU * 0.05)
    mh.keyframe_insert('rotation_euler', index=2, frame=f)
    crown.rotation_euler.x = -sstep((f - 860) / 120) * TAU * 0.5
    crown.keyframe_insert('rotation_euler', index=0, frame=f)
    # la lama di luce attraversa la cassa all'inizio, poi si spegne
    sweep.location = (-9 + 18 * sstep((f - 10) / 170), -6, 2)
    sweep.data.energy = 9000 * (1 - sstep((f - 170) / 60))
    sweep.keyframe_insert('location', frame=f)
    sweep.data.keyframe_insert('energy', frame=f)

# ---------- camera: un'unica ripresa ----------
target = bpy.data.objects.new('Mira', None)
bpy.context.collection.objects.link(target)
cd = bpy.data.cameras.new('Camera')
cd.dof.use_dof = True
cd.dof.focus_object = target
cd.clip_start = 0.05
cam = bpy.data.objects.new('Camera', cd)
bpy.context.collection.objects.link(cam)
scene.camera = cam
cam.parent = target
tc = cam.constraints.new('TRACK_TO')
tc.target = target
tc.track_axis = 'TRACK_NEGATIVE_Z'
tc.up_axis = 'UP_Y'

C = (0, 0, -0.1)
TBW = (P_TB[0], P_TB[1], 0.05)
DSC = 1.0 if not PORTRAIT else 1.0
# fotogramma, azimut°, elevazione°, distanza, focale, mira, diaframma
KEYS = [
    (1, 64, 7, 6.5, 85, (1.3, -1.3, 0.2), 2.8),      # buio: la lama di luce scopre il fianco, carbonio e viti
    (150, 118, 14, 8.0, 85, (1.9, 0.2, 0.0), 2.8),   # la corona di tre quarti
    (330, 28, 24, 24.0, 70, C, 5.6),                  # la cassa intera, curva, a tre quarti
    (480, 2, 62, 15.0, 70, (0, 0.55, 0.0), 5.6),      # dall'alto: bariletto e ponte a X
    (610, -8, 52, 6.6, 85, TBW, 4.0),                 # dentro: il tourbillon
    (740, -62, 34, 5.0, 85, TBW, 4.0),                # attorno alla gabbia, basso
    (860, -80, 10, 13.0, 70, C, 4.0),                 # di profilo: la curva verso il polso
    (1080, 0, 78, 27.0, 85, C, 8.0),                  # finale frontale
]
target.rotation_mode = 'XYZ'
for f, az, el, dd, lens, tp, fs in KEYS:
    target.location = tp
    target.rotation_euler = (-math.radians(el), 0, math.radians(az))
    cam.location = (0, -dd * DSC, 0)
    cd.lens = lens
    cd.dof.aperture_fstop = fs
    target.keyframe_insert('location', frame=f)
    target.keyframe_insert('rotation_euler', frame=f)
    cam.keyframe_insert('location', frame=f)
    cd.keyframe_insert('lens', frame=f)
    cd.dof.keyframe_insert('aperture_fstop', frame=f)

# ---------- render ----------
scene.render.engine = 'CYCLES'
cy = scene.cycles
try:
    cy.device = 'GPU'
except Exception:
    pass
cy.samples = int(os.environ.get('TELAIO_SAMPLES', '160'))
cy.use_adaptive_sampling = True
cy.adaptive_threshold = 0.015
cy.use_denoising = True
cy.max_bounces = 10
cy.glossy_bounces = 6
cy.transmission_bounces = 8
cy.caustics_reflective = False
cy.caustics_refractive = False
cy.sample_clamp_indirect = 8
res = os.environ.get('TELAIO_RES', '720x1280' if PORTRAIT else '1280x720').split('x')
scene.render.resolution_x, scene.render.resolution_y = int(res[0]), int(res[1])
scene.render.resolution_percentage = 100
scene.render.use_motion_blur = True
scene.render.motion_blur_shutter = 0.5
try:
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
except Exception:
    pass
if os.environ.get('TELAIO_VIDEO', '1') == '1':
    r = scene.render
    r.image_settings.media_type = 'VIDEO'
    r.ffmpeg.format = 'MPEG4'
    r.ffmpeg.codec = 'H264'
    r.ffmpeg.constant_rate_factor = 'HIGH'
    r.ffmpeg.gopsize = 1
