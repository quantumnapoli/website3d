# Previsualizzazione 3D v2 — Deborah De Luca · "Dalla Vela al tetto"
# Blender (bpy 5.x), scena procedurale. Stile flat ad alta leggibilità:
#  - toni piatti ben separati (tetti dei gradoni chiari, facciate medie, fianchi scuri) + contorni Freestyle;
#  - Vela di Scampia: due corpi paralleli terrazzati, griglia di balconi con lame verticali, parapetti,
#    ballatoi e scale nel vuoto centrale, pilotis al piano terra, altre Vele sullo sfondo;
#  - camera su un'unica spline Catmull-Rom riparametrizzata a velocità costante, chiave a ogni fotogramma,
#    timing con ease-in/out e motion blur: un solo movimento continuo.
# DJ = sagoma stilizzata senza volto (segnaposto, non un ritratto).
#
# Uso:  python scene.py <out_dir> [preview|final|save]
import bpy, bmesh, math, random, sys, addon_utils
from mathutils import Vector

args = [a for a in sys.argv[1:] if not a.endswith('.py')]
OUT = (args[0] if args else '/tmp/previs').rstrip('/')
MODE = args[1] if len(args) > 1 else 'preview'

random.seed(11)
FPS = 24
SECONDS = 26
FRAMES = FPS * SECONDS

def srgb(h):
    """#RRGGBB → lineare (per l'emissione con view transform Standard)."""
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple((v / 12.92) if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c)

SKY = srgb('#080808')
RED = srgb('#FF3028')
BONE = srgb('#E8E6E0')
LIGHT_DIR = Vector((-0.45, 0.55, 0.70)).normalized()   # luce alta da nord-ovest: tetti chiari, facciate leggibili

bpy.ops.wm.read_factory_settings(use_empty=True)
addon_utils.enable('cycles')
scene = bpy.context.scene
scene.render.fps = FPS
scene.frame_start, scene.frame_end = 1, FRAMES

# ---------------------------------------------------------------- materiali: emissione a gradini (toon)
def toon(name, top, lit, shade, back=None):
    """top = facce rivolte in alto, lit = facce verso la luce, shade = facce in ombra, back = controluce."""
    back = back or shade
    m = bpy.data.materials.new(name)
    nt = m.node_tree if m.node_tree else None
    m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    dot = nt.nodes.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'
    dot.inputs[1].default_value = (LIGHT_DIR.x, LIGHT_DIR.y, 0.0)
    # 1) verticale vs orizzontale  2) lato in luce vs ombra
    up = nt.nodes.new('ShaderNodeMath'); up.operation = 'GREATER_THAN'; up.inputs[1].default_value = 0.7
    litm = nt.nodes.new('ShaderNodeMath'); litm.operation = 'GREATER_THAN'; litm.inputs[1].default_value = 0.05
    midm = nt.nodes.new('ShaderNodeMath'); midm.operation = 'GREATER_THAN'; midm.inputs[1].default_value = -0.35
    c_top = nt.nodes.new('ShaderNodeRGB'); c_top.outputs[0].default_value = (*top, 1)
    c_lit = nt.nodes.new('ShaderNodeRGB'); c_lit.outputs[0].default_value = (*lit, 1)
    c_sh = nt.nodes.new('ShaderNodeRGB'); c_sh.outputs[0].default_value = (*shade, 1)
    c_bk = nt.nodes.new('ShaderNodeRGB'); c_bk.outputs[0].default_value = (*back, 1)
    mix_a = nt.nodes.new('ShaderNodeMix'); mix_a.data_type = 'RGBA'
    mix_b = nt.nodes.new('ShaderNodeMix'); mix_b.data_type = 'RGBA'
    mix_c = nt.nodes.new('ShaderNodeMix'); mix_c.data_type = 'RGBA'
    em = nt.nodes.new('ShaderNodeEmission')
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    L = nt.links.new
    L(geo.outputs['Normal'], sep.inputs[0]); L(geo.outputs['Normal'], dot.inputs[0])
    L(sep.outputs['Z'], up.inputs[0])
    L(dot.outputs['Value'], litm.inputs[0]); L(dot.outputs['Value'], midm.inputs[0])
    # back → shade se midm
    L(midm.outputs[0], mix_a.inputs['Factor']); L(c_bk.outputs[0], mix_a.inputs['A']); L(c_sh.outputs[0], mix_a.inputs['B'])
    # → lit se litm
    L(litm.outputs[0], mix_b.inputs['Factor']); L(mix_a.outputs['Result'], mix_b.inputs['A']); L(c_lit.outputs[0], mix_b.inputs['B'])
    # → top se up
    L(up.outputs[0], mix_c.inputs['Factor']); L(mix_b.outputs['Result'], mix_c.inputs['A']); L(c_top.outputs[0], mix_c.inputs['B'])
    L(mix_c.outputs['Result'], em.inputs['Color']); L(em.outputs['Emission'], out.inputs['Surface'])
    return m

