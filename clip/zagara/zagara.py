# ZAGARA: flacone di vetro spesso davanti a lettere giganti. 5 secondi, piano sequenza.
# uso: python -I zagara.py <uscita> <LxA> <campioni> <fotogrammi>
import bpy, sys, math, os, time, glob
import numpy as np
from mathutils import Vector, Matrix, Euler
B = '/tmp/claude-0/s/628897985262/scratchpad/v11'
usc, dim, camp, quali = sys.argv[1:5]; W, H = map(int, dim.split('x')); FPS = 30
TC = 2.55      # istante del cambio
def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)
#      fondo chiaro, fondo scuro, liquido, lettere, tappo
P0 = [lin(x) for x in ('#ff7a00', '#ff4a00', '#ff1470', '#fff0d8', '#fff0d8')]
P1 = [lin(x) for x in ('#007a55', '#00442f', '#ffa400', '#ffb4dc', '#ffb4dc')]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene

def gruppo(nome, largo):
    g = bpy.data.node_groups.new(nome, 'ShaderNodeTree'); n, l = g.nodes, g.links; g.interface.new_socket('F', in_out='OUTPUT', socket_type='NodeSocketFloat')
    out = n.new('NodeGroupOutput'); d = n.new('ShaderNodeVectorMath'); d.operation = 'DISTANCE'; l.new(n.new('ShaderNodeNewGeometry').outputs['Position'], d.inputs[0]); d.inputs[1].default_value = (0, 4, 0)
    r = n.new('ShaderNodeValue'); r.name = 'r'; s = n.new('ShaderNodeMath'); s.operation = 'SUBTRACT'; l.new(r.outputs[0], s.inputs[0]); l.new(d.outputs['Value'], s.inputs[1])
    m = n.new('ShaderNodeMapRange'); m.interpolation_type = 'SMOOTHSTEP'; m.inputs['From Min'].default_value = -largo; m.inputs['From Max'].default_value = largo; l.new(s.outputs[0], m.inputs['Value']); l.new(m.outputs[0], out.inputs[0]); return g
FC = gruppo('lettere', .5); FS = gruppo('cielo', 1.6); VAL = []
for q in FS.nodes:
    if q.type == 'VECT_MATH': q.inputs[1].default_value = (0, 26, 0)
def due(nt, i, g=None):
    m = nt.nodes.new('ShaderNodeMix'); m.data_type = 'RGBA'; m.inputs[6].default_value = P0[i]; m.inputs[7].default_value = P1[i]
    if g: q = nt.nodes.new('ShaderNodeGroup'); q.node_tree = g; nt.links.new(q.outputs[0], m.inputs[0])
    else: v = nt.nodes.new('ShaderNodeValue'); VAL.append(v); nt.links.new(v.outputs[0], m.inputs[0])
    return m.outputs[2]
def mat(nome, tipo='ShaderNodeBsdfPrincipled'):
    m = bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); s = nt.nodes.new(tipo); o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(s.outputs[0], o.inputs[0]); return m, nt, s, o
def ogg(nome, v, f, m, liscio=True):
    me = bpy.data.meshes.new(nome); me.from_pydata([tuple(x) for x in v], [], f); me.materials.append(m)
    if liscio: me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    o = bpy.data.objects.new(nome, me); sc.collection.objects.link(o); return o

def prisma(a, b, r, z0, z1, fb, ft, n=14, k=10, gonfia=0):
    """prisma a pianta rettangolare arrotondata con spigoli raccordati sopra e sotto"""
    liv = [(z0 + fb * (1 - math.sin(t)), fb * (1 - math.cos(t))) for t in np.linspace(0, math.pi / 2, k)]
    liv = [(z0 + fb * (1 - math.cos(t)), fb * (1 - math.sin(t))) for t in np.linspace(0, math.pi / 2, k)]
    liv += [(z, 0) for z in np.linspace(z0 + fb, z1 - ft, 24)[1:-1]]
    liv += [(z1 - ft * (1 - math.sin(t)), ft * (1 - math.cos(t))) for t in np.linspace(0, math.pi / 2, k)]
    v = []; per = 4 * n
    for z, ins in liv:
        for q, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
            for i in range(n):
                t = q * math.pi / 2 + i / (n - 1) * math.pi / 2; rr = max(r - ins, .001); x = sx * (a - r) + rr * math.cos(t); y = sy * (b - r) + rr * math.sin(t)
                u = (z - z0) / (z1 - z0); y *= 1 + gonfia * math.sin(math.pi * u) * (1 - (x / a) ** 2); v.append((x, y, z))
    f = [(j * per + i, j * per + (i + 1) % per, (j + 1) * per + (i + 1) % per, (j + 1) * per + i) for j in range(len(liv) - 1) for i in range(per)]
    f.append(tuple(reversed(range(per)))); f.append(tuple((len(liv) - 1) * per + i for i in range(per))); return v, f

