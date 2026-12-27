# Vesuvio visto dalla strada: Gran Cono, cresta del Monte Somma, falde coltivate, paesi sulla costa; piu' lontano la penisola sorrentina.
# Rilievo procedurale reso in Cycles come lastra RGBA (senza foschia: la aggiunge lo shader). Uso: python vesuvio.py <build> <larghezza px> <campioni>
import sys, os, math, numpy as np; sys.path.insert(0, os.path.dirname(__file__))
from comune import *
import bpy
from mathutils import Vector
out, W, spp = sys.argv[-3], int(sys.argv[-2]), int(sys.argv[-1])
AZ0, AZ1, EL0, EL1 = -50, 40, -2, 14                                     # campo della lastra, lo stesso scritto in pack.py
K, D, ACV = 1.5, 11400., 3.0                                             # scala del rilievo, distanza e azimut del cratere
# griglia polare vista dall'osservatore: azimut fitto, cosi' il dettaglio e' costante in pixel
na, nr = 2600, 980; A, Rr = np.meshgrid(np.radians(np.linspace(AZ0 - 4, AZ1 + 4, na)), np.linspace(0, 1, nr) ** 1.12 * 15200 + 2700); X, Y = Rr * np.sin(A), Rr * np.cos(A)
cx, cy = D * math.sin(math.radians(ACV)), D * math.cos(math.radians(ACV)); u, v = (X - cx) / K, (Y - cy) / K        # metri veri attorno al cratere
wx, wy = 70 * fbm(u / 900, v / 900, 4, 3), 70 * fbm(u / 900, v / 900, 4, 4); u1, v1 = u + wx, v + wy; rho = np.hypot(u1, v1) + 1e-6
th = np.arctan2(v1, -u1); td = np.degrees(th)                             # 0 = sinistra (nord), +90 = dietro
c, s = np.cos(th), np.sin(th); lr = np.log(rho / 300 + .2)
rad = lambda n, z, o, sd: ridged(c * n + 9 + lr * z * .3, s * n + 5 + lr * z, o, sd, .5)        # canaloni che scendono a raggiera
g1, g2, g3 = rad(4.2, .35, 4, 21), rad(11., .8, 4, 22), rad(27., 1.6, 3, 23)
# Gran Cono: orlo del cratere quasi piatto e un po' inclinato, pareti di cenere a ~32 gradi
rim = 1276 + 26 * c + 14 * s + 7 * fbm(c * 5, s * 5, 4, 30); cono = np.where(rho < 260, rim - (260 - rho) * .95, rim - (rho - 260) * .635); cono = np.maximum(cono, 960)
cono = np.where(rho < 260, cono, rim - (rho - 260) * (.655 - .00016 * np.clip(rho - 260, 0, 900)) - 34 * (1 - g2) * smooth(260, 520, rho) - 10 * (1 - g3) * smooth(260, 400, rho))
# falde concave fino al mare
f = np.clip(1 - (rho - 900) / 5700, 0, 1.2); falda = 800 * f ** 2.35 - (60 * (1 - g1) + 26 * (1 - g2) + 9 * (1 - g3)) * smooth(0, 500, 800 * f ** 2.35)
# Monte Somma: recinto a mezzaluna sul lato nord, cresta dentellata, parete interna ripida, versante esterno a costoloni
RS = 1390 + 90 * np.sin(th * 2 + .6); win = smooth(-118, -40, td) * (1 - smooth(95, 165, td)); dent = 34 * fbm(td * .10, 0 * td + 2, 5, 41) + 22 * (ridged(td * .16, 0 * td + 7, 3, 42) - .5)
Hr = (1122 - 150 * (1 - np.cos(np.radians(td - 16))) - 34 * np.exp(-((td + 32) / 9.) ** 2) + dent) * win; q = rho - RS; est = Hr * np.clip(1 - q / 5300, 0, 1) ** 1.95 - (105 * (1 - g1) + 44 * (1 - g2) + 15 * (1 - g3)) * smooth(0, 420, q); som = np.where(q > 0, est, Hr + q * 1.35 - 26 * (1 - g3) * smooth(0, 90, -q)); fondo = 880 * win * (rho < RS)
Z = np.maximum(np.maximum(cono, som), np.maximum(falda, fondo)); Z += (7 * fbm(u / 130, v / 130, 4, 50) + 2.4 * fbm(u / 28, v / 28, 3, 51)) * smooth(10, 160, Z)
for a, b, h, w in ((-62, 3900, 62, 230), (-40, 4700, 45, 300), (-118, 3300, 70, 240)): d = np.hypot(u + b * math.cos(math.radians(a)), v - b * math.sin(math.radians(a))); Z = np.maximum(Z, falda + h * np.exp(-(d / w) ** 2))       # coni avventizi (Camaldoli e simili)
# costa: golfo davanti e a destra, piana e periferia a sinistra
deg = np.degrees(A); costa = 4300 + 260 * np.sin(deg * .11 + 1.) + 120 * fbm(deg * .2, 0 * deg, 4, 60) - 1500 * smooth(-14, -34, deg) * 1.1 + 5200 * smooth(12, 30, deg) ** 1.3; entro = m = Rr - costa; Z = np.where(m > 0, 4 + np.maximum(Z, 6 + 5 * fbm(u / 300, v / 300, 3, 61)) * smooth(-200, 2200, m), -8.); Z = Z * K + SEA
V = np.stack([X, Y, Z], -1).reshape(-1, 3).astype(np.float32); i = np.arange(na * nr).reshape(nr, na); F = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); F = F[(m.ravel()[F] > 0).all(1)]      # sotto costa niente: il mare e' dello shader
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def obj(n, V, F, liscio=True, idx=None):
    me = bpy.data.meshes.new(n); k = F.shape[1]; me.vertices.add(len(V)); me.vertices.foreach_set('co', V.astype(np.float32).ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel().astype(np.int32)); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, k, dtype=np.int32))
    if idx is not None: me.polygons.foreach_set('material_index', idx.astype(np.int32))
    me.update(); me.polygons.foreach_set('use_smooth', np.full(len(F), liscio)); o = bpy.data.objects.new(n, me); sc.collection.objects.link(o); return me
