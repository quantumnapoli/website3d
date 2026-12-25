# SOLLEONE: attraverso le lenti il mondo ha altri colori; poi la camera ci passa dentro. 5 secondi, piano sequenza.
# uso: python -I solleone.py <uscita> <LxA> <campioni> <fotogrammi>
import bpy, bmesh, sys, math, os, time, json
import numpy as np
from mathutils import Vector, Matrix, Euler
B = '/tmp/claude-0/s/628897985262/scratchpad/v12'
usc, dim, camp, quali = sys.argv[1:5]; W, H = map(int, dim.split('x')); FPS = 30; TX = 2.72   # istante in cui si attraversa la lente
def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)
#          giorno      tramonto
C = dict(cielo=('#2fbcff', '#c4006f'), cielo2=('#0a8ff0', '#7d0058'), sole=('#ffdc00', '#ff8a00'), a1=('#fff07a', '#ff4b12'), a2=('#a8e6ff', '#ee1f6e'), scritta=('#1414a8', '#ffe7c2'), nube=('#ffffff', '#ff9fd0'), monta=('#ff3a12', '#00c9b1'), metallo=('#ffd9a0', '#ffe7c2'))
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; BASE = []
def scelta(nt, nome):
    """colore del giorno o del tramonto: cambia se il raggio ha gia' attraversato una lente"""
    n, l = nt.nodes, nt.links; lp = n.new('ShaderNodeLightPath'); g = n.new('ShaderNodeMath'); g.operation = 'GREATER_THAN'; g.inputs[1].default_value = .5; l.new(lp.outputs['Transparent Depth'], g.inputs[0])
    v = n.new('ShaderNodeValue'); BASE.append(v); s = n.new('ShaderNodeMath'); s.operation = 'SUBTRACT'; l.new(g.outputs[0], s.inputs[0]); l.new(v.outputs[0], s.inputs[1]); a = n.new('ShaderNodeMath'); a.operation = 'ABSOLUTE'; l.new(s.outputs[0], a.inputs[0])
    m = n.new('ShaderNodeMix'); m.data_type = 'RGBA'; m.inputs[6].default_value = lin(C[nome][0]); m.inputs[7].default_value = lin(C[nome][1]); l.new(a.outputs[0], m.inputs[0]); return m.outputs[2]
def mat(nome, rug=.35, luce=.35, coat=0, metal=0):
    m = bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree; s = nt.nodes['Principled BSDF']; c = scelta(nt, nome); nt.links.new(c, s.inputs['Base Color']); nt.links.new(c, s.inputs['Emission Color']); s.inputs['Emission Strength'].default_value = luce; s.inputs['Roughness'].default_value = rug; s.inputs['Coat Weight'].default_value = coat; s.inputs['Coat Roughness'].default_value = .03; s.inputs['Metallic'].default_value = metal; return m
def ogg(nome, v, f, m, padre=None, liscio=True):
    me = bpy.data.meshes.new(nome); me.from_pydata([tuple(map(float, x)) for x in v], [], f); me.materials.append(m)
    if liscio: me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    o = bpy.data.objects.new(nome, me); sc.collection.objects.link(o); o.parent = padre; return o

# ---------- occhiali ----------
J = json.load(open(B + '/contorno.json')); OC = bpy.data.objects.new('occhiali', None); sc.collection.objects.link(OC); MM = mat('monta', .2, .12, 1)
def piega(x): return .055 * x * x        # avvolgimento della montatura attorno al viso (y positivo = verso le stanghette)
cu = bpy.data.curves.new('m', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = .10; cu.bevel_depth = .085; cu.bevel_resolution = 7; cu.offset = -.07
def anello(q):
    s = cu.splines.new('POLY'); s.points.add(len(q) - 1); s.use_cyclic_u = True
    for p, (x, y) in zip(s.points, q): p.co = (x, y, 0, 1)
anello(J['est']); [anello(l) for l in J['lenti']]
t = bpy.data.objects.new('m', cu); sc.collection.objects.link(t); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t)
def rimaglia(me, passo, giri, fatt=.5):
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('t', me); sc.collection.objects.link(o); m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = passo; s = o.modifiers.new('s', 'SMOOTH'); s.iterations = giri; s.factor = fatt
    bpy.context.view_layer.update(); n = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); n.materials.clear(); n.polygons.foreach_set('use_smooth', np.ones(len(n.polygons), bool)); return n