rad = bpy.data.objects.new('radice', None); sc.collection.objects.link(rad); PZ = []
mv, nt, g, _ = mat('vetro', 'ShaderNodeBsdfGlass'); g.inputs['IOR'].default_value = 1.5; g.inputs['Roughness'].default_value = 0; g.inputs['Color'].default_value = (1, 1, 1, 1)
ve, fe = prisma(1.2, .66, .36, -1.75, 1.45, .17, .24, gonfia=.10); vi, fi = prisma(.98, .44, .24, -1.32, 1.24, .16, .2)
n0 = len(ve); fl = prisma  # la cavita' ha le facce rivolte verso l'interno
PZ.append(ogg('vetro', ve + vi, fe + [tuple(reversed([i + n0 for i in q])) for q in fi], mv))
ml, nt, s, o = mat('liquido', 'ShaderNodeBsdfRefraction'); s.inputs['IOR'].default_value = 1.36; s.inputs['Roughness'].default_value = 0; s.inputs['Color'].default_value = (1, 1, 1, 1)
va = nt.nodes.new('ShaderNodeVolumeAbsorption'); nt.links.new(due(nt, 2), va.inputs['Color']); va.inputs['Density'].default_value = 1.5; ev = nt.nodes.new('ShaderNodeEmission'); nt.links.new(due(nt, 2), ev.inputs[0]); EV = ev; ad = nt.nodes.new('ShaderNodeAddShader'); nt.links.new(va.outputs[0], ad.inputs[0]); nt.links.new(ev.outputs[0], ad.inputs[1]); nt.links.new(ad.outputs[0], o.inputs['Volume'])
vl, fl_ = prisma(.986, .446, .246, -1.326, .82, .16, .02); LIQ = ogg('liquido', vl, fl_, ml); PZ.append(LIQ); VL = np.array(vl)
for o_ in PZ: w = o_.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = False
mo, nt, s, _ = mat('metallo'); s.inputs['Metallic'].default_value = 1; s.inputs['Roughness'].default_value = .12; s.inputs['Base Color'].default_value = (1, .86, .72, 1)
mt, nt, s, _ = mat('tappo'); nt.links.new(due(nt, 4), s.inputs['Base Color']); s.inputs['Roughness'].default_value = .16; s.inputs['Coat Weight'].default_value = 1; s.inputs['Coat Roughness'].default_value = .02
def cil(r, z0, z1, m, b=.03):
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=r, depth=z1 - z0, location=(0, 0, (z0 + z1) / 2)); o = bpy.context.object; o.data.materials.append(m); [setattr(p, 'use_smooth', True) for p in o.data.polygons]
    q = o.modifiers.new('b', 'BEVEL'); q.width = b; q.segments = 4; q.limit_method = 'ANGLE'; o.modifiers.new('w', 'WEIGHTED_NORMAL'); PZ.append(o); return o
cil(.40, 1.44, 1.72, mo); cil(.33, 1.72, 1.8, mo, .01); cil(.13, .95, 1.44, mo, .02)
mw, nt, s, _ = mat('cannuccia'); s.inputs['Base Color'].default_value = (.9, .9, .9, 1); s.inputs['Roughness'].default_value = .3; cil(.034, -1.22, 1.0, mw, .005)
bpy.ops.mesh.primitive_uv_sphere_add(radius=.66, segments=128, ring_count=64, location=(0, 0, 2.38)); o = bpy.context.object; o.data.materials.append(mt); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; PZ.append(o)
for o in PZ: o.parent = rad

