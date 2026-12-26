"""Pezzi di vetro colorato in equilibrio."""
from comune import *

s = pulita(vista='Standard')
s.cycles.caustics_refractive = True; s.cycles.max_bounces = 24; s.cycles.transmission_bounces = 24
cielo('#efe6ff', .42)
mu, _, _ = materia('carta', '#d6c8fa', .95); fondale(mu, 2.4, 0, curva=1.6)
def vetro(nome, h, dens):
    m = bpy.data.materials.new(nome); m.use_nodes = True; t = m.node_tree; n = t.nodes; n.clear(); o = n.new('ShaderNodeOutputMaterial'); g = n.new('ShaderNodeBsdfGlass'); g.inputs['Roughness'].default_value = .0; g.inputs['IOR'].default_value = 1.42; tr = n.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = tuple(.25 + .75 * k for k in lin(h)[:3]) + (1,); mx = n.new('ShaderNodeMixShader'); lp = n.new('ShaderNodeLightPath'); va = n.new('ShaderNodeVolumeAbsorption'); va.inputs['Color'].default_value = lin(h); va.inputs['Density'].default_value = dens
    # le ombre lasciano passare il colore: come un vetro vero, senza grana
    t.links.new(lp.outputs['Is Shadow Ray'], mx.inputs[0]); t.links.new(g.outputs[0], mx.inputs[1]); t.links.new(tr.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], o.inputs[0]); t.links.new(va.outputs[0], o.inputs[1]); return m
ar, ro, ve, bl, gi = (vetro(*k) for k in (('arancio', '#ff7a00', 4.5), ('rosa', '#ff1f7a', 3.6), ('verde', '#00c878', 2.6), ('blu', '#1f4dff', 2.6), ('giallo', '#ffc400', 6)))
def estruso(nome, sag, sp, mat, luogo, giro=(0, 0, 0), sm=.05):
    c = bpy.data.curves.new(nome, 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = sp / 2 - sm; c.bevel_depth = sm; c.bevel_resolution = 6; c.offset = -sm; q = c.splines.new('POLY'); q.points.add(len(sag) - 1); q.use_cyclic_u = True
    for i, (x, y) in enumerate(sag): q.points[i].co = (x, y, 0, 1)
    c.materials.append(mat); o = bpy.data.objects.new(nome, c); bpy.context.collection.objects.link(o); o.location = luogo; o.rotation_euler = (math.pi / 2 + giro[0], giro[1], giro[2]); return o
arco = lambda r, a, b, n=96: [(r * math.cos(t), r * math.sin(t)) for t in np.linspace(a, b, n)]
# base ad arco, semicerchio, disco, sfera, trave
base = [(-1.3, 0), (-.72, 0)] + [(.72 * math.cos(t), .72 * math.sin(t)) for t in np.linspace(math.pi, 0, 80)][1:-1] + [(.72, 0), (1.3, 0), (1.3, 1.16), (-1.3, 1.16)]
estruso('ponte', base, .72, bl, (0, 0, .0))
estruso('mezzaluna', arco(.98, 0, math.pi), .56, ro, (-.3, .02, 1.17))
bpy.ops.mesh.primitive_uv_sphere_add(radius=.42, segments=128, ring_count=64, location=(.0, -.0, .43)); bpy.context.object.data.materials.append(ar); bpy.ops.object.shade_smooth()
tr = smussato('trave', (.3, .5, 1.62), .05, ve, (1.03, .02, 1.98), passi=8)
estruso('disco', arco(.62, 0, 2 * math.pi, 160)[:-1], .3, gi, (-.32, .02, 2.78))
sole((-.55, .72, -.72), 1.9, '#fff3e4', 3); pannello((3.8, -4, 3), (0, 0, 1.4), 1.2, 60); pannello((-3, .8, 4.6), (0, 0, 1.6), 1.2, 40, '#ffffff')
occhio((1.5, -9.6, 2.5), (.04, 0, 1.56), 58)
scatta('vetri')
