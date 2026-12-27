# Table Mountain: rilievo con altopiano, bastioni, canaloni e falde; resa in Cycles come lastra RGBA (senza foschia, aggiunta nello shader).
import sys, os, math, numpy as np; sys.path.insert(0, os.path.dirname(__file__))
from comune import *
import bpy
out, W, spp = sys.argv[-3], int(sys.argv[-2]), int(sys.argv[-1])
# griglia polare vista dall'osservatore: azimut fitto, distanza 2.5-8.5 km -> dettaglio costante in pixel
na, nr = 2200, 900; AZ = np.radians(np.linspace(-64, 14, na)); RR = np.linspace(0, 1, nr) ** 1.0 * 5200 + 2700; A, Rr = np.meshgrid(AZ, RR); X, Y = Rr * np.sin(A), Rr * np.cos(A)
km = 1000.; x, y = X / km, Y / km
# linea della parete frontale (distanza dall'osservatore) ondulata: bastioni e canaloni
deg = np.degrees(A); bt = ridged(deg * .27 + .4, Rr / km * .22, 4, 77, .45); front = 5.25 + .12 * np.sin(deg * .45) + .34 * fbm(deg * .13, 0 * deg + 3, 3, 3) - .27 * (bt - .45) + .018 * perlin(deg * 1.6, Rr / 700, 12)
r = Rr / km; q = r - front                                             # >0: dentro l'altopiano
lat = smooth(-33.0, -29.6, deg + .9 * fbm(r * 3, deg * .3, 3, 5)) * (1 - smooth(-12.6, -7.4, deg + 1.6 * fbm(r * 3, deg * .4, 4, 6)))   # estensione laterale della tavola
gully = ridged(deg * .48 + 2.0, r * .30, 5, 40); gd = np.clip((gully - .60) * 2.4, 0, 1); pk = np.exp(-((deg + 19.3 + .5 * np.sin(r * 4)) / .75) ** 2)      # Platteklip: la gola che taglia la tavola
top = 1035 + 12 * fbm(deg * .12, r * 1.2, 4, 8) + 3.5 * perlin(deg * 1.6, r * 4, 2) - 95 * pk * (1 - smooth(.1, .75, q)) - 14 * gd * (1 - smooth(0, .2, q))
def prof(q, v):                                                         # falde concave -> cenge -> parete -> ciglio; v sposta la base della parete
    s = np.clip((q + 2.55) / 2.42, 0, 1); talus = (600 + 105 * v) * s ** 1.45; c = 1040 - 600 - 105 * v
    return talus + c * (.26 * smooth(-.24, -.13, q) + .34 * smooth(-.105, -.035, q) + .40 * smooth(-.028, .012, q))
v = fbm(deg * .55, r * .2, 4, 55) * 2.2; qq = q - gd * .10 - pk * .42 + .020 * perlin(deg * 1.1, r * 3, 33) + .010 * ridged(deg * 2.6, r * 6, 3, 60) + .004 * perlin(deg * 9, r * 20, 34)
Z = np.minimum(prof(qq, v), top); Z = Z * lat + (1 - lat) * np.minimum(prof(qq - .55, v), 600 * np.exp(-((deg + 34) / 5.5) ** 2) * 1.62 + 430 * np.exp(-((deg + 9.0) / 5.2) ** 2) + 40)
dp = 1000 * np.exp(-np.abs((deg + 39.5) / 4.0) ** 1.6 - np.abs((r - 5.6) / .62) ** 1.6); Z = np.maximum(Z, dp * (.92 + .10 * ridged(deg * .4, r * 1.6, 5, 70)))   # Devil's Peak
sl = smooth(20, 260, Z) * (1 - smooth(.0, .06, q) * lat * .95)
Z = Z + sl * (46 * (ridged(deg * .16 + .25 * r, r * .34, 3, 80, .42) - .5) + 17 * (ridged(deg * .50 + .4 * r, r * 1.1, 4, 81) - .5) + 6 * (ridged(deg * 1.7, r * 5, 4, 83) - .5) + 2.2 * fbm(deg * 9, r * 40, 4, 82))
Z = np.minimum(Z, np.where(lat > .5, top + 6, 1e9)); Z = Z * (1 - .985 * smooth(-5.5, 2.5, deg)); Z = np.maximum(Z * 1.06, 2) + SEA
V = np.stack([X, Y, Z], -1).reshape(-1, 3).astype(np.float32); i = np.arange(na * nr).reshape(nr, na); F = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; me = bpy.data.meshes.new('m'); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel().astype(np.int32)); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, 4, dtype=np.int32)); me.update(); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); o = bpy.data.objects.new('m', me); sc.collection.objects.link(o)
# materiale: arenaria a strati, fynbos sulle falde, detrito nei canaloni
m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links; b = N['Principled BSDF']; b.inputs['Roughness'].default_value = .95; b.inputs['Specular IOR Level'].default_value = .1
g = N.new('ShaderNodeNewGeometry'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.0022, .0022, .030); L.new(g.outputs['Position'], mp.inputs[0])
def noise(vec, scale, det, rough=.6): n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = det; n.inputs['Roughness'].default_value = rough; L.new(vec, n.inputs['Vector']); return n.outputs[0]
def ramp(f, *st):
    n = N.new('ShaderNodeValToRGB'); e = n.color_ramp.elements
    while len(e) < len(st): e.new(.5)
    for q, (p, c) in zip(e, st): q.position = p; q.color = (*c, 1)
    L.new(f, n.inputs[0]); return n.outputs[0]
