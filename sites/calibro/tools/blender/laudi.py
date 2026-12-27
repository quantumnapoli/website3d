# CALIBRO — LAUDI in Blender, costruito interamente da codice (bpy), per un render Cycles in piano sequenza.
# Misure in centimetri come in models.js (1 unità = 1 cm, scale_length 0.01).
# Uso: lo script costruisce la scena e non chiama mai il render (lo fa RenderBoy, o un render locale di prova).
# Variabili d'ambiente facoltative per le prove locali: LAUDI_RES (es. "854x480"), LAUDI_SAMPLES, LAUDI_VIDEO=1.
import bpy, bmesh, math, os
from mathutils import Vector, Matrix

TAU = math.tau
scene = bpy.context.scene

# ---------- pulizia della scena di default ----------
for ob in list(bpy.data.objects):
    bpy.data.objects.remove(ob, do_unlink=True)
for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras):
    for d in list(coll):
        coll.remove(d)

scene.unit_settings.system = 'METRIC'
scene.unit_settings.scale_length = 0.01


def lin(hexstr):
    h = hexstr.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (1.0,)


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
        b.inputs['Coat Roughness'].default_value = 0.03
    if emit:
        b.inputs['Emission Color'].default_value = lin(color)
        b.inputs['Emission Strength'].default_value = emit
    return m


def glass(name):
    # zaffiro: rifrazione vera per i raggi della camera, trasparente per le ombre (niente quadrante al buio)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    out = nt.nodes['Material Output']
    b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (0.97, 0.985, 1.0, 1)
    b.inputs['Roughness'].default_value = 0.0
    b.inputs['IOR'].default_value = 1.77
    b.inputs['Specular IOR Level'].default_value = 0.14  # trattamento antiriflesso
    b.inputs['Transmission Weight'].default_value = 1.0
    lp = nt.nodes.new('ShaderNodeLightPath')
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    mix = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(lp.outputs['Is Shadow Ray'], mix.inputs['Fac'])
    nt.links.new(b.outputs['BSDF'], mix.inputs[1])
    nt.links.new(tr.outputs['BSDF'], mix.inputs[2])
    nt.links.new(mix.outputs['Shader'], out.inputs['Surface'])
    return m


M = {
    'steel': principled('Acciaio lucido', '#d4d6d9', 1.0, 0.09),
    'brushed': principled('Acciaio satinato', '#c9ccd0', 1.0, 0.24, aniso=0.6, radial=True),
    'ceramic': principled('Lunetta ceramica', '#14181c', 0.0, 0.12, coat=1.0),
    'ink': principled('Inchiostro', '#e9ece8', 0.0, 0.55),
    'lume': principled('Luminova', '#e8f0dc', 0.0, 0.45, emit=0.12),
    'dial': principled('Quadrante soleil petrolio', '#0b4249', 0.45, 0.34, aniso=0.85, radial=True),
    'rehaut': principled('Rehaut', '#0a3a40', 0.3, 0.45),
    'accent': principled('Lancetta arancio', '#f08a4b', 0.2, 0.35),
    'rubber': principled('Caucciù', '#0a0a0b', 0.0, 0.48, spec=0.3),
    'glass': glass('Zaffiro'),
}


# ---------- utilità geometriche ----------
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


def lathe(name, prof, mat, seg=160, closed=False, sharp=35):
    """Profilo (r, z) ruotato attorno a Z."""
    bm = bmesh.new()
    vs = [bm.verts.new((r, 0, z)) for r, z in prof]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    if closed:
        es.append(bm.edges.new((vs[-1], vs[0])))
    bmesh.ops.spin(bm, geom=vs + es, axis=(0, 0, 1), cent=(0, 0, 0), steps=seg, angle=TAU)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj_from_bm(name, bm, mat, sharp=sharp)


def box_into(bm, size, mat_world):
    r = bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.transform(bm, matrix=mat_world @ Matrix.Diagonal((*size, 1)), verts=r['verts'])


def polar(r, ang, z):
    # angolo in senso orario a partire dalle 12 (+Y)
    return Vector((r * math.sin(ang), r * math.cos(ang), z))


def bevel(ob, w, seg=3):
    mo = ob.modifiers.new('Smusso', 'BEVEL')
    mo.width = w
    mo.segments = seg
    mo.limit_method = 'ANGLE'
    mo.harden_normals = False
    return mo


