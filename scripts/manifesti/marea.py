"""Faro sugli scogli, un'ora dopo il tramonto."""
from comune import *

SOLO = len(sys.argv) > 4  # solo il faro, su fondo trasparente (per farlo passare davanti al titolo)
s = pulita(trasparente=SOLO, vista='AgX', contrasto='AgX - Medium High Contrast', esposizione=.35)
# cielo: sfumatura dipinta e nuvole stirate
n, bg = cielo('#ffffff', 1); N = n.nodes; L = n.links.new
tc = N.new('ShaderNodeTexCoord'); se = N.new('ShaderNodeSeparateXYZ'); ra = N.new('ShaderNodeValToRGB'); L(tc.outputs['Generated'], se.inputs[0])
mr = N.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -.02; mr.inputs[2].default_value = .62; L(se.outputs[2], mr.inputs[0]); L(mr.outputs[0], ra.inputs[0])
c = ra.color_ramp; c.elements[0].position = 0; c.elements[0].color = lin('#ff9a5a', 1.35); c.elements[1].position = 1; c.elements[1].color = lin('#0d2740', .75)
for x, h, f in ((.1, '#ffb98a', 1.15), (.24, '#e8a7a0', .85), (.42, '#8f9fb8', .7), (.66, '#3c6488', .7)): e = c.elements.new(x); e.color = lin(h, f)
mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.6, 1.6, 9); mp.inputs['Rotation'].default_value = (0, .12, 0); no = N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 2.1; no.inputs['Detail'].default_value = 9; no.inputs['Roughness'].default_value = .58; no.inputs['Distortion'].default_value = .5
L(tc.outputs['Generated'], mp.inputs[0]); L(mp.outputs[0], no.inputs['Vector']); mk = N.new('ShaderNodeMapRange'); mk.inputs[1].default_value = .5; mk.inputs[2].default_value = .74; mk.inputs[4].default_value = .75; mk.interpolation_type = 'SMOOTHSTEP'; L(no.outputs[0], mk.inputs[0])
mi = N.new('ShaderNodeMix'); mi.data_type = 'RGBA'; mi.inputs[7].default_value = lin('#ff9d86', 1.05); L(mk.outputs[0], mi.inputs[0]); L(ra.outputs[0], mi.inputs[6]); L(mi.outputs[2], bg.inputs[0])
nascosti = []
# mare
bpy.ops.mesh.primitive_plane_add(size=1); m = bpy.context.object; o = m.modifiers.new('mare', 'OCEAN'); o.geometry_mode = 'GENERATE'; o.repeat_x = o.repeat_y = 5; o.spatial_size = 60; o.resolution = o.viewport_resolution = 14; o.wave_scale = .62; o.wave_scale_min = .02; o.choppiness = 1.25; o.wind_velocity = 7; o.wave_alignment = .35; o.wave_direction = 1.9; o.random_seed = 5; o.time = 3.2; o.size = 1
w, wt, wp = materia('acqua', '#04161d', .06, ior=1.33); rilievo(wt, wp, 5, .12, distanza=.05, dettaglio=6); m.data.materials.append(w); m.location = (-150, -30, 0); bpy.ops.object.shade_smooth(); nascosti.append(m)
# scogli
rk, rt, rp = materia('roccia', '#2b2623', .62); rilievo(rt, rp, 5, .8, distanza=.12, dettaglio=12)
def scoglio(x, y, z, sx, sy, sz, seme, liv=6):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=liv, radius=1); b = bpy.context.object; me = b.data; v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3)
    for i, a in enumerate(v):
        p = Vector(a) * 1.5 + Vector((seme * 7.3, 0, 0)); d = noise.hetero_terrain(p * 1.1, 1, 2.2, 7, .6, noise_basis='VORONOI_F2F1') * .3 + noise.fractal(p * .8, 1, 2, 4) * .22; v[i] = a * (1 + d)
    v[:, 2] = np.where(v[:, 2] > .55, .55 + (v[:, 2] - .55) * .25, v[:, 2]); me.vertices.foreach_set('co', v.ravel()); me.update(); b.scale = (sx, sy, sz); b.location = (x, y, z); me.materials.append(rk); bpy.ops.object.shade_smooth(); nascosti.append(b)
scoglio(.3, 0, .1, 4.9, 3.4, 2.5, 1); scoglio(-4.6, -1.2, -.2, 2.3, 1.7, 1.25, 2); scoglio(5.3, .8, -.3, 2.2, 1.6, 1.3, 3); scoglio(-7.6, -4, -.5, 1.4, 1, .8, 4, 5); scoglio(3.2, -5.4, -.55, 1.5, 1.1, .85, 5, 5)
# faro
bi, bt, bp = materia('calce', '#efe9dd', .7); rilievo(bt, bp, 6, .25, distanza=.03, dettaglio=8); ro, _, _ = materia('minio', '#c22f1c', .55); ne, _, _ = materia('ferro', '#15181b', .4, metallo=.6)
X, Z = .3, 1.75
def fascia(z0, z1, mt):
    r = lambda z: 1.02 - .42 * (z / 7.2) ** .82; f = tornito('torre', [(r(z), z) for z in np.linspace(z0, z1, 7)], mt, passi=3); f.location = (X, 0, Z); return f
