# Attrezzi comuni alle clip di prodotto: colori, curve di tempo, forme di rivoluzione, luci, resa.
import bpy, math, os, time, sys
import numpy as np
from mathutils import Vector
R = math.radians
def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)
def c01(a, b, x): return min(1, max(0, (x - a) / (b - a)))
def ss(a, b, x): x = c01(a, b, x); return x * x * (3 - 2 * x)
def fuori(a, b, x, p=4): return 1 - (1 - c01(a, b, x)) ** p
def mezzo(a, b, x): x = c01(a, b, x); return 4 * x ** 3 if x < .5 else 1 - (-2 * x + 2) ** 3 / 2
def rimb(a, b, x, k=1.7): x = c01(a, b, x); return 1 + (k + 1) * (x - 1) ** 3 + k * (x - 1) ** 2
def mix(a, b, t): return a + (b - a) * t
def molla(t, f=2.6, d=6): return 0 if t < 0 else math.exp(-d * t) * math.sin(f * math.tau * t)
def scena():
    bpy.ops.wm.read_factory_settings(use_empty=True); return bpy.context.scene
def nuovo(nome, v, f, m, padre=None, liscio=True):
    me = bpy.data.meshes.new(nome); me.from_pydata([tuple(map(float, p)) for p in v], [], f); me.materials.append(m)
    if liscio: me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    o = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(o); o.parent = padre; return o
def riv(nome, prof, m, padre=None, n=128, chiudi=True):
    """solido di rivoluzione attorno a Z: prof = [(raggio, z), ...]"""
    a = np.arange(n) / n * math.tau; v = [(r * math.cos(t), r * math.sin(t), z) for r, z in prof for t in a]
    f = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(prof) - 1) for k in range(n)]
    if chiudi: f += [tuple(reversed(range(n))), tuple((len(prof) - 1) * n + k for k in range(n))]
    return nuovo(nome, v, f, m, padre)
def curva(p, n=12):
    """spezzata -> curva morbida che passa per i punti (Catmull-Rom)"""
    p = [np.array(q, float) for q in p]; p = [2 * p[0] - p[1]] + p + [2 * p[-1] - p[-2]]; o = []
    for i in range(1, len(p) - 2):
        for t in np.linspace(0, 1, n, endpoint=False): o.append(tuple(.5 * (2 * p[i] + (p[i + 1] - p[i - 1]) * t + (2 * p[i - 1] - 5 * p[i] + 4 * p[i + 1] - p[i + 2]) * t * t + (3 * p[i] - p[i - 1] - 3 * p[i + 1] + p[i + 2]) * t ** 3)))
    return o + [tuple(p[-2])]
def fondale(m, y0=9, r=7, largo=60):
    pr = [(-30, 0)] + [(y0 + r * math.sin(a), r - r * math.cos(a)) for a in np.linspace(0, math.pi / 2, 28)] + [(y0 + r, 45)]
    return nuovo('fondale', [(x, y, z) for y, z in pr for x in (-largo, largo)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(pr) - 1)], m)
def scritta(testo, file, m, corpo=3, estr=.18, smusso=.024, spazio=.1, largo=9.5, legata=False):
    """lettere separate; restituisce [oggetto, x centrale] e la scala"""
    font = bpy.data.fonts.load(file); L = []; x = 0
    if legata:                                    # corsivi: si usano gli avanzamenti veri del carattere
        def lar(s):
            c = bpy.data.curves.new('mis', 'FONT'); c.body = s; c.font = font; c.size = corpo; o = bpy.data.objects.new('mis', c); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update(); xs = [b[0] for b in o.bound_box]; bpy.data.objects.remove(o); return min(xs), max(xs)
    for j, ch in enumerate(testo):
        if ch == ' ': x += corpo * .28; continue
        c = bpy.data.curves.new(ch, 'FONT'); c.body = ch; c.font = font; c.size = corpo; c.extrude = estr; c.bevel_depth = smusso; c.bevel_resolution = 4; c.offset = -smusso * (1.5 if legata else .5); c.resolution_u = 24; c.materials.append(m)
        o = bpy.data.objects.new(ch, c); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update(); xs = [b[0] for b in o.bound_box]; w = max(xs) - min(xs); c.offset_x = -(min(xs) + max(xs)) / 2
        if legata: x = lar(testo[:j] + ch)[1] - w; L.append([o, x + w / 2]); x += w
        else: L.append([o, x + w / 2]); x += w + spazio
    x -= 0 if legata else spazio; k = largo / x
    for q in L: q[1] = (q[1] - x / 2) * k; q[0].scale = (k,) * 3; q[0].rotation_euler = (math.pi / 2, 0, 0)
    return L, k