# ---------- fiori d'arancio e petali ----------
mp, nt, s, o = mat('petalo'); s.inputs['Base Color'].default_value = (1, .97, .92, 1); s.inputs['Roughness'].default_value = .45; s.inputs['Subsurface Weight'].default_value = .0
tr = nt.nodes.new('ShaderNodeBsdfTranslucent'); tr.inputs[0].default_value = (1, .95, .88, 1); mx = nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .35; nt.links.new(s.outputs[0], mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], o.inputs[0])
my, nt, s, _ = mat('stame'); s.inputs['Base Color'].default_value = lin('#ffb300'); s.inputs['Roughness'].default_value = .5
def petalo(curva, giro=0, nu=9, nv=14):
    v = []
    for j in range(nv):
        t = j / (nv - 1); lar = .155 * math.sin(math.pi * min(1, .1 + .9 * t) ** .85) ** .8 + .012
        for i in range(nu):
            u = i / (nu - 1) * 2 - 1; x = .06 + .62 * t; z = curva * math.sin(t * 1.9) * .34 - .16 * curva * t ** 3 + .11 * u * u * (1 - t * .4); y = u * lar
            v.append((x * math.cos(giro) - y * math.sin(giro), x * math.sin(giro) + y * math.cos(giro), z))
    return v, [(j * nu + i, j * nu + i + 1, (j + 1) * nu + i + 1, (j + 1) * nu + i) for j in range(nv - 1) for i in range(nu - 1)]
def maglia(nome, parti):
    v, f, mi = [], [], []
    for (a, b), k in parti: n = len(v); v += a; f += [tuple(i + n for i in q) for q in b]; mi += [k] * len(b)
    me = bpy.data.meshes.new(nome); me.from_pydata(v, [], f); me.materials.append(mp); me.materials.append(my); me.polygons.foreach_set('material_index', mi); me.polygons.foreach_set('use_smooth', np.ones(len(f), bool)); return me
def stame(g, inc):
    v = []; d = Vector((math.cos(g) * inc, math.sin(g) * inc, 1)).normalized(); lat = d.orthogonal().normalized(); l2 = d.cross(lat); L = [(0, .012), (.25, .011), (.27, .03), (.31, .034), (.34, .012)]
    for h, r in L: v += [tuple(d * h + (lat * math.cos(a) + l2 * math.sin(a)) * r) for a in np.linspace(0, 2 * math.pi, 8, endpoint=False)]
    return v, [(j * 8 + i, j * 8 + (i + 1) % 8, (j + 1) * 8 + (i + 1) % 8, (j + 1) * 8 + i) for j in range(len(L) - 1) for i in range(8)]
FI = maglia('fiore', [(petalo(.75, i * math.tau / 5), 0) for i in range(5)] + [(stame(i * math.tau / 9, .42), 1) for i in range(9)] + [(stame(1, 0), 1)])
PE = maglia('petalo', [(petalo(1), 0)])
rng = np.random.default_rng(11); VOLO = []
for i in range(54):
    fi = i % 3 == 0; o = bpy.data.objects.new(f'v{i}', FI if fi else PE); sc.collection.objects.link(o); s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = 1; sd = o.modifiers.new('g', 'SOLIDIFY'); sd.thickness = .012
    th = rng.uniform(0, math.tau); ra = rng.uniform(2.1, 5.6); VOLO.append((o, th, ra, rng.uniform(-2.6, 1.9), rng.uniform(-3, 3, 3), rng.uniform(-1.6, 1.6, 3), rng.uniform(.62, 1.05) * (1 if fi else .8), rng.uniform(0, 9)))

