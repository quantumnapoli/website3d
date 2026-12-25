# SCATTO: sneaker che salta su un pavimento di pistoncini. Tre passi, tre mondi di colore. 5 secondi, piano sequenza.
# uso: python -I scatto.py <uscita> <LxA> <campioni> <fotogrammi es. 0,40 o 0-149:3>
import bpy, sys, math, os, time, glob
import numpy as np
from mathutils import Vector, Matrix

B = '/tmp/claude-0/s/628897985262/scratchpad'
usc, dim, camp, quali = sys.argv[1:5]
W, H = map(int, dim.split('x')); FPS = 30
T1, T2, T3 = .5, 1.7, 2.9          # i tre atterraggi
PASSI = (T1, T2, T3)


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)


#            mondo      tela       suola      lacci      scritta
P0 = [lin(x) for x in ('#c4fb00', '#5a18ff', '#fff6ea', '#c4fb00', '#1e0566')]
P1 = [lin(x) for x in ('#ff4f9e', '#ff3a08', '#ffe9f2', '#ffd400', '#fff0e2')]
P2 = [lin(x) for x in ('#3f14ff', '#c4fb00', '#f3efff', '#ff4f9e', '#ff5aa8')]

bpy.ops.wm.open_mainfile(filepath=B + '/v7/tintaunita/x/[BLEND] prop_casual_shoes_type_01_white_stemcell/prop_casual_shoes_type_01_white_stemcell.blend', use_scripts=False, load_ui=False)
sc = bpy.context.scene
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o.name.startswith('right'): continue
    if o.type != 'MESH' or o.name.startswith('left'): pass
scarpa = [o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith('right')]
bpy.context.view_layer.update()
geo_s = {}
for o in scarpa:
    n = len(o.data.vertices); a = np.empty(n * 3, 'f'); o.data.vertices.foreach_get('co', a)
    m = np.array(o.matrix_world); geo_s[o.name] = a.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3]
for o in list(bpy.data.objects):
    if o not in scarpa: bpy.data.objects.remove(o)