def prism(name, pts, z0, h, mat, bev=0.0):
    """Poligono 2D (x, y) estruso in altezza da z0."""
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


root = bpy.data.objects.new('LAUDI', None)
bpy.context.collection.objects.link(root)


def own(ob):
    ob.parent = root
    return ob


R, DIAL_R, DIAL_Z = 2.1, 1.75, 0.23

# ---------- cassa ----------
own(lathe('Cassa', [
    (0, -0.62), (1.5, -0.62), (1.72, -0.59), (1.86, -0.52), (1.98, -0.46), (2.07, -0.38), (2.1, -0.28),
    (2.1, 0.18), (2.07, 0.28), (1.99, 0.33), (1.84, 0.34), (1.8, 0.3), (1.8, DIAL_Z - 0.02), (0, DIAL_Z - 0.02),
], M['brushed']))

# fondello con anelli concentrici
own(lathe('Fondello', [(0, -0.66), (1.2, -0.66), (1.3, -0.64), (1.45, -0.63), (1.5, -0.61)], M['steel']))

# ---------- lunetta girevole ----------
own(lathe('Lunetta', [
    (1.87, 0.34), (2.12, 0.34), (2.16, 0.37), (2.16, 0.55), (2.12, 0.6), (2.0, 0.625), (1.9, 0.62), (1.87, 0.58),
], M['ceramic'], closed=True, sharp=30))

bm = bmesh.new()
for i in range(120):  # zigrinatura
    a = i / 120 * TAU
    box_into(bm, (0.045, 0.06, 0.16), Matrix.Translation(polar(2.165, a, 0.46)) @ Matrix.Rotation(-a, 4, 'Z'))
own(obj_from_bm('Zigrinatura', bm, M['ceramic'], smooth=False))

bm = bmesh.new()
for i in range(60):  # scala dei minuti sulla lunetta
    if i == 0:
        continue
    a = i / 60 * TAU
    major = i % 5 == 0
    if not (major or i < 15):
        continue
    L, W = (0.15, 0.04) if major else (0.07, 0.016)
    box_into(bm, (W, L, 0.01), Matrix.Translation(polar(2.04, a, 0.622)) @ Matrix.Rotation(-a, 4, 'Z'))
own(obj_from_bm('Scala lunetta', bm, M['ink'], smooth=False))
tri = own(prism('Triangolo 12', [(-0.11, 2.12), (0.11, 2.12), (0, 1.94)], 0.618, 0.012, M['ink']))
own(lathe('Perla luminova', [(0, 0.636), (0.04, 0.634), (0.045, 0.62), (0, 0.62)], M['lume'], seg=32)).location = (0, 2.05, 0)

# ---------- quadrante ----------
own(lathe('Quadrante', [(0, DIAL_Z), (DIAL_R, DIAL_Z), (DIAL_R, DIAL_Z - 0.03)], M['dial'], seg=192))
own(lathe('Rehaut', [(DIAL_R - 0.01, DIAL_Z), (1.81, 0.36), (1.83, 0.36), (1.83, DIAL_Z - 0.01)], M['rehaut'], closed=True))

bm = bmesh.new()
for i in range(60):  # minuteria stampata
    a = i / 60 * TAU
    w = 0.022 if i % 5 else 0.04
    box_into(bm, (w, 0.08, 0.004), Matrix.Translation(polar(1.64, a, DIAL_Z + 0.002)) @ Matrix.Rotation(-a, 4, 'Z'))
own(obj_from_bm('Minuteria', bm, M['ink'], smooth=False))

# indici a bastone in acciaio con riempimento luminova (doppio alle 12)
bm_s, bm_l = bmesh.new(), bmesh.new()
r0, L, W = 0.84 * DIAL_R, 0.2 * DIAL_R, 0.07 * DIAL_R
for i in range(12):
    a = i / 12 * TAU
    offs = (-0.09, 0.09) if i == 0 else (0,)
    ln = L * (1.0 if i % 3 == 0 else 0.8)
    for o in offs:
        rot = Matrix.Rotation(-a, 4, 'Z')
        base = Matrix.Translation(polar(r0 - ln / 2, a, DIAL_Z + 0.025)) @ rot @ Matrix.Translation((o, 0, 0))
        box_into(bm_s, (W if not o else W * 0.75, ln, 0.05), base)
        box_into(bm_l, ((W if not o else W * 0.75) * 0.62, ln * 0.86, 0.054), base)