me = rimaglia(me, .022, 14)
for v in me.vertices: x, y, z = v.co; v.co = (x, z + piega(x), y)
me.flip_normals() if False else None; me.materials.append(MM); mo = bpy.data.objects.new('montatura', me); sc.collection.objects.link(mo); mo.parent = OC
# lenti: un solo foglio, trasparente, con un filo di riflesso
ml = bpy.data.materials.new('lente'); ml.use_nodes = True; nt = ml.node_tree; nt.nodes.clear(); tr = nt.nodes.new('ShaderNodeBsdfTransparent'); gl = nt.nodes.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .02; fr = nt.nodes.new('ShaderNodeFresnel'); fr.inputs[0].default_value = 1.5; mx = nt.nodes.new('ShaderNodeMixShader'); ou = nt.nodes.new('ShaderNodeOutputMaterial'); RIF = nt.nodes.new('ShaderNodeMath'); RIF.operation = 'MULTIPLY'; RIF.inputs[1].default_value = 1
nt.links.new(fr.outputs[0], RIF.inputs[0]); nt.links.new(RIF.outputs[0], mx.inputs[0]); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(gl.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], ou.inputs[0]); LEN = []; CEN = []
for q in J['lenti']:
    q = np.array(q); c = q.mean(0); n = len(q); R = 28; v = [(c[0], piega(c[0]), c[1])]; CEN.append(c)
    for r in range(1, R + 1):
        for p in q: d = (p - c) * (r / R) * 1.015 + c; v.append((d[0], piega(d[0]) - .10 * (1 - (r / R) ** 2), d[1]))
    f = [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)] + [(1 + r * n + i, 1 + r * n + (i + 1) % n, 1 + (r + 1) * n + (i + 1) % n, 1 + (r + 1) * n + i) for r in range(R - 1) for i in range(n)]; LEN.append(ogg('lente', v, f, ml, OC))
CEN.sort(key=lambda c: c[0])
# stanghette: sezione arrotondata lungo una linea che scende dietro l'orecchio
AST = []; XA = 2.86; ZA = .52; YA = piega(XA) + .12; ME = mat('metallo', .22, 0, 0, 1)
for s in (-1, 1):
    pi = bpy.data.objects.new('cerniera', None); sc.collection.objects.link(pi); pi.parent = OC; pi.location = (s * XA, YA, ZA); v = []; N = 60; M_ = 24
    for i in range(N + 1):
        u = i / N; y = 5.3 * u; z = -.95 * max(0, (u - .66) / .34) ** 1.7; al = (.30 * (1 - u) ** 2 + .15 + .10 * max(0, (u - .72) / .28)) * (1 if u < .96 else math.sqrt(max(0, 1 - ((u - .96) / .04) ** 2)) + .02); la = .085 * (1 if u < .96 else math.sqrt(max(0, 1 - ((u - .96) / .04) ** 2)) + .02); a = -math.atan(.95 * 1.7 / .34 * max(0, (u - .66) / .34) ** .7 / 5.3) if u > .66 else 0
        for j in range(M_):
            th = j / M_ * math.tau; cx = abs(math.cos(th)) ** .6 * math.copysign(1, math.cos(th)); cz = abs(math.sin(th)) ** .6 * math.copysign(1, math.sin(th)); v.append((la * cx - s * .10 * u * u, y - al * cz * math.sin(a), z + al * cz * math.cos(a)))
    f = [(i * M_ + j, i * M_ + (j + 1) % M_, (i + 1) * M_ + (j + 1) % M_, (i + 1) * M_ + j) for i in range(N) for j in range(M_)] + [tuple(range(M_)), tuple(reversed([N * M_ + j for j in range(M_)]))]
    ogg('stanga', v, f, MM, pi); AST.append((pi, s))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.085, segments=32, ring_count=16, location=(s * 2.74, piega(2.74) - .185, .62)); p = bpy.context.object; p.scale = (1.5, .4, .8); p.data.materials.append(ME); p.parent = OC; [setattr(q, 'use_smooth', True) for q in p.data.polygons]
KO = .66; OC.scale = (KO,) * 3

# ---------- mondo ----------
font = bpy.data.fonts.load(B + '/font/titolo.ttf'); MS = mat('scritta', .3, .45, .4); LET = []; x = 0; av = []
from bpy_extras import object_utils
def lettera(ch):
    c = bpy.data.curves.new(ch, 'FONT'); c.body = ch; c.font = font; c.size = 3; c.extrude = .16; c.bevel_depth = .03; c.bevel_resolution = 4; c.offset = -.045; c.resolution_u = 16; c.materials.append(MS); return c
par = 'Solleone'
for i, ch in enumerate(par):
    o = bpy.data.objects.new(ch, lettera(ch)); sc.collection.objects.link(o); bpy.context.view_layer.update(); xs = [b[0] for b in o.bound_box]; o['x0'] = x - min(xs); x += max(xs) - min(xs) + .10; LET.append(o)
