# MAREA: clip di 5 secondi, piano sequenza. Rendering Cycles su CPU.
# uso: python -I marea.py <uscita> <LxA> <campioni> <fotogrammi es. 0,40,80 o 0-149:3> [variante]
import bpy, sys, math, os, time
import numpy as np
from mathutils import Vector, Matrix, Euler

BASE = '/tmp/claude-0/s/628897985262/scratchpad/v9'
usc, dim, camp, quali = sys.argv[1:5]
var = sys.argv[5] if len(sys.argv) > 5 else 'A'
W, H = map(int, dim.split('x'))
FPS, N = 30, 150


def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)


# mondo1, scocca1, cuscino1, scritta1, mondo2, scocca2, cuscino2, scritta2
TAV = {
    'A': ['#ff2f0a', '#f7efe4', '#2a0710', '#ffd9c7', '#1a1cff', '#ff5a1a', '#120a3a', '#c9d2ff'],
    'B': ['#ff3208', '#1a24e0', '#08081f', '#ffe3d2', '#2a1cff', '#ff4a12', '#1a0a3a', '#dfe0ff'],
    'C': ['#ff2f7e', '#ffd21a', '#3a0518', '#ffe3ee', '#00a06a', '#ff3b7f', '#06281c', '#d8ffe9'],
}[var]
TAV = [lin(c) for c in TAV]

bpy.ops.wm.open_mainfile(filepath=BASE + '/dl/cuffie/Headphones/Headphones.blend', use_scripts=False, load_ui=False)
sc = bpy.context.scene
for o in list(bpy.data.objects):
    if o.type != 'MESH': bpy.data.objects.remove(o)
pezzi = [o for o in bpy.data.objects if o.type == 'MESH']

# ---------- materiali: il colore cambia quando passa il fronte dell'onda ----------
fronte = bpy.data.node_groups.new('Fronte', 'ShaderNodeTree')
fronte.interface.new_socket('Fac', in_out='OUTPUT', socket_type='NodeSocketFloat')
fronte.interface.new_socket('Bordo', in_out='OUTPUT', socket_type='NodeSocketFloat')
gn, gl = fronte.nodes, fronte.links
geo = gn.new('ShaderNodeNewGeometry')
dist = gn.new('ShaderNodeVectorMath'); dist.operation = 'DISTANCE'; dist.inputs[1].default_value = (0, 0, 0)
gl.new(geo.outputs['Position'], dist.inputs[0])
rag = gn.new('ShaderNodeValue'); rag.name = 'raggio'; rag.outputs[0].default_value = -1
mr = gn.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHSTEP'
sub = gn.new('ShaderNodeMath'); sub.operation = 'SUBTRACT'
gl.new(rag.outputs[0], sub.inputs[0]); gl.new(dist.outputs['Value'], sub.inputs[1])
gl.new(sub.outputs[0], mr.inputs['Value'])
mr.inputs['From Min'].default_value = -.25; mr.inputs['From Max'].default_value = .25
go = gn.new('NodeGroupOutput'); gl.new(mr.outputs[0], go.inputs['Fac'])
ab = gn.new('ShaderNodeMath'); ab.operation = 'ABSOLUTE'; gl.new(sub.outputs[0], ab.inputs[0])
mb = gn.new('ShaderNodeMapRange'); mb.interpolation_type = 'SMOOTHSTEP'; gl.new(ab.outputs[0], mb.inputs['Value'])
mb.inputs['From Min'].default_value = .55; mb.inputs['From Max'].default_value = 0
gl.new(mb.outputs[0], go.inputs['Bordo'])


def due(nt, c1, c2):
    g = nt.nodes.new('ShaderNodeGroup'); g.node_tree = fronte
    m = nt.nodes.new('ShaderNodeMix'); m.data_type = 'RGBA'
    m.inputs[6].default_value = c1; m.inputs[7].default_value = c2
    nt.links.new(g.outputs['Fac'], m.inputs[0])
    return m.outputs[2], g.outputs['Bordo']


def nuovo(nome):
    m = bpy.data.materials.new(nome); m.use_nodes = True; m.node_tree.nodes.clear(); return m


T4 = BASE + '/dl/cuffie/Headphones/Textures/Headphones White 4K/Headphones_Headphones_'
IMG = {k: bpy.data.images.load(T4 + k + '.png') for k in ('BaseColor', 'Roughness', 'Normal')}
for k in ('Roughness', 'Normal'): IMG[k].colorspace_settings.name = 'Non-Color'