own(obj_from_bm('Indici', bm_s, M['steel'], smooth=False))
own(obj_from_bm('Indici luminova', bm_l, M['lume'], smooth=False))


# ---------- lancette (10:10:30) ----------
def hand(name, outline, inner, z, ang, metal):
    h = own(prism(name, outline, z, 0.022, metal))
    h.rotation_euler.z = -ang
    if inner:
        li = own(prism(name + ' luminova', inner, z + 0.022, 0.006, M['lume']))
        li.rotation_euler.z = -ang
    return h


def sword(L, w):
    return [(-w * 0.35, -0.22), (w * 0.35, -0.22), (w * 0.5, 0.12), (w * 0.5, L * 0.8), (0, L), (-w * 0.5, L * 0.8), (-w * 0.5, 0.12)]


def sword_in(L, w):
    return [(w * 0.3, 0.28), (w * 0.3, L * 0.78), (0, L * 0.94), (-w * 0.3, L * 0.78), (-w * 0.3, 0.28)]


hour_a = (10 + 10.5 / 60) / 12 * TAU
min_a = (10.5) / 60 * TAU
hand('Lancetta ore', sword(1.0, 0.17), sword_in(1.0, 0.17), DIAL_Z + 0.09, hour_a, M['steel'])
hand('Lancetta minuti', sword(1.5, 0.13), sword_in(1.5, 0.13), DIAL_Z + 0.13, min_a, M['steel'])

sec = bpy.data.objects.new('Lancetta secondi', None)
bpy.context.collection.objects.link(sec)
own(sec)
s1 = prism('Secondi asta', [(-0.014, -0.42), (0.014, -0.42), (0.009, 1.62), (-0.009, 1.62)], DIAL_Z + 0.17, 0.014, M['accent'])
s2 = lathe('Secondi lollipop', [(0, 0.016), (0.075, 0.016), (0.075, 0), (0, 0)], M['accent'], seg=48)
s2.location = (0, 1.18, DIAL_Z + 0.17)
s3 = lathe('Secondi lollipop luminova', [(0, 0.022), (0.052, 0.022), (0.052, 0), (0, 0)], M['lume'], seg=48)
s3.location = (0, 1.18, DIAL_Z + 0.172)
s4 = prism('Secondi contrappeso', [(-0.05, -0.46), (0.05, -0.46), (0.05, -0.3), (-0.05, -0.3)], DIAL_Z + 0.17, 0.016, M['accent'])
for o in (s1, s2, s3, s4):
    o.parent = sec
own(lathe('Perno', [(0, DIAL_Z + 0.215), (0.06, DIAL_Z + 0.21), (0.07, DIAL_Z + 0.19), (0.07, DIAL_Z), (0, DIAL_Z)], M['steel'], seg=48))

# 4 Hz: la lancetta dei secondi scorre a scatti fini; sui 4 secondi del piano sequenza avanza di 24 gradi
FPS, N = 30, 120
for f in range(1, N + 1):
    t = (f - 1) / FPS
    sec.rotation_euler.z = -((30 + math.floor(t * 8) / 8) / 60 * TAU)
    sec.keyframe_insert('rotation_euler', index=2, frame=f)
for fc in (sec.animation_data.action.fcurves if hasattr(sec.animation_data.action, 'fcurves') else []):
    for k in fc.keyframe_points:
        k.interpolation = 'CONSTANT'

# ---------- vetro zaffiro bombato ----------
own(lathe('Vetro', [
    (0, 0.71), (0.9, 0.70), (1.5, 0.675), (1.84, 0.64), (1.89, 0.6), (1.89, 0.55), (1.82, 0.55), (1.5, 0.61), (0.9, 0.635), (0, 0.645),
], M['glass'], closed=True, sharp=60))

# ---------- corona zigrinata e spallette ----------
bm = bmesh.new()
n, cr, cl = 44, 0.33, 0.34
ring0 = [bm.verts.new((0, (cr if i % 2 == 0 else cr * 0.92) * math.cos(i / n * TAU), (cr if i % 2 == 0 else cr * 0.92) * math.sin(i / n * TAU))) for i in range(n)]
ring1 = [bm.verts.new((cl, v.co.y, v.co.z)) for v in ring0]
for i in range(n):
    j = (i + 1) % n
    bm.faces.new((ring0[i], ring0[j], ring1[j], ring1[i]))