def area(pos, verso, sx, sy, forza, colore=(1, 1, 1)):
    li = bpy.data.lights.new('l', 'AREA'); li.shape = 'RECTANGLE'; li.size = sx; li.size_y = sy; li.energy = forza; li.color = colore; o = bpy.data.objects.new('l', li); bpy.context.scene.collection.objects.link(o); o.location = pos; o.rotation_euler = (Vector(verso) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; return o
def mondo(forza, colore=(1, 1, 1, 1)):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = colore; b.inputs[1].default_value = forza; return b
def camera(lente=50):
    c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.scene.collection.objects.link(c); bpy.context.scene.camera = c; c.data.lens = lente; return c
def guarda(c, pos, mira): c.location = pos; c.rotation_euler = (Vector(mira) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
class N:
    """scorciatoie per i nodi"""
    def __init__(s, nome, principled=True):
        s.m = bpy.data.materials.new(nome); s.m.use_nodes = True; s.nt = s.m.node_tree; s.n = s.nt.nodes; s.l = s.nt.links; s.p = s.n['Principled BSDF']
    def metti(s, v, i):
        if hasattr(v, 'links'): s.l.new(v, i)
        else: i.default_value = v
    def op(s, t, a, b=None, c=None):
        m = s.n.new('ShaderNodeMath'); m.operation = t
        for i, v in enumerate((a, b, c)):
            if v is not None: s.metti(v, m.inputs[i])
        return m.outputs[0]
    def val(s, v=0): n = s.n.new('ShaderNodeValue'); n.outputs[0].default_value = v; return n
    def liscio(s, v, a, b, da=0, al=1):
        r = s.n.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'; s.l.new(v, r.inputs['Value'])
        for k, x in (('From Min', a), ('From Max', b), ('To Min', da), ('To Max', al)): r.inputs[k].default_value = x
        return r.outputs[0]
    def mix(s, f, a, b): m = s.n.new('ShaderNodeMix'); m.data_type = 'RGBA'; s.metti(f, m.inputs[0]); s.metti(a, m.inputs[6]); s.metti(b, m.inputs[7]); return m.outputs[2]
    def pos(s): return s.n.new('ShaderNodeNewGeometry').outputs['Position']
    def posogg(s): return s.n.new('ShaderNodeObjectInfo').outputs['Location']
    def coord(s): return s.n.new('ShaderNodeTexCoord').outputs['Object']
    def xyz(s, v): x = s.n.new('ShaderNodeSeparateXYZ'); s.l.new(v, x.inputs[0]); return x.outputs
    def dist(s, v, p): d = s.n.new('ShaderNodeVectorMath'); d.operation = 'DISTANCE'; s.l.new(v, d.inputs[0]); s.metti(p, d.inputs[1]); return d.outputs['Value']
    def tinta(s, c, rug=.5, luce=0, coat=0, metal=0, sheen=0):
        s.metti(c, s.p.inputs['Base Color']); s.metti(c, s.p.inputs['Emission Color']); s.metti(luce, s.p.inputs['Emission Strength'])
        for k, v in (('Roughness', rug), ('Coat Weight', coat), ('Metallic', metal), ('Sheen Weight', sheen)): s.p.inputs[k].default_value = v
        s.p.inputs['Coat Roughness'].default_value = .05; return s.m
def resa(dim, camp, rimbalzi=4, trasm=0):
    sc = bpy.context.scene; W, H = map(int, dim.split('x')); sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = int(camp); cy.use_adaptive_sampling = True; cy.adaptive_threshold = .03; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'
    cy.max_bounces = rimbalzi; cy.diffuse_bounces = 2; cy.glossy_bounces = 2; cy.transmission_bounces = trasm; cy.transparent_max_bounces = 8; cy.caustics_reflective = cy.caustics_refractive = False; cy.sample_clamp_indirect = 4
    sc.render.use_persistent_data = True; sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100; sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.view_settings.look = 'None'; sc.render.image_settings.file_format = 'PNG'
def gira(posa, usc, quali):
    sc = bpy.context.scene; lista = []
    for z in quali.split(','):
        if '-' in z: r, _, st = z.partition(':'); a, b = map(int, r.split('-')); lista += range(a, b + 1, int(st or 1))
        else: lista.append(int(z))
    os.makedirs(usc, exist_ok=True)
    for f in lista:
        out = f'{usc}/{f:04d}.png'
        if os.path.exists(out): continue
        t = time.time(); posa(f / 30); sc.render.filepath = out; bpy.ops.render.render(write_still=True); print('FATTO', f, round(time.time() - t, 1), flush=True)