# ---------- lettere e fondo ----------
font = bpy.data.fonts.load(glob.glob(B + '/font/titolo.*')[0]); mt_, nt, s, _ = mat('lettere', 'ShaderNodeEmission'); nt.links.new(due(nt, 3, FC), s.inputs[0]); s.inputs[1].default_value = 1.12; LET = []; x = 0
co = bpy.data.curves.new('t', 'FONT'); co.body = 'Zagara'; co.font = font; co.size = 6; co.align_x = 'CENTER'; co.materials.append(mt_); co.resolution_u = 24; co.extrude = .02; co.space_character = .98
TIT = bpy.data.objects.new('titolo', co); sc.collection.objects.link(TIT); TIT.rotation_euler = (math.pi / 2, 0, 0); bpy.context.view_layer.update(); KT = 10.9 / TIT.dimensions.x; TIT.scale = (KT,) * 3; print('KT', KT, TIT.dimensions[:])
bpy.ops.mesh.primitive_uv_sphere_add(radius=26, segments=96, ring_count=48); o = bpy.context.object; m, nt, s, _ = mat('cielo', 'ShaderNodeEmission'); o.data.materials.append(m); o.visible_diffuse = False
mm = nt.nodes.new('ShaderNodeMix'); mm.data_type = 'RGBA'; nt.links.new(due(nt, 0, FS), mm.inputs[6]); nt.links.new(due(nt, 1, FS), mm.inputs[7])
d = nt.nodes.new('ShaderNodeVectorMath'); d.operation = 'DISTANCE'; nt.links.new(nt.nodes.new('ShaderNodeNewGeometry').outputs['Position'], d.inputs[0]); d.inputs[1].default_value = (0, 25, 2); r = nt.nodes.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHERSTEP'; r.inputs['From Min'].default_value = 1; r.inputs['From Max'].default_value = 17
nt.links.new(d.outputs['Value'], r.inputs['Value']); nt.links.new(r.outputs[0], mm.inputs[0]); nt.links.new(mm.outputs[2], s.inputs[0])
def area(pos, verso, sx, sy, forza):
    li = bpy.data.lights.new('l', 'AREA'); li.shape = 'RECTANGLE'; li.size = sx; li.size_y = sy; li.energy = forza; o = bpy.data.objects.new('l', li); sc.collection.objects.link(o); o.location = pos; o.rotation_euler = (Vector(verso) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; o.visible_transmission = False
area((-6, -4, 3), (0, 0, 0), 1.2, 7, 420); area((6, -2, 4), (0, 0, 0), 1.6, 6, 420); area((0, -3, 8), (0, 0, 0), 5, 2, 380); area((0, -9, 1), (0, 0, 0), 5, 5, 130)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 60; cam.data.clip_start = .05; cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = .55
sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = int(camp); cy.use_adaptive_sampling = True; cy.adaptive_threshold = .03; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'
cy.max_bounces = 14; cy.diffuse_bounces = 2; cy.glossy_bounces = 5; cy.transmission_bounces = 14; cy.transparent_max_bounces = 8; cy.volume_bounces = 0; cy.caustics_reflective = False; cy.caustics_refractive = True; cy.sample_clamp_indirect = 5
sc.render.use_persistent_data = True; sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100
sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.view_settings.look = 'None'; sc.render.image_settings.file_format = 'PNG'

def c01(a, b, x): return min(1, max(0, (x - a) / (b - a)))
def ss(a, b, x): x = c01(a, b, x); return x * x * (3 - 2 * x)
def fuori(a, b, x): return 1 - (1 - c01(a, b, x)) ** 4
def mezzo(a, b, x): x = c01(a, b, x); return 4 * x ** 3 if x < .5 else 1 - (-2 * x + 2) ** 3 / 2
def mix(a, b, t): return a + (b - a) * t
ORIG = LIQ.data.vertices
def posa(f):
    s = f / FPS; gi = mezzo(TC - .32, TC + .75, s); vel = math.exp(-((s - TC - .1) / .3) ** 2)
    yaw = mix(-64, -16, fuori(0, 1.9, s)) + 7 * s + 360 * gi; bx = mix(-2.6, 2.75, mezzo(.9, 2.35, s)) * 1 if s < TC else 2.75 - 2.95 * mezzo(TC, TC + 1.2, s)
    bx *= ss(.5, 1.2, s); su = .1 * math.sin(s * 1.9) + .35 * vel
    rad.location = (bx, 0, su); rad.rotation_euler = (math.radians(mix(-8, 5, ss(0, 2, s)) + 4 * math.sin(s)), math.radians(9 * math.sin(s * 1.25 + .6) + 8 * vel), math.radians(yaw)); bpy.context.view_layer.update()
    # il pelo del liquido resta orizzontale e oscilla
    up = rad.matrix_world.to_3x3().inverted() @ Vector((0, 0, 1)); v = VL.copy(); top = v[:, 2] > .3; k = np.clip((v[:, 2] - .3) / .5, 0, 1)
    v[:, 2] += k * (-(up.x * v[:, 0] + up.y * v[:, 1]) / up.z + .05 * math.sin(s * 9) * v[:, 0] * (1 + 3 * vel)); LIQ.data.vertices.foreach_set('co', v.astype('f').ravel()); LIQ.data.update()
    for q in VAL: q.outputs[0].default_value = ss(TC - .02, TC + .22, s)
    FC.nodes['r'].outputs[0].default_value = -2 if s < TC else -1 + 40 * ss(TC - .02, TC + 1.05, s) ** 1.5
    FS.nodes['r'].outputs[0].default_value = -3 if s < TC else -2 + 50 * ss(TC, TC + 1.25, s) ** 1.7
    EV.inputs[1].default_value = mix(.42, .95, ss(TC, TC + .5, s)); TIT.location = (.1 - .5 * mezzo(2.4, 4.6, s), 3.2, -1.0)
    for o, th, ra, z, r0, w, sc_, fa in VOLO:
        sp = fuori(TC, TC + 1.6, s); a = th + .16 * s + .5 * sp; rr = ra * (.86 + .1 * s) + 1.0 * sp
        o.location = (rr * math.cos(a) * 1.25, rr * math.sin(a) * .8, z * 1.15 + .32 * math.sin(s * .9 + fa) + .2 * s * math.sin(fa * 3)); o.rotation_euler = Euler([r0[i] + w[i] * (s + 1.5 * sp) for i in range(3)]); o.scale = (sc_,) * 3
    k = mezzo(.15, 1.55, s); di = mix(3.1, 17.4, k) - .9 * ss(2.9, 5, s); az = mix(24, -5, k) + 9 * mezzo(2.4, 4.6, s); el = mix(.1, .75, k)
    mira = Vector((bx * mix(1, .06, k), 0, mix(-.35, .62, k))); pos = mira + Vector((di * math.sin(math.radians(az)), -di * math.cos(math.radians(az)), el)); cam.location = pos; cam.rotation_euler = (mira - pos).to_track_quat('-Z', 'Y').to_euler(); cam.data.dof.focus_distance = (Vector((bx, 0, 0)) - pos).length - .6 * k; cam.data.dof.aperture_fstop = mix(3, .6, k)
lista = []
for z in quali.split(','):
    if '-' in z: r, _, st = z.partition(':'); a, b = map(int, r.split('-')); lista += range(a, b + 1, int(st or 1))
    else: lista.append(int(z))
# i fiori che attraverserebbero i testi piccoli non entrano in scena
from bpy_extras.object_utils import world_to_camera_view as wcv
via = set()
for f in range(38, 150, 3):
    posa(f); bpy.context.view_layer.update()
    for v in VOLO:
        q = wcv(sc, cam, v[0].location); m_ = .85 / max(q.z, .1) * v[6]
        if q.z > 0 and ((q.y < .185 + m_ and (q.x < .20 + m_ * .6 or q.x > .78 - m_ * .6)) or (q.y > .955 - m_ and (q.x < .24 or q.x > .8))): via.add(v[0].name)
for v in VOLO: v[0].hide_render = v[0].name in via
print('FATTO tolti', len(via), 'su', len(VOLO), flush=True)
os.makedirs(usc, exist_ok=True)
for f in lista:
    out = f'{usc}/{f:04d}.png'
    if os.path.exists(out): continue
    t = time.time(); posa(f); sc.render.filepath = out; bpy.ops.render.render(write_still=True); print('FATTO', f, round(time.time() - t, 1), flush=True)