bm.faces.new(list(reversed(ring0)))
bm.faces.new(ring1)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
crown = own(obj_from_bm('Corona', bm, M['steel'], sharp=60))
crown.location = (R + 0.16, 0, -0.05)
bevel(crown, 0.03, 2)
own(lathe('Tubo corona', [(0, 0), (0.17, 0), (0.17, 0.2), (0, 0.2)], M['steel'], seg=32)).matrix_world = Matrix.Translation((R - 0.06, 0, -0.05)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')
for sy in (-1, 1):
    g = bpy.data.meshes.new('Spalletta')
    bm = bmesh.new()
    box_into(bm, (0.42, 0.2, 0.5), Matrix.Translation((R + 0.05, sy * 0.47, -0.08)))
    ob = own(obj_from_bm('Spalletta', bm, M['brushed'], smooth=False))
    bevel(ob, 0.07, 3)

# ---------- anse: profilo laterale curvo verso il polso, estruso in larghezza ----------
lugW = 2.2
LUG = [(1.5, 0.2), (1.95, 0.17), (2.3, 0.06), (2.52, -0.12), (2.56, -0.26), (2.46, -0.38), (2.15, -0.36), (1.5, -0.42)]
for sx in (-1, 1):
    for sy in (-1, 1):
        bm = bmesh.new()
        x0 = sx * (lugW / 2 + 0.02) if sx > 0 else sx * (lugW / 2 + 0.38)
        a_ = [bm.verts.new((x0, sy * y, z)) for y, z in LUG]
        b_ = [bm.verts.new((x0 + 0.36, sy * y, z)) for y, z in LUG]
        n_ = len(LUG)
        for i in range(n_):
            j = (i + 1) % n_
            bm.faces.new((a_[i], a_[j], b_[j], b_[i]))
        bm.faces.new(a_)
        bm.faces.new(list(reversed(b_)))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        ob = own(obj_from_bm('Ansa', bm, M['brushed'], sharp=40))
        bevel(ob, 0.07, 4)


# ---------- cinturino in caucciù, curvato come attorno a un polso ----------
def catmull(pts, steps=10):
    out = []
    P = [pts[0]] + pts + [pts[-1]]
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = (Vector(p) for p in P[i - 1:i + 3])
        for s in range(steps):
            t = s / steps
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(Vector(pts[-1]))
    return out


path = catmull([(2.3, -0.02), (3.0, -0.2), (3.7, -0.65), (4.15, -1.4), (4.35, -2.4), (4.25, -3.6), (3.9, -4.8)], 12)
for sy in (-1, 1):
    bm = bmesh.new()
    rows = []
    for k, p in enumerate(path):
        t = k / (len(path) - 1)
        w = (lugW - 0.04) * (1 - (1 - 0.86) * t) / 2
        rows.append([bm.verts.new((x, sy * p.x, p.y)) for x in (-w, -w * 0.5, 0, w * 0.5, w)])
    for k in range(len(rows) - 1):
        for j in range(4):
            bm.faces.new((rows[k][j], rows[k][j + 1], rows[k + 1][j + 1], rows[k + 1][j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = own(obj_from_bm('Cinturino', bm, M['rubber'], sharp=80))
    so = ob.modifiers.new('Spessore', 'SOLIDIFY')
    so.thickness = 0.36
    so.offset = -1 if sy > 0 else 1
    bevel(ob, 0.1, 4)

# orologio leggermente inclinato verso la camera, come appoggiato
root.rotation_euler = (math.radians(-8), 0, math.radians(-14))

# ---------- luci da studio ----------
def area(name, loc, size, power, color='#ffffff', shape='RECTANGLE'):
    L = bpy.data.lights.new(name, 'AREA')
    L.shape = shape
    L.size, L.size_y = size
    L.energy = power
    L.color = lin(color)[:3]
    ob = bpy.data.objects.new(name, L)
    bpy.context.collection.objects.link(ob)
    ob.location = loc
    d = Vector((0, 0, 0)) - Vector(loc)
    ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    return ob


# la chiave illumina ma non si specchia nel vetro: i riflessi sui metalli li danno le strisce
chiave = area('Chiave', (-6, -7, 11), (7, 3.5), 5200, '#fff6ea')
chiave.visible_glossy = False
area('Striscia alta', (-3, -2, 13), (14, 0.8), 2600, '#ffffff')
area('Striscia destra', (9, 2, 3.5), (1.2, 12), 4200, '#eaf4ff')
controluce = area('Controluce', (-2, 10, 5), (12, 2), 5000, '#f6efe8')
# la controluce disegna i bordi del metallo ma non deve stampare un rettangolo bianco sul vetro: light linking
ricevono = bpy.data.collections.new('Riceve controluce')
for o in root.children_recursive:
    if o.type == 'MESH' and o.name != 'Vetro':
        ricevono.objects.link(o)
controluce.light_linking.receiver_collection = ricevono
area('Riempimento basso', (2, -10, -1), (8, 3), 1200, '#cfe8e6')

# mondo: petrolio scuro alla camera, quasi nero nei riflessi
w = bpy.data.worlds.new('Fondo') if not scene.world else scene.world
scene.world = w
w.use_nodes = True
nt = w.node_tree
nt.nodes.clear()
out = nt.nodes.new('ShaderNodeOutputWorld')
lp = nt.nodes.new('ShaderNodeLightPath')
cam_bg = nt.nodes.new('ShaderNodeBackground')
cam_bg.inputs['Color'].default_value = lin('#0b2427')
amb = nt.nodes.new('ShaderNodeBackground')
amb.inputs['Color'].default_value = lin('#1b3a3c')
amb.inputs['Strength'].default_value = 0.35
mx = nt.nodes.new('ShaderNodeMixShader')
nt.links.new(lp.outputs['Is Camera Ray'], mx.inputs['Fac'])
nt.links.new(amb.outputs['Background'], mx.inputs[1])
nt.links.new(cam_bg.outputs['Background'], mx.inputs[2])
nt.links.new(mx.outputs['Shader'], out.inputs['Surface'])

# ---------- camera: un'unica ripresa continua, orbita e avvicinamento ----------
target = bpy.data.objects.new('Mira', None)
bpy.context.collection.objects.link(target)
target.location = (0, 0, -0.3)
cd = bpy.data.cameras.new('Camera')
cd.lens = 85
cd.dof.use_dof = True
cd.dof.focus_object = target
cd.dof.aperture_fstop = 2.8
cam = bpy.data.objects.new('Camera', cd)
bpy.context.collection.objects.link(cam)
scene.camera = cam
tc = cam.constraints.new('TRACK_TO')
tc.target = target
tc.track_axis = 'TRACK_NEGATIVE_Z'
tc.up_axis = 'UP_Y'


def ease(t):
    return t * t * t * (t * (6 * t - 15) + 10)  # smootherstep


A0, A1 = math.radians(72), math.radians(8)    # dal fianco della corona al quadrante
E0, E1 = math.radians(12), math.radians(52)
D0, D1 = 24.0, 19.5
for f in range(1, N + 1):
    t = ease((f - 1) / (N - 1))
    a, e, d = A0 + (A1 - A0) * t, E0 + (E1 - E0) * t, D0 + (D1 - D0) * t
    cam.location = Vector(target.location) + Vector((d * math.cos(e) * math.sin(a), -d * math.cos(e) * math.cos(a), d * math.sin(e)))
    cam.keyframe_insert('location', frame=f)

# ---------- render ----------
scene.frame_start, scene.frame_end = 1, N
scene.render.fps = FPS
scene.render.engine = 'CYCLES'
cy = scene.cycles
try:
    cy.device = 'GPU'
except Exception:
    pass
cy.samples = int(os.environ.get('LAUDI_SAMPLES', '160'))
cy.use_adaptive_sampling = True
cy.adaptive_threshold = 0.015
cy.use_denoising = True
cy.max_bounces = 10
cy.glossy_bounces = 6
cy.transmission_bounces = 8
cy.caustics_reflective = False
cy.caustics_refractive = False
cy.sample_clamp_indirect = 8
res = os.environ.get('LAUDI_RES', '1280x720').split('x')
scene.render.resolution_x, scene.render.resolution_y = int(res[0]), int(res[1])
scene.render.resolution_percentage = 100
scene.render.film_transparent = False
try:
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
except Exception:
    pass

if os.environ.get('LAUDI_VIDEO', '1') == '1':
    r = scene.render
    r.image_settings.media_type = 'VIDEO'
    r.ffmpeg.format = 'MPEG4'
    r.ffmpeg.codec = 'H264'
    r.ffmpeg.constant_rate_factor = 'HIGH'
    r.ffmpeg.gopsize = 1
