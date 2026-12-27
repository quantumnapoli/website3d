# GIROTONDO: poltrona girevole, le lettere del nome le girano attorno e il colore cambia a spicchio. 5 secondi, piano sequenza.
# uso: python -I girotondo.py <uscita> <LxA> <campioni> <fotogrammi>
import bpy, sys, math, os, time, glob, importlib.util
import numpy as np
from mathutils import Vector
B = '/tmp/claude-0/s/628897985262/scratchpad/v13'
sp_ = importlib.util.spec_from_file_location('poltrona', B + '/py/poltrona.py'); PO = importlib.util.module_from_spec(sp_); sp_.loader.exec_module(PO)
usc, dim, camp, quali = sys.argv[1:5]; W, H = map(int, dim.split('x')); FPS = 30
def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)
C = dict(fondo=('#b79bff', '#00573f'), tela=('#ff4d0d', '#ffd21f'), scritta=('#2b0a4f', '#ffb3e6'), metallo=('#ffd9b0', '#fff0c0'))
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; FR = []
def spicchio(nt, nome, morb=.0011):
    """colore di partenza o di arrivo secondo l'angolo attorno alla poltrona, come una lancetta"""
    n, l = nt.nodes, nt.links; p = n.new('ShaderNodeSeparateXYZ'); l.new(n.new('ShaderNodeNewGeometry').outputs['Position'], p.inputs[0])
    def op(t, a, b=None, **k):
        m = n.new('ShaderNodeMath'); m.operation = t
        for i, v in enumerate((a, b)):
            if v is None: continue
            if isinstance(v, (int, float)): m.inputs[i].default_value = v
            else: l.new(v, m.inputs[i])
        return m.outputs[0]
    ang = op('FRACT', op('DIVIDE', op('ARCTAN2', p.outputs['X'], p.outputs['Y']), math.tau))     # 0 dietro, cresce in senso orario visto dall'alto
    ang = op('SUBTRACT', 1, ang); v = n.new('ShaderNodeValue'); FR.append(v); d = op('SUBTRACT', v.outputs[0], ang)
    r = n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = -morb; r.inputs['From Max'].default_value = morb; l.new(d, r.inputs['Value'])
    m = n.new('ShaderNodeMix'); m.data_type = 'RGBA'; m.inputs[6].default_value = lin(C[nome][0]); m.inputs[7].default_value = lin(C[nome][1]); l.new(r.outputs[0], m.inputs[0]); return m.outputs[2]
def mat(nome, rug, luce, coat=0, metal=0, sheen=0):
    m = bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree; s = nt.nodes['Principled BSDF']; c = spicchio(nt, nome); nt.links.new(c, s.inputs['Base Color']); nt.links.new(c, s.inputs['Emission Color'])
    s.inputs['Emission Strength'].default_value = luce; s.inputs['Roughness'].default_value = rug; s.inputs['Coat Weight'].default_value = coat; s.inputs['Coat Roughness'].default_value = .08; s.inputs['Metallic'].default_value = metal; s.inputs['Sheen Weight'].default_value = sheen; s.inputs['Sheen Roughness'].default_value = .4; return m, nt, s
MT, nt, s = mat('tela', .85, .10, sheen=.35); n, l = nt.nodes, nt.links
tc = n.new('ShaderNodeTexCoord'); vo = n.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 26; l.new(tc.outputs['Object'], vo.inputs['Vector']); no = n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 60; l.new(tc.outputs['Object'], no.inputs['Vector'])
ad = n.new('ShaderNodeMath'); ad.operation = 'SUBTRACT'; l.new(no.outputs[0], ad.inputs[0]); l.new(vo.outputs['Distance'], ad.inputs[1]); bu = n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .55; bu.inputs['Distance'].default_value = .018; l.new(ad.outputs[0], bu.inputs['Height']); l.new(bu.outputs[0], s.inputs['Normal'])
MM = mat('metallo', .18, 0, metal=1)[0]; ML = mat('scritta', .32, .30, coat=.4)[0]; MF = mat('fondo', .9, .42)[0]
P, SE, CAN = PO.crea(sc, MT, MM)
# fondale continuo: pavimento che sale
pr = [(-26, 0)] + [(9 + 7 * math.sin(a), 7 - 7 * math.cos(a)) for a in np.linspace(0, math.pi / 2, 24)] + [(16, 40)]
v = [(x, y, z) for y, z in pr for x in (-45, 45)]; f = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(pr) - 1)]
me = bpy.data.meshes.new('f'); me.from_pydata(v, [], f); me.materials.append(MF); fo = bpy.data.objects.new('fondo', me); sc.collection.objects.link(fo); PO.liscia(fo)
font = bpy.data.fonts.load(glob.glob(B + '/font/titolo.*')[0]); LET = []; x = 0
for ch in 'girotondo':
    c = bpy.data.curves.new(ch, 'FONT'); c.body = ch; c.font = font; c.size = 3; c.extrude = .20; c.bevel_depth = .024; c.bevel_resolution = 4; c.offset = -.012; c.resolution_u = 24; c.materials.append(ML)
    o = bpy.data.objects.new(ch, c); sc.collection.objects.link(o); bpy.context.view_layer.update(); xs = [b[0] for b in o.bound_box]; w = max(xs) - min(xs)
    c.offset_x = -(min(xs) + max(xs)) / 2; LET.append([o, x + w / 2]); x += w + .17