KL = 9.75 / x
for o in LET: o['x0'] = (o['x0'] - x / 2) * KL; o.scale = (KL,) * 3; o.rotation_euler = (math.pi / 2, 0, 0)
def disco(r, y, sp, m):
    bpy.ops.mesh.primitive_cylinder_add(vertices=256, radius=r, depth=sp, location=(0, y, 0), rotation=(math.pi / 2, 0, 0)); o = bpy.context.object; o.data.materials.append(m); b = o.modifiers.new('b', 'BEVEL'); b.width = .09; b.segments = 5; b.limit_method = 'ANGLE'; b.angle_limit = 1; [setattr(p, 'use_smooth', True) for p in o.data.polygons]; o.modifiers.new('w', 'WEIGHTED_NORMAL'); return o
SOL = [disco(3.0, 4.6, .3, mat('sole', .45, .5)), disco(4.15, 5.2, .3, mat('a1', .45, .5)), disco(5.5, 5.8, .3, mat('a2', .45, .4))]
mc = bpy.data.materials.new('cielo'); mc.use_nodes = True; nt = mc.node_tree; nt.nodes.clear(); em = nt.nodes.new('ShaderNodeEmission'); ou = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(em.outputs[0], ou.inputs[0]); mm = nt.nodes.new('ShaderNodeMix'); mm.data_type = 'RGBA'; nt.links.new(scelta(nt, 'cielo2'), mm.inputs[6]); nt.links.new(scelta(nt, 'cielo'), mm.inputs[7])
sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(nt.nodes.new('ShaderNodeNewGeometry').outputs['Position'], sp.inputs[0]); r = nt.nodes.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = 6; r.inputs['From Max'].default_value = -5; r.interpolation_type = 'SMOOTHSTEP'; nt.links.new(sp.outputs['Z'], r.inputs['Value']); nt.links.new(r.outputs[0], mm.inputs[0]); nt.links.new(mm.outputs[2], em.inputs[0])
bpy.ops.mesh.primitive_plane_add(size=70, location=(0, 7, 0), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(mc); bpy.context.object.visible_diffuse = False
MN = mat('nube', .6, .3); NUB = []
for cx, cy, cz, k, d, sg in ((-4.75, 3.9, 1.62, .60, .2, 1), (4.95, 3.4, -2.0, .80, -.2, -1), (4.75, 4.9, 1.95, .52, -.16, -1)):
    bm = bmesh.new()
    for px, pz, pr in ((0, .1, .95), (.98, -.08, .74), (-.95, -.12, .70), (.5, .62, .68), (1.72, -.3, .5), (-1.62, -.32, .48), (-.45, .55, .58)):
        bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=24, radius=pr, matrix=Matrix.Translation((px * sg, 0, pz)))
    me = bpy.data.meshes.new('n'); bm.to_mesh(me); bm.free(); me = rimaglia(me, .045, 5); me.materials.append(MN); o = bpy.data.objects.new('nube', me); sc.collection.objects.link(o); o.scale = (k, k * .8, k); NUB.append((o, cx, cy, cz, d))
def area(pos, verso, sx, sy, forza, cam=False):
    li = bpy.data.lights.new('l', 'AREA'); li.shape = 'RECTANGLE'; li.size = sx; li.size_y = sy; li.energy = forza; o = bpy.data.objects.new('l', li); sc.collection.objects.link(o); o.location = pos; o.rotation_euler = (Vector(verso) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False
area((-5, -7, 9), (0, 2, 0), 3, 3, 1050); area((8, -6, 3), (0, 2, 0), 1.2, 7, 420); area((-9, -3, 0), (0, 2, 0), 1.2, 6, 260)
wo = bpy.data.worlds.new('w'); sc.world = wo; wo.use_nodes = True; wo.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); wo.node_tree.nodes['Background'].inputs[1].default_value = .3
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 50; cam.data.clip_start = .004
sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = int(camp); cy.use_adaptive_sampling = True; cy.adaptive_threshold = .03; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'
cy.max_bounces = 5; cy.diffuse_bounces = 2; cy.glossy_bounces = 3; cy.transparent_max_bounces = 8; cy.caustics_reflective = False; cy.caustics_refractive = False; cy.sample_clamp_indirect = 4
sc.render.use_persistent_data = True; sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100
sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.view_settings.look = 'None'; sc.render.image_settings.file_format = 'PNG'

def c01(a, b, x): return min(1, max(0, (x - a) / (b - a)))
def ss(a, b, x): x = c01(a, b, x); return x * x * (3 - 2 * x)
def fuori(a, b, x): return 1 - (1 - c01(a, b, x)) ** 4
def mezzo(a, b, x): x = c01(a, b, x); return 4 * x ** 3 if x < .5 else 1 - (-2 * x + 2) ** 3 / 2
def rimb(a, b, x): x = c01(a, b, x); return 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2
def mix(a, b, t): return a + (b - a) * t
G = math.radians
def attraversa():
    # posizione della lente destra nell'istante del passaggio
    s = TX; m = Matrix.LocRotScale(Vector((0, 0, .12 + .08 * math.sin(s * 3))), Euler((0, 0, 0)), Vector((KO,) * 3)); return m @ Vector((CEN[1][0], piega(CEN[1][0]) - .10, CEN[1][1]))