def flat(name, color, strength=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (*color, 1); em.inputs['Strength'].default_value = strength
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m

H = srgb
M = {
    # Vela: cemento chiaro sui gradoni, facciate medie, fianchi scuri
    'concrete': toon('concrete', H('#C9C5BC'), H('#8A8781'), H('#4A4845'), H('#2E2D2B')),
    'facade':   toon('facade',   H('#9E9A93'), H('#6B6864'), H('#3A3936'), H('#262524')),
    'parapet':  toon('parapet',  H('#E8E6E0'), H('#D2CFC7'), H('#7E7B75'), H('#55534F')),
    'fin':      toon('fin',      H('#D9D6CE'), H('#B9B5AD'), H('#5E5C58'), H('#3F3E3B')),
    'opening':  flat('opening', H('#151515')),
    'steel':    toon('steel',    H('#5A5A5A'), H('#3A3A3A'), H('#202020'), H('#161616')),
    'ground':   flat('ground', H('#151515')),
    'plaza':    flat('plaza', H('#1F1F1F')),
    'red':      flat('red', RED),
    'bone':     flat('bone', BONE),
    'redwin':   flat('redwin', H('#FF3028')),
    'dimwin':   flat('dimwin', H('#5A1210')),
    # sfondo: piani che schiariscono con la distanza (prospettiva aerea piatta)
    'vela_far': toon('vela_far', H('#4A4845'), H('#383735'), H('#262524'), H('#1E1D1C')),
    'city':     toon('city',     H('#3A3A3A'), H('#2A2A2A'), H('#1C1C1C'), H('#161616')),
    'city_far': toon('city_far', H('#2E2E2E'), H('#262626'), H('#202020'), H('#1C1C1C')),
    'vesuvio':  flat('vesuvio', H('#2B2B2B')),
    'somma':    flat('somma', H('#222222')),
    'sea':      flat('sea', H('#111111')),
    # console e DJ
    'gear':     toon('gear',     H('#3C3C3C'), H('#242424'), H('#141414'), H('#0E0E0E')),
    'deck':     toon('deck',     H('#6E6C67'), H('#5A5853'), H('#3A3936'), H('#2E2D2B')),
    'figure':   flat('figure', H('#050505')),
}

# ---------------------------------------------------------------- costruzione con bmesh (veloce, una mesh per materiale)
class Builder:
    def __init__(self):
        self.bms = {}
    def box(self, mat, center, size, group='main'):
        key = (group, mat)
        bm = self.bms.setdefault(key, bmesh.new())
        cx, cy, cz = center; sx, sy, sz = size[0] / 2, size[1] / 2, size[2] / 2
        v = [bm.verts.new((cx + dx * sx, cy + dy * sy, cz + dz * sz)) for dx in (-1, 1) for dy in (-1, 1) for dz in (-1, 1)]
        for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
            bm.faces.new([v[i] for i in f])
    def build(self, coll=None):
        objs = {}
        for (group, mat), bm in self.bms.items():
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            me = bpy.data.meshes.new(f'{group}_{mat}')
            bm.to_mesh(me); bm.free()
            o = bpy.data.objects.new(f'{group}_{mat}', me)
            me.materials.append(M[mat])
            (coll or scene.collection).objects.link(o)
            objs[(group, mat)] = o
        self.bms = {}
        return objs

line_coll = bpy.data.collections.new('Lines'); scene.collection.children.link(line_coll)
bg_coll = bpy.data.collections.new('Background'); scene.collection.children.link(bg_coll)

# ---- una Vela: corpi paralleli terrazzati sui lati esterni, vuoto centrale con ballatoi
FLOORS, FH, GAP, MOD = 14, 3.1, 8.0, 3.6
TOP = (FLOORS + 1) * FH         # +1: piano terra a pilotis

def vela(b, ox, oy, rot90=False, detail=True, mat_main='concrete'):
    def B(mat, c, s):
        x, y, z = c
        if rot90: b.box(mat, (ox - y, oy + x, z), (s[1], s[0], s[2]))
        else: b.box(mat, (ox + x, oy + y, z), s)
    # pilotis al piano terra
    for s in (-1, 1):
        for k in range(-16, 17, 2):
            B(mat_main if detail else mat_main, (k * MOD, s * (GAP / 2 + 6), FH / 2), (0.6, 0.6, FH))
    for i in range(FLOORS):
        depth = max(3.4, 15.5 - i * 0.9)
        length = 122.0 - max(0, i - 6) * 10.8
        z0 = (i + 1) * FH
        for s in (-1, 1):
            # volume del piano (arretrato: la facciata esterna è a GAP/2+depth)
            B('facade' if detail else mat_main, (0, s * (GAP / 2 + depth / 2), z0 + FH / 2), (length, depth, FH))
            if not detail:
                continue
            # solaio sporgente: la lama orizzontale che definisce ogni gradone
            B(mat_main, (0, s * (GAP / 2 + depth / 2 + 0.25), z0 + 0.12), (length + 0.6, depth + 0.5, 0.24))
            # parapetto del balcone sul bordo esterno
            B('parapet', (0, s * (GAP / 2 + depth + 0.38), z0 + 0.62), (length, 0.16, 1.0))
            # aperture (porte-finestre) e lame verticali: la griglia dei balconi
            n = int(length // MOD)
            x0 = -n * MOD / 2
            for k in range(n + 1):
                B('fin', (x0 + k * MOD, s * (GAP / 2 + depth + 0.15), z0 + FH / 2), (0.22, 0.75, FH))
            for k in range(n):
                cx = x0 + k * MOD + MOD / 2
                r = random.random()
                mat = 'redwin' if r < 0.12 else ('dimwin' if r < 0.22 else 'opening')
                B(mat, (cx - 0.5, s * (GAP / 2 + depth + 0.02), z0 + FH * 0.45), (1.5, 0.06, FH * 0.62))
            # facciata interna sul vuoto: finestre a nastro
            B('opening', (0, s * (GAP / 2 - 0.02), z0 + FH * 0.55), (length - 4, 0.05, FH * 0.32))
        if not detail:
            continue
        # ballatoi e passerelle nel vuoto, a piani alterni sfalsati
        for k in range(-4, 5):
            if (k + i) % 2 == 0:
                B('steel', (k * 13.0 + 4, 0, z0 + 0.1), (2.0, GAP, 0.25))
                B('steel', (k * 13.0 + 4, -GAP / 2 + 0.05, z0 + 0.6), (2.0, 0.06, 1.0))
                B('steel', (k * 13.0 + 4, GAP / 2 - 0.05, z0 + 0.6), (2.0, 0.06, 1.0))
    # torri scale alle testate del vuoto
    for x in (-63, 63):
        B(mat_main, (x, 0, TOP / 2 + 2), (6.5, GAP + 1.5, TOP + 4))
        if detail:
            for i in range(FLOORS):
                B('opening', (x + (3.3 if x > 0 else -3.3), 0, (i + 1) * FH + FH / 2), (0.05, 2.2, 1.6))

b = Builder()
vela(b, 0, 0, detail=True)
vela_objs = b.build(line_coll)

# altre Vele sullo sfondo (contesto del quartiere), più semplici
bb = Builder()
vela(bb, -230, 120, detail=False, mat_main='vela_far')
vela(bb, 260, 190, rot90=False, detail=False, mat_main='vela_far')
vela(bb, -60, 330, detail=False, mat_main='vela_far')
bb.build(bg_coll)

# terreno e piazza
bg = Builder()
bg.box('ground', (0, -1500, -0.5), (16000, 16000, 1.0))
bg.box('plaza', (0, 0, 0.02), (180, 90, 0.04))
for x in range(-90, 91, 12):
    bg.box('plaza', (x, 0, 0.05), (0.3, 90, 0.02))
bg.build(bg_coll)

# ---- terrazza-palco sul tetto
deck_b = Builder()
deck_w = GAP + 2 * 3.4 + 2
deck_b.box('deck', (0, 0, TOP + 0.2), (24, deck_w, 0.4))
deck_b.box('red', (0, -(deck_w / 2) - 0.06, TOP + 0.3), (24, 0.12, 0.22))
deck_b.box('parapet', (0, -(deck_w / 2), TOP + 0.9), (24, 0.1, 1.0))
deck_b.build(line_coll)

# ---- console: si monta pezzo per pezzo
CY = -3.0
rig = []
def piece(name, mat, center, size):
    pb = Builder(); pb.box(mat, (0, 0, 0), size)
    o = list(pb.build(line_coll).values())[0]
    o.name = name; o.location = center
    rig.append(o); return o
def disc(name, mat, center, r, h, verts=48, rot=None, parent=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=center)
    o = bpy.context.active_object; o.name = name
    for c in o.users_collection: c.objects.unlink(o)
    line_coll.objects.link(o)
    if rot: o.rotation_euler = rot
    o.data.materials.append(M[mat])
    if parent is None: rig.append(o)
    return o
Z = TOP + 0.4
piece('Table', 'gear', (0, CY, Z + 0.48), (2.6, 0.9, 0.96))
piece('TableTop', 'deck', (0, CY, Z + 0.985), (2.7, 1.0, 0.05))
spin = []
for sx in (-0.82, 0.82):
    piece(f'TT{sx}', 'gear', (sx, CY, Z + 1.06), (0.9, 0.68, 0.1))
    vin = disc(f'Vinyl{sx}', 'figure', (sx - 0.06, CY, Z + 1.13), 0.3, 0.02)
    lab = disc(f'Label{sx}', 'red', (sx - 0.06, CY, Z + 1.143), 0.1, 0.01)
    piece(f'Arm{sx}', 'deck', (sx + 0.3, CY - 0.05, Z + 1.16), (0.03, 0.42, 0.02))
    mk = piece(f'Mark{sx}', 'bone', (sx - 0.06 + 0.2, CY, Z + 1.146), (0.08, 0.02, 0.004))
    spin.append((vin, lab, mk))
piece('Mixer', 'gear', (0, CY, Z + 1.08), (0.4, 0.62, 0.12))
for r_ in range(4):
    for c_ in range(3):
        disc(f'Knob{r_}{c_}', 'red' if r_ == 0 else 'bone', (-0.11 + c_ * 0.11, CY - 0.2 + r_ * 0.11, Z + 1.155), 0.022, 0.03, verts=12)
for sx in (-1, 1):
    piece(f'Speaker{sx}', 'gear', (sx * 3.6, CY + 0.2, Z + 1.1), (0.9, 0.8, 2.2))
    for zz, rr in ((0.55, 0.32), (1.45, 0.18), (1.85, 0.08)):
        disc(f'Cone{sx}{zz}', 'deck' if rr > 0.1 else 'red', (sx * 3.6, CY + 0.2 - 0.41, Z + zz), rr, 0.04, rot=(math.pi / 2, 0, 0))
piece('LedBar', 'red', (0, CY - 0.47, Z + 0.5), (2.5, 0.02, 0.05))

# ---- DJ (sagoma)
fig = bpy.data.objects.new('DJ', None); scene.collection.objects.link(fig)
fig.location = (0, CY + 0.75, Z)
def sil(name, kind, loc, dims, parent, rot=(0, 0, 0)):
    if kind == 'box':
        pb = Builder(); pb.box('figure', (0, 0, 0), dims); o = list(pb.build(line_coll).values())[0]
    else:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=1)
        o = bpy.context.active_object
        for c in o.users_collection: c.objects.unlink(o)
        line_coll.objects.link(o); o.scale = dims; o.data.materials.append(M['figure'])
    o.name = name; o.location = loc; o.rotation_euler = rot; o.parent = parent
    return o
sil('Legs', 'box', (0, 0, 0.45), (0.26, 0.18, 0.9), fig)
torso = bpy.data.objects.new('Torso', None); scene.collection.objects.link(torso); torso.parent = fig; torso.location = (0, 0, 0.9)
sil('Body', 'sphere', (0, 0, 0.32), (0.16, 0.11, 0.34), torso)
sil('Head', 'sphere', (0, -0.02, 0.8), (0.105, 0.115, 0.13), torso)
sil('Hair', 'box', (0, 0.07, 0.64), (0.2, 0.08, 0.38), torso)
armL = sil('ArmL', 'box', (-0.22, -0.22, 0.45), (0.07, 0.48, 0.07), torso, (math.radians(-35), 0, math.radians(12)))
armR = sil('ArmR', 'box', (0.22, -0.22, 0.45), (0.07, 0.48, 0.07), torso, (math.radians(-35), 0, math.radians(-12)))

# ---- Napoli di fronte (-Y): isolati in due piani di distanza, costa, mare, Vesuvio e Somma, sole rosso
cb = Builder()
for _ in range(1400):
    x = random.uniform(-2200, 2200); y = random.uniform(-2600, -420)
    if y < -2300 + 0.12 * x: continue
    h = random.choice([9, 12, 15, 18, 21, 27]) * (1.7 if random.random() < 0.05 else 1)
    w = random.uniform(12, 32)
    cb.box('city' if y > -1400 else 'city_far', (x, y, h / 2), (w, random.uniform(12, 28), h))
for _ in range(500):
    x = random.uniform(-2100, 2100); y = random.uniform(-2500, -450)
    cb.box('redwin' if random.random() < 0.5 else 'bone', (x, y, random.uniform(4, 20)), (3.5, 3.5, 2.0))
cb.box('sea', (0, -7000, 0.2), (30000, 8800, 0.2))
cb.build(bg_coll)
for name, mat, loc, r1, r2, d in (('Vesuvio', 'vesuvio', (2600, -5200, 330), 1700, 220, 660), ('Somma', 'somma', (1700, -5000, 270), 1400, 320, 540)):
    bpy.ops.mesh.primitive_cone_add(vertices=128, radius1=r1, radius2=r2, depth=d, location=loc)
    o = bpy.context.active_object; o.name = name; o.data.materials.append(M[mat])
# sole rosso piatto: dietro la DJ nell'inquadratura finale
SUN_D = 9000
bpy.ops.mesh.primitive_circle_add(vertices=160, radius=760, fill_type='NGON', location=(0, -SUN_D, TOP + 780), rotation=(math.pi / 2, 0, 0))
sun = bpy.context.active_object; sun.name = 'Sole'; sun.data.materials.append(M['red'])

# ---------------------------------------------------------------- animazione degli elementi
ASM0 = int(FPS * 17.0)
for i, o in enumerate(rig):
    f0 = ASM0 + int(i * 1.1)
    base = o.location.copy()
    o.location = base + Vector((0, 0, 5)); o.scale = (0.001, 0.001, 0.001)
    o.keyframe_insert('location', frame=f0); o.keyframe_insert('scale', frame=f0)
    o.location = base - Vector((0, 0, 0.06)); o.scale = (1, 1, 1)
    o.keyframe_insert('location', frame=f0 + 10); o.keyframe_insert('scale', frame=f0 + 10)
    o.location = base; o.keyframe_insert('location', frame=f0 + 15)
DJ_IN = ASM0 + int(len(rig) * 1.1) + 8
fig.scale = (0.001, 0.001, 0.001); fig.keyframe_insert('scale', frame=DJ_IN)
fig.scale = (1, 1, 1); fig.keyframe_insert('scale', frame=DJ_IN + 12)

def set_linear(o):
    ad = o.animation_data
    if not ad or not ad.action: return
    act = ad.action
    curves = []
    if hasattr(act, 'fcurves'):
        curves = list(act.fcurves)
    else:
        for layer in act.layers:
            for strip in layer.strips:
                for cb_ in strip.channelbags:
                    curves += list(cb_.fcurves)
    for fc in curves:
        for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'

for vin, lab, mk in spin:
    piv = bpy.data.objects.new('Pivot', None); line_coll.objects.link(piv)
    piv.location = vin.location.copy()
    for o in (lab, mk):
        w = o.matrix_world.copy(); o.parent = piv; o.matrix_world = w
    piv.rotation_euler = (0, 0, 0); piv.keyframe_insert('rotation_euler', frame=1)
    piv.rotation_euler = (0, 0, -2 * math.pi * 0.55 * SECONDS); piv.keyframe_insert('rotation_euler', frame=FRAMES)
    set_linear(piv)
BEAT = FPS * 60 / 132
f = float(DJ_IN)
while f < FRAMES:
    torso.location = (0, 0, 0.9); torso.rotation_euler = (math.radians(-4), 0, 0)
    torso.keyframe_insert('location', frame=round(f)); torso.keyframe_insert('rotation_euler', frame=round(f))
    torso.location = (0, -0.02, 0.86); torso.rotation_euler = (math.radians(-11), 0, 0)
    torso.keyframe_insert('location', frame=round(f + BEAT * 0.45)); torso.keyframe_insert('rotation_euler', frame=round(f + BEAT * 0.45))
    f += BEAT
for k, f in enumerate(range(DJ_IN, FRAMES, 21)):
    armR.rotation_euler = (math.radians(-35 - (14 if k % 2 else 0)), 0, math.radians(-12 + (8 if k % 3 == 0 else 0)))
    armR.keyframe_insert('rotation_euler', frame=f)

# ---------------------------------------------------------------- camera: una spline continua
def catmull(pts, t):
    """Catmull-Rom centripeta su punti Vector, t in [0, len-1]."""
    n = len(pts)
    i = min(int(t), n - 2); u = t - i
    p0 = pts[max(i - 1, 0)]; p1 = pts[i]; p2 = pts[i + 1]; p3 = pts[min(i + 2, n - 1)]
    def tj(ti, a, b_): return ti + max((b_ - a).length, 1e-4) ** 0.5
    t0 = 0; t1 = tj(t0, p0, p1); t2 = tj(t1, p1, p2); t3 = tj(t2, p2, p3)
    tt = t1 + (t2 - t1) * u
    A1 = p0 * ((t1 - tt) / (t1 - t0)) + p1 * ((tt - t0) / (t1 - t0)) if t1 != t0 else p1
    A2 = p1 * ((t2 - tt) / (t2 - t1)) + p2 * ((tt - t1) / (t2 - t1))
    A3 = p2 * ((t3 - tt) / (t3 - t2)) + p3 * ((tt - t2) / (t3 - t2)) if t3 != t2 else p2
    B1 = A1 * ((t2 - tt) / (t2 - t0)) + A2 * ((tt - t0) / (t2 - t0))
    B2 = A2 * ((t3 - tt) / (t3 - t1)) + A3 * ((tt - t1) / (t3 - t1))
    return B1 * ((t2 - tt) / (t2 - t1)) + B2 * ((tt - t1) / (t2 - t1))

V = Vector
# percorso: avvicinamento basso → giro attorno alla testata e al fronte terrazzato → sopra il tetto → dietro la DJ
CAM = [V((-150, 62, 2.5)), V((-105, 92, 7)), V((-5, 104, 14)), V((92, 84, 24)), V((118, 8, 34)),
       V((92, -78, 44)), V((18, -88, 54)), V((-28, -44, 66)), V((-12, 18, TOP + 16)),
       V((-2, 10, TOP + 5.5)), V((0, 5.4, TOP + 2.4)), V((0, 4.3, TOP + 1.85))]
TGT = [V((0, 0, 12)), V((0, 0, 14)), V((0, 0, 18)), V((0, 0, 22)), V((0, 0, 24)),
       V((0, 0, 26)), V((0, 0, 30)), V((0, 0, TOP - 4)), V((0, -2, TOP)),
       V((0, -6, TOP + 1.3)), V((0, -40, TOP + 2.2)), V((0, -200, TOP + 14))]
# riparametrizzazione a lunghezza d'arco: velocità uniforme lungo la spline
N = 4000
samples = [catmull(CAM, (len(CAM) - 1) * k / N) for k in range(N + 1)]
acc = [0.0]
for k in range(1, N + 1): acc.append(acc[-1] + (samples[k] - samples[k - 1]).length)
total = acc[-1]
def param_at(s):
    lo, hi = 0, N
    while lo < hi:
        mid = (lo + hi) // 2
        if acc[mid] < s: lo = mid + 1
        else: hi = mid
    return (len(CAM) - 1) * lo / N
def ease(x):  # partenza e arrivo morbidi, velocità costante nel mezzo
    a = 0.12
    if x < a: return 0.5 * x * x / a / (1 - a)
    if x > 1 - a: return 1 - 0.5 * (1 - x) ** 2 / a / (1 - a)
    return (x - a / 2) / (1 - a)

cam_data = bpy.data.cameras.new('Cam'); cam_data.clip_end = 30000; cam_data.clip_start = 0.05
cam = bpy.data.objects.new('Cam', cam_data); scene.collection.objects.link(cam); scene.camera = cam
tgt = bpy.data.objects.new('Target', None); scene.collection.objects.link(tgt)
tc = cam.constraints.new('TRACK_TO'); tc.target = tgt; tc.track_axis = 'TRACK_NEGATIVE_Z'; tc.up_axis = 'UP_Y'
for f in range(1, FRAMES + 1):
    x = (f - 1) / (FRAMES - 1)
    u = param_at(ease(x) * total)
    cam.location = catmull(CAM, u); cam.keyframe_insert('location', frame=f)
    tgt.location = catmull(TGT, u); tgt.keyframe_insert('location', frame=f)
    cam_data.lens = 24 + 8 * (u / (len(CAM) - 1)) ** 2; cam_data.keyframe_insert('lens', frame=f)
set_linear(cam); set_linear(tgt)

# ---------------------------------------------------------------- render
world = bpy.data.worlds.new('W'); scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (*SKY, 1)
r = scene.render
r.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 8 if MODE == 'preview' else 16
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 0
scene.cycles.use_adaptive_sampling = False
r.use_motion_blur = MODE != 'preview'
r.motion_blur_shutter = 0.5
r.resolution_x, r.resolution_y = (960, 540) if MODE == 'preview' else (1280, 720)
scene.view_settings.view_transform = 'Standard'
r.image_settings.file_format = 'PNG'
# contorni: solo sulla Vela, la terrazza e la console (collezione Lines)
r.use_freestyle = True
r.line_thickness_mode = 'ABSOLUTE'
r.line_thickness = 1.0
fs = bpy.context.view_layer.freestyle_settings
fs.crease_angle = math.radians(134)
ls = fs.linesets[0] if len(fs.linesets) else fs.linesets.new('L')
ls.select_by_collection = True; ls.collection = line_coll
ls.select_silhouette = True; ls.select_border = True; ls.select_crease = True
if ls.linestyle is None:
    ls.linestyle = bpy.data.linestyles.new('Contorno')
ls.linestyle.color = (0.0, 0.0, 0.0)
ls.linestyle.thickness = 1.0
r.filepath = OUT + '/f_'

bpy.ops.wm.save_as_mainfile(filepath=OUT + '/vela_previs.blend')
if MODE in ('preview', 'final'):
    bpy.ops.render.render(animation=True)