tutti = np.concatenate(list(geo_s.values())); mn, mx = tutti.min(0), tutti.max(0)
lac = geo_s[[k for k in geo_s if 'laces' in k][0]].mean(0)
SC = 5.6 / (mx[1] - mn[1])
cx, cy_ = (mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2
alto = tutti[tutti[:, 2] > mx[2] - (mx[2] - mn[2]) * .12].mean(0)      # il collo sta verso il tallone
verso = -1 if alto[1] > cy_ else 1
print('PUNTA verso', verso, 'alto', alto, 'lacci', lac, 'dim', mx - mn)
for k in geo_s:      # punta su +X, suola a z=0
    v = geo_s[k]; x = (v[:, 1] - cy_) * verso; y = -(v[:, 0] - cx) * verso
    geo_s[k] = np.stack([x, y, v[:, 2] - mn[2]], 1) * SC

# ---------- fronte di colore: due anelli che si allargano dal punto di atterraggio ----------
def gruppo(nome, largo):
    g = bpy.data.node_groups.new(nome, 'ShaderNodeTree'); n, l = g.nodes, g.links
    g.interface.new_socket('Pos', in_out='INPUT', socket_type='NodeSocketVector')
    out = n.new('NodeGroupOutput'); inp = n.new('NodeGroupInput')
    d = n.new('ShaderNodeVectorMath'); d.operation = 'DISTANCE'; l.new(inp.outputs[0], d.inputs[0])
    for i in (1, 2):
        g.interface.new_socket(f'F{i}', in_out='OUTPUT', socket_type='NodeSocketFloat')
        r = n.new('ShaderNodeValue'); r.name = f'r{i}'; r.outputs[0].default_value = -9
        s = n.new('ShaderNodeMath'); s.operation = 'SUBTRACT'; l.new(r.outputs[0], s.inputs[0]); l.new(d.outputs['Value'], s.inputs[1])
        m = n.new('ShaderNodeMapRange'); m.interpolation_type = 'SMOOTHSTEP'; m.inputs['From Min'].default_value = -largo; m.inputs['From Max'].default_value = largo
        l.new(s.outputs[0], m.inputs['Value']); l.new(m.outputs[0], out.inputs[f'F{i}'])
    return g


FR = gruppo('Fronte', .12); FS = gruppo('FronteScarpa', .35); FC = gruppo('FronteCielo', 2.5); FL = gruppo('FronteLettere', .12)


def tre(nt, i, g, sorg='Position'):
    n, l = nt.nodes, nt.links
    if sorg == 'Position': p = n.new('ShaderNodeNewGeometry').outputs['Position']
    else: p = n.new('ShaderNodeObjectInfo').outputs['Location']
    gg = n.new('ShaderNodeGroup'); gg.node_tree = g; l.new(p, gg.inputs[0]); u = None
    for j, pal in ((1, P1), (2, P2)):
        m = n.new('ShaderNodeMix'); m.data_type = 'RGBA'; l.new(gg.outputs[f'F{j}'], m.inputs[0])
        if u: l.new(u, m.inputs[6])
        else: m.inputs[6].default_value = P0[i]
        m.inputs[7].default_value = pal[i]; u = m.outputs[2]
    return u


def mat(nome):
    m = bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    p = nt.nodes.new('ShaderNodeBsdfPrincipled'); o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(p.outputs[0], o.inputs[0])
    return m, nt, p, o


IMG = {k: bpy.data.images.load(f'{B}/v10/tex/{k}.png') for k in ('bcolor', 'norm', 'rough')}
for k in ('norm', 'rough'): IMG[k].colorspace_settings.name = 'Non-Color'


def parte(nome, i, rk=1, coat=0, forza=1, sheen=0):
    m, nt, p, _ = mat(nome); n, l = nt.nodes, nt.links
    b = n.new('ShaderNodeTexImage'); b.image = IMG['bcolor']; r = n.new('ShaderNodeTexImage'); r.image = IMG['rough']; q = n.new('ShaderNodeTexImage'); q.image = IMG['norm']
    nm = n.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = forza; l.new(q.outputs[0], nm.inputs['Color']); l.new(nm.outputs[0], p.inputs['Normal'])
    g = n.new('ShaderNodeRGBToBW'); l.new(b.outputs[0], g.inputs[0])
    mr = n.new('ShaderNodeMapRange'); l.new(g.outputs[0], mr.inputs['Value']); mr.inputs['From Min'].default_value = .35; mr.inputs['From Max'].default_value = .75
    mr.inputs['To Min'].default_value = .62; mr.inputs['To Max'].default_value = 1
    x = n.new('ShaderNodeVectorMath'); x.operation = 'SCALE'; l.new(tre(nt, i, FS), x.inputs[0]); l.new(mr.outputs[0], x.inputs['Scale']); l.new(x.outputs[0], p.inputs['Base Color'])
    mm = n.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'; mm.inputs[1].default_value = rk; l.new(r.outputs[0], mm.inputs[0]); l.new(mm.outputs[0], p.inputs['Roughness'])
    p.inputs['Coat Weight'].default_value = coat; p.inputs['Coat Roughness'].default_value = .2; p.inputs['Sheen Weight'].default_value = sheen
    return m


tela = parte('tela', 1, .95, 0, 1.4, .15); suola = parte('suola', 2, .75, .25); lacci = parte('lacci', 3, 1, 0, 1.3)
cuci = parte('cuciture', 3, 1)
occh, nt, p, _ = mat('occhielli'); p.inputs['Metallic'].default_value = 1; p.inputs['Roughness'].default_value = .2; p.inputs['Base Color'].default_value = (.95, .93, .9, 1)
for o in scarpa:
    k = o.name; o.parent = None; o.matrix_world = Matrix()
    o.data.materials.clear()
    o.data.materials.append(suola if 'outsole' in k or 'foxing' in k else lacci if 'laces' in k or 'insole' in k else cuci if 'stitch' in k else occh if 'eyelets' in k else tela)
    if 'stitch' not in k and 'eyelets' not in k:
        s = o.modifiers.new('sub', 'SUBSURF'); s.levels = s.render_levels = 1
    o.data.polygons.foreach_set('use_smooth', np.ones(len(o.data.polygons), bool))
    if o.data.has_custom_normals:
        bpy.context.view_layer.objects.active = o
        with bpy.context.temp_override(object=o, active_object=o): bpy.ops.mesh.customdata_custom_splitnormals_clear()

# ---------- pavimento di pistoncini esagonali ----------
PS = .40
xs = np.arange(-15, 15, PS); ys = np.arange(-7.5, 17, PS * .866)
XY = np.array([(x + (PS / 2 if j % 2 else 0), y) for j, y in enumerate(ys) for x in xs])
rng = np.random.default_rng(3); CASO = rng.random(len(XY))
bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=PS / math.sqrt(3) * .965, depth=5, location=(0, 0, -60)); pin = bpy.context.object; pin.name = 'pin'
for v in pin.data.vertices: v.co.z -= 2.5
bv = pin.modifiers.new('b', 'BEVEL'); bv.width = .035; bv.segments = 3; bv.limit_method = 'ANGLE'
for f in pin.data.polygons: f.use_smooth = True
wn = pin.modifiers.new('w', 'WEIGHTED_NORMAL')
mp, nt, p, out = mat('pin'); n, l = nt.nodes, nt.links
c = tre(nt, 0, FR, 'Location'); l.new(c, p.inputs['Base Color']); p.inputs['Roughness'].default_value = .38; p.inputs['Coat Weight'].default_value = .5; p.inputs['Coat Roughness'].default_value = .15
# lontano il pavimento si scioglie nel colore pieno del fondo
em = n.new('ShaderNodeEmission'); l.new(tre(nt, 0, FC), em.inputs[0]); em.inputs[1].default_value = 1
gp = n.new('ShaderNodeObjectInfo'); sx = n.new('ShaderNodeSeparateXYZ'); l.new(gp.outputs['Location'], sx.inputs[0])
mr = n.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHSTEP'; l.new(sx.outputs['Y'], mr.inputs['Value']); mr.inputs['From Min'].default_value = 5; mr.inputs['From Max'].default_value = 14
mx_ = n.new('ShaderNodeMixShader'); l.new(mr.outputs[0], mx_.inputs[0]); l.new(p.outputs[0], mx_.inputs[1]); l.new(em.outputs[0], mx_.inputs[2]); l.new(mx_.outputs[0], out.inputs[0])
pin.data.materials.append(mp)
mpt = bpy.data.meshes.new('punti'); mpt.from_pydata([(x, y, 0) for x, y in XY], [], []); pt = bpy.data.objects.new('pavimento', mpt); sc.collection.objects.link(pt)
gn = bpy.data.node_groups.new('inst', 'GeometryNodeTree'); gn.interface.new_socket('G', in_out='INPUT', socket_type='NodeSocketGeometry'); gn.interface.new_socket('G', in_out='OUTPUT', socket_type='NodeSocketGeometry')
a, b = gn.nodes.new('NodeGroupInput'), gn.nodes.new('NodeGroupOutput'); i = gn.nodes.new('GeometryNodeInstanceOnPoints'); oi = gn.nodes.new('GeometryNodeObjectInfo'); oi.inputs['Object'].default_value = pin; oi.inputs['As Instance'].default_value = True
gn.links.new(a.outputs[0], i.inputs['Points']); gn.links.new(oi.outputs['Geometry'], i.inputs['Instance']); gn.links.new(i.outputs[0], b.inputs[0])
pt.modifiers.new('i', 'NODES').node_group = gn