XF, YF, ZF = attraversa()
def posa(f):
    s = f / FPS; dopo = f >= round(TX * FPS)
    for v in BASE: v.outputs[0].default_value = 1.0 if dopo else 0.0
    # camera: ferma, poi si tuffa nella lente destra
    tuffo = c01(2.02, TX, s) ** 2.6
    if not dopo:
        e = fuori(-.2, .95, s); px = mix(mix(3.6, -1.95, e), 0, mezzo(.75, 1.95, s))
        pos = Vector((px, 0, mix(2.6, .12, e) + .08 * math.sin(s * 3))); rot = Euler((G(mix(70, 0, e) + 5 * math.sin(s * 2.3) * (1 - ss(1.7, 2.1, s))), G(mix(-50, 4, e) * (1 - ss(1.7, 2.1, s))), G(mix(-330, 14, e) * (1 - ss(1.2, 2.1, s)))))
        ap = fuori(.15, .95, s)
    else:
        u = s - TX; e = fuori(.12, 1.15, u); d = mezzo(1.0, 2.4, u); pos = Vector((mix(mix(-5.5, 1.7, e), -.9, d), 0, mix(3.6, .1, e) + .09 * math.sin(u * 2.6))); rot = Euler((G(mix(-80, 4, e) + 4 * math.sin(u * 2)), G(mix(60, -5, e)), G(mix(300, -22, e) + 40 * d))); ap = fuori(.3, 1.05, u)
    OC.location = pos; OC.rotation_euler = rot
    for o, sg in AST: o.rotation_euler = (0, 0, sg * G(mix(88, 0, ap)))
    bpy.context.view_layer.update()
    lente = OC.matrix_world @ Vector((CEN[1][0], piega(CEN[1][0]) - .10, CEN[1][1])); casa = Vector((.35 * math.sin(s * .8), -11.4, .12))
    if not dopo: p = casa.lerp(lente + Vector((0, -.012, 0)), tuffo); p.x = mix(casa.x, lente.x, min(1, tuffo * 1.0 + .0)) ; mira = Vector((0, 3, .1)).lerp(Vector((lente.x * .55, 3, .1)), ss(2.1, TX, s))
    else:
        # l'inerzia porta avanti ancora un attimo, poi la camera arretra nel mondo nuovo
        u = s - TX; k = .5 * mezzo(.03, .95, u) + .5 * ss(.0, .85, u); p0 = Vector((XF, YF, ZF)); p = p0.lerp(Vector((0, -11.3 - .3 * ss(1.2, 2.3, u), .12)), k); p.y += 40 * u * math.exp(-u / .045); mira = Vector((XF * .55, 3, .1)).lerp(Vector((0, 3, .1)), k)
    cam.location = p; cam.rotation_euler = (mira - p).to_track_quat('-Z', 'Y').to_euler()
    for i, o in enumerate(LET):
        if not dopo: e = rimb(-.12 + i * .045, .45 + i * .045, s); z = mix(-5.5, 0, e)
        else: q = (s - TX - .05 - i * .035) / .5; z = .55 * math.sin(math.pi * c01(0, 1, q)) * 1
        o.location = (o['x0'], 3, -.95 + z + .035 * math.sin(s * 3 + i))
    for i, o in enumerate(SOL): k = rimb(-.22 + i * .08, .5 + i * .08, s); k2 = 1 + .06 * math.sin(math.pi * c01(TX + i * .1, TX + .55 + i * .1, s)); o.scale = (k * k2, k * k2, 1); o.location.z = .25
    for o, cx, cy_, cz, d in NUB: e = fuori(.1, 1.1, s); o.location = (cx * mix(1.7, 1, e) + d * (s - 2), cy_, cz)
    RIF.inputs[1].default_value = 1 - ss(2.3, 2.6, s) if not dopo else 1
lista = []
for z in quali.split(','):
    if '-' in z: r, _, st = z.partition(':'); a, b = map(int, r.split('-')); lista += range(a, b + 1, int(st or 1))
    else: lista.append(int(z))
os.makedirs(usc, exist_ok=True)
for f in lista:
    out = f'{usc}/{f:04d}.png'
    if os.path.exists(out): continue
    t = time.time(); posa(f); sc.render.filepath = out; bpy.ops.render.render(write_still=True); print('FATTO', f, round(time.time() - t, 1), flush=True)