tagli = np.linspace(0, 7.2, 6)
for i in range(5): fascia(tagli[i], tagli[i + 1], ro if i % 2 else bi)
def pz(r, h, z, mt, sm=.02, **k): return cilindro('p', r, h, mt, (X, 0, Z + z), smusso=sm, **k)
pz(.86, .12, 7.26, ne); pz(.7, .22, 7.08, bi)
for k in range(20):
    a = 2 * math.pi * k / 20; cilindro('asta', .013, .5, ne, (X + .8 * math.cos(a), .8 * math.sin(a), Z + 7.56), smusso=.002, lati=10)
for z in (7.55, 7.8): bpy.ops.mesh.primitive_torus_add(major_radius=.8, minor_radius=.016, location=(X, 0, Z + z), major_segments=96); bpy.context.object.data.materials.append(ne)
pz(.46, .3, 7.46, bi); lu, _, _ = materia('lampada', '#fff1c4', .5, luce=26, luce_colore='#ffd27a'); pz(.2, .5, 7.92, lu, .08); ve, _, _ = materia('vetro', '#ffffff', .02, vetro=1, ior=1.05); pz(.42, .74, 7.98, ve, .004)
for k in range(8): a = 2 * math.pi * k / 8; cilindro('montante', .018, .74, ne, (X + .42 * math.cos(a), .42 * math.sin(a), Z + 7.98), smusso=.002, lati=8)
cu = tornito('cupola', [(.52, 0), (.5, .06), (.36, .27), (.14, .42), (.05, .5), (.05, .62), (.0, .66)], ro); cu.location = (X, 0, Z + 8.34)
for z, a in ((1.3, -.2), (3.6, .25), (5.6, -.1)):
    q = 1.02 - .42 * (z / 7.2) ** .82; smussato('finestra', (.2, .1, .36), .03, ne, (X + q * math.sin(a), -q * math.cos(a) + .02, Z + z), (0, 0, a), 3)
casa = smussato('casa', (1.7, 1.2, 1.0), .03, bi, (X - 1.55, .1, Z + .32)); te = smussato('tetto', (1.86, 1.36, .12), .03, ro, (X - 1.55, .1, Z + .88)); lf, _, _ = materia('finestra', '#ffdf9a', .5, luce=7, luce_colore='#ffb45a'); smussato('luce', (.26, .04, .34), .01, lf, (X - 1.8, -.5, Z + .42))
# fascio di luce
fm = bpy.data.materials.new('fascio'); fm.use_nodes = True; t = fm.node_tree; q = t.nodes; q.clear(); ou = q.new('ShaderNodeOutputMaterial'); em = q.new('ShaderNodeEmission'); em.inputs[0].default_value = lin('#ffdf9c'); tr = q.new('ShaderNodeBsdfTransparent'); ad = q.new('ShaderNodeAddShader'); uvn = q.new('ShaderNodeUVMap'); sx = q.new('ShaderNodeSeparateXYZ'); mm = q.new('ShaderNodeMath'); mm.operation = 'POWER'; mm.inputs[1].default_value = 2.4; kk = q.new('ShaderNodeMath'); kk.operation = 'MULTIPLY'; kk.inputs[1].default_value = .34
la = q.new('ShaderNodeLayerWeight'); la.inputs[0].default_value = .5; inv = q.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1; pw = q.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 1.6; k2 = q.new('ShaderNodeMath'); k2.operation = 'MULTIPLY'
l = t.links.new; l(uvn.outputs[0], sx.inputs[0]); l(sx.outputs[0], mm.inputs[0]); l(mm.outputs[0], kk.inputs[0]); l(la.outputs['Facing'], inv.inputs[1]); l(inv.outputs[0], pw.inputs[0]); l(kk.outputs[0], k2.inputs[0]); l(pw.outputs[0], k2.inputs[1]); l(k2.outputs[0], em.inputs[1]); l(em.outputs[0], ad.inputs[0]); l(tr.outputs[0], ad.inputs[1]); l(ad.outputs[0], ou.inputs[0])
for ve_ in ((1, -.42, .05), (-1, .42, -.03)):
    d = Vector(ve_).normalized(); h = np.linspace(0, 1, 24); g = np.linspace(0, 2 * np.pi, 64, endpoint=False); T = np.stack([np.outer(np.cos(g), .16 + 1.75 * h), np.outer(np.sin(g), .16 + 1.75 * h), np.tile(h * 16, (64, 1))], -1); a, f = reticolo(T, True); fa = solido('fascio', a, f, fm, uv=np.c_[1 - a[:, 2] / 16, a[:, 2] * 0]); fa.location = (X, 0, Z + 7.95); fa.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); fa.visible_shadow = False; nascosti.append(fa)
if SOLO:
    for x in nascosti: x.visible_camera = False
sole((-.75, .85, -.2), 1.7, '#ff9d62', 3); pannello((-9, -14, 9), (0, 0, 5), 6, 260, '#8fb4dc')
occhio((.4, -25, 2.5), (.2, 0, 6.15), 43)
scatta('marea_faro' if SOLO else 'marea')