def plastica(nome, c1, c2, coat, ruv):
    m = nuovo(nome); nt = m.node_tree; n, l = nt.nodes, nt.links
    p = n.new('ShaderNodeBsdfPrincipled'); o = n.new('ShaderNodeOutputMaterial'); l.new(p.outputs[0], o.inputs[0])
    col, _ = due(nt, c1, c2)
    r = n.new('ShaderNodeTexImage'); r.image = IMG['Roughness']
    nn = n.new('ShaderNodeTexImage'); nn.image = IMG['Normal']
    nm = n.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = 1
    l.new(nn.outputs[0], nm.inputs['Color']); l.new(nm.outputs[0], p.inputs['Normal'])
    mm = n.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'; mm.inputs[1].default_value = ruv
    l.new(r.outputs[0], mm.inputs[0]); l.new(mm.outputs[0], p.inputs['Roughness'])
    l.new(col, p.inputs['Base Color'])
    p.inputs['Coat Weight'].default_value = coat; p.inputs['Coat Roughness'].default_value = .12
    return m


scocca = plastica('scocca', TAV[1], TAV[5], 1, .62)
pelle = plastica('pelle', TAV[2], TAV[6], .25, .8)
metallo = nuovo('metallo'); nt = metallo.node_tree
p = nt.nodes.new('ShaderNodeBsdfPrincipled'); o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(p.outputs[0], o.inputs[0])
p.inputs['Metallic'].default_value = 1; p.inputs['Roughness'].default_value = .18; p.inputs['Base Color'].default_value = (.9, .88, .86, 1)

