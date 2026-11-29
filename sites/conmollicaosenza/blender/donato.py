# Donato (Con Mollica o Senza) — modello procedurale + render Cycles della sequenza di scroll.
# Uso (bpy 5.x come modulo Python):
#   python donato.py --out <dir> [--res 1600x900] [--samples 24] [--frames 1-96] [--step 1] [--blend file.blend]
# Pane: superellissoide con rumore (crosta), tagliato in orizzontale (apertura del panino) e in verticale (la linea).
# Metà sinistra CON mollica, metà destra SENZA (svuotata, crosta + ripieno abbondante).
# Ripieno: prosciutto crudo a nastri piegati (UV + attributo "edge" per il grasso), burrata (metaball), crema di
# pistacchio (metaball) con granella (frammenti con colore per vertice). Texture: raw/conmollicaosenza/blender/tex.
import bpy, bmesh, math, random, sys, os, argparse
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.join(HERE, 'tex')
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
ap = argparse.ArgumentParser()
ap.add_argument('--out', default=os.path.join(HERE, 'render'))
ap.add_argument('--res', default='1600x900')
ap.add_argument('--samples', type=int, default=24)
ap.add_argument('--frames', default='1-96')
ap.add_argument('--step', type=int, default=1)
ap.add_argument('--blend', default='')
ap.add_argument('--threads', type=int, default=4)
ap.add_argument('--border', default='0.0,1.0,0.03,0.80')  # x0,x1,y0,y1 (y dal basso)
args = ap.parse_args(argv)

random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
col = scene.collection

# ------------------------------------------------------------------ dimensioni (1 unità = 10 cm)
A, B, CT, CB = 1.55, 0.48, 0.40, 0.28      # semilunghezza, semiprofondità, altezza sopra/sotto il centro
EX, EY, EZT, EZB = 0.68, 0.82, 0.95, 0.55  # esponenti superellisse (punte arrotondate, fondo piatto)
ZS = -0.03                               # piano del taglio orizzontale (apertura del panino)
LIFT, HINGE = 0.15, -6.0                 # il coperchio si solleva e si apre davanti (cerniera dietro)
SHELL = 0.065                            # spessore crosta della metà SENZA


def kx(x):
    u = min(abs(x) / A, 0.9999)
    s = u ** (1 / EX)
    return (1 - s * s) ** (EX / 2)


# ------------------------------------------------------------------ materiali
def img(name):
    p = os.path.join(TEX, name + '.jpg')
    im = bpy.data.images.load(p, check_existing=True)
    return im


def new_mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(bsdf.outputs[0], out.inputs[0])
    return m, nt, bsdf


def tex_node(nt, name, scale, coord='Object', box=True):
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (scale, scale, scale)
    nt.links.new(tc.outputs[coord], mp.inputs['Vector'])
    t = nt.nodes.new('ShaderNodeTexImage')
    t.image = img(name)
    if box:
        t.projection = 'BOX'
        t.projection_blend = 0.25
    nt.links.new(mp.outputs['Vector'], t.inputs['Vector'])
    return t


def hsv(nt, sock, h=0.5, s=1.0, v=1.0):
    n = nt.nodes.new('ShaderNodeHueSaturation')
    n.inputs['Hue'].default_value = h
    n.inputs['Saturation'].default_value = s
    n.inputs['Value'].default_value = v
    nt.links.new(sock, n.inputs['Color'])
    return n.outputs['Color']


def bump(nt, bsdf, height_sock, strength, dist, invert=False):
    b = nt.nodes.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = strength
    b.inputs['Distance'].default_value = dist
    b.invert = invert
    nt.links.new(height_sock, b.inputs['Height'])
    nt.links.new(b.outputs['Normal'], bsdf.inputs['Normal'])
    return b


def mixc(nt, fac, a, b):
    n = nt.nodes.new('ShaderNodeMix')
    n.data_type = 'RGBA'
    if isinstance(fac, float):
        n.inputs[0].default_value = fac
    else:
        nt.links.new(fac, n.inputs[0])
    for i, s in ((6, a), (7, b)):
        if isinstance(s, tuple):
            n.inputs[i].default_value = s
        else:
            nt.links.new(s, n.inputs[i])
    return n.outputs[2]


def sss(bsdf, w, radius, scale):
    bsdf.inputs['Subsurface Weight'].default_value = w
    bsdf.inputs['Subsurface Radius'].default_value = radius
    bsdf.inputs['Subsurface Scale'].default_value = scale
    try:
        bsdf.subsurface_method = 'BURLEY'
    except Exception:
        pass


