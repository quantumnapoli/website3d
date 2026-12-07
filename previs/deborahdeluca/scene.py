# Previsualizzazione 3D — Deborah De Luca · "Dalla Vela al tetto"
# Scena procedurale Blender (bpy 5.x): Vela di Scampia stilizzata, console che si monta sul tetto,
# DJ stilizzata (sagoma senza volto: segnaposto, non un ritratto), Napoli e il Vesuvio di fronte.
# Stile flat: shader "toon" a sola emissione (2-3 toni piatti per materiale), nero / grafite / rosso / osso.
#
# Uso:  python scene.py <out_dir> [preview|final] [frame_start frame_end]
import bpy, bmesh, math, random, sys, addon_utils
from mathutils import Vector

args = [a for a in sys.argv[1:] if not a.endswith('.py')]
OUT = args[0] if args else '/tmp/previs'
MODE = args[1] if len(args) > 1 else 'preview'
FR = (int(args[2]), int(args[3])) if len(args) > 3 else None

random.seed(7)
FPS = 24
SECONDS = 20
FRAMES = FPS * SECONDS

# palette
BLACK = (0.0024, 0.0024, 0.0024)      # #080808
GRAPH = (0.0103, 0.0103, 0.0103)      # #1B1B1B
GRAPH2 = (0.022, 0.022, 0.022)
STEEL = (0.184, 0.184, 0.184)         # #777777
BONE = (0.799, 0.791, 0.745)          # #E8E6E0
RED = (1.0, 0.0296, 0.0222)           # #FF3028
LIGHT_DIR = Vector((0.35, -0.75, 0.55)).normalized()

bpy.ops.wm.read_factory_settings(use_empty=True)
addon_utils.enable('cycles')
scene = bpy.context.scene
scene.render.fps = FPS
scene.frame_start, scene.frame_end = 1, FRAMES