me = obj('vesuvio', V, F); a = me.attributes.new('quota', 'FLOAT', 'POINT'); a.data.foreach_set('value', ((Z - SEA) / K).astype(np.float32).ravel()); a = me.attributes.new('cenere', 'FLOAT', 'POINT')
nud = np.clip((1 - smooth(640, 1080, rho + 260 * fbm(c * 7, s * 7 + lr, 5, 70))) + .8 * smooth(-150, -10, q) * (1 - smooth(-8, 26, q)) * win, 0, 1); a.data.foreach_set('value', nud.astype(np.float32).ravel())
# materiali: cenere e lapilli sul cono, boschi e ginestre, campi piu' in basso
def nuovo(n): m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .95; b.inputs['Specular IOR Level'].default_value = .1; return m, m.node_tree.nodes, m.node_tree.links, b
m, N, L, b = nuovo('m'); g = N.new('ShaderNodeNewGeometry')
def noise(vec, scale, det, rough=.6): n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = det; n.inputs['Roughness'].default_value = rough; L.new(vec, n.inputs['Vector']); return n.outputs[0]
def ramp(f, *st):
    n = N.new('ShaderNodeValToRGB'); e = n.color_ramp.elements
    while len(e) < len(st): e.new(.5)
    for q, (p, c) in zip(e, st): q.position = p; q.color = (*c, 1)
    L.new(f, n.inputs[0]); return n.outputs[0]
def mix(f, a, c, t='MIX'): n = N.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = t; (L.new(f, n.inputs[0]) if not isinstance(f, float) else setattr(n.inputs[0], 'default_value', f)); L.new(a, n.inputs[6]); L.new(c, n.inputs[7]); return n.outputs[2]
def attr(n): q = N.new('ShaderNodeAttribute'); q.attribute_name = n; return q.outputs['Fac']
def mate(op, a, *v):
    n = N.new('ShaderNodeMath'); n.operation = op; L.new(a, n.inputs[0])
    for i, w in enumerate(v): L.new(w, n.inputs[i + 1]) if hasattr(w, 'node') else setattr(n.inputs[i + 1], 'default_value', w)
    return n.outputs[0]