def mat_crust():
    m, nt, b = new_mat('crust')
    t = tex_node(nt, 'crust', 1.0)
    c = hsv(nt, t.outputs['Color'], 0.5, 0.95, 0.92)
    # più dorato sopra, più chiaro/infarinato sui fianchi e sotto
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(geo.outputs['Normal'], sep.inputs[0])
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = -0.2
    mr.inputs['From Max'].default_value = 0.9
    nt.links.new(sep.outputs['Z'], mr.inputs['Value'])
    pale = hsv(nt, c, 0.5, 0.78, 1.1)
    top = hsv(nt, c, 0.497, 1.08, 0.9)
    cc = mixc(nt, mr.outputs['Result'], pale, top)
    nz = nt.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 3.0
    nz.inputs['Detail'].default_value = 6
    cc2 = mixc(nt, nz.outputs['Fac'], hsv(nt, cc, 0.5, 1.0, 0.93), hsv(nt, cc, 0.5, 0.9, 1.07))
    nt.links.new(cc2, b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.62
    b.inputs['Specular IOR Level'].default_value = 0.35
    sss(b, 0.12, (1.0, 0.55, 0.25), 0.03)
    bw = nt.nodes.new('ShaderNodeRGBToBW')
    nt.links.new(t.outputs['Color'], bw.inputs[0])
    bump(nt, b, bw.outputs[0], 0.28, 0.005)
    return m


def mat_crumb(name='crumb', tint=(1, 1, 1), vmul=1.0):
    m, nt, b = new_mat(name)
    t = tex_node(nt, 'crumb', 2.3)
    c = hsv(nt, t.outputs['Color'], 0.5, 0.75, 1.02 * vmul)
    if tint != (1, 1, 1):
        rgb = nt.nodes.new('ShaderNodeRGB')
        rgb.outputs[0].default_value = (*tint, 1)
        mm = nt.nodes.new('ShaderNodeMix')
        mm.data_type = 'RGBA'
        mm.blend_type = 'MULTIPLY'
        mm.inputs[0].default_value = 1.0
        nt.links.new(c, mm.inputs[6])
        nt.links.new(rgb.outputs[0], mm.inputs[7])
        c = mm.outputs[2]
    nt.links.new(c, b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.78
    b.inputs['Specular IOR Level'].default_value = 0.3
    sss(b, 0.35, (1.0, 0.85, 0.6), 0.04)
    bw = nt.nodes.new('ShaderNodeRGBToBW')
    nt.links.new(t.outputs['Color'], bw.inputs[0])
    bump(nt, b, bw.outputs[0], 0.85, 0.012)
    return m


def mat_ham():
    m, nt, b = new_mat('ham')
    t = tex_node(nt, 'ham', 2.2, coord='UV', box=False)
    c = hsv(nt, t.outputs['Color'], 0.5, 0.95, 0.95)
    # bordo di grasso sul lato del nastro (attributo "edge" 0..1 sulla larghezza)
    at = nt.nodes.new('ShaderNodeAttribute')
    at.attribute_name = 'edge'
    nz = nt.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 9
    add = nt.nodes.new('ShaderNodeMath')
    add.operation = 'MULTIPLY_ADD'
    add.inputs[1].default_value = 0.08
    nt.links.new(nz.outputs['Fac'], add.inputs[0])
    nt.links.new(at.outputs['Fac'], add.inputs[2])
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = 0.955
    mr.inputs['From Max'].default_value = 0.975
    nt.links.new(add.outputs[0], mr.inputs['Value'])
    fat = (0.92, 0.74, 0.68, 1)
    cc = mixc(nt, mr.outputs['Result'], c, fat)
    nt.links.new(cc, b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.38
    b.inputs['Specular IOR Level'].default_value = 0.5
    sss(b, 0.55, (1.0, 0.35, 0.3), 0.025)
    bw = nt.nodes.new('ShaderNodeRGBToBW')
    nt.links.new(t.outputs['Color'], bw.inputs[0])
    bump(nt, b, bw.outputs[0], 0.15, 0.002)
    return m


def mat_ham_core():
    m, nt, b = new_mat('ham_core')
    t = tex_node(nt, 'ham', 3.2)
    t.inputs['Vector'].links[0].from_node.inputs['Scale'].default_value = (3.2, 2.0, 9.0)
    c = hsv(nt, t.outputs['Color'], 0.5, 0.95, 0.92)
    # fette impilate: bande sottili più chiare/scure lungo Z
    tc = nt.nodes.new('ShaderNodeTexCoord')
    wv = nt.nodes.new('ShaderNodeTexWave')
    wv.wave_type = 'BANDS'
    wv.bands_direction = 'Z'
    wv.inputs['Scale'].default_value = 7.0
    wv.inputs['Distortion'].default_value = 6.0
    wv.inputs['Detail'].default_value = 3.0
    nt.links.new(tc.outputs['Object'], wv.inputs['Vector'])
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = 0.93
    mr.inputs['From Max'].default_value = 0.985
    nt.links.new(wv.outputs['Fac'], mr.inputs['Value'])
    c2 = mixc(nt, mr.outputs['Result'], c, (0.93, 0.74, 0.68, 1))
    nt.links.new(c2, b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.4
    sss(b, 0.5, (1.0, 0.35, 0.3), 0.02)
    return m


def mat_burrata():
    m, nt, b = new_mat('burrata')
    t = tex_node(nt, 'burrata', 3.0)
    c = hsv(nt, t.outputs['Color'], 0.5, 0.6, 1.0)
    nt.links.new(mixc(nt, 0.2, c, (0.95, 0.93, 0.87, 1)), b.inputs['Base Color'])
    b.inputs['Coat Weight'].default_value = 0.25
    b.inputs['Coat Roughness'].default_value = 0.15
    b.inputs['Roughness'].default_value = 0.3
    b.inputs['Specular IOR Level'].default_value = 0.55
    sss(b, 0.8, (1.0, 0.92, 0.75), 0.06)
    bw = nt.nodes.new('ShaderNodeRGBToBW')
    nt.links.new(t.outputs['Color'], bw.inputs[0])
    bump(nt, b, bw.outputs[0], 0.7, 0.008)
    return m


def mat_cream():
    m, nt, b = new_mat('cream')
    t = tex_node(nt, 'cream', 2.6)
    c = hsv(nt, t.outputs['Color'], 0.525, 0.95, 0.85)
    nt.links.new(c, b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.2
    b.inputs['Specular IOR Level'].default_value = 0.6
    b.inputs['Coat Weight'].default_value = 0.35
    b.inputs['Coat Roughness'].default_value = 0.08
    sss(b, 0.25, (0.8, 0.9, 0.3), 0.02)
    bw = nt.nodes.new('ShaderNodeRGBToBW')
    nt.links.new(t.outputs['Color'], bw.inputs[0])
    bump(nt, b, bw.outputs[0], 0.25, 0.003)
    return m


def mat_granella():
    m, nt, b = new_mat('granella')
    at = nt.nodes.new('ShaderNodeAttribute')
    at.attribute_name = 'gcol'
    nt.links.new(at.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.45
    sss(b, 0.2, (0.6, 0.9, 0.3), 0.01)
    return m


def mat_catcher():
    m, nt, b = new_mat('catcher')
    b.inputs['Base Color'].default_value = (0.8, 0.8, 0.8, 1)
    return m


M = {
    'crust': mat_crust(), 'crumb': mat_crumb(), 'crumb_in': mat_crumb('crumb_in', (0.97, 0.9, 0.78), 0.92),
    'ring': mat_crumb('ring', (0.97, 0.66, 0.34), 0.9),
    'ham': mat_ham(), 'ham_core': mat_ham_core(), 'burrata': mat_burrata(), 'cream': mat_cream(), 'granella': mat_granella(),
}


# ------------------------------------------------------------------ utilità mesh
def obj_from_bm(name, bm, mat=None):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    col.objects.link(ob)
    if mat:
        me.materials.append(mat)
    return ob


def bake(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    old = ob.data
    if ob.type == 'MESH':
        ob.modifiers.clear()
        ob.data = me
        if old.users == 0:
            bpy.data.meshes.remove(old)
        return ob
    nob = bpy.data.objects.new(ob.name + '_m', me)
    col.objects.link(nob)
    nob.matrix_world = ob.matrix_world
    return nob


def smooth(ob):
    for p in ob.data.polygons:
        p.use_smooth = True


def boolean(ob, cutter, op):
    md = ob.modifiers.new('b', 'BOOLEAN')
    md.operation = op
    md.solver = 'EXACT'
    md.object = cutter
    try:
        md.material_mode = 'TRANSFER'
    except Exception:
        pass
    bake(ob)


def box(name, xmin, xmax, ymin, ymax, zmin, zmax, mat):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x = xmin if v.co.x < 0 else xmax
        v.co.y = ymin if v.co.y < 0 else ymax
        v.co.z = zmin if v.co.z < 0 else zmax
    ob = obj_from_bm(name, bm, mat)
    ob.hide_render = True
    ob.hide_viewport = True
    return ob


def copy(ob, name):
    n = ob.copy()
    n.data = ob.data.copy()
    n.name = name
    col.objects.link(n)
    return n


def transform_data(ob, mat):
    ob.data.transform(mat)


# ------------------------------------------------------------------ pane
def loaf(name, a, b, ct, cb, nu=150, nv=96, rough=True):
    bm = bmesh.new()
    rings = []
    for i in range(1, nu):
        eta = -math.pi / 2 + math.pi * i / nu
        se, ce = math.sin(eta), math.cos(eta)
        x = a * math.copysign(abs(se) ** EX, se)
        k = abs(ce) ** EX
        ring = []
        for j in range(nv):
            w = 2 * math.pi * j / nv
            cw, sw = math.cos(w), math.sin(w)
            y = b * k * math.copysign(abs(cw) ** EY, cw)
            if sw >= 0:
                z = ct * k * abs(sw) ** EZT
            else:
                z = -cb * k ** 0.6 * abs(sw) ** EZB
            ring.append(bm.verts.new((x, y, z)))
        rings.append(ring)
    p0 = bm.verts.new((-a, 0, 0))
    p1 = bm.verts.new((a, 0, 0))
    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for j in range(nv):
            bm.faces.new((r0[j], r0[(j + 1) % nv], r1[(j + 1) % nv], r1[j]))
    for j in range(nv):
        bm.faces.new((p0, rings[0][(j + 1) % nv], rings[0][j]))
        bm.faces.new((p1, rings[-1][j], rings[-1][(j + 1) % nv]))
    bm.normal_update()
    if rough:
        for v in bm.verts:
            p = v.co
            d = (0.028 * noise.noise(p * 1.1 + Vector((3, 1, 7)))
                 + 0.010 * noise.noise(p * 3.7 + Vector((9, 2, 4)))
                 + 0.0035 * noise.noise(p * 11.0))
            # leggera gobba centrale e piega longitudinale sul dorso (come la foto)
            if v.normal.z > 0.3:
                d += 0.018 * math.exp(-((p.y + 0.12) / 0.05) ** 2) * min(1, (A - abs(p.x)) / 0.4) * -1
            v.co = p + v.normal * d
    return obj_from_bm(name, bm, M['crust'])


bread = loaf('loaf', A, B, CT, CB)
inner = loaf('inner', A - SHELL * 1.6, B - SHELL, CT - SHELL, CB - SHELL * 0.9, 120, 72, rough=False)
inner.hide_render = True

BIG = 20
b_top = box('cutTop', -BIG, BIG, -BIG, BIG, ZS, BIG, M['crumb'])
b_bot = box('cutBot', -BIG, BIG, -BIG, BIG, -BIG, ZS, M['crumb'])
top = copy(bread, 'top')
bot = copy(bread, 'bot')
boolean(top, b_top, 'INTERSECT')
boolean(bot, b_bot, 'INTERSECT')

# coperchio: cerniera dietro (y = +B), si apre davanti
HM = (Matrix.Translation((0, B, ZS + LIFT)) @ Matrix.Rotation(math.radians(HINGE), 4, 'X') @ Matrix.Translation((0, -B, -ZS)))

halves = {}
cutL_crumb = box('cutL', -BIG, 0, -BIG, BIG, -BIG, BIG, M['crumb'])
cutR_ring = box('cutR', 0, BIG, -BIG, BIG, -BIG, BIG, M['ring'])
inner.data.materials.clear()
inner.data.materials.append(M['crumb_in'])

# metà CON: sezione = bordo di crosta (ring) + disco di mollica sporgente di 1.5 mm
thin = loaf('thin', A - 0.03, B - 0.024, CT - 0.026, CB - 0.024, 150, 96, rough=True)
thin.hide_render = True
thin.data.materials.clear()
thin.data.materials.append(M['crumb'])
slab = box('slab', -0.004, 0.0015, -BIG, BIG, -BIG, BIG, M['crumb'])
cutL_ring = box('cutLr', -BIG, 0, -BIG, BIG, -BIG, BIG, M['ring'])
parts = {'L': [], 'R': []}
for nm, src in (('top', top), ('bot', bot)):
    l = copy(src, nm + '_L')
    boolean(l, cutL_ring, 'INTERSECT')
    cap = copy(src, nm + '_capL')
    boolean(cap, thin, 'INTERSECT')
    boolean(cap, slab, 'INTERSECT')
    if nm == 'top':
        transform_data(cap, HM)
    parts['L'].append(cap)
    r = copy(src, nm + '_R')
    boolean(r, inner, 'DIFFERENCE')
    boolean(r, cutR_ring, 'INTERSECT')
    if nm == 'top':
        transform_data(l, HM)
        transform_data(r, HM)
    parts['L'].append(l)
    parts['R'].append(r)
for o in (bread, top, bot):
    o.hide_render = True
    o.hide_viewport = True


def top_under(x, y):
    # quota del lato inferiore del coperchio (circa) in un punto
    return ZS + LIFT + (B - y) * math.tan(math.radians(-HINGE))


# ------------------------------------------------------------------ prosciutto crudo
def ribbon(pts, wdir, width, thick=0.013, ripple=0.012, rip_k=1.6, seed=0, nt=14, clamp=True):
    """pts: centerline (list of Vector), wdir: funzione s->vettore larghezza. UV in unità reali, attributo edge."""
    rnd = random.Random(seed)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UVMap')
    edge = bm.verts.layers.float.new('edge')
    ns = len(pts)
    L = [0.0]
    for i in range(1, ns):
        L.append(L[-1] + (pts[i] - pts[i - 1]).length)
    grid = []
    ph = rnd.random() * 6.28
    for i, p in enumerate(pts):
        T = (pts[min(i + 1, ns - 1)] - pts[max(i - 1, 0)]).normalized()
        W = wdir(i / (ns - 1))
        W = (W - T * W.dot(T)).normalized()
        N = T.cross(W).normalized()
        row = []
        for j in range(nt + 1):
            t = j / nt
            wob = 1 + 0.18 * noise.noise(Vector((L[i] * 3, seed, 0)))
            su = i / (ns - 1)
            taper = 0.55 + 0.45 * math.sin(min(su / 0.12, 1, (1 - su) / 0.12) * math.pi / 2)
            # estremità arrotondate: i bordi si accorciano verso le punte
            off = W * (t - 0.5) * width * wob * taper
            r = ripple * math.sin(t * math.pi * rip_k + ph + L[i] * 7) * (0.4 + 0.6 * abs(t - 0.5) * 2)
            r += 0.008 * noise.noise(Vector((L[i] * 4, t * 3, seed)))
            co = p + off + N * r
            if clamp and co.y > -B * kx(co.x) + 0.03 and abs(co.x) < A:
                co.z = max(co.z, zb + 0.006)
            v = bm.verts.new(co)
            v[edge] = t
            row.append(v)
        grid.append(row)
    for i in range(ns - 1):
        for j in range(nt):
            f = bm.faces.new((grid[i][j], grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j]))
            for lp, (ii, jj) in zip(f.loops, ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j))):
                lp[uv].uv = (L[ii] + seed * 0.37, jj / nt * width + seed * 0.11)
    ob = obj_from_bm('ham', bm, M['ham'])
    md = ob.modifiers.new('s', 'SOLIDIFY')
    md.thickness = thick
    md.offset = 0
    bake(ob)
    smooth(ob)
    return ob


hams = []
zb = ZS + 0.012
# strati distesi e piegati lungo il pane
for k in range(9):
    x0 = -A * 0.7 + k * 0.28 + random.uniform(-0.05, 0.05)
    y0 = random.uniform(-0.25, 0.15)
    ang = random.uniform(-0.5, 0.5)
    pts = []
    n = 34
    ln = random.uniform(0.45, 0.65)
    for i in range(n):
        s = i / (n - 1) * ln
        x = x0 + s * math.cos(ang) * 0.6
        y = y0 + s * math.sin(ang) * 0.6 + 0.08 * math.sin(s * 5)
        z = zb + 0.035 + 0.04 * math.sin(s * 2 * math.pi / random.uniform(0.18, 0.26) + k) ** 2
        pts.append(Vector((x, y, z)))
    hams.append(ribbon(pts, lambda t: Vector((0, 0, 1)).cross(Vector((math.cos(ang), math.sin(ang), 0))), random.uniform(0.4, 0.5), seed=k + 1))
# fette che escono davanti e ricadono sul pane (come nella foto)
for k in range(7):
    x0 = -A * 0.78 + k * 0.4 + random.uniform(-0.06, 0.06)
    if abs(x0) > A * 0.8:
        continue
    ye = -B * kx(x0) + 0.02
    pts = []
    n = 44
    yin = random.uniform(-0.15, 0.05)
    drop = random.uniform(0.16, 0.3)
    for i in range(n):
        s = i / (n - 1)
        if s < 0.45:
            q = s / 0.45
            y = yin + (ye - yin) * q
            z = zb + 0.05 + 0.03 * math.sin(q * math.pi * 2 + k)
        else:
            q = (s - 0.45) / 0.55
            y = ye - 0.06 * math.sin(min(q * 2.2, 1) * math.pi / 2) - 0.02 * q
            z = zb + 0.05 - drop * (q ** 1.15) - 0.02 * math.sin(q * 4.5)
        x = x0 + 0.05 * math.sin(s * 6 + k)
        pts.append(Vector((x, y, z)))
    hams.append(ribbon(pts, lambda t: Vector((1, 0, 0.0)), random.uniform(0.42, 0.55), ripple=0.016, rip_k=1.4, seed=20 + k))

# strati di crudo che attraversano la sezione (metà CON, come nella foto della sezione)
for k in range(3):
    x0 = -0.2 + random.uniform(-0.05, 0.05)
    pts = []
    for i in range(48):
        s = i / 47
        y = (-0.47 + 0.9 * s) * kx(x0)
        pts.append(Vector((x0 + 0.05 * math.sin(s * 5 + k), y, zb + 0.07 + k * 0.012 + 0.02 * math.sin(s * math.pi * random.uniform(2.5, 4) + k * 1.7))))
    hams.append(ribbon(pts, lambda t: Vector((1, 0, 0)), 0.42, thick=0.016, ripple=0.012, rip_k=1.4, seed=80 + k))

# massa compatta di crudo tra le fette (la sezione appare piena, a strati)
core_el = []
xg = -0.36
while xg <= 0.07:
    for yi in range(-5, 6):
        yv = yi * 0.075 * kx(xg)
        core_el.append((Vector((xg, yv, zb + 0.045 + random.uniform(-0.008, 0.008))), 0.13, 'ELLIPSOID', (1.0, 1.0, 0.45)))
    xg += 0.07
xg = 0.02
while xg <= 1.05:
    for yi in range(-3, 4):
        for zz in (ZS - 0.15, ZS - 0.07):
            core_el.append((Vector((xg, yi * 0.085 * kx(xg), zz)), 0.13, 'ELLIPSOID', (1.0, 1.0, 0.55)))
    xg += 0.07


# ------------------------------------------------------------------ burrata e crema (metaball)
def metaball(name, elems, res=0.018, thr=0.6):
    mb = bpy.data.metaballs.new(name)
    mb.resolution = res
    mb.render_resolution = res
    mb.threshold = thr
    for (co, r, typ, size) in elems:
        e = mb.elements.new(type=typ)
        e.co = co
        e.radius = r
        if typ == 'ELLIPSOID':
            e.size_x, e.size_y, e.size_z = size
    ob = bpy.data.objects.new(name, mb)
    col.objects.link(ob)
    bpy.context.view_layer.update()
    me_ob = bake(ob)
    bpy.data.objects.remove(ob)
    me_ob.name = name + '_mesh'
    return me_ob


blobs = []
xs = [-1.08, -0.72, -0.38, -0.05, 0.3, 0.62, 0.95, 1.18]
for i, x in enumerate(xs):
    x += random.uniform(-0.04, 0.04)
    y = random.uniform(-0.36, -0.22) * kx(x)
    zu = top_under(x, y)
    zc = zb + 0.135
    blobs.append((x, y, zc, min(0.22, (zu - zb) * 0.9)))
burr_el = []
for (x, y, zc, r) in blobs:
    for _ in range(5):
        o = Vector((random.uniform(-0.07, 0.07), random.uniform(-0.05, 0.06), random.uniform(-0.02, 0.03)))
        burr_el.append((Vector((x, y, zc)) + o, r * random.uniform(0.8, 1.15), 'BALL', None))
    # parte interna (verso il retro) per riempire il panino
    burr_el.append((Vector((x + 0.05, y + 0.22, zc - 0.01)), r * 0.9, 'BALL', None))

# burrata anche al centro della metà CON, sopra il crudo (la sezione è piena come nella foto)
for xb in (-0.3, -0.17, -0.04):
    for yb in (-0.12, 0.08, 0.26):
        burr_el.append((Vector((xb + random.uniform(-0.03, 0.03), yb * kx(xb), zb + 0.125)), 0.19, 'BALL', None))
cream_el = []
for (x, y, zc, r) in blobs:
    cream_el.append((Vector((x, y + 0.02, zc + r * 0.3)), r * 0.95, 'ELLIPSOID', (1.2, 1.0, 0.45)))
    # la crema cola sul davanti della burrata (velo schiacciato)
    for d in range(2):
        dx = random.uniform(-0.08, 0.08)
        cream_el.append((Vector((x + dx, y - r * 0.28, zc - r * 0.05 - d * 0.04)), r * 0.62, 'ELLIPSOID', (1.1, 0.55, 0.9)))

# ripieno extra della metà SENZA: dentro la cavità svuotata
for k in range(6):
    x0 = 0.2 + k * 0.16
    if x0 > 1.1:
        break
    for layer in range(3):
        zz = ZS - 0.17 + layer * 0.06
        pts = []
        n = 30
        yy0 = -0.33 * kx(x0) + 0.03
        for i in range(n):
            s = i / (n - 1)
            y = yy0 + s * 0.64 * kx(x0)
            pts.append(Vector((x0 + 0.04 * math.sin(s * 7 + layer), y, zz + 0.035 * math.sin(s * 11 + k + layer * 2))))
        hams.append(ribbon(pts, lambda t: Vector((1, 0, 0)), 0.22, thick=0.024, ripple=0.03, rip_k=3, seed=50 + k * 3 + layer, clamp=False))
for k in range(7):
    x = 0.12 + k * 0.15
    for yv in (-0.16, 0.02, 0.2):
        burr_el.append((Vector((x + random.uniform(-0.03, 0.03), yv * kx(x), ZS + LIFT + 0.13 + random.uniform(-0.03, 0.03) - (yv + 0.2) * 0.05)), 0.2, 'BALL', None))
    cream_el.append((Vector((x, -0.05, ZS + LIFT + 0.07)), 0.16, 'ELLIPSOID', (1.2, 2.6, 0.5)))

burrata = metaball('Burr', burr_el, 0.02, 0.6)
burrata.data.materials.append(M['burrata'])
dm = burrata.modifiers.new('d', 'DISPLACE')
tx = bpy.data.textures.new('bn', 'CLOUDS')
tx.noise_scale = 0.045
dm.texture = tx
dm.strength = 0.03
dm.mid_level = 0.5
bake(burrata)
smooth(burrata)
# crema: velo che segue la superficie della burrata (raycast dall'alto e dal davanti)
bmb = bmesh.new()
bmb.from_mesh(burrata.data)
bvb = BVHTree.FromBMesh(bmb)
cream_el = [e for e in cream_el if e[2] == 'ELLIPSOID' and e[3][1] > 2]  # solo i veli della cavità SENZA
for (x, y, zc, r) in blobs:
    for _ in range(12):
        h = bvb.ray_cast(Vector((x + random.uniform(-0.6, 0.6) * r, y + random.uniform(-0.45, 0.3) * r, 3)), Vector((0, 0, -1)))
        if h[0] is not None:
            cream_el.append((h[0] + Vector((0, 0, 0.01)), random.uniform(0.09, 0.13), 'ELLIPSOID', (1.2, 1.0, 0.4)))
    for _ in range(3):
        h = bvb.ray_cast(Vector((x + random.uniform(-0.6, 0.6) * r, -3, zc + random.uniform(-0.2, 0.55) * r)), Vector((0, 1, 0)))
        if h[0] is not None:
            cream_el.append((h[0] + Vector((0, -0.008, 0)), random.uniform(0.085, 0.11), 'ELLIPSOID', (1.4, 0.5, 1.0)))
for _ in range(40):
    h = bvb.ray_cast(Vector((random.uniform(0.1, 1.1), random.uniform(-0.3, 0.2), 3)), Vector((0, 0, -1)))
    if h[0] is not None:
        cream_el.append((h[0], random.uniform(0.09, 0.12), 'ELLIPSOID', (1.2, 1.0, 0.4)))
bmb.free()
cream = metaball('Cream', cream_el, 0.014, 0.6)
hamcore = metaball('HamCore', core_el, 0.02, 0.6)
hamcore.data.materials.append(M['ham_core'])
cream.data.materials.append(M['cream'])
smooth(cream)

# granella di pistacchio sulla crema (raycast dall'alto)
bmc = bmesh.new()
bmc.from_mesh(cream.data)
bvh = BVHTree.FromBMesh(bmc)
gb = bmesh.new()
gcol = gb.verts.layers.float_color.new('gcol')
pal = [(0.42, 0.55, 0.12), (0.62, 0.66, 0.18), (0.3, 0.42, 0.08), (0.36, 0.16, 0.14), (0.75, 0.7, 0.35)]
count = 0
for _ in range(2200):
    if count > 420:
        break
    x = random.uniform(-A * 0.85, A * 0.85)
    y = random.uniform(-0.45, 0.1)
    if random.random() < 0.55:
        hit = bvh.ray_cast(Vector((x, -3, random.uniform(zb, zb + 0.35))), Vector((0, 1, 0)))
    else:
        hit = bvh.ray_cast(Vector((x, y, 2)), Vector((0, 0, -1)))
    if hit[0] is None:
        continue
    p, n = hit[0], hit[1]
    s = random.uniform(0.008, 0.02)
    r = bmesh.ops.create_icosphere(gb, subdivisions=1, radius=s)
    c = pal[random.randrange(len(pal))] if random.random() > 0.25 else pal[3]
    rot = Matrix.Rotation(random.uniform(0, 6.28), 3, Vector((random.random(), random.random(), random.random())).normalized())
    for v in r['verts']:
        v.co = rot @ Vector((v.co.x * random.uniform(0.7, 1.5), v.co.y * random.uniform(0.7, 1.3), v.co.z * 0.6)) * random.uniform(0.85, 1.15)
        v.co += p + n * s * 0.25
        v[gcol] = (*c, 1)
    count += 1
bmc.free()
gran = obj_from_bm('granella', gb, M['granella'])

# ------------------------------------------------------------------ taglio del ripieno nelle due metà
fill_L, fill_R = [], []
for ob in hams + [burrata, cream, hamcore]:
    mat = ob.data.materials[0]
    cl = box('cl', -BIG, 0, -BIG, BIG, -BIG, BIG, mat)
    cr = box('cr', 0, BIG, -BIG, BIG, -BIG, BIG, mat)
    l = copy(ob, ob.name + '_L')
    boolean(l, cl, 'INTERSECT')
    r = copy(ob, ob.name + '_R')
    boolean(r, cr, 'INTERSECT')
    fill_L.append(l)
    fill_R.append(r)
    ob.hide_render = True
    ob.hide_viewport = True
# granella: per pezzo, in base alla posizione
gl, gr = copy(gran, 'gran_L'), copy(gran, 'gran_R')
for g, keep in ((gl, lambda x: x < 0), (gr, lambda x: x >= 0)):
    bm = bmesh.new()
    bm.from_mesh(g.data)
    # isole: 12 vertici per icosfera subdiv 1
    vs = list(bm.verts)
    kill = []
    for i in range(0, len(vs), 12):
        grp = vs[i:i + 12]
        cx = sum(v.co.x for v in grp) / len(grp)
        if not keep(cx):
            kill += grp
    bmesh.ops.delete(bm, geom=kill, context='VERTS')
    bm.to_mesh(g.data)
    bm.free()
gran.hide_render = True
fill_L.append(gl)
fill_R.append(gr)

# ------------------------------------------------------------------ gerarchia e animazione
def empty(name, loc=(0, 0, 0), parent=None):
    e = bpy.data.objects.new(name, None)
    col.objects.link(e)
    e.location = loc
    if parent:
        e.parent = parent
    return e


root = empty('panino')
pivL = empty('pivL', parent=root)
pivR = empty('pivR', parent=root)
for o in parts['L'] + fill_L:
    o.parent = pivL
    smooth(o) if o.name.startswith(('top', 'bot')) else None
for o in parts['R'] + fill_R:
    o.parent = pivR
    smooth(o) if o.name.startswith(('top', 'bot')) else None

# autosmooth per angolo sui pani (bordi del taglio netti)
for o in parts['L'] + parts['R']:
    me = o.data
    # spigoli vivi dove la normale cambia molto (sezione)
    bm = bmesh.new()
    bm.from_mesh(me)
    for e in bm.edges:
        if len(e.link_faces) == 2 and e.link_faces[0].normal.length > 0 and e.link_faces[1].normal.length > 0 and e.link_faces[0].normal.angle(e.link_faces[1].normal) > math.radians(40):
            e.smooth = False
    for f in bm.faces:
        f.smooth = True
    bm.to_mesh(me)
    bm.free()
for o in fill_L + fill_R:
    bm = bmesh.new()
    bm.from_mesh(o.data)
    for e in bm.edges:
        if len(e.link_faces) == 2 and e.link_faces[0].normal.length > 0 and e.link_faces[1].normal.length > 0 and e.link_faces[0].normal.angle(e.link_faces[1].normal) > math.radians(50):
            e.smooth = False
    for f in bm.faces:
        f.smooth = True
    bm.to_mesh(o.data)
    bm.free()

zmin = min((o.matrix_world @ v.co).z for o in parts['L'] + parts['R'] for v in o.data.vertices)
PZ = 0.05  # quota del perno (centro sezione)

def key(ob, path, frame, value, interp='BEZIER'):
    setattr(ob, path, value) if not isinstance(value, tuple) else None
    if isinstance(value, tuple):
        getattr(ob, path)[:] = value
    ob.keyframe_insert(path, frame=frame)


F_WHOLE, F_CUT, F_OPEN, F_END = 1, 20, 26, 54
FN = 72
# 1-26: il panino intero ruota piano in luce da studio
key(root, 'rotation_euler', 1, (0, 0, math.radians(-32)))
key(root, 'rotation_euler', F_CUT, (0, 0, 0))
key(root, 'location', 1, (0, 0.25, 0))
key(root, 'location', F_CUT, (0, 0, 0))
# 26-34: la lama passa, le metà si staccano appena
for p, s in ((pivL, -1), (pivR, 1)):
    key(p, 'location', F_CUT, (0, 0, 0))
    key(p, 'rotation_euler', F_CUT, (0, 0, 0))
    key(p, 'location', F_OPEN, (s * 0.06, 0, 0))
    key(p, 'rotation_euler', F_OPEN, (0, 0, 0))
    # 34-72: si aprono a libro verso la camera
    key(p, 'location', F_END, (s * 0.64, -0.35, PZ * 0.0))
    key(p, 'rotation_euler', F_END, (math.radians(-6), 0, math.radians(s * 74)))
    key(p, 'location', FN, (s * 0.62, -0.38, 0))
    key(p, 'rotation_euler', FN, (math.radians(-7), 0, math.radians(s * 76)))

# camera
cam_d = bpy.data.cameras.new('cam')
cam = bpy.data.objects.new('cam', cam_d)
col.objects.link(cam)
scene.camera = cam
cam_d.lens = 60
cam_d.sensor_width = 36
tgt = empty('tgt')
tc = cam.constraints.new('TRACK_TO')
tc.target = tgt
tc.track_axis = 'TRACK_NEGATIVE_Z'
tc.up_axis = 'UP_Y'
key(cam, 'location', 1, (0, -9.0, 2.3))
key(cam, 'location', F_END, (0, -9.0, 2.3))
key(cam, 'location', FN, (0, -5.7, 1.1))
key(tgt, 'location', 1, (0, 0, 0.28))
key(tgt, 'location', F_END, (0, 0, 0.3))
key(tgt, 'location', FN, (0, -0.3, 0.16))

for ob in (root, pivL, pivR, cam, tgt):
    if ob.animation_data and ob.animation_data.action:
        act = ob.animation_data.action
        try:
            curves = act.fcurves
        except AttributeError:
            curves = [fc for layer in act.layers for st in layer.strips for cb in st.channelbags for fc in cb.fcurves]
        for fc in curves:
            for kp in fc.keyframe_points:
                kp.interpolation = 'BEZIER'
                kp.easing = 'AUTO'

# ------------------------------------------------------------------ luci da studio
def area(name, loc, size, power, color=(1, 1, 1), target=(0, 0, 0.1)):
    l = bpy.data.lights.new(name, 'AREA')
    l.size = size
    l.energy = power
    l.color = color
    o = bpy.data.objects.new(name, l)
    col.objects.link(o)
    o.location = loc
    d = Vector(target) - Vector(loc)
    o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    return o


area('key', (-4.5, -5.5, 6.0), 4.5, 1100, (1.0, 0.96, 0.9))
area('fill', (6.0, -6.5, 1.8), 6.0, 260, (0.95, 0.97, 1.0))
area('rimL', (-5.5, 4.5, 2.6), 3.0, 700, (1.0, 0.55, 0.28))
area('rimR', (5.5, 4.5, 2.6), 3.0, 700, (0.45, 0.68, 1.0))
area('top', (0, 0.5, 6.5), 3.0, 220, (1, 0.98, 0.95))
area('front', (0, -7, 0.4), 5.0, 120, (1, 0.97, 0.92))
world = bpy.data.worlds.new('w')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (0.5, 0.5, 0.52, 1)
world.node_tree.nodes['Background'].inputs[1].default_value = 0.22
scene.world = world

# shadow catcher
bm = bmesh.new()
bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=3.2)
plane = obj_from_bm('catcher', bm, mat_catcher())
plane.location.z = zmin + 0.002
plane.is_shadow_catcher = True

# ------------------------------------------------------------------ render
W, H = map(int, args.res.split('x'))
r = scene.render
r.engine = 'CYCLES'
r.resolution_x, r.resolution_y = W, H
r.resolution_percentage = 100
r.film_transparent = True
r.use_persistent_data = True
bx = [float(v) for v in args.border.split(',')]
r.use_border = True
r.use_crop_to_border = False
r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = bx
r.image_settings.file_format = 'PNG'
r.image_settings.color_mode = 'RGBA'
r.image_settings.color_depth = '8'
r.threads_mode = 'FIXED'
r.threads = args.threads
cy = scene.cycles
cy.device = 'CPU'
cy.samples = args.samples
cy.use_adaptive_sampling = True
cy.adaptive_threshold = 0.05
cy.use_denoising = True
cy.denoiser = 'OPENIMAGEDENOISE'
cy.max_bounces = 6
cy.diffuse_bounces = 1
cy.glossy_bounces = 1
cy.transmission_bounces = 2
cy.transparent_max_bounces = 4
cy.caustics_reflective = False
cy.caustics_refractive = False
cy.blur_glossy = 1.0
try:
    scene.view_settings.view_transform = 'Standard'
    scene.view_settings.look = 'Medium High Contrast'
except Exception:
    pass
scene.view_settings.exposure = -0.45

fa, fb = map(int, args.frames.split('-'))
scene.frame_start, scene.frame_end, scene.frame_step = fa, fb, args.step
if args.blend:
    bpy.ops.wm.save_as_mainfile(filepath=args.blend)
os.makedirs(args.out, exist_ok=True)
r.filepath = os.path.join(args.out, 'f_')
r.use_file_extension = True
order = [f for f in range(fa, fb + 1) if (f - fa) % 4 == 0] + [f for f in range(fa, fb + 1) if (f - fa) % 4 == 2] + [f for f in range(fa, fb + 1) if (f - fa) % 2 == 1]
for f in order[::args.step]:
    fp = os.path.join(args.out, 'f_%04d.png' % f)
    if os.path.exists(fp):
        continue
    scene.frame_set(f)
    r.filepath = fp
    bpy.ops.render.render(write_still=True)
    print('FRAME', f, flush=True)
print('DONE', fa, fb)