radice = bpy.data.objects.new('radice', None); sc.collection.objects.link(radice)
for ob in pezzi:
    me = ob.data; me.materials.clear()
    me.materials.append(scocca); me.materials.append(pelle); me.materials.append(metallo)
    # isole: il cuscino e' l'isola interna dei due padiglioni
    par = list(range(len(me.vertices)))
    def tr(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for e in me.edges:
        a, b = map(tr, e.vertices)
        if a != b: par[a] = b
    conta = {}
    for f in me.polygons: conta.setdefault(tr(f.vertices[0]), []).append(f.index)
    for k, fs in conta.items():
        i = 0
        if ob.name in ('Headphones.001', 'Headphones.002') and len(fs) == 385: i = 1
        if ob.name in ('Headphones.005', 'Headphones.006'): i = 2
        for f in fs: me.polygons[f].material_index = i
    if ob.name == 'Headphones':
        s = ob.modifiers.new('sub', 'SUBSURF'); s.levels = s.render_levels = 2; s.subdivision_type = 'CATMULL_CLARK'
    mw = ob.matrix_world.copy(); ob.parent = radice; ob.matrix_world = mw

# ---------- liquido ----------
R, NG = 34.0, 700
u = np.linspace(-1, 1, NG); g1 = np.sign(u) * (np.abs(u) ** 1.9) * R * (1) + u * 1.2
X, Y = np.meshgrid(g1, g1)
vv = np.stack([X.ravel(), Y.ravel(), np.zeros(NG * NG)], 1)
ix = np.arange(NG * NG).reshape(NG, NG)
fq = np.stack([ix[:-1, :-1], ix[:-1, 1:], ix[1:, 1:], ix[1:, :-1]], -1).reshape(-1, 4)
ml = bpy.data.meshes.new('liquido')
ml.vertices.add(len(vv)); ml.vertices.foreach_set('co', vv.astype('f').ravel())
ml.loops.add(fq.size); ml.loops.foreach_set('vertex_index', fq.astype('i').ravel())
ml.polygons.add(len(fq)); ml.polygons.foreach_set('loop_start', np.arange(0, fq.size, 4, dtype='i'))
ml.update(calc_edges=True); ml.polygons.foreach_set('use_smooth', np.ones(len(fq), bool))
liq = bpy.data.objects.new('liquido', ml); sc.collection.objects.link(liq)
mat = nuovo('liquido'); nt = mat.node_tree
p = nt.nodes.new('ShaderNodeBsdfPrincipled'); o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(p.outputs[0], o.inputs[0])
sc_ = lambda c, k: tuple(x * k for x in c[:3]) + (1,)
c, bordo = due(nt, sc_(TAV[0], .32), sc_(TAV[4], .32)); nt.links.new(c, p.inputs['Base Color'])
p.inputs['Roughness'].default_value = .045; p.inputs['IOR'].default_value = 1.6
p.inputs['Coat Weight'].default_value = 1; p.inputs['Coat Roughness'].default_value = .02
ml.materials.append(mat)

# ---------- fondale: una cupola di colore pieno, con un alone dietro al prodotto ----------
bpy.ops.mesh.primitive_uv_sphere_add(radius=60, segments=96, ring_count=48); cup = bpy.context.object
for f in cup.data.polygons: f.use_smooth = True
mat = nuovo('cupola'); nt = mat.node_tree
em = nt.nodes.new('ShaderNodeEmission'); o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(em.outputs[0], o.inputs[0])
# il fronte sulla cupola usa lo stesso raggio, moltiplicato
alba = fronte.copy(); alba.name = 'Alba'
for n in alba.nodes:
    if n.type == 'VECT_MATH': n.inputs[1].default_value = (0, 60, -2)
    if n.type == 'MAP_RANGE' and n.inputs['To Max'].default_value == 1 and n.inputs['From Min'].default_value < 0:
        n.inputs['From Min'].default_value = -7; n.inputs['From Max'].default_value = 7
c, _ = due(nt, TAV[0], TAV[4]); nt.links.new(c, em.inputs[0])
[setattr(n, 'node_tree', alba) for n in nt.nodes if n.type == 'GROUP']
ge = nt.nodes.new('ShaderNodeNewGeometry'); dd = nt.nodes.new('ShaderNodeVectorMath'); dd.operation = 'DISTANCE'
dd.inputs[1].default_value = (0, 58, 9); nt.links.new(ge.outputs['Position'], dd.inputs[0])
al = nt.nodes.new('ShaderNodeMapRange'); al.interpolation_type = 'SMOOTHERSTEP'
al.inputs['From Min'].default_value = 0; al.inputs['From Max'].default_value = 46
al.inputs['To Min'].default_value = 1.02; al.inputs['To Max'].default_value = .035
nt.links.new(dd.outputs['Value'], al.inputs[0])
fz = nt.nodes.new('ShaderNodeMath'); fz.operation = 'MULTIPLY'; fz.inputs[1].default_value = 1
nt.links.new(al.outputs[0], fz.inputs[0]); nt.links.new(fz.outputs[0], em.inputs[1])
cup.data.materials.append(mat)

# ---------- scritta: nasce dal liquido, dietro al prodotto ----------
ft = BASE + '/font/titolo.otf'
tc = bpy.data.curves.new('titolo', 'FONT'); tc.body = 'MAREA'
if os.path.exists(ft): tc.font = bpy.data.fonts.load(ft)
tc.align_x = 'CENTER'; tc.size = 3.75; tc.extrude = .06; tc.bevel_depth = .012; tc.space_character = 1.04
tit = bpy.data.objects.new('titolo', tc); sc.collection.objects.link(tit); tit.rotation_euler = (math.pi / 2, 0, 0)
mat = nuovo('titolo'); nt = mat.node_tree
em = nt.nodes.new('ShaderNodeEmission'); o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(em.outputs[0], o.inputs[0])
c, _ = due(nt, TAV[3], TAV[7]); nt.links.new(c, em.inputs[0]); em_t = em
tc.materials.append(mat)

# ---------- luci ----------
def area(nome, pos, verso, sx, sy, forza, col=(1, 1, 1)):
    l = bpy.data.lights.new(nome, 'AREA'); l.shape = 'RECTANGLE'; l.size = sx; l.size_y = sy; l.energy = forza; l.color = col
    ob = bpy.data.objects.new(nome, l); sc.collection.objects.link(ob); ob.location = pos
    ob.rotation_euler = (Vector(verso) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); ob.visible_camera = False
    return ob
C = (0, 0, 2.9)
sopra = area('sopra', (-1.5, -2.5, 11), C, 7, 3, 1)
lato = area('lato', (-9, -4, 5), C, 2.2, 7, 1)
contro = area('contro', (7, 6, 7), C, 2, 7, 1)
lama = area('lama', (0, 1, 9), C, .5, 7, 1)
filo = area('filo', (6.5, -5, 6), C, 1.1, 8, 1)
solo = bpy.data.collections.new('solo prodotto'); [solo.objects.link(o) for o in pezzi]
for ob in (lato, contro, filo): ob.light_linking.receiver_collection = solo
# gocce: due corone, una quando si accende e una al cambio colore
rng = np.random.default_rng(7); GOC = []
mb_ = bpy.data.metaballs.new('gocce'); mb_.resolution = mb_.render_resolution = .035; mb_.threshold = .35
mbo = bpy.data.objects.new('gocce', mb_); sc.collection.objects.link(mbo)
mg = nuovo('gocce'); nt = mg.node_tree
p = nt.nodes.new('ShaderNodeBsdfPrincipled'); o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(p.outputs[0], o.inputs[0])
c, _ = due(nt, TAV[0], TAV[4]); nt.links.new(c, p.inputs['Base Color']); nt.links.new(c, p.inputs['Emission Color'])
p.inputs['Emission Strength'].default_value = .22; p.inputs['Roughness'].default_value = .04; p.inputs['Coat Weight'].default_value = 1
mb_.materials.append(mg)
for t0, num, forza in ((1.0, 60, .85), (2.45, 120, 1.12)):
    for i in range(num):
        th = rng.uniform(0, 2 * math.pi); lat = -1 if i % 2 else 1
        GOC.append((t0 + rng.uniform(0, .07), lat, th, rng.uniform(.5, 3.2) * forza, rng.uniform(3.2, 9.0) * forza, .03 + .13 * rng.random() ** 2.4))

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.clip_end = 300; cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = .3

# ---------- resa ----------
sc.render.engine = 'CYCLES'; cy = sc.cycles
cy.device = 'CPU'; cy.samples = int(camp); cy.use_adaptive_sampling = True; cy.adaptive_threshold = .03
cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'
cy.max_bounces = 6; cy.diffuse_bounces = 2; cy.glossy_bounces = 4; cy.transmission_bounces = 0
cy.caustics_reflective = False; cy.caustics_refractive = False; cy.sample_clamp_indirect = 6; cy.sample_clamp_direct = 3.5
sc.render.use_persistent_data = True
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100
sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.view_settings.look = 'None'
sc.view_settings.exposure = 0; sc.view_settings.gamma = 1
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_depth = '8'
sc.render.use_motion_blur = False
if sc.world: sc.world.use_nodes = True; [setattr(n.inputs[1], 'default_value', 0) for n in sc.world.node_tree.nodes if n.type == 'BACKGROUND']


def ss(a, b, x):
    x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x)