P = g.outputs['Position']; cen = ramp(noise(P, .0040, 11, .66), (.28, (.080, .066, .060)), (.46, (.155, .125, .108)), (.60, (.215, .165, .135)), (.76, (.125, .110, .104)))
vn = noise(P, .0075, 13, .70); bosco = ramp(vn, (.32, (.018, .028, .012)), (.50, (.042, .058, .024)), (.64, (.085, .088, .038)), (.80, (.165, .140, .080))); campi = ramp(noise(P, .012, 8, .75), (.30, (.045, .062, .024)), (.48, (.095, .105, .045)), (.62, (.175, .155, .090)), (.76, (.085, .100, .045)))
col = mix(ramp(mate('MULTIPLY_ADD', noise(P, .004, 6), 260., mate('SUBTRACT', attr('quota'), 130.)), (.0, (0, 0, 0)), (1., (1, 1, 1))), campi, bosco)
fq = N.new('ShaderNodeMapRange'); L.new(mate('MULTIPLY_ADD', noise(P, .004, 6), 320., mate('SUBTRACT', attr('quota'), 160.)), fq.inputs[0]); fq.inputs[1].default_value = 160; fq.inputs[2].default_value = 340; col = mix(fq.outputs[0], campi, bosco)
fc = N.new('ShaderNodeMapRange'); L.new(mate('MULTIPLY_ADD', vn, .9, attr('cenere')), fc.inputs[0]); fc.inputs[1].default_value = .66; fc.inputs[2].default_value = 1.10; col = mix(fc.outputs[0], col, cen)
L.new(col, b.inputs['Base Color']); bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .8; bp.inputs['Distance'].default_value = 12; L.new(noise(P, .02, 12, .68), bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal']); me.materials.append(m)
# paesi: case vere (parallelepipedi) fitte sulla costa, rade salendo
rng = np.random.default_rng(5); h = ((Z - SEA) / K).ravel(); ok = np.flatnonzero((h > 3.5) & (h < 330) & (entro.ravel() > 25)); dens = np.exp(-h[ok] / 62) * (.25 + 1.5 * np.clip(fbm(u.ravel()[ok] / 620, v.ravel()[ok] / 620, 4, 80) + .32, 0, 1) ** 1.6); j = rng.choice(ok, 46000, replace=False, p=dens / dens.sum()); n = len(j)
w, d, hh, y = rng.uniform(10, 27, n), rng.uniform(10, 24, n), rng.choice([8, 11, 14, 17, 24], n, p=[.2, .3, .28, .17, .05]) * rng.uniform(.9, 1.15, n), rng.uniform(0, np.pi, n); base = V[j] + np.stack([rng.uniform(-8, 8, n), rng.uniform(-8, 8, n), 0 * w - 6], 1)
Q = np.array([[-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]) * [.5, .5, 1]; q8 = Q[None] * np.stack([w, d, hh + 6], 1)[:, None]; cs, sn = np.cos(y)[:, None], np.sin(y)[:, None]; q8 = np.stack([q8[..., 0] * cs - q8[..., 1] * sn, q8[..., 0] * sn + q8[..., 1] * cs, q8[..., 2]], -1) + base[:, None]
fc_ = np.array([[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]]); tint = [(.62, .56, .47), (.70, .67, .60), (.52, .34, .22), (.56, .45, .24), (.40, .38, .35)]; case = obj('paesi', q8.reshape(-1, 3), (fc_[None] + 8 * np.arange(n)[:, None, None]).reshape(-1, 4), False, np.repeat(rng.choice(5, n, p=[.32, .30, .13, .15, .10]), 5))
for k, c_ in enumerate(tint): mm, _, _, bb = nuovo(f'casa{k}'); bb.inputs['Base Color'].default_value = (*c_, 1); case.materials.append(mm)
# penisola sorrentina: catena lontana, semitrasparente perche' tre volte piu' distante (piu' foschia)
az = np.linspace(9, AZ1 + 4, 900); r2 = np.linspace(21000, 27500, 150); A2, R2 = np.meshgrid(az, r2); e = smooth(9, 15, A2) * (1 - .80 * smooth(26, 41, A2)); k = (R2 - 24300) / 3000; zz = (1500 * e * (.72 + .55 * fbm(A2 * .22, k * .4, 5, 90)) * np.exp(-k * k * 1.3) + 330 * (ridged(A2 * .5, k * 1.1, 5, 91) - .5) * e * np.exp(-k * k)) - 60; A2 = np.radians(A2); V2 = np.stack([R2 * np.sin(A2), R2 * np.cos(A2), zz + SEA], -1).reshape(-1, 3); i = np.arange(900 * 150).reshape(150, 900); me2 = obj('penisola', V2, np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)); m2, N2, L2, b2 = nuovo('p'); b2.inputs['Base Color'].default_value = (.085, .095, .060, 1); b2.inputs['Alpha'].default_value = .50; me2.materials.append(m2)
# luce: sul monte e' piu' radente che in strada, cosi' i canaloni si leggono
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.72, .88, 1.16, 1)
s_ = bpy.data.lights.new('s', 'SUN'); s_.energy = float(SUN_COL.max() * math.pi); s_.color = (SUN_COL / SUN_COL.max()).tolist(); s_.angle = .0093; so = bpy.data.objects.new('s', s_); so.rotation_euler = Vector((math.sin(math.radians(72)) * .95, math.cos(math.radians(72)) * .95, .33)).to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(so)
cam = bpy.data.cameras.new('c'); cam.type = 'PANO'; cam.clip_end = 60000; t = cam if hasattr(cam, 'panorama_type') else cam.cycles; t.panorama_type = 'EQUIRECTANGULAR'; t.longitude_min, t.longitude_max, t.latitude_min, t.latitude_max = (math.radians(q) for q in (AZ0, AZ1, EL0, EL1))
co = bpy.data.objects.new('c', cam); co.rotation_euler = (math.pi / 2, 0, 0); co.location = (0, 0, -5); sc.collection.objects.link(co); sc.camera = co
sc.render.engine = 'CYCLES'; sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 2; sc.cycles.transparent_max_bounces = 16; sc.render.film_transparent = True; sc.render.resolution_x = W; sc.render.resolution_y = round(W * (EL1 - EL0) / (AZ1 - AZ0)); sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.filepath = out + '/mount.exr'; bpy.ops.render.render(write_still=True)
im = bpy.data.images.load(out + '/mount.exr'); a = np.array(im.pixels[:], np.float32).reshape(im.size[1], im.size[0], 4)[::-1]; np.save(out + '/mount.npy', a); import cv2
al = a[..., 3:]; vis = to_srgb(a[..., :3] * .30 + (1 - al) * np.array([.55, .62, .72])); cv2.imwrite(out + '/mount.png', (vis * 255).astype(np.uint8)[..., ::-1]); print(a.shape, 'max', a[..., :3].max(), 'cima', EL1 - np.flatnonzero((al[..., 0] > .5).any(1))[0] / a.shape[0] * (EL1 - EL0))