# ---------------------------------------------------------------- materiali piatti
def toon(name, dark, mid, light):
    """Emissione con 3 toni a gradini in base alla normale: luce piatta, zero rumore."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    dot = nt.nodes.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'
    dot.inputs[1].default_value = LIGHT_DIR
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    cr = ramp.color_ramp; cr.interpolation = 'CONSTANT'
    cr.elements[0].position = 0.0; cr.elements[0].color = (*dark, 1)
    cr.elements[1].position = 0.55; cr.elements[1].color = (*mid, 1)
    e = cr.elements.new(0.8); e.color = (*light, 1)
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = -1; mr.inputs['From Max'].default_value = 1
    em = nt.nodes.new('ShaderNodeEmission')
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(geo.outputs['Normal'], dot.inputs[0])
    nt.links.new(dot.outputs['Value'], mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], em.inputs['Color'])
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m

def flat(name, color, strength=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (*color, 1); em.inputs['Strength'].default_value = strength
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m

M = {
    'concrete': toon('concrete', (0.006, 0.006, 0.006), (0.016, 0.016, 0.016), (0.05, 0.05, 0.05)),
    'slab': toon('slab', (0.012, 0.012, 0.012), (0.04, 0.04, 0.04), (0.11, 0.11, 0.11)),
    'ground': flat('ground', (0.0035, 0.0035, 0.0035)),
    'red': flat('red', RED, 1.0),
    'bone': flat('bone', BONE, 1.0),
    'win_dim': flat('win_dim', (0.06, 0.004, 0.003)),
    'city': toon('city', (0.004, 0.004, 0.004), (0.009, 0.009, 0.009), (0.02, 0.02, 0.02)),
    'vesuvio': toon('vesuvio', (0.003, 0.003, 0.003), (0.006, 0.006, 0.006), (0.012, 0.012, 0.012)),
    'sea': flat('sea', (0.0045, 0.0018, 0.0016)),
    'black': toon('black', (0.002, 0.002, 0.002), (0.006, 0.006, 0.006), (0.03, 0.03, 0.03)),
    'steel': toon('steel', (0.03, 0.03, 0.03), (0.09, 0.09, 0.09), (0.22, 0.22, 0.22)),
    'figure': toon('figure', (0.0015, 0.0015, 0.0015), (0.004, 0.004, 0.004), (0.012, 0.012, 0.012)),
}

# ---------------------------------------------------------------- geometria
def box(name, center, size, mat, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(M[mat] if isinstance(mat, str) else mat)
    if parent: o.parent = parent
    return o

def cyl(name, center, r, h, mat, verts=48, parent=None, rot=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=center)
    o = bpy.context.active_object
    o.name = name
    if rot: o.rotation_euler = rot
    o.data.materials.append(M[mat] if isinstance(mat, str) else mat)
    if parent: o.parent = parent
    return o

def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.active_object
    o.name = name
    return o

# terreno
bpy.ops.mesh.primitive_plane_add(size=12000, location=(0, -2000, 0))
g = bpy.context.active_object; g.name = 'ground'; g.data.materials.append(M['ground'])

# ---- la Vela: due corpi paralleli terrazzati, separati da un vuoto attraversato dai ballatoi
FLOORS, FH, GAP = 14, 3.1, 7.0
vela_parts, slab_parts, win_red, win_dim = [], [], [], []
for i in range(FLOORS):
    depth = max(3.2, 15.0 - i * 0.9)           # terrazzamento: la facciata esterna arretra a ogni piano
    length = 120.0 - max(0, i - 5) * 10.0      # profilo a vela anche in lunghezza
    z = i * FH + FH / 2
    for s in (-1, 1):
        y = s * (GAP / 2 + depth / 2)
        vela_parts.append(box(f'f{i}{s}', (0, y, z), (length, depth, FH * 0.86), 'concrete'))
        # parapetto della terrazza: una lama chiara che disegna le righe orizzontali
        slab_parts.append(box(f's{i}{s}', (0, s * (GAP / 2 + depth), i * FH + FH * 0.93), (length, 0.35, FH * 0.14), 'slab'))
        # finestre accese sul fronte del piano
        n = int(length // 4.2)
        for k in range(n):
            if random.random() < 0.22:
                x = -length / 2 + 2.1 + k * 4.2
                target = win_red if random.random() < 0.55 else win_dim
                target.append(box(f'w{i}{s}{k}', (x, s * (GAP / 2 + depth + 0.06), z), (1.8, 0.1, FH * 0.42), 'red'))
    # ballatoi nel vuoto centrale
    for k in range(-4, 5):
        slab_parts.append(box(f'b{i}{k}', (k * 13.0, 0, i * FH + FH * 0.1), (2.2, GAP + 0.2, 0.35), 'slab'))
for w in win_dim: w.data.materials[0] = M['win_dim']
# torri scale alle estremità del vuoto
for x in (-62, 62):
    vela_parts.append(box(f'tower{x}', (x, 0, FLOORS * FH / 2 + 2), (6, GAP + 2, FLOORS * FH + 4), 'concrete'))
vela = join(vela_parts, 'Vela')
slabs = join(slab_parts, 'Vela_Lines')
wins = join(win_red + win_dim, 'Vela_Windows')

TOP = FLOORS * FH
# terrazza sul tetto che unisce i due corpi: il palco
deck = box('Deck', (0, 0, TOP + 0.2), (22, GAP + 2 * 3.2 + 2, 0.4), 'slab')
deck_edge = box('DeckEdge', (0, -(GAP / 2 + 3.2 + 1.05), TOP + 0.55), (22, 0.12, 0.7), 'red')

# ---- console: tavolo, due giradischi, mixer, casse. Si monta pezzo per pezzo quando arriva la camera
CY = -3.0      # la console guarda verso Napoli (-Y)
rig = []
table = box('Table', (0, CY, TOP + 0.4 + 0.48), (2.6, 0.9, 0.96), 'black'); rig.append(table)
top_plate = box('TableTop', (0, CY, TOP + 0.4 + 0.98), (2.7, 1.0, 0.05), 'steel'); rig.append(top_plate)
platters = []
for sx in (-0.82, 0.82):
    deckb = box(f'TT{sx}', (sx, CY, TOP + 1.43), (0.9, 0.68, 0.1), 'black'); rig.append(deckb)
    vinyl = cyl(f'Vinyl{sx}', (sx - 0.06, CY, TOP + 1.5), 0.3, 0.02, 'black'); rig.append(vinyl)
    label = cyl(f'Label{sx}', (sx - 0.06, CY, TOP + 1.512), 0.1, 0.01, 'red', parent=None); rig.append(label)
    mark = box(f'Mark{sx}', (sx - 0.06 + 0.2, CY, TOP + 1.515), (0.08, 0.02, 0.005), 'bone'); rig.append(mark)
    arm = box(f'Arm{sx}', (sx + 0.3, CY - 0.05, TOP + 1.53), (0.03, 0.42, 0.02), 'steel'); rig.append(arm)
    platters.append((vinyl, label, mark))
mixer = box('Mixer', (0, CY, TOP + 1.45), (0.4, 0.62, 0.12), 'black'); rig.append(mixer)
for r in range(4):
    for c in range(3):
        rig.append(cyl(f'Knob{r}{c}', (-0.11 + c * 0.11, CY - 0.2 + r * 0.11, TOP + 1.525), 0.022, 0.03, 'red' if r == 0 else 'bone', verts=12))
for sx in (-1, 1):
    spk = box(f'Speaker{sx}', (sx * 3.6, CY + 0.2, TOP + 0.4 + 1.1), (0.9, 0.8, 2.2), 'black'); rig.append(spk)
    for zz, rr in ((0.55, 0.32), (1.45, 0.18), (1.85, 0.08)):
        rig.append(cyl(f'Cone{sx}{zz}', (sx * 3.6, CY + 0.2 - 0.41, TOP + 0.4 + zz), rr, 0.04, 'steel' if rr > 0.1 else 'red', rot=(math.pi / 2, 0, 0)))
# barra luminosa davanti al tavolo
rig.append(box('LedBar', (0, CY - 0.47, TOP + 0.9), (2.5, 0.02, 0.05), 'red'))

# ---- DJ: sagoma stilizzata senza volto (segnaposto: nel sito andrà il video/foto ufficiale)
fig = bpy.data.objects.new('DJ', None); scene.collection.objects.link(fig)
fig.location = (0, CY + 0.75, TOP + 0.4)
def part(name, kind, loc, dims, mat='figure', parent=fig, rot=(0, 0, 0)):
    if kind == 'box':
        o = box(name, loc, dims, mat)
    else:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=1, location=loc)
        o = bpy.context.active_object; o.name = name; o.scale = dims
        o.data.materials.append(M[mat])
    o.rotation_euler = rot
    o.parent = parent
    return o
legs = part('Legs', 'box', (0, 0, 0.45), (0.26, 0.18, 0.9))
torso = bpy.data.objects.new('Torso', None); scene.collection.objects.link(torso); torso.parent = fig; torso.location = (0, 0, 0.9)
body = part('Body', 'sphere', (0, 0, 0.32), (0.16, 0.11, 0.34), parent=torso)
head = part('Head', 'sphere', (0, -0.02, 0.8), (0.11, 0.12, 0.13), parent=torso)
hair = part('Hair', 'box', (0, 0.07, 0.66), (0.19, 0.08, 0.34), parent=torso)
armL = part('ArmL', 'box', (-0.24, -0.22, 0.45), (0.07, 0.48, 0.07), parent=torso, rot=(math.radians(-35), 0, math.radians(12)))
armR = part('ArmR', 'box', (0.24, -0.22, 0.45), (0.07, 0.48, 0.07), parent=torso, rot=(math.radians(-35), 0, math.radians(-12)))

# ---- Napoli di fronte (-Y): isolati, linea di costa, mare, Vesuvio, sole rosso
city = []
for _ in range(900):
    x = random.uniform(-1600, 1600)
    y = random.uniform(-2400, -380)
    if y < -2000 + 0.25 * x * 0.2: continue
    h = random.choice([8, 12, 16, 20, 24, 30]) * (1.6 if random.random() < 0.06 else 1)
    w = random.uniform(10, 34)
    city.append(box('c', (x, y, h / 2), (w, random.uniform(10, 30), h), 'city'))
city_o = join(city, 'Napoli')
city_lights = []
for _ in range(260):
    x = random.uniform(-1500, 1500); y = random.uniform(-2300, -420)
    city_lights.append(box('cl', (x, y, random.uniform(3, 22)), (4, 4, 2), 'red' if random.random() < 0.6 else 'bone'))
cl = join(city_lights, 'Napoli_Luci')
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -6500, 0.3)); sea = bpy.context.active_object
sea.scale = (14000, 8000, 1); sea.name = 'Golfo'; sea.data.materials.append(M['sea'])
# riflesso del sole sul mare: una lama rossa piatta
box('Riflesso', (1300, -5200, 0.5), (120, 4200, 0.2), 'red')
# Vesuvio con il Somma (due cime)
bpy.ops.mesh.primitive_cone_add(vertices=96, radius1=1400, radius2=180, depth=620, location=(1500, -4200, 310))
v = bpy.context.active_object; v.name = 'Vesuvio'; v.data.materials.append(M['vesuvio'])
bpy.ops.mesh.primitive_cone_add(vertices=96, radius1=1200, radius2=260, depth=520, location=(800, -4300, 260))
v2 = bpy.context.active_object; v2.name = 'Somma'; v2.data.materials.append(M['vesuvio'])
# sole rosso piatto dietro il Vesuvio
bpy.ops.mesh.primitive_circle_add(vertices=128, radius=900, fill_type='NGON', location=(1300, -9000, 900), rotation=(math.pi / 2, 0, 0))
sun = bpy.context.active_object; sun.name = 'Sole'; sun.data.materials.append(M['red'])

# ---------------------------------------------------------------- animazione
def key(o, path, f, val, interp='BEZIER'):
    setattr(o, path, val) if not isinstance(val, tuple) else setattr(o, path, val)
    o.keyframe_insert(data_path=path, frame=f)

# console che si monta: ogni pezzo scende dall'alto con un leggero rimbalzo, in sequenza
ASM0 = 300
for i, o in enumerate(rig):
    f0 = ASM0 + i * 1.2
    base = o.location.copy()
    o.location = base + Vector((0, 0, 6)); o.scale = (0.001, 0.001, 0.001)
    o.keyframe_insert('location', frame=int(f0)); o.keyframe_insert('scale', frame=int(f0))
    o.location = base - Vector((0, 0, 0.08)); o.scale = (1, 1, 1)
    o.keyframe_insert('location', frame=int(f0 + 9)); o.keyframe_insert('scale', frame=int(f0 + 9))
    o.location = base
    o.keyframe_insert('location', frame=int(f0 + 13))
# la DJ appare per ultima
fig.scale = (0.001, 0.001, 0.001); fig.keyframe_insert('scale', frame=372)
fig.scale = (1, 1, 1); fig.keyframe_insert('scale', frame=384)
# piatti che girano (33 giri ≈ 0.55 giri/s)
for vinyl, label, mark in platters:
    for o in (vinyl, label):
        pass
    piv = bpy.data.objects.new('Pivot', None); scene.collection.objects.link(piv)
    piv.location = vinyl.location.copy()
    for o in (label, mark):
        o.parent = piv
        o.matrix_parent_inverse = piv.matrix_world.inverted()
    piv.rotation_euler = (0, 0, 0); piv.keyframe_insert('rotation_euler', frame=1)
    piv.rotation_euler = (0, 0, -2 * math.pi * 0.55 * SECONDS); piv.keyframe_insert('rotation_euler', frame=FRAMES)
    for fc in piv.animation_data.action.fcurves if hasattr(piv.animation_data.action, 'fcurves') else []:
        for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
# DJ a tempo (132 BPM): testa e busto che pompano, braccia sui piatti
BEAT = FPS * 60 / 132
f = 372.0
while f < FRAMES:
    torso.location = (0, 0, 0.9); torso.rotation_euler = (math.radians(-4), 0, 0)
    torso.keyframe_insert('location', frame=int(f)); torso.keyframe_insert('rotation_euler', frame=int(f))
    torso.location = (0, -0.02, 0.86); torso.rotation_euler = (math.radians(-10), 0, 0)
    torso.keyframe_insert('location', frame=int(f + BEAT * 0.45)); torso.keyframe_insert('rotation_euler', frame=int(f + BEAT * 0.45))
    f += BEAT
k = 0
for f in range(372, FRAMES, 22):
    armR.rotation_euler = (math.radians(-35 - (12 if k % 2 else 0)), 0, math.radians(-12 + (8 if k % 3 == 0 else 0)))
    armR.keyframe_insert('rotation_euler', frame=f)
    k += 1

# finestre della Vela che si accendono in onda dal basso verso l'alto (primi secondi)
wins.scale = (1, 1, 0.001); wins.location = (0, 0, 0)
wins.keyframe_insert('scale', frame=20)
wins.scale = (1, 1, 1); wins.keyframe_insert('scale', frame=70)

# ---------------------------------------------------------------- camera
cam_data = bpy.data.cameras.new('Cam'); cam_data.lens = 28; cam_data.clip_end = 30000; cam_data.clip_start = 0.1
cam = bpy.data.objects.new('Cam', cam_data); scene.collection.objects.link(cam); scene.camera = cam
tgt = bpy.data.objects.new('Target', None); scene.collection.objects.link(tgt)
tc = cam.constraints.new('TRACK_TO'); tc.target = tgt; tc.track_axis = 'TRACK_NEGATIVE_Z'; tc.up_axis = 'UP_Y'

def cam_key(f, pos, target, lens=None):
    cam.location = pos; cam.keyframe_insert('location', frame=f)
    tgt.location = target; tgt.keyframe_insert('location', frame=f)
    if lens: cam_data.lens = lens; cam_data.keyframe_insert('lens', frame=f)

# 0–9 s: giro intorno alla Vela (240°), basso e largo, che sale piano
R = 175
steps = 9
for j in range(steps + 1):
    t = j / steps
    a = math.radians(-150 + 240 * t)
    f = 1 + int(t * 215)
    cam_key(f, (R * math.cos(a), R * math.sin(a), 6 + 26 * t), (0, 0, 18 + 8 * t), 26 if j == 0 else None)
cam_data.lens = 26; cam_data.keyframe_insert('lens', frame=216)
# 9–13 s: gru che sale verso il tetto
cam_key(270, (14, 95, 62), (0, 0, TOP))
cam_key(312, (10, 34, TOP + 9), (0, -2, TOP + 1), 30)
# 13–20 s: arrivo alla console, poi sopra la spalla di lei verso Napoli
cam_key(372, (3.6, 6.0, TOP + 3.2), (0, -6, TOP + 1.4), 32)
cam_key(430, (0.9, 4.6, TOP + 2.9), (0.3, -40, TOP + 0.6), 30)
cam_key(FRAMES, (0.2, 4.2, TOP + 2.75), (0.6, -120, TOP - 5), 28)

# ---------------------------------------------------------------- render
world = bpy.data.worlds.new('W'); scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (*BLACK, 1)
r = scene.render
r.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 6 if MODE == 'preview' else 10
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 0
scene.cycles.use_adaptive_sampling = False
r.resolution_x, r.resolution_y = (960, 540) if MODE == 'preview' else (1280, 720)
r.film_transparent = False
scene.view_settings.view_transform = 'Standard'
r.image_settings.file_format = 'PNG'
if FR: scene.frame_start, scene.frame_end = FR
r.filepath = OUT.rstrip('/') + '/f_'

bpy.ops.wm.save_as_mainfile(filepath=OUT.rstrip('/') + '/vela_previs.blend')
if MODE != 'save':
    bpy.ops.render.render(animation=True)