def mix(f, a, c, t='MIX'): n = N.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = t; (L.new(f, n.inputs[0]) if not isinstance(f, float) else setattr(n.inputs[0], 'default_value', f)); L.new(a, n.inputs[6]); L.new(c, n.inputs[7]); return n.outputs[2]
strata = noise(mp.outputs[0], 1.0, 9); rock = ramp(strata, (.30, (.070, .062, .056)), (.45, (.20, .175, .152)), (.56, (.31, .280, .240)), (.72, (.16, .142, .126))); mac = noise(g.outputs['Position'], .0045, 10); rock = mix(.55, rock, ramp(mac, (.3, (.45, .42, .40)), (.7, (1.25, 1.2, 1.15))), 'MULTIPLY')
vg = noise(g.outputs['Position'], .011, 12, .7); veg = ramp(vg, (.30, (.022, .030, .012)), (.50, (.060, .072, .030)), (.66, (.115, .108, .052)), (.80, (.20, .17, .11)))
sep = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Normal'], sep.inputs[0]); ma = N.new('ShaderNodeMath'); ma.operation = 'MULTIPLY_ADD'; L.new(vg, ma.inputs[0]); ma.inputs[1].default_value = .55; L.new(sep.outputs[2], ma.inputs[2]); fac = ramp(ma.outputs[0], (.66, (0, 0, 0)), (.90, (1, 1, 1)))
L.new(mix(fac, rock, veg), b.inputs['Base Color']); bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .9; bp.inputs['Distance'].default_value = 9; L.new(noise(g.outputs['Position'], .03, 12, .68), bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal']); me.materials.append(m)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.72, .88, 1.16, 1)
s = bpy.data.lights.new('s', 'SUN'); s.energy = float(SUN_COL.max() * math.pi); s.color = (SUN_COL / SUN_COL.max()).tolist(); s.angle = .0093; so = bpy.data.objects.new('s', s); from mathutils import Vector; so.rotation_euler = Vector((math.sin(math.radians(78)) * .95, math.cos(math.radians(78)) * .95, .31))   # sul monte la luce e' piu' radente che in strada
so.rotation_euler = Vector((math.sin(math.radians(78)) * .95, math.cos(math.radians(78)) * .95, .31)).to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(so)
cam = bpy.data.cameras.new('c'); cam.type = 'PANO'; cam.clip_end = 60000; t = cam if hasattr(cam, 'panorama_type') else cam.cycles; t.panorama_type = 'EQUIRECTANGULAR'; t.longitude_min = math.radians(-60); t.longitude_max = math.radians(12); t.latitude_min = math.radians(-2); t.latitude_max = math.radians(14)
co = bpy.data.objects.new('c', cam); co.rotation_euler = (math.pi / 2, 0, 0); co.location = (0, 0, -5); sc.collection.objects.link(co); sc.camera = co
sc.render.engine = 'CYCLES'; sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 2; sc.render.film_transparent = True; sc.render.resolution_x = W; sc.render.resolution_y = W * 16 // 72; sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.filepath = out + '/mount.exr'; bpy.ops.render.render(write_still=True)
im = bpy.data.images.load(out + '/mount.exr'); a = np.array(im.pixels[:], np.float32).reshape(im.size[1], im.size[0], 4)[::-1]; np.save(out + '/mount.npy', a); import cv2
al = a[..., 3:]; vis = a[..., :3] * .30 + (1 - al) * np.array([.55, .62, .72]); vis = to_srgb(vis); cv2.imwrite(out + '/mount.png', (vis * 255).astype(np.uint8)[..., ::-1]); print('max', a[..., :3].max(), 'p50', np.median(a[al[..., 0] > .5][:, :3], 0))