def fuori(a, b, x):  # parte veloce, arriva piano
    x = min(1, max(0, (x - a) / (b - a))); return 1 - (1 - x) ** 4


def mezzo(a, b, x):
    x = min(1, max(0, (x - a) / (b - a))); return 4 * x ** 3 if x < .5 else 1 - (-2 * x + 2) ** 3 / 2


def mix(a, b, t): return a + (b - a) * t


Z0 = np.zeros(NG * NG)


def posa(f):
    s = f / FPS
    acc = ss(.95, 1.3, s)               # il colore si accende
    # prodotto
    ang = mix(-62, -24, fuori(0, 1.9, s)) + 6 * s + mezzo(2.3, 3.6, s) * 27 + 3 * max(0, s - 3.6)
    def tuffo(t0, giu, su):   # scende, tocca il liquido a t0, rimbalza
        if s < t0: return mix(su, giu, ss(t0 - .3, t0, s) ** 1.6)
        return su + (giu - su) * math.exp(-(s - t0) * 4.2) * math.cos((s - t0) * 7.5)
    alt = tuffo(1.0, 2.36, 2.95) if s < 1.7 else tuffo(2.45, 2.2, 2.95)
    radice.matrix_world = (Matrix.Translation((0, 0, alt)) @ Matrix.Rotation(math.radians(ang), 4, 'Z')
                           @ Matrix.Rotation(math.radians(mix(-6, 7, ss(2.3, 3.7, s))), 4, 'X')
                           @ Matrix.Rotation(math.radians(90), 4, 'X') @ Matrix.Translation((0, 0, 0)))
    bpy.context.view_layer.update()
    # onde: due sorgenti sotto i padiglioni + un colpo quando si accende + un colpo al cambio colore
    a = math.radians(ang); q = 1.3
    z = Z0.copy()
    for sg in (-1, 1):
        d = np.hypot(vv[:, 0] - sg * q * math.cos(a), vv[:, 1] - sg * q * math.sin(a))
        inv = np.exp(-d / 5.5) * (1 - np.exp(-d * 2.2))
        z += .032 * inv * np.sin(d * 5.2 - s * 13) * mix(.18, 1, acc) * np.clip((s * 9 + 2 - d) / 2, 0, 1)
    d0 = np.hypot(vv[:, 0], vv[:, 1])
    for t0, amp, vel in ((1.0, .2, 8.5), (2.45, .3, 11.0)):
        if s > t0:
            r = (s - t0) * vel
            z += amp * np.exp(-((d0 - r) / .55) ** 2) * np.cos((d0 - r) * 3.4) * math.exp(-(s - t0) * .8)
    co = vv.copy(); co[:, 2] = z
    ml.vertices.foreach_set('co', co.astype('f').ravel()); ml.update()
    while len(mb_.elements): mb_.elements.remove(mb_.elements[0])
    for t0, lat, th, vo, vz, rg in GOC:
        # ogni goccia si tira dietro una coda che si spezza col tempo
        for j, (rit, k) in enumerate(((0, 1), (.022, .72), (.045, .52), (.07, .38))):
            t = s - t0 - rit; h = vz * t - 7.5 * t * t
            if t <= 0 or h < -.12: continue
            if j and s - t0 > .16 + .5 * rg: continue
            e = mb_.elements.new(); w = 1 + .16 * math.sin(s * 31 + th * 5)
            e.co = (lat * q * math.cos(a) + math.cos(th) * (.5 + vo * t), lat * q * math.sin(a) + math.sin(th) * (.5 + vo * t), h)
            e.radius = rg * k * 1.75 * w; e.stiffness = 2
    if not len(mb_.elements):
        e = mb_.elements.new(); e.co = (0, 0, -30); e.radius = .1
    # fronte di colore
    rr = -1 if s < 2.45 else (s - 2.45) * 11.0 * (1 + max(0, s - 2.9) * 5)
    alba.nodes['raggio'].outputs[0].default_value = -9 if s < 2.95 else -4 + 125 * ss(2.9, 4.15, s)
    fronte.nodes['raggio'].outputs[0].default_value = rr
    # scritta
    su = fuori(1.05, 2.1, s)
    tit.location = (0, 3.6, mix(-3.4, .9, su)); em_t.inputs[1].default_value = 1.12 * acc
    # luci
    fz.inputs[1].default_value = acc * (1 + .8 * math.exp(-max(0, s - 1.15) * 6) * (s > .95))
    sopra.data.energy = 1100 * acc; lato.data.energy = 900 * acc; contro.data.energy = 1300 * acc; filo.data.energy = 900 * acc
    b = ss(0, .25, s) * (1 - .75 * acc)
    lama.data.energy = 760 * b
    x = mix(-7, 6, mezzo(0, 1.15, s)); lama.location = (x, 1.6, 7.2)
    lama.rotation_euler = (Vector(C) - lama.location).to_track_quat('-Z', 'Y').to_euler()
    # camera: parte vicina, si apre, poi scivola in basso e stringe
    k1 = mezzo(.15, 1.4, s); k2 = mezzo(2.3, 3.8, s)
    az = mix(16, -4, k1) + 3.2 * max(0, s - 1.6) - 6 * k2
    di = mix(9.5, 16.5, k1) - 1.7 * k2 - .1 * s - .4 * ss(3.2, 5.4, s)
    al_ = mix(4.6, 3.0, k1) + 2.4 * k2
    mira = Vector((-.08 * k2, 0, mix(3.9, 2.75, k1) - .1 * k2))
    pos = Vector((di * math.sin(math.radians(az)), -di * math.cos(math.radians(az)), al_))
    cam.location = pos; cam.rotation_euler = (mira - pos).to_track_quat('-Z', 'Y').to_euler()
    cam.data.lens = 50; cam.data.dof.focus_distance = max(2, (Vector((0, 0, 2.6)) - pos).length - 1.2)


lista = []
for pz in quali.split(','):
    if '-' in pz:
        r, _, st = pz.partition(':'); a, b = map(int, r.split('-')); lista += list(range(a, b + 1, int(st or 1)))
    else: lista.append(int(pz))
os.makedirs(usc, exist_ok=True)
for f in lista:
    out = f'{usc}/{f:04d}.png'
    if os.path.exists(out): continue
    t = time.time(); posa(f); sc.render.filepath = out; bpy.ops.render.render(write_still=True)
    print('FATTO', f, round(time.time() - t, 1), flush=True)