KL = 9.5 / x
for q in LET: q[1] = (q[1] - x / 2) * KL; q[0].scale = (KL,) * 3
def area(pos, verso, sx, sy, forza):
    li = bpy.data.lights.new('l', 'AREA'); li.shape = 'RECTANGLE'; li.size = sx; li.size_y = sy; li.energy = forza; o = bpy.data.objects.new('l', li); sc.collection.objects.link(o); o.location = pos; o.rotation_euler = (Vector(verso) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False
area((-6, -7, 11), (0, 0, 1), 3.5, 3.5, 1700); area((9, -1, 5), (0, 0, 1.5), 1.5, 6, 420); area((-9, 2, 4), (0, 0, 1.5), 1.5, 6, 260)
wo = bpy.data.worlds.new('w'); sc.world = wo; wo.use_nodes = True; wo.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); wo.node_tree.nodes['Background'].inputs[1].default_value = .34
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 50
sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = int(camp); cy.use_adaptive_sampling = True; cy.adaptive_threshold = .03; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'
cy.max_bounces = 4; cy.diffuse_bounces = 2; cy.glossy_bounces = 2; cy.caustics_reflective = False; cy.caustics_refractive = False; cy.sample_clamp_indirect = 4
sc.render.use_persistent_data = True; sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100
sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.view_settings.look = 'None'; sc.render.image_settings.file_format = 'PNG'
def c01(a, b, x): return min(1, max(0, (x - a) / (b - a)))
def ss(a, b, x): x = c01(a, b, x); return x * x * (3 - 2 * x)
def fuori(a, b, x, p=4): return 1 - (1 - c01(a, b, x)) ** p
def mezzo(a, b, x): x = c01(a, b, x); return 4 * x ** 3 if x < .5 else 1 - (-2 * x + 2) ** 3 / 2
def mix(a, b, t): return a + (b - a) * t
def molla(t, f=2.6, d=6): return 0 if t < 0 else math.exp(-d * t) * math.sin(f * math.tau * t)
A1, CL, A2 = .95, 1.95, 3.42       # prima posa, clic, seconda posa
def posa(f):
    s = f / FPS
    # poltrona: arriva girando, poi due giri e mezzo dopo il clic
    g = mix(-430, -24, fuori(-.25, 1.35, s, 3)) - 16 * ss(CL - .22, CL, s) + (720 + 16 + 46) * mezzo(CL - .02, 3.55, s) + 12 * max(0, s - 3.3); P.rotation_euler = (0, 0, math.radians(g))
    botta = molla(s - A1) + molla(s - A2); P.scale = (1 + .035 * botta, 1 + .035 * botta, 1 - .07 * botta); P.location.z = 0
    for i, (o, a) in enumerate(CAN):
        k = 1 + .10 * molla(s - A1 - i * .012, 2.4, 5) + .10 * molla(s - A2 - i * .012, 2.4, 5) + .05 * ss(CL, CL + .3, s) * (1 - ss(2.9, 3.4, s)); o.scale = (2 - k if k > 1 else 1, 1, k)
    # girotondo: k = quanto le lettere stanno in cerchio
    for i, (o, hx) in enumerate(LET):
        r = i * .022
        k = 1 - mezzo(.12 + r, A1 - .05 + r * .5, s) if s < 1.5 else mezzo(CL, CL + .5, s - r * .4) * (1 - mezzo(2.72 + r, A2 - .02 + r * .3, s))
        giro = mix(-.55, 0, fuori(-.2, A1, s, 2)) if s < 1.5 else mezzo(CL + .02, A2 - .08, s)
        ph = (i - 4) / 9 * math.tau + giro * math.tau; R = 3.95; rx, ry = R * 1.06 * math.sin(ph), R * .92 * math.cos(ph)
        salto = abs(math.sin((s * 2.6 + i * .5) * math.pi)) * .42 * k
        su = .9 * math.sin(math.pi * c01(A2 - .55 + r, A2 + .02, s)) + .9 * math.sin(math.pi * c01(A1 - .5 + r, A1 + .02, s)) * (s < 1.5)
        hz = 2.02 + .05 * math.sin(s * 2.4 + i * .7) + .22 * molla(s - A1 - r) * (s < 1.8) - .30 * molla(s - A2 - r)
        o.location = (mix(hx, rx, k), mix(2.7, ry, k), mix(hz, .32 + salto, k) + su * (1 - k)); o.rotation_euler = (math.pi / 2, math.radians(6) * math.sin(s * 5 + i) * k, -.5 * math.sin(ph) * k)
        o.scale = tuple(np.array((1, 1, 1)) * KL * mix(1, .74, k))
    fr = mix(-.02, 1.02, mezzo(CL + .28, CL + 1.18, s))
    for v_ in FR: v_.outputs[0].default_value = fr
    d = 13.2 - .9 * fuori(-.1, 1.1, s, 3) + .9 * ss(CL, 2.6, s) - 1.15 * ss(2.8, 5.2, s); ax = .06 * math.sin(s * .9 + .4); cam.location = (d * math.sin(ax) * .7, -d, 3.5 - .35 * ss(3, 5, s)); cam.rotation_euler = (Vector((0, 0, 2.05)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
lista = []
for z in quali.split(','):
    if '-' in z: r, _, st = z.partition(':'); a, b = map(int, r.split('-')); lista += range(a, b + 1, int(st or 1))
    else: lista.append(int(z))
os.makedirs(usc, exist_ok=True)
for f in lista:
    out = f'{usc}/{f:04d}.png'
    if os.path.exists(out): continue
    t = time.time(); posa(f); sc.render.filepath = out; bpy.ops.render.render(write_still=True); print('FATTO', f, round(time.time() - t, 1), flush=True)