# ---------- fondo ----------
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 17, 0), rotation=(math.pi / 2, 0, 0)); fo = bpy.context.object; fo.scale = (90, 60, 1)
m = bpy.data.materials.new('fondo'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); em = nt.nodes.new('ShaderNodeEmission'); o = nt.nodes.new('ShaderNodeOutputMaterial')
nt.links.new(tre(nt, 0, FC), em.inputs[0]); nt.links.new(em.outputs[0], o.inputs[0]); fo.data.materials.append(m)

# ---------- scritta: lettere solide, una per una ----------
fp = (glob.glob(B + '/v10/font/titolo.*') + [B + '/v9/font/titolo.otf'])[0]; font = bpy.data.fonts.load(fp)
ml, nt, p, _ = mat('lettere'); nt.links.new(tre(nt, 4, FL), p.inputs['Base Color']); p.inputs['Roughness'].default_value = .42; p.inputs['Coat Weight'].default_value = .4
nt.links.new(p.inputs['Base Color'].links[0].from_socket, p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = .38
LET = []; x = 0; TS = 4.7; YL = 4.3
for ch in 'SCATTO':
    c = bpy.data.curves.new(ch, 'FONT'); c.body = ch; c.font = font; c.size = TS; c.extrude = .32; c.bevel_depth = .035; c.bevel_resolution = 3; c.shear = .2; c.resolution_u = 16
    o = bpy.data.objects.new('L' + ch, c); sc.collection.objects.link(o); c.materials.append(ml); bpy.context.view_layer.update()
    xs_ = [q[0] for q in o.bound_box]; LET.append([o, x - min(xs_), 0]); LET[-1][2] = x + (max(xs_) - min(xs_)) / 2; x += (max(xs_) - min(xs_)) - .12
tot = x; KL = 12.6 / tot
for q in LET: q[1] = (q[1] - tot / 2) * KL; q[2] = (q[2] - tot / 2) * KL; q[0].scale = (KL, KL, KL); q[0].rotation_euler = (math.pi / 2, 0, 0)


def area(pos, verso, sx, sy, forza, solo=None):
    li = bpy.data.lights.new('l', 'AREA'); li.shape = 'RECTANGLE'; li.size = sx; li.size_y = sy; li.energy = forza
    o = bpy.data.objects.new('l', li); sc.collection.objects.link(o); o.location = pos; o.rotation_euler = (Vector(verso) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False
    if solo: o.light_linking.receiver_collection = solo
    return o


S = bpy.data.collections.new('solo scarpa'); [S.objects.link(o) for o in scarpa]
area((-5, -6, 13), (0, 1.5, 0), 4.5, 4.5, 3000)
area((9, 3, 5), (0, 0, 1.6), 2, 6, 700, S); area((-7, -8, 3), (0, 0, 1.6), 4, 4, 420, S); area((0, 4, 8), (0, 0, 2), 5, 1.2, 500, S)
sc.world = sc.world or bpy.data.worlds.new('w'); sc.world.use_nodes = True
bg = [n for n in sc.world.node_tree.nodes if n.type == 'BACKGROUND'] or [sc.world.node_tree.nodes.new('ShaderNodeBackground')]
for l_ in list(bg[0].inputs[0].links): sc.world.node_tree.links.remove(l_)
bg[0].inputs[0].default_value = (1, 1, 1, 1); bg[0].inputs[1].default_value = .22

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 46; cam.data.clip_end = 200
cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = .45
sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = int(camp); cy.use_adaptive_sampling = True; cy.adaptive_threshold = .03; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'
cy.max_bounces = 5; cy.diffuse_bounces = 2; cy.glossy_bounces = 2; cy.transmission_bounces = 0; cy.caustics_reflective = cy.caustics_refractive = False; cy.sample_clamp_indirect = 6; cy.sample_clamp_direct = 5
sc.render.use_persistent_data = True; sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100
sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.view_settings.look = 'None'; sc.view_settings.exposure = 0; sc.view_settings.gamma = 1
sc.render.image_settings.file_format = 'PNG'; sc.render.use_motion_blur = False; sc.render.film_transparent = False; sc.use_nodes = False


def c01(a, b, x): return min(1, max(0, (x - a) / (b - a)))
def ss(a, b, x): x = c01(a, b, x); return x * x * (3 - 2 * x)
def fuori(a, b, x): return 1 - (1 - c01(a, b, x)) ** 4
def mix(a, b, t): return a + (b - a) * t
def mezzo(a, b, x): x = c01(a, b, x); return 4 * x ** 3 if x < .5 else 1 - (-2 * x + 2) ** 3 / 2


YAW = (-14, -14 - 360, -14 - 360 - 34)     # gira su se stessa nel primo salto, poi si mette di tre quarti


def onda(d, s):
    z = np.zeros_like(d)
    for t0, amp in zip(PASSI, (1.0, 1.15, 1.5)):
        if s > t0:
            r = (s - t0) * 8.6; k = math.exp(-(s - t0) * 1.15)
            z = z + amp * k * np.exp(-((d - r) / 1.0) ** 2) - .32 * amp * k * np.exp(-((d - r + 2.1) / 1.0) ** 2)
    return z


def stato(s):
    """altezza, beccheggio, piega, schiaccio, imbardata"""
    i = sum(s >= t for t in PASSI) - 1
    if i < 0:
        k = c01(0, T1, s); return mix(4.6, 0, k ** 2.1), mix(-38, 0, k ** 2), 0, 0, mix(60, YAW[0], fuori(0, T1, s))
    dt = s - PASSI[i]; schi = .2 * math.exp(-dt * 9) * math.cos(dt * 24)
    if i == 2: return 0, 0, 0, schi, YAW[2] + 17 * (s - T3) * ss(T3, T3 + 1, s)
    pros = PASSI[i + 1]; su = pros - .72              # stacco
    if s < su - .24: return 0, 0, 0, schi, YAW[i]
    if s < su:
        k = ss(su - .24, su, s); return 0, 0, 38 * k, schi, YAW[i]
    k = (s - su) / (pros - su)
    h = 4 * (1.75 if i == 0 else 1.45) * k * (1 - k)
    return h, 30 * math.sin(k * math.pi) * (1 - k) * 1.4 - 14 * math.sin(k * math.pi) * k, 38 * (1 - ss(0, .35, k)), -.08 * math.sin(k * math.pi), mix(YAW[i], YAW[i + 1], mezzo(0, 1, k) * .5 + k * .5)


XB = 1.15     # la piega sta sotto l'avampiede


def posa(f):
    s = f / FPS; h, pitch, piega, schi, yaw = stato(s)
    podio = .95 * fuori(T3 + .3, T3 + 1.5, s)
    d = np.hypot(XY[:, 0], XY[:, 1]); z = onda(d, s) * (1 + .5 * (CASO - .5))
    z += .05 * np.sin(XY[:, 0] * .7 + s * 2.4) * np.cos(XY[:, 1] * .6 - s * 1.7)
    z += .17 * ss(T3 + .8, T3 + 1.4, s) * np.sin(d * 1.75 - s * 8.5) * np.clip((d - 2.6) / 1.5, 0, 1) * np.exp(-d / 14)
    ya = math.radians(yaw); lx = XY[:, 0] * math.cos(ya) + XY[:, 1] * math.sin(ya); ly = -XY[:, 0] * math.sin(ya) + XY[:, 1] * math.cos(ya)
    sotto = np.exp(-np.maximum(0, np.hypot(np.maximum(0, np.abs(lx) - 2.4), np.maximum(0, np.abs(ly) - .75)) - .25) * 3.2)
    vicino = ss(.9, 0, h) if h > 0 else 1
    z = z * (1 - sotto * vicino) - .13 * sotto * vicino * (1 - podio) + podio * np.exp(-np.maximum(0, d - 3.0) * 1.1)
    if podio: z = np.where(sotto > .55, podio - .02, z)
    co = np.stack([XY[:, 0], XY[:, 1], z], 1); mpt.vertices.foreach_set('co', co.astype('f').ravel()); mpt.update()
    PALCO = 1.75 * fuori(T1 + .1, T1 + .8, s)
    riga = (np.abs(XY[:, 1] - YL) < .62) & (np.abs(XY[:, 0] - .5) < 7.4); z[riga] = PALCO + z[riga] * .7; mpt.vertices.foreach_set('co', np.stack([XY[:, 0], XY[:, 1], z], 1).astype('f').ravel()); mpt.update()
    base = (-.13 * vicino * (1 - podio) + podio) if h < .9 else 0
    M = Matrix.Translation((0, 0, h + base - .02)) @ Matrix.Rotation(ya, 4, 'Z') @ Matrix.Translation((0, 0, 1)) @ Matrix.Rotation(-math.radians(pitch), 4, 'Y') @ Matrix.Translation((0, 0, -1))
    for o in scarpa:
        v = geo_s[o.name].copy()
        if abs(piega) > .1:
            t = np.clip((XB + .9 - v[:, 0]) / 1.8, 0, 1); a = math.radians(piega) * t * t * (3 - 2 * t)
            dx = v[:, 0] - XB; zz = v[:, 2]; v[:, 0] = XB + dx * np.cos(a) + zz * np.sin(a); v[:, 2] = -dx * np.sin(a) + zz * np.cos(a)
        v[:, 2] *= 1 - schi; v[:, :2] *= 1 + schi * .35
        o.data.vertices.foreach_set('co', v.astype('f').ravel()); o.data.update(); o.matrix_world = M
    for i, t0 in ((1, T2), (2, T3)):
        r = -9 if s < t0 else (s - t0) * 8.6 + .9
        FR.nodes[f'r{i}'].outputs[0].default_value = r
        FS.nodes[f'r{i}'].outputs[0].default_value = -9 if s < t0 - .06 else (s - t0 + .06) * 17
        FC.nodes[f'r{i}'].outputs[0].default_value = -9 if s < t0 else r + 60 * ss(t0 + .3, t0 + (1.3 if i == 1 else 1.0), s) ** 2
        FL.nodes[f'r{i}'].outputs[0].default_value = -9 if s < t0 else r if i == 1 else 2.5 + (s - t0 - .52) * 22
    for i, (o, x, cx_) in enumerate(LET):
        dl = math.hypot(cx_, YL); sal = float(onda(np.array([dl]), s - .03)[0]) + .16 * ss(T3 + .9, T3 + 1.5, s) * math.sin(dl * 1.75 - s * 8.5)
        su = fuori(T1 + .12 + i * .045, T1 + .75 + i * .045, s)
        o.location = (x, YL, mix(-4.6, 1.78, su) + max(-.2, sal * .85)); o.rotation_euler = (math.pi / 2 - .1 * sal, 0, .05 * sal * (1 if i % 2 else -1))
    k = mezzo(2.7, 4.1, s); k0 = fuori(0, 1.2, s)
    az = mix(-9, 4, ss(0, 2.8, s)) - 10 * k; di = mix(15.6, 13.6, k0) - .7 * k; el = mix(4.6, 3.9, k0) + .2 * k
    mira = Vector((.1 - .34 * k, 1.2, mix(2.7, 2.05, k0) + .1 * k + .22 * h)); pos = Vector((di * math.sin(math.radians(az)), -di * math.cos(math.radians(az)), el))
    for t0 in PASSI:
        if s >= t0: pos.z += .1 * math.exp(-(s - t0) * 9) * math.cos((s - t0) * 40)
    cam.location = pos; cam.rotation_euler = (mira - pos).to_track_quat('-Z', 'Y').to_euler(); cam.data.dof.focus_distance = (Vector((0, -.6, 1.3)) - pos).length


lista = []
for z in quali.split(','):
    if '-' in z: r, _, st = z.partition(':'); a, b = map(int, r.split('-')); lista += range(a, b + 1, int(st or 1))
    else: lista.append(int(z))
os.makedirs(usc, exist_ok=True)
for f in lista:
    out = f'{usc}/{f:04d}.png'
    if os.path.exists(out): continue
    t = time.time(); posa(f); sc.render.filepath = out; bpy.ops.render.render(write_still=True); print('FATTO', f, round(time.time() - t, 1), flush=True)
